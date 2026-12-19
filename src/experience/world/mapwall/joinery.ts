import { CylinderGeometry, PlaneGeometry, RingGeometry, SphereGeometry, TorusGeometry, Uint8BufferAttribute, Uint16BufferAttribute } from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { lamps } from './lights';
import { Batch, type XYZ } from '../batch';
import { plant } from './plants';
import { authorsRow, companionContents, stack, turned, volumes } from './collections';
import { mapWall } from './plan';
import { print, type Print } from './shelfSurface';
import { readingWall } from './study';

// Match clockShelf in furnish.ts. The new doors sit slightly deeper to keep
// the pulls inside the aisle line. All heights already include the 0.33 m floor.
const walnut = '#874326', honey = '#ba6937', wood = '#7a4027', oak = '#c27a40';
const recess = '#583021', brass = '#edab4e', bronze = '#a9662e', gilding = '#ffcf72';
const teal = '#245862', ivory = '#f2d395';
const left = mapWall.min[0], right = mapWall.max[0], mid = mapWall.bookcase;
const joint = 2 * mid - left;
const center = (joint + right) / 2;

// One material draw. Grain follows the long edge of each board. Linen and
// collection pieces are tagged separately so their colours don't pick up oak.
const linen = '#edd6ae';
export class Joinery extends Batch {
    private surface: number[] = [];
    private coords: number[] = [];
    collections = false;

    override add(...args: Parameters<Batch['add']>) {
        const [geometry, color, , [w, h, d]] = args;
        const area: Print | undefined = geometry.userData.print;
        const kind = area?.kind ?? (this.collections ? 3 : color === linen ? 2 : h > Math.max(w, d) ? 1 : 0);
        const { position, uv } = geometry.attributes;
        for (let i = 0; i < position.count; i++) {
            this.surface.push(kind);
            if (area) {
                const u = (area.x + 3 + uv.getX(i) * (area.w - 6)) / 2048;
                const v = 1 - (area.y + 3 + (1 - uv.getY(i)) * (area.h - 6)) / 1024;
                this.coords.push(Math.round(65535 * u), Math.round(65535 * v));
            } else this.coords.push(0, 0);
        }
        super.add(...args);
    }

    override geometry() {
        const g = super.geometry();
        g.setAttribute('surfaceKind', new Uint8BufferAttribute(this.surface, 1));
        g.setAttribute('uv', new Uint16BufferAttribute(this.coords, 2, true));
        return g;
    }

    // Only the exposed rails and raised panels need a rounded highlight.
    edged(color: string, at: XYZ, size: XYZ, radius = 0.006) {
        const board = new RoundedBoxGeometry(...size, 1, radius);
        this.add(board, color, at, [1, 1, 1]);
        board.dispose();
    }
}

function rail(b: Joinery, x: number, y: number, width: number) {
    b.box(walnut, [x, y, -9.966], [width, 0.062, 0.582]);
    b.edged(honey, [x, y, -9.664], [width, 0.048, 0.048]);
}

