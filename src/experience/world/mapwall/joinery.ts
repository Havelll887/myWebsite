import { CylinderGeometry, TorusGeometry } from 'three';
import { Batch, type XYZ } from '../batch';
import { randomSource } from '../land';
import { mapWall } from './plan';

// Match clockShelf in furnish.ts. The new doors sit slightly deeper to keep
// the pulls inside the aisle line. All heights already include the 0.33 m floor.
const walnut = '#874326', honey = '#ba6937', wood = '#7a4027', oak = '#c27a40';
const recess = '#583021', brass = '#edab4e', bronze = '#a9662e', gilding = '#ffcf72';
const teal = '#245862', ivory = '#f2d395';
const left = mapWall.min[0], right = mapWall.max[0], mid = mapWall.bookcase;
const joint = 2 * mid - left;
const center = (joint + right) / 2;

function rail(b: Batch, x: number, y: number, width: number) {
    b.box(walnut, [x, y, -9.966], [width, 0.062, 0.582]);
    b.box(honey, [x, y, -9.664], [width, 0.048, 0.048]);
}

function cabinet(b: Batch) {
    const x = (left + right) / 2;
    b.box(walnut, [x, 0.579, -9.996], [right - left - 0.046, 0.498, 0.555]);
    for (const y of [0.415, 0.849]) rail(b, x, y, right - left);
    for (const [start, end, count] of [[left, joint, 2], [joint, right, 5]]) {
        const width = (end - start) / count;
        for (let i = 0; i < count; i++) {
            const cx = start + (i + 0.5) * width;
            b.box(recess, [cx, 0.61, -9.715], [1.006, 0.354, 0.014]);
            b.box(honey, [cx, 0.61, -9.703], [0.962, 0.31, 0.027]);
            b.box(wood, [cx, 0.61, -9.683], [0.903, 0.245, 0.022]);
            b.ellipsoid(brass, [cx, 0.67, -9.668], [0.091, 0.041, 0.028]);
            b.box(honey, [start + i * width + 0.035, 0.634, -9.689], [0.046, 0.37, 0.067]);
        }
    }
    b.box(honey, [right - 0.035, 0.634, -9.689], [0.046, 0.37, 0.067]);

    // Wide shallow chart drawers above the row of field journals.
    const span = (right - joint - 0.074) / 3;
    b.box(recess, [center, 0.963, -10], [right - joint - 0.03, 0.174, 0.555]);
    for (let i = -1; i <= 1; i++) {
        const cx = center + span * i;
        b.box('#9e542e', [cx, 0.963, -9.704], [span - 0.017, 0.144, 0.047]);
        b.box(brass, [cx, 0.963, -9.674], [0.203, 0.081, 0.022]);
        b.box(recess, [cx, 0.963, -9.661], [0.166, 0.058, 0.008]);
        b.box(ivory, [cx, 0.963, -9.655], [0.145, 0.042, 0.006]);
        for (const s of [-1, 1]) {
            const handle = cx + s * 0.544;
            b.ellipsoid(brass, [handle, 0.973, -9.669], [0.091, 0.035, 0.028]);
        }
    }
    b.box(oak, [center, 1.073, -9.961], [right - joint, 0.051, 0.64]);
}

// Gilt rings, an enamel earth and a tilted axis on a turned wooden foot.
function armillary(b: Batch, metal: Batch, x: number) {
    const z = -9.913, y = 1.671;
    b.pole(wood, [x, 1.423, z], 0.154, 0.046, 0.84, 20);
    metal.pole(brass, [x, 1.451, z], 0.128, 0.014, 1, 20);
    metal.pole(bronze, [x, 1.485, z], 0.062, 0.061, 0.55);
    b.ellipsoid(teal, [x, y, z], [0.097, 0.097, 0.097]);
    metal.branch(gilding, [x - 0.082, y - 0.204, z], [x + 0.082, y + 0.204, z], 0.009, 1);
    metal.ellipsoid(brass, [x + 0.082, y + 0.204, z], [0.018, 0.018, 0.018]);
    const ring = new TorusGeometry(1, 0.042, 5, 28);
    const orbit = (radius: number, turn: XYZ) =>
        metal.add(ring, brass, [x, y, z], [radius, radius, radius], turn);
    orbit(0.19, [0, 0, 0]);
    orbit(0.166, [0.36, 1.19, 0]);
    orbit(0.158, [1.15, -0.72, 0]);
    orbit(0.18, [1.44, 0, 0]);
    ring.dispose();
}

