import { useEffect, useMemo, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Vector3 } from 'three';
import { buildRay } from './model';
import { Rover, wrap, places, Destination } from './motion';
import { Fixture, fixtures, fixtureIds } from '../world/fixtures';
import { barriers, clamp, ground, intersects, surface, walls } from '../world/land';
const scenery = barriers.slice(walls.length);
const portraitAngle = 0.576;

export class DriveSession {
    portrait = false;
    car = new Rover();
    paused = false;
    cameraYaw = 0;
    pitch = 0.465;
    zoom = 4.85;
    pins: Partial<Record<Fixture, HTMLButtonElement | null>> = {};
    cameraHold = 0;
    orbiting = false;
    cameraDistance = this.zoom;
    cameraHeight: number | null = null;
    reset() {
        this.car.reset();
        this.cameraYaw = this.portrait ? portraitAngle : 0;
        this.pitch = 0.465;
        this.zoom = this.portrait ? 5.65 : 4.85;
        this.cameraDistance = this.zoom;
        this.cameraHeight = null;
        this.cameraHold = 0;
        this.orbiting = false;
    }
}
export type DriveProps = {
    session: DriveSession;
    onReady: () => void;
    onVisit: (id: Destination) => void;
    onChange: (id: Destination | null, goal: Destination | null) => void;
    onBoundary: () => void;
};
const directions: Record<string, string> = {
    ArrowUp: 'KeyW',
    ArrowDown: 'KeyS',
    ArrowLeft: 'KeyA',
    ArrowRight: 'KeyD',
};

