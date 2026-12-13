import { BufferGeometry, Float32BufferAttribute } from 'three';
import type { Batch } from './batch';
import { ground, halfWidth, isLawn, paths, randomSource, roadEdge, type XZ } from './land';

// Hand-set courses from the east fork towards the stairs. Each row gives
// its far edge and the joints across the path, measured from the centre.
const courses = [
    [-6.44, -0.5, 0.36],
    [-6.99, -0.72, 0.11, 0.57],
    [-7.61, -0.68, -0.39, 0.47, 0.81],
    [-8.09, -0.94, 0.18, 0.74],
    [-8.84, -0.8, -0.18, 0.92],
    [-9.36, -0.91, -0.42, 0.42, 0.83],
    [-9.95, -0.74, 0.15, 0.95],
    [-10.66, -0.88, -0.31, 0.86],
    [-11.17, -0.95, -0.09, 0.48, 0.96],
    [-11.88, -0.97, 0.27, 1.02],
    [-12.54, -1.07, -0.47, 0.44, 1.04],
];

function entranceX(z: number) {
    const route = paths[2];
    for (let i = route.length - 1; i > 0; i--) {
        const [a, b] = route[i - 1],
            [x, y] = route[i];
        if (z <= b) return a + (x - a) * ((z - b) / (y - b));
    }
    return route[0][0];
}

function flagstone(left: number, right: number, back: number, front: number, random: () => number) {
    const cut = () => 0.034 + 0.086 * random();
    const ring: XZ[] = [
        [left + cut(), front],
        [right - cut(), front],
        [right, front - cut()],
        [right, back + cut()],
        [right - cut(), back],
        [left + cut(), back],
        [left, back + cut()],
        [left, front - cut()],
    ];
    const center = (left + right) / 2,
        mid = (back + front) / 2;
    const points: number[] = [],
        indices: number[] = [];
    function vertex(u: number, v: number, lift: number) {
        // Warp neighbouring joints together, so the stones can have uneven
        // edges without crossing each other or the stair nosing.
        const z = v + 0.044 * Math.sin(u * 3.5 + v * 2);
        const x = entranceX(z) + u + 0.039 * Math.cos(u * 4.7 - v * 3.9);
        points.push(x, ground(x, z) + lift, z);
    }
    // Follow the grade across each slab. Only a thin, worn lip is exposed.
    const top = 0.012 + 0.005 * random();
    vertex(center, mid, top + 0.002);
    for (const [u, z] of ring) {
        const inset = 0.028 + random() * 0.022;
        vertex(u + Math.sign(center - u) * inset, z + Math.sign(mid - z) * inset, top);
        vertex(u + Math.sign(center - u) * 0.009, z + Math.sign(mid - z) * 0.009, 0.005);
        vertex(u, z, -0.013);
    }
    for (let i = 0; i < ring.length; i++) {
        const a = 1 + i * 3,
            b = 1 + ((i + 1) % ring.length) * 3;
        indices.push(0, a, b, a, a + 1, b + 1, a, b + 1, b, a + 1, a + 2, b + 2, a + 1, b + 2, b + 1);
    }
    const slab = new BufferGeometry();
    slab.setAttribute('position', new Float32BufferAttribute(points, 3));
    slab.setIndex(indices);
    const faces = slab.toNonIndexed();
    slab.dispose();
    faces.computeVertexNormals();
    return faces;
}

export function layPaths(batch: Batch, pebble: BufferGeometry) {
    const random = randomSource(611);
    const limestone = ['#c9baa8', '#ecc79b', '#e1d2b9', '#bbb9ad', '#d4b59a'];
    let front = -5.94;
    for (const [back, ...joints] of courses) {
        for (let j = 1; j < joints.length; j++) {
            const slab = flagstone(
                joints[j - 1] + 0.012,
                joints[j] - 0.012,
                back + 0.013,
                front - 0.013,
                random
            );
            batch.add(slab, limestone[Math.floor(random() * limestone.length)], [0, 0, 0], [1, 1, 1]);
            slab.dispose();
        }
        front = back;
    }

    // Gravel gathers at the margins, leaving both lawns and the fork clear.
    for (const route of [paths[2], paths[3]]) {
        const width = route === paths[2] ? halfWidth.approach : halfWidth.hillside;
        for (let i = 1; i < route.length; i++) {
            const [a, b] = route[i - 1],
                dx = route[i][0] - a,
                dz = route[i][1] - b;
            if (a < 7 || b < -45 || (route === paths[2] && b < -5.9)) continue;
            const length = Math.hypot(dx, dz);
            for (let k = 0; k < length * 1.3; k++) {
                const side = random() > 0.5 ? 1 : -1,
                    t = random();
                for (let j = 0; j < 4; j++) {
                    const u = t + ((random() - 0.5) * 0.73) / length;
                    const v = (side * (width - random() * 0.58)) / length;
                    const x = a + dx * u + dz * v,
                        z = b + dz * u - dx * v;
                    if (z < -46 || roadEdge(x, z) < -0.58 || isLawn(x, z)) continue;
                    const r = 0.016 + 0.06 * random() ** 3;
                    batch.add(
                        pebble,
                        j % 2 ? '#c19461' : '#927358',
                        [x, ground(x, z), z],
                        [r, r * 0.36, r * 0.68],
                        [0, random() * 6.28, 0]
                    );
                }
            }
        }
    }
}
