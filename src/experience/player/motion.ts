import {
    barriers,
    capeClearance,
    tower,
    clamp,
    ground,
    intersects,
    ledgeAt,
    ledges,
    onPier,
    onBoards,
    roadDistance,
    smooth,
    studio,
    surface,
    type Barrier,
    type Ledge,
    XZ,
} from '../world/land';

import { crossesRail, dockLimits, lowTarget, pierAccess, pierTarget } from '../world/pier';
import { footing } from './footfalls';
import { SeaTrial } from './seaTrial';
import { beachEntry, canDescend, inBay, ladderApproach, shallows, Swim, waterCrossing } from './swim';
import { displays, exhibits, type Fixture } from '../world/fixtures';

import { layout, reading } from '../world/studioPlan';
import { clockFace } from '../world/clockPlan';
import { articleShelf } from '../world/mapwall/articles';
import { brakingRate, Gait, gravity, runSpeed, sprintSpeed } from './gait';
function approachPoint(id: (typeof exhibits)[number]) {
    const [x, z] = displays[id].approach;
    return { x: studio.x + x, z: studio.z + z };
}
export const places = {
    dock: { x: lowTarget[0], z: lowTarget[1] },
    shallows: { x: shallows[0], z: shallows[1] },
    studio: approachPoint('work'),
    mail: { x: studio.x + layout.mailX, z: studio.z + layout.mailZ + 1.4 },
    clock: { x: studio.x + clockFace.x, z: studio.z - 8.32 },
    articles: { x: studio.x + articleShelf.x - 0.65, z: studio.z - 8.32 },
    // Stop beside the cup, leaving the cover visible past Ray's hat.
    book: { x: studio.x + reading.table.x - 1.28, z: studio.z + reading.table.z + reading.table.rz + .7 },
    work: approachPoint('work'),
    scan: approachPoint('scan'),
    robot: approachPoint('robot'),
};
export type Destination = keyof typeof places;
export type Goal = Destination | XZ;
export function goalPoint(goal: Goal): XZ {
    return typeof goal === 'string' ? [places[goal].x, places[goal].z] : goal;
}
export function nearby(x: number, z: number): Fixture | null {
    const u = x - studio.x,
        v = z - studio.z;
    if (v >= layout.mailZ && Math.hypot(u - layout.mailX, v - layout.mailZ) < 2.05) return 'mail';
    if (v > layout.front - 1.0 && v < layout.porch + 0.5 && Math.abs(u - layout.door) < 1.75) return 'studio';
    if (v > layout.front - 0.2 || v < layout.back + 0.2 || u < layout.west + 0.2 || u > layout.east - 0.2)
        return null;
    if (v > clockFace.z && u < 11.85 && Math.hypot(u - clockFace.x, v - clockFace.z) < 2.32)
        return 'clock';
    if (v > articleShelf.z && Math.hypot(u - articleShelf.x, v - articleShelf.z) < 2.32)
        return 'articles';
    const table = reading.table;
    if (Math.hypot(Math.max(0, Math.abs(u - table.x) - table.rx),
                   Math.max(0, Math.abs(v - table.z) - table.rz)) <= 1) return 'book';
    let best: Fixture | null = null,
        distance = 2.78;
    for (const id of exhibits) {
        const d = Math.hypot(u - displays[id].x, v - displays[id].z);
        if (d < distance) {
            best = id;
            distance = d;
        }
    }
    return best;
}

// Extend the visit only along the western cape.
// A* and player input share the same clearance.
const bayBounds = { west: -30, east: 37.1, north: -47.75, south: 10 };
function northernLimit(x: number, z: number) {
    return z < -44 && x < 1 ? Math.max(z - bayBounds.north, capeClearance(x, z)) : z - bayBounds.north;
}
export function clearance(x: number, z: number) {
    const north = northernLimit(x, z);
    return Math.min(x - bayBounds.west, bayBounds.east - x, north, bayBounds.south - z);
}

export { dockLimits };
const cell = (x: number, z: number) => Math.floor(x / 3) * 256 + Math.floor(z / 3);
const cells = new Map<number, Barrier[]>();
for (const obstacle of barriers) {
    const { x, z, rx, rz } = obstacle;
    for (let u = x - rx - 0.7; u < x + rx + 0.7 + 3; u += 3)
        for (let v = z - rz - 0.7; v < z + rz + 0.7 + 3; v += 3) {
            const id = cell(u, v);
            const items = cells.get(id);
            if (items) items.push(obstacle);
            else cells.set(id, [obstacle]);
        }
}
const bootClearance = 0.36;
export function passable(x: number, z: number, margin = 0, over?: Ledge) {
    if (clearance(x, z) < 0) return false;
    if (!pierAccess(x, z)) return false;
    if (onPier(x, z)) return true;
    if (x < -3 && ground(x, z) < -0.19) return false;
    if (z < -60 && Math.hypot(x - tower.x, z - tower.z) < 2.51 + margin) return false;
    const rock = ledgeAt(x, z, bootClearance + margin);
    if (rock && rock !== over) return false;
    return !cells.get(cell(x, z))?.some((b) => intersects(x, z, b, 0.63 + margin));
}

