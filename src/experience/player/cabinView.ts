import { Euler, MathUtils, PerspectiveCamera, Quaternion, Vector3 } from 'three';
import { studio, clamp } from '../world/land';
import { seats, type CabinPlace } from '../world/cabinPlaces';
import { layout, screen } from '../world/studioPlan';
import { roomCamera } from './roomCamera';
import type { Companion } from './motion';
import type { buildRay } from './model';
import { SeatMotion } from './seatMotion';

export type Activity = {
    id: CabinPlace;
    phase: 'entering' | 'ready' | 'leaving';
    eyes: boolean;
    mode: 'rest' | 'film' | 'game';
};
const { lerp, smoothstep } = MathUtils;

// Keep the walker's feet on their validated approach point. Only the skeleton
// and camera move onto the furniture. Standing up never needs a collision search.
export class CabinView {
    private current: Activity | null = null;
    private motion?: SeatMotion;
    private listeners = new Set<() => void>();
    subscribe = (fn: () => void) => {
        this.listeners.add(fn);
        return () => { this.listeners.delete(fn); };
    };
    snapshot = () => this.current;
    private start = new Vector3();
    private startRotation = new Quaternion();
    private target = new Vector3();
    private look = new Vector3();
    private eye = new Vector3();
    private eyeRotation = new Quaternion();
    private eyeAngles = new Euler(0, 0, 0, 'YXZ');
    private blend = 0;
    private yaw = 0;
    private pitch = 0;
    private framing = 0;
    private firstPerson = 0;
    projection: HTMLVideoElement | HTMLCanvasElement | null = null;
    frameDirty = false;

    enter(id: CabinPlace) {
        this.yaw = this.pitch = this.framing = this.firstPerson = this.blend = 0;
        this.motion = undefined;
        this.set({ id, mode: 'rest', eyes: false, phase: 'entering' });
    }
    change(patch: Partial<Pick<Activity, 'eyes' | 'mode'>>) {
        if (!this.current || this.current.phase !== 'ready') return;
        this.yaw = this.pitch = 0;
        this.set({ ...this.current, ...patch });
    }
    private set(next: Activity | null) {
        this.current = next;
        this.listeners.forEach(fn => fn());
    }
    exit = () => {
        if (!this.current || this.current.phase === 'leaving') return;
        this.projection = null;
        this.set({ ...this.current, phase: 'leaving', mode: 'rest', eyes: false });
    };
    reset() {
        this.projection = null;
        this.motion = undefined;
        this.blend = 0;
        this.set(null);
    }
    drag(dx: number, dy: number) {
        this.yaw -= dx * .006;
        this.pitch = clamp(this.pitch + dy * .004, -1.2, 1.2);
    }
    focus(camera: PerspectiveCamera, ray: Companion, model: ReturnType<typeof buildRay>, dt: number, reduced: boolean) {
        const activity = this.current;
        if (!activity) return false;
        if (!this.blend) {
            this.start.copy(camera.position);
            this.startRotation.copy(camera.quaternion);
            if (activity.id !== 'vinyl') this.motion = new SeatMotion(activity.id, ray, reduced);
        }
        const { id, eyes, mode } = activity;
        const leaving = activity.phase === 'leaving';
        const duration = this.motion?.duration ?? (reduced ? .01 : .51);
        this.blend = clamp(this.blend + (leaving ? -1 : 1) * dt/duration, 0, 1);
        if (this.blend === 1 && activity.phase === 'entering') this.set({ ...activity, phase: 'ready' });
        const travel = smoothstep(this.blend, 0, this.motion ? .84 : 1);
        const frame = reduced ? 1 : 1 - Math.exp(-dt * 9);
        this.framing = lerp(this.framing, mode !== 'rest' ? 1 : 0, frame);
        this.firstPerson = lerp(this.firstPerson, eyes && mode === 'rest' ? 1 : 0, frame);
        const { rig } = model;
        if (id === 'vinyl') {
            rig.visible = false;
            this.target.set(10.028, 2.24, 3.95);
            this.look.set(10.12, 1.17, 4.84);
        } else {
            const motion = this.motion!;
            motion.step(ray, model, this.blend, leaving, dt, reduced);
            const { x, z, yaw, hip, pitch } = motion;
            const back = Math.sin(pitch)*.645;
            const orbit = seats[id].observer + this.yaw;
            const angle = clamp(.386+this.pitch, .095, .85);
            const distance = camera.aspect < .85 ? 3.42 : 2.53;
            const boom = roomCamera(studio.x+x, studio.z+z, orbit, angle, distance);
            const radius = boom?.radius ?? distance*Math.cos(angle);
            this.target.set(x+radius*Math.sin(orbit), layout.level+(boom?.height ?? 1.85)+.31, z+radius*Math.cos(orbit));
            this.look.set(rig.position.x-studio.x+back*.4*Math.sin(yaw), hip-studio.floor+.24,
                rig.position.z-studio.z+back*.4*Math.cos(yaw));
            if (this.firstPerson > .0001) {
                const pan = (id === 'cinema' ? Math.atan2(x-screen.x, z-screen.z) : yaw+Math.PI) + this.yaw;
                const tilt = clamp(-pitch-this.pitch, -1.38, 1.47);
                this.eye.set(studio.x+x+back*Math.sin(yaw), hip+.71*Math.cos(pitch), studio.z+z+back*Math.cos(yaw));
                this.eyeRotation.setFromEuler(this.eyeAngles.set(tilt, pan, 0));
            }
            if (this.framing > .0001) {
                const f = this.framing;
                const tan = Math.tan(MathUtils.degToRad(camera.fov/2));
                const distance = Math.min(7.46, Math.max(1.6/(camera.aspect*.86), .9/.64)/tan);
                this.target.x = lerp(this.target.x, screen.x, f);
                this.target.y = lerp(this.target.y, screen.y-.105, f);
                this.target.z = lerp(this.target.z, screen.z+distance, f);
                this.look.x = lerp(this.look.x, screen.x, f);
                this.look.y = lerp(this.look.y, screen.y-.105, f);
                this.look.z = lerp(this.look.z, screen.z, f);
            }
            rig.visible = this.firstPerson < .44 && this.framing < .06 && this.target.distanceTo(this.look) > .9;
        }
        this.target.x += studio.x;
        this.target.y += studio.floor;
        this.target.z += studio.z;
        this.look.x += studio.x;
        this.look.y += studio.floor;
        this.look.z += studio.z;
        camera.position.lerpVectors(this.start, this.target, travel);
        camera.lookAt(this.look);
        if (this.firstPerson > .0001) {
            // Interpolate the orientation itself so the lens never swings
            // through its aim point when standing from the first-person view.
            camera.position.lerp(this.eye, this.firstPerson*travel);
            camera.quaternion.slerp(this.eyeRotation, this.firstPerson*travel);
        }
        camera.quaternion.slerp(this.startRotation, 1-smoothstep(this.blend, 0, .31));
        camera.updateMatrixWorld();
        if (!this.blend) this.reset();
        return this.blend > 0;
    }
}
