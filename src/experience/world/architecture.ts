import { TorusGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Batch, XYZ } from './batch';
import { ground, pier, randomSource, studio, tower, workshop } from './land';

const timber = '#6e3d28',
    cedar = '#a3582c',
    trim = '#df9753',
    tile = '#28415b',
    iron = '#27354b';

// Gables face down the local Z axis. Batten spacing stays fixed when scaled.
function roof(
    b: Batch,
    x: number,
    y: number,
    z: number,
    w: number,
    d: number,
    rise: number,
    color: string,
    detail = false
) {
    const angle = Math.atan2(rise, w / 2),
        len = Math.hypot(w / 2, rise);
    for (const k of [-1, 1]) {
        const rotation: [number, number, number] = [0, 0, -k * angle];
        b.box(color, [x + (k * w) / 4, y + rise / 2, z], [len + 0.13, 0.17, d], rotation);
        for (const j of [-1, 1]) {
            b.box(
                timber,
                [x + (k * w) / 4, y + rise / 2 - 0.095, z + (j * d) / 2],
                [len + 0.18, 0.29, 0.12],
                rotation
            );
            b.box(
                trim,
                [x + (k * w) / 4, y + rise / 2 + 0.025, z + j * (d / 2 + 0.065)],
                [len + 0.24, 0.08, 0.06],
                rotation
            );
        }
        if (detail) {
            b.box(timber, [x + (k * w) / 2, y - 0.15, z], [0.15, 0.26, d]);
            for (let row = 0; row < 21; row++) {
                const inset = (row + 0.5) / 21;
                const px = x + k * (w / 2) * (1 - inset),
                    py = y + rise * inset;
                b.box(
                    row % 2 ? '#375577' : '#324960',
                    [px, py + 0.11, z],
                    [len / 21 + 0.013, 0.085, d + 0.056],
                    [0, 0, -k * (angle - 0.091)]
                );
                b.box('#1f334d', [px, py + 0.052, z], [len / 21 + 0.018, 0.061, d + 0.07], rotation);
            }
            for (let i = 0; i < 16; i++) {
                b.box(
                    '#643c2c',
                    [x + (k * w) / 4, y + rise / 2 - 0.198, z + d * ((i + 0.5) / 16 - 0.5)],
                    [len, 0.21, 0.13],
                    rotation
                );
                b.box(
                    '#bd7240',
                    [x + (k * w) / 2, y - 0.216, z + d * ((i + 0.5) / 16 - 0.5)],
                    [0.09, 0.158, 0.13],
                    rotation
                );
            }
        }
    }
    b.box('#35485a', [x, y + rise + 0.058, z], [0.23, 0.18, d + 0.35]);
}