function cabinet(b: Joinery, metal: Batch, withCompanion: boolean) {
    const pull = new TorusGeometry(1, 0.061, 4, 16);
    const cap = new SphereGeometry(1, 22, 5, 0, Math.PI * 2, 0, Math.PI * 0.55);
    const knob = (u: number, v: number) => {
        b.ellipsoid('#572c20', [u, v - 0.006, -9.673], [0.098, 0.049, 0.014]);
        metal.add(cap, '#ca863d', [u, v, -9.669], [0.091, 0.028, 0.041], [Math.PI / 2, 0, 0]);
        metal.add(pull, '#f6bb68', [u, v, -9.652], [0.075, 0.033, 0.051]);
    };
    const moulding = (cx: number, z: number) => {
        for (const s of [-1, 1]) {
            b.box('#a35831', [cx, 0.61 + s * 0.11, z], [0.879, 0.011, 0.009]);
            b.box('#a35831', [cx + s * 0.434, 0.61, z], [0.011, 0.209, 0.009]);
        }
    };
    if (withCompanion) {
        // Finish the existing right drawer without adding another panel or knob.
        moulding(9.47, -9.625);
        metal.add(pull, '#f6bb68', [9.47, 0.67, -9.577], [0.075, 0.033, 0.051]);
    }
    const x = (left + right) / 2;
    b.box(walnut, [x, 0.579, -9.996], [right - left - 0.046, 0.498, 0.555]);
    for (const y of [0.415, 0.849]) rail(b, x, y, right - left);
    for (const [start, end, count] of [[left, joint, 2], [joint, right, 5]]) {
        const width = (end - start) / count;
        for (let i = 0; i < count; i++) {
            const cx = start + (i + 0.5) * width;
            b.box(recess, [cx, 0.61, -9.715], [1.006, 0.354, 0.014]);
            b.edged(honey, [cx, 0.61, -9.703], [0.962, 0.31, 0.027]);
            b.edged(wood, [cx, 0.61, -9.683], [0.903, 0.245, 0.022]);
            knob(cx, 0.67);
            moulding(cx, -9.67);
            b.box(honey, [start + i * width + 0.035, 0.634, -9.689], [0.046, 0.37, 0.067]);
        }
    }
    b.box(honey, [right - 0.035, 0.634, -9.689], [0.046, 0.37, 0.067]);

    // Wide shallow chart drawers above the row of field journals.
    const span = (right - joint - 0.074) / 3;
    b.box(recess, [center, 0.963, -10], [right - joint - 0.03, 0.174, 0.555]);
    for (let i = -1; i <= 1; i++) {
        const cx = center + span * i;
        b.edged('#9e542e', [cx, 0.963, -9.704], [span - 0.017, 0.144, 0.047]);
        metal.box(brass, [cx, 0.963, -9.674], [0.203, 0.081, 0.022]);
        b.box(recess, [cx, 0.963, -9.661], [0.166, 0.058, 0.008]);
        b.box(ivory, [cx, 0.963, -9.655], [0.145, 0.042, 0.006]);
        for (let j = 0; j < i + 2; j++)
            b.box(recess, [cx + (j - (i + 1) / 2) * 0.013, 0.963, -9.651], [0.004, 0.024, 0.002]);
        for (const s of [-1, 1]) {
            metal.box(bronze, [cx + s * 0.092, 0.963, -9.662], [0.009, 0.009, 0.004]);
            const handle = cx + s * 0.544;
            knob(handle, 0.973);
            b.box('#c07b45', [cx, 0.963 + s * 0.059, -9.679], [span - 0.035, 0.006, 0.005]);
        }
    }
    pull.dispose();
    cap.dispose();
    b.box(wood, [center, 1.043, -9.684], [right - joint - 0.015, 0.016, 0.062]);
    b.edged(oak, [center, 1.073, -9.961], [right - joint, 0.051, 0.64]);
}

