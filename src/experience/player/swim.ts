import { MathUtils, Vector2, Vector3, Vector4 } from 'three';
import { seabed, shore, terrainBounds, type XZ } from '../world/land';
import { ladder, lowTarget, onPier, pier } from '../world/pier';
import { overWaterMesh, waterLevel } from '../world/tide';
import { rockCover } from '../world/cliff';
import { berth, bearingDelta } from './navigation';
import type { Companion } from './motion';

const { clamp, damp, lerp, smoothstep } = MathUtils;
// 65 cm brim plus forward head travel during a stroke.
const gap = 1.08;
const upper = pier.z - pier.halfWidth - gap, lower = pier.south + gap;
export const ladderApproach: XZ = [ladder.x + gap, ladder.z];
// Start south of the berth so walking straight out clears the landing.
const beachZ = -9;
export const shallows: XZ = [shore(beachZ) - .6, beachZ];
export type WaterAction = 'wade' | 'swim' | 'climb' | 'climbing' | 'descending' | null;

// The boat is always moored while Ray is in the water. Close the gaps
// between hull, fingers and stairs, including the space beneath the decks.
const outer = pier.end - gap;
const exclusion = [
    [outer, pier.entry, upper, lower],
    [outer, pier.join + gap, pier.north - .34 - gap, lower],
    [outer, ladderApproach[0], upper, pier.south + pier.landing + gap],
    [outer, berth.x + 2.8 + gap, upper, berth.z + 1.25 + gap],
];
export function inBay(x: number, z: number) {
    if (!overWaterMesh(x, z) || seabed(x, z) > .09) return false;
    return !exclusion.some(([l, r, n, s]) => x > l && x < r && z > n && z < s);
}

export function waterCrossing(x: number, z: number, a: number, b: number) {
    if (!inBay(a, b)) return false;
    // Intersect the whole segment with each expanded rectangle. Even a
    // centimetre between samples can cut across a fender at an oblique angle.
    for (const [l, r, n, s] of exclusion) {
        if (Math.max(x, a) <= l || Math.min(x, a) >= r || Math.max(z, b) <= n || Math.min(z, b) >= s) continue;
        if (x === a || z === b) return false;
        const dx = a - x, dz = b - z;
        const enter = Math.max(((dx > 0 ? l : r) - x) / dx, ((dz > 0 ? n : s) - z) / dz);
        const exit = Math.min(((dx > 0 ? r : l) - x) / dx, ((dz > 0 ? s : n) - z) / dz);
        if (enter < exit) return false;
    }
    if (Math.max(x, a) < terrainBounds.west || Math.max(z, b) < terrainBounds.north ||
        Math.min(z, b) > terrainBounds.south) return true;
    const count = Math.ceil(Math.hypot(a - x, b - z) / .1);
    for (let i = 1; i < count; i++) if (seabed(lerp(x, a, i / count), lerp(z, b, i / count)) > .09) return false;
    return true;
}

// Project onto the curved tide line, skipping the pier throat. When
// returning from the inner bay stay on the same side of the bridge.
export function beachEntry(x: number, z: number, returning = false): XZ {
    let best = Infinity, point = shallows;
    for (let b = terrainBounds.north + .5; b < terrainBounds.south; b += .25) {
        if (b > upper - .25 && b < lower + .25) continue;
        if (returning && x > outer && (b - pier.z) * (z - pier.z) < 0) continue;
        const a = shore(b) - .6;
        // Choose a beach for an automatic land/water transfer. A point at
        // the bottom of a cliff fissure may be wet but inaccessible on foot.
        if (rockCover(-.6, b) > .05) continue;
        const bed = seabed(a, b);
        if (bed < -.19 || bed > .03 || !inBay(a, b)) continue;
        const distance = (x - a) ** 2 + (z - b) ** 2;
        if (distance < best) {
            best = distance;
            point = [a, b];
        }
    }
    return point;
}

