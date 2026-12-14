import { type Group, Raycaster, ExtrudeGeometry, Shape, TorusGeometry } from 'three';
import { lounge, reading } from './studioPlan';
import { Batch, XYZ } from './batch';
import { studio, randomSource } from './land';

const wood = '#7a4027',
    oak = '#c27a40',
    brass = '#edab4e',
    metal = '#28334a';
const at = (x: number, y: number, z: number): XYZ => [x + studio.x, y + studio.floor, z + studio.z];

export const lanterns: XYZ[] = [
    at(-5.78, 2.78, -4.3),
    at(-5.78, 2.78, 3.7),
    at(0.52, 4.13, -3.87),
    at(7.48, 4.13, -3.87),
    at(0.52, 4.13, 3.77),
    at(7.48, 4.13, 3.77),
    at(14.8, 2.61, -4.4),
    at(14.8, 2.61, 3.78),
];
export const plants: [string, XYZ, number, number][] = [
    ['Marigolds', at(4.67, 0.811, -6.69), 0.37, -0.7],
    ['Lilies', at(-2.84, 0.33, -0.19), 1.36, 0.16],
    ['Marigolds', at(-2.71, 0.33, 6.26), 1.04, 0.82],
    ['Lilies', at(17.81, 0.33, 6.48), 1.31, 1.71],
    ['Lilies', at(11, 0.33, 4.52), 1.32, -0.32],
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
    // Open rails keep the view through the front glass clear in both directions.
    for (const y of [2.138, 2.6]) {
        b.box(wood, at(0, y, -3.13), [2.64, 0.096, 0.17]);
        b.box(brass, at(0, y, -3.04), [2.61, 0.014, 0.022]);
    }
    for (const side of [-1, 1])
        b.branch(brass, at(side * 0.94, 2.607, -3.006), at(side * 1.22, 2.61, -3.055), 0.012, 1);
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
    b.box('#963d34', at(4, 0.34, -6.72), [4.65, 0.019, 3.4]);
    for (const s of [-1, 1])
        for (let i = 0; i < 90; i++) {
            b.box(
                i % 3 ? '#e0b36d' : '#a46530',
                at(1.79 + i * 0.0496, 0.344, -6.72 + s * 1.735),
                [0.029, 0.008, 0.085]
            );
        }
    return b.geometry();
}
// A shallow map chest, an instrument shelf and the clock are mounted
// against the walls, outside the central route used for navigation.
function archive(b: Batch) {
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
}
// Narrow companion bay beside the clock. The bottom drawer, clock case and
// shelf fronts share a plinth line; the miniature sailboat fits the middle bay.
function clockShelf(b: Batch) {
    const x = 9.47;
    const walnut = '#874326';
    const honey = '#ba6937';
    b.box('#583021', at(x, 1.685, -10.249), [1.16, 2.71, 0.075]);
    for (const s of [-1, 1]) {
        b.box(walnut, at(x + s * 0.55, 1.684, -9.963), [0.07, 2.708, 0.56]);
        b.box(honey, at(x + s * 0.55, 1.684, -9.675), [0.046, 2.70, 0.028]);
    }
    b.box(walnut, at(x, 0.581, -9.945), [1.045, 0.491, 0.54]);
    b.box(honey, at(x, 0.61, -9.658), [0.962, 0.31, 0.027]);
    b.box(wood, at(x, 0.61, -9.638), [0.903, 0.245, 0.022]);
    b.ellipsoid(brass, at(x, 0.67, -9.594), [0.091, 0.041, 0.028]);
    for (const h of [0.415, 0.849, 1.369, 1.962, 2.489, 3.038]) {
        b.box(walnut, at(x, h, -9.966), [1.17, 0.062, 0.582]);
        b.box(honey, at(x, h, -9.653), [1.177, 0.048, 0.048]);
    }
    b.box(oak, at(x, 3.092, -9.952), [1.201, 0.053, 0.651]);
    const colors = ['#30615c', '#aa502a', '#263f50', '#98412c', '#d09450', '#415d55'];
    const rand = randomSource(801);
    for (const shelf of [0.88, 1.993, 2.52]) {
        let left = x - 0.49 + (shelf === 2.52 ? 0.42 : 0);
        while (left < x + 0.37) {
            const w = 0.06 + rand() * 0.069, h = 0.295 + rand() * 0.119;
            const z = -9.879 + rand() * 0.03;
            b.box(colors[Math.floor(rand() * colors.length)], at(left + w/2, shelf + h/2, z), [w, h, 0.301]);
            for (const dy of [0.05, h - 0.042])
                b.box('#eab878', at(left + w/2, shelf + dy, z + 0.152), [w * 0.85, 0.009, 0.006]);
            left += w + 0.009;
        }
    }
    const vine = x - 0.302;
    b.pole('#bb7555', at(vine, 2.598, -9.817), 0.12, 0.156, 1.2, 16);
    for (let j = 0; j < 3; j++) {
        let last = at(vine, 2.683, -9.818);
        for (let i = 0; i < 7 + j; i++) {
            const x1 = vine + 0.154 * (j - 1) + 0.038 * Math.sin(i + j);
            const next = at(x1, 2.81 - 0.061 * i - i*i*.004, Math.min(-9.548, -9.758 + i * 0.081));
            b.branch('#536c2d', last, next, 0.009);
            b.ellipsoid(i%2 ? '#79963c' : '#427243', next, [0.061, 0.099, 0.034],
                [0.11, 0.32 * j, (i%2 ? -1 : 1) * 0.59]);
            last = next;
        }
    }
    b.place(at(-4.58, 1.591, -1.402), at(x, 1.400, -9.876), -Math.PI / 2, ship, [0.72, 0.435, 0.64]);
}