// Snap exposed edges inward while preserving both axes on the three decks.
export function walkingTarget(x: number, z: number): XZ | null {
    if (clearance(x, z) < 0) return null;
    if (onPier(x, z)) return pierTarget(x, z);
    if (passable(x, z)) return [x, z];
    for (let radius = 0.18; radius <= 1.45; radius += 0.18) {
        for (let i = 0; i < 24; i++) {
            const a = (i * Math.PI) / 12,
                px = x + Math.cos(a) * radius,
                pz = z + Math.sin(a) * radius;
            if (passable(px, pz) && !onPier(px, pz)) return [px, pz];
        }
    }
    return null;
}

function canCross(x: number, z: number, a: number, b: number, over?: Ledge) {
    if (crossesRail(x, z, a, b)) return false;
    const length = Math.hypot(a - x, b - z),
        n = Math.ceil(length / 0.14);
    // Only the coast has a waterline and a discontinuous landing. All other
    // changes in floor height are behind a barrier or on the stair ramp.
    const coast = Math.min(x, a) < -3;
    let y = coast ? surface(x, z) : 0;
    for (let i = 1; i <= n; i++) {
        const px = x + ((a - x) * i) / n,
            pz = z + ((b - z) * i) / n,
            h = coast ? surface(px, pz) : 0;
        if (!passable(px, pz, i < n ? 0.006 : 0, over) || Math.abs(h - y) > 0.105 + (length / n) * 0.64)
            return false;
        y = h;
    }
    return true;
}

// A* over a half-metre grid. Penalise long grass and never cut across a dock edge.
export function findRoute(x: number, z: number, id: Goal): XZ[] {
    const [gx, gz] = goalPoint(id);
    if (!passable(gx, gz)) return [];
    // A route can start on a rock. Leave its footprint once, then use ordinary A*.
    const rock = ledgeAt(x, z, bootClearance);
    if (rock) {
        const [cx, cz] = rock.center;
        // Below the rim we must continue outwards, even if the goal is behind us.
        const [a, b] = ledgeAt(x, z) ? [gx, gz] : [x, z];
        const scale = (rock.radius + bootClearance + 0.01) / Math.hypot(a - cx, b - cz);
        const exit: XZ = [cx + (a - cx) * scale, cz + (b - cz) * scale];
        if (!passable(...exit) || !canCross(x, z, ...exit, rock)) return [];
        const route = findRoute(...exit, id);
        return route.length ? [exit, ...route] : [];
    }
    if ((typeof id !== 'string' || (onBoards(x, z) && onBoards(gx, gz))) && canCross(x, z, gx, gz))
        return [[gx, gz]];
    return gridRoute(x, z, gx, gz, canCross);
}

