import { Batch } from './batch';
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
            for (let i = 0; i < 22; i++)
                b.box(
                    '#38546b',
                    [x + (k * w) / 4, y + rise / 2 + 0.106, z + d * (i / 22 - 0.5)],
                    [len, 0.063, 0.055],
                    rotation
                );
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
    b.box('#73432e', [x, y + 1.91, z], [10, 3.18, 6.8]);
    for (const k of [-1, 1]) {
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
                h = 2.51 * (1 - Math.abs(dx) / 5.3);
            b.box(j % 2 ? '#93502d' : '#a76032', [x + dx, y + 3.5 + h * 0.5, z + k * 3.38], [0.314, h, 0.12]);
        }
        b.box('#ffd57c', [x, y + 4.15, z + k * 3.48], [2.15, 0.95, 0.1]);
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
        b.box('#915135', [x + k * 2.1, y + 0.56, z + 4.64], [0.65, 0.49, 0.58]);
        b.ellipsoid('#719044', [x + k * 2.1, y + 0.89, z + 4.64], [0.44, 0.33, 0.44]);
    }
    b.box(timber, [x, y + 3.61, z + 4.78], [10.72, 0.27, 0.21]);
    b.box(timber, [x, y + 4.74, z + 4.78], [0.2, 2.48, 0.22]);
    for (const k of [-1, 1])
        b.beam(cedar, [x + k * 0.65, y + 3.66, z + 4.8], [x + k * 2.51, y + 4.92, z + 4.8], 0.14);
    roof(b, x, y + 3.47, z + 0.51, 11.44, 9.35, 2.72, tile, true);
    b.box('#77655d', [x + 3.3, y + 5, z - 1.8], [0.93, 3.75, 0.87]);
    b.box(iron, [x + 3.3, y + 6.94, z - 1.8], [1.15, 0.2, 1.12]);
    return b.geometry();
}
export function dock() {
    const b = new Batch(),
        z = pier.z;
    const r = randomSource(99);
    for (let i = 0; i < 42; i++) {
        b.box(
            ['#b17648', '#c69261', '#a76e45'][Math.floor(r() * 3)],
            [-6.55 - i * 0.274, pier.deck - 0.071, z],
            [0.266, 0.14, 2.31]
        );
    }
    for (const side of [-1, 1]) {
        b.box(timber, [-12.12, 0.49, z + side * 0.89], [11.51, 0.2, 0.21]);
        for (let j = 0; j < 6; j++) {
            const x = -7.1 - j * 2.12;
            b.pole(timber, [x, 0.04, z + side * 1.21], 0.112, 2.47);
            b.pole('#d8b781', [x, 1.19, z + side * 1.21], 0.125, 0.1);
            b.pole('#c2965e', [x, 1.275, z + side * 1.21], 0.113, 0.025);
        }
    }
    return b.geometry();
}
export function boat() {
    const b = new Batch();
    const profile = (i: number, k: number, h: number): [number, number, number] => {
        const t = i / 10;
        return [2.06 * t, -0.06 + h + 0.26 * t * t, k * (0.58 + 0.54 * h) * (1 - t * t * 0.95)];
    };
    for (const k of [-1, 1])
        for (let i = -10; i < 10; i++) {
            for (let j = 0; j < 5; j++) {
                b.beam(
                    j === 4 ? '#fac587' : j === 0 ? '#155263' : cedar,
                    profile(i, k, j * 0.126),
                    profile(i + 1, k, j * 0.126),
                    0.136,
                    0.139
                );
            }
        }
    b.box(timber, [0, 0.07, 0], [3.17, 0.12, 0.9]);
    for (const dx of [-0.91, 0, 1.01]) b.box('#daa253', [dx, 0.34, 0], [0.34, 0.08, 1.26]);
    return b.geometry();
}
export function landmarks() {
    const b = new Batch();
    const { x, z } = tower,
        y = ground(x, z);
    b.pole('#80746a', [x, y + 0.3, z], 1.93, 0.64);
    b.pole('#fff4d8', [x, y + 4.4, z], 1.56, 8, 0.61, 24);
    b.pole('#a33423', [x, y + 7.8, z], 1.06, 0.68, 0.96, 24);
    b.pole(iron, [x, y + 8.44, z], 1.51, 0.32);
    b.pole('#ffe4a5', [x, y + 9.24, z], 0.83, 1.53);
    for (let i = 0; i < 10; i++)
        b.pole(iron, [x + 0.86 * Math.sin(i * 0.628), y + 9.25, z + 0.86 * Math.cos(i * 0.628)], 0.055, 1.48);
    b.pole('#b43c26', [x, y + 10.55, z], 1.3, 1.2, 0.12);
    b.pole(iron, [x, y + 11.31, z], 0.06, 1.26);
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
