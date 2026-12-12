import { CylinderGeometry, ExtrudeGeometry, Shape, TorusGeometry } from 'three';
import { Batch, XYZ } from './batch';
import { studio, randomSource } from './land';

const wood = '#7a4027',
    oak = '#c27a40',
    brass = '#edab4e',
    metal = '#28334a';
const at = (x: number, y: number, z: number): XYZ => [x + studio.x, y + studio.floor, z + studio.z];

export const lanterns: XYZ[] = [
    at(-4.16, 2.65, 4.72),
    at(4.16, 2.65, 4.72),
    at(-2.32, 2.91, 1.55),
    at(2.32, 2.91, 1.55),
];
export const plants: [string, XYZ, number, number][] = [
    ['Marigolds', at(2.454, 0.887, 1.38), 0.37, -0.7],
    ['Lilies', at(-3.99, 0.32, 2.36), 1.5, 0.16],
    ['Marigolds', at(-1.94, 0.33, 4.55), 1.1, 0.82],
    ['Lilies', at(-2.54, 0.33, 4.72), 0.69, 1.71],
    ['Lilies', at(1.94, 0.33, 4.55), 0.95, -0.32],
    ['Marigolds', at(2.53, 0.33, 4.72), 0.73, -1.8],
];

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
    // The compass is woven into the runner in the floor shader.
    b.box('#963d34', at(0, 0.337, 1.03), [2.66, 0.019, 3.74]);
    for (const s of [-1, 1])
        for (let i = 0; i < 55; i++)
            b.box(
                i % 3 ? '#e0b36d' : '#a46530',
                at(i * 0.046 - 1.242, 0.341, 1.03 + s * 1.901),
                [0.027, 0.009, 0.083]
            );
    return b.geometry();
}

