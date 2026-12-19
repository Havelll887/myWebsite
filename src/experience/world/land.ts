import { onPier, pier, pierHeight } from './pier';
import { cliffHeight, rockCover } from './cliff';
import { archivePlan, cityTable, displays, divider, exhibits, gardenEntry, lounge, layout as plan, reading } from './studioPlan';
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

export { onPier, pier };
export const studio = { x: 11.9, z: -21.7, floor: 2.78 };
export const workshop = { x: 23, z: -54.7, floor: 4.1 };
export const tower = { x: -26, z: -65 };
// Contact, picking and the water bed follow the actual terrain mesh.
export const terrainBounds = { west: -51, east: 69, north: -103, south: 41 };
export function onTerrain(x: number, z: number) {
    const { west, east, north, south } = terrainBounds;
    return x >= west && x <= east && z >= north && z <= south;
}
export function seabed(x: number, z: number) {
    return onTerrain(x, z) ? Math.max(-3, ground(x, z)) : -3;
}
export const fork: XZ = [0, -5];
export const garden = { left: 3.5, right: 30.7, back: -46.6, front: studio.z + plan.back };
// The cape trail connects the village, garden and beach.
export const paths: XZ[][] = [
    [[-1, 19], [0, 3], [0, 0], fork],
    [fork, [-1.98, -7.47], [-4.45, -10.5], [-5.7, -13.1], [-5.82, -15.4], [pier.entry, pier.z]],
    [
        fork,
        [3.4, -5.52],
        [7.4, -5.5],
        [12.1, -4.47],
        [17.1, -4.04],
        [22.3, -4.53],
        [26, -4.94],
        [28.5, -4.88],
        [29.32, -6.57],
        [29.29, -8.68],
        [28.85, -10.95],
        [28.85, -12.6],
    ],
    [
        [28.5, -4.88],
        [30.8, -5.15],
        [32.63, -6.91],
        [33.91, -9.77],
        [34.98, -15.62],
        [34.62, -22.1],
        [35.51, -28.63],
        [35.25, -34.7],
        [35.64, -39.46],
        [35.25, -44.3],
        [36.3, -48.86],
        [36.21, -54.4],
        [34.81, -58.5],
        [30.7, -61.4],
        [23, -62.32],
        [17.8, -61.93],
        [12.6, -59.1],
    ],
    [
        [35.25, -44.3],
        [33.72, -47.44],
        [31.48, -49.42],
        [27.51, -50.33],
        [workshop.x, workshop.z + 3.4],
    ],
    [
        [12.6, -59.1],
        [9.6, -53.9],
        [4.8, -52.43],
        [3.3, -51.7],
        [1, -51.28],
        [-1.5, -52.02],
        [-4, -52.6],
        [-12, -53.38],
        [-15, -53.52],
        [-17, -54],
        [-23, -59],
        [-26, -65],
    ],
    [
        [12.6, -59.1],
        [8, -69.6],
    ],
    [[4.8, -52.43], [8.85, -51.8], [11.2, -50.1], [12.5, garden.back]],
];

export function shore(z: number) {
    return -10 + 2.6 * sin(-z * 0.12) + 1.3 * cos(z * 0.19) - 26 * Math.exp(-((z + 65) ** 2) / 327);
}

// Horizontal section from the tide line to the middle of the sand/grass blend.
// Widen inland only. Keep the existing headland and the southern end of the cove.
const naturalSand = 4.18;
export function beachWidth(z: number) {
    const main = 10.5 + 2 * smooth(-z, 20, 32);
    return naturalSand + (main - naturalSand) * smooth(z, -56, -42) * (1 - smooth(z, -13, -7.5));
}

export function grassEdge(z: number) {
    const turf = smooth(-z, 55, 61) * (1 - smooth(-z, 70, 74));
    return shore(z) + beachWidth(z) - turf * 2.44;
}

function terrace(x: number, z: number, cx: number, cz: number, w: number, d: number) {
    return 1 - smooth(Math.max(Math.abs(x - cx) - w, Math.abs(z - cz) - d), 0, 3.8);
}