const leather = ['#30615c', '#aa502a', '#263f50', '#98412c', '#d09450', '#415d55'];
function stack(b: Batch, x: number, y: number, z: number, n: number) {
    for (let i = 0; i < n; i++) {
        const w = 0.431 - i * 0.024;
        const turn: XYZ = [0, 0.127 * Math.sin(i * 4), 0];
        const h = y + 0.062 * i;
        b.box(ivory, [x, h + 0.031, z], [w - 0.02, 0.05, 0.274], turn);
        const cover = leather[(i * 3 + 2) % 5];
        for (const step of [0.004, 0.058])
            b.box(cover, [x, h + step, z], [w, 0.008, 0.291], turn);
    }
}

function shelves(b: Batch, metal: Batch) {
    b.box(recess, [mid, 1.95, -10.249], [2.38, 2.16, 0.075]);
    for (const dx of [-1.162, 0, 1.162]) {
        const x = mid + dx;
        b.box(walnut, [x, 1.946, -9.963], [0.07, 2.156, 0.56]);
        b.box(honey, [x, 1.946, -9.675], [0.046, 2.156, 0.028]);
    }
    for (const y of [1.369, 1.962, 2.489, 3.038]) rail(b, mid, y, 2.396);
    b.box(oak, [mid, 3.092, -9.962], [joint - left, 0.053, 0.642]);

    const rand = randomSource(894);
    function row(x: number, end: number, y: number) {
        while (x < end - 0.062) {
            const w = Math.min(end - x, 0.064 + 0.076 * rand());
            const h = 0.283 + 0.128 * rand(), z = -9.732 + rand() * 0.033;
            const cx = x + w / 2;
            b.box(leather[Math.floor(rand() * leather.length)], [cx, y + h / 2, z - 0.15], [w, h, 0.3]);
            for (const dy of [0.05, h - 0.042])
                b.box('#eab878', [cx, y + dy, z + 0.002], [w * 0.85, 0.009, 0.006]);
            if (w > 0.106)
                b.box('#daa560', [cx, y + h * 0.57, z + 0.003], [w * 0.47, 0.069, 0.006]);
            x += w + 0.009;
        }
    }
    row(1.026, 2.08, 0.88);
    row(2.18, 2.724, 0.88);
    stack(b, 2.989, 0.88, -9.892, 4);
    armillary(b, metal, 1.676);
    row(1.032, 1.362, 1.4);
    row(2.18, 3.238, 1.4);
    stack(b, 1.286, 1.993, -9.892, 3);
    row(1.55, 2.078, 1.993);
    row(2.18, 3.236, 1.993);
    row(1.038, 2.08, 2.52);
    row(2.852, 3.222, 2.52);
    // Two cloth-bound specimen boxes with card slips.
    for (const i of [0, 1]) {
        const y = 2.52 + i * 0.169;
        b.box(i ? '#b57545' : teal, [2.496, y + 0.074, -9.913], [0.569, 0.148, 0.34]);
        b.box(i ? oak : '#386e67', [2.496, y + 0.153, -9.913], [0.593, 0.032, 0.362]);
        b.box(brass, [2.496, y + 0.071, -9.738], [0.196, 0.077, 0.015]);
        b.box(ivory, [2.496, y + 0.071, -9.728], [0.157, 0.043, 0.009]);
    }
}

function keepsakes(b: Batch, metal: Batch) {
    // Glazed sprig jar and two linen-bound folios on the map counter.
    const x = 3.637, z = -9.918;
    b.pole(teal, [x, 1.193, z], 0.111, 0.189, 1.36, 16);
    metal.pole(brass, [x, 1.285, z], 0.156, 0.021, 1, 16);
    b.pole(recess, [x, 1.298, z], 0.136, 0.008);
    for (let i = 0; i < 7; i++) {
        const theta = i * 2.4;
        const dx = 0.143 * Math.sin(theta), dz = 0.13 * Math.cos(theta);
        const h = 1.516 + 0.118 * Math.cos(i * 3);
        b.branch('#586e35', [x, 1.294, z], [x + dx, h, z + dz], 0.006);
        for (const s of [-1, 1]) {
            b.ellipsoid(i % 2 ? '#779742' : '#467342', [x + dx + s * 0.031, h + s * 0.054, z + dz],
                [0.045, 0.094, 0.019], [0.16 * i, 0.25, -s * 0.74]);
        }
    }
    stack(b, 4.184, 1.099, -9.872, 2);
    stack(b, 7.601, 1.099, -9.874, 3);
    for (let i = 0; i < 3; i++) {
        const y = i === 2 ? 1.242 : 1.151;
        const depth = i === 2 ? -9.906 : -9.964 + i * 0.116;
        const start = 7.916 + i * 0.028, end = 8.727 - i * 0.042;
        b.branch(i === 0 ? '#dca762' : ivory, [start, y, depth], [end, y, depth], 0.052, 1);
        for (const u of [8.088, 8.498])
            b.branch(teal, [u, y, depth], [u + 0.034, y, depth], 0.054, 1);
    }
}

