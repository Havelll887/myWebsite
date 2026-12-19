import { MathUtils } from 'three';
import { ground, tower } from '../world/land';
import dimensions from '../world/beacon.json';
import type { Companion } from './motion';

const { clamp, smoothstep, lerp } = MathUtils;
const { steps, rise, turns, radius, gallery } = dimensions;
const fullTurn = 2 * Math.PI;
export const entrance = { x: tower.x + 1.5, z: tower.z + 2.55 };
export const bearing = Math.atan2(entrance.x - tower.x, entrance.z - tower.z);
export const foundation = ground(tower.x, tower.z);
const approach = Math.hypot(entrance.x - tower.x, entrance.z - tower.z);
const stair = 1.82, landing = stair + steps / 4.5, end = landing + 1.18;
export type TowerAction = 'enter' | 'return' | 'resume' | 'gallery' | 'ascend' | null;

// The stairs overlap in XZ. Keep the traveller on a continuous helix instead
// of asking the outdoor height field which of the flights is underfoot.
export class TowerVisit {
    reduced = false;
    active = false;
    time = 0;
    direction = 1;
    stopped = false;
    arc = 0;
    look = 0;
    tilt = 0;
    yaw = 0;
    pitch = 0;
    height = foundation;

    action(ray: Companion): TowerAction {
        if (!this.active) return !ray.goal && !ray.airborne && !ray.preparing && !ray.swim.active &&
            !ray.trial.active && Math.hypot(ray.x - entrance.x, ray.z - entrance.z) < .78 ? 'enter' : null;
        if (this.stopped) return 'resume';
        if (this.direction < 0) return 'ascend';
        return this.time === end ? 'gallery' : 'return';
    }

    use(ray: Companion) {
        if (!this.action(ray)) return;
        ray.cancel();
        ray.brake();
        if (!this.active) {
            this.active = true;
            this.time = this.arc = this.look = this.tilt = 0;
            this.direction = 1;
        } else if (!this.stopped) {
            this.direction *= -1;
        }
        this.stopped = false;
    }

    leave() {
        this.direction = -1;
        this.stopped = false;
    }

    get door() { return smoothstep(this.time, 0, .55); }
    get tread() { return Math.floor(steps * clamp((this.time - stair) / (landing - stair), 0, 1)); }

    step(ray: Companion, dt: number, forward: number, left: number) {
        if (this.stopped) return;
        const atTop = this.time === end;
        if (this.reduced && (!atTop || this.direction < 0)) {
            // Skip the rotating camera ride for visitors who request less motion.
            this.time = this.direction > 0 ? end : 0;
            this.arc = 0;
        } else if (atTop && this.direction > 0) {
            // Positive arc follows the visitor's left while looking out.
            this.arc += left * dt * .82;
            this.arc = Math.atan2(Math.sin(this.arc), Math.cos(this.arc));
        } else if (atTop && this.arc !== 0) {
            this.arc -= clamp(this.arc, -dt * 1.13, dt * 1.13);
        } else {
            this.time = clamp(this.time + dt * this.direction *
                (1 + .54 * Math.max(0, forward * this.direction)), 0, end);
        }
        const flight = clamp((this.time - stair) / (landing - stair), 0, 1);
        const a = bearing + fullTurn * turns * flight + this.arc;
        const r = lerp(approach, radius, smoothstep(this.time, .39, stair))
            + (gallery - radius) * smoothstep(this.time, landing, end);
        this.height = foundation + rise * steps * flight;
        ray.x = tower.x + Math.sin(a) * r;
        ray.z = tower.z + Math.cos(a) * r;
        const turning = smoothstep(this.time, stair - .53, stair + .52) +
            smoothstep(this.time, landing - .7, landing + .56);
        // Look down the chord to the next few steps instead of along the
        // tangent into the plaster. At the door, turn towards the sunset.
        const onFlight = 1 - Math.abs(turning - 1);
        const horizon = this.direction > 0 ? smoothstep(this.time, landing + .12, end) : 0;
        const facing = a - turning * Math.PI / 2 + (this.direction < 0 ? Math.PI : 0)
            + .72 * this.direction * onFlight - .98 * horizon;
        ray.yaw = facing;
        const delta = facing - this.yaw;
        this.yaw = this.reduced || (this.time <= .03 && this.direction > 0) ? facing :
            this.yaw + clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -dt * 3.35, dt * 3.35);
        const aim = lerp(-.16, this.direction > 0 ? -.11 : -.79, onFlight);
        this.pitch = MathUtils.damp(this.pitch, aim, 5, dt);
        if (this.time === 0 && this.direction < 0) {
            this.active = false;
            ray.brake();
            ray.x = entrance.x;
            ray.z = entrance.z;
            ray.yaw = bearing + Math.PI;
        }
    }
}
