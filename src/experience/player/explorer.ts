import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Batch, type XYZ } from '../world/batch';

const pi = Math.PI;
const ink = '#28212a',
    metal = '#49404a',
    bronze = '#96542a',
    brass = '#e49a44',
    edge = '#ffd582',
    teal = '#306366',
    deep = '#1c383c',
    leather = '#703827',
    ochre = '#bd5d0b',
    yellow = '#ffa912',
    trim = '#fff0bf';
const sphere = new T.SphereGeometry(1, 28, 18);
const disc = new T.CylinderGeometry(1, 1, 1, 32);
const sides = [-1, 1];

function fillet(b: Batch, color: string, at: XYZ, size: XYZ, r: number, rot: XYZ = [0, 0, 0]) {
    const geo = new RoundedBoxGeometry(...size, 2, r);
    b.add(geo, color, at, [1, 1, 1], rot);
    geo.dispose();
}

function ring(
    b: Batch,
    color: string,
    at: XYZ,
    radius: number,
    width: number,
    rot: XYZ = [pi / 2, 0, 0],
    arc = 2 * pi
) {
    const geo = new T.TorusGeometry(radius, width, 8, arc < 2 * pi ? 26 : 56, arc);
    b.add(geo, color, at, [1, 1, 1], rot);
    geo.dispose();
}

function shell(b: Batch, color: string, profile: [number, number][], angle = 0, arc = 2 * pi) {
    const geo = new T.LatheGeometry(
        profile.map(([r, y]) => new T.Vector2(r, y)),
        Math.ceil((80 * arc) / (2 * pi)),
        angle,
        arc
    );
    b.add(geo, color, [0, 0, 0], [1, 1, 1]);
    geo.dispose();
}

function cord(b: Batch, color: string, width: number, points: XYZ[]) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    const geo = new T.TubeGeometry(path, Math.max(8, points.length * 2), width, 6, false);
    b.add(geo, color, [0, 0, 0], [1, 1, 1]);
    geo.dispose();
}

function radial(angle: number, radius: number, y: number): XYZ {
    return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
}