// A shallow map chest, an instrument shelf and the clock are mounted
// against the walls, outside the central route used for navigation.
function fieldLibrary(b: Batch) {
    const blue = '#244653',
        cream = '#f2da99';
    b.box('#5a3025', at(-3.44, 0.58, -2.936), [2.33, 0.508, 0.521]);
    b.box(oak, at(-3.44, 0.841, -2.93), [2.42, 0.046, 0.601]);
    for (let j = 0; j < 3; j++)
        for (let i = 0; i < 2; i++) {
            const x = -4.012 + i * 1.146,
                h = 0.422 + 0.154 * j;
            b.box('#a85e31', at(x, h, -2.659), [1.109, 0.133, 0.046]);
            b.box('#673227', at(x, h, -2.631), [0.213, 0.079, 0.017]);
            b.box(cream, at(x, h, -2.619), [0.158, 0.047, 0.016]);
            for (const s of [-1, 1]) b.box(brass, at(x + s * 0.32, h, -2.592), [0.164, 0.035, 0.079]);
        }
    // A pair of chart tubes and a brass field glass in a stitched case.
    for (let i = 0; i < 3; i++) {
        const z = -2.9 + 0.092 * i;
        b.branch(i === 2 ? '#f1bc64' : cream, at(-4.43, 0.918, z), at(-3.64 + i * 0.113, 0.918, z), 0.052, 1);
        for (const x of [-4.32, -3.988]) b.branch(wood, at(x, 0.918, z), at(x + 0.032, 0.918, z), 0.053, 1);
    }
    for (const x of [-2.71, -2.57]) {
        b.branch(blue, at(x, 0.95, -2.982), at(x, 0.95, -2.717), 0.049, 1.37);
        b.branch(brass, at(x, 0.95, -2.732), at(x, 0.95, -2.707), 0.07, 1);
        b.branch('#1d2841', at(x, 0.95, -2.705), at(x, 0.95, -2.689), 0.055, 1);
    }
    b.box(wood, at(-2.64, 0.893, -2.849), [0.39, 0.072, 0.314]);
    // Brass clock on the west wall.
    const face = at(-4.725, 2.24, 0.44);
    const dial = new CylinderGeometry(1, 1, 1, 64);
    for (const [x, r, color] of [
        [0, 0.596, wood],
        [0.056, 0.545, brass],
        [0.094, 0.513, blue],
        [0.136, 0.434, cream],
    ] as const)
        b.add(dial, color, [face[0] + x, face[1], face[2]], [r, 0.075, r], [0, 0, Math.PI / 2]);
    for (let j = 0; j < 60; j++) {
        const a = (Math.PI * j) / 30;
        const tip = (r: number, x: number): XYZ =>
            at(-4.725 + x, 2.24 + r * Math.cos(a), 0.44 + r * Math.sin(a));
        b.branch(blue, tip(j % 5 ? 0.38 : 0.329, 0.181), tip(0.408, 0.181), j % 5 ? 0.005 : 0.012, 1);
        if (j % 5 === 0) b.ellipsoid(brass, tip(0.474, 0.14), [0.012, 0.015, 0.015]);
        if (j === 8 || j === 41) b.beam(blue, tip(-0.059, 0.2), tip(j === 8 ? 0.29 : 0.215, 0.2), 0.026);
        if (j === 25) b.branch('#c24a2a', tip(-0.083, 0.214), tip(0.311, 0.214), 0.008);
    }
    b.ellipsoid(brass, at(-4.501, 2.24, 0.44), [0.025, 0.037, 0.037]);
    dial.dispose();
    // A miniature cutter on the west shelf, with a shallow curved hull.
    b.box(oak, at(-4.593, 1.557, -1.402), [0.41, 0.074, 2.002]);
    for (const z of [-2.12, -0.705]) {
        b.beam(wood, at(-4.756, 1.267, z), at(-4.461, 1.542, z), 0.056);
        b.box(brass, at(-4.381, 1.55, z), [0.026, 0.109, 0.079]);
    }
    b.box(blue, at(-4.583, 1.632, -1.386), [0.247, 0.081, 0.958]);
    b.ellipsoid('#a04028', at(-4.578, 1.779, -1.401), [0.13, 0.143, 0.734]);
    b.ellipsoid(cream, at(-4.578, 1.83, -1.402), [0.145, 0.072, 0.751]);
    b.pole(wood, at(-4.578, 2.271, -1.427), 0.02, 0.963);
    for (const s of [-1, 1]) {
        const sail = new Shape();
        sail.moveTo(0, 0);
        sail.lineTo(0.467, 0);
        sail.quadraticCurveTo(0.22, 0.29, 0, s > 0 ? 0.756 : 0.562);
        const cloth = new ExtrudeGeometry(sail, { depth: 0.012, bevelEnabled: false, curveSegments: 10 });
        b.add(
            cloth,
            s < 0 ? '#e46b35' : '#ffeac3',
            at(-4.57, 1.94, -1.427 + s * 0.049),
            [1, 1, 1],
            [0, (-s * Math.PI) / 2, 0]
        );
        cloth.dispose();
        b.branch('#e8bb72', at(-4.577, 2.677, -1.421), at(-4.577, 1.834, -1.42 + s * 0.69), 0.006);
    }
    // Brass picture lights above the survey chart and workbench.
    for (const x of [-3.43, -0.22, 3.43]) {
        for (const s of [-1, 1])
            b.branch(brass, at(x + s * 0.51, 3.126, -3.146), at(x + s * 0.51, 3.024, -2.548), 0.024);
        b.box(blue, at(x, 3.041, -2.518), [1.445, 0.083, 0.17]);
        b.box('#ffe09c', at(x, 2.996, -2.512), [1.371, 0.024, 0.144]);
        for (const s of [-1, 1]) b.box(brass, at(x + s * 0.717, 3.036, -2.512), [0.052, 0.101, 0.174]);
    }
    // A hanging strap with a satchel near the door.
    b.box(wood, at(-4.694, 2.616, 2.144), [0.095, 0.187, 1.486]);
    for (let i = 0; i < 4; i++)
        b.branch(
            brass,
            at(-4.711, 2.626, 1.637 + 0.342 * i),
            at(-4.523, 2.628, 1.637 + 0.342 * i),
            0.028,
            1.2
        );
    for (const s of [-1, 1])
        b.beam('#5e362b', at(-4.557, 2.659, 1.638), at(-4.546, 2.026, 1.638 + s * 0.253), 0.045);
    b.cushion('#85412a', at(-4.506, 1.886, 1.638), [0.206, 0.411, 0.616]);
    b.cushion('#b86638', at(-4.391, 1.962, 1.638), [0.071, 0.223, 0.585]);
    b.box(brass, at(-4.341, 1.869, 1.638), [0.03, 0.08, 0.123]);
}

