import { BufferGeometry, CylinderGeometry, PlaneGeometry, Shape, ShapeGeometry, TorusGeometry } from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { Batch, type XYZ } from '../batch';
import { regulator } from './regulatorPlan';

// A fitted case for the existing GrandClock. Use its dial base, hand pivots,
// glass material, engraved bob, time source and hit testing. No second movement.
const ebony = '#332621', polish = '#50372a', shade = '#201815', walnut = '#784029';
const gilt = '#e6a045', light = '#ffd27a', aged = '#bc7329', blue = '#15373b';
const ink = '#0c1420';
const tau = Math.PI * 2;
const one: XYZ = [1, 1, 1];

function insert(b: Batch, shape: Shape, color: string, at: XYZ) {
    const panel = new ShapeGeometry(shape, 12);
    b.add(panel, color, at, one);
    panel.dispose();
}

function lineFrame(b: Batch, x: number, y: number, z: number, w: number, h: number, t: number) {
    for (const s of [-1, 1]) {
        b.box(gilt, [x, y + s * (h - t) / 2, z], [w, t, 0.004]);
        b.box(gilt, [x + s * (w - t) / 2, y, z], [t, h - 2 * t, 0.004]);
    }
}

// Paired ogee wave inlays and a spouting whale on the foot of the case.
function marquetry(b: Batch) {
    for (const [y, w] of [[0.215, 0.288], [3.238, 0.308]]) {
        for (const j of [0, 1]) {
            const wave = new Shape();
            const top = 0.012 + 0.006 * j;
            wave.moveTo(-w, 0);
            wave.bezierCurveTo(-w * 0.48, -0.006, -w * 0.63, top * 2.1, 0, -0.001);
            wave.bezierCurveTo(w * 0.63, top * 2.1, w * 0.48, -0.006, w, 0);
            wave.bezierCurveTo(w * 0.51, -0.018, w * 0.61, top * 1.54, 0, -0.009);
            wave.bezierCurveTo(-w * 0.61, top * 1.54, -w * 0.51, -0.018, -w, 0);
            insert(b, wave, j ? light : gilt, [0, y + j * 0.019, 0.027]);
        }
    }
    const sunrise = new Shape();
    sunrise.absarc(0, 0, 0.059, 0, Math.PI, false);
    insert(b, sunrise, light, [0, 3.27, 0.028]);
    for (let i = -4; i <= 4; i++) {
        const a = i * 0.317;
        b.box(gilt, [0.085 * Math.sin(a), 3.27 + 0.085 * Math.cos(a), 0.027],
            [0.006, i % 2 ? 0.018 : 0.03, 0.004], [0, 0, -a]);
    }
    const whale = new Shape();
    whale.moveTo(-0.111, 0.04);
    whale.quadraticCurveTo(-0.1, 0.088, -0.062, 0.083);
    whale.quadraticCurveTo(-0.073, 0.045, -0.098, 0.035);
    whale.bezierCurveTo(-0.057, -0.031, 0.029, 0.086, 0.121, 0.017);
    whale.bezierCurveTo(0.176, -0.045, 0.067, -0.067, 0.01, -0.046);
    whale.quadraticCurveTo(-0.008, -0.066, -0.041, -0.059);
    whale.lineTo(-0.022, -0.036);
    whale.quadraticCurveTo(-0.086, -0.024, -0.117, 0.028);
    whale.quadraticCurveTo(-0.157, 0.03, -0.163, 0.069);
    whale.quadraticCurveTo(-0.122, 0.071, -0.111, 0.04);
    insert(b, whale, gilt, [0, 0.288, 0.028]);
    b.ellipsoid(shade, [0.085, 0.295, 0.03], [0.007, 0.007, 0.003]);
    const chin = new Shape();
    chin.moveTo(0.005, -0.029);
    chin.quadraticCurveTo(0.052, -0.02, 0.122, -0.024);
    chin.quadraticCurveTo(0.067, -0.065, 0.005, -0.029);
    insert(b, chin, light, [0, 0.288, 0.029]);
    for (let j = 0; j < 5; j++)
        b.box(aged, [0.034 + 0.014 * j, 0.255, 0.03], [0.002, 0.017, 0.001], [0, 0, -0.39]);
    for (const s of [-1, 1]) {
        const spray = new Shape();
        spray.moveTo(0, 0);
        spray.quadraticCurveTo(s * 0.011, 0.059, s * 0.036, 0.029);
        spray.quadraticCurveTo(s * 0.017, 0.046, 0, 0);
        insert(b, spray, light, [0.041, 0.34, 0.029]);
    }
}