export function helmet(b: Batch) {
    // Spun bell with a darker underside and rolled brass rim. The crown is
    // open above the lamp, with three separate arched ribs over the glass.
    b.pole(ink, [0, 0.111, 0], 0.229, 0.107, 1.09, 48);
    ring(b, bronze, [0, 0.073, 0], 0.234, 0.013);
    ring(b, bronze, [0, 0.059, 0], 0.461, 0.005);
    shell(b, deep, [
        [0.222, 0.144],
        [0.385, 0.089],
        [0.514, 0.036],
        [0.612, -0.043],
        [0.617, -0.034],
    ]);
    shell(b, teal, [
        [0.617, -0.034],
        [0.607, -0.013],
        [0.552, 0.031],
        [0.451, 0.09],
        [0.284, 0.156],
        [0.269, 0.168],
        [0.247, 0.266],
    ]);
    ring(b, bronze, [0, -0.036, 0], 0.612, 0.017);
    ring(b, edge, [0, -0.026, 0], 0.622, 0.006);
    // Stamped seam on the outer lip and a stepped bezel for the lamp.
    ring(b, '#704226', [0, 0.032, 0], 0.552, 0.004);
    ring(b, '#d89b51', [0, 0.034, 0], 0.551, 0.0018);
    ring(b, brass, [0, 0.194, 0], 0.264, 0.003);
    ring(b, brass, [0, 0.239, 0], 0.254, 0.003);
    for (let i = 0; i < 36; i++) {
        const a = (i * pi) / 18;
        b.branch(bronze, radial(a, 0.568, 0.021), radial(a, 0.593, 0.003), 0.003, 1);
    }
    ring(b, deep, [0, 0.167, 0], 0.272, 0.012);
    ring(b, brass, [0, 0.174, 0], 0.269, 0.006);
    ring(b, bronze, [0, 0.26, 0], 0.245, 0.017);
    ring(b, edge, [0, 0.268, 0], 0.246, 0.008);
    b.pole(ink, [0, 0.226, 0], 0.236, 0.059, 0.98, 48);
    for (let i = 0; i < 12; i++) {
        const a = ((i + 0.5) * pi) / 6;
        b.branch(deep, radial(a, 0.282, 0.157), radial(a, 0.45, 0.092), 0.003, 1);
        b.branch(deep, radial(a, 0.45, 0.092), radial(a, 0.559, 0.03), 0.003, 1);
        b.ellipsoid(brass, radial(a, 0.262, 0.214), [0.013, 0.013, 0.013]);
        b.ellipsoid(brass, radial(a, 0.56, 0.031), [0.009, 0.009, 0.009]);
        if (i % 3 !== 1) continue;
        shell(
            b,
            bronze,
            [
                [0.628, -0.047],
                [0.624, -0.011],
                [0.56, 0.044],
                [0.458, 0.104],
            ],
            a - 0.103,
            0.206
        );
        shell(
            b,
            brass,
            [
                [0.629, -0.038],
                [0.626, -0.011],
                [0.56, 0.047],
                [0.46, 0.106],
            ],
            a - 0.096,
            0.192
        );
        b.ellipsoid(leather, radial(a, 0.512, 0.082), [0.034, 0.021, 0.034], [0.52, a, 0]);
        b.ellipsoid(edge, radial(a, 0.516, 0.09), [0.025, 0.022, 0.025]);
        b.ellipsoid(bronze, radial(a, 0.521, 0.109), [0.014, 0.008, 0.014]);
    }
    for (let i = 0; i < 3; i++) {
        ring(b, bronze, [0, 0.252, 0], 0.232, 0.012, [0, (i * pi) / 3 + 0.19, 0], pi);
        ring(b, edge, [0, 0.252, 0], 0.242, 0.005, [0, (i * pi) / 3 + 0.19, 0], pi);
    }
    for (const s of sides) {
        // Riveted headband, tucked under the brim.
        cord(b, leather, 0.013, [
            [s * 0.186, 0.086, 0.151],
            [s * 0.247, 0.017, 0.113],
            [s * 0.272, -0.071, 0.083],
        ]);
    }
    b.pole(brass, [0, 0.49, 0], 0.042, 0.019, 0.79, 24);
    b.ellipsoid(edge, [0, 0.5, 0], [0.026, 0.009, 0.026]);
}

export function faceShell(b: Batch) {
    b.add(sphere, metal, [0, 0, 0], [0.295, 0.238, 0.264]);
    b.add(sphere, bronze, [0, -0.012, 0.093], [0.258, 0.201, 0.199]);
    b.add(sphere, ink, [0, -0.012, 0.104], [0.254, 0.198, 0.197]);
    for (const s of sides) {
        for (const [x, r, w, c] of [
            [0.266, 0.105, 0.047, ink],
            [0.287, 0.095, 0.041, brass],
            [0.315, 0.08, 0.026, bronze],
            [0.33, 0.067, 0.016, deep],
            [0.339, 0.042, 0.009, brass],
        ] as const)
            b.add(disc, c, [s * x, -0.057, 0.017], [r, w, r], [0, 0, pi / 2]);
        b.ellipsoid(brass, [s * 0.151, -0.152, 0.135], [0.012, 0.012, 0.012]);
    }
    for (const x of [-0.055, 0, 0.055])
        fillet(b, ink, [x, -0.09, -0.238], [0.029, 0.075, 0.012], 0.005, [0.47, 0, 0]);
}

export function lights(b: Batch) {
    for (const s of sides) {
        const x = s * 0.103;
        b.add(sphere, '#df671d', [x, 0, 0], [0.039, 0.079, 0.013], [0, s * 0.34, 0]);
        b.add(sphere, '#ffbb36', [x, 0, 0.006], [0.033, 0.072, 0.014], [0, s * 0.34, 0]);
        b.add(sphere, '#fff5a0', [x, 0.004, 0.013], [0.026, 0.061, 0.01], [0, s * 0.34, 0]);
        b.ellipsoid('#fffdeb', [x - 0.005, 0.031, 0.021], [0.016, 0.021, 0.005]);
    }
}

