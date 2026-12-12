import {
    BufferGeometry,
    CylinderGeometry,
    ExtrudeGeometry,
    Float32BufferAttribute,
    Shape,
    TorusGeometry,
} from 'three';
import { Batch, XYZ } from './batch';
import { studio, randomSource } from './land';

const here = (x: number, y: number, z: number): XYZ => [studio.x + x, studio.floor + y, studio.z + z];
const oak = '#895033',
    trim = '#da8d49',
    deep = '#33354a',
    sea = '#285860',
    copper = '#ad6234',
    gold = '#efb95e';
const tau = Math.PI * 2;
const sides = [-1, 1];

// The rose is recessed behind the front truss. The central mullion carries
// the same rising sun that appears on the back of Ray's instrument case.
export function roseWindow(b: Batch) {
    const disk = new CylinderGeometry(1, 1, 1, 64);
    const ring = new TorusGeometry(1, 0.064, 8, 64);
    const p = (r: number, a: number, z: number): XYZ => here(r * Math.sin(a), 4.84 + r * Math.cos(a), z);
    for (const [radius, z, color] of [
        [0.875, 3.51, oak],
        [0.795, 3.6, sea],
        [0.694, 3.65, '#ffe793'],
        [0.2, 3.7, deep],
        [0.157, 3.75, '#ffec9a'],
    ] as const) {
        b.add(disk, color, p(0, 0, z), [radius, 0.115, radius], [Math.PI / 2, 0, 0]);
    }
    for (const [r, z, col] of [
        [0.85, 3.559, trim],
        [0.777, 3.643, deep],
        [0.709, 3.684, gold],
        [0.465, 3.723, oak],
        [0.211, 3.765, copper],
    ] as const) {
        b.add(ring, col, p(0, 0, z), [r, r, r]);
    }
    for (let j = 0; j < 12; j++) {
        const a = (j * tau) / 12;
        b.beam(
            j % 3 === 0 ? deep : '#754132',
            p(0.167, a, 3.731),
            p(0.7, a, 3.731),
            j % 3 === 0 ? 0.055 : 0.027,
            0.04
        );
        b.ellipsoid(gold, p(0.791, a, 3.687), [0.023, 0.023, 0.016]);
        if (j % 3 === 0)
            for (const s of sides) b.beam(copper, p(0.664, a, 3.745), p(0.465, a + s * 0.235, 3.745), 0.021);
    }
    disk.dispose();
    ring.dispose();
    for (const s of sides) {
        // A pair of inset louvres flank the light.
        b.box(deep, here(s * 1.72, 4.242, 3.494), [0.78, 0.833, 0.083]);
        for (let j = 0; j < 6; j++)
            b.box(
                j % 2 ? sea : '#39727b',
                here(s * 1.72, 3.96 + j * 0.115, 3.562),
                [0.73, 0.089, 0.117],
                [0.31, 0, 0]
            );
        for (const k of sides) b.box(trim, here(s * 1.72 + k * 0.411, 4.242, 3.55), [0.065, 0.92, 0.112]);
        for (const y of [3.795, 4.694]) b.box(oak, here(s * 1.72, y, 3.57), [0.963, 0.087, 0.148]);
    }
}