// Shore-side deck is level while the ground drops 96 cm below it. Connect the
// high ground beyond the two lawns without a second terrace through the house.
export function yardHeight(x: number, z: number) {
    const pad = studio.floor + clamp((x - studio.x - plan.west) * 0.2, -0.96, 0);
    // The east trail can start climbing before it passes the garden. Keep the
    // full garden level and give the far bend a saddle behind the workshop.
    const east = smooth(x, garden.right, 35);
    const gardenRamp = smooth(x, 5, 8) * (1 - smooth(x, 14, 18));
    const north = smooth(garden.back - z, -2.6 * east, 4.5 + 1.1 * east + gardenRamp * (2.54 + .9 * (x - 11)));
    const rise = smooth(x, 0, 7) * (0.29 * smooth(-z, 58.7, 62.4) + 2.4 * smooth(-z, 62.5, 74));
    const shoulder = east * smooth(-z, 10, 17) * (1 - smooth(-z, 36, 44));
    const landing =
        pad +
        north * (workshop.floor - studio.floor) +
        rise +
        shoulder * (0.1 + 0.09 * sin(z * 0.33 + 0.2 * x));
    return MathUtils.lerp(landing, 1.58 + 0.019 * x + 0.085 * sin(0.43 * x), smooth(z, -12.2, -0.9));
}
export function isLawn(x: number, z: number) {
    return (
        x >= garden.left &&
        x <= garden.right &&
        ((z >= garden.back && z <= garden.front) || (z >= -12.6 && z <= -7.1))
    );
}
// Shared by the terrain, wheel contacts, camera and navigation.
export function ground(x: number, z: number) {
    const coast = x - shore(z);
    const extra = beachWidth(z) - naturalSand;
    // Keep the original swash and a low shelf behind the landing.
    const shelf = extra * smooth(coast, 3.6, 10.5) * (0.016 + 0.002 * sin(1.8 * x + 0.75 * z));
    const sand = clamp(0.155 * coast + 0.045 * sin(2 * x + z), -3, 0.7) + shelf;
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
    const bend = 12 * smooth(x, 0, 7);
    const envelope =
        (1 - smooth(x, 36.5, 59)) * (1 - smooth(-z, 51.1 + bend, 67 + bend)) * (1 - smooth(z, 0, 12));
    // Keep a gentle slope on the headland beside the longer lawn. The tall
    // inland hills must not rise between the shore and the rear of the house.
    const bank = Math.min(9.85 + 0.65 * extra, garden.left - shore(z));
    const west = smooth(coast, Math.min(3.4 + extra, bank - 3.6), bank);
    y = MathUtils.lerp(y, MathUtils.lerp(sand, yardHeight(x, z), west), envelope);
    y = MathUtils.lerp(y, workshop.floor, terrace(x, z, workshop.x, workshop.z, 5.1, 4));
    y = MathUtils.lerp(y, 5.8, terrace(x, z, tower.x, tower.z, 3.8, 3.8));
    if (z < -41) {
        y = gradeNorthernTrails(x, z, y);
        if (z < -52 && coast < 17) {
            const cliff = cliffHeight(x, z, coast, y, meadow);
            if (cliff !== y) {
                const verge = smooth(roadEdge(x, z), .25, 1.65);
                const pad = smooth(hypot(x - tower.x, z - tower.z), 3.5, 4);
                y = MathUtils.lerp(y, cliff, verge * pad);
            }
        }
        return y;
    }
    const jetty = (1 - smooth(Math.abs(x + 6.1), 0.7, 2.1)) * (1 - smooth(Math.abs(z - pier.z), 1.62, 2.7));
    y = MathUtils.lerp(y, pier.deck - 0.04, jetty);
    y = MathUtils.lerp(1.58, y, smooth(hypot(x, z), 1.4, 4.6));
    return y;
}
export function onBoards(x: number, z: number) {
    const u = x - studio.x,
        v = z - studio.z;
    if (v < plan.back - 1e-6)
        return (
            u >= gardenEntry.left - 1e-6 &&
            u <= gardenEntry.right + 1e-6 &&
            v >= gardenEntry.toe - 1e-6
        );
    return (
        u >= plan.rail - 1e-6 &&
        u <= plan.east + 1e-6 &&
        (v <= plan.porch + 1e-6 || (u >= plan.stairLeft - 1e-6 && v <= plan.toe + 1e-6))
    );
}
export function surface(x: number, z: number) {
    if (onBoards(x, z)) {
        const v = z - studio.z;
        // The three 11 cm rises share a continuous foot trajectory.
        if (v > plan.porch) return studio.floor + (plan.level * (plan.toe - v)) / (plan.toe - plan.porch);
        if (v < gardenEntry.landing)
            return studio.floor + (plan.level * (v - gardenEntry.toe)) / (gardenEntry.landing - gardenEntry.toe);
        const rug = Math.abs(x - studio.x - 4) < 2.325 && Math.abs(v + 6.72) < 1.7;
        return studio.floor + plan.level + (rug ? 0.019 : 0);
    }
    return onPier(x, z) ? pierHeight(x, z) : ground(x, z);
}
// Compile the surveyed polylines once. Navigation measures to the centre,
// while the ground, grass and flowers need the nearer of the two verges.
function segments(rows: XZ[][]) {
    return rows.flatMap((row) =>
        row.slice(1).map(([x, z], i) => {
            const [a, b] = row[i],
                dx = x - a,
                dz = z - b;
            return { a, b, dx, dz, inv: 1 / (dx * dx + dz * dz) };
        })
    );
}
const approach = segments(paths.slice(0, 3));
const workshopPath = segments([paths[4]]);
const capePath = segments([paths[5]]);
const beachTrail = segments([[[-13, -47], [-17, -54]]]);
const villagePath = segments([paths[6]]);
const hillside = [...beachTrail, ...segments([paths[3], paths[7]]), ...workshopPath, ...capePath, ...villagePath];
export const halfWidth = { approach: 1.31, hillside: 1.03 };
function pathDistance(x: number, z: number, lines: typeof approach) {
    let best = Infinity;
    for (const { a, b, dx, dz, inv } of lines) {
        const u = clamp(((x - a) * dx + (z - b) * dz) * inv, 0, 1);
        const ex = x - a - dx * u,
            ez = z - b - dz * u;
        best = Math.min(best, ex * ex + ez * ez);
    }
    return Math.sqrt(best);
}
export function roadDistance(x: number, z: number) {
    return Math.min(pathDistance(x, z, approach), pathDistance(x, z, hillside));
}
export function roadEdge(x: number, z: number) {
    return Math.min(
        pathDistance(x, z, approach) - halfWidth.approach,
        pathDistance(x, z, hillside) - halfWidth.hillside
    );
}

