import { useEffect, useMemo, useRef } from 'react';
import { useThree, useFrame } from '@react-three/fiber';
import { PerspectiveCamera, Vector3 } from 'three';
import { buildRay } from './model';
import { Rover, wrap, ids, places, Destination } from './motion';
import { barriers, clamp, ground, intersects, surface, walls } from '../world/land';
const scenery = barriers.slice(walls.length);

export class DriveSession {
    portrait = false;
    car = new Rover();
    paused = false;
    cameraYaw = 0;
    pitch = 0.465;
    zoom = 4.85;
    pins: Partial<Record<Destination, HTMLButtonElement | null>> = {};
    reset() {
        this.car.reset();
        this.cameraYaw = this.portrait ? 0.32 : 0;
        this.pitch = 0.465;
        this.zoom = this.portrait ? 5.65 : 4.85;
    }
}
export type DriveProps = {
    session: DriveSession;
    onReady: () => void;
    onVisit: (id: Destination) => void;
    onChange: (id: Destination | null, goal: Destination | null) => void;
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
    if (Math.abs(speed) > 0.01) {
        // Align with the entrance on the final approach, leaving free orbit available at rest.
        const approach =
            s.car.goal === 'studio'
                ? clamp(1 - Math.hypot(x - places.studio.x, z - places.studio.z) / 3.9, 0, 1)
                : 0;
        const facing = yaw + wrap(-yaw) * approach;
        s.cameraYaw += wrap(facing - s.cameraYaw) * (1 - Math.exp(-dt * 3.9));
    }
    const az = s.cameraYaw,
        el = s.pitch,
        dx = Math.sin(az) * Math.cos(el),
        dz = Math.cos(az) * Math.cos(el),
        dy = Math.sin(el);
    const aimY = y + 0.35;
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
    const px = x + dx * dist,
        pz = z + dz * dist;
    const py = Math.max(aimY + dy * dist, surface(px, pz) + 0.46, aimY + 2.03 - dist * 0.61);
    const tilt = Math.atan2(py - aimY, dist * Math.cos(el));
    camera.position.set(px, py, pz);
    camera.rotation.set(-tilt + Math.min(0.3, dist * 0.088), az, 0, 'YXZ');
    camera.updateMatrixWorld();
}
export function Driver({ session: s, onReady, onVisit, onChange }: DriveProps) {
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
                s.car.x === 0 && s.car.z === 0 && !s.car.goal && s.cameraYaw === (s.portrait ? 0.32 : 0);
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
        };
        const move = (e: PointerEvent) => {
            const a = pointers.get(e.pointerId);
            if (!a || s.paused) return;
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
        };
        const wheel = (e: WheelEvent) => {
            if (s.paused || e.ctrlKey) return;
            e.preventDefault();
            s.zoom = clamp(s.zoom * Math.exp(e.deltaY * 0.001), 2.35, 11);
        };
        const key = (e: KeyboardEvent) => {
            if (s.paused || e.ctrlKey || e.altKey || e.metaKey) return;
            const code = directions[e.code] || e.code;
            if (['KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(code)) {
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
        for (let time = dt; time > 0; time -= 1 / 90) car.step(Math.min(time, 1 / 90));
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
        const points = ids.map((id) => {
            const { x, z } = places[id];
            projected.set(x, surface(x, z) + (id === 'dock' ? 1.2 : 2.3), z).project(camera);
            const behind = projected.z > 1;
            const screenX = (1 + (behind ? -1 : 1) * projected.x) * size.width * 0.5;
            const edge = behind || screenX < 56 || screenX > size.width - 56;
            const left = edge ? (screenX < size.width / 2 ? 58 : size.width - 58) : screenX;
            const top = edge
                ? size.height * 0.48
                : clamp((1 - projected.y) * size.height * 0.5, 127, size.height * 0.68);
            return { left, top, edge, id };
        });
        if (Math.abs(points[0].left - points[1].left) < 108 && Math.abs(points[0].top - points[1].top) < 80)
            points[1].top = Math.max(92, points[0].top - 80);
        points.forEach(({ id, left, top, edge }) => {
            const button = s.pins[id];
            if (!button) return;
            button.style.transform =
                'translate3d(' + Math.round(left) + 'px,' + Math.round(top) + 'px,0) translate(-50%,-100%)';
            const arrow = edge ? (left < size.width * 0.5 ? 'left' : 'right') : '';
            if (button.dataset.edge !== arrow) button.dataset.edge = arrow;
        });
        if (!loaded.current) {
            loaded.current = true;
            onReady();
        }
    });
    return <primitive object={model.rig} />;
}
