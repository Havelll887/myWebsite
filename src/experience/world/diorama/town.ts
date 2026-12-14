import { CylinderGeometry } from 'three';
import { type XYZ } from '../batch';
import { type Kit, cream, iron, copper, petrol, amber, gold, white, panel, strip, tau } from './kit';
import { bank, rail, along, route, depot, forecourt, incident, viaduct } from './plan';
import { beacon } from './coast';

const stone = ['#deb88b', '#c9c7ae', '#95b4ab', '#d09073', '#efd7ac', '#e4c199'];
const lampColors = [white, '#ffbd68', '#ffe4a4', '#fe9449'];

function block(kit: Kit, x: number, z: number, w: number, d: number, floors: number,
    angle = 0, tower = false) {
    const { model: b, lit } = kit;
    const h = floors * 0.069 + 0.032, tint = stone[Math.floor(kit.random() * stone.length)];
    kit.shadows.push([x, z, Math.hypot(w, d) * 0.91]);
    const base: XYZ = [x, bank, z];
    // Trace only the skyline and vertical corners, leaving the glazing clear.
    const corner = (i: number, y: number): XYZ => {
        const a = ((i + 1) % 4 < 2 ? 1 : -1) * (w / 2 + 0.013);
        const b = (i % 4 < 2 ? 1 : -1) * (d / 2 + 0.013);
        return [x + a * Math.cos(angle) + b * Math.sin(angle), bank + y,
            z - a * Math.sin(angle) + b * Math.cos(angle)];
    };
    for (let i = 0; i < 4; i++) {
        const top = corner(i, h + 0.012);
        kit.outlines.push(...top, ...corner(i + 1, h + 0.012), ...top, ...corner(i, 0.01));
    }
    b.place([0, 0, 0], base, angle, () => {
        b.box('#c5b196', [0, 0.006, 0], [w + 0.087, 0.012, d + 0.087]);
        b.box(tint, [0, h / 2, 0], [w, h, d]);
        b.box(iron, [0, 0.028, 0], [w + 0.003, 0.041, d + 0.003]);
        b.box(cream, [0, 0.067, 0], [w + 0.022, 0.012, d + 0.022]);
        b.box(cream, [0, h, 0], [w + 0.025, 0.021, d + 0.025]);
        b.box('#626e71', [0, h + 0.012, 0], [w - 0.022, 0.007, d - 0.022]);
        b.box(tint, [w * 0.14, h + 0.037, 0], [w * 0.4, 0.06, d * 0.58]);
        b.box(iron, [w * 0.14, h + 0.07, 0], [w * 0.43, 0.009, d * 0.62]);
        if (tower) {
            b.box(petrol, [0, h + 0.065, 0], [0.242, 0.13, 0.242]);
            for (let j = 0; j < 3; j++)
                b.box(gold, [0, h + 0.051 + j * 0.045, 0], [0.264 - j * 0.01, 0.012, 0.264 - j * 0.01]);
            b.pole('#388681', [0, h + 0.208, 0], 0.158, 0.152, 0.22, 8);
            b.pole(copper, [0, h + 0.337, 0], 0.017, 0.149, 0.36, 8);
            kit.glints.push(x, bank + h + 0.417, z);
        }
        if (floors <= 4) {
            const awning = floors === 3 ? '#b4462f' : petrol;
            b.box(awning, [0, 0.074, d / 2 + 0.023], [w * 0.87, 0.012, 0.062], [0.3, 0, 0]);
        }
        lit.place([0, 0, 0], base, angle, () => {
            if (tower) lit.pole(amber, [0, h + 0.41, 0], 0.015, 0.02, 1, 6);
            for (let k = 0; k < 4; k++) {
                const width = k % 2 ? d : w, front = (k % 2 ? w : d) / 2;
                const count = Math.max(2, Math.floor(width / 0.065));
                b.place([0, 0, 0], [0, 0, 0], k * Math.PI / 2, () => {
                    if (floors >= 5) {
                        for (const s of [-1, 1]) b.box(cream, [s * (width / 2 - 0.014), h / 2, front],
                            [0.023, h, 0.018]);
                    }
                    lit.place([0, 0, 0], [0, 0, 0], k * Math.PI / 2, () => {
                        for (let i = 0; i < count; i++) for (let j = 0; j < floors; j++) {
                            const u = (i - (count - 1) / 2) * (width - 0.04) / count;
                            const center: XYZ = [u, j * 0.069 + 0.037, front + 0.002];
                            const size: XYZ = [j ? 0.034 : 0.039, j ? 0.038 : 0.036, 1];
                            if (kit.random() < (j ? 0.47 : 0.21)) b.add(panel, '#305466', center, size);
                            else lit.add(panel, lampColors[Math.floor(kit.random() * lampColors.length)], center, size);
                        }
                    });
                });
            }
        });
    });
}

