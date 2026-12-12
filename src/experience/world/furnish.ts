import { Batch, XYZ } from './batch';
import { studio, randomSource } from './land';

const wood = '#7a4027',
    oak = '#c27a40',
    brass = '#edab4e',
    metal = '#28334a';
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
                b.box('#cca76d', at(cx, y + h - 0.016, z + 0.184), [w * 0.8, 0.012, 0.009]);
                if (w > 0.117) b.box('#edd697', at(cx, y + h * 0.56, z + 0.184), [w * 0.39, h * 0.29, 0.011]);
                dx += w + 0.018;
            }
        }
    }
}

// Cork pinboard above the display. Tiny instant prints and drafting tools.
function pinboard(b: Batch) {
    b.box('#4c322d', at(0, 2.165, -3.16), [2.77, 1.49, 0.115]);
    b.box('#d99147', at(0, 2.165, -3.084), [2.69, 1.42, 0.043]);
    b.box('#28505a', at(0, 2.165, -3.053), [2.59, 1.33, 0.027]);
    for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 0.47,
            y = 2.651 - 0.151 * Math.cos((i - 2) * 0.61);
        if (i)
            b.branch(
                '#edbd75',
                at(x - 0.47, 2.659 - 0.151 * Math.cos((i - 3) * 0.61), -3.006),
                at(x, y + 0.008, -3.006),
                0.008,
                1
            );
        const a = 0.13 * Math.sin(4 * i + 0.65);
        b.box('#f7daaa', at(x, y - 0.143, -2.992), [0.348, 0.357, 0.018], [0, 0, a]);
        b.box(
            ['#628f9c', '#d88552', '#5297a5', '#395576', '#846781'][i],
            at(x, y - 0.12, -2.98),
            [0.297, 0.249, 0.01],
            [0, 0, a]
        );
        b.ellipsoid('#ffe298', at(x + 0.06, y - 0.075, -2.969), [0.042, 0.042, 0.006]);
        b.box('#e7a45b', at(x, y + 0.021, -2.963), [0.048, 0.117, 0.039], [0, 0, a]);
    }
    for (const s of [-1, 1]) {
        for (let i = 0; i < 3; i++) {
            const x = s * (0.977 + i * 0.112);
            b.pole('#ffd898', at(x, 1.97, -2.974), 0.014, 0.406, 1, 12);
            b.pole([metal, '#d07644', '#50a198'][i], at(x, 1.81, -2.974), 0.035, 0.163, 0.77, 12);
            b.box(brass, at(x, 2.142, -3), [0.063, 0.029, 0.072]);
        }
    }
}
export function boards() {
    const b = new Batch();
    for (let j = 0; j < 27; j++)
        b.box(j % 2 ? '#b57543' : '#b06a3e', at(0, 0.27, -3.22 + j * 0.25), [9.95, 0.089, 0.246]);
    // Crimson woven runner with gold binding and a geometric wave border.
    b.box('#963d34', at(0, 0.337, 1.03), [2.66, 0.019, 3.74]);
    for (const s of [-1, 1]) {
        for (const u of [1.166, 1.27]) {
            b.box('#efb75d', at(s * u, 0.348, 1.03), [0.016, 0.004, 3.64]);
            b.box('#efb75d', at(0, 0.348, 1.03 + s * (u + 0.54)), [2.55, 0.004, 0.016]);
        }
        for (let i = 0; i < 13; i++) {
            b.box(
                '#ee9953',
                at(s * 1.218, 0.35, -0.55 + i * 0.263),
                [0.066, 0.004, 0.066],
                [0, Math.PI / 4, 0]
            );
            b.box('#dcad7f', at(i * 0.202 - 1.21, 0.347, 1.03 + s * 1.891), [0.126, 0.012, 0.06]);
        }
    }
    return b.geometry();
}