export function lamp(b: Batch) {
    b.add(sphere, '#ff9a23', [0, 0.262, 0], [0.155, 0.089, 0.155]);
    b.add(sphere, '#fff6ad', [0, 0.301, 0], [0.137, 0.11, 0.137]);
    ring(b, '#ffce66', [0, 0.267, 0], 0.184, 0.008);
}

// Cut both sides from the same parametric cloth. The piping and top stitching
// share the hem's flutes even where the panels part at the back.
function clothPoint(side: number, t: number, u: number, lift = 0): XYZ {
    const a = (side > 0 ? 0 : pi) + 0.018 + 0.174 * t * t + u * (pi - 0.036 - 0.348 * t * t);
    const fold =
        0.04 * Math.cos(8 * a + 0.48 + t * 0.34) +
        0.016 * Math.cos(13 * a + 1.1 - t * 0.3) +
        0.008 * Math.sin(19 * a + 0.32);
    const r = 0.195 + 0.221 * t ** 1.52 + 0.04 * Math.sin(pi * t) + fold * (0.32 + 0.68 * t) + lift;
    const y =
        0.886 -
        0.489 * t +
        t * t * (0.034 * Math.sin(6 * a + 0.54) + 0.023 * Math.cos(4 * a)) +
        0.067 * t * Math.sin(a) ** 2;
    return [Math.sin(a) * r, y, Math.cos(a) * r * 0.864 - 0.054 * t * t];
}

export function raincoat(b: Batch) {
    for (const s of sides) {
        const panel = (from: number, to: number, c: string, rows: number) => {
            const g = new T.PlaneGeometry(1, 1, 76, rows);
            const { position, uv } = g.attributes;
            for (let i = 0; i < position.count; i++) {
                const t = from + (to - from) * (1 - uv.getY(i));
                position.setXYZ(i, ...clothPoint(s, t, uv.getX(i)));
            }
            g.computeVertexNormals();
            b.add(g, c, [0, 0, 0], [1, 1, 1]);
            g.dispose();
        };
        panel(0, 0.777, yellow, 24);
        panel(0.777, 0.796, trim, 2);
        panel(0.796, 0.836, yellow, 2);
        panel(0.836, 0.881, trim, 2);
        panel(0.881, 0.976, yellow, 4);
        panel(0.976, 1, ochre, 2);
        for (const u of [0, 1]) {
            cord(
                b,
                ochre,
                0.006,
                Array.from({ length: 20 }, (_, i) => clothPoint(s, i / 19, u, 0.001))
            );
            for (let i = 0; i < 12; i++) {
                const t = 0.228 + i * 0.06;
                b.branch(
                    '#ffdd71',
                    clothPoint(s, t, u ? 0.986 : 0.014, 0.004),
                    clothPoint(s, t + 0.025, u ? 0.986 : 0.014, 0.004),
                    0.0024,
                    1
                );
            }
        }
        cord(
            b,
            '#ffdc74',
            0.003,
            Array.from({ length: 55 }, (_, i) => clothPoint(s, 0.956, i / 54, 0.003))
        );
        // Crescent pockets with folded, snap-fastened flaps.
        const start = s > 0 ? 0.179 : 0.698;
        const front = (u: number, t: number) => clothPoint(s, t, start + u * 0.123, 0.009);
        for (const u of [0, 1]) cord(b, ochre, 0.004, [front(u, 0.428), front(u, 0.55), front(u, 0.653)]);
        for (const t of [0.428, 0.489, 0.65]) {
            cord(
                b,
                t === 0.489 ? ochre : '#ffcf57',
                t === 0.489 ? 0.008 : 0.004,
                Array.from({ length: 10 }, (_, i) => front(i / 9, t + 0.024 * Math.sin((i * pi) / 9)))
            );
        }
        b.ellipsoid(bronze, front(0.5, 0.502), [0.015, 0.016, 0.014]);
        b.ellipsoid(brass, clothPoint(s, 0.501, start + 0.0615, 0.021), [0.01, 0.011, 0.009]);
    }
}