export function canDescend(ray: Companion) {
    return !ray.trial.active && !ray.swim.active && !ray.airborne && !ray.preparing && !ray.goal &&
        onPier(ray.x, ray.z) && ray.z > pier.south + .64;
}

type Mount = {
    x: number; y: number; z: number; yaw: number; time: number; down: boolean; deckYaw: number;
};
export const ladderDuration = 4.25;
export const rippleCount = 8;
const firstStep = ladder.rung - ladder.spacing * 3 + .026;
const deckX = lowTarget[0] - ladder.x;
// Ankle positions along the final five steps, relative to the ladder.
// Each boot stays at its world contact until the other one takes weight.
const steps = [
    { side: -1, start: .565, end: .693, x: -.31, height: .12 },
    { side:  1, start: .663, end: .794, x: -.64, height: .11 },
    { side: -1, start: .775, end: .885, x: -.96, height: .085 },
    { side:  1, start: .863, end: .963, x: deckX, height: .073 },
    { side: -1, start: .947, end: 1, x: deckX, height: .043 },
];

export class Swim {
    readonly ripples = Array.from({ length: rippleCount }, () => new Vector4(0, 0, -10, 0));
    readonly axes = Array.from({ length: rippleCount }, () => new Vector2());
    private rippleIndex = 0;
    private palm = new Vector3();
    active = false;
    afloat = false;
    depth = 0;
    level = 0;
    wet = 0;
    phase = 0;
    effort = 0;
    turn = 0;
    blend = 0;
    stand = 0;
    private held = 0;
    private mount: Mount | null = null;
    height = 0;
    time = 0;
    reduced = false;