// Fit a shallow ramp to each diagonal trail. Blend over the banks beyond
// the full road width, leaving both the garden and the foundations level.
function gradeNorthernTrails(x: number, z: number, y: number) {
    if (x > 26 && x < 36.4) {
        const { a, b } = workshopPath[0];
        const along = (a - x) * 0.64 + (b - z) * 0.77;
        const grade = MathUtils.lerp(studio.floor, workshop.floor, smooth(along, -0.4, 8.6));
        const shoulder = 1 - smooth(pathDistance(x, z, workshopPath), halfWidth.hillside, 2.7);
        const outside = smooth(Math.max(x - garden.right, garden.back - z), 0, 1.4);
        return MathUtils.lerp(y, grade, shoulder * outside * (1 - smooth(x, 34, 36.4)) * smooth(x, 26, 28));
    }
    if (z < -45 && x < -9 && z > -54) {
        const shoulder = 1 - smooth(pathDistance(x, z, beachTrail), halfWidth.hillside, 3.8);
        const rise = smooth(-z, 45, 54);
        y = MathUtils.lerp(y, 0.91 + (workshop.floor - 0.96 - 0.91) * rise,
            shoulder * smooth(-z, 45, 47.5));
    }
    if (z < -52 && x < -12) {
        const { a, b } = capePath[capePath.length - 2];
        const climb = smooth((a - x) * 0.64 + (b - z) * 0.77, -1, 11.2);
        const shoulder = 1 - smooth(pathDistance(x, z, capePath), halfWidth.hillside, 4.2);
        const ramp = MathUtils.lerp(workshop.floor - 0.96, 5.8, climb);
        return MathUtils.lerp(y, ramp, shoulder * smooth(-x, 12, 16) * smooth(-z, 52, 53.6));
    }
    if (z < -61) {
        const shoulder = 1 - smooth(pathDistance(x, z, villagePath), halfWidth.hillside, 4);
        // This fork turns west above the terrace, clear of its seaward slope.
        const level = yardHeight(Math.max(studio.x + plan.west, x), z);
        return MathUtils.lerp(y, level, shoulder * smooth(-z, 61, 63));
    }
    return y;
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
                    Math.max(Math.abs(x - walls[0].x) - walls[0].rx, Math.abs(z - walls[0].z) - walls[0].rz),
                    0,
                    1.15
                ))
    );
    return shade;
}
// Refine only the cape. Share the coarse edge vertices, collapsing the
// intervening samples to avoid cracks without subdividing the entire bay.
function refineCape(grid: PlaneGeometry) {
    const old = grid.attributes.position;
    const src = grid.index!.array;
    const { widthSegments: cols, heightSegments: rows } = grid.parameters;
    const stride = cols + 1, scale = 3;
    const west = 33, east = 85, north = 50, south = 130;
    const indices: number[] = [];
    for (let j = 0; j < rows; j++) {
        const start = 6 * cols * j;
        for (let k = 0; k < 6 * cols; k++) {
            if (j >= north && j < south && k === west * 6) k = east * 6;
            indices.push(src[start + k]);
        }
    }
    const width = (east - west) * scale, height = (south - north) * scale;
    const vertices = new Float32Array((old.count + (width - 1) * (height - 1)) * 3);
    vertices.set(old.array);
    const corner = north * stride + west;
    const x = old.getX(corner), z = old.getZ(corner);
    const dx = (old.getX(corner + east - west) - x) / width;
    const dz = (old.getZ(south * stride + west) - z) / height;
    const index = (i: number, j: number) => i && j && i !== width && j !== height
        ? old.count + (j - 1) * (width - 1) + i - 1
        : corner + Math.round(j / scale) * stride + Math.round(i / scale);
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
        const a = index(i, j), b = index(i, j + 1), c = index(i + 1, j + 1), d = index(i + 1, j);
        if (i && j) {
            vertices[a * 3] = x + dx * i;
            vertices[a * 3 + 2] = z + dz * j;
        }
        if (a !== b && a !== d && b !== d) indices.push(a, b, d);
        if (b !== c && d !== c && b !== d) indices.push(b, c, d);
    }
    grid.setAttribute('position', new BufferAttribute(vertices, 3));
    grid.setAttribute('normal', new BufferAttribute(new Float32Array(vertices.length), 3));
    grid.deleteAttribute('uv');
    grid.setIndex(indices);
}

