import { Batch, XYZ } from './batch';
import { studio, randomSource } from './land';

const wood = '#7a4027',
    oak = '#c27a40',
    brass = '#edab4e',
    metal = '#28334a',
    ivory = '#ffe8a7';
const at = (x: number, y: number, z: number): XYZ => [x + studio.x, y + studio.floor, z + studio.z];

// Lamps are part of the mesh. Sunlit timber and the light pools share a material.
export const lanterns: XYZ[] = [
    at(-4.16, 2.65, 4.72),
    at(4.16, 2.65, 4.72),
    at(-2, 2.61, 1.55),
    at(2, 2.61, 1.55),
];
function lamp(b: Batch, [x, y, z]: XYZ) {
    const h = studio.floor + 3.55 - y;
    b.pole(metal, [x, y + h / 2, z], 0.015, h);
    b.pole(brass, [x, y + 0.29, z], 0.066, 0.12);
    b.pole(metal, [x, y + 0.168, z], 0.24, 0.16, 0.34, 20);
    b.pole(brass, [x, y + 0.088, z], 0.25, 0.025, 1, 20);
    b.pole('#fff4ac', [x, y - 0.024, z], 0.116, 0.248, 0.84, 20);
    b.pole(brass, [x, y - 0.154, z], 0.134, 0.052);
    b.pole(metal, [x, y - 0.19, z], 0.072, 0.04);
    for (const s of [-1, 1]) b.pole(metal, [x + s * 0.115, y - 0.027, z], 0.012, 0.26);
}

function planter(b: Batch, x: number, y: number, z: number, s: number) {
    const r = randomSource(Math.floor(x * 983));
    b.pole('#b65d36', at(x, y + 0.2 * s, z), 0.184 * s, 0.4 * s, 1.37, 16);
    b.pole('#e68b53', at(x, y + 0.398 * s, z), 0.273 * s, 0.069 * s, 1, 16);
    b.pole('#472b2a', at(x, y + 0.434 * s, z), 0.247 * s, 0.019 * s);
    for (let j = 0; j < 19; j++) {
        const a = j * 2.4;
        const d = (0.1 + 0.16 * r()) * s,
            h = (0.57 + 0.28 * r()) * s;
        const px = x + Math.sin(a) * d,
            pz = z + Math.cos(a) * d;
        b.beam('#618035', at(x, y + 0.42 * s, z), at(px, y + h, pz), 0.019 * s);
        b.ellipsoid(
            ['#4e783e', '#809d37', '#b0bc47'][j % 3],
            at(px, y + h, pz),
            [0.069 * s, 0.2 * s, 0.035 * s],
            [a + 0.16, 0.82, 0]
        );
        if (j % 3 === 0) {
            const cy = y + h + 0.195 * s;
            b.branch('#7f9437', at(px, y + h, pz), at(px, cy, pz), 0.007 * s);
            for (let k = 0; k < 6; k++) {
                const angle = (k * Math.PI) / 3 + 0.13 * j;
                b.ellipsoid(
                    j % 2 ? '#f99944' : '#ffefb0',
                    at(px + 0.039 * s * Math.sin(angle), cy + 0.036 * s * Math.cos(angle), pz),
                    [0.022 * s, 0.039 * s, 0.013 * s],
                    [0.15, 0.1, -angle]
                );
            }
            b.ellipsoid('#ffc13f', at(px, cy, pz + 0.015 * s), [0.028 * s, 0.027 * s, 0.02 * s]);
        }
    }
}

