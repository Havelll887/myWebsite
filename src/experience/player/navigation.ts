import { MathUtils } from 'three';
import { ground, shore } from '../world/land';
import { pier } from '../world/pier';
import { waterLevel } from '../world/tide';

const { clamp, damp, smoothstep } = MathUtils;
export const berth = { x: pier.join - 2.8 - .16, z: pier.south + 1.25 + .14 };
const start = { ...berth, yaw: 0 };
export const approach = { x: berth.x - 7.8, z: berth.z };
const clear = berth.x - 6.6;
const west = -85, north = -86, south = 21;
const maxSpeed = 8.6;
const length = 2.8, beam = 1.25;
type Point = { x: number; z: number };
export type Pose = Point & { yaw: number };
const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
export const bearingDelta = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

// Chart the western boundary of shallow water once, including the rocky
// apron around the lighthouse and the projecting blocks of its terrace.
const shelf = new Map<number, number>();
function coast(z: number) {
    const index = Math.floor(z * 4);
    return MathUtils.lerp(survey(index), survey(index + 1), z * 4 - index);
}
function survey(key: number) {
    let x = shelf.get(key);
    if (x !== undefined) return x;
    const z = key / 4;
    x = shore(z) - 3;
    while (ground(x, z) > -.5) x -= .2;
    if (z < -52) x = Math.min(x, shore(z) - 5.2);
    if (z < -55 && z > -75) x = Math.min(x, -35.5);
    shelf.set(key, x);
    return x;
}

const obstacles = [
    [pier.end, pier.join, pier.north - .34, pier.south],
    [pier.join, pier.entry, pier.south - pier.halfWidth * 2, pier.south],
    [pier.join, pier.join + pier.landing + .24, pier.south, pier.south + pier.landing],
];

// Separating axes for the full oriented hull vs deck, piles, fenders and ladder.
// The 4 cm skin is smaller than the 14 cm water gap at the home berth.
export function navigable({ x, z, yaw }: Pose) {
    const c = Math.cos(yaw), s = Math.sin(yaw), u = Math.abs(c), v = Math.abs(s);
    const rx = length * u + beam * v, rz = length * v + beam * u;
    if (x - rx < west || z - rz < north || z + rz > south) return false;
    if (x + rx > pier.end - .04 && z + rz > pier.north - .38 && z - rz < pier.south + pier.landing + .04) {
        for (const [l, r, n, b] of obstacles) {
            const dx = x - (l + r) / 2, dz = z - (n + b) / 2;
            const w = (r - l) / 2 + .04, h = (b - n) / 2 + .04;
            if (Math.abs(dx) < rx + w && Math.abs(dz) < rz + h &&
                Math.abs(c * dx - s * dz) < length + u * w + v * h &&
                Math.abs(s * dx + c * dz) < beam + v * w + u * h) return false;
        }
    }
    if (x + rx < -43) return true;
    for (let i = 0; i <= 16; i++) {
        const a = length * (i / 8 - 1);
        for (const b of [-beam, beam]) {
            if (x + a * c + b * s >= coast(z - a * s + b * c) - .45) return false;
        }
    }
    for (const a of [-length, length]) {
        for (let j = -3; j <= 3; j++) {
            const b = beam * j / 4;
            if (x + a * c + b * s >= coast(z - a * s + b * c) - .45) return false;
        }
    }
    return true;
}

// At a turning point the entire swept disk must be clear. West of the
// charted edge every latitude has an unobstructed route out to the fairway.
function roomToTurn({ x, z }: Point) {
    if (x < west + 3.3 || z < north + 3.3 || z > south - 3.3) return false;
    if (x > pier.end - 3.4 && z > pier.north - 3.75 && z < pier.south + pier.landing + 3.4) return false;
    if (x < -47) return true;
    for (let i = -14; i <= 14; i++) if (x > coast(z + i / 4) - 4) return false;
    return true;
}
function fairway(a: Point, b: Point) {
    const samples = Math.ceil(distance(a, b) * 3);
    for (let i = 1; i <= samples; i++) {
        if (!roomToTurn({ x: a.x + (b.x - a.x) * i / samples, z: a.z + (b.z - a.z) * i / samples })) return false;
    }
    return true;
}
function route(a: Point) {
    if (fairway(a, approach)) return [approach];
    const outside = { x: -48, z: a.z };
    return fairway(outside, approach) ? [outside, approach] : [outside, { x: -48, z: approach.z }, approach];
}