// A low-profile hanging rail behind the cart, clear of the shelving and the arm.
function toolRail(b: Batch) {
    const rail = (z: number, y: number, inset = 0): XYZ => at(4.66 - inset, y, z);
    const steel = '#a9b7b9',
        enamel = '#235461';
    b.box(wood, rail(-1.541, 2.487, -0.095), [0.089, 0.254, 1.721]);
    b.box(enamel, rail(-1.541, 2.487, -0.029), [0.071, 0.171, 1.768]);
    for (const z of [-2.346, -0.735]) b.branch(brass, rail(z, 2.487), rail(z, 2.487, 0.019), 0.026, 1);
    const hoop = new TorusGeometry(1, 0.195, 7, 32);
    const jaw = new Shape();
    jaw.moveTo(-0.087, 0.071);
    jaw.lineTo(-0.041, 0.071);
    jaw.lineTo(-0.041, 0);
    jaw.lineTo(0, -0.026);
    jaw.lineTo(0.041, 0);
    jaw.lineTo(0.041, 0.071);
    jaw.lineTo(0.087, 0.071);
    jaw.bezierCurveTo(0.099, -0.012, 0.077, -0.071, 0, -0.102);
    jaw.bezierCurveTo(-0.077, -0.071, -0.099, -0.012, -0.087, 0.071);
    const spanner = new ExtrudeGeometry(jaw, {
        depth: 0.021,
        bevelSize: 0.005,
        bevelThickness: 0.005,
        bevelSegments: 1,
        curveSegments: 7,
    });
    for (let i = 0; i < 3; i++) {
        const z = -2.205 + i * 0.195,
            y = 1.883 + 0.089 * i,
            scale = 1 - i * 0.115;
        b.add(hoop, steel, rail(z, 2.462, 0.048), [0.05, 0.05, 0.053], [0, -Math.PI / 2, 0]);
        b.branch(brass, rail(z, 2.49), rail(z, 2.49, 0.083), 0.021, 1.22);
        b.box(steel, rail(z, (y + 2.428) * 0.5, 0.044), [0.024, 2.428 - y, 0.062 * scale]);
        b.box('#637687', rail(z, (y + 2.428) * 0.5, 0.057), [0.004, 2.252 - y, 0.025 * scale]);
        b.add(spanner, steel, rail(z, y, 0.033), [scale, scale, 1], [0, -Math.PI / 2, Math.PI - 0.25]);
    }
    for (const s of [-1, 1]) {
        const a = rail(-1.511 + 0.055 * s, 2.541, 0.056),
            p = rail(-1.511, 2.342, 0.056);
        b.branch(brass, rail(-1.511 + 0.073 * s, 2.471), rail(-1.511 + 0.073 * s, 2.471, 0.097), 0.026, 1.38);
        b.beam(steel, a, p, 0.048);
        b.branch('#c0522c', p, rail(-1.511 - 0.098 * s, 1.954, 0.056), 0.037, 1.28);
    }
    b.branch(metal, rail(-1.511, 2.342, 0.014), rail(-1.511, 2.342, 0.107), 0.055, 1);
    b.branch(brass, rail(-1.511, 2.342, 0.107), rail(-1.511, 2.342, 0.12), 0.029, 1);
    // The looped lead hangs from a single deep hook.
    b.branch(brass, rail(-1.059, 2.494), rail(-1.059, 2.494, 0.178), 0.032, 1.37);
    for (let j = 0; j < 3; j++)
        b.add(
            hoop,
            j === 1 ? '#cf612d' : '#ed9a42',
            rail(-1.053 + 0.019 * j, 2.218, 0.033 + 0.043 * j),
            [0.118, 0.187, 0.101],
            [0, -Math.PI / 2, 0.15]
        );
    b.box(metal, rail(-1.063, 2.41, 0.109), [0.176, 0.137, 0.083]);
    b.branch('#ed9a42', rail(-0.926, 2.28, 0.116), rail(-0.87, 1.867, 0.113), 0.02, 1);
    b.pole(metal, rail(-0.87, 1.853, 0.113), 0.039, 0.102);
    b.pole(brass, rail(-0.87, 1.77, 0.113), 0.016, 0.076);
    hoop.dispose();
    spanner.dispose();
}