    get climbing() { return this.mount !== null; }
    get descending() { return !!this.mount?.down; }
    get progress() { return this.mount ? this.mount.time / ladderDuration : 0; }
    // The sliding handrails retract before Ray's brim reaches the ladder.
    // Extend them again below his shoulders as he climbs.
    get railTop() {
        if (!this.climbing) return ladder.top;
        return lerp(ladder.top, clamp(this.height + .82, pier.low, ladder.top), smoothstep(this.progress, 0, .09));
    }
    get grip() { return smoothstep(this.progress, .08, .18) * (1 - smoothstep(this.progress, .68, .795)); }
    get stepping() { return smoothstep(this.progress, .11, .18); }
    get sway() {
        const t = this.progress;
        return .064 * Math.sin((t - .18) * Math.PI / .135) * this.grip +
            .05 * Math.sin((t - .62) * Math.PI / .098) * smoothstep(t,.55,.68) * (1 - smoothstep(t,.9,1));
    }
    get wade() { return this.active ? smoothstep(this.depth, .06, .67) * (1 - this.blend) : 0; }
    get stroke() { return this.phase % 1; }
    get pull() { return (1 - Math.cos(this.stroke * Math.PI * 2)) * .5; }
    get kick() { return smoothstep(this.stroke, .19, .47) * (1 - smoothstep(this.stroke, .5, .69)); }
    handStroke(side: number, target: Vector3) {
        const sweep = smoothstep(this.stroke, 0, .31) * (1 - smoothstep(this.stroke, .34, .62));
        const power = 1 - .27 * side * this.turn;
        const scull = Math.sin(this.phase * Math.PI * 2);
        return target.set(
            side * lerp(.54 + .052 * scull, .19 + .387 * sweep * power, this.effort),
            .647 + .042 * scull - .092 * this.pull * this.effort,
            lerp(.19 - .072 * scull, .59 - .46 * this.pull * power, this.effort)
        );
    }
    // Store the place and time of each disturbance. Turning or stopping
    // must not drag the ripples around with the character.
    splash(ray: Companion, across: number, ahead: number, strength: number) {
        const c = Math.cos(ray.yaw), s = Math.sin(ray.yaw);
        this.ripples[this.rippleIndex].set(ray.x - c * across - s * ahead,
            ray.z + s * across - c * ahead, this.time, strength * (this.reduced ? .38 : 1));
        const side = Math.sign(across);
        this.axes[this.rippleIndex].set(s * .55 - side * c, c * .55 + side * s).normalize();
        this.rippleIndex = (this.rippleIndex + 1) % rippleCount;
    }
    get pace() {
        const pulse = .29 * Math.sin((this.stroke - .39) * 2 * Math.PI);
        return lerp(2.47 - 1.23 * this.wade, 1.88 + pulse, this.blend);
    }
    get immersion() {
        if (this.climbing) return this.height;
        const bob = this.reduced ? 0 : .019 * Math.sin(this.time * 2.6) + .041 * this.effort * this.pull;
        return this.level - .658 + bob;
    }
    action(ray: Companion): WaterAction {
        if (this.climbing) return this.descending ? 'descending' : 'climbing';
        if (!this.active || ray.airborne || ray.preparing || ray.trial.active) return null;
        if (!ray.goal && Math.hypot(ray.x - ladderApproach[0], ray.z - ladder.z) < .95) return 'climb';
        return this.afloat ? 'swim' : 'wade';
    }
    sample(ray: Companion, dt: number) {
        this.time += dt;
        this.wet = Math.max(0, this.wet - dt);
        if (!this.active) return;
        const { x, z, speed } = ray;
        this.level = waterLevel(x, z, this.time);
        const bed = seabed(x, z);
        const depth = this.level - bed;
        this.depth = damp(this.depth, depth, 8, dt);
        this.wet = 5;
        const change = this.afloat ? this.depth < .55 : this.depth > .75;
        this.held = change ? this.held + dt : 0;
        if (this.held >= .25 - 1e-8) {
            this.afloat = !this.afloat;
            this.held = 0;
            this.stand = this.afloat ? 0 : 1;
            ray.gait.reset();
        }
        this.stand = Math.max(0, this.stand - dt * 1.8);
        this.blend = clamp(this.blend + dt * (this.afloat ? 3.2 : -2.6), 0, 1);
        this.effort = damp(this.effort, this.afloat ? smoothstep(speed, .04, 1.5) : 0, 6, dt);
        const prev = this.phase;
        this.phase += dt * (.38 + .46 * this.effort);
        if (this.afloat) {
            const crossed = (at: number) => Math.floor(prev - at) !== Math.floor(this.phase - at);
            if (crossed(.25) || crossed(.49) || (this.effort < .3 && crossed(.84))) {
                for (const side of [-1, 1]) {
                    const hand = this.handStroke(side, this.palm);
                    this.splash(ray, hand.x, hand.z, .43 + .47 * this.effort);
                }
            }
            if (crossed(.63)) this.splash(ray, 0, -.23, .28 + .52 * this.effort);
        }
        // Keep the face above crests during the debounce interval and the
        // soles above the bed on the return stroke.
        this.height = Math.max(bed, lerp(Math.max(bed, this.level - .83), this.immersion, this.blend));
    }
    grab(ray: Companion, navigating = false) {
        if (navigating) return this.mountLadder(ray, false);
        if (this.action(ray) !== 'climb') return false;
        ray.cancel();
        return this.mountLadder(ray, false);
    }
    descend(ray: Companion) {
        return this.mountLadder(ray, true);
    }
    private mountLadder(ray: Companion, down: boolean) {
        if (this.mount || ray.trial.active || ray.airborne || down === this.active) return false;
        if (down && Math.hypot(ray.x - lowTarget[0], ray.z - lowTarget[1]) > .02) return false;
        if (!down && Math.hypot(ray.x - ladderApproach[0], ray.z - ladder.z) >= .95) return false;
        this.mount = down
            ? { x: ladderApproach[0], z: ladder.z, y: 0, yaw: -Math.PI / 2, time: ladderDuration, down, deckYaw: ray.yaw }
            : { x: ray.x, y: this.height, z: ray.z, yaw: ray.yaw, time: 0, down, deckYaw: Math.PI / 2 };
        this.active = true;
        if (down) this.height = pier.low;
        ray.brake();
        ray.gait.reset();
        this.afloat = false;
        this.effort = this.turn = this.stand = 0;
        return true;
    }
    boot(side: number) {
        const t = this.progress;
        let y = firstStep, x = .102, swing = 0;
        for (let i = 0; i < 3; i++) {
            const start = .155 + i * .135;
            const lead = side === (i % 2 ? -1 : 1);
            const f = smoothstep(t, start + (lead ? 0 : .076), start + (lead ? .132 : .193));
            y += ladder.spacing * f;
            x += .064 * Math.sin(f * Math.PI);
        }
        for (const s of steps) {
            if (s.side !== side || t <= s.start) continue;
            const f = clamp((t - s.start) / (s.end - s.start), 0, 1);
            swing = Math.sin(Math.PI * f);
            x = lerp(x, s.x, smoothstep(f, .12, 1));
            y = lerp(y, pier.low, smoothstep(f, 0, .39)) + s.height * swing;
        }
        return { x: ladder.x + x, y, swing };
    }
    hand(side: number) {
        const t = this.progress;
        const start = side === 1 ? .21 : .31;
        const first = smoothstep(t, start, start + .096);
        const second = smoothstep(t, start + .245, start + .34);
        return {
            x: ladder.x - .265 * smoothstep(t, .579 + side * .019, .702 + side * .019),
            y: Math.min(this.railTop, .227 + side * .066 + .396 * first + .37 * second),
            out: .048 * Math.sin(Math.PI * (first + second)),
        };
    }
    climb(ray: Companion, dt: number) {
        const from = this.mount!;
        from.time = clamp(from.time + (from.down ? -dt : dt), 0, ladderDuration);
        const t = this.progress;
        this.time += dt;
        const align = smoothstep(t, 0, .175);
        const a = this.boot(1), b = this.boot(-1);
        const cross = smoothstep(t, .55, .695);
        const reach = .38 - .14 * smoothstep(t, .16, .51);
        ray.x = lerp(lerp(from.x, ladder.x + reach, align), (a.x + b.x) / 2, cross);
        ray.z = lerp(lerp(from.z, ladder.z, align), lowTarget[1], smoothstep(t, .75, 1)) + this.sway * .54;
        const west = Math.PI / 2;
        ray.yaw = west + bearingDelta(from.yaw - west) * (1 - smoothstep(t, 0, .13))
            + bearingDelta(from.deckYaw - west) * smoothstep(t, .895, 1);
        this.level = waterLevel(ray.x, ray.z, this.time);
        this.blend = from.down ? 1 - smoothstep(t, .03, .18) : Math.max(0, this.blend - dt * 1.9);
        this.wet = 5;
        const surface = from.down ? this.level - .658 : from.y;
        this.height = lerp(surface, firstStep, align);
        for (let i = 0; i < 3; i++) this.height += ladder.spacing * smoothstep(t, .18 + i * .135, .32 + i * .135);
        this.height += (pier.low - firstStep - ladder.spacing * 3) * smoothstep(t, .574, .695)
            + .027 * (a.swing + b.swing) - .051 * Math.sin(Math.PI * smoothstep(t, .65, .803));
        if (from.down ? t > 0 : t < 1) return;
        this.mount = null;
        ray.brake();
        ray.gait.reset();
        if (from.down) {
            this.depth = this.level - seabed(ray.x, ray.z);
            this.afloat = true;
            this.held = 0;
            this.splash(ray, 0, 0, 1);
        } else this.leave();
    }
    leave() {
        this.active = this.afloat = false;
        this.depth = this.held = this.effort = this.turn = this.blend = this.stand = 0;
    }
}
