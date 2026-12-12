import { BufferAttribute, Color, MathUtils, PlaneGeometry } from 'three';

export type XZ = [number, number];
export const clamp = MathUtils.clamp;
export const smooth = MathUtils.smoothstep;
const { sin, cos, hypot } = Math;

export function randomSource(seed: number) {
    return () => {
        seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
        return seed / 4294967296;
    };
}

export const pier = { x: -15, z: -16, deck: 0.72 };
export const studio = { x: 12.8, z: -17, floor: 2.88 };
export const workshop = { x: 19, z: -35, floor: 4.1 };
export const tower = { x: -26, z: -65 };
export const fork: XZ = [0, -5];
export const paths: XZ[][] = [
    [[-1, 19], [0, 3], [0, 0], fork],
    [fork, [-1.7, -7.6], [-4.5, -10.2], [-6.3, -13], [-6.9, -15.7], [-7.85, -16]],
    [fork, [2, -7.3], [5.2, -8.8], [9, -9.5], [11.8, -10.6], [12.8, -12.3]],
    [
        [5.2, -8.8],
        [4.8, -16],
        [5.6, -21],
        [8, -26],
        [13, -29],
        [18, -30],
        [19, -31.3],
    ],
    [
        [4.8, -16],
        [1, -23],
        [-1, -34],
        [-4, -43],
        [-10, -49],
        [-17, -54],
        [-23, -59],
        [-26, -65],
    ],
    [
        [13, -29],
        [10, -37],
        [13, -48],
        [8, -60],
    ],
];

export function shore(z: number) {
    return -10 + 2.6 * sin(-z * 0.12) + 1.3 * cos(z * 0.19) - 26 * Math.exp(-((z + 65) ** 2) / 327);
}

function terrace(x: number, z: number, cx: number, cz: number, w: number, d: number) {
    return 1 - smooth(Math.max(Math.abs(x - cx) - w, Math.abs(z - cz) - d), 0, 3.8);
}

// Shared by the terrain, wheel contacts, camera and navigation.
export function ground(x: number, z: number) {
    const coast = x - shore(z);
    const sand = clamp(0.155 * coast + 0.045 * sin(2 * x + z), -3, 0.7);
    const hills =
        0.54 * sin(x * 0.23 + z * 0.17) + 0.43 * sin(0.37 * x - 0.14 * z) + 0.19 * cos(z * 0.63 - x * 0.5);
    const raised = smooth(-z, 19, 63);
    const ridge = smooth(x, 21, 60) * 10 + smooth(-z, 59, 99) * 15 + smooth(z, 8, 35) * 5;
    const meadow =
        1.56 +
        0.038 * x +
        raised * (4.1 + 1.8 * sin(x * 0.084)) +
        ridge +
        hills * (0.19 + raised * 0.52 + ridge * 0.036);
    let y = MathUtils.lerp(sand, meadow, smooth(coast, 3.4, 10));
    y = MathUtils.lerp(y, studio.floor, terrace(x, z, studio.x, studio.z, 5.8, 5.6));
    y = MathUtils.lerp(y, workshop.floor, terrace(x, z, workshop.x, workshop.z, 5.1, 4));
    y = MathUtils.lerp(y, 5.8, terrace(x, z, tower.x, tower.z, 3.8, 3.8));
    const jetty = (1 - smooth(Math.abs(x + 6.1), 0.7, 2.1)) * (1 - smooth(Math.abs(z - pier.z), 1.18, 2.7));
    y = MathUtils.lerp(y, pier.deck - 0.04, jetty);
    y = MathUtils.lerp(1.58, y, smooth(hypot(x, z), 1.4, 4.6));
    return y;
}
export function onPier(x: number, z: number) {
    return x >= -18 && x <= -6.65 && Math.abs(z - pier.z) <= 1.13;
}
export function surface(x: number, z: number) {
    const y = ground(x, z);
    return onPier(x, z) ? Math.max(y, pier.deck) : y;
}
export function roadDistance(x: number, z: number) {
    let result = 200;
    for (const row of paths) {
        for (let j = 1; j < row.length; j++) {
            const [a, b] = row[j - 1],
                dx = row[j][0] - a,
                dz = row[j][1] - b;
            const u = clamp(((x - a) * dx + (z - b) * dz) / (dx * dx + dz * dz), 0, 1);
            const ex = x - a - dx * u,
                ez = z - b - dz * u;
            result = Math.min(result, ex * ex + ez * ez);
        }
    }
    return Math.sqrt(result);
}
export function terrain() {
    const grid = new PlaneGeometry(120, 144, 304, 360);
    grid.rotateX(-Math.PI / 2);
    grid.translate(9, 0, -31);
    const position = grid.attributes.position;
    const colors = new Float32Array(position.count * 3);
    const lawn = new Color('#779043'),
        sun = new Color('#c6c45c'),
        dirt = new Color('#d89b64');
    const sand = new Color('#f4c786'),
        shallows = new Color('#53bfc2'),
        track = new Color('#f6ca93');
    const rng = randomSource(627),
        color = new Color();
    for (let i = 0; i < position.count; i++) {
        const x = position.getX(i),
            z = position.getZ(i),
            y = ground(x, z);
        const d = shore(z);
        const distance = roadDistance(x, z);
        const f =
            sin(x * 0.92 + sin(z * 1.47)) +
            sin(z * 0.69 + x * 1.23) * 0.58 +
            cos(x * 0.32 + z * 0.61) +
            rng() * 0.69;
        const sandLine = x - d - 4.18 + f * 0.24;
        const lane = distance + f * 0.085;
        const paint = smooth(lane, 0.9, 1.74);
        const grass = smooth(sandLine, -0.5, 1.3);
        const wheel = Math.exp(-((lane - 0.52) ** 2) * 34);
        color.copy(lawn).lerp(sun, clamp(0.43 + f * 0.13 + 0.15 * sin(x * 0.16 - z * 0.37), 0, 1));
        color.lerp(dirt, 1 - paint).lerp(track, (1 - paint) * (0.57 - 0.43 * wheel + 0.08 * f));
        color.lerp(sand, 1 - grass).lerp(shallows, 1 - smooth(y, -0.88, 0.04));
        color.multiplyScalar(0.94 + rng() * 0.095);
        color.toArray(colors, i * 3);
        position.setY(i, y + (0.024 * f * paint - 0.024 * wheel) * grass);
    }
    grid.setAttribute('color', new BufferAttribute(colors, 3));
    grid.computeVertexNormals();
    return grid;
}

