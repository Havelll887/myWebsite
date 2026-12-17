import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useLoader, useThree, useFrame } from '@react-three/fiber';
import { BayModel, rayMaps } from '../models';
import { PerspectiveCamera, TextureLoader, Vector3 } from 'three';
import { roomCamera } from './roomCamera';
import { buildRay } from './model';
import { TapPair } from './taps';
import { Companion } from './motion';
import { promptAnchors, type Fixture } from '../world/fixtures';
import { pick, type Selection } from './picking';
import type { BaySound } from '../sound';
import { clamp, studio, onPier, onBoards } from '../world/land';
import { CabinDoors } from '../world/doorMotion';
import { BayTime, cabinDaylight, daylightAt } from '../world/bayTime';
import { ClockView } from './clockView';
import { BookView } from './bookView';
const portraitAngle = 0.632;
const landscapeAngle = -0.076;
const openingPitch = 0.31;
const openingDistance = 5.6;

// The bay route is lazy. Start the three maps alongside the model, not after GLB decoding.
useLoader.preload(TextureLoader, rayMaps);
useLoader.preload(BayModel, 'ray');

export class DriveSession {
    portrait = false;
    ray = new Companion();
    doors = new CabinDoors();
    time = new BayTime();
    clockView = new ClockView();
    bookView = new BookView();
    paused = false;
    cameraYaw = landscapeAngle;
    pitch = openingPitch;
    zoom = openingDistance;
    visitOnArrival: Fixture | null = null;
    cameraHeight: number | null = null;
    cameraRadius: number | null = null;
    jump() {
        if (!this.paused && this.ray.jump()) this.visitOnArrival = null;
    }
    reset() {
        this.visitOnArrival = null;
        this.ray.reset();
        this.doors = new CabinDoors();
        this.cameraYaw = this.portrait ? portraitAngle : landscapeAngle;
        this.pitch = this.portrait ? 0.465 : openingPitch;
        this.zoom = this.portrait ? 5.65 : openingDistance;
        this.cameraHeight = this.cameraRadius = null;
    }
}
export type DriveProps = {
    sound: BaySound;
    session: DriveSession;
    onReady: () => void;
    prompt: RefObject<HTMLButtonElement>;
    onNear: (id: Fixture | null) => void;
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
    const room = roomCamera(x, z, yaw, pitch, zoom, s.doors.garden.fraction);
    const target = room?.radius ?? zoom * Math.cos(pitch);
    // Pull in before the near plane touches a wall. Ease the return past a door jamb.
    const last = s.cameraRadius ?? target;
    const radius =
        room && target > last && s.cameraHeight !== null
            ? last + (target - last) * (1 - Math.exp(-dt * 7))
            : target;
    s.cameraRadius = radius;
    const y = s.cameraHeight ?? groundY;
    s.cameraHeight = y + (groundY - y) * (1 - Math.exp(-dt * 7));
    camera.position.set(
        x + radius * Math.sin(yaw),
        s.cameraHeight + (room?.height ?? 0.55 + zoom * Math.sin(pitch)),
        z + radius * Math.cos(yaw)
    );
    camera.rotation.set(room?.tilt ?? -pitch + Math.min(0.275, zoom * 0.074), yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    return !room || Math.hypot(radius, room.height - 1.24) > 1.04;
}
export function Driver({
    sound,
    session: s,
    onReady,
    onVisit,
    prompt,
    onNear,
    onPick,
    onBoundary,
}: DriveProps) {
    const { gl, camera, size, scene } = useThree();
    const hero = useLoader(BayModel, 'ray');
    const [paint, normals, light] = useLoader(TextureLoader, rayMaps);
    const model = useMemo(() => buildRay(hero.scene, paint, normals, light), [hero, paint, normals, light]);
    const anchor = useMemo(() => new Vector3(), []);
    const previous = useRef<Fixture | null>(null);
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
            if (code === 'ShiftLeft' || code === 'ShiftRight') {
                if (e.type === 'keydown') ray.keys.add(code);
                else ray.keys.delete(code);
                return;
            }
            if (
                code === 'Space' &&
                !ray.goal && !['KeyA', 'KeyD', 'KeyW', 'KeyS'].some((key) => ray.keys.has(key)) &&
                e.target instanceof HTMLButtonElement &&
                e.target.matches(':focus-visible')
            )
                return;
            if (code === 'Space') {
                e.preventDefault();
                if (e.type === 'keydown' && !e.repeat) s.jump();
                return;
            }
            if (['KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(code)) {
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
                    onPick(ray.near, true);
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
    }, [gl, s, onPick, camera, scene]);
    useFrame(({ camera }, delta) => {
        const dt = Math.min(delta, 0.1);
        cabinDaylight.value = daylightAt(s.time.hours());
        if (s.clockView.focus(camera as PerspectiveCamera, size.width, size.height, s.time.editing, dt) ||
            s.bookView.focus(camera as PerspectiveCamera, dt, size.height)) {
            model.rig.visible = false;
            return;
        }
        if (s.paused && loaded.current) return;
        const ray = s.ray;
        ray.viewYaw = s.cameraYaw;
        const goal = ray.goal;
        const hits = ray.boundaryHits;
        const step = Math.floor(ray.gait.steps);
        const landing = ray.landing;
        for (let time = dt; time > 0; time -= 1 / 90) ray.step(Math.min(time, 1 / 90));
        s.doors.step(ray.x - studio.x, ray.z - studio.z, dt);
        const boards = onBoards(ray.x, ray.z);
        const landed = ray.landing > landing;
        if (!ray.airborne && (landed || step !== Math.floor(ray.gait.steps)))
            sound.step(onPier(ray.x, ray.z) || boards);
        if (goal && !ray.goal && !s.visitOnArrival) sound.cue('arrive');
        if (ray.boundaryHits !== hits) onBoundary();
        if (goal && !ray.goal && s.visitOnArrival) {
            const at = s.visitOnArrival;
            s.visitOnArrival = null;
            if (at === goal) onVisit(at);
        }
        const fixture = ray.goal ? null : ray.near;
        const near = fixture === 'book' && !s.bookView.motion ? null : fixture;
        if (previous.current !== near) {
            previous.current = near;
            onNear(near);
        }
        const floor = ray.floor;
        const y = ray.airborne ? ray.y : floor;
        model.rig.position.set(ray.x, y + 0.013, ray.z);
        model.rig.rotation.y = ray.yaw + Math.PI;
        model.animate(dt, ray, y - floor);
        // Follow the landing surface. Keep the indoor camera below the beams.
        const close = clamp((4.5 - s.zoom) / 2.15, 0, 1);
        const cameraY = boards ? floor : floor + (y - floor) * (0.32 + 0.53 * close);
        model.rig.visible = follow(camera as PerspectiveCamera, s, cameraY, dt);
        const button = prompt.current;
        if (near && button) {
            anchor.set(...promptAnchors[near]).project(camera);
            const left = ((anchor.x + 1) * size.width) / 2;
            let top = ((1 - anchor.y) * size.height) / 2;
            // When a prop fills the frame, move the tether down its front face.
            if (top < 142) {
                anchor.set(...promptAnchors[near]);
                anchor.y -= 0.94;
                anchor.project(camera);
                top = Math.min(142, ((1 - anchor.y) * size.height) / 2);
            }
            // Keep the pointer over the object. Never pin an offscreen interaction
            // to the HUD, and avoid covering the mobile header.
            const visible =
                anchor.z < 1 &&
                anchor.z > -1 &&
                left > 12 &&
                left < size.width - 12 &&
                top > 89 &&
                top < size.height;
            button.hidden = !visible;
            if (visible) {
                const half = button.offsetWidth * 0.5;
                const shift = clamp(left, half + 8, size.width - half - 8) - left;
                button.style.setProperty('--shift', shift + 'px');
                button.style.transform =
                    'translate3d(' + left + 'px,' + top + 'px,0) translate(calc(-50% + var(--shift)), -100%)';
            }
        }
        // Reveal only after a complete frame with the sky, terrain and props has been rendered.
        if (!drawn.current) {
            // Queue the first frame's shader programs together before the first draw
            // asks the driver for individual uniform locations.
            gl.compile(scene, camera);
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
