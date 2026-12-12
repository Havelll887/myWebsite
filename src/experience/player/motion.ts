import {
    barriers,
    clamp,
    ground,
    intersects,
    onPier,
    pier,
    roadDistance,
    studio,
    surface,
    XZ,
} from '../world/land';

export const places = {
    dock: { x: -15, z: -16 },
    studio: { x: studio.x, z: studio.z + 7.3 },
};
export type Destination = keyof typeof places;
export type Goal = Destination | XZ;
export function goalPoint(goal: Goal): XZ {
    return typeof goal === 'string' ? [places[goal].x, places[goal].z] : goal;
}
export const ids: Destination[] = ['dock', 'studio'];

// Keep the workshop, lighthouse and hamlet visible beyond the open coastline.
// Both A* and manual driving use the same centre-of-vehicle limits.
const bayBounds = { west: -19, east: 22, north: -28.5, south: 10 };
export function clearance(x: number, z: number) {
    return Math.min(x - bayBounds.west, bayBounds.east - x, z - bayBounds.north, bayBounds.south - z);
}

// Keep the outer tire and bumper on the planks for every yaw angle, including turnarounds.
export const dockLimits = { end: pier.end + 1.09, halfLane: pier.halfWidth - 0.965 };
export function passable(x: number, z: number) {
    if (clearance(x, z) < 0) return false;
    const side = Math.abs(z - pier.z);
    if (x <= pier.entry && side < pier.halfWidth + 0.87) {
        return x >= dockLimits.end && side <= dockLimits.halfLane;
    }
    // Round the ends of the two ropes so a diagonal approach cannot cut a post.
    if (x < pier.entry + 0.46 && Math.hypot(x + 7.1, side - 1.21) < 1.035) return false;
    if (ground(x, z) < 0.155) return false;
    return !barriers.some((b) => intersects(x, z, b, 0.63));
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
    let y = surface(x, z);
    for (let i = 1; i <= n; i++) {
        const px = x + ((a - x) * i) / n,
            pz = z + ((b - z) * i) / n,
            h = surface(px, pz);
        if (!passable(px, pz) || Math.abs(h - y) > 0.105 + (length / n) * 0.64) return false;
        y = h;
    }
    return true;
}

// A* over a half-metre grid. Penalise long grass and never cut across a dock edge.
export function findRoute(x: number, z: number, id: Goal): XZ[] {
    const [gx, gz] = goalPoint(id);
    if (!passable(gx, gz)) return [];
    if (typeof id !== 'string' && canCross(x, z, gx, gz)) return [[gx, gz]];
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
                    a < -6.6 && Math.abs(b + 16) < 0.7 ? 0 : clamp(roadDistance(a, b) - 0.18, 0, 2) * 0.49;
                enqueue(a, b, cur.cost + len * (1 + penalty), cur);
            }
    }
    return [];
}

export const wrap = (n: number) => Math.atan2(Math.sin(n), Math.cos(n));
const approach = (current: number, target: number, rate: number, dt: number) =>
    current + clamp(target - current, -rate * dt, rate * dt);

export class Rover {
    x = 0;
    z = 0;
    yaw = 0;
    speed = 0;
    roll = 0;
    steering = 0;
    private turnInput = 0;
    private outside = false;
    boundaryHits = 0;
    goal: Goal | null = null;
    path: XZ[] = [];
    keys = new Set<string>();
    stick = { x: 0, y: 0 };

