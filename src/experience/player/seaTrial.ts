import { MathUtils } from 'three';
import { lowTarget, pier } from '../world/pier';
import { berth, bearingDelta, Vessel } from './navigation';
import type { Companion } from './motion';

export { berth };
const { smoothstep, lerp, clamp } = MathUtils;
const west = Math.PI / 2;
export const helm = {
    x: -0.32, z: -0.24, seat: 0.749, base: 0.32,
    reach: 0.376, radius: 0.236, wheelY: 1.06,
    foot: 0.19, drop: 0.215,
};
export type TrialAction = 'loading' | 'retry' | 'board' | 'leave' | 'return' | 'dock' |
    'boarding' | 'leaving' | 'returning' | 'docking' | null;

const duration = 5.15;
const planted = 1.86;
const centre = 1.32;
const stance = 3.63;

export class SeaTrial extends Vessel {
    mode: 'ashore' | 'boarding' | 'helm' | 'leaving' = 'ashore';
    private time = 0;
    private origin = { x: lowTarget[0], z: lowTarget[1], yaw: -west };
    private reverse = false;
    private cancelAt: number | null = null;
    fold = 0;
    gate = 0;
    sit = 0;
    grip = 0;
    poweredFor = 0;
    stepWeight = 0;
    grab = 0;
    cross = 0;
    feet = 0;
    height = pier.low;
    get active() { return this.mode !== 'ashore'; }
    get leaving() { return this.mode === 'leaving'; }
    // Both blends run backwards on exit, including a cancelled crossing.
    get deckView() { return smoothstep(this.time, 0, 1.32); }
    get helmView() { return smoothstep(this.time, 3.52, duration); }

    action(ray: Companion): TrialAction {
        if (this.mode === 'ashore') {
            if (ray.swim.active || ray.goal || ray.airborne || ray.preparing || !this.docked ||
                ray.z < pier.south + .65 || Math.abs(ray.x - lowTarget[0]) > .56 ||
                ray.z > pier.south + pier.landing) return null;
            return ray.boatAsset === 'ready' ? 'board' : ray.boatAsset;
        }
        if (this.mode === 'helm') return this.assist ?? (this.docked ? 'leave' : this.canDock ? 'dock' : 'return');
        return this.mode;
    }

    use(ray: Companion) {
        const action = this.action(ray);
        if (action === 'retry') { ray.boatAsset = 'loading'; return; }
        if (action === 'board') {
            this.origin = { x: ray.x, z: ray.z, yaw: ray.yaw };
            this.mode = 'boarding';
        } else if (action === 'leave') {
            this.origin = { x: lowTarget[0], z: lowTarget[1], yaw: -west };
            this.mode = 'leaving';
        } else if (action === 'return' || action === 'dock') this.returnHome();
        else return;
        ray.cancel();
        ray.brake();
        ray.gait.reset();
        ray.landing = 0;
    }

    cancelAction(ray: Companion) {
        ray.brake();
        if (this.mode === 'helm') { this.stop(); return; }
        if (!this.active || this.reverse || this.cancelAt !== null) return;
        // Finish the weight transfer before taking a step back. Never
        // teleport a boot between surfaces or turn in the transom opening.
        if (!this.leaving && this.time >= centre && this.time < planted) this.cancelAt = planted;
        else if (this.leaving && this.time < centre && this.time > .79) this.cancelAt = .79;
        else this.reverse = true;
    }

    // During the gap crossing only the swinging foot moves. The other boot
    // stays on its support in world space as the hips travel past it.
    boot(side: number) {
        const lead = side === (this.leaving ? -1 : 1);
        const swing = smoothstep(this.cross, lead ? 0 : .43, lead ? .57 : 1);
        const raised = .092 * Math.sin(Math.PI * swing);
        // At mid-transfer land the lead boot just inside the coaming,
        // with the heel of the trailing boot still supported by the dock.
        const offset = .14 * (lead ? -swing * (1 - smoothstep(this.cross, .67, 1))
            : (1 - swing) * smoothstep(this.cross, 0, .33));
        return { reach: ((swing - this.cross) * .7 + offset) * (this.leaving ? -1 : 1), raised };
    }

    step(ray: Companion, dt: number, forward: number, left: number) {
        if (this.mode === 'helm') {
            this.poweredFor += dt;
            this.sail(dt, forward, left, ray.keys.has('Space'));
            const { x, z, yaw } = this.boat, c = Math.cos(yaw), s = Math.sin(yaw);
            ray.x = x + helm.x * c + helm.z * s;
            ray.z = z - helm.x * s + helm.z * c;
            ray.yaw = west + yaw;
            return;
        }
        this.poweredFor = 0;
        const leaving = this.leaving;
        const rate = leaving ? (this.time > stance ? .9 : this.time < planted ? 1.08 : 1) : 1;
        this.time = clamp(this.time + (leaving !== this.reverse ? -dt : dt) * rate, 0, duration);
        const t = this.time;
        this.wheel = MathUtils.damp(this.wheel, 0, 6, dt);
        if (this.cancelAt !== null && (leaving ? t <= this.cancelAt : t >= this.cancelAt)) this.reverse = true;
        const phase = (a: number, b: number) => smoothstep(t, a, b);
        this.gate = phase(.02, .46) * (1 - phase(2.91, 3.31));
        this.fold = phase(.15, .78) * (1 - phase(2.72, 3.33));
        this.sit = phase(4.06, 4.93);
        this.grip = phase(leaving ? 4.62 : 4.42, duration);
        this.feet = phase(3.71, 4.47);
        this.grab = phase(.88, 1.23) * (1 - phase(1.59, 1.97));
        this.stepWeight = phase(.68, .86) * (1 - phase(1.81, 1.98));
        const align = phase(0, .79);
        this.cross = phase(.8, planted);
        const aisle = phase(planted, stance), turn = phase(3.49, 4.44);
        const x = lerp(this.origin.x, pier.join + .23, align) - .7 * this.cross;
        const z = lerp(this.origin.z, berth.z + .26, align);
        const oldX = ray.x, oldZ = ray.z, oldYaw = ray.yaw;
        ray.x = lerp(x, berth.x + helm.x, aisle) - .042 * Math.sin(turn * Math.PI);
        ray.z = lerp(lerp(z, berth.z + .53, phase(2.13, 2.94)), berth.z + helm.z, turn);
        const facing = leaving ? -west : west;
        ray.yaw = facing + bearingDelta(this.origin.yaw - facing) * (1 - align);
        // Turn across the open side of the bucket. On exit Ray turns
        // towards the aisle AFTER transferring his weight to his boots.
        if (leaving) ray.yaw -= Math.PI * phase(3.49, 4.37);
        else ray.yaw -= .78 * Math.sin(Math.PI * turn);
        this.height = lerp(pier.low, helm.base, this.sit)
            - .047 * Math.sin(Math.PI * this.cross) + .034 * Math.sin(Math.PI * turn);
        const step = Math.hypot(ray.x - oldX, ray.z - oldZ);
        ray.speed = step / dt;
        ray.gait.advance(dt, step, bearingDelta(ray.yaw - oldYaw), false, false);
        if (!t || t === duration) {
            this.mode = t ? 'helm' : 'ashore';
            this.reverse = false;
            this.cancelAt = null;
            ray.brake();
            ray.gait.reset();
        }
    }
}