const approachSpeed = (a: number, b: number, step: number) => a + clamp(b - a, -step, step);
export class Vessel {
    boat = { ...start };
    docked = true;
    straight = true;
    assist: 'returning' | 'docking' | null = null;
    private course: Point[] = [];
    // Only remember the constrained manoeuvre since the last clear turning
    // circle. This lets assistance untangle even a bow-in grounding.
    private exit: Pose[] = [];
    private braking = false;
    private slip = 0;
    private tie = 0;
    lines = 1;
    private lastDirection = 1;
    private previous?: Pose;
    speed = 0;
    thrust = 0;
    wheel = 0;
    wake = 0;
    heave = 0;
    pitch = 0;
    roll = 0;
    limited = false;
    contact = false;
    get knots() { return Math.abs(this.speed) * 3600 / 1852; }
    get canDock() {
        return !this.docked && Math.abs(this.speed) < 1.6 &&
            (this.straight || (distance(this.boat, approach) < 4.5 && roomToTurn(this.boat) && fairway(this.boat, approach)));
    }
    returnHome() {
        if (this.docked || this.assist) return;
        this.contact = false;
        this.assist = this.canDock ? 'docking' : 'returning';
        this.braking = true;
        this.course = [];
    }
    stop() {
        this.assist = null;
        this.course = [];
        this.tie = 0;
        this.lines = this.docked ? 1 : 0;
        this.braking = true;
        this.thrust = this.slip = 0;
    }

    // Sweep both translation and angular travel, including slow frames.
    private passable(a: Pose, to: Pose) {
        const angle = bearingDelta(to.yaw - a.yaw);
        const count = Math.max(1, Math.ceil((distance(a, to) + 3.1 * Math.abs(angle)) / .045));
        for (let i = 1; i <= count; i++) {
            const f = i / count;
            const p = { x: a.x + (to.x - a.x) * f, z: a.z + (to.z - a.z) * f, yaw: a.yaw + angle * f };
            if (!navigable(p)) return false;
        }
        return true;
    }
    private move(to: Pose) {
        const a = this.boat;
        if (!this.passable(a, to)) return false;
        // Momentum can carry the hull into confined water while the
        // autopilot is braking. Record that leg too, until fully stopped.
        if (!this.straight && (!this.assist || this.braking)) {
            if (roomToTurn(to)) this.exit.length = 0;
            else {
                const last = this.exit[this.exit.length - 1];
                if (!last || distance(a, last) + 3 * Math.abs(a.yaw - last.yaw) > .085) this.exit.push(a);
            }
        }
        this.previous = a;
        this.boat = to;
        return true;
    }

    private align(yaw: number, dt: number) {
        const angle = bearingDelta(yaw - this.boat.yaw);
        const step = clamp(angle, -dt * .96, dt * .96);
        this.wheel = damp(this.wheel, clamp(angle, -.45, .45), 7, dt);
        this.thrust = damp(this.thrust, Math.min(.18, Math.abs(angle)), 5, dt);
        if (!this.move({ ...this.boat, yaw: this.boat.yaw + step })) this.stop();
        return angle === step;
    }
    private pilot(dt: number) {
        const a = this.boat;
        if (this.straight) {
            this.assist = 'docking';
            const gap = berth.x - a.x;
            this.speed = -Math.min(1.85, -this.speed + dt * 1.5, Math.sqrt(2.4 * gap), gap / dt);
            this.thrust = damp(this.thrust, this.speed / 3, 5, dt);
            this.wheel = damp(this.wheel, 0, 8, dt);
            if (!this.move({ ...start, x: Math.min(berth.x, a.x - dt * this.speed) })) this.stop();
            if (gap < .001 && Math.abs(this.speed) < .05) {
                this.speed = this.thrust = 0;
                this.boat = { ...start };
                this.tie += dt;
                this.lines = smoothstep(this.tie, 0, .62);
                if (this.tie >= .62) {
                    this.tie = 0;
                    this.assist = null;
                    this.docked = true;
                    this.wake = this.heave = this.pitch = this.roll = 0;
                }
            }
            return;
        }
        if (this.exit.length) {
            // A reverse manoeuvre may already have brought us back near
            // the channel. Never detour into a reef to retrace a loop.
            if (!this.course.length) {
                const first = this.exit.findIndex(p => this.passable(a, p));
                if (first >= 0) this.exit.length = first + 1;
                this.course = route(this.exit[0]);
            }
            const target = this.exit[this.exit.length - 1];
            const d = distance(a, target);
            const f = Math.min(1, dt * 1.6 / Math.max(.001, d),
                dt / Math.max(.001, Math.abs(bearingDelta(target.yaw - a.yaw))));
            this.speed = Math.sign((a.x - target.x) * Math.cos(a.yaw) + (target.z - a.z) * Math.sin(a.yaw)) * d * f / dt;
            this.thrust = damp(this.thrust, this.speed / 3, 5, dt);
            if (!this.move({ x: a.x + f * (target.x - a.x), z: a.z + f * (target.z - a.z),
                yaw: a.yaw + f * bearingDelta(target.yaw - a.yaw) })) this.stop();
            else if (f === 1) this.exit.pop();
            return;
        }
        if (!this.course.length) this.course = route(a);
        const target = this.course[0], gap = distance(a, target);
        if (gap < .001) {
            this.speed = 0;
            if (this.course.length > 1) this.course.shift();
            else {
                this.assist = 'docking';
                if (this.align(0, dt)) {
                    this.boat = { ...approach, yaw: 0 };
                    this.straight = true;
                }
            }
            return;
        }
        const heading = Math.atan2(target.z - a.z, a.x - target.x);
        if (!this.align(heading, dt)) { this.speed = 0; return; }
        const cruise = this.assist === 'docking' ? 1.7 : this.limited ? 3.15 : 6.5;
        this.speed = Math.min(approachSpeed(Math.abs(this.speed), cruise, dt * 2.6),
            Math.sqrt(4 * gap), gap / dt);
        this.thrust = damp(this.thrust, this.speed / maxSpeed, 5, dt);
        const f = this.speed * dt / gap;
        if (!this.move({ x: a.x + f * (target.x - a.x), z: a.z + f * (target.z - a.z), yaw: heading })) this.stop();
    }

