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

// Two tailored panels, fluted at the hem and slit at both front and back.
// Trim follows the exact same cloth surface as the shell.
export function raincoat(b: Batch) {
    for (const s of sides) {
        const panel = (from: number, to: number, color: string, rows: number) => {
            const g = new T.PlaneGeometry(1, 1, 48, rows);
            const { position, uv } = g.attributes;
            for (let i = 0; i < position.count; i++) {
                const t = from + (to - from) * (1 - uv.getY(i));
                const a = (s > 0 ? 0 : pi) + 0.012 + 0.17 * t * t + uv.getX(i) * (pi - 0.024 - 0.34 * t * t);
                const fold = 0.039 * Math.cos(8 * a + 0.42) + 0.019 * Math.cos(13 * a + 1.12);
                const r = 0.198 + 0.228 * t ** 1.6 + 0.034 * Math.sin(pi * t) + fold * t;
                const y =
                    0.879 -
                    0.49 * t +
                    t * t * (0.026 * Math.sin(6 * a + 0.54) + 0.019 * Math.cos(4 * a)) +
                    0.072 * t * Math.sin(a) ** 2;
                position.setXYZ(i, Math.sin(a) * r, y, Math.cos(a) * r * 0.864 - 0.048 * t * t);
            }
            g.computeVertexNormals();
            b.add(g, color, [0, 0, 0], [1, 1, 1]);
            g.dispose();
        };
        panel(0, 0.788, yellow, 15);
        panel(0.788, 0.808, trim, 1);
        panel(0.808, 0.836, yellow, 1);
        panel(0.836, 0.89, trim, 1);
        panel(0.89, 0.98, yellow, 2);
        panel(0.98, 1, ochre, 1);
    }
}

export function torso(b: Batch) {
    b.pole(ink, [0, 0.603, 0], 0.167, 0.375, 0.91, 28);
    for (const y of [0.454, 0.51, 0.566]) b.pole(metal, [0, y, 0], 0.174, 0.036, 1, 32);
    b.pole(leather, [0, 0.88, 0], 0.143, 0.217, 0.9, 28);
    // Collar folds, leather tab and hanging ring.
    b.add(sphere, ochre, [0, 0.819, 0], [0.254, 0.076, 0.244], [0, 0, 0.1]);
    b.add(sphere, yellow, [0, 0.861, 0], [0.264, 0.081, 0.249], [0, 0, -0.1]);
    for (const s of sides) {
        fillet(b, '#f29a15', [s * 0.113, 0.868, 0.175], [0.211, 0.114, 0.094], 0.032, [
            -0.25,
            s * 0.55,
            -s * 0.21,
        ]);
        b.ellipsoid(brass, [s * 0.046, 0.85, 0.26], [0.027, 0.027, 0.016]);
    }
    fillet(b, leather, [0, 0.847, 0.248], [0.12, 0.05, 0.042], 0.017);
    ring(b, bronze, [0, 0.757, 0.255], 0.058, 0.015, [0, 0, 0]);
    ring(b, edge, [0, 0.758, 0.264], 0.058, 0.006, [0, 0, 0]);
    fillet(b, brass, [0, 0.809, 0.272], [0.045, 0.079, 0.028], 0.012);
    // Horizontal expedition canister with two leather straps and buckles.
    b.add(disc, deep, [0, 0.706, -0.301], [0.122, 0.533, 0.122], [0, 0, pi / 2]);
    for (const s of sides) {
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
    b.pole(ink, [0, -0.25, 0], 0.073, 0.075, 1, 24);
    b.pole(bronze, [0, -0.281, 0], 0.071, 0.034, 1, 24);
    b.pole(brass, [0, -0.294, 0], 0.074, 0.014, 1, 24);
    b.add(sphere, metal, [0, -0.352, 0.006], [0.064, 0.074, 0.073]);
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
