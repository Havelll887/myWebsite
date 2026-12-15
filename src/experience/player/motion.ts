import {
    barriers,
    clamp,
    ground,
    intersects,
    onPier,
    onBoards,
    pier,
    roadDistance,
    studio,
    surface,
    type Barrier,
    XZ,
} from '../world/land';

import { displays, exhibits, type Fixture } from '../world/fixtures';

import { layout, reading } from '../world/studioPlan';
import { clockFace } from '../world/clockPlan';
function approachPoint(id: (typeof exhibits)[number]) {
    const [x, z] = displays[id].approach;
    return { x: studio.x + x, z: studio.z + z };
}
export const places = {
    dock: { x: -15, z: -16 },
    studio: approachPoint('work'),
    mail: { x: studio.x + layout.mailX, z: studio.z + layout.mailZ + 1.4 },
    clock: { x: studio.x + clockFace.x, z: studio.z - 8.32 },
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
    if (v >= layout.porch && Math.hypot(u - layout.mailX, v - layout.mailZ) < 2.05) return 'mail';
    if (v > layout.front - 1.0 && v < layout.porch + 0.5 && Math.abs(u - layout.door) < 1.75) return 'studio';
    if (v > layout.front - 0.2 || v < layout.back + 0.2 || u < layout.west + 0.2 || u > layout.east - 0.2)
        return null;
    if (v > clockFace.z && u < 11.85 && Math.hypot(u - clockFace.x, v - clockFace.z) < 2.32)
        return 'clock';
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

// Keep the workshop, lighthouse and hamlet visible beyond the open coastline.
// A* and player input share the same clearance.
const bayBounds = { west: -19, east: 37.1, north: -47.75, south: 10 };
export function clearance(x: number, z: number) {
    return Math.min(x - bayBounds.west, bayBounds.east - x, z - bayBounds.north, bayBounds.south - z);
}

// Keep Ray clear of the ropes, lanterns and end of the pier.
export const dockLimits = { end: pier.end + 1.09, halfLane: pier.halfWidth - 0.965 };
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
export function passable(x: number, z: number, margin = 0) {
    if (clearance(x, z) < 0) return false;
    const side = Math.abs(z - pier.z);
    if (x <= pier.entry && side < pier.halfWidth + 0.87) {
        return x >= dockLimits.end && side <= dockLimits.halfLane;
    }
    // Round the ends of the two ropes so a diagonal approach cannot cut a post.
    if (x < pier.entry + 0.46 && Math.hypot(x + 7.1, side - 1.21) < 1.035) return false;
    if (x < -3 && ground(x, z) < 0.155) return false;
    return !cells.get(cell(x, z))?.some((b) => intersects(x, z, b, 0.63 + margin));
}

// Edge clicks on a narrow deck mean the nearest safe lane, not the water below.
export function walkingTarget(x: number, z: number): XZ | null {
    if (clearance(x, z) < 0) return null;
    if (onPier(x, z)) return [clamp(x, dockLimits.end, pier.entry), pier.z];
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

function canCross(x: number, z: number, a: number, b: number) {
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
        if (!passable(px, pz, i < n ? 0.006 : 0) || Math.abs(h - y) > 0.105 + (length / n) * 0.64)
            return false;
        y = h;
    }
    return true;
}

// A* over a half-metre grid. Penalise long grass and never cut across a dock edge.
export function findRoute(x: number, z: number, id: Goal): XZ[] {
    const [gx, gz] = goalPoint(id);
    if (!passable(gx, gz)) return [];
    if ((typeof id !== 'string' || (onBoards(x, z) && onBoards(gx, gz))) && canCross(x, z, gx, gz))
        return [[gx, gz]];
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
            if (canCross(x, z, a, b)) enqueue(a, b, Math.hypot(a - x, b - z));
        }
    while (queue.length) {
        const cur = queue.pop()!;
        if (cur.cost !== visited.get(key(cur.x, cur.z))) continue;
        if (distance(cur.x, cur.z) < 0.65 && canCross(cur.x, cur.z, goal.x, goal.z)) {
            const steps: XZ[] = [[goal.x, goal.z]];
            for (let p: Node | undefined = cur; p; p = p.prev) steps.push([p.x, p.z]);
            // Keep the shape of paths and remove zig-zags on straight segments.
            const path: XZ[] = [];
            while (steps.length) {
                let n = Math.min(steps.length, 8);
                while (n > 1 && !canCross(x, z, ...steps[steps.length - n])) n--;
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
                if (!canCross(cur.x, cur.z, a, b)) continue;
                const penalty =
                    onBoards(a, b) || onPier(a, b) ? 0 : clamp(roadDistance(a, b) - 0.18, 0, 2) * 0.49;
                enqueue(a, b, cur.cost + len * (1 + penalty), cur);
            }
    }
    return [];
}

export const wrap = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));
const approach = (current: number, target: number, rate: number, dt: number) =>
    current + clamp(target - current, -rate * dt, rate * dt);