// Both the synchronous survey tests and the incremental scene loader use this mesh.
export function* terrainChunks() {
    const { east, west, north, south } = terrainBounds;
    const grid = new PlaneGeometry(east - west, south - north, 304, 360);
    grid.rotateX(-Math.PI / 2);
    grid.translate((east + west) / 2, 0, (south + north) / 2);
    refineCape(grid);
    const position = grid.attributes.position;
    const colors = new Float32Array(position.count * 3);
    const sandMask = new Uint8Array(position.count);
    const bedrock = new Uint8Array(position.count);
    const verge = new Uint8Array(position.count);
    const lawn = new Color('#517539'),
        sun = new Color('#aac745'),
        dirt = new Color('#d89b64');
    const sand = new Color('#f9dca7'),
        shallows = new Color('#78dccc'),
        track = new Color('#f6ca93');
    const rng = randomSource(627),
        color = new Color();
    for (let i = 0; i < position.count; i++) {
        if (i && i % 2048 === 0) yield;
        const x = position.getX(i),
            z = position.getZ(i),
            y = ground(x, z);
        const apron = hypot(x - tower.x, z - tower.z);
        const edge = Math.min(roadEdge(x, z), apron - 3.24);
        if (z < -52) {
            bedrock[i] = Math.round(255 * rockCover(x - shore(z), z) *
                smooth(edge, .18, .75) * smooth(apron, 3.33, 3.82));
        }
        // Encode 3 m around the edge, independent of the sun and canopy colour.
        verge[i] = Math.round(255 * clamp(0.5 + edge / 3, 0, 1));
        const f =
            sin(x * 0.92 + sin(z * 1.47)) +
            sin(z * 0.69 + x * 1.23) * 0.58 +
            cos(x * 0.32 + z * 0.61) +
            rng() * 0.69;
        const sandLine = x - grassEdge(z);
        const paint = smooth(edge + 0.065 * f, -0.34, 0.34);
        const feather = 0.94 + 0.19 * f;
        const grass = smooth(sandLine, -feather, feather);
        sandMask[i] = Math.round(255 * (1 - grass));
        color.copy(lawn).lerp(sun, clamp(0.43 + f * 0.13 + 0.15 * sin(x * 0.16 - z * 0.37), 0, 1));
        color.lerp(dirt, 1 - paint).lerp(track, (1 - paint) * (0.55 + 0.09 * f));
        color.lerp(sand, 1 - grass).lerp(shallows, 1 - smooth(y, -0.88, 0.04));
        if (apron < 2.75) color.multiplyScalar(.54 + .46 * smooth(apron, 1.92, 2.75));
        color.multiplyScalar(0.94 + rng() * 0.095);
        const shade = cover(x, z);
        color.r *= 1 - 0.75 * shade;
        color.g *= 1 - 0.53 * shade;
        color.b += shade * 0.048;
        color.toArray(colors, i * 3);
        // Keep the physical pad and visible mesh coincident at steps, piers and foundations.
        const rough = smooth(Math.max(Math.abs(x - 17.1) - 13.9, Math.abs(z + 29.5) - 17.35), 0, 1.9);
        position.setY(i, y + 0.024 * f * paint * grass * rough * (1 - bedrock[i] / 255));
    }
    grid.setAttribute('color', new BufferAttribute(colors, 3));
    grid.setAttribute('sandMask', new BufferAttribute(sandMask, 1, true));
    grid.setAttribute('bedrock', new BufferAttribute(bedrock, 1, true));
    grid.setAttribute('verge', new BufferAttribute(verge, 1, true));
    grid.computeVertexNormals();
    return grid;
}

