import { TorusGeometry } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Batch, XYZ } from './batch';
import beacon from './beacon.json';
import { ground, randomSource, tower, workshop } from './land';
import { ladder, lowPiles, pier, piles, rails } from './pier';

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

export function ladderRails() {
    const b = new Batch();
    const { x, z, half, top } = ladder;
    for (const side of [-1, 1]) {
        const p = z + side * half;
        b.branch('#dbe5e4', [x, .3, p], [x, top, p], .032, 1);
        b.branch('#dbe5e4', [x, top, p], [x - .29, top, p], .036, 1);
        b.pole('#dbe5e4', [x - .29, .67, p], .036, .54);
    }
    return b.geometry();
}

export function dock() {
    const b = new Batch();
    const { deck, low, join, entry, end, south, north, tread, landing, halfWidth } = pier;
    const r = randomSource(99);
    const lashing = new TorusGeometry(0.125, 0.02, 6, 24);
    const loop = new TorusGeometry(0.086, 0.012, 6, 24);
    const colors = ['#ad6d46', '#c69261', '#a76e45', '#c48959', '#b77950'];
    function floor(left: number, right: number, back: number, front: number, y: number, across = false) {
        const length = across ? front - back : right - left;
        const width = across ? right - left : front - back;
        const n = Math.round(length / 0.27);
        const plank = new RoundedBoxGeometry(length / n - 0.007, 0.14, width, 1, 0.012);
        for (let i = 0; i < n; i++) {
            const offset = length * ((i + 0.5) / n - 0.5);
            const x = (left + right) / 2 + (across ? 0 : offset);
            const z = (back + front) / 2 + (across ? offset : 0);
            b.add(plank, colors[Math.floor(r() * colors.length)], [x, y - 0.07, z],
                [1, 1, 1], [0, across ? Math.PI / 2 : 0, 0]);
            for (const side of [-1, 1]) {
                const d = side * (width / 2 - 0.22);
                b.pole(iron, [x + (across ? d : 0), y, z + (across ? 0 : d)], 0.021, 0.008, 1, 6);
            }
        }
        for (const k of [-1, 0, 1]) {
            const d = k * (width / 2 - 0.22);
            b.box(timber, [(left + right) / 2 + (across ? d : 0), y - 0.23,
                (back + front) / 2 + (across ? 0 : d)], across ? [0.18, 0.2, length] : [length, 0.2, 0.18]);
        }
        plank.dispose();
    }
    floor(end, join, north, south, deck, true);
    floor(join, entry, south - 2 * halfWidth, south, deck);
    floor(join, join + landing, south, south + landing, low, true);
    b.box(cedar, [join + landing / 2, low + 0.08, south + tread / 2], [landing, 0.16, tread]);
    b.box(trim, [join + landing / 2, low + 0.15, south + tread], [landing, 0.022, 0.033]);
    for (const [x, z] of lowPiles) {
        b.pole(timber, [x, -0.45, z], 0.11, 1.68);
        b.pole(iron, [x, low + 0.08, z], 0.064, 0.16);
        b.pole(trim, [x, low + 0.16, z], 0.091, 0.036);
    }
    // East-facing ladder, clear of both the stern and the stair tread.
    const { x, z: lz, half, rung, spacing } = ladder;
    for (const side of [-1, 1]) {
        const z = lz + side * half;
        b.branch('#dbe5e4', [x, -.81, z], [x, .38, z], .039, 1);
    }
    for (let i = 0; i < 4; i++) b.box(iron, [x, rung - i * spacing, lz], [.13, .052, 2 * half]);
    for (const line of rails) {
        for (let i = 1; i < line.length; i++) {
            const [x, z] = line[i - 1], [a, c] = line[i];
            rope(b, [x, 1.19, z], [a, 1.19, c], 0.18, 0.023);
        }
    }
    for (const [x, pz] of piles) {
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
        if (pz < north + 0.2 && x > end + 1 && x < join - 1) {
            // Sun-faded fenders on the outside of the gunwale.
            const tz = pz - 0.263;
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
        b.pole(timber, [x, 0.04, pz], 0.112, 2.47);
        b.pole('#d8b781', [x, 1.19, pz], 0.125, 0.1);
        b.pole('#c2965e', [x, 1.275, pz], 0.113, 0.025);
        if (x > entry - 1 || (x < end + 0.2 && (pz < north + 1 || pz > south - 1))) {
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
    lashing.dispose();
    loop.dispose();
    return b.geometry();
}
export function distantLight() {
    const b = new Batch();
    const { x, z } = tower;
    const y = ground(x, z);
    const deck = y + beacon.steps * beacon.rise;
    b.pole('#978776', [x, y + .23, z], 2.03, .46, 1, 24);
    b.pole('#fff4d8', [x, (deck + y) / 2, z], 1.935, deck - y, .79, 32);
    b.pole('#b13724', [x, y + 9.77, z], 1.634, .85, .983, 32);
    b.pole('#923326', [x, deck - .32, z], 1.62, .41, 1.15, 32);
    b.pole(iron, [x, deck - .07, z], 2.13, .14, 1, 32);
    b.pole('#fff1a5', [x, deck + 1, z], 1.12, 2);
    for (let j = 0; j < 24; j++) {
        const a = j * Math.PI / 12, next = a + Math.PI / 12;
        const dx = Math.sin(a), dz = Math.cos(a);
        b.pole(iron, [x + 2.08 * dx, deck + .49, z + 2.08 * dz], .026, .98, 1, 6);
        b.beam(iron, [x + 2.08 * dx, deck + .98, z + 2.08 * dz],
            [x + 2.08 * Math.sin(next), deck + .98, z + 2.08 * Math.cos(next)], .055);
        if (!(j % 2)) b.pole(iron, [x + 1.13 * dx, deck + 1, z + 1.13 * dz], .04, 2, 1, 6);
    }
    b.pole('#b43c26', [x, deck + 2.52, z], 1.35, 1, .13, 24);
    b.pole(trim, [x, deck + 3.38, z], .045, .8);
    b.ellipsoid(trim, [x, deck + 3.18, z], [.16, .16, .16]);
    b.box('#195062', [x + .97, y + 1, z + 1.63], [1.37, 2.05, .17], [0, .53, 0]);
    for (let j = 0; j < 3; j++)
        b.box(iron, [x - .06, y + 3.51 + j * 2.37, z + 1.79 - j * .082], [.36, .77, .13]);
    return b.geometry();
}

export function landmarks() {
    const b = new Batch();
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