// Gilt rings, an enamel earth and a tilted axis on a turned wooden foot.
function armillary(b: Batch, metal: Batch, x: number) {
    const z = -9.913, y = 1.671;
    turned(b, wood, [x, 1.4, z], [[0, 0], [0.164, 0], [0.164, 0.011], [0.145, 0.022],
        [0.145, 0.032], [0.13, 0.035], [0.105, 0.048], [0.045, 0.049], [0.03, 0.064], [0.057, 0.083]]);
    for (const [dy, r] of [[0.014, 0.158], [0.034, 0.141], [0.049, 0.097], [0.076, 0.057]])
        metal.pole(brass, [x, 1.4 + dy, z], r, 0.006, 1, 26);
    for (let j = -5; j <= 5; j++) {
        const a = j * Math.PI / 12;
        metal.box(bronze, [x + 0.145 * Math.sin(a), 1.425, z + 0.145 * Math.cos(a)],
            [0.008, 0.014, 0.005], [0, a, 0]);
    }
    const sky = new SphereGeometry(0.097, 32, 18);
    print(sky, 7, 1024, 512, 512, 256);
    b.add(sky, '#ffffff', [x, y, z], [1, 1, 1], [0.22, 0.68, -0.38]);
    sky.dispose();
    metal.branch(gilding, [x - 0.082, y - 0.204, z], [x + 0.082, y + 0.204, z], 0.009, 1);
    metal.ellipsoid(brass, [x + 0.082, y + 0.204, z], [0.018, 0.018, 0.018]);
    const ring = new TorusGeometry(1, 0.042, 5, 28);
    const orbit = (radius: number, turn: XYZ) =>
        metal.add(ring, brass, [x, y, z], [radius, radius, radius], turn);
    const scale = new CylinderGeometry(0.196, 0.196, 0.024, 56, 1, true);
    metal.add(scale, bronze, [x, y, z], [1, 1, 1], [Math.PI / 2, 0, 0]);
    scale.dispose();
    const dial = new RingGeometry(0.174, 0.196, 56);
    metal.add(dial, '#995328', [x, y, z + 0.011], [1, 1, 1]);
    dial.dispose();
    const tick = new PlaneGeometry();
    const wire = new TorusGeometry(1, 0.018, 4, 48);
    for (const r of [0.174, 0.196])
        metal.add(wire, gilding, [x, y, z + 0.012], [r, r, r]);
    for (let i = 0; i < 60; i++) {
        const a = i * Math.PI / 30;
        metal.add(tick, i % 5 ? brass : gilding, [x + 0.185 * Math.sin(a), y + 0.185 * Math.cos(a), z + 0.013],
            [0.0037, i % 5 ? 0.011 : 0.023, 1], [0, 0, -a]);
    }
    tick.dispose();
    for (const a of [-0.58, 0.51, 1.42])
        metal.add(wire, '#b68948', [x, y, z], [0.101, 0.101, 0.101], [a, 0.91, 0]);
    wire.dispose();
    orbit(0.193, [0, 0, 0]);
    orbit(0.166, [0.36, 1.19, 0]);
    orbit(0.158, [1.15, -0.72, 0]);
    orbit(0.18, [1.44, 0, 0]);
    ring.dispose();
}

function shelves(b: Joinery) {
    b.box(recess, [mid, 1.95, -10.249], [2.38, 2.16, 0.075]);
    for (const dx of [-1.162, 0, 1.162]) {
        const x = mid + dx;
        b.box(walnut, [x, 1.946, -9.963], [0.07, 2.156, 0.56]);
        b.box(honey, [x, 1.946, -9.675], [0.046, 2.156, 0.028]);
    }
    for (const y of [1.369, 1.962, 2.489, 3.038]) rail(b, mid, y, 2.396);
    b.box('#a55b34', [mid, 3.054, -9.691], [2.406, 0.025, 0.087]);
    b.edged(oak, [mid, 3.092, -9.962], [joint - left, 0.053, 0.642]);
}

function* library(b: Joinery, metal: Batch) {
    let seed = 893;
    const row = (start: number, end: number, height: number) => volumes(b, start, end, height, ++seed);
    row(1.026, 2.08, 0.88);
    row(2.18, 2.724, 0.88);
    stack(b, 2.989, 0.88, -9.892, 4);
    armillary(b, metal, 1.676);
    yield;
    row(1.032, 1.362, 1.4);
    row(2.18, 3.238, 1.4);
    stack(b, 1.286, 1.993, -9.892, 3);
    row(1.55, 2.078, 1.993);
    authorsRow(b, metal);
    yield;
    row(1.038, 2.08, 2.52);
    row(2.852, 3.222, 2.52);
    // Slip-in paper labels behind brass bezels, with leather keepers on the lids.
    const card = new PlaneGeometry();
    for (const i of [0, 1]) {
        const y = 2.52 + i * 0.169, x = 2.496;
        b.edged(i ? '#a06332' : teal, [x, y + .07, -9.913], [.569, .14, .34]);
        b.edged(i ? oak : '#386e67', [x, y + .153, -9.913], [.593, .032, .362]);
        b.box('#432820', [x, y + .134, -9.742], [.57, .008, .008]);
        metal.box(brass, [x, y + .071, -9.738], [.238, .071, .015]);
        b.box(recess, [x, y + .071, -9.729], [.218, .06, .006]);
        print(card, 7, 1024, 768 + i * 128, 512, 128);
        b.add(card, '#ffffff', [x, y + .071, -9.723], [.204, .051, 1]);
        for (const side of [-1, 1]) {
            const u = x + .211 * side;
            b.box('#583225', [u, y + .084, -9.74], [.039, .166, .009]);
            b.box('#583225', [u, y + .153, -9.731], [.041, .032, .006]);
            metal.box(brass, [u, y + .115, -9.733], [.045, .019, .008]);
            b.box(wood, [u, y + .115, -9.728], [.034, .01, .004]);
            metal.pole(gilding, [u, y + .107, -9.725], .003, .024, 1, 6);
            metal.ellipsoid(bronze, [x + side * .114, y + .071, -9.73], [.003, .003, .002]);
        }
    }
    card.dispose();
}