export function terrain() {
    const chunks = terrainChunks();
    let result = chunks.next();
    while (!result.done) result = chunks.next();
    return result.value;
}

export type Barrier = { x: number; z: number; rx: number; rz: number };
export const walls: Barrier[] = [
    span(plan.rail, plan.back, plan.east, plan.porch),
    span(plan.stairLeft, plan.porch, plan.east, plan.toe),
    { ...workshop, rx: 4.8, rz: 3.4 },
    { ...tower, rx: 1.55, rz: 1.55 },
];
export const hamlet = Array.from({ length: 17 }, (_, i) => {
    const x = (i % 5) * 7 + 8 + 3.1 * sin(i * 56),
        z = -66.6 - Math.floor(i / 5) * 8 + 2.7 * cos(i * 2);
    return { x, z, y: ground(x, z) - 0.34, size: 0.85 + 0.22 * cos(i * 7), angle: 0.64 * sin(i * 4) };
});
export function intersects(x: number, z: number, b: Barrier, r: number) {
    const a = Math.max(0, Math.abs(x - b.x) - b.rx),
        d = Math.max(0, Math.abs(z - b.z) - b.rz);
    return a * a + d * d < r * r;
}

export const trees: XZ[] = [
    [1.4, -62.4],
    [32.12, -43.9],
    [37.88, -22.83],
    [7.65, -49.05],
    [36.77, -7.37],
    [12, 4],
    [-5, 7],
    [15.17, -49.8],
    [37.21, -14.65],
    [1, -53],
    [-15, -59],
    [6, -57],
    [32, -55],
];
// The two broad stones east of the fork share their crowns with the controller.
const lowRock: XZ = [3.6, 0.16];
const highRock: XZ = [5.17, -2.1];
export const ledges = [
    { center: lowRock, radius: 0.8, rise: 0.46 },
    { center: highRock, radius: 0.89, rise: 1.02 },
].map((rock) => ({ ...rock, top: ground(...rock.center) + rock.rise }));
export type Ledge = (typeof ledges)[number];
export function ledgeAt(x: number, z: number, padding = 0) {
    for (const rock of ledges) {
        const dx = x - rock.center[0], dz = z - rock.center[1];
        if (dx * dx + dz * dz <= (rock.radius + padding) ** 2) return rock;
    }
}
export const stones: XZ[] = [
    [-4.85, -4.2],
    [-3.6, -1.1],
    lowRock,
    highRock,
    [32.36, -21.58],
    [26.43, -2.14],
    [-15, -54.9],
];