function bookshelf(b: Batch, x: number) {
    const r = randomSource(814 + x * 100);
    const books = ['#4f7490', '#953e37', '#35535a', '#c69b65', '#578079', '#d47647', '#b1644d'];
    b.box('#58332b', at(x, 1.71, -3.11), [2.35, 2.73, 0.095]);
    for (const off of [-1.16, 0, 1.16]) b.box(wood, at(x + off, 1.72, -2.91), [0.081, 2.79, 0.48]);
    for (let i = 0; i < 6; i++) {
        const y = 0.44 + 0.512 * i;
        b.box(oak, at(x, y, -2.91), [2.32, 0.065, 0.49]);
        if (i === 5) continue;
        for (const off of [-1.1, 0.06]) {
            let dx = 0.016;
            if (r() < 0.21) {
                b.box('#ac7042', at(x + off + 0.49, y + 0.196, -2.92), [0.9, 0.33, 0.38]);
                b.box(brass, at(x + off + 0.49, y + 0.196, -2.709), [0.17, 0.07, 0.04]);
                continue;
            }
            while (dx < 0.93) {
                const h = 0.255 + 0.197 * r(),
                    w = 0.06 + 0.1 * r(),
                    z = -2.878 + r() * 0.046;
                const cx = x + off + dx + w * 0.5;
                b.box(books[Math.floor(r() * books.length)], at(cx, y + 0.036 + h * 0.5, z), [w, h, 0.364]);
                b.box('#e5bf8b', at(cx, y + 0.106, z + 0.184), [w * 0.8, 0.016, 0.008]);
                dx += w + 0.018;
            }
        }
    }
}

function desk(b: Batch, x: number, z: number) {
    for (const side of [-1, 1]) {
        for (const end of [-1, 1])
            b.box(wood, at(x + side * 1.12, 0.73, z + end * 0.36), [0.087, 0.81, 0.085]);
        b.box(wood, at(x + side * 1.12, 0.52, z), [0.07, 0.071, 0.77]);
    }
    b.box(oak, at(x, 1.14, z), [2.55, 0.117, 0.99]);
    b.box('#ebb171', at(x, 1.19, z), [2.6, 0.036, 1]);
    b.box('#39465a', at(x, 1.23, z - 0.27), [0.67, 0.05, 0.33]);
    b.box(metal, at(x, 1.42, z - 0.27), [0.098, 0.34, 0.087]);
    b.box(metal, at(x, 1.8, z - 0.27), [1.32, 0.78, 0.07]);
    b.box('#599cb5', at(x, 1.8, z - 0.231), [1.24, 0.7, 0.012]);
    for (let i = 0; i < 6; i++)
        b.box(i % 2 ? '#aee1d8' : '#ffe6b6', at(x - 0.31 + (i % 3) * 0.049, 2.036 - i * 0.078, z - 0.221), [
            0.26 + 0.05 * i,
            0.017,
            0.009,
        ]);
    b.box('#28394a', at(x, 1.236, z + 0.24), [0.73, 0.048, 0.24]);
    b.pole(ivory, at(x + 0.67, 1.318, z + 0.16), 0.09, 0.22);
    b.pole('#462522', at(x + 0.67, 1.43, z + 0.16), 0.078, 0.005);
    planter(b, x - 0.95, 1.21, z - 0.06, 0.67);
    // Swivel chair opposite the desk
    b.pole(metal, at(x, 0.57, z + 0.81), 0.055, 0.48);
    for (let i = 0; i < 5; i++) {
        const a = i * 1.2566;
        b.beam(
            metal,
            at(x, 0.46, z + 0.81),
            at(x + 0.32 * Math.sin(a), 0.36, z + 0.81 + 0.32 * Math.cos(a)),
            0.054
        );
    }
    b.cushion('#234c55', at(x, 0.832, z + 0.81), [0.68, 0.143, 0.62]);
    b.cushion('#2c5961', at(x, 1.195, z + 1.144), [0.68, 0.78, 0.127], [0.13, 0, 0]);
}