export class Companion {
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
    stick = { x: 0, y: 0 };

    private get pace() {
        if (onBoards(this.x, this.z)) return 3.12;
        return onPier(this.x, this.z) ? 3.15 : 4.4;
    }
    get near() {
        return nearby(this.x, this.z);
    }
    cancel() {
        this.goal = null;
        this.path = [];
    }
    brake() {
        this.speed = 0;
        this.keys.clear();
        this.stick = { x: 0, y: 0 };
    }
    reset() {
        this.edgeAxis = null;
        this.x = this.z = this.distance = this.viewYaw = 0;
        this.yaw = Math.PI + 0.28;
        this.brake();
        this.cancel();
    }
    go(id: Goal) {
        const route = findRoute(this.x, this.z, id);
        if (!route.length) return false;
        this.keys.clear();
        this.stick = { x: 0, y: 0 };
        this.path = route;
        this.goal = id;
        return true;
    }
    private walk(forward: number, left: number, dt: number) {
        const input = Math.min(1, Math.hypot(forward, left));
        if (input) this.direction = this.viewYaw + Math.atan2(left, forward);
        if (!input && this.speed === 0) return;
        const dx = -Math.sin(this.direction),
            dz = -Math.cos(this.direction);
        const gap = clearance(this.x, this.z);
        const towardsEdge = clearance(this.x + dx, this.z + dz) < gap - 0.01;
        if (towardsEdge && gap < 0.6 && !this.edgeAxis) {
            this.boundaryHits++;
            this.edgeAxis = Math.min(this.x - bayBounds.west, bayBounds.east - this.x) === gap ? 'x' : 'z';
        }
        const pace = this.pace;
        const target = Math.min(input * pace, towardsEdge ? Math.sqrt(26 * Math.max(0, gap - 0.045)) : pace);
        this.speed = approach(this.speed, target, this.keys.has('Space') ? 50 : input ? 18 : 24, dt);
        this.yaw += clamp(wrap(this.direction - this.yaw), -12 * dt, 12 * dt);
        const length = this.speed * dt;
        const a = this.x + dx * length,
            b = this.z + dz * length;
        const move = (x: number, z: number) => {
            if (!canCross(this.x, this.z, x, z)) return false;
            this.distance += Math.hypot(x - this.x, z - this.z);
            this.x = x;
            this.z = z;
            return true;
        };
        if (move(a, b)) return;
        // Slide alongside a rail or wall without clipping through it.
        if (Math.abs(dx) > 0.3 && move(a, this.z)) return;
        if (Math.abs(dz) > 0.3 && move(this.x, b)) return;
        this.speed = 0;
    }
    step(dt: number) {
        const held = (key: string) => Number(this.keys.has(key));
        const forward = held('Space') ? 0 : clamp(held('KeyW') - held('KeyS') + this.stick.y, -1, 1);
        const left = held('Space') ? 0 : clamp(held('KeyA') - held('KeyD') - this.stick.x, -1, 1);
        if (this.goal && (forward || left || held('Space'))) this.cancel();
        // On the northeast bend the road runs close to the east edge. Moving
        // back south should re-arm the north edge independently of that road.
        if (this.edgeAxis) {
            const gap =
                this.edgeAxis === 'x'
                    ? Math.min(this.x - bayBounds.west, bayBounds.east - this.x)
                    : Math.min(this.z - bayBounds.north, bayBounds.south - this.z);
            if (gap > 1.65) this.edgeAxis = null;
        }
        let move = 0;
        if (this.goal) {
            const [x, z] = this.path[0];
            const dist = Math.hypot(x - this.x, z - this.z);
            if (dist < 0.012) {
                this.path.shift();
                if (!this.path.length) {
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
            this.distance += move;
            this.x += ((x - this.x) * move) / dist;
            this.z += ((z - this.z) * move) / dist;
        } else {
            this.walk(forward, left, dt);
        }
    }
}