function obstacle(x: number, z: number, rx: number, rz: number): Barrier {
    return { x: studio.x + x, z: studio.z + z, rx, rz };
}
function span(l: number, b: number, r: number, f: number) {
    return obstacle((l + r) / 2, (b + f) / 2, (r - l) / 2, (f - b) / 2);
}
const { west, east, back, front, rail, porch, toe, stairLeft, door, doorHalf, sideDoor, sideHalf } = plan;
const { center, half, hinge, sweep } = gardenEntry;
export const gardenPortal = span(center - half, back - sweep, center + half, back + 0.2);
export const studioShell = [
    span(west, back, center - half, back + 0.2),
    span(center + half, back, east, back + 0.2),
    // Reserve the open leaves and their projecting pulls on the landing.
    ...[-1, 1].map((s) => obstacle(center + s * hinge, back - sweep / 2, 0.115, sweep / 2)),
    span(divider.end, divider.study, east - 0.2, divider.cinema),
    span(east - 0.2, back, east, front),
    span(west, front - 0.2, door - doorHalf, front),
    span(door + doorHalf, front - 0.2, east, front),
    span(west, back, west + 0.2, sideDoor - sideHalf),
    span(west, sideDoor + sideHalf, west + 0.2, front),
    // Open glass leaves project onto the west terrace.
    ...[-1, 1].map((s) => obstacle(west - 0.63, sideDoor + s * (sideHalf + 0.04), 0.63, 0.045)),
    span(rail, back, west, back + 0.28),
    span(rail, back, rail + 0.35, porch),
    span(rail, porch - 0.28, west, porch),
    span(east - 0.22, front, east, porch),
];
// Block the open platform edges without turning them into invisible camera walls.
const risers = [
    span(west, porch - 0.07, stairLeft, porch),
    span(stairLeft - 0.04, porch, stairLeft + 0.04, toe),
    span(east - 0.04, porch, east + 0.04, toe),
    ...[gardenEntry.left, gardenEntry.right].map((u) => span(u - 0.04, gardenEntry.toe, u + 0.04, back)),
];
export const stations = exhibits.map((id) => {
    const { x, z, rx, rz } = displays[id];
    return obstacle(x, z, rx, rz);
});
export const furniture = [
    ...stations,
    obstacle(plan.mailX, plan.mailZ - 0.08, 0.42, 0.16),
    obstacle(-1.96, -8.75, 0.4, 0.4),
    obstacle(-1.1075, -9.575, 1.2525, 0.425),
    obstacle(-1.63, -7.91, 0.46, 0.46),
    obstacle(cityTable.x, cityTable.z, cityTable.rx, cityTable.rz),
    obstacle(4.895, -9.97, 3.985, 0.33),
    obstacle(10.08, -9.92, 1.20, 0.38),
    ...Object.values(reading).map(({ x, z, rx, rz }) => obstacle(x, z, rx, rz)),
    obstacle(15.79, 1.066, 1.652, 1.212),
    obstacle(15.81, -2.589, 2.466, 0.306),
    obstacle(archivePlan.x, archivePlan.z, archivePlan.rx, archivePlan.rz),
    obstacle(9.4, 4.855, 1.15, 0.235),
    obstacle(...lounge.first, 0.793, 0.532),
    obstacle(...lounge.second, 0.80, 0.533),
    obstacle(...lounge.table, 0.45, 0.45),
    obstacle(-6.66, -6.24, 0.22, 0.22),
    obstacle(-2.84, -0.19, 0.36, 0.36),
    obstacle(11, 4.52, 0.34, 0.34),
    // The two herb pots, cushioned bench and olive urn share a clear front lane.
    obstacle(-2.73, 5.96, 0.62, 0.32),
    obstacle(14.11, 5.98, 1.96, 0.41),
    obstacle(16.91, 6.07, 0.48, 0.48),
    obstacle(17.79, 6.13, 0.30, 0.30),
];
export const barriers: Barrier[] = [
    ...studioShell,
    ...risers,
    ...furniture,
    ...walls.slice(2),
    ...trees.map(([x, z]) => ({ x, z, rx: 0.38, rz: 0.38 })),
    ...stones
        .filter((stone) => !ledges.some((rock) => rock.center === stone))
        .map(([x, z]) => ({ x, z, rx: 0.62, rz: 0.5 })),
    ...hamlet.map(({ x, z, size }) => ({ x, z, rx: 2.56 * size, rz: 2.55 * size })),
];