function frame(b: Batch, metal: Batch) {
    const { x, y, z, width, height } = mapWall.frame;
    // A linen backboard keeps the lamps and their shadows local to this panel.
    const panel = 5.518; // Allow for the overhang of the existing shelf crown at x=8.8695.
    b.box('#e6d4b8', [x, 2.5, -10.287], [panel, 3.24, 0.026]);
    for (const u of [x - panel / 2 + 0.026, x + panel / 2 - 0.026])
        b.box(walnut, [u, 2.472, -10.247], [0.052, 3.184, 0.054]);
    b.box(honey, [x, 4.092, -10.236], [panel, 0.056, 0.076]);
    b.box(walnut, [x, y, z], [width, height, 0.074]);
    b.box(recess, [x, y, -10.191], [4.66, 1.99, 0.02]);
    const trim = (batch: Batch, color: string, inset: number, w: number, face: number) => {
        for (const s of [-1, 1]) {
            const dx = width / 2 - inset - w / 2, dy = height / 2 - inset - w / 2;
            batch.box(color, [x, y + s * dy, face], [2 * dx + w, w, 0.042]);
            batch.box(color, [x + s * dx, y, face], [w, 2 * dy - w, 0.042]);
        }
    };
    trim(b, honey, 0, 0.019, -10.181);
    trim(b, wood, 0.019, 0.059, -10.185);
    trim(metal, brass, 0.074, 0.016, -10.179);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const u = x + sx * (width / 2 - 0.046), v = y + sy * (height / 2 - 0.046);
        metal.box(brass, [u - sx * 0.055, v, -10.157], [0.156, 0.045, 0.014]);
        metal.box(brass, [u, v - sy * 0.078, -10.157], [0.045, 0.111, 0.014]);
        metal.ellipsoid(gilding, [u, v, -10.149], [0.015, 0.015, 0.008]);
    }
}

function lamps(metal: Batch, glow: Batch) {
    const tube = new CylinderGeometry(1, 1, 1, 20);
    const y = 3.837, z = -9.795;
    for (const x of [mid, mapWall.frame.x - 1.15, mapWall.frame.x + 1.15]) {
        const barrel = (u: number, r: number, w: number, color: string) =>
            metal.add(tube, color, [u, y, z], [r, w, r], [0, 0, Math.PI / 2]);
        for (const s of [-1, 1]) {
            const cx = x + s * 0.466;
            const mount = x === mid ? -10.3 : -10.274;
            metal.add(tube, bronze, [cx, 3.951, mount + 0.022], [0.104, 0.044, 0.104], [Math.PI / 2, 0, 0]);
            metal.add(tube, brass, [cx, 3.951, mount + 0.054], [0.067, 0.027, 0.067], [Math.PI / 2, 0, 0]);
            metal.branch(brass, [cx, 3.951, mount + 0.049], [cx, 3.951, -10.046], 0.021, 1);
            metal.branch(brass, [cx, 3.951, -10.046], [cx, y, z], 0.021, 1);
            metal.ellipsoid(brass, [cx, 3.951, -10.046], [0.033, 0.033, 0.033]);
            barrel(cx, 0.078, 0.038, bronze);
            barrel(x + s * 0.712, 0.081, 0.051, bronze);
            barrel(x + s * 0.748, 0.059, 0.025, gilding);
        }
        barrel(x, 0.067, 1.414, brass);
        glow.box('#fff0c2', [x, y - 0.061, z + 0.016], [1.35, 0.039, 0.079], [-0.24, 0, 0]);
    }
    tube.dispose();
}

export function buildMapWall() {
    const woodwork = new Batch(), metal = new Batch(), glow = new Batch();
    cabinet(woodwork);
    shelves(woodwork, metal);
    keepsakes(woodwork, metal);
    frame(woodwork, metal);
    lamps(metal, glow);
    return { joinery: woodwork.geometry(), brass: metal.geometry(), light: glow.geometry() };
}