function vane(b: Batch) {
    const z = 3.35;
    b.pole(deep, here(0, 6.44, z), 0.123, 0.219, 0.57);
    b.pole(copper, here(0, 6.855, z), 0.031, 0.92, 1, 16);
    for (const y of [6.58, 6.97]) b.ellipsoid(gold, here(0, y, z), [0.089, 0.085, 0.089]);
    b.branch(gold, here(-0.825, 6.785, z), here(0.786, 6.785, z), 0.019, 1);
    // A cut brass whale with an upturned forked tail.
    const whale = new Shape();
    whale.moveTo(-0.663, 0.105);
    whale.bezierCurveTo(-0.694, 0.325, -0.356, 0.428, -0.139, 0.34);
    whale.bezierCurveTo(0.243, 0.221, 0.369, 0.09, 0.492, 0.295);
    whale.quadraticCurveTo(0.354, 0.302, 0.32, 0.469);
    whale.quadraticCurveTo(0.481, 0.469, 0.55, 0.364);
    whale.quadraticCurveTo(0.622, 0.497, 0.804, 0.471);
    whale.quadraticCurveTo(0.766, 0.331, 0.595, 0.294);
    whale.bezierCurveTo(0.487, -0.114, -0.587, -0.136, -0.663, 0.105);
    const silhouette = new ExtrudeGeometry(whale, {
        depth: 0.044,
        bevelSegments: 2,
        bevelSize: 0.01,
        bevelThickness: 0.01,
        curveSegments: 12,
    });
    b.add(silhouette, sea, here(0, 7.055, z), [1, 1, 1]);
    silhouette.dispose();
    for (const s of sides) {
        b.ellipsoid(gold, here(-0.471, 7.255, z + s * 0.038 + 0.023), [0.033, 0.032, 0.013]);
        for (let i = 0; i < 4; i++)
            b.branch(
                gold,
                here(-0.385 + i * 0.077, 7.18, z + s * 0.04 + 0.022),
                here(-0.412 + i * 0.077, 7.117, z + s * 0.04 + 0.022),
                0.009,
                1
            );
        b.beam(gold, here(-0.816, 6.785, z), here(-0.604, 6.785 + s * 0.097, z), 0.03);
        b.beam(copper, here(0.555, 6.785, z), here(0.741, 6.785 + s * 0.119, z), 0.04);
    }
}

// Curved blades have a folded spine. Both surfaces are visible on trailing vines.
function vineGeometry() {
    const g = new BufferGeometry();
    g.setAttribute(
        'position',
        new Float32BufferAttribute(
            [0, 0, 0, -0.41, 0.43, 0.19, 0, 0.52, 0.077, 0.41, 0.43, 0.19, 0, 1, 0.28],
            3
        )
    );
    g.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]);
    const a = g.toNonIndexed();
    a.computeVertexNormals();
    g.dispose();
    return a;
}
function planting(b: Batch) {
    const rand = randomSource(191),
        blade = vineGeometry();
    const foliage = ['#437448', '#659545', '#a7ba48', '#2d6450', '#87a63c'];
    const leaf = (p: XYZ, l: number, r: XYZ) => {
        const c = foliage[Math.floor(rand() * foliage.length)];
        b.add(blade, c, p, [l * 0.76, l, l], r);
        b.add(blade, c, p, [-l * 0.76, l, l], r);
    };
    const flower = (p: XYZ, l: number) => {
        const c = ['#ffb039', '#ffebac', '#ef6150', '#ffdc62'][Math.floor(rand() * 4)];
        for (let j = 0; j < 5; j++) {
            const a = (j * tau) / 5;
            b.add(blade, c, [p[0], p[1], p[2]], [l * 0.95, l, l], [0.2, 0, a]);
        }
        b.ellipsoid('#ffc04c', p, [l * 0.29, l * 0.29, l * 0.236]);
    };
    for (const s of sides) {
        const x = s * 3.54;
        b.box(sea, here(x, 1.08, 5.34), [1.94, 0.334, 0.333]);
        b.box('#352936', here(x, 1.245, 5.34), [1.88, 0.027, 0.322]);
        for (const y of [0.919, 1.22]) b.box(trim, here(x, y, 5.35), [2.012, 0.048, 0.37]);
        for (let j = -2; j <= 2; j++) {
            b.box('#417681', here(x + 0.37 * j, 1.069, 5.517), [0.33, 0.201, 0.023]);
            b.box(gold, here(x + 0.37 * j, 1.07, 5.54), [0.071, 0.071, 0.02], [0, 0, 0.785]);
        }
        for (let i = 0; i < 56; i++) {
            const dx = (rand() - 0.5) * 1.845;
            const h = 0.12 + rand() * 0.188;
            leaf(here(x + dx, 1.234, 5.273 + rand() * 0.195), h, [
                rand() * 0.94,
                rand() - 0.5,
                (rand() - 0.5) * 2.5,
            ]);
            if (i % 3 === 0)
                flower(here(x + dx, 1.352 + rand() * 0.153, 5.426 + rand() * 0.117), 0.051 + rand() * 0.048);
        }
        for (let i = 0; i < 8; i++) {
            const dx = rand() * 1.84 - 0.92;
            const count = 3 + Math.floor(rand() * 5);
            for (let j = 0; j < count; j++) {
                leaf(here(x + dx + 0.04 * Math.sin(j * 2), 1.32 - 0.075 * j, 5.559), 0.101 + rand() * 0.093, [
                    -0.23,
                    0,
                    Math.PI + (j % 2 ? 1 : -1) * 0.95,
                ]);
            }
        }
        for (let i = 0; i < 19; i++) {
            const dx = rand() * 1.39;
            const h = 3.702 + 0.108 * dx + 0.045 * Math.sin(i * 2.5);
            const drop = dx < 0.62 ? 13 : 6;
            const count = 2 + Math.floor((s < 0 ? 1 : 0.73) * drop * rand());
            const drift = rand() * 0.19 - 0.095;
            let prev = here(s * (4.91 - dx), h, 5.073);
            for (let j = 0; j < count; j++) {
                const p = here(
                    s * (4.91 - dx + drift * Math.sin(j * 0.49) + 0.043 * Math.sin(j * 1.73)),
                    h - j * 0.108,
                    5.073 + 0.049 * Math.sin(i)
                );
                if (j) b.branch('#416139', prev, p, 0.009);
                leaf(p, (0.138 + rand() * 0.128) * (1 - (0.38 * j) / count), [
                    rand() * 0.26,
                    rand() - 0.5,
                    Math.PI + (j % 2 ? 1 : -1) * 0.93,
                ]);
                prev = p;
            }
        }
    }
    blade.dispose();
}