function gridRoute(x: number, z: number, gx: number, gz: number, cross: typeof waterCrossing): XZ[] {
    const goal = { x: gx, z: gz },
        key = (a: number, b: number) => a * 2000 + b;
    type Node = { x: number; z: number; cost: number; score: number; prev?: Node };
    const visited = new Map<number, number>();
    const queue: Node[] = [];
    const distance = (a: number, b: number) => Math.hypot(goal.x - a, goal.z - b);
    const enqueue = (a: number, b: number, cost: number, prev?: Node) => {
        if (cost >= (visited.get(key(a, b)) ?? Infinity)) return;
        visited.set(key(a, b), cost);
        const score = cost + distance(a, b) * 1.08;
        let lo = 0,
            hi = queue.length;
        while (lo < hi) {
            const mid = (lo + hi) >>> 1;
            if (queue[mid].score > score) lo = mid + 1;
            else hi = mid;
        }
        queue.splice(lo, 0, { x: a, z: b, cost, score, prev });
    };
    const startX = Math.round(x * 2) / 2,
        startZ = Math.round(z * 2) / 2;
    for (let i = -1; i <= 1; i++)
        for (let j = -1; j <= 1; j++) {
            const a = startX + i * 0.5,
                b = startZ + j * 0.5;
            if (cross(x, z, a, b)) enqueue(a, b, Math.hypot(a - x, b - z));
        }
    while (queue.length) {
        const cur = queue.pop()!;
        if (cur.cost !== visited.get(key(cur.x, cur.z))) continue;
        if (distance(cur.x, cur.z) < 0.65 && cross(cur.x, cur.z, goal.x, goal.z)) {
            const steps: XZ[] = [[goal.x, goal.z]];
            for (let p: Node | undefined = cur; p; p = p.prev) steps.push([p.x, p.z]);
            // Keep the shape of paths and remove zig-zags on straight segments.
            const path: XZ[] = [];
            while (steps.length) {
                let n = Math.min(steps.length, 8);
                while (n > 1 && !cross(x, z, ...steps[steps.length - n])) n--;
                steps.length -= n - 1;
                const point = steps.pop()!;
                [x, z] = point;
                path.push(point);
            }
            return path;
        }
        for (let i = -1; i <= 1; i++)
            for (let j = -1; j <= 1; j++) {
                const a = cur.x + i * 0.5,
                    b = cur.z + j * 0.5,
                    len = Math.hypot(i, j) * 0.5;
                if (!len || cur.cost + len >= (visited.get(key(a, b)) ?? Infinity)) continue;
                if (!cross(cur.x, cur.z, a, b)) continue;
                const penalty =
                    cross === waterCrossing || onBoards(a, b) || onPier(a, b) ? 0 : clamp(roadDistance(a, b) - 0.18, 0, 2) * 0.49;
                enqueue(a, b, cur.cost + len * (1 + penalty), cur);
            }
    }
    return [];
}

export const wrap = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));
function swimRoute(x: number, z: number, point: XZ): XZ[] {
    if (!inBay(...point)) return [];
    return waterCrossing(x, z, ...point) ? [point] : gridRoute(x, z, ...point, waterCrossing);
}

type Transfer = 'walk' | 'wade' | 'up' | 'down';
const approach = (current: number, target: number, rate: number, dt: number) =>
    current + clamp(target - current, -rate * dt, rate * dt);

const jumpHeight = 0.78;
const launchSpeed = Math.sqrt(2 * gravity * jumpHeight);
const ascent = launchSpeed / gravity;
const jumpBuffer = 0.12;
const absorbTime = 0.062;
const recovery = 0.24;
const climbTime = 0.34;
type JumpAim = { rock: Ledge; heading: number; remaining: number };
type Climb = { x: number; y: number; z: number; target: XZ; top: number; time: number };

// Only assist jumps aimed at a reachable crown. A facing check lets someone
// stop at the lip and press jump without having to keep pushing into the wall.
function jumpAim(x: number, y: number, z: number, heading: number, speed: number): JumpAim | null {
    const dx = -Math.sin(heading), dz = -Math.cos(heading);
    for (const rock of ledges) {
        const rise = rock.top - y;
        if (rise < 0.1 || rise > 1.3) continue;
        const u = rock.center[0] - x, v = rock.center[1] - z;
        const distance = Math.hypot(u, v);
        if (u * dx + v * dz < 0.48 * distance || Math.abs(u * dz - v * dx) > rock.radius + 0.22) continue;
        const remaining = ascent + Math.sqrt(2 * Math.max(0, jumpHeight - rise) / gravity);
        const reach = Math.max(bootClearance + 0.32, speed * remaining + 0.18);
        if (distance - rock.radius <= reach) return { rock, heading, remaining };
    }
    return null;
}

export class Companion {
    boatAsset: 'loading' | 'ready' | 'retry' = 'loading';
    trial = new SeaTrial();
    swim = new Swim();
    private transfer: { kind: Transfer; remaining: number } | null = null;
    readonly gait = new Gait();
    x = 0;
    z = 0;
    yaw = Math.PI + 0.28;
    viewYaw = 0;
    speed = 0;
    distance = 0;
    private direction = 0;
    private edgeAxis: 'x' | 'z' | null = null;
    boundaryHits = 0;
    goal: Goal | null = null;
    path: XZ[] = [];
    keys = new Set<string>();
    stick: { x: number; y: number; sprint?: number } = { x: 0, y: 0 };
    // Only flight has an independent world height. Slopes, stairs and decks
    // keep their existing contact surface while walking.
    private flightY: number | null = null;
    private launchY = 0;
    private launchPace = 0;
    private inJump = false;
    flightTime = 0;
    private windup = 0;
    private windupTime = 0;
    private impactSpeed = 0;
    private buffered = 0;
    private aim: JumpAim | null = null;
    private grace = 0;
    private climb: Climb | null = null;
    verticalSpeed = 0;
    landing = 0;