    get near() {
        return ids.find((k) => Math.hypot(this.x - places[k].x, this.z - places[k].z) < 1.75) ?? null;
    }
    cancel() {
        this.goal = null;
        this.path = [];
    }
    brake() {
        this.speed = 0;
        this.turnInput = 0;
        this.steering = 0;
        this.keys.clear();
        this.stick = { x: 0, y: 0 };
    }
    reset() {
        this.outside = false;
        this.x = this.z = this.roll = this.yaw = this.steering = 0;
        this.brake();
        this.cancel();
    }
    go(id: Goal) {
        const route = findRoute(this.x, this.z, id);
        if (!route.length) return false;
        this.keys.clear();
        this.stick = { x: 0, y: 0 };
        this.speed = Math.max(0, this.speed);
        this.turnInput = 0;
        this.path = route;
        this.goal = id;
        return true;
    }
    private drive(throttle: number, steer: number, dt: number) {
        // The front wheels can turn at rest. The chassis turns only as the wheels roll.
        const changingSide = this.turnInput * steer < 0;
        this.turnInput = approach(this.turnInput, steer, !steer || changingSide ? 9.8 : 6.4, dt);
        const speed = Math.abs(this.speed);
        const direction = Math.sign(throttle || this.speed);
        const dx = -Math.sin(this.yaw),
            dz = -Math.cos(this.yaw);
        const gap = clearance(this.x, this.z);
        const towardsEdge = clearance(this.x + dx * direction, this.z + dz * direction) < gap - 0.01;
        if (towardsEdge && gap < 0.6 && !this.outside) {
            this.boundaryHits++;
            this.outside = true;
        }
        const top = throttle < 0 ? 3.55 : 6.7;
        const turnLimit = 1 - 0.19 * Math.abs(this.turnInput);
        const target =
            throttle *
            Math.min(top * turnLimit, towardsEdge ? Math.sqrt(22 * Math.max(0, gap - 0.045)) : top);
        const braking = throttle * this.speed < 0 || speed > Math.abs(target);
        const rate = this.keys.has('Space') ? 25 : !throttle ? 12.8 : braking ? 18 : 11.4;
        this.speed = approach(this.speed, target, rate, dt);
        // Speed-sensitive steering preserves tight turns without twitch at cruising speed.
        const yawRate = 2.29 / (1 + 0.057 * speed);
        this.yaw += this.turnInput * yawRate * clamp(this.speed / 1.85, -1, 1) * dt;
        const distance = this.speed * dt;
        if (!distance) return;
        const a = this.x - Math.sin(this.yaw) * distance,
            b = this.z - Math.cos(this.yaw) * distance;
        if (canCross(this.x, this.z, a, b)) {
            this.x = a;
            this.z = b;
            this.roll += distance;
        } else {
            // Let a shallow contact glide along an edge, but never push through an obstacle.
            const slideX = Math.abs(a - this.x) > Math.abs(distance) * 0.65;
            const slideZ = Math.abs(b - this.z) > Math.abs(distance) * 0.65;
            if (slideX && canCross(this.x, this.z, a, this.z)) {
                this.roll += Math.sign(distance) * Math.abs(a - this.x);
                this.x = a;
            } else if (slideZ && canCross(this.x, this.z, this.x, b)) {
                this.roll += Math.sign(distance) * Math.abs(b - this.z);
                this.z = b;
            } else this.speed = 0;
        }
    }
    step(dt: number) {
        const held = (key: string) => Number(this.keys.has(key));
        const throttle = held('Space') ? 0 : clamp(held('KeyW') - held('KeyS') + this.stick.y, -1, 1);
        let steer = clamp(held('KeyA') - held('KeyD') - this.stick.x, -1, 1);
        if (this.goal && (throttle || steer || held('Space'))) this.cancel();
        if (clearance(this.x, this.z) > 1.65) this.outside = false;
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
            this.yaw += clamp(turn, -3.45 * dt, 3.45 * dt);
            steer = clamp(turn * 2, -1, 1);
            const limit = onPier(this.x, this.z) ? 4.35 : 6.35;
            const targetSpeed =
                this.path.length === 1
                    ? Math.sqrt(21 * dist)
                    : limit / (1 + Math.abs(bend) * Math.max(0, 1 - dist / 2.4));
            const desired = Math.min(limit, targetSpeed) * Math.max(0, Math.cos(turn));
            this.speed = approach(this.speed, desired, desired > this.speed ? 10.2 : 17, dt);
            move = Math.min(dist, this.speed * dt * clamp(1.5 - Math.abs(turn), 0, 1));
            this.roll += move;
            this.x += ((x - this.x) * move) / dist;
            this.z += ((z - this.z) * move) / dist;
        } else {
            this.drive(throttle, steer, dt);
            steer = this.turnInput;
        }
        this.steering += (0.43 * steer - this.steering) * (1 - Math.exp(-dt * 21));
    }
}