function terminal(kit: Kit) {
    // Ribbed glazed concourse alongside the elevated line, open to the tracks.
    const { model: b, lit } = kit;
    const x = 1.216, z = 0.626;
    b.box(iron, [x, 0.154, z], [0.43, 0.22, 0.813]);
    b.box(cream, [x, 0.259, z], [0.5, 0.044, 0.91]);
    lit.box(amber, [x, 0.35, z], [0.368, 0.145, 0.78]);
    for (const side of [-1, 1]) for (let j = -3; j <= 3; j++) {
        b.box(cream, [x + side * 0.19, 0.35, z + j * 0.13], [0.023, 0.17, 0.028]);
        b.box('#aa8967', [x + side * 0.217, 0.16, z + j * 0.13], [0.027, 0.195, 0.043]);
    }
    const roof = new CylinderGeometry(1, 1, 1, 16, 1, true, Math.PI / 2, Math.PI);
    b.add(roof, '#328481', [x, 0.416, z], [0.235, 0.92, 0.123], [Math.PI / 2, 0, 0]);
    for (let i = -4; i <= 4; i++) {
        b.add(roof, gold, [x, 0.416, z + 0.113 * i], [0.24, 0.015, 0.13], [Math.PI / 2, 0, 0]);
    }
    roof.dispose();
    for (const s of [-1, 1]) {
        for (let i = -5; i <= 5; i++) {
            const h = 0.123 * Math.sqrt(1 - (i / 5.6) ** 2);
            lit.box(white, [x + i * 0.038, 0.414 + h / 2, z + 0.439 * s], [0.033, h, 0.008]);
        }
        b.box(cream, [x, 0.408, z + s * 0.437], [0.475, 0.027, 0.04]);
        kit.shadows.push([x, z + s * 0.2, 0.48]);
    }
    // A second, smaller platform and its copper roof at the foot of the ridge.
    const p = along(rail, 0.063, -0.19);
    b.box('#b89c7c', [p.x, 0.156, p.z], [0.22, 0.24, 0.95]);
    for (let i = -2; i <= 2; i++) {
        b.pole(iron, [p.x, 0.369, p.z + i * 0.195], 0.014, 0.18, 1, 5);
        b.box(gold, [p.x, 0.49, p.z + i * 0.195], [0.271, 0.014, 0.016]);
        b.box(cream, [p.x + 0.109, 0.152, p.z + i * 0.195], [0.026, 0.23, 0.028]);
    }
    b.box('#306560', [p.x, 0.464, p.z], [0.263, 0.043, 0.98]);
    lit.box(amber, [p.x, 0.436, p.z], [0.23, 0.016, 0.96]);
}

function lighthouse(kit: Kit) {
    const { model: b, lit } = kit, [x, z] = beacon;
    b.pole('#a79378', [x, 0.095, z], 0.237, 0.18, 0.87);
    b.pole(cream, [x, 0.196, z], 0.216, 0.033, 1, 16);
    for (let i = 0; i < 5; i++) {
        const r = 0.135 - i * 0.012;
        b.pole(i === 3 ? '#c64930' : '#fff1d3', [x, 0.261 + i * 0.1, z], r, 0.1, (r - 0.012) / r, 16);
    }
    b.pole(petrol, [x, 0.727, z], 0.122, 0.04, 1.14, 16);
    lit.pole(white, [x, 0.816, z], 0.081, 0.14, 1, 12);
    for (let i = 0; i < 8; i++) {
        const a = tau * i / 8;
        b.pole(iron, [x + Math.cos(a) * 0.084, 0.816, z + Math.sin(a) * 0.084], 0.007, 0.14, 1, 4);
    }
    b.pole('#c54a26', [x, 0.936, z], 0.138, 0.11, 0.08, 12);
    b.pole(gold, [x, 1.011, z], 0.011, 0.079);
    b.box(petrol, [x, 0.28, z + 0.129], [0.064, 0.14, 0.009]);
    for (let i = 0; i < 3; i++) b.box(petrol, [x, 0.41 + i * 0.12, z + 0.112 - i * 0.014], [0.029, 0.052, 0.012]);
    kit.glints.push(x, 0.82, z);
}