function sittingRoom(b: Batch) {
    // Sea print with recessed linen mount and slim brass gallery lamp.
    for (const [x, w, h, col] of [
        [4.75, 2.721, 1.566, wood],
        [4.704, 2.631, 1.471, brass],
        [4.676, 2.543, 1.397, '#e3ce99'],
    ] as const)
        b.box(col, at(x, 2.229, 0.967), [0.052, h, w]);
    b.box(metal, at(4.486, 3.022, 0.967), [0.163, 0.091, 1.25]);
    b.box('#ffdf92', at(4.486, 2.974, 0.967), [0.141, 0.021, 1.18]);
    for (const z of [0.52, 1.414]) b.branch(brass, at(4.788, 3.161, z), at(4.488, 3.018, z), 0.021, 1);
    // A striped throw over the front of the bench seat.
    const bands: [string, number, number][] = [
        ['#c66643', 0.562, 0],
        ['#ffc967', 0.027, -0.221],
        ['#ffdf9c', 0.016, -0.178],
        ['#ffdf9c', 0.016, 0.178],
        ['#ffc967', 0.027, 0.221],
    ];
    bands.forEach(([c, w, o], i) => {
        const q = i ? 0.006 : 0;
        b.box(c, at(3.51, 1.002 + q, 1.309 + o), [0.754, 0.022, w]);
        b.box(c, at(3.125 - q, 0.821, 1.309 + o), [0.026, 0.377, w], [0, 0, -0.067]);
    });
    for (let j = 0; j < 15; j++)
        b.branch('#f6bb6d', at(3.106, 0.645, 1.049 + j * 0.037), at(3.102, 0.576, 1.049 + j * 0.037), 0.01);
    for (const s of [-1, 1]) {
        b.box(wood, at(3.662, 0.498, 1.12 + s * 0.86), [1.29, 0.29, 0.095]);
        b.box('#c68a4a', at(3.045, 0.573, 1.12 + s * 0.498), [0.049, 0.204, 0.913]);
        b.box(wood, at(3.012, 0.562, 1.12 + s * 0.498), [0.035, 0.134, 0.825]);
        b.box(brass, at(2.984, 0.572, 1.12 + s * 0.498), [0.033, 0.031, 0.191]);
        b.branch(oak, at(3.148, 1.324, 1.12 + s * 1.161), at(4.227, 1.324, 1.12 + s * 1.161), 0.055, 1);
        for (const t of [-1, 1])
            b.ellipsoid('#ffe1a1', at(3.759, 1.247, 1.12 + s * 0.705 + t * 0.077), [0.014, 0.017, 0.017]);
    }
    for (const h of [0.362, 0.418, 0.736])
        b.pole(h === 0.362 ? wood : brass, at(2.35, h, 1.55), h === 0.362 ? 0.334 : 0.159, 0.035, 0.89, 32);
    // Add the glazed rings and neck of the thermos next to the journals.
    b.pole('#386a6a', at(2.591, 1.012, 1.733), 0.076, 0.243, 1, 22);
    for (const h of [0.905, 1.122, 1.18]) b.pole(brass, at(2.591, h, 1.733), 0.076, 0.018, 1, 20);
    b.pole(metal, at(2.591, 1.158, 1.733), 0.075, 0.06, 1, 20);
}

export function furnish() {
    const b = new Batch();
    pinboard(b);
    fieldLibrary(b);
    sittingRoom(b);
    toolRail(b);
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
    return b.geometry();
}
