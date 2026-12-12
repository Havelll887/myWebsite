import { barriers, clamp, ground, intersects, pier, roadDistance, studio, surface, XZ } from '../world/land';

export const places = {
    dock: { label: '码头', x: -15, z: -16 },
    studio: { label: '工作室', x: studio.x, z: studio.z + 7.3 },
};
export type Destination = keyof typeof places;
export const ids: Destination[] = ['dock', 'studio'];

export function passable(x: number, z: number) {
    if (z > 16 || z < -78 || x > 33 || x < -34) return false;
    const deck = Math.abs(z - pier.z) <= 0.58 && x >= -17.46 && x <= -6.38;
    if (!deck && ground(x, z) < 0.115) return false;
    if (x < -6.7 && x >= -18.32 && Math.abs(z - pier.z) < 1.68 && !deck) return false;
    return !barriers.some((b) => intersects(x, z, b, 0.63));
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
export function findRoute(x: number, z: number, id: Destination): XZ[] {
    const goal = places[id],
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
                let n = Math.min(steps.length, 5);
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
export class Rover {
    x = 0;
    z = 0;
    yaw = 0;
    speed = 0;
    roll = 0;
    steering = 0;
    goal: Destination | null = null;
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
        this.keys.clear();
        this.stick = { x: 0, y: 0 };
    }
    reset() {
        this.x = this.z = this.roll = this.yaw = this.steering = 0;
        this.brake();
        this.cancel();
    }
    go(id: Destination) {
        this.brake();
        this.path = findRoute(this.x, this.z, id);
        this.goal = this.path.length ? id : null;
        return !!this.goal;
    }
    step(dt: number) {
        const held = (key: string) => Number(this.keys.has(key));
        const throttle = clamp(held('KeyW') - held('KeyS') + this.stick.y, -1, 1);
        let steer = clamp(held('KeyA') - held('KeyD') - this.stick.x, -1, 1);
        if (throttle || steer) this.cancel();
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
            const turn = wrap(Math.atan2(this.x - x, this.z - z) - this.yaw);
            this.yaw += clamp(turn, -3.2 * dt, 3.2 * dt);
            steer = clamp(turn * 2, -1, 1);
            const desired =
                Math.abs(turn) > 0.45 ? 0 : Math.min(6, this.path.length === 1 ? dist * 4 + 0.6 : 6);
            this.speed += clamp(desired - this.speed, -18 * dt, 8.5 * dt);
            if (Math.abs(turn) < 0.46) move = Math.min(dist, this.speed * dt);
            this.roll += move;
            this.x += ((x - this.x) * move) / dist;
            this.z += ((z - this.z) * move) / dist;
        } else {
            const top = throttle < 0 ? 3.4 : 6;
            this.speed += clamp(throttle * top - this.speed, -10 * dt, (throttle ? 7 : 10) * dt);
            this.yaw += steer * (1.84 - 0.1 * Math.abs(this.speed)) * dt * (this.speed < -0.05 ? -1 : 1);
            move = this.speed * dt;
            const a = this.x - Math.sin(this.yaw) * move,
                b = this.z - Math.cos(this.yaw) * move;
            if (canCross(this.x, this.z, a, b)) {
                this.x = a;
                this.z = b;
                this.roll += move;
            } else this.speed = 0;
        }
        this.steering += (0.34 * steer - this.steering) * Math.min(1, dt * 9);
    }
}
