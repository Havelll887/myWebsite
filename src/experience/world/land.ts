import { displays, exhibits } from './studioPlan';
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

// The mesh, tire contact, click targets and route planner share one deck footprint.
export const pier = {
    x: -15,
    z: -16,
    deck: 0.72,
    first: -6.55,
    planks: 42,
    pitch: 0.274,
    plankWidth: 0.266,
    halfWidth: 1.155,
    get end() {
        return this.first - (this.planks - 1) * this.pitch - this.plankWidth / 2;
    },
    get entry() {
        return this.first + this.plankWidth / 2;
    },
};
export const studio = { x: 11.9, z: -21.7, floor: 2.78 };
export const workshop = { x: 19, z: -35, floor: 4.1 };
export const tower = { x: -26, z: -65 };
export const fork: XZ = [0, -5];
export const paths: XZ[][] = [
    [[-1, 19], [0, 3], [0, 0], fork],
    [fork, [-1.7, -7.6], [-4.5, -10.2], [-6.3, -13], [-6.9, -15.7], [-7.85, -16]],
    [fork, [2, -7.3], [5.2, -9.8], [9, -11.5], [11.4, -13.4], [studio.x, studio.z + 5.2]],
    [
        [5.2, -9.8],
        [3.8, -16],
        [3.6, -21],
        [4.3, -26],
        [13, -29],
        [18, -30],
        [19, -31.3],
    ],
    [
        [3.8, -16],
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
    return x >= pier.end && x <= pier.entry && Math.abs(z - pier.z) <= pier.halfWidth;
}
export function onBoards(x: number, z: number) {
    const v = z - studio.z;
    return (
        v >= -3.48 && (v <= 5.34 ? Math.abs(x - studio.x) <= 5.15 : v < 6.06 && Math.abs(x - studio.x) <= 1.4)
    );
}
export function surface(x: number, z: number) {
    const y = ground(x, z);
    const u = Math.abs(x - studio.x),
        v = z - studio.z;
    if (u <= 5.15 && v >= -3.48 && v <= 5.34)
        return studio.floor + (v < 2.7 ? (u < 1.32 && v > -0.85 ? 0.348 : 0.317) : 0.331);
    if (u <= 1.4 && v > 5.34 && v < 6.06) return MathUtils.lerp(studio.floor + 0.331, y, (v - 5.34) / 0.72);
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
// Broad canopy shadows are baked into the ground and the grass, independent of billboard orientation.
export function cover(x: number, z: number) {
    let shade = 0;
    for (const [tx, tz] of trees) {
        const dx = x - tx,
            dz = z - tz;
        if (dx < -3 || dx > 10 || dz < -3 || dz > 10) continue;
        const spot = 0.45 * sin(x * 4.27 + z * 0.6) + 0.31 * cos(z * 3.7 - x);
        const canopy = ((dx - dz) * 0.21) ** 2 + ((dx + dz - 6.5) * 0.115) ** 2;
        shade = Math.max(
            shade,
            0.68 * (1 - smooth(canopy + 0.32 * spot, 0.43, 1.38)),
            1 - smooth(dx * dx + dz * dz, 0, 2)
        );
    }
    for (const [sx, sz] of stones) {
        const dx = x - sx,
            dz = z - sz;
        if (dx * dx + dz * dz < 4) shade = Math.max(shade, 0.89 * (1 - smooth(dx * dx + dz * dz, 0.29, 1.9)));
    }
    shade = Math.max(
        shade,
        0.9 *
            (1 -
                smooth(
                    Math.max(Math.abs(x - studio.x) - 5.05, Math.abs(z - studio.z - 0.88) - 4.31),
                    0,
                    1.15
                ))
    );
    return shade;
}
export function terrain() {
    const grid = new PlaneGeometry(120, 144, 304, 360);
    grid.rotateX(-Math.PI / 2);
    grid.translate(9, 0, -31);
    const position = grid.attributes.position;
    const colors = new Float32Array(position.count * 3);
    const lawn = new Color('#517539'),
        sun = new Color('#aac745'),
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
        const shade = cover(x, z);
        color.r *= 1 - 0.75 * shade;
        color.g *= 1 - 0.53 * shade;
        color.b += shade * 0.048;
        color.toArray(colors, i * 3);
        position.setY(i, y + (0.024 * f * paint - 0.024 * wheel) * grass);
    }
    grid.setAttribute('color', new BufferAttribute(colors, 3));
    grid.computeVertexNormals();
    return grid;
}

export type Barrier = { x: number; z: number; rx: number; rz: number };
export const walls: Barrier[] = [
    { x: studio.x, z: studio.z + 0.9, rx: 5.22, rz: 4.5 },
    { x: studio.x, z: studio.z + 5.76, rx: 1.44, rz: 0.34 },
    { ...workshop, rx: 4.8, rz: 3.4 },
    { ...tower, rx: 1.55, rz: 1.55 },
    { x: 5.96, z: -19.9, rx: 0.43, rz: 0.43 },
    { x: 17.9, z: -15.85, rx: 0.55, rz: 0.55 },
    { x: studio.x + 1.975, z: studio.z + 5.63, rx: 0.27, rz: 0.22 },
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
    [5.96, -19.9],
    [17.9, -15.85],
    [17.7, -24.4],
    [8.3, -27.9],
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
    [6.7, -14.7],
    [15.3, -10.9],
    [17.7, -9.6],
    [3, -31],
    [-6, -38],
    [-15, -54.9],
];
// Keep the full footprint for scattering vegetation. Walking and cloth use the
// actual walls, the stair stringers and the furniture, all in cabin coordinates.
function obstacle(x: number, z: number, rx: number, rz: number) {
    return { x: studio.x + x, z: studio.z + z, rx, rz };
}
export const studioShell = [
    obstacle(0, -3.42, 5.12, 0.18),
    // Wall-mounted shelves, satchel, clock, tools and framed print protrude
    // at brim height. Keep both the camera and the character clear.
    obstacle(-4.62, -1.402, 0.254, 1.025),
    obstacle(-4.665, 0.44, 0.19, 0.603),
    obstacle(-4.61, 1.644, 0.287, 0.339),
    obstacle(4.674, -1.54, 0.211, 0.889),
    obstacle(4.75, 0.967, 0.112, 1.365),
    ...[-1, 1].flatMap((s) => [
        obstacle(5.03 * s, 0.92, 0.17, 4.41),
        obstacle(3.03 * s, 3.46, 2.02, 0.12),
        obstacle(3.32 * s, 5.19, 1.79, 0.13),
        obstacle(3.54 * s, 5.35, 1.01, 0.2),
        obstacle(1.39 * s, 5.67, 0.076, 0.42),
    ]),
];
export const stations = exhibits.map((id) => {
    const { x, z, rx, rz } = displays[id];
    return obstacle(x, z, rx, rz);
});
export const furniture = [
    ...stations,
    obstacle(1.04, -1.18, 0.34, 0.35),
    obstacle(3.68, 1.12, 0.65, 1.34),
    obstacle(2.35, 1.55, 0.46, 0.46),
    obstacle(-3.99, 2.36, 0.41, 0.44),
    ...[-1, 1].flatMap((s) => [obstacle(s * 3.42, -2.9, 1.23, 0.29), obstacle(s * 2.26, 4.61, 0.63, 0.34)]),
];
export const barriers: Barrier[] = [
    ...studioShell,
    ...furniture,
    ...walls.slice(2),
    ...trees.slice(2).map(([x, z]) => ({ x, z, rx: 0.38, rz: 0.38 })),
    ...stones.map(([x, z]) => ({ x, z, rx: 0.62, rz: 0.5 })),
    ...hamlet.map(({ x, z, size }) => ({ x, z, rx: 2.56 * size, rz: 2.55 * size })),
];