    protected sail(dt: number, forward: number, left: number, brake: boolean) {
        const a = this.boat;
        this.limited = this.straight || a.x > coast(a.z) - 11 ||
            (a.x > pier.end - 9 && a.z > pier.north - 9 && a.z < pier.south + 8) ||
            a.x < west + 10 || a.z < north + 10 || a.z > south - 10;
        if (this.assist && !this.braking) {
            this.contact = false;
            this.pilot(dt);
            return;
        }
        this.wheel = damp(this.wheel, .49 * left, 7, dt);
        if (this.docked) {
            if (forward <= .04 || brake) return;
            this.docked = false;
            this.braking = false;
        }
        if (this.lines > 0) {
            this.lines = Math.max(0, this.lines - 4 * dt);
            return;
        }
        const slow = this.braking || brake;
        if (slow) forward = 0;
        if (this.straight) forward = Math.max(0, forward);
        this.thrust = damp(this.thrust, forward, slow ? 16 : 5, dt);
        const limit = this.straight ? 2.45 : this.limited ? 3.15 : maxSpeed;
        const target = slow ? 0 : this.thrust * (this.thrust > 0 ? limit : 2.55);
        const accel = slow ? 6.8 : this.speed * forward < 0 ? 5.3 : !forward ? .48 + Math.abs(this.speed) * .32 :
            Math.abs(this.speed) > limit ? 4.5 : 2.85;
        this.speed = approachSpeed(this.speed, target, accel * dt);
        if (Math.abs(this.speed) < .012 && !forward) {
            this.speed = this.thrust = this.slip = 0;
            this.braking = false;
            return;
        }
        const steer = this.straight ? 0 : this.wheel / .49;
        const turn = steer * clamp(this.speed * .237, -1, 1);
        const yaw = a.yaw + turn * dt;
        this.slip = damp(this.slip, -.115 * turn * this.speed, 6, dt);
        const c = Math.cos(yaw), s = Math.sin(yaw);
        const next = { x: a.x + dt * (-this.speed * c + this.slip * s),
            z: a.z + dt * (this.speed * s + this.slip * c), yaw };
        const direction = Math.sign(this.speed);
        const backingOut = direction !== this.lastDirection;
        let moved = !this.contact || backingOut;
        if (moved) moved = this.move(next);
        if (!moved && backingOut) {
            // A glancing hit may block the swinging stern. Back out straight.
            moved = this.move({ x: a.x - dt * this.speed * Math.cos(a.yaw),
                z: a.z + dt * this.speed * Math.sin(a.yaw), yaw: a.yaw });
        }
        if (!moved && backingOut && this.previous) {
            // At a corner the last few centimetres of yaw may also need
            // undoing. Rejoin the last safe pose without snapping to it.
            const back = this.previous;
            const f = Math.min(1, dt * 1.6 / Math.max(.001, distance(back, a)));
            moved = this.move({ x: a.x + f * (back.x - a.x), z: a.z + f * (back.z - a.z),
                yaw: a.yaw + f * bearingDelta(back.yaw - a.yaw) });
        }
        this.contact = !moved;
        if (!moved) {
            this.lastDirection = direction;
            this.speed = this.thrust = this.slip = 0;
            this.braking = false;
        } else {
            this.lastDirection = direction;
            if (next.x < clear) this.straight = false;
        }
    }

    float(t: number, dt: number, reduced: boolean) {
        const { x, z, yaw } = this.boat;
        const s = Math.sin(yaw), c = Math.cos(yaw);
        const sample = (a: number, b: number) => waterLevel(x + a * c + b * s, z - a * s + b * c, t);
        const fore = sample(-2.25, 0), aft = sample(2.25, 0), port = sample(0, 1), star = sample(0, -1);
        const gain = this.docked ? 0 : (reduced ? .18 : 1) * smoothstep(distance(start, this.boat), 0, 5);
        this.heave = damp(this.heave, gain * (fore + aft + port + star) * .25, 6, dt);
        this.pitch = damp(this.pitch, gain * ((aft - fore) / 4.5 - .004 * Math.max(0, this.speed)), 5, dt);
        this.roll = damp(this.roll, gain * ((star - port) / 2 + .022 * this.wheel * this.speed), 5, dt);
        this.wake = damp(this.wake, Math.abs(this.speed) / maxSpeed, 2.4, dt);
    }
}
