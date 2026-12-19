import { MathUtils, Vector3 } from 'three';
import type { Seat } from '../world/cabinPlaces';
import { cinemaSide, seats } from '../world/cabinPlaces';
import { studio } from '../world/land';
import { layout } from '../world/studioPlan';
import { seatRoute, wrap, type Companion } from './motion';
import { hipHeight } from './legs';
import type { buildRay } from './model';

const { smoothstep, lerp, clamp } = MathUtils;
const ground = studio.floor + layout.level;
const turn = (from: number, to: number, weight: number) => from + wrap(to-from)*weight;

export type SeatPose = { sit: number; pitch: number; compression: number; brace: number };

// The navigator stays at a legal dismount point. The last steps and the
// transfer of weight onto the seat are reversible, including mid-action.
export class SeatMotion {
    readonly x: number;
    readonly z: number;
    readonly hip: number;
    readonly yaw: number;
    readonly pitch: number;
    readonly duration: number;
    private readonly path: Vector3[];
    private readonly distance: number[] = [0];
    private readonly walk: number;
    private readonly position = new Vector3();
    private readonly ahead = new Vector3();
    private readonly behind = new Vector3();
    private lastDistance = 0;
    private heading: number;

    constructor(id: Seat, ray: Companion, reduced: boolean) {
        const p = seats[id];
        const side = id === 'cinema' ? cinemaSide(ray.x-studio.x) : 0;
        this.x = p.hipX + side;
        this.z = p.hipZ;
        this.yaw = p.yaw + side*.08;
        this.pitch = id === 'deskSeat' ? .064 : side ? -.072 : -.034;
        this.hip = ground + p.height + .061 + (side < 0 ? .036 : 0);
        this.heading = ray.yaw + Math.PI;

        // Enter the desk chair through its open side, clear of the desktop.
        const gx = studio.x + (id === 'deskSeat' ? -1.75 : this.x + .51*Math.sin(this.yaw));
        const gz = studio.z + (id === 'deskSeat' ? -7.09 : this.z + .51*Math.cos(this.yaw));
        const points = seatRoute(ray.x, ray.z, gx, gz);
        this.path = [new Vector3(ray.x, 0, ray.z)];
        for (const [x,z] of points) {
            const v = new Vector3(x, 0, z);
            const i = this.path.length;
            const length = v.distanceTo(this.path[i-1]);
            if (length < .001) continue;
            this.distance.push(this.distance[i-1]+length);
            this.path.push(v);
        }
        this.walk = this.length / 2.12;
        this.duration = this.walk + (reduced ? .64 : 1.18);
    }

    private get length() { return this.distance[this.distance.length-1]; }

    private sample(distance: number, out: Vector3) {
        for (let i=1; i<this.path.length; i++) {
            if (distance > this.distance[i]) continue;
            const span = this.distance[i] - this.distance[i-1];
            return out.lerpVectors(this.path[i-1], this.path[i], Math.max(0, distance-this.distance[i-1])/span);
        }
        return out.copy(this.path[this.path.length-1]);
    }

    step(ray: Companion, model: ReturnType<typeof buildRay>, progress: number, leaving: boolean, dt: number, reduced: boolean) {
        const t = progress*this.duration;
        const phase = clamp((t-this.walk)/(this.duration-this.walk), 0, 1);
        const walked = this.walk ? this.length*smoothstep(t, 0, this.walk) : 0;
        const travel = Math.abs(walked-this.lastDistance);
        this.lastDistance = walked;
        this.sample(walked, this.position);
        let facing = this.yaw;
        if (this.walk && phase < .24) {
            this.sample(walked+.21, this.ahead);
            this.sample(walked-.21, this.behind);
            const direction = this.ahead.sub(this.behind);
            const along = Math.atan2(direction.x, direction.z) + (leaving ? Math.PI : 0);
            facing = turn(along, facing, smoothstep(t, Math.max(0,this.walk-.14), this.walk+.2));
        }
        // Walk out facing the aisle. Rotating back to the pre-seat heading at
        // the last frame makes a half turn look like a teleport.
        const rotation = clamp(wrap(facing-this.heading), -dt*7.2, dt*7.2);
        this.heading += rotation;
        if (leaving && !progress) ray.yaw = this.heading - Math.PI;
        const { rig } = model;
        rig.rotation.set(0, this.heading, 0, 'YXZ');
        if (phase < .23) {
            ray.gait.advance(dt, travel, rotation, false);
        } else if (ray.gait.speed || ray.gait.turn) ray.gait.reset();

        // Bend at the hips with the boots still planted. Push up just enough
        // to clear the lip, bring the knees forward, then compress the cushion.
        // On exit the torso leads the pelvis, bringing weight over the feet.
        const sit = smoothstep(phase, .32, .81);
        const shift = smoothstep(phase, .28, .83);
        const load = smoothstep(phase, .14, .33) * (1-smoothstep(phase, .33, .52));
        const brace = smoothstep(phase, .13, .36) * (1-smoothstep(phase, .52, .99));
        const rise = smoothstep(phase, .34, .57) * (1-smoothstep(phase, .57, .82));
        const settle = smoothstep(phase,.72,.84)*(1-smoothstep(phase,.84,1));
        const compression = (reduced ? .034 : .069)*load;
        const lift = (reduced ? .045 : .108)*rise - (reduced ? 0 : .017)*settle;
        const pitch = this.pitch*sit + (reduced ? .15 : leaving ? .37 : .3)*brace;
        rig.position.set(
            lerp(this.position.x, studio.x+this.x, shift),
            lerp(ray.floor+.013, this.hip-hipHeight, shift) + lift - compression,
            lerp(this.position.z, studio.z+this.z, shift)
        );
        model.animate(dt, ray, 0, 0, phase > .14 ? { sit, pitch, compression, brace } : undefined);
        return phase;
    }
}