// A layered wooden sunrise relief, echoing Ray's tail light.
function relief(b: Batch) {
    b.box('#482e2b', at(0, 2, -3.166), [2.68, 1.54, 0.091]);
    b.box('#f0b862', at(0, 2, -3.108), [2.57, 1.44, 0.038]);
    b.box('#31537a', at(0, 2, -3.083), [2.47, 1.34, 0.026]);
    b.ellipsoid('#ffe4a4', at(0.28, 2.163, -3.061), [0.336, 0.336, 0.016]);
    for (let j = 0; j < 2; j++) {
        for (let i = 0; i < 58; i++) {
            const dx = (i - 28.5) * 0.042;
            const h = 0.39 + 0.13 * Math.cos(6 * dx + 1.67 * j) + 0.21 * Math.abs(dx) - j * 0.18;
            b.box(j ? '#203956' : '#45949c', at(dx, 1.34 + h / 2, -3.036 + j * 0.031), [0.042, h, 0.025]);
        }
    }
    for (let j = 0; j < 5; j++)
        b.box(brass, at(0.287, 1.51 + 0.06 * j, -2.98), [0.08 + 0.11 * j, 0.016, 0.016]);
}

export function furnish(b: Batch) {
    relief(b);
    for (let j = 0; j < 27; j++)
        b.box(j % 2 ? '#b57543' : '#b06a3e', at(0, 0.27, -3.22 + j * 0.25), [9.95, 0.089, 0.246]);
    b.box('#e7a865', at(0, 1.91, -3.29), [9.98, 3.22, 0.13]);
    b.box(wood, at(0, 3.49, 0), [10.08, 0.14, 6.94]);
    for (let j = -3; j <= 3; j++) b.box('#643928', at(j * 1.54, 3.318, 0), [0.163, 0.22, 6.81]);
    bookshelf(b, -3.42);
    bookshelf(b, 3.42);
    desk(b, -2.36, 1.02);
    b.box('#ae4937', at(0.35, 0.328, -0.16), [3.58, 0.021, 4.1]);
    for (const s of [-1, 1]) {
        b.box('#efb75d', at(0.35 + 0.075 * s + 1.54 * s, 0.341, -0.16), [0.028, 0.008, 3.94]);
        b.box('#efb75d', at(0.35, 0.341, -0.16 + 1.96 * s), [3.23, 0.008, 0.03]);
    }
    // Reading nook, linen cushions, table and stacked journals
    b.box(wood, at(2.79, 0.57, 0.44), [2.9, 0.45, 1.2]);
    b.cushion('#36626b', at(2.79, 1.1, -0.076), [2.81, 1.11, 0.24], [-0.11, 0, 0]);
    for (const s of [-1, 1]) {
        b.cushion('#448384', at(2.79 + s * 0.594, 0.86, 0.48), [1.17, 0.28, 1.025]);
        b.cushion('#2f5a61', at(2.79 + s * 1.31, 0.929, 0.44), [0.24, 0.63, 1.22]);
        b.cushion(
            s > 0 ? '#e7c27f' : '#d96443',
            at(2.79 + s * 0.82, 1.24, 0.295),
            [0.58, 0.56, 0.21],
            [-0.22, 0, s * 0.23]
        );
    }
    b.pole(wood, at(2.76, 0.57, 1.88), 0.17, 0.52);
    b.pole(oak, at(2.76, 0.85, 1.88), 0.61, 0.085, 1, 28);
    for (let i = 0; i < 3; i++)
        b.box(
            ['#376472', '#b54c34', '#ecd7a9'][i],
            at(2.59, 0.939 + i * 0.081, 1.85),
            [0.39, 0.08, 0.27],
            [0, i * 0.13, 0]
        );
    planter(b, 3.04, 0.9, 1.85, 0.45);
    for (const s of [-1, 1]) {
        planter(b, s * 1.94, 0.33, 4.55, 1.1);
        planter(b, s * 2.53, 0.33, 4.72, 0.72);
        planter(b, s * 4.21, 0.32, 2.31, 1.58);
    }
    lanterns.forEach((l) => lamp(b, l));
}