function boats({ model: b, lit }: Kit) {
    for (const [x, z, angle, size] of [[3.74, 0.78, 0.64, 1], [3.43, 1.7, -0.4, 0.74],
        [1.26, -1.24, 0.05, 0.58], [2.11, 0.146, -0.4, 0.95]]) {
        b.place([0, 0, 0], [x, 0.025, z], angle, () => {
            b.pole(petrol, [0, 0, 0], 0.076, 0.063, 1.3, 10);
            b.pole(cream, [0, 0.04, 0], 0.099, 0.031, 1, 10);
            b.pole(copper, [0, 0.059, 0], 0.09, 0.012, 1, 10);
            if (x === 2.11) {
                b.box(cream, [0, 0.151, 0], [0.14, 0.021, 0.14]);
                b.box('#cd482a', [-0.026, 0.193, 0], [0.032, 0.068, 0.05]);
                lit.place([0, 0, 0], [x, 0.025, z], angle, () => {
                    lit.box(amber, [0, 0.103, 0], [0.128, 0.081, 0.127]);
                }, [size * 2.5, size, size]);
            } else {
                b.pole(iron, [0, 0.277, 0], 0.004, 0.46, 1, 5);
                for (const s of [-1, 1]) {
                    const h = s > 0 ? 0.34 : 0.4;
                    const sail = panel.clone(), pos = sail.attributes.position;
                    pos.setXYZ(0, s * 0.007, h + 0.066, 0);
                    pos.setXYZ(1, s * 0.007, h + 0.066, 0);
                    pos.setXYZ(2, s * 0.006, 0.105, 0);
                    pos.setXYZ(3, s * 0.075, 0.105, 0);
                    sail.computeVertexNormals();
                    b.add(sail, s < 0 ? '#fff2d2' : cream, [0, 0, 0], [1, 1, 1]);
                    sail.dispose();
                }
            }
            for (const s of [-1, 1])
                b.beam('#a2dad4', [-0.03, -0.021, 0.109 * s], [-0.175, -0.021, 0.165 * s], 0.005);
        }, [size * 2.5, size, size]);
    }
}

function avenues(kit: Kit) {
    const b = kit.model;
    const west = viaduct.getPoint(0).toArray(), east = viaduct.getPoint(1).toArray();
    const paths = [
        route(west, [-3.48, bank, 0.62], [-3.39, bank, -0.02], depot),
        route(depot, [-2.5, bank, -0.42], [-1.67, bank, -0.445], [-1.13, bank, -0.63],
            [-0.36, bank, -0.6], [0.6, bank, -0.588]),
        route(forecourt, [-0.21, bank, 0.673], [-0.208, bank, 0.254], [-0.4, bank, -0.24],
            [-0.401, bank, -0.61], [-0.402, bank, -1.21], [-0.36, bank, -1.42]),
        route(east, [4.147, bank, -0.915], [3.732, bank, -1.138], [3.268, bank, -1.25], [2.94, bank, -1.36]),
        route(forecourt, [0.34, bank, 0.84], [0.642, bank, 0.67], [0.74, bank, 0.14], [1.083, bank, 0.17]),
    ];
    for (const path of paths) {
        strip(b, '#d1bfa3', path, 0.147, 0, 0.001, 0, 24);
        strip(b, '#647176', path, 0.099, 0, 0.003, 0, 24);
        for (const p of path.getSpacedPoints(18)) kit.shadows.push([p.x, p.z, 0.155]);
    }
    for (const [x, , z] of [depot, forecourt, west, east]) {
        b.pole(cream, [x, bank + 0.002, z], 0.187, 0.005, 1, 24);
        b.pole('#455463', [x, bank + 0.005, z], 0.166, 0.005, 1, 24);
        kit.shadows.push([x, z, 0.31]);
    }
}

export function town(kit: Kit) {
    avenues(kit);
    const [x, y, z] = incident;
    kit.model.pole('#c9b38e', [x, y - 0.004, z], 0.29, 0.007, 1, 32);
    kit.model.pole('#83938e', [x, y, z], 0.26, 0.003, 1, 32);
    kit.shadows.push([x, z, 0.398]);
    block(kit, -0.73, -1.06, 0.36, 0.37, 10, 0.15, true);
    const blocks = [
        [-1.98, -1.12, 3], [-1.62, -1.28, 4], [-1.31, -1.69, 3], [-1.31, -1.14, 5],
        [-0.98, -1.59, 7], [-0.59, -1.7, 6], [-0.16, -1.41, 8], [0.22, -1.08, 5],
        [-0.19, -0.86, 4], [0.62, -0.82, 4], [0.45, 0.05, 3],
        [-3.19, -0.53, 2], [-2.71, -0.65, 3], [-2.27, -0.667, 4], [-1.83, -0.68, 2],
        [-2.59, 0.23, 2], [-2.21, 0.123, 2], [-1.91, 0.841, 2], [-2.27, 1.511, 2],
        [-0.86, 0.047, 3], [-0.438, 0.355, 2], [0.036, 0.449, 3], [0.43, 0.586, 4],
        [1.31, 1.52, 3], [1.54, 1.89, 2], [1.41, -1.98, 2],
        [1.85, -1.93, 3], [2.81, -1.78, 4], [3.28, -1.78, 6], [3.61, -1.52, 5],
        [4.026, -1.283, 3], [3.52, -0.53, 2],
    ];
    for (const [x, z, f] of blocks)
        block(kit, x, z, 0.223 + kit.random() * 0.075, 0.208 + kit.random() * 0.064, f, x < -1 ? -0.2 : 0.15);
    terminal(kit);
    lighthouse(kit);
    boats(kit);
}