export function furnish() {
    const b = new Batch();
    pinboard(b);
    b.box('#d9a473', at(0, 1.91, -3.29), [9.98, 3.22, 0.13]);
    b.box(wood, at(0, 3.49, 0), [10.08, 0.14, 6.94]);
    for (let j = -3; j <= 3; j++) b.box('#643928', at(j * 1.54, 3.318, 0), [0.163, 0.22, 6.81]);
    // Rolled field chart to the left and a library to the right.
    b.box('#432c29', at(-3.42, 1.897, -3.092), [2.406, 2.271, 0.08]);
    b.box('#b07b4a', at(-3.42, 1.897, -3.036), [2.34, 2.207, 0.062]);
    for (const h of [0.862, 2.934]) {
        b.branch(wood, at(-4.628, h, -2.982), at(-2.211, h, -2.982), 0.057, 1);
        for (const x of [-4.576, -2.263]) b.box(brass, at(x, h, -2.984), [0.066, 0.11, 0.11]);
    }
    bookshelf(b, 3.42);
    // Walnut wainscot, recessed ceiling and a pair of framed window seats.
    for (const s of [-1, 1]) {
        b.box('#b96d41', at(s * 4.865, 1.97, 0), [0.064, 3.04, 6.58]);
        b.box('#603e34', at(s * 4.79, 0.793, 0), [0.086, 0.94, 6.58]);
        for (let i = -3; i <= 3; i++) {
            b.box('#955334', at(s * 4.73, 0.795, i * 0.925), [0.045, 0.777, 0.847]);
            b.box('#e7a164', at(s * 4.806, 2.23, i * 0.925), [0.088, 1.933, 0.043]);
        }
        for (const level of [0.423, 1.26, 3.185]) {
            b.box(oak, at(s * 4.717, level, 0), [0.15, 0.09, 6.64]);
            b.box(wood, at(0, level, -3.146), [9.5, 0.11, 0.084]);
        }
        for (const x of [1.62, 2.05, 4.67]) b.box(wood, at(s * x, 1.907, -3.124), [0.102, 3.026, 0.137]);
        // Pierced shelf trimmings and a shadow line beneath the cornice.
        if (s < 0) continue;
        b.box(wood, at(s * 3.42, 3.055, -2.917), [2.53, 0.127, 0.61]);
        b.box(oak, at(s * 3.42, 3.135, -2.917), [2.59, 0.05, 0.659]);
        b.box(brass, at(s * 3.42, 3.082, -2.605), [2.53, 0.018, 0.024]);
    }
    // A swivel chair rolled aside so the screen stays visible from the door.
    for (let i = 0; i < 5; i++) {
        const a = i * Math.PI * 0.4;
        const x = 1.04 + 0.334 * Math.sin(a),
            z = -1.18 + 0.334 * Math.cos(a);
        b.beam(metal, at(1.04, 0.469, -1.18), at(x, 0.399, z), 0.048);
        b.ellipsoid(metal, at(x, 0.369, z), [0.041, 0.046, 0.048]);
    }
    b.pole(brass, at(1.04, 0.58, -1.18), 0.046, 0.34);
    b.cushion('#285969', at(1.04, 0.797, -1.18), [0.656, 0.168, 0.606], [0, 0.27, 0]);
    b.cushion('#285969', at(1.12, 1.163, -0.893), [0.657, 0.808, 0.134], [0.106, 0.27, 0]);
    for (const s of [-1, 1]) {
        b.beam(oak, at(1.044 + s * 0.272, 0.77, -1.18), at(1.044 + s * 0.272, 1.04, -1.18), 0.048);
        b.cushion(wood, at(1.044 + s * 0.272, 1.04, -1.18), [0.075, 0.052, 0.342]);
    }
    // Button tufting and brass handhold.
    for (const i of [-1, 0, 1])
        b.ellipsoid(brass, at(1.132 + i * 0.152, 1.29, -0.822 - i * 0.043), [0.021, 0.021, 0.013]);
    b.beam(brass, at(0.98, 1.481, -0.784), at(1.278, 1.481, -0.858), 0.021);
    b.box(wood, at(3.68, 0.584, 1.12), [1.22, 0.45, 2.54]);
    b.cushion('#234852', at(4.204, 1.099, 1.12), [0.24, 1.1, 2.54], [0, 0, -0.12]);
    for (const s of [-1, 1]) {
        b.cushion('#417575', at(3.641, 0.852, 1.12 + s * 0.544), [1.045, 0.28, 1.062]);
        b.cushion('#2b565b', at(3.68, 0.98, 1.12 + s * 1.175), [1.21, 0.68, 0.226]);
        b.cushion(
            s > 0 ? '#df7856' : '#ffbf63',
            at(3.886, 1.231, 1.12 + s * 0.705),
            [0.244, 0.557, 0.58],
            [s * 0.24, 0, -0.33]
        );
    }
    b.pole(wood, at(2.35, 0.578, 1.55), 0.135, 0.51);
    b.pole(oak, at(2.35, 0.85, 1.55), 0.488, 0.076, 1, 40);
    for (let i = 0; i < 3; i++) {
        b.box(
            ['#336477', '#cc5f33', '#e4b66d'][i],
            at(2.287, 0.928 + i * 0.074, 1.62),
            [0.34, 0.069, 0.241],
            [0, 0.1 * i, 0]
        );
        b.box('#edc795', at(2.287, 0.928 + i * 0.074, 1.62), [0.332, 0.053, 0.249], [0, 0.1 * i, 0]);
    }
    planter(b, 2.454, 0.887, 1.38, 0.37);
    planter(b, -3.99, 0.32, 2.36, 1.72);
    for (const s of [-1, 1]) {
        planter(b, s * 1.94, 0.33, 4.55, 1.1);
        planter(b, s * 2.53, 0.33, 4.72, 0.72);
    }
    lanterns.forEach((l) => lamp(b, l));
    return b.geometry();
}
