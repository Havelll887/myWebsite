import {
    CylinderGeometry, ExtrudeGeometry, Path, Shape, ShapeGeometry, TorusGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { Batch, type XYZ } from './batch';
import { clockFace } from './clockPlan';

// Geometry is measured up from the plinth, with the front of the walnut door
// at z=0. The hands, escapement and sky wheel have independent local pivots.
export const pivot = { y: 2.05, z: 0.07 };
export const suspension = 1.61;
const brass = '#eea643', rim = '#ffce66', bronze = '#bd7427';
const walnut = '#904b29', honey = '#a5592c', edge = '#69331f', dark = '#422120';
const navy = '#122f45', marine = '#183c43';
const one: XYZ = [1, 1, 1];
const tau = Math.PI * 2;

function moulding(b: Batch, color: string, center: XYZ, size: XYZ, bevel: number) {
    b.add(new RoundedBoxGeometry(...size, 1, bevel), color, center, one);
}

function relief(b: Batch, color: string, shape: Shape, z: number, depth: number, bevel = 0.002) {
    const geometry = new ExtrudeGeometry(shape, {
        depth, bevelEnabled: bevel > 0, bevelSegments: 1, bevelThickness: bevel,
        bevelSize: bevel, curveSegments: 6,
    });
    b.add(geometry, color, [0, 0, z], one);
}

function disk(b: Batch, color: string, y: number, z: number, r: number, depth: number, segments = 64) {
    b.add(new CylinderGeometry(r, r, depth, segments), color, [0, y, z], one, [Math.PI / 2, 0, 0]);
}

function bead(b: Batch, color: string, y: number, z: number, r: number, wire: number) {
    b.add(new TorusGeometry(r, wire, 6, 72), color, [0, y, z], one);
}

function cutout(p: Path) {
    p.moveTo(-0.395, 0.265);
    p.lineTo(-0.395, 1.35);
    p.absarc(-0.2, 1.35, 0.195, Math.PI, Math.PI / 2, true);
    p.lineTo(0.2, 1.545);
    p.absarc(0.2, 1.35, 0.195, Math.PI / 2, 0, true);
    p.lineTo(0.395, 0.265);
    p.closePath();
}

function casing(b: Batch) {
    // The glazed door is cut through the raised face and the carcass. This
    // keeps the recess visible at grazing angles instead of painting it on.
    const frame = new Shape();
    frame.moveTo(-0.55, 0.16);
    frame.lineTo(0.55, 0.16);
    frame.lineTo(0.55, 2.56);
    frame.lineTo(-0.55, 2.56);
    frame.closePath();
    const aperture = new Path();
    cutout(aperture);
    frame.holes.push(aperture);
    relief(b, walnut, frame, -0.53, 0.52, 0.009);
    b.box(edge, [0, 1.36, -0.56], [1.096, 2.39, 0.06]);
    b.box(marine, [0, 0.91, -0.516], [0.805, 1.32, 0.04]);
    moulding(b, edge, [0, 0.033, -0.264], [1.152, 0.066, 0.646], 0.015);
    moulding(b, honey, [0, 0.105, -0.263], [1.18, 0.156, 0.664], 0.03);
    moulding(b, edge, [0, 0.183, -0.27], [1.139, 0.043, 0.637], 0.011);
    b.box(bronze, [0, 0.198, 0.049], [1.114, 0.007, 0.006]);

    for (const s of [-1, 1]) {
        const x = 0.496 * s;
        b.pole(honey, [x, 1.355, -0.003], 0.048, 2.3, 1, 20);
        for (const end of [-1, 1]) {
            const y = 1.357 + end * 1.114;
            b.pole(brass, [x, y, -0.003], 0.055, 0.066, 1, 20);
            b.pole(rim, [x, y + 0.034, -0.003], 0.06, 0.009, 1, 20);
            b.pole(bronze, [x, y - 0.033, -0.003], 0.06, 0.008, 1, 20);
        }
        b.pole(brass, [0.398 * s, 0.806, -0.001], 0.0085, 1.09);
        b.add(new TorusGeometry(0.198, 0.0085, 6, 20, Math.PI / 2), brass,
            [0.2 * s, 1.35, -0.001], one, [0, 0, s < 0 ? Math.PI / 2 : 0]);
        const y = 0.854 + s * 0.425;
        b.pole(bronze, [0.441, y, 0.004], 0.009, 0.098);
        b.pole(rim, [0.441, y, 0.004], 0.01, 0.026);
    }
    b.box(brass, [0, 1.548, 0], [0.405, 0.016, 0.011]);
    b.box(brass, [0, 0.264, 0], [0.81, 0.014, 0.012]);

    const pane = new Shape();
    cutout(pane);
    return new ShapeGeometry(pane, 12).translate(0, 0, -0.007);
}

function pediment(b: Batch) {
    moulding(b, edge, [0, 2.53, -0.266], [1.142, 0.08, 0.63], 0.016);
    moulding(b, honey, [0, 2.572, -0.263], [1.178, 0.053, 0.664], 0.009);
    for (const y of [2.551, 2.595]) b.box(brass, [0, y, 0.069], [1.178, 0.009, 0.006]);
    const gable = new Shape();
    gable.moveTo(-0.565, 2.595);
    gable.lineTo(0.565, 2.595);
    gable.lineTo(0, 2.979);
    gable.closePath();
    relief(b, walnut, gable, -0.58, 0.565, 0.004);
    for (const s of [-1, 1]) {
        b.beam(honey, [0, 2.973, -0.255], [0.57 * s, 2.592, -0.255], 0.043, 0.6);
        b.beam(rim, [0, 2.986, 0.046], [0.57 * s, 2.605, 0.046], 0.012, 0.01);
        b.beam(bronze, [0, 2.927, 0.004], [0.492 * s, 2.596, 0.004], 0.017, 0.032);
    }
    const whale = new Shape();
    whale.moveTo(-0.133, 2.763);
    whale.quadraticCurveTo(-0.104, 2.77, -0.087, 2.752);
    whale.quadraticCurveTo(-0.08, 2.779, -0.05, 2.778);
    whale.quadraticCurveTo(-0.055, 2.752, -0.08, 2.742);
    whale.bezierCurveTo(-0.06, 2.684, 0.035, 2.795, 0.12, 2.725);
    whale.bezierCurveTo(0.177, 2.652, 0.054, 2.641, 0.01, 2.656);
    whale.quadraticCurveTo(-0.023, 2.625, -0.045, 2.639);
    whale.lineTo(-0.023, 2.664);
    whale.quadraticCurveTo(-0.069, 2.67, -0.094, 2.736);
    whale.quadraticCurveTo(-0.126, 2.738, -0.133, 2.763);
    relief(b, rim, whale, -0.011, 0.015);
    b.ellipsoid(navy, [0.089, 2.71, 0.008], [0.008, 0.008, 0.004]);
}

function dial(b: Batch) {
    const { y } = pivot, r = clockFace.radius;
    disk(b, dark, y, 0, r + 0.005, 0.033);
    disk(b, brass, y, 0.024, r, 0.038);
    bead(b, rim, y, 0.038, r - 0.007, 0.008);
    bead(b, bronze, y, 0.043, 0.412, 0.008);
    disk(b, '#ffebc2', y, 0.032, 0.411, 0.024, 96);
    for (let i = 0; i < 60; i++) {
        const a = (i * tau) / 60;
        const hour = i % 5 === 0;
        const len = hour ? (i === 0 ? 0.031 : i === 5 || i === 55 ? 0.062 : 0.078) : 0.016;
        const xy = (radius: number, z: number): XYZ =>
            [Math.sin(a) * radius, y + Math.cos(a) * radius, z];
        const p = xy(0.388 - len / 2, 0.048);
        b.box(hour ? bronze : edge, p, [hour ? 0.013 : 0.0031, len, 0.007], [0, 0, -a]);
        if (hour) {
            b.box(rim, xy(0.388 - len / 2, 0.052), [0.005, len - 0.007, 0.002], [0, 0, -a]);
            b.ellipsoid(bronze, xy(0.433, 0.043), [0.009, 0.009, 0.005]);
            b.ellipsoid(rim, xy(0.433, 0.046), [0.005, 0.005, 0.005]);
        }
    }
    disk(b, navy, y, 0.068, 0.033, 0.041, 24);
    disk(b, brass, y, 0.091, 0.024, 0.008, 24);
    b.ellipsoid(rim, [0, y, 0.095], [0.011, 0.011, 0.007]);
}

// The sky turns behind a fixed half-round opening and a miniature seascape.
// Its centre lies just above the horizon so both sun and moon show at dusk.
function calendar(b: Batch) {
    const y = pivot.y + 0.15, z = 0.046, radius = 0.193;
    const arc = new Shape();
    arc.absarc(0, 0, radius, 0, Math.PI, false);
    arc.closePath();
    const sky = new ShapeGeometry(arc, 32);
    const { uv, position } = sky.attributes;
    for (let i = 0; i < position.count; i++)
        uv.setXY(i, 0.5 + position.getX(i) / 0.5, 0.5 + (position.getY(i) - 0.067) / 0.5);
    sky.translate(0, y, z);
    b.add(new TorusGeometry(radius, 0.005, 6, 48, Math.PI), bronze, [0, y, z + 0.004], one);
    b.box(brass, [0, y, z + 0.004], [radius * 2, 0.008, 0.005]);
    for (const j of [0, 1]) {
        const wave = new Shape();
        wave.moveTo(-0.189, y);
        for (let i = -18; i <= 18; i++) {
            const x = i * 0.0105;
            const height = 0.034 - j * 0.019 + 0.0065 * Math.sin(x * 52 + j * 1.8);
            wave.lineTo(x, y + height * (1 - Math.pow(i / 18, 10)));
        }
        wave.closePath();
        b.add(new ShapeGeometry(wave), j ? '#153b53' : '#296780', [0, 0, z + 0.001 + j * 0.001], one);
        const pts = wave.getPoints();
        for (let i = 2; i < pts.length - 1; i++) {
            const a = pts[i - 1], c = pts[i];
            b.beam(brass, [a.x, a.y, z + 0.004], [c.x, c.y, z + 0.004], 0.0024, 0.001);
        }
    }
    return sky;
}

function pointer(hour: boolean) {
    const length = hour ? 0.266 : 0.369, w = hour ? 0.023 : 0.014;
    const batch = new Batch(), needle = new Shape();
    needle.moveTo(-w * 0.46, 0);
    needle.lineTo(-w * 0.46, length * 0.53);
    needle.lineTo(-w, length * 0.68);
    needle.lineTo(0, length);
    needle.lineTo(w, length * 0.68);
    needle.lineTo(w * 0.46, length * 0.53);
    needle.lineTo(w * 0.46, 0);
    needle.closePath();
    relief(batch, navy, needle, -0.004, 0.008, 0.0015);
    const facet = new Shape();
    facet.moveTo(0, length * 0.49);
    facet.lineTo(-w * 0.97, length * 0.68);
    facet.lineTo(0, length * 0.97);
    facet.closePath();
    batch.add(new ShapeGeometry(facet), '#32577a', [0, 0, 0.006], one);
    return batch.geometry();
}

function mechanism(b: Batch) {
    for (const s of [-1, 1]) {
        const x = s * 0.183;
        b.pole(brass, [x, 1.44, -0.285], 0.003, 0.279);
        b.add(new TorusGeometry(0.014, 0.003, 5, 16), rim, [x, 1.323, -0.285], one);
        b.pole(brass, [x, 1.14, -0.285], 0.038, 0.266, 1, 24);
        for (const end of [-1, 1]) {
            b.pole(bronze, [x, 1.14 + end * 0.13, -0.285], 0.043, 0.011, 1, 24);
            b.pole(rim, [x, 1.14 + end * 0.125, -0.285], 0.042, 0.005, 1, 24);
        }
    }
    for (let j = 0; j < 3; j++) {
        const wave = (x: number): XYZ =>
            [x, 0.324 + 0.04 * j + 0.026 * Math.sin(15 * x + 3.8 * j), 0.002 + 0.002 * j];
        for (let i = -11; i < 11; i++) {
            b.beam(rim, wave(i * 0.036), wave((i + 1) * 0.036), 0.0045, 0.003);
        }
    }
}

function pendulum() {
    const b = new Batch(), y = -0.895;
    b.pole(brass, [0, -0.4, 0], 0.012, 0.8, 1, 16);
    b.pole(bronze, [0, y + 0.21, 0], 0.021, 0.073, 1, 16);
    disk(b, bronze, y, 0, 0.185, 0.032);
    disk(b, brass, y, 0.019, 0.174, 0.012);
    bead(b, rim, y, 0.016, 0.178, 0.007);
    for (let i = 0; i < 8; i++) {
        for (const s of [-1, 1]) {
            const star = new Shape();
            star.moveTo(0, 0);
            star.lineTo(0.022 * s, 0.043);
            star.lineTo(0, i % 2 ? 0.101 : 0.138);
            star.closePath();
            b.add(new ShapeGeometry(star), s < 0 ? rim : '#99551b', [0, y, 0.026], one, [0, 0, i * tau / 8]);
        }
    }
    b.ellipsoid(rim, [0, y, 0.028], [0.019, 0.019, 0.008]);
    return b.geometry();
}

export function clockCase() {
    const b = new Batch();
    const glass = casing(b);
    pediment(b);
    dial(b);
    const sky = calendar(b);
    mechanism(b);
    return { glass, sky, body: b.geometry(), bob: pendulum(), hour: pointer(true), minute: pointer(false) };
}