function collar(b: Batch) {
    // Bias-cut overlapping collar, with a dark interior and a rolled, raised edge.
    const point = (a: number, v: number): XYZ => {
        const drop = 0.049 * Math.pow(Math.max(0, Math.cos(a)), 5);
        const r = 0.219 + 0.043 * Math.sin(pi * v) + 0.014 * Math.cos(a * 4 + v * 2.1);
        return [Math.sin(a) * r, 0.817 + v * 0.108 - drop + 0.011 * Math.sin(3 * a + v), Math.cos(a) * r];
    };
    const g = new T.PlaneGeometry(1, 1, 72, 9);
    const { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) position.setXYZ(i, ...point(uv.getX(i) * 2 * pi, uv.getY(i)));
    g.computeVertexNormals();
    b.add(g, '#ee8b0d', [0, 0, 0], [1, 1, 1]);
    g.dispose();
    for (const v of [0, 0.14, 0.87, 1])
        cord(
            b,
            v === 0 ? ochre : v === 0.87 ? '#ffdd76' : yellow,
            v === 1 ? 0.017 : 0.006,
            Array.from({ length: 50 }, (_, i) => point((i * 2 * pi) / 49, v))
        );
    for (const s of sides) {
        cord(b, ochre, 0.016, [
            [s * 0.23, 0.903, -0.017],
            [s * 0.206, 0.88, 0.141],
            [s * 0.128, 0.835, 0.228],
            [s * 0.043, 0.803, 0.25],
        ]);
        cord(b, '#ffc134', 0.011, [
            [s * 0.229, 0.912, -0.017],
            [s * 0.219, 0.891, 0.141],
            [s * 0.135, 0.847, 0.23],
            [s * 0.043, 0.814, 0.248],
        ]);
        b.ellipsoid(brass, [s * 0.046, 0.836, 0.262], [0.024, 0.024, 0.016]);
    }
}

export function torso(b: Batch) {
    b.pole(ink, [0, 0.603, 0], 0.167, 0.375, 0.91, 28);
    for (const y of [0.454, 0.51, 0.566]) b.pole(metal, [0, y, 0], 0.174, 0.036, 1, 32);
    b.pole(leather, [0, 0.88, 0], 0.143, 0.217, 0.9, 28);
    // Collar folds, leather tab and hanging ring.
    collar(b);
    fillet(b, leather, [0, 0.847, 0.248], [0.12, 0.05, 0.042], 0.017);
    ring(b, bronze, [0, 0.757, 0.255], 0.058, 0.015, [0, 0, 0]);
    ring(b, edge, [0, 0.758, 0.264], 0.058, 0.006, [0, 0, 0]);
    fillet(b, brass, [0, 0.809, 0.272], [0.045, 0.079, 0.028], 0.012);
    b.add(disc, teal, [0, 0.755, 0.254], [0.043, 0.016, 0.043], [pi / 2, 0, 0]);
    b.box(edge, [0, 0.753, 0.265], [0.031, 0.031, 0.009], [0, 0, pi / 4]);
    // Horizontal expedition canister with two leather straps and buckles.
    b.add(disc, deep, [0, 0.706, -0.301], [0.122, 0.533, 0.122], [0, 0, pi / 2]);
    for (const s of sides) {
        ring(b, bronze, [s * 0.281, 0.706, -0.301], 0.111, 0.006, [0, pi / 2, 0]);
        for (let i = 0; i < 8; i++) {
            const a = (i * pi) / 4;
            b.ellipsoid(
                brass,
                [s * 0.291, 0.706 + 0.091 * Math.sin(a), -0.301 + 0.091 * Math.cos(a)],
                [0.005, 0.008, 0.008]
            );
        }
        for (const v of [-1, 1]) {
            for (let i = 0; i < 7; i++) {
                const a = i * 0.33 - 1.02;
                b.branch(
                    '#e6ad67',
                    [s * 0.176 + v * 0.02, 0.706 + 0.131 * Math.sin(a), -0.301 - 0.131 * Math.cos(a)],
                    [
                        s * 0.176 + v * 0.02,
                        0.706 + 0.131 * Math.sin(a + 0.13),
                        -0.301 - 0.131 * Math.cos(a + 0.13),
                    ],
                    0.0026,
                    1
                );
            }
        }
        for (const [x, r, w, c] of [
            [0.255, 0.131, 0.031, bronze],
            [0.272, 0.128, 0.016, brass],
            [0.283, 0.105, 0.012, metal],
            [0.291, 0.076, 0.008, ink],
            [0.296, 0.027, 0.01, brass],
            [0.176, 0.13, 0.06, leather],
            [0.15, 0.131, 0.004, brass],
            [0.202, 0.131, 0.004, brass],
        ] as const)
            b.add(disc, c, [x * s, 0.706, -0.301], [r, w, r], [0, 0, pi / 2]);
        b.ellipsoid('#bc3821', [s * 0.246, 0.789, -0.388], [0.063, 0.048, 0.045]);
        b.ellipsoid(brass, [s * 0.246, 0.8, -0.424], [0.028, 0.028, 0.015]);
        fillet(b, leather, [s * 0.177, 0.561, -0.327], [0.052, 0.153, 0.024], 0.01, [0.32, 0, s * 0.08]);
        fillet(b, brass, [s * 0.176, 0.706, -0.43], [0.075, 0.061, 0.017], 0.007);
        fillet(b, leather, [s * 0.176, 0.706, -0.44], [0.051, 0.036, 0.009], 0.004);
        b.ellipsoid(edge, [s * 0.176, 0.71, -0.449], [0.009, 0.01, 0.004]);
        b.ellipsoid(brass, [s * 0.18, 0.518, -0.363], [0.012, 0.012, 0.005]);
    }
}
export function sunBadge(b: Batch) {
    const sun = new T.CircleGeometry(0.053, 32, 0, pi);
    b.add(sun, '#ffae29', [0, 0.702, -0.427], [1, 1, 1], [0, pi, 0]);
    sun.dispose();
    b.box('#ffca51', [0, 0.686, -0.425], [0.215, 0.011, 0.009]);
    b.box('#ffad37', [0, 0.664, -0.42], [0.139, 0.007, 0.009]);
    for (let i = -3; i <= 3; i++) {
        const a = i * 0.413;
        b.box(
            '#ffbf41',
            [0.092 * Math.sin(a), 0.698 + 0.092 * Math.cos(a), -0.432 + 0.039 * Math.cos(a) ** 2],
            [0.009, 0.037, 0.011],
            [0, 0, -a]
        );
    }
}