export function cabin() {
    const b = new Batch();
    const { x, z, floor: y } = studio;
    // Stone footing and timber veranda
    b.box('#65564c', [x, y - 0.18, z], [10.35, 0.93, 7.1]);
    for (let j = -2; j <= 2; j++) b.pole(timber, [x + j * 2.44, y, z + 4.95], 0.13, 0.54);
    b.box(timber, [x, y + 0.16, z + 4.04], [10.35, 0.25, 2.6]);
    for (let i = 0; i < 14; i++)
        b.box(
            i % 3 === 0 ? '#b4744d' : '#d29056',
            [x, y + 0.303, z + 2.78 + i * 0.19],
            [10.41, 0.055, 0.181]
        );
    for (let i = 0; i < 3; i++) b.box(cedar, [x, y + 0.05 + i * 0.11, z + 5.9 - i * 0.24], [2.8, 0.12, 0.28]);
    for (const s of [-1, 1]) {
        b.beam(timber, [x + s * 1.38, y + 0.04, z + 6.1], [x + s * 1.38, y + 0.36, z + 5.29], 0.115);
        b.pole(timber, [x + s * 1.38, y + 0.45, z + 5.88], 0.088, 0.9, 1, 16);
        b.pole('#f2b563', [x + s * 1.38, y + 0.92, z + 5.88], 0.104, 0.065, 0.65, 16);
        b.beam(cedar, [x + s * 1.38, y + 0.865, z + 5.88], [x + s * 1.59, y + 1.2, z + 5.18], 0.095);
    }
    // Dark inner sheathing keeps the joints between weatherboards and rear
    // window frames from leaking sky or light from the opposite wall.
    b.box(timber, [x, y + 1.89, z - 3.355], [10, 3.23, 0.06]);
    for (const k of [-1, 1]) {
        b.box(timber, [x + k * 4.92, y + 1.89, z], [0.07, 3.23, 6.87]);
        for (let i = 0; i < 12; i++)
            b.box(i % 2 ? '#94522d' : '#874728', [x + k * 5, y + 0.48 + i * 0.258, z], [0.1, 0.249, 6.87]);
        for (const iz of [-2, 0, 2]) {
            b.box('#e6a254', [x + k * 5.06, y + 1.96, z + iz], [0.07, 1.75, 1.26]);
            for (let i = -1; i <= 1; i++)
                b.box(timber, [x + k * 5.13, y + 1.96, z + iz + i * 0.63], [0.075, 1.92, 0.08]);
            for (let i = -1; i <= 1; i++)
                b.box(timber, [x + k * 5.14, y + 1.96 + i * 0.91, z + iz], [0.09, 0.1, 1.35]);
        }
        for (let j = 0; j < 5; j++) {
            const px = x - 4 + j * 2;
            if (k > 0) {
                const mz = z + 3.46;
                if (j === 2) {
                    // Open centre bay. Park both glazed door leaves behind the adjoining posts.
                    for (const s of [-1, 1]) {
                        b.box(iron, [px + s * 1.08, y + 1.566, mz + 0.118], [0.083, 2.48, 0.092]);
                        b.pole('#fcc061', [px + s * 1.08, y + 1.55, mz + 0.231], 0.024, 0.43, 1, 16);
                        for (const h of [1.375, 1.725])
                            b.box(iron, [px + s * 1.08, y + h, mz + 0.18], [0.057, 0.063, 0.12]);
                    }
                    b.box(timber, [px, y + 2.975, mz], [2.17, 0.385, 0.12]);
                    b.box(trim, [px, y + 2.8, mz + 0.075], [2.17, 0.04, 0.06]);
                    continue;
                }
                b.box(iron, [px, y + 1.88, mz], [0.062, 2.91, 0.092]);
                for (const level of [0.44, 2.81, 3.215]) {
                    b.box('#384053', [px, y + level, mz], [1.92, 0.08, 0.09]);
                    b.box('#dc955a', [px, y + level + 0.042, mz + 0.05], [1.92, 0.017, 0.028]);
                }
                {
                    b.box(cedar, [px, y + 0.699, mz], [1.95, 0.59, 0.13]);
                    b.box(trim, [px, y + 0.999, mz], [1.94, 0.065, 0.18]);
                    for (const s of [-1, 1]) {
                        b.box(timber, [px + s * 0.466, y + 0.716, mz + 0.067], [0.816, 0.402, 0.046]);
                        b.box(cedar, [px + s * 0.466, y + 0.716, mz + 0.082], [0.765, 0.35, 0.054]);
                    }
                }
                continue;
            }
            b.box('#402c27', [px, y + 1.9, z + k * 3.42], [1.84, 2.94, 0.06]);
            for (let i = 0; i < 2; i++) {
                b.box(
                    k < 0 ? '#6d91a2' : j === 2 ? '#ffcd79' : j === 3 ? '#f4b260' : '#d18b51',
                    [px - 0.441 + i * 0.883, y + 1.81, z + k * 3.47],
                    [0.811, 2.53, 0.046]
                );
                b.box('#5a423d', [px - 0.441 + i * 0.883, y + 2.93, z + k * 3.505], [0.811, 0.25, 0.045]);
            }
            b.box(timber, [px, y + 2.73, z + k * 3.538], [1.85, 0.079, 0.055]);
        }
        for (let j = 0; j <= 5; j++)
            b.box(timber, [x - 5 + j * 2, y + 1.97, z + k * 3.495], [0.2, 3.41, 0.18]);
        b.box(cedar, [x, y + 3.42, z + k * 3.515], [10.2, 0.26, 0.21]);
        for (let j = 0; j < 32; j++) {
            const dx = j * 0.3125 - 4.84,
                h = 2.71 * (1 - Math.abs(dx) / 5.65);
            b.box(j % 2 ? '#93502d' : '#a76032', [x + dx, y + 3.5 + h * 0.5, z + k * 3.38], [0.314, h, 0.12]);
        }
        b.box('#ffe899', [x, y + 4.15, z + k * 3.48], [2.15, 0.95, 0.1]);
        for (let j = -3; j <= 3; j++)
            b.box('#72442c', [x + j * 0.272, y + 4.15, z + k * 3.535], [0.04, 1, 0.07]);
        b.box(timber, [x, y + 4.14, z + k * 3.54], [2.16, 0.05, 0.09]);
        for (let j = -1; j <= 1; j++)
            b.box(timber, [x + j * 1.07, y + 4.16, z + k * 3.59], [0.105, 1.13, 0.1]);
        b.box(timber, [x, y + 4.67, z + k * 3.56], [2.3, 0.12, 0.1]);
        // Handrails and angled roof braces
        for (const side of [-1, 1])
            b.beam(
                timber,
                [x + k * 4.84, y + 2.59, z + 4.75],
                [x + k * 4.84, y + 3.53, z + 4.75 + side * 0.84],
                0.13
            );
        b.box(timber, [x + k * 4.88, y + 1.99, z + 4.78], [0.24, 3.42, 0.24]);
        b.box(cedar, [x + k * 3.3, y + 1.2, z + 5.18], [3.48, 0.1, 0.12]);
        for (let j = 0; j < 7; j++)
            b.box(timber, [x + k * (1.65 + j * 0.55), y + 0.74, z + 5.18], [0.098, 0.88, 0.098]);
        b.box('#e29b51', [x + k * 3.3, y + 1.261, z + 5.18], [3.5, 0.037, 0.16]);
        for (const h of [0.52, 2.73, 3.29]) {
            b.box(iron, [x + k * 4.88, y + h, z + 4.78], [0.27, 0.11, 0.27]);
            b.ellipsoid(trim, [x + k * 4.88, y + h, z + 4.925], [0.029, 0.029, 0.021]);
        }
        b.beam(cedar, [x + k * 4.88, y + 2.7, z + 4.78], [x + k * 3.96, y + 3.55, z + 4.78], 0.136);
    }
    b.box(timber, [x, y + 3.61, z + 4.78], [10.72, 0.27, 0.21]);
    b.box(trim, [x, y + 3.713, z + 4.897], [10.69, 0.029, 0.032]);
    // Brass fasteners picked out along the timber truss.
    for (let i = -4; i <= 4; i++) {
        b.box(iron, [x + i * 1.19, y + 3.59, z + 4.902], [0.119, 0.165, 0.02]);
        b.ellipsoid(trim, [x + i * 1.19, y + 3.59, z + 4.932], [0.034, 0.034, 0.028]);
    }
    for (const s of [-1, 1]) {
        const end = x + s * 4.84;
        rope(b, [x, y + 3.49, z + 4.72], [end, y + 3.49, z + 4.72], 0.324, 0.012);
        for (let j = 1; j < 10; j++) {
            const u = j * 0.1;
            const bx = x + s * 4.84 * u,
                by = y + 3.49 - 1.296 * u * (1 - u);
            b.pole(iron, [bx, by - 0.046, z + 4.72], 0.023, 0.086);
            b.ellipsoid('#ffefad', [bx, by - 0.11, z + 4.72], [0.048, 0.057, 0.048]);
        }
    }
    b.box(timber, [x, y + 4.74, z + 4.78], [0.2, 2.48, 0.22]);
    for (const k of [-1, 1])
        b.beam(cedar, [x + k * 0.65, y + 3.66, z + 4.8], [x + k * 2.51, y + 4.92, z + 4.8], 0.14);
    roof(b, x, y + 3.47, z + 0.51, 11.44, 9.35, 2.72, tile, true);
    b.box('#77655d', [x + 3.3, y + 5, z - 1.8], [0.93, 3.75, 0.87]);
    b.box(iron, [x + 3.3, y + 6.94, z - 1.8], [1.15, 0.2, 1.12]);
    for (let row = 0; row < 11; row++) {
        const cy = y + 4.96 + 0.179 * row;
        for (const side of [-1, 1]) {
            for (let j = 0; j < 3; j++) {
                const color = ['#947568', '#c68b6c', '#b07a60', '#d69c74'][(row + j * 3) % 4];
                b.box(color, [x + 3.3 + (j - 1) * 0.32, cy, z - 1.8 + side * 0.435], [0.305, 0.161, 0.048]);
                b.box(color, [x + 3.3 + side * 0.47, cy, z - 1.8 + (j - 1) * 0.287], [0.048, 0.161, 0.27]);
            }
        }
    }
    for (const s of [-1, 1]) b.pole(iron, [x + 3.3 + s * 0.245, y + 7.23, z - 1.8], 0.164, 0.41);
    return b.geometry();
}
function rope(b: Batch, a: XYZ, c: XYZ, sag: number, thickness = 0.026) {
    let prev = a;
    for (let i = 1; i <= 12; i++) {
        const u = i / 12;
        const next: XYZ = [
            a[0] + (c[0] - a[0]) * u,
            a[1] + (c[1] - a[1]) * u - 4 * sag * u * (1 - u),
            a[2] + (c[2] - a[2]) * u,
        ];
        b.branch('#d7af71', prev, next, thickness, 1);
        prev = next;
    }
}