export type Barrier = { x: number; z: number; rx: number; rz: number };
export const walls: Barrier[] = [
    { x:studio.x,z:studio.z+.9, rx: 5.22, rz: 4.50 },
    { x:studio.x,z:studio.z+5.76, rx: 1.44, rz: .34 },
    { ...workshop, rx: 4.8, rz: 3.4 },
    { ...tower, rx: 1.55, rz: 1.55 },
    { x: 7.4, z: -13.5, rx: 0.43, rz: 0.43 },
    { x: 17.9, z: -11.85, rx: 0.55, rz: 0.55 },
];
export const hamlet = Array.from({ length: 17 }, (_, i) => {
    const x = (i % 5) * 7 + 8 + 3.1 * sin(i * 56),
        z = -57 - Math.floor(i / 5) * 8 + 2.7 * cos(i * 2);
    return { x, z, y: ground(x, z) - 0.34, size: 0.85 + 0.22 * cos(i * 7), angle: 0.64 * sin(i * 4) };
});
export function intersects(x: number, z: number, b: Barrier, r: number) {
    return hypot(Math.max(0, Math.abs(x - b.x) - b.rx), Math.max(0, Math.abs(z - b.z) - b.rz)) < r;
}

export const trees: XZ[] = [
    [7.4, -13.5],
    [17.9, -11.85],
    [17.7, -24.4],
    [6.8, -20.9],
    [23, -7],
    [12, 4],
    [-5, 7],
    [3, -27],
    [23, -23],
    [1, -39],
    [14, -42],
    [-15, -59],
    [23, -40],
    [9, -47],
];
export const stones: XZ[] = [
    [-4.85, -4.2],
    [-3.6, -1.1],
    [3.6, 0.16],
    [6.7, -6],
    [-5.45, -20],
    [-3, -19.75],
    [-2, -22],
    [7.2, -11.7],
    [15.3, -10.9],
    [17.7, -9.6],
    [3, -31],
    [-6, -38],
    [-15, -54.9],
];
export const barriers: Barrier[] = [
    ...walls,
    ...trees.slice(2).map(([x, z]) => ({ x, z, rx: 0.38, rz: 0.38 })),
    ...stones.map(([x, z]) => ({ x, z, rx: 0.62, rz: 0.5 })),
    ...hamlet.map(({ x, z, size }) => ({ x, z, rx: 2.56 * size, rz: 2.55 * size })),
];