function cabinet(b: Batch) {
    // Keep the plinth and pediment shallow. The extra height belongs to the
    // glazed opening, not to a stretched dial, clock hands or decorative relief.
    b.box(walnut, [0, 1.714, -0.419], [0.883, 3.266, 0.067]);
    for (const s of [-1, 1]) {
        b.box(ebony, [0.388 * s, 1.429, -0.186], [0.119, 1.79, 0.403]);
        b.box(polish, [0.314 * s, 1.429, -0.189], [0.031, 1.771, 0.38]);
        b.box(shade, [0.306 * s, 1.429, 0.008], [0.034, 1.77, 0.033]);
    }
    b.box(ebony, [0, 2.735, -0.199], [0.904, 0.842, 0.391]);
    b.box(ebony, [0, 3.269, -0.185], [0.886, 0.278, 0.422]);
    b.box(ebony, [0, 0.294, -0.186], [0.912, 0.394, 0.422]);
    const cornice = (y: number, w: number, h: number, d: number, c: string) =>
        b.box(c, [0, y, -0.199], [w, h, d]);
    for (const s of [-1, 1]) b.box(shade, [s * 0.434, 0.032, -0.199], [0.144, 0.064, 0.517]);
    cornice(0.081, 1.012, 0.062, 0.517, shade);
    cornice(0.121, 1.02, 0.019, 0.532, polish);
    cornice(0.14, 0.964, 0.025, 0.49, ebony);
    cornice(0.463, 0.963, 0.034, 0.482, polish);
    cornice(0.501, 0.991, 0.048, 0.522, shade);
    cornice(0.541, 0.952, 0.035, 0.507, polish);
    cornice(2.313, 0.945, 0.029, 0.512, ebony);
    cornice(2.332, 0.969, 0.012, 0.52, polish);
    cornice(3.145, 0.928, 0.034, 0.484, shade);
    cornice(3.17, 0.964, 0.024, 0.508, ebony);
    cornice(3.192, 0.931, 0.02, 0.48, blue);
    cornice(3.414, 0.924, 0.024, 0.485, polish);
    cornice(3.437, 0.966, 0.028, 0.509, ebony);
    cornice(3.475, 1.02, 0.05, 0.534, shade);
    for (const [y, w, z] of [[0.123, 1.01, 0.069], [0.508, 0.98, 0.063],
        [2.312, 0.942, 0.059], [3.169, 0.959, 0.057], [3.456, 1.016, 0.07]])
        b.box(gilt, [0, y, z], [w, 0.005, 0.004]);
    lineFrame(b, 0, 0.296, 0.026, 0.815, 0.235, 0.005);
    lineFrame(b, 0, 1.429, 0.025, 0.593, 1.718, 0.006);
    for (const s of [-1, 1]) {
        b.box(polish, [s * 0.397, 2.735, 0.002], [0.078, 0.779, 0.016]);
        lineFrame(b, s * 0.397, 2.735, 0.012, 0.06, 0.756, 0.004);
    }
    marquetry(b);
}

function columns(b: Batch) {
    // Four samples per flute. The shallow valleys catch the glancing light.
    const shaft = new CylinderGeometry(1, 1, 1, 48, 1, true);
    const p = shaft.attributes.position;
    for (let i = 0; i < p.count; i++) {
        const k = i % 49;
        const r = k % 4 === 0 ? 1 : k % 2 ? 0.965 : 0.825;
        p.setXYZ(i, p.getX(i) * r, p.getY(i), p.getZ(i) * r);
    }
    shaft.computeVertexNormals();
    const curl = new TorusGeometry(0.016, 0.0045, 5, 12);
    for (const s of [-1, 1]) {
        const x = s * 0.389;
        b.add(shaft, ebony, [x, 1.4, 0.012], [0.049, 1.559, 0.049]);
        for (let i = -2; i <= 2; i++) {
            const a = i * tau / 12;
            b.box('#73513a', [x + 0.049 * Math.sin(a), 1.4, 0.012 + 0.049 * Math.cos(a)],
                [0.0033, 1.529, 0.0016], [0, a, 0]);
        }
        for (const [y, r, h, ratio, color] of [
            [0.569, 0.072, 0.022, 0.95, aged], [0.589, 0.065, 0.018, 0.88, light],
            [0.613, 0.057, 0.034, 0.86, gilt], [0.633, 0.054, 0.008, 1, light],
            [2.173, 0.052, 0.014, 1, aged], [2.187, 0.055, 0.014, 1, light],
            [2.239, 0.047, 0.093, 1.4, aged], [2.291, 0.074, 0.019, 1, gilt],
        ] as const) b.pole(color, [x, y, 0.012], r, h, ratio, 18);
        for (const d of [-1, 1]) {
            b.add(curl, light, [x + d * 0.048, 2.261, 0.069], one);
            b.branch(gilt, [x + d * 0.015, 2.195, 0.061], [x + d * 0.036, 2.265, 0.069], 0.005, 1.7);
        }
        b.ellipsoid(light, [x, 2.228, 0.073], [0.008, 0.036, 0.008]);
    }
    shaft.dispose();
    curl.dispose();
}

