import { useEffect, useMemo, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { PerspectiveCamera } from 'three';
import { buildRay } from './model';
import { TapPair } from './taps';
import { Companion } from './motion';
import type { Fixture } from '../world/fixtures';
import { pick, type Selection } from './picking';
import type { BaySound } from '../sound';
import { clamp, surface, onPier } from '../world/land';
const portraitAngle = 0.632;
const landscapeAngle = 0.052;

export class DriveSession {
    portrait = false;
    ray = new Companion();
    readonly clearance = { value: 0 };
    paused = false;
    cameraYaw = landscapeAngle;
    pitch = 0.465;
    zoom = 4.85;
    visitOnArrival: Fixture | null = null;
    cameraHeight: number | null = null;
    reset() {
        this.visitOnArrival = null;
        this.ray.reset();
        this.cameraYaw = this.portrait ? portraitAngle : landscapeAngle;
        this.pitch = 0.465;
        this.zoom = this.portrait ? 5.65 : 4.85;
        this.cameraHeight = null;
    }
}
export type DriveProps = {
    sound: BaySound;
    session: DriveSession;
    onReady: () => void;
    onVisit: (id: Fixture) => void;
    onPick: (selection: Selection, confirmed: boolean) => void;
    onBoundary: () => void;
};
const directions: Record<string, string> = {
    ArrowUp: 'KeyW',
    ArrowDown: 'KeyS',
    ArrowLeft: 'KeyA',
    ArrowRight: 'KeyD',
};

// Orbit angles and distance belong to the visitor. Never steer the camera with
// the character or drive the camera from an animated bone.
function follow(camera: PerspectiveCamera, s: DriveSession, groundY: number, dt: number) {
    const { x, z } = s.ray;
    const { cameraYaw: yaw, pitch, zoom } = s;
    const radius = zoom * Math.cos(pitch);
    const y = s.cameraHeight ?? groundY;
    s.cameraHeight = y + (groundY - y) * (1 - Math.exp(-dt * 7));
    camera.position.set(
        x + radius * Math.sin(yaw),
        s.cameraHeight + 0.55 + zoom * Math.sin(pitch),
        z + radius * Math.cos(yaw)
    );
    camera.rotation.set(-pitch + Math.min(0.275, zoom * 0.074), yaw, 0, 'YXZ');
    s.clearance.value = zoom * 0.96 - 0.79;
    camera.updateMatrixWorld();
}
export function Driver({ sound, session: s, onReady, onVisit, onPick, onBoundary }: DriveProps) {
    const { gl, camera, size, scene } = useThree();
    const model = useMemo(buildRay, []);
    const drawn = useRef(false);
    const loaded = useRef(false);
    useEffect(() => {
        if (!(camera instanceof PerspectiveCamera)) return;
        const aspect = size.width / size.height;
        const portrait = aspect < 1.01;
        if (portrait !== s.portrait) {
            const atStart =
                s.ray.x === 0 &&
                s.ray.z === 0 &&
                !s.ray.goal &&
                s.cameraYaw === (s.portrait ? portraitAngle : landscapeAngle);
            s.portrait = portrait;
            if (atStart) s.reset();
        }
        camera.fov = 62 + 12 * clamp((1.59 - aspect) / 0.48, 0, 1);
        camera.updateProjectionMatrix();
    }, [camera, size.width, size.height, s]);
    useEffect(() => () => model.dispose(), [model]);
    useEffect(() => {
        const canvas = gl.domElement,
            ray = s.ray;
        const pointers = new Map<number, { x: number; y: number }>();
        let tap: { x: number; y: number; id: number } | null = null;
        const taps = new TapPair();
        const interrupt = (e: PointerEvent) => {
            if (e.target !== canvas || e.button !== 0) taps.clear();
        };
        const separation = () => {
            const [a, b] = Array.from(pointers.values());
            return Math.hypot(a.x - b.x, a.y - b.y);
        };
        const down = (e: PointerEvent) => {
            if (s.paused || e.button !== 0) return;
            canvas.setPointerCapture(e.pointerId);
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            tap = pointers.size === 1 ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
            if (!tap) taps.clear();
        };
        const move = (e: PointerEvent) => {
            const a = pointers.get(e.pointerId);
            if (!a || s.paused) return;
            if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 6) return;
            tap = null;
            taps.clear();
            const pinch = pointers.size === 2 ? separation() : 0;
            if (pointers.size === 1) {
                s.cameraYaw -= (e.clientX - a.x) * 0.006;
                s.pitch = clamp(s.pitch + (e.clientY - a.y) * 0.004, 0.18, 1.36);
            }
            a.x = e.clientX;
            a.y = e.clientY;
            if (pinch) s.zoom = clamp((s.zoom * pinch) / Math.max(1, separation()), 2.35, 11);
        };
        const up = (e: PointerEvent) => {
            if (!pointers.has(e.pointerId)) return;
            const click =
                tap &&
                tap.id === e.pointerId &&
                e.type === 'pointerup' &&
                Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 6;
            tap = null;
            pointers.delete(e.pointerId);
            if (!click || s.paused) {
                taps.clear();
                return;
            }
            const confirmed = taps.confirm(e);
            // A single press may stop Ray or open something already within reach.
            if (!confirmed && !ray.goal && !ray.near) return;
            const hit = pick(scene, camera, canvas, e);
            if (hit) onPick(hit, confirmed);
        };
        const wheel = (e: WheelEvent) => {
            if (s.paused || e.ctrlKey) return;
            e.preventDefault();
            taps.clear();
            s.zoom = clamp(s.zoom * Math.exp(e.deltaY * 0.001), 2.35, 11);
        };
        const key = (e: KeyboardEvent) => {
            if (s.paused || e.ctrlKey || e.altKey || e.metaKey) return;
            taps.clear();
            const code = directions[e.code] || e.code;
            if (
                code === 'Space' &&
                e.target instanceof HTMLButtonElement &&
                e.target.matches(':focus-visible')
            )
                return;
            if (['KeyA', 'KeyD', 'KeyW', 'KeyS', 'Space'].includes(code)) {
                e.preventDefault();
                if (e.type === 'keydown') {
                    s.visitOnArrival = null;
                    ray.cancel();
                    ray.keys.add(code);
                } else ray.keys.delete(code);
            }
            if (e.type === 'keydown' && !e.repeat) {
                if (code === 'KeyR') s.reset();
                if (code === 'KeyE' && ray.near) {
                    s.visitOnArrival = null;
                    ray.cancel();
                    onVisit(ray.near);
                }
                if (code === 'Escape') {
                    s.visitOnArrival = null;
                    ray.cancel();
                    ray.brake();
                }
            }
        };
        const release = () => {
            ray.brake();
            tap = null;
            pointers.clear();
            taps.clear();
        };
        window.addEventListener('pointerdown', interrupt, true);
        window.addEventListener('keydown', key);
        window.addEventListener('keyup', key);
        window.addEventListener('blur', release);
        canvas.addEventListener('pointerdown', down);
        canvas.addEventListener('pointermove', move);
        canvas.addEventListener('pointerup', up);
        canvas.addEventListener('pointercancel', up);
        canvas.addEventListener('lostpointercapture', up);
        canvas.addEventListener('wheel', wheel, { passive: false });
        return () => {
            release();
            window.removeEventListener('pointerdown', interrupt, true);
            window.removeEventListener('keydown', key);
            window.removeEventListener('keyup', key);
            window.removeEventListener('blur', release);
            canvas.removeEventListener('pointerdown', down);
            canvas.removeEventListener('pointermove', move);
            canvas.removeEventListener('pointerup', up);
            canvas.removeEventListener('pointercancel', up);
            canvas.removeEventListener('lostpointercapture', up);
            canvas.removeEventListener('wheel', wheel);
        };
    }, [gl, s, onVisit, onPick, camera, scene]);
    useFrame(({ camera }, delta) => {
        if (s.paused && loaded.current) return;
        const dt = Math.min(delta, 0.1);
        const ray = s.ray;
        ray.viewYaw = s.cameraYaw;
        const goal = ray.goal;
        const hits = ray.boundaryHits;
        const step = model.footfall(ray.distance);
        for (let time = dt; time > 0; time -= 1 / 90) ray.step(Math.min(time, 1 / 90));
        if (step !== model.footfall(ray.distance)) sound.step(onPier(ray.x, ray.z));
        if (goal && !ray.goal && !s.visitOnArrival) sound.cue('arrive');
        if (ray.boundaryHits !== hits) onBoundary();
        if (goal && !ray.goal && s.visitOnArrival) {
            const at = s.visitOnArrival;
            s.visitOnArrival = null;
            if (ray.near === goal) onVisit(at);
        }
        const y = surface(ray.x, ray.z);
        model.rig.position.set(ray.x, y + 0.013, ray.z);
        model.rig.rotation.y = ray.yaw + Math.PI;
        model.animate(dt, ray.distance, ray.speed);
        follow(camera as PerspectiveCamera, s, y, dt);
        // Reveal only after a complete frame with the sky, terrain and props has been rendered.
        if (!drawn.current) {
            drawn.current = true;
            return;
        }
        if (!loaded.current) {
            loaded.current = true;
            onReady();
        }
    }, -1);
    return <primitive object={model.rig} />;
}