function keepsakes(b: Batch, metal: Batch) {
    // Glazed sprig jar and two linen-bound folios on the map counter.
    plant(b, metal, 3.637, 1.099, -9.918, false);
    stack(b, 4.184, 1.099, -9.872, 2);
    stack(b, 7.601, 1.099, -9.874, 3);
    for (let i = 0; i < 3; i++) {
        const y = i === 2 ? 1.242 : 1.151;
        const depth = i === 2 ? -9.906 : -9.964 + i * 0.116;
        const start = 7.916 + i * 0.028, end = 8.727 - i * 0.042;
        b.branch(i === 0 ? '#dca762' : ivory, [start, y, depth], [end, y, depth], 0.052, 1);
        for (const u of [8.088, 8.498]) {
            b.branch(teal, [u, y, depth], [u + 0.034, y, depth], 0.054, 1);
            metal.branch(brass, [u + 0.014, y, depth], [u + 0.019, y, depth], 0.055, 1);
        }
        for (const u of [start - 0.008, end + 0.008]) {
            b.branch('#bc7c48', [u - 0.003, y, depth], [u + 0.003, y, depth], 0.032, 1);
            b.branch('#714126', [u - 0.006, y, depth], [u + 0.006, y, depth], 0.017, 1);
        }
    }
}

function frame(b: Batch, metal: Batch) {
    const { x, y, z, width, height } = mapWall.frame;
    // A linen backboard keeps the lamps and their shadows local to this panel.
    const panel = 5.518; // Allow for the overhang of the existing shelf crown at x=8.8695.
    b.box(linen, [x, 2.5, -10.287], [panel, 3.24, 0.026]);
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
    trim(metal, bronze, 0.028, 0.005, -10.181);
    trim(metal, brass, 0.074, 0.016, -10.179);
    for (const sx of [-1, 1]) for (const sy of [-1, 1]) {
        const u = x + sx * (width / 2 - 0.046), v = y + sy * (height / 2 - 0.046);
        metal.box(brass, [u - sx * 0.055, v, -10.157], [0.156, 0.045, 0.014]);
        metal.box(brass, [u, v - sy * 0.078, -10.157], [0.045, 0.111, 0.014]);
        metal.ellipsoid(gilding, [u, v, -10.149], [0.015, 0.015, 0.008]);
    }
}

export function* mapWallSteps(withCompanion = false) {
    const woodwork = new Joinery(), metal = new Batch(), glow = new Batch();
    cabinet(woodwork, metal, withCompanion);
    yield;
    shelves(woodwork);
    frame(woodwork, metal);
    yield;
    woodwork.collections = true;
    const books = library(woodwork, metal);
    while (!books.next().done) yield;
    keepsakes(woodwork, metal);
    yield;
    if (withCompanion) companionContents(woodwork, metal);
    yield;
    if (withCompanion) readingWall(woodwork, metal);
    yield;
    lamps(metal, glow);
    return { joinery: woodwork.geometry(), brass: metal.geometry(), light: glow.geometry() };
}