function numerals(b: Batch, y: number) {
    // The new enamel sits between the original minute track and hand plane.
    const enamel = new Shape();
    enamel.absarc(0, 0, 0.405, 0, tau, false);
    insert(b, enamel, '#ffebc2', [0, y, 0.054]);
    const tick = new PlaneGeometry();
    function stroke(a: number, x: number, h: number, w: number, length: number, turn = 0, color = ink) {
        b.add(tick, color, [x * Math.cos(a) + h * Math.sin(a), y + h * Math.cos(a) - x * Math.sin(a), 0.055],
            [w, length, 1], [0, 0, turn - a]);
    }
    for (let i = 0; i < 60; i++)
        stroke(i * tau / 60, 0, 0.387, i % 5 ? 0.0027 : 0.006, 0.019, 0, '#6a482c');
    for (const r of [0.376, 0.398]) {
        const trim = new TorusGeometry(r, 0.0017, 3, 80);
        b.add(trim, aged, [0, y, 0.055], one);
        trim.dispose();
    }
    const numbers = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
    numbers.forEach((label, i) => {
        const a = i * tau / 12;
        const step = (letter: string) => letter === 'I' ? 0.028 : 0.053;
        let x = -Array.from(label).reduce((sum, ch) => sum + step(ch), 0) / 2;
        for (const letter of label) {
            const u = x + step(letter) / 2;
            if (letter === 'I') stroke(a, u, 0.322, 0.011, 0.09);
            else {
                const offset = letter === 'V' ? 0.01 : 0;
                stroke(a, u - offset, 0.322, 0.0105, 0.093, letter === 'V' ? 0.22 : 0.405);
                stroke(a, u + offset, 0.322, 0.005, 0.093, letter === 'V' ? -0.22 : -0.405);
            }
            for (const s of [-1, 1]) {
                if (letter === 'I' || (s < 0 && letter === 'V')) stroke(a, u, 0.322 + s * 0.045, 0.023, 0.004);
                else for (const d of [-1, 1]) stroke(a, u + d * 0.018, 0.322 + s * 0.045, 0.018, 0.004);
            }
            x += step(letter);
        }
    });
    tick.dispose();
}

function hand(length: number, radius: number) {
    const b = new Batch();
    const eye = length * 0.61;
    const loop = new Shape();
    loop.absellipse(0, eye, radius, radius * 1.3, 0, tau, false, 0);
    const hole = new Shape();
    hole.absellipse(0, eye, radius * 0.56, radius * 0.84, 0, tau, true, 0);
    loop.holes.push(hole);
    insert(b, loop, ink, [0, 0, 0.001]);
    b.box(ink, [0, (eye - radius) / 2, 0], [radius * 0.52, eye - radius, 0.004]);
    const tip = new Shape();
    tip.moveTo(-radius * 0.26, eye + radius);
    tip.lineTo(-radius * 0.56, length * 0.81);
    tip.lineTo(0, length);
    tip.lineTo(radius * 0.56, length * 0.81);
    tip.lineTo(radius * 0.26, eye + radius);
    insert(b, tip, ink, [0, 0, 0]);
    return b.geometry();
}

function gridiron(bob: BufferGeometry) {
    const bars = new Batch();
    const scale = 0.8;
    const offset = regulator.length - 0.895 * scale;
    // Reuse the original circular compass relief. Extend just the suspension
    // above it and build the gridiron at its new physical length.
    bob.scale(scale, scale, scale).translate(0, -offset, 0);
    bars.pole(gilt, [0, -offset / 2, 0], 0.0096, offset, 1, 16);
    for (let i = -3; i <= 3; i++) {
        if (i) bars.pole(i % 2 ? light : gilt, [i * 0.015, -0.67, 0], 0.0047, 1.062, 1, 8);
    }
    for (let i = 0; i < 5; i++) {
        bars.box(aged, [0, -0.149 - i * 0.26, 0], [0.124, 0.019, 0.028]);
        bars.box(light, [0, -0.146 - i * 0.26, 0.015], [0.124, 0.007, 0.004]);
    }
    bars.pole(aged, [0, -1.492, 0], 0.007, 0.028);
    bars.pole(light, [0, -1.506, 0], 0.017, 0.012, 0.89);
    const rods = bars.geometry();
    const combined = mergeGeometries([bob, rods]);
    bob.dispose();
    rods.dispose();
    return combined;
}

// The original dial builder uses its native .456 m radius and design-space pivot.
// Both hands and the enamel move to the new axis with the same radial scale.
export function fitRegulator(dial: (b: Batch) => void, bob: BufferGeometry, faceY: number) {
    const b = new Batch();
    cabinet(b);
    columns(b);
    const scale = regulator.dialScale;
    b.place([0, faceY, 0], [0, regulator.pivot.y, 0], 0, () => {
        dial(b);
        numerals(b, faceY);
    }, [scale, scale, 1]);
    return {
        body: b.geometry(),
        sky: new BufferGeometry(),
        glass: new PlaneGeometry(0.588, 1.724).translate(0, 1.429, 0.004),
        hour: hand(0.266 * scale, 0.024 * scale),
        minute: hand(0.369 * scale, 0.017 * scale),
        bob: gridiron(bob),
    };
}