const scale = 0.75;
function pose(car: Rover) {
    const sx = Math.sin(car.yaw),
        cz = Math.cos(car.yaw);
    const H = (x: number, z: number) => surface(car.x + cz * x + sx * z, car.z - sx * x + cz * z);
    const dx = 0.72 * scale,
        dz = 0.632 * scale;
    const fl = H(-dx, -dz),
        fr = H(dx, -dz),
        bl = H(-dx, dz),
        br = H(dx, dz);
    return {
        y: (fl + fr + bl + br) / 4,
        roll: Math.atan((fr + br - fl - bl) / (4 * dx)),
        pitch: Math.atan((fl + fr - bl - br) / (4 * dz)),
        contacts: [fl, bl, fr, br],
    };
}
function orbit(camera: PerspectiveCamera, s: DriveSession, y: number, dt: number) {
    const { x, z, yaw, speed } = s.car;
    s.cameraHold = Math.max(0, s.cameraHold - dt);
    if (!s.orbiting && s.cameraHold <= 0 && (Math.abs(speed) > 0.08 || s.car.goal)) {
        // Align with the entrance on the final approach, leaving free orbit available at rest.
        const approach =
            s.car.goal === 'studio'
                ? clamp(1 - Math.hypot(x - places.studio.x, z - places.studio.z) / 3.9, 0, 1)
                : 0;
        const facing = yaw + wrap(-yaw) * approach;
        const turn = wrap(facing - s.cameraYaw) * (1 - Math.exp(-dt * 5.4));
        s.cameraYaw += clamp(turn, -dt * 2.65, dt * 2.65);
    }
    const az = s.cameraYaw,
        el = s.pitch,
        dx = Math.sin(az) * Math.cos(el),
        dz = Math.cos(az) * Math.cos(el),
        dy = Math.sin(el);
    s.cameraHeight = (s.cameraHeight ?? y) + (y - (s.cameraHeight ?? y)) * (1 - Math.exp(-dt * 10));
    const aimY = s.cameraHeight + 0.35;
    let dist = s.zoom;
    for (let d = 0.35; d <= s.zoom; d += 0.16) {
        const px = x + d * dx,
            pz = z + d * dz;
        if (
            walls.some((b) => intersects(px, pz, b, 0.31) && aimY + dy * d < ground(b.x, b.z) + 6.8) ||
            scenery.some(
                (b) =>
                    intersects(px, pz, b, 0.14) &&
                    aimY + dy * d < ground(b.x, b.z) + (b.rx > 1 ? 5 : b.rx > 0.5 ? 0.78 : 4.5)
            )
        ) {
            dist = Math.max(0.45, d - 0.18);
            break;
        }
    }
    // Retract immediately for a solid wall, ease out again once the sightline clears.
    s.cameraDistance = Math.min(dist, s.cameraDistance + (dist - s.cameraDistance) * (1 - Math.exp(-dt * 7)));
    dist = s.cameraDistance;
    const px = x + dx * dist,
        pz = z + dz * dist;
    const py = Math.max(aimY + dy * dist, surface(px, pz) + 0.46, aimY + 2.03 - dist * 0.61);
    const tilt = Math.atan2(py - aimY, dist * Math.cos(el));
    camera.position.set(px, py, pz);
    camera.rotation.set(-tilt + Math.min(0.3, dist * 0.088), az, 0, 'YXZ');
    camera.updateMatrixWorld();
}
export function Driver({ session: s, onReady, onVisit, onChange, onBoundary }: DriveProps) {
    const { gl, camera, size } = useThree();
    const model = useMemo(buildRay, []);
    const projected = useMemo(() => new Vector3(), []);
    const last = useRef('init');
    const loaded = useRef(false);
    useEffect(() => {
        if (!(camera instanceof PerspectiveCamera)) return;
        const aspect = size.width / size.height;
        const portrait = aspect < 1.01;
        if (portrait !== s.portrait) {
            const atStart =
                s.car.x === 0 &&
                s.car.z === 0 &&
                !s.car.goal &&
                s.cameraYaw === (s.portrait ? portraitAngle : 0);
            s.portrait = portrait;
            if (atStart) s.reset();
        }
        camera.fov = 62 + 12 * clamp((1.59 - aspect) / 0.48, 0, 1);
        camera.updateProjectionMatrix();
    }, [camera, size.width, size.height, s]);
    useEffect(() => () => model.dispose(), [model]);
    useEffect(() => {
        const canvas = gl.domElement,
            car = s.car;
        const pointers = new Map<number, { x: number; y: number }>();
        const separation = () => {
            const [a, b] = Array.from(pointers.values());
            return Math.hypot(a.x - b.x, a.y - b.y);
        };
        const down = (e: PointerEvent) => {
            if (s.paused || e.button !== 0) return;
            canvas.setPointerCapture(e.pointerId);
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            s.orbiting = true;
        };
        const move = (e: PointerEvent) => {
            const a = pointers.get(e.pointerId);
            if (!a || s.paused) return;
            s.cameraHold = 1.3;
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
            pointers.delete(e.pointerId);
            s.orbiting = pointers.size > 0;
        };
        const wheel = (e: WheelEvent) => {
            if (s.paused || e.ctrlKey) return;
            e.preventDefault();
            s.zoom = clamp(s.zoom * Math.exp(e.deltaY * 0.001), 2.35, 11);
        };
        const key = (e: KeyboardEvent) => {
            if (s.paused || e.ctrlKey || e.altKey || e.metaKey) return;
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
                    car.cancel();
                    car.keys.add(code);
                } else car.keys.delete(code);
            }
            if (e.type === 'keydown' && !e.repeat) {
                if (code === 'KeyR') s.reset();
                if (code === 'KeyE' && car.near) onVisit(car.near);
                if (code === 'Escape') {
                    car.cancel();
                    car.brake();
                }
            }
        };
        const release = () => {
            car.brake();
            pointers.clear();
            s.orbiting = false;
        };
        window.addEventListener('keydown', key);
        window.addEventListener('keyup', key);
        window.addEventListener('blur', release);
        canvas.addEventListener('pointerdown', down);
        canvas.addEventListener('pointermove', move);
        canvas.addEventListener('lostpointercapture', up);
        canvas.addEventListener('wheel', wheel, { passive: false });
        return () => {
            release();
            window.removeEventListener('keydown', key);
            window.removeEventListener('keyup', key);
            window.removeEventListener('blur', release);
            canvas.removeEventListener('pointerdown', down);
            canvas.removeEventListener('pointermove', move);
            canvas.removeEventListener('lostpointercapture', up);
            canvas.removeEventListener('wheel', wheel);
        };
    }, [gl, s, onVisit]);
    useFrame(({ camera, size }, delta) => {
        if (s.paused && loaded.current) return;
        const dt = Math.min(delta, 0.1);
        const car = s.car;
        const hits = car.boundaryHits;
        for (let time = dt; time > 0; time -= 1 / 90) car.step(Math.min(time, 1 / 90));
        if (car.boundaryHits !== hits) onBoundary();
        const { y, roll, pitch, contacts } = pose(car);
        const { rig, wheels, lamp } = model;
        rig.scale.setScalar(scale);
        rig.position.set(car.x, y + 0.016, car.z);
        rig.rotation.set(pitch, car.yaw, roll, 'YXZ');
        wheels.forEach(({ mount, u, end }, i) => {
            u.rotation.x = -car.roll / (scale * 0.318);
            mount.rotation.y = end < 0 ? car.steering : 0;
            const gap =
                (contacts[i] - y) / scale -
                mount.position.x * Math.sin(roll) +
                mount.position.z * Math.sin(pitch);
            mount.position.y = 0.316 + clamp(gap, -0.12, 0.12);
        });
        lamp.material.opacity = 0.8 * Math.max(0, Math.cos(car.yaw - s.cameraYaw));
        orbit(camera as PerspectiveCamera, s, y, dt);
        const near = car.near;
        const status = [near, car.goal].join();
        if (status !== last.current) {
            last.current = status;
            onChange(near, car.goal);
        }
        for (const id of fixtureIds) {
            const button = s.pins[id];
            if (!button) continue;
            const {
                position: [x, y, z],
                offset,
            } = fixtures[id];
            projected.set(x, y + offset, z).project(camera);
            const screenX = (projected.x + 1) * size.width * 0.5;
            const screenY = (1 - projected.y) * size.height * 0.5;
            const edge = projected.z > 1 || screenX < 28 || screenX > size.width - 28;
            const active = id === near || id === car.goal;
            const visible =
                id === 'mail'
                    ? !edge && Math.hypot(car.x - x, car.z - z) < 5.6 && car.z > z - 0.5
                    : active || !edge;
            if (button.hidden === visible) button.hidden = !visible;
            if (!visible) continue;
            let left = clamp(screenX, 48, size.width - 48);
            let top = clamp(screenY, 108, size.height - 76);
            if (edge) {
                left = (projected.z > 1 ? screenX > size.width * 0.5 : screenX < size.width * 0.5)
                    ? 52
                    : size.width - 52;
                top = size.height * 0.49;
            }
            const alignment = left < 95 ? 'left' : left > size.width - 95 ? 'right' : 'center';
            if (button.dataset.align !== alignment) button.dataset.align = alignment;
            button.style.transform =
                'translate3d(' + Math.round(left) + 'px,' + Math.round(top) + 'px,0) translate(-50%,-50%)';
        }
        if (!loaded.current) {
            loaded.current = true;
            onReady();
        }
    });
    return <primitive object={model.rig} />;
}