export function dock() {
    const b = new Batch(),
        z = pier.z;
    const r = randomSource(99);
    const plank = new RoundedBoxGeometry(pier.plankWidth, 0.14, pier.halfWidth * 2, 1, 0.012);
    const lashing = new TorusGeometry(0.125, 0.02, 6, 24);
    const loop = new TorusGeometry(0.086, 0.012, 6, 24);
    for (let i = 0; i < pier.planks; i++) {
        const px = pier.first - i * pier.pitch;
        for (const side of [-1, 1]) {
            const hole = z + side * 0.975;
            b.pole('#634132', [px, pier.deck, hole], 0.03, 0.007, 1, 12);
            b.pole('#323742', [px, pier.deck + 0.004, hole], 0.021, 0.008, 1, 6);
        }
        b.add(
            plank,
            ['#ad6d46', '#c69261', '#a76e45', '#c48959', '#b77950'][Math.floor(r() * 5)],
            [px, pier.deck - 0.071, z + (r() - 0.5) * 0.027],
            [1, 1, 0.985 + r() * 0.033]
        );
    }
    for (const side of [-1, 1]) {
        b.box(timber, [-12.12, 0.49, z + side * 0.89], [11.51, 0.2, 0.21]);
        for (let j = 0; j < 6; j++) {
            const x = -7.1 - j * 2.12;
            const pz = z + side * 1.21;
            if (j !== 5) rope(b, [x, 1.19, pz], [x - 2.12, 1.19, pz], 0.235, 0.019);
            for (let k = 0; k < 4; k++) {
                b.add(
                    lashing,
                    k % 2 ? '#d09a60' : '#e8bb79',
                    [x, 1.058 + k * 0.035, pz],
                    [1, 1, 1],
                    [Math.PI / 2 + 0.049 * k, 0, 0.018 * k]
                );
            }
            b.pole('#ab683c', [x, 0.932, pz], 0.124, 0.019, 1, 24);
            b.pole('#ad7544', [x, 0.84, pz], 0.124, 0.019, 1, 24);
            for (const dx of [-1, 1])
                b.ellipsoid('#f7c472', [x + dx * 0.12, 0.89, pz], [0.013, 0.017, 0.017]);
            b.pole('#36323a', [x, 0.114, pz], 0.116, 0.38, 1, 20);
            if (j === 2 || j === 4) {
                // Sun-faded fenders on the outside of the gunwale.
                const tz = pz + side * 0.263;
                rope(b, [x, 1.14, pz], [x, 0.79, tz], 0.056, 0.014);
                b.add(loop, '#dca760', [x, 0.759, tz], [0.695, 0.695, 0.695]);
                b.pole('#db633a', [x, 0.507, tz], 0.143, 0.231, 1, 24);
                for (const k of [-1, 1]) {
                    b.ellipsoid('#e16c3b', [x, 0.507 + k * 0.106, tz], [0.142, 0.115, 0.142]);
                    b.pole('#ffdda3', [x, 0.507 + k * 0.073, tz], 0.147, 0.042, 1, 24);
                    b.pole(iron, [x, 0.507 + k * 0.196, tz], 0.062, 0.053, 1, 18);
                }
            }
            b.pole(iron, [x, 0.89, pz], 0.121, 0.068);
            b.pole(timber, [x, 0.04, z + side * 1.21], 0.112, 2.47);
            b.pole('#d8b781', [x, 1.19, z + side * 1.21], 0.125, 0.1);
            b.pole('#c2965e', [x, 1.275, z + side * 1.21], 0.113, 0.025);
            if (j === 0 || j === 5) {
                b.add(loop, '#c79157', [x, 1.753, pz], [0.695, 0.695, 0.695]);
                for (const h of [1.368, 1.572]) b.pole('#be8348', [x, h, pz], 0.101, 0.017, 1, 24);
                for (const s of [-1, 1]) b.pole(iron, [x, 1.47, pz + s * 0.087], 0.011, 0.244);
                b.pole(iron, [x, 1.32, pz], 0.125, 0.067);
                b.pole('#fff7be', [x, 1.471, pz], 0.083, 0.245);
                for (const dx of [-1, 1]) b.pole(iron, [x + dx * 0.087, 1.474, pz], 0.012, 0.246);
                b.pole(iron, [x, 1.623, pz], 0.147, 0.11, 0.34);
                b.pole(trim, [x, 1.692, pz], 0.031, 0.043);
            }
        }
    }
    rope(b, [-17.7, 1.19, z - 1.21], [-17.7, 1.19, z + 1.21], 0.225, 0.024);
    b.box('#795336', [pier.end + 0.075, pier.deck + 0.066, z], [0.142, 0.13, 2.26]);
    rope(b, [-17.7, 1.16, z + 1.21], [-16.894, 0.819, z + 2.177], 0.206, 0.021);
    for (let i = 0; i < 5; i++)
        b.add(
            lashing,
            '#e0af73',
            [-17.416, 0.755 + i * 0.028, z - 0.537],
            [1.52, 1.52, 1],
            [Math.PI / 2, 0, 0]
        );
    plank.dispose();
    lashing.dispose();
    loop.dispose();
    return b.geometry();
}
export function landmarks() {
    const b = new Batch();
    const { x, z } = tower,
        y = ground(x, z);
    b.pole('#80746a', [x, y + 0.3, z], 1.93, 0.64);
    b.pole('#fff4d8', [x, y + 4.4, z], 1.56, 8, 0.61, 24);
    b.pole('#a33423', [x, y + 7.8, z], 1.06, 0.68, 0.96, 24);
    b.pole('#b64629', [x, y + 6.79, z], 1.162, 1.09, 0.936, 24);
    b.pole('#923326', [x, y + 8.09, z], 1.35, 0.53, 1.13, 24);
    for (let j = 0; j < 20; j++) {
        const a = (Math.PI * j) / 10;
        const p: XYZ = [x + 1.425 * Math.sin(a), y + 8.92, z + 1.425 * Math.cos(a)];
        b.pole(iron, p, 0.024, 0.74);
        for (const top of [8.87, 9.284]) {
            b.beam(
                iron,
                [p[0], y + top, p[2]],
                [x + 1.425 * Math.sin(a + Math.PI / 10), y + top, z + 1.425 * Math.cos(a + Math.PI / 10)],
                0.042
            );
        }
    }
    b.pole(iron, [x, y + 8.44, z], 1.51, 0.32);
    b.pole('#fff1a5', [x, y + 9.24, z], 0.83, 1.53);
    for (let i = 0; i < 10; i++)
        b.pole(iron, [x + 0.86 * Math.sin(i * 0.628), y + 9.25, z + 0.86 * Math.cos(i * 0.628)], 0.055, 1.48);
    b.pole('#b43c26', [x, y + 10.55, z], 1.3, 1.2, 0.12);
    b.pole(iron, [x, y + 11.31, z], 0.06, 1.26);
    b.ellipsoid(trim, [x, y + 11.98, z], [0.116, 0.116, 0.116]);
    b.box(timber, [x, y + 1.42, z + 1.5], [1, 1.93, 0.23]);
    for (let j = 0; j < 3; j++) b.box(iron, [x, y + 3.35 + j * 1.42, z + 1.34 - j * 0.1], [0.34, 0.63, 0.16]);
    const s = workshop;
    b.box('#527476', [s.x, s.floor + 1.74, s.z], [9.6, 3.8, 6.8]);
    for (let i = -4; i <= 4; i++) b.box('#2f5159', [s.x + i, s.floor + 1.85, s.z + 3.42], [0.08, 3.67, 0.1]);
    b.box('#383537', [s.x, s.floor + 1.42, s.z + 3.5], [5.1, 2.82, 0.14]);
    b.box('#ffc067', [s.x, s.floor + 2.67, s.z + 3.61], [5.23, 0.24, 0.12]);
    for (let i = -1; i <= 1; i++) {
        const cx = s.x + i * 3.2;
        b.box('#244054', [cx, s.floor + 4.33, s.z], [3.47, 0.17, 7.3], [0, 0, 0.39]);
        b.box('#ffd385', [cx + 1.5, s.floor + 4.31, s.z], [0.16, 1.29, 6.86]);
    }
    return b.geometry();
}
export function cottage() {
    const b = new Batch();
    b.box('#f4ce98', [0, 0.72, 0], [4.3, 5.3, 3.9]);
    b.box(cedar, [1.1, 4, 0.28], [0.44, 1.69, 0.48]);
    roof(b, 0, 3.21, 0, 4.9, 4.41, 1.51, '#bd593b');
    for (const j of [-1, 1]) {
        b.box('#e4aa6b', [0, 3.64, j * 1.9], [2.34, 0.99, 0.09]);
        for (const k of [-1, 1]) b.box('#42546b', [k * 1.4, 2.08, 1.97 * j], [0.72, 1.12, 0.058]);
        b.box(timber, [0, 1, j * 1.96], [0.91, 1.91, 0.08]);
    }
    return b.geometry();
}