export function arm(b: Batch, s: number) {
    b.add(sphere, yellow, [0, -0.024, 0], [0.099, 0.092, 0.099]);
    b.pole(yellow, [0, -0.11, 0], 0.138, 0.235, 0.633, 32);
    b.pole(trim, [0, -0.184, 0], 0.13, 0.019, 0.968, 32);
    b.pole(trim, [0, -0.164, 0], 0.126, 0.008, 0.986, 32);
    b.pole(ochre, [0, -0.229, 0], 0.14, 0.012, 0.988, 32);
    ring(b, ochre, [0, -0.07, 0], 0.105, 0.004);
    ring(b, '#ffc858', [0, -0.212, 0], 0.137, 0.003);
    for (const k of sides) {
        cord(b, ochre, 0.004, [
            [s * 0.086, -0.01, k * 0.012],
            [s * 0.104, -0.086, k * 0.012],
            [s * 0.134, -0.213, k * 0.012],
        ]);
    }
    b.add(disc, leather, [s * 0.112, -0.109, 0], [0.042, 0.016, 0.042], [0, 0, pi / 2]);
    b.add(disc, teal, [s * 0.12, -0.109, 0], [0.034, 0.009, 0.034], [0, 0, pi / 2]);
    b.box(edge, [s * 0.129, -0.109, 0], [0.009, 0.029, 0.029], [pi / 4, 0, 0]);
    b.pole(ink, [0, -0.25, 0], 0.073, 0.075, 1, 24);
    b.pole(bronze, [0, -0.281, 0], 0.071, 0.034, 1, 24);
    b.pole(brass, [0, -0.294, 0], 0.074, 0.014, 1, 24);
    b.add(sphere, metal, [0, -0.352, 0.006], [0.064, 0.074, 0.073]);
    fillet(b, deep, [0.044 * s, -0.348, 0.011], [0.052, 0.073, 0.117], 0.024);
    for (const z of [-0.025, 0.041]) b.ellipsoid(brass, [s * 0.069, -0.346, z], [0.007, 0.01, 0.01]);
    for (let k = -1; k <= 1; k++) {
        const z = k * 0.041 + 0.008;
        b.ellipsoid(ink, [s * 0.012, -0.399, z], [0.028, 0.047, 0.021]);
        b.ellipsoid(metal, [-s * 0.008, -0.427, z + 0.004], [0.024, 0.026, 0.019]);
        b.ellipsoid(brass, [s * 0.038, -0.393, z], [0.007, 0.011, 0.009]);
    }
    b.ellipsoid(ink, [-s * 0.039, -0.368, 0.065], [0.028, 0.047, 0.031], [0.44, 0, 0]);
}
export function leg(b: Batch, s: number) {
    b.pole(ink, [0, -0.12, 0], 0.053, 0.248);
    for (const y of [-0.061, -0.099, -0.178, -0.21]) b.pole(bronze, [0, y, 0], 0.062, 0.018, 1, 20);
    b.add(disc, metal, [0, -0.135, 0], [0.067, 0.131, 0.067], [0, 0, pi / 2]);
    b.add(disc, brass, [s * 0.068, -0.135, 0], [0.032, 0.011, 0.032], [0, 0, pi / 2]);
}
export function shoe(b: Batch, s: number) {
    b.pole(metal, [0, 0.123, 0], 0.046, 0.116, 1, 16);
    const base: XYZ = [0, -0.118, 0.041];
    fillet(b, ink, base, [0.242, 0.06, 0.321], 0.024);
    for (let i = -2; i <= 2; i++)
        fillet(b, '#3b2b26', [0, -0.15, 0.041 + i * 0.062], [0.232, 0.025, 0.046], 0.009);
    fillet(b, brass, [0, -0.087, 0.041], [0.241, 0.04, 0.323], 0.019);
    fillet(b, teal, [0, -0.033, 0.04], [0.232, 0.165, 0.314], 0.074);
    b.add(sphere, teal, [0, -0.023, 0.098], [0.116, 0.089, 0.105], [0, s * 0.106, 0]);
    // Reinforced toes, ankle strap, and a raised heel loop.
    cord(b, bronze, 0.007, [
        [-0.11, -0.062, 0.135],
        [-0.083, -0.047, 0.178],
        [0, -0.036, 0.203],
        [0.083, -0.047, 0.178],
        [0.11, -0.062, 0.135],
    ]);
    for (const k of sides) {
        for (let j = 0; j < 4; j++) {
            b.ellipsoid('#ffcf79', [k * 0.118, -0.081, 0.126 - 0.054 * j], [0.006, 0.004, 0.009]);
        }
        cord(b, leather, 0.012, [
            [k * 0.11, 0.044, -0.048],
            [k * 0.083, 0.064, 0.076],
            [k * 0.064, 0.052, 0.124],
        ]);
    }
    cord(b, leather, 0.013, [
        [0, 0.036, -0.115],
        [0, 0.139, -0.169],
        [0, 0.142, -0.114],
        [0, 0.092, -0.115],
    ]);
    b.pole(deep, [0, 0.051, -0.021], 0.109, 0.113, 1.067, 28);
    b.pole(teal, [0, 0.076, -0.021], 0.117, 0.066, 1.08, 28);
    ring(b, brass, [0, 0.11, -0.021], 0.118, 0.005);
    b.add(disc, bronze, [s * 0.118, 0.064, -0.02], [0.038, 0.019, 0.038], [0, 0, pi / 2]);
    b.add(disc, edge, [s * 0.13, 0.064, -0.02], [0.021, 0.013, 0.021], [0, 0, pi / 2]);
    for (const z of [0.074, 0.112]) {
        fillet(b, bronze, [0, 0.063, z], [0.136, 0.019, 0.016], 0.007);
        for (const k of sides) b.ellipsoid(brass, [k * 0.068, 0.043, z], [0.012, 0.016, 0.012]);
    }
}