    get floor() {
        if (this.trial.active) return this.trial.height;
        if (this.swim.active) return this.swim.height;
        return ledgeAt(this.x, this.z)?.top ?? surface(this.x, this.z);
    }
    get y() {
        return this.flightY ?? this.floor;
    }
    get airborne() {
        return this.flightY !== null;
    }
    get climbing() {
        return this.climb ? this.climb.time / climbTime : null;
    }
    // Pelvis travel in metres. The push ends at launch speed, and the first
    // part of the landing arrests the incoming speed with constant deceleration.
    get compression() {
        if (this.windup) {
            const pushTime = this.windupTime * 0.36;
            const depth = launchSpeed * pushTime / 2;
            if (this.windup < pushTime) return depth * (1 - (1 - this.windup / pushTime) ** 2);
            return depth * (1 - smooth(this.windup, pushTime, this.windupTime));
        }
        const t = recovery - this.landing;
        const depth = this.impactSpeed * absorbTime / 2;
        if (t < absorbTime) return depth * (1 - (1 - t / absorbTime) ** 2);
        return depth * (1 - smooth(t, absorbTime, recovery));
    }
    get preparing() {
        return this.windup > 0;
    }
    get preparation() {
        return this.windup ? 1 - this.windup / this.windupTime : 0;
    }
    get timeToGround() {
        if (this.flightY === null) return 0;
        const floor = this.aim?.rock.top ?? this.floor;
        const speed = this.verticalSpeed;
        return (speed + Math.sqrt(Math.max(0, speed * speed + 2 * gravity * (this.flightY - floor)))) / gravity;
    }
    get flightPhase() {
        return clamp(0.5 - this.verticalSpeed / (2 * launchSpeed), 0, 1);
    }
    get jumping() {
        return this.inJump;
    }
    private get forward() {
        return clamp(Number(this.keys.has('KeyW')) - Number(this.keys.has('KeyS')) + this.stick.y, -1, 1);
    }
    private get left() {
        return clamp(Number(this.keys.has('KeyA')) - Number(this.keys.has('KeyD')) - this.stick.x, -1, 1);
    }
    jump() {
        if (this.trial.active || this.swim.active || this.preparing) return false;
        if (this.airborne && !this.grace) {
            if (this.verticalSpeed >= 0 && !this.climb) return false;
            this.buffered = jumpBuffer;
        } else if (this.airborne) this.takeOff();
        else this.prepare();
        this.cancel();
        return true;
    }
    private prepare() {
        this.buffered = 0;
        this.gait.pushOff();
        this.windupTime = 0.145 - 0.075 * smooth(this.speed, 0, runSpeed);
        // A second press during recovery can use the flexion already present.
        const depth = launchSpeed * this.windupTime * 0.18;
        this.windup = this.windupTime * (1 - 0.64 * Math.min(1, this.compression / depth));
        this.landing = 0;
    }
    private takeOff() {
        if (this.grace) this.gait.pushOff();
        this.windup = this.buffered = this.grace = this.landing = 0;
        this.launchY = this.flightY = this.y;
        this.inJump = true;
        this.flightTime = 0;
        this.verticalSpeed = launchSpeed;
        const input = Math.min(1, Math.hypot(this.forward, this.left));
        const heading = input ? this.viewYaw + Math.atan2(this.left, this.forward)
            : this.speed > 0.2 ? this.direction : this.yaw;
        // Keep the velocity of a run (including a route). Provide a push-off
        // when the last grounded collision already brought us to a stop.
        this.aim = jumpAim(this.x, this.launchY, this.z, heading, Math.max(this.speed, input * 3.6));
        const push = this.aim ? 2.65 : input * 2.2;
        if (this.speed < push) {
            this.direction = heading;
            this.speed = push;
        }
        this.launchPace = Math.max(runSpeed, this.speed);
        // Shorten a close sprint jump at push-off. Keep the extra range
        // when the far ledge actually needs it.
        if (this.aim) {
            const [x, z] = this.aim.rock.center;
            const toCrown = Math.hypot(x - this.x, z - this.z) / this.aim.remaining;
            this.launchPace = clamp(toCrown, runSpeed, this.launchPace);
            this.speed = Math.min(this.speed, this.launchPace);
        }
    }
    private land() {
        this.inJump = false;
        this.flightTime = 0;
        this.impactSpeed = this.climb ? 1.4 : Math.min(4.35, Math.max(0, -this.verticalSpeed));
        // Plant the lead foot on a small crown before accelerating again.
        if (this.aim && ledgeAt(this.x, this.z) === this.aim.rock) this.speed = Math.min(1.85, this.speed);
        this.aim = null;
        this.flightY = this.climb = null;
        this.verticalSpeed = this.grace = 0;
        this.landing = recovery;
        this.gait.touchDown(this.speed);
        if (this.buffered > 0) this.prepare();
    }
    private catchEdge(rock: Ledge) {
        const [cx, cz] = rock.center;
        const length = Math.hypot(cx - this.x, cz - this.z);
        const nx = (cx - this.x) / length, nz = (cz - this.z) / length;
        const reach = rock.radius - 0.38;
        const target: XZ = [cx - nx * reach, cz - nz * reach];
        if (!canCross(this.x, this.z, ...target, rock)) return false;
        this.aim = null;
        this.climb = { x: this.x, z: this.z, y: this.y, target, top: rock.top, time: 0 };
        this.speed = this.verticalSpeed = this.grace = 0;
        return true;
    }
    private pullUp(c: Climb, dt: number) {
        c.time += dt;
        const t = Math.min(1, c.time / climbTime);
        const reach = smooth(t, 0.32, 1);
        const [x, z] = c.target;
        this.yaw += clamp(wrap(Math.atan2(c.x - x, c.z - z) - this.yaw), -12 * dt, 12 * dt);
        this.x = c.x + (x - c.x) * reach;
        this.z = c.z + (z - c.z) * reach;
        this.flightY = c.y + (c.top - c.y) * smooth(t, 0, 0.65) + 0.08 * Math.sin(t * Math.PI);
        if (t === 1) this.land();
    }
    private clearRim(y: number) {
        const rock = ledgeAt(this.x, this.z, bootClearance);
        if (!rock || y >= rock.top) return;
        const dx = this.x - rock.center[0], dz = this.z - rock.center[1];
        const radius = Math.hypot(dx, dz);
        if (radius <= rock.radius) return;
        // A slow step or an abrupt stop still needs room for both boots below the lip.
        const fallTime = Math.sqrt((2 * (rock.top - y)) / gravity);
        const clearance = Math.min(bootClearance + 0.001, 1.85 * fallTime);
        const shift = (rock.radius + clearance - radius) / radius;
        if (shift <= 0) return;
        const x = this.x + dx * shift, z = this.z + dz * shift;
        if (canCross(this.x, this.z, x, z, rock)) {
            this.x = x;
            this.z = z;
        }
    }