export function exterior(b: Batch) {
    vane(b);
    planting(b);
    for (const s of sides) {
        b.beam('#2b535a', here(s * 5.71, 3.392, 5.276), here(0, 6.118, 5.276), 0.185, 0.102);
        b.beam(gold, here(s * 5.73, 3.478, 5.34), here(0, 6.206, 5.34), 0.029, 0.036);
        b.beam(oak, here(s * 0.924, 3.73, 4.79), here(s * 2.424, 4.858, 4.79), 0.128);
        for (let j = 0; j < 10; j++) {
            const dx = 0.226 + 0.549 * j;
            b.box(copper, here(s * dx, 6.114 - 0.477 * dx, 5.34), [0.122, 0.19, 0.068], [0, 0, -s * 0.445]);
            b.ellipsoid(gold, here(s * dx, 6.114 - 0.477 * dx, 5.388), [0.022, 0.022, 0.017]);
        }
        // Folded copper gutter and a swan-neck downpipe at the corner post.
        b.branch('#496971', here(s * 5.76, 3.382, -4.14), here(s * 5.76, 3.382, 5.22), 0.085, 1);
        b.branch(copper, here(s * 5.7, 3.365, 4.78), here(s * 5.12, 3.048, 4.78), 0.061, 1);
        b.pole('#42616a', here(s * 5.12, 1.686, 4.78), 0.058, 2.74, 1, 16);
        for (const h of [0.451, 0.651, 1.831, 2.951]) b.pole(copper, here(s * 5.12, h, 4.78), 0.073, 0.058);
        for (const iz of [-2, 0, 2]) {
            b.box(oak, here(s * 5.169, 1.006, iz), [0.314, 0.1, 1.56]);
            b.box(sea, here(s * 5.189, 2.982, iz), [0.422, 0.124, 1.66], [0, 0, -s * 0.201]);
            for (const t of sides) {
                b.box('#31535e', here(s * 5.096, 1.973, iz + t * 0.81), [0.079, 1.802, 0.248]);
                for (let j = 0; j < 11; j++)
                    b.box(
                        '#508084',
                        here(s * 5.149, 1.171 + 0.157 * j, iz + t * 0.81),
                        [0.051, 0.102, 0.223],
                        [0, 0, -s * 0.32]
                    );
            }
        }
        for (let j = 0; j < 6; j++) {
            const dx = s * (1.925 + j * 0.55);
            b.beam('#b86636', here(dx - 0.23, 0.388, 5.18), here(dx + 0.23, 1.143, 5.18), 0.045);
            b.beam('#b86636', here(dx + 0.23, 0.388, 5.18), here(dx - 0.23, 1.143, 5.18), 0.045);
        }
        for (const x of [1.65, 4.95]) b.pole(gold, here(s * x, 1.317, 5.18), 0.089, 0.086, 0.67, 12);
    }
    for (let i = 0; i < 3; i++)
        b.box('#e2a25b', here(0, 0.103 + i * 0.11, 6.012 - i * 0.24), [2.744, 0.029, 0.076]);
}
