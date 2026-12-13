import { TorusGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Batch, XYZ } from './batch';
import { ground, pier, randomSource, tower, workshop } from './land';

const timber = '#6e3d28',
    cedar = '#a3582c',
    trim = '#df9753',
    iron = '#27354b';

// Gables face down the local Z axis. Batten spacing stays fixed when scaled.
function roof(b: Batch, x: number, y: number, z: number, w: number, d: number, rise: number, color: string) {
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
    }
    b.box('#35485a', [x, y + rise + 0.058, z], [0.23, 0.18, d + 0.35]);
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