    private get pace() {
        if (this.swim.active) return this.swim.pace;
        if (onBoards(this.x, this.z)) return 3.12;
        if (onPier(this.x, this.z)) return 3.15;
        if (this.airborne) return this.launchPace;
        if (ledgeAt(this.x, this.z)) return runSpeed;
        const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1 : this.stick.sprint ?? 0;
        const speed = this.goal ? runSpeed : runSpeed + (sprintSpeed - runSpeed) * sprint;
        const floor = footing(this.x, this.z);
        return speed * (floor === 'dry' ? 0.88 : floor === 'wet' ? 0.96 : floor === 'water' ? 0.63 : 1);
    }
    get near() {
        return this.swim.active || this.trial.active || this.airborne || this.preparing ? null : nearby(this.x, this.z);
    }
    cancel() {
        this.transfer = null;
        this.goal = null;
        this.path = [];
    }
    brake() {
        this.aim = null;
        this.windup = this.buffered = 0;
        this.speed = 0;
        this.keys.clear();
        this.stick = { x: 0, y: 0 };
    }
    reset() {
        this.trial = new SeaTrial();
        this.swim = new Swim();
        this.brake();
        this.land();
        this.gait.reset();
        this.landing = 0;
        this.edgeAxis = null;
        this.x = this.z = this.distance = this.viewYaw = 0;
        this.yaw = Math.PI + 0.28;
        this.cancel();
    }
    go(id: Goal) {
        if (this.trial.active || this.swim.climbing) return false;
        if (this.swim.active) {
            const point = goalPoint(id);
            if (onPier(...point)) {
                const deck = id === 'dock' ? [lowTarget] : findRoute(...lowTarget, id);
                return this.navigate(id, swimRoute(this.x, this.z, ladderApproach), 'up', deck);
            }
            const entry = beachEntry(this.x, this.z, true);
            const swim = swimRoute(this.x, this.z, entry);
            if (id === 'shallows') return this.navigate(entry, swim);
            return this.navigate(id, swim, 'walk', findRoute(...entry, id));
        }
        const route = this.climb ? findRoute(...this.climb.target, id) : findRoute(this.x, this.z, id);
        return this.navigate(id, route);
    }
    // One destination, one visible trace. Consume the transfer exactly once,
    // at the last validated point of the first part of the route.
    private navigate(id: Goal, route: XZ[], kind?: Transfer, onward: XZ[] = []) {
        if (!route.length || (kind && !onward.length)) return false;
        this.transfer = kind ? { kind, remaining: onward.length } : null;
        this.windup = this.buffered = 0;
        this.aim = null;
        this.keys.clear();
        this.stick = { x: 0, y: 0 };
        this.path = kind ? route.concat(onward) : route;
        this.goal = id;
        return true;
    }
    selectWater(point: XZ) {
        if (this.trial.active || this.swim.climbing || !inBay(...point)) return false;
        if (this.swim.active) return this.navigate(point, swimRoute(this.x, this.z, point));
        if (onPier(this.x, this.z)) {
            return this.navigate(point, findRoute(this.x, this.z, lowTarget), 'down', swimRoute(...ladderApproach, point));
        }
        const entry: XZ = inBay(this.x, this.z) && ground(this.x, this.z) < 0
            ? [this.x, this.z] : beachEntry(...point);
        const start: XZ = this.climb?.target ?? [this.x, this.z];
        return this.navigate(point, findRoute(...start, entry), 'wade', swimRoute(...entry, point));
    }
    descend() {
        if (!canDescend(this)) return false;
        return this.navigate(ladderApproach, findRoute(this.x, this.z, lowTarget), 'down', [ladderApproach]);
    }
    private paddle(forward: number, left: number, dt: number) {
        const input = Math.min(1, Math.hypot(forward, left));
        const angle = input ? wrap(this.viewYaw + Math.atan2(left, forward) - this.yaw) : 0;
        const rate = this.swim.afloat ? 4.4 : 10;
        this.yaw += clamp(angle, -rate * dt, rate * dt);
        const target = input * this.pace * Math.max(0, Math.cos(angle));
        this.speed = approach(this.speed, target, this.swim.afloat ? 4.8 : 12, dt);
        this.direction = this.yaw;
        const dx = -Math.sin(this.yaw) * this.speed * dt, dz = -Math.cos(this.yaw) * this.speed * dt;
        const move = (u: number, v: number) => {
            if (!waterCrossing(this.x, this.z, this.x + u, this.z + v)) return false;
            this.x += u;
            this.z += v;
            this.distance += Math.hypot(u, v);
            return true;
        };
        if (move(dx, dz) || (Math.abs(dx) > .0001 && move(dx, 0)) ||
            (Math.abs(dz) > .0001 && move(0, dz))) return;
        this.speed = 0;
    }
    private walk(forward: number, left: number, dt: number) {
        const input = Math.min(1, Math.hypot(forward, left));
        if (!input && this.speed === 0) return;
        const desired = this.viewYaw + Math.atan2(left, forward);
        const pace = this.pace;
        let reversing = false;
        if (this.airborne) {
            if (this.aim && input && Math.cos(desired - this.aim.heading) < 0.54) this.aim = null;
            // Limit the change in velocity, including reversals. Releasing the
            // stick leaves momentum instead of braking in the middle of a jump.
            let vx = -Math.sin(this.direction) * this.speed;
            let vz = -Math.cos(this.direction) * this.speed;
            const ax = -Math.sin(desired) * input * pace - vx;
            const az = -Math.cos(desired) * input * pace - vz;
            const control = Math.cos(desired - this.direction) < 0 ? 8 : 11;
            const factor = Math.min(1, (input ? control : 1.8) * dt / Math.max(0.0001, Math.hypot(ax, az)));
            vx += factor * ax;
            vz += factor * az;
            this.speed = Math.hypot(vx, vz);
            if (this.speed > 0.001) this.direction = Math.atan2(-vx, -vz);
        } else if (input) {
            // Carve a short arc on a normal turn. For a reversal, plant the
            // foot and bleed speed before pushing off in the other direction.
            const turn = wrap(desired - this.direction);
            if (this.speed < 0.25) this.direction = desired;
            else if (Math.abs(turn) > 2.18) {
                reversing = true;
                this.speed = Math.max(0, this.speed - 38 * dt);
                if (!this.speed) this.direction = desired;
            } else {
                const rate = 19 - 7 * smooth(this.speed, 1, sprintSpeed);
                this.direction += clamp(turn, -rate * dt, rate * dt);
            }
        }
        const dx = -Math.sin(this.direction),
            dz = -Math.cos(this.direction);
        const gap = clearance(this.x, this.z);
        const towardsEdge = clearance(this.x + dx, this.z + dz) < gap - 0.01;
        if (towardsEdge && gap < 0.6 && !this.edgeAxis) {
            this.boundaryHits++;
            this.edgeAxis = Math.min(this.x - bayBounds.west, bayBounds.east - this.x) === gap ? 'x' : 'z';
        }
        const limit = towardsEdge ? Math.sqrt(26 * Math.max(0, gap - 0.045)) : pace;
        if (this.airborne) this.speed = Math.min(this.speed, limit);
        else if (!input && !this.preparing && !this.landing && !ledgeAt(this.x, this.z))
            this.speed = Math.min(towardsEdge ? limit : this.speed, this.gait.brakeSpeed(this.speed, dt));
        else if (!reversing && (input || !this.preparing)) {
            const acceleration = this.speed >= runSpeed && input ? 9 : 18;
            this.speed = approach(this.speed, Math.min(input * pace, limit), input ? acceleration : brakingRate, dt);
        }
        const facing = input && !this.airborne ? desired : this.direction;
        const yawStep = (this.airborne ? 8 : 16) * dt;
        this.yaw += clamp(wrap(facing - this.yaw), -yawStep, yawStep);
        const length = this.speed * dt;
        let a = this.x + dx * length, b = this.z + dz * length;
        if (this.aim) {
            const { rock, remaining } = this.aim;
            const [cx, cz] = rock.center;
            const high = rock.top > this.launchY + jumpHeight;
            if (high && Math.hypot(a - cx, b - cz) < rock.radius + 0.48 &&
                this.y >= rock.top - 0.62 && this.catchEdge(rock)) return;
            // Predict the landing, and correct only the part outside the safe
            // footprint. Steering away cancels this help. Never change the arc.
            const t = Math.max(dt, remaining);
            const u = cx - (this.x + dx * this.speed * t);
            const v = cz - (this.z + dz * this.speed * t);
            const miss = Math.hypot(u, v);
            const margin = rock.radius * 0.22;
            if (miss > margin) {
                const adjust = Math.min((miss - margin) / t, 2.65) * dt / miss;
                a += u * adjust;
                b += v * adjust;
            }
            this.aim.remaining -= dt;
        }
        const rock = ledgeAt(a, b, bootClearance);
        const move = (x: number, z: number) => {
            const ledge = ledgeAt(x, z, bootClearance);
            if (ledge && this.y < ledge.top) {
                // Allow walking back out of the clearance ring after a drop.
                const [cx, cz] = ledge.center;
                if (Math.hypot(x - cx, z - cz) <= Math.hypot(this.x - cx, this.z - cz)) return false;
            }
            if (!canCross(this.x, this.z, x, z, ledge)) {
                // Only continued manual input can walk off the shallow shelf.
                if (!input || this.airborne || this.preparing || ground(x, z) >= -.19 ||
                    !inBay(this.x, this.z) || !inBay(x, z)) return false;
                this.swim.active = true;
                this.edgeAxis = null;
            }
            if (!this.airborne) this.distance += Math.hypot(x - this.x, z - this.z);
            this.x = x;
            this.z = z;
            return true;
        };
        if (move(a, b)) return;
        if (rock) {
            if (this.aim?.rock === rock) return;
            // Project an oblique impact onto the circular rim instead of
            // picking an arbitrary world axis or losing all forward speed.
            const [cx, cz] = rock.center;
            const distance = Math.hypot(this.x - cx, this.z - cz);
            const tx = (this.z - cz) / distance, tz = (cx - this.x) / distance;
            const tangent = dx * tx + dz * tz;
            if (Math.abs(tangent) > 0.38 &&
                move(this.x + tx * tangent * length, this.z + tz * tangent * length)) return;
            if (!this.airborne) this.speed = 0;
            return;
        }
        // Slide alongside a rail or wall without clipping through it.
        if (Math.abs(dx) > 0.3 && move(a, this.z)) return;
        if (Math.abs(dz) > 0.3 && move(this.x, b)) return;
        this.speed = 0;
    }
    step(dt: number) {
        if (this.trial.active) return this.trial.step(this, dt, this.forward, this.left);
        if (this.swim.climbing) return this.swim.climb(this, dt);
        const distance = this.distance, yaw = this.yaw, flying = this.airborne;
        const released = !this.goal && !this.preparing && !this.landing && !this.forward && !this.left;
        this.integrate(dt);
        if (this.swim.climbing) return;
        this.swim.sample(this, dt);
        if (this.swim.active) {
            const water = this.swim;
            water.turn += (clamp(wrap(this.yaw - yaw) / (dt * 4.4), -1, 1) - water.turn) * (1 - Math.exp(-dt * 10));
            if (!this.goal && ground(this.x, this.z) >= -.15 && passable(this.x, this.z)) {
                water.leave();
            } else if (water.afloat) return;
        }
        if (flying && !this.airborne) return;
        this.gait.advance(dt, this.distance - distance, wrap(this.yaw - yaw), this.airborne, released);
    }
    private integrate(dt: number) {
        this.landing = Math.max(0, this.landing - dt);
        this.buffered = Math.max(0, this.buffered - dt);
        if (this.climb) {
            this.pullUp(this.climb, dt);
            return;
        }
        if (this.windup) {
            this.windup -= dt;
            if (this.windup <= 0) this.takeOff();
        }
        const support = !this.airborne && ledgeAt(this.x, this.z);
        this.advance(dt);
        if (this.climb) return;
        if (support && !ledgeAt(this.x, this.z)) {
            this.landing = 0;
            this.flightY = support.top;
            this.launchPace = runSpeed;
            if (this.preparing) this.takeOff();
            else {
                this.gait.pushOff();
                this.grace = 0.1;
            }
        }
        if (this.flightY === null) return;
        this.flightTime += dt;
        this.grace = Math.max(0, this.grace - dt);
        this.flightY += this.verticalSpeed * dt - 0.5 * gravity * dt * dt;
        this.verticalSpeed -= gravity * dt;
        if (this.verticalSpeed <= 0) {
            this.clearRim(this.flightY);
            if (this.flightY <= this.floor) this.land();
        }
    }
    private advance(dt: number) {
        const forward = this.forward, left = this.left;
        if (this.goal && (forward || left)) this.cancel();
        // On the northeast bend the road runs close to the east edge. Moving
        // back south should re-arm the north edge independently of that road.
        if (this.edgeAxis) {
            const gap =
                this.edgeAxis === 'x'
                    ? Math.min(this.x - bayBounds.west, bayBounds.east - this.x)
                    : Math.min(northernLimit(this.x, this.z), bayBounds.south - this.z);
            if (gap > 1.65) this.edgeAxis = null;
        }
        let move = 0;
        if (this.goal) {
            const [x, z] = this.path[0];
            const dist = Math.hypot(x - this.x, z - this.z);
            if (dist < 0.012) {
                const change = this.transfer && this.path.length === this.transfer.remaining + 1;
                if (this.airborne && (change || this.path.length === 1)) return;
                if (this.swim.active || change) { this.x = x; this.z = z; }
                this.path.shift();
                if (change && this.transfer) {
                    const { kind } = this.transfer;
                    this.transfer = null;
                    if (kind === 'walk') this.swim.leave();
                    if (kind === 'wade') this.swim.active = true;
                    if (kind === 'up') this.swim.grab(this, true);
                    if (kind === 'down') this.swim.descend(this);
                } else if (!this.path.length) {
                    this.brake();
                    this.cancel();
                }
                return;
            }
            // Anticipate bends without cutting across the validated route.
            let heading = Math.atan2(this.x - x, this.z - z);
            let bend = 0;
            if (this.path.length > 1) {
                const [nx, nz] = this.path[1];
                bend = wrap(Math.atan2(x - nx, z - nz) - heading);
                heading += bend * 0.48 * clamp(1 - dist / 1.45, 0, 1);
            }
            const turn = wrap(heading - this.yaw);
            this.yaw += clamp(turn, -8 * dt, 8 * dt);
            this.direction = heading;
            const limit = this.pace;
            const targetSpeed =
                this.path.length === 1
                    ? Math.sqrt(21 * dist)
                    : limit / (1 + Math.abs(bend) * Math.max(0, 1 - dist / 2.4));
            const desired = Math.min(limit, targetSpeed) * Math.max(0, Math.cos(turn));
            this.speed = approach(this.speed, desired, desired > this.speed ? 10.2 : 17, dt);
            move = Math.min(dist, this.speed * dt * clamp(1.5 - Math.abs(turn), 0, 1));
            if (!this.airborne) this.distance += move;
            this.x += ((x - this.x) * move) / dist;
            this.z += ((z - this.z) * move) / dist;
        } else if (this.swim.active) {
            this.paddle(forward, left, dt);
        } else {
            this.walk(forward, left, dt);
        }
    }
}