function ship(b: Batch) {
    const blue = '#244653',
        cream = '#f2da99';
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

function bench(b: Batch) {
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
}
function swivel(b: Batch) {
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
}
function chair(b: Batch, x: number, z: number, tone: string) {
    for (const s of [-1, 1])
        for (const t of [-1, 1]) b.pole(wood, at(x + s * 0.292, 0.546, z + t * 0.325), 0.045, 0.44, 1.25);
    b.pole(oak, at(x, 0.72, z), 0.516, 0.15, 1, 32);
    b.pole('#f2c286', at(x, 0.816, z), 0.479, 0.102, 1, 32);
    const rim = (a: number, h: number): XYZ => at(x + 0.5 * Math.cos(a), h, z + 0.5 * Math.sin(a));
    for (let i = 0; i <= 24; i++) {
        const a = -1.36 + (i * 2.72) / 24;
        b.branch(i % 2 ? oak : wood, rim(a, 0.71), rim(a, 1.38), 0.032, 1.15);
        if (i) b.branch(wood, rim(a - 2.72 / 24, 1.38), rim(a, 1.38), 0.048, 1);
    }
    // Leave the top corners of the tilted pillow inside the curved backrest.
    b.cushion(tone, at(x + 0.217, 1.117, z), [0.19, 0.55, 0.6], [0, 0, -0.15]);
}
function journals(b: Batch, x: number, y: number, z: number) {
    for (let i = 0; i < 3; i++) {
        b.box(
            ['#336477', '#cc5f33', '#e4b66d'][i],
            at(x, y + 0.039 + i * 0.074, z),
            [0.34, 0.069, 0.241],
            [0, 0.1 * i, 0]
        );
        b.box('#edc795', at(x, y + 0.039 + i * 0.074, z), [0.332, 0.053, 0.249], [0, 0.1 * i, 0]);
    }
}
export function furnish(shell: Group) {
    const b = new Batch();
    // Keep the central passage open, from the main doors to the sea-facing pair.
    b.place(at(1.04, 0.32, -1.18), at(-1.35, 0.33, -8.87), Math.PI / 2, swivel);
    clockShelf(b);
    b.place(at(-3.44, 0.32, -2.936), at(18.08, 0.33, 1.43), -Math.PI / 2, archive);
    // A freestanding drafting board and tool rail behind the two instruments.
    b.place(at(0, 0.33, -3.16), at(-1.9, 0.33, 4.09), Math.PI, pinboard);
    b.box(wood, at(0.43, 2.487, 4.148), [2.19, 0.129, 0.129]);
    b.place(at(4.755, 0.33, -1.54), at(0.59, 0.33, 4.08), -Math.PI / 2, toolRail);
    for (const x of [-3.17, -0.64, 1.44]) {
        b.box(wood, at(x, 1.51, 4.195), [0.109, 2.36, 0.135]);
        b.box(metal, at(x, 0.39, 4.24), [0.19, 0.119, 0.57]);
    }
    // Rear map, shelf lights and living area.
    for (const x of [1.96, 6.3]) {
        b.place(at(0, 0.32, -2.91), at(x, 0.33, -9.979), 0, (batch) => bookshelf(batch, 0));
        b.box(wood, at(x, 3.12, -9.98), [2.48, 0.15, 0.6]);
        b.box(brass, at(x, 3.11, -9.667), [2.43, 0.023, 0.021]);
    }
    b.box(wood, at(4.11, 2.92, -10.229), [1.75, 1.74, 0.105]);
    b.box(brass, at(4.11, 2.92, -10.166), [1.69, 1.668, 0.033]);
    for (const x of [1.96, 4.11, 6.3]) {
        b.box(metal, at(x, 3.947, -9.854), [1.47, 0.091, 0.14]);
        b.box('#fff1b5', at(x, 3.889, -9.854), [1.4, 0.025, 0.131]);
        for (const s of [-1, 1])
            b.branch(brass, at(x + s * 0.53, 4.06, -10.31), at(x + s * 0.53, 3.965, -9.854), 0.025, 1);
    }
    b.cushion('#295659', at(4, 0.64, -8.42), [3.69, 0.49, 1.11]);
    b.cushion('#214c55', at(4, 1.15, -8.85), [3.69, 1, 0.26], [-0.12, 0, 0]);
    for (let j = -1; j <= 1; j++) {
        b.cushion('#447e78', at(4 + 1.066 * j, 0.889, -8.326), [1.047, 0.264, 0.93]);
        b.cushion('#396767', at(4 + 1.066 * j, 1.31, -8.704), [1.048, 0.715, 0.248], [-0.14, 0, 0]);
        if (j) {
            b.cushion('#29545a', at(4 + j * 1.718, 0.996, -8.4), [0.24, 0.6, 1.03]);
            b.cushion(
                j < 0 ? '#efa644' : '#cf6b45',
                at(4 + j * 1.23, 1.31, -8.41),
                [0.622, 0.57, 0.216],
                [-0.21, -0.35 * j, -0.105 * j]
            );
        }
    }
    for (const x of [3.17, 4.83]) b.box(wood, at(x, 0.562, -6.71), [0.1, 0.427, 0.73]);
    b.cushion(oak, at(4, 0.771, -6.71), [2.2, 0.08, 0.88]);
    journals(b, 3.39, 0.81, -6.65);
    chair(b, 8.54, -6.78, '#648e81');
    b.pole(wood, at(8.6, 0.56, -8.03), 0.123, 0.469);
    b.pole(oak, at(8.6, 0.813, -8.03), 0.35, 0.071, 1, 32);
    // Fit the same seat modules between the garden jamb and the divider.
    const { east, north, table } = reading;
    const seat = at(3.68, 0.32, 1.12);
    for (const s of [-0.5, 0.5]) {
        b.place(seat, at(east.x, 0.33, east.z + s * east.rz), 0, bench, [1 / 1.43, 1, east.rz / 2.58]);
        b.place(seat, at(north.x + s * north.rx, 0.33, north.z), Math.PI / 2, bench, [1 / 1.43, 1, north.rx / 2.58]);
    }
    for (const s of [-1, 1]) b.box(wood, at(table.x + s * 0.7, 0.58, table.z), [0.085, 0.51, 0.97]);
    b.cushion(oak, at(table.x, 0.863, table.z), [2 * table.rx, 0.076, 2 * table.rz]);
    b.box('#335867', at(table.x, 0.958, table.z), [0.77, 0.102, 0.49], [0, 0.1, 0]);
    b.box('#eece87', at(table.x, 0.958, table.z), [0.781, 0.072, 0.48], [0, 0.1, 0]);
    // Turn the pair toward the tea table about their circular seat centres.
    for (const [[x, z], angle, colour] of [
        [lounge.first, 2.05, '#df8632'],
        [lounge.second, 0.895, '#fff1cd'],
    ] as const) {
        const pivot = at(x, 0, z);
        b.place(pivot, pivot, Math.PI / 2 - angle, (batch) => chair(batch, x, z, colour));
    }
    const [tx, tz] = lounge.table;
    b.pole(wood, at(tx, 0.556, tz), 0.147, 0.418);
    b.pole(oak, at(tx, 0.769, tz), 0.442, 0.087, 1, 40);
    journals(b, tx + 0.02, 0.813, tz);
    // Measure the actual joist or roof underside once, in the GLB's local coordinates.
    const up = new Raycaster();
    up.ray.direction.set(0, 1, 0);
    for (const [x, y, z] of lanterns) {
        const cap = y + 0.92;
        up.ray.origin.set(x - studio.x, cap - studio.floor, z - studio.z);
        const ceiling = up.intersectObjects(shell.children, false)[0];
        if (!ceiling) continue;
        const top = studio.floor + ceiling.point.y;
        b.branch(metal, [x, cap, z], [x, top, z], 0.018, 1);
        b.pole(brass, [x, top - 0.018, z], 0.065, 0.04, 1);
    }
    return b.geometry();
}
