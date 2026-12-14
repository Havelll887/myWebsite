import {
    BufferGeometry, CylinderGeometry, Float32BufferAttribute, LatheGeometry, PlaneGeometry, Vector2,
} from 'three';
import { Batch, type XYZ } from '../batch';
import { randomSource } from '../land';

const leather = ['#286062', '#9e4026', '#243e50', '#853021', '#af6932', '#3c554d', '#793727'];
const teal = '#214c58', gold = '#efbc70', linen = '#f1d7a0';
const unit: XYZ = [1, 1, 1];

// A curved binding joins the hard covers. Tooling follows the spine even
// when the last volume in a row leans into its neighbour.
export function volumes(b: Batch, start: number, end: number, y: number, seed: number) {
    const rand = randomSource(seed);
    const n = Math.floor((end - start) / 0.106);
    const tilt = n > 4 && seed % 2 ? 0.18 : 0;
    const sizes = Array.from({ length: n }, () => 0.72 + rand() * 0.48);
    const pitch = (end - start - tilt * 0.37) / sizes.reduce((a, v) => a + v, 0);
    const spine = new CylinderGeometry(1, 1, 1, 8, 1, false, -Math.PI / 2, Math.PI);
    const emboss = new CylinderGeometry(1, 1, 1, 6, 1, true, -Math.PI / 2, Math.PI);
    const flat = new PlaneGeometry();
    let x = start;
    for (let i = 0; i < n; i++) {
        const w = sizes[i] * pitch - 0.004;
        const h = 0.318 + rand() * 0.098;
        const z = -9.743 + 0.04 * rand();
        const angle = i === n - 1 ? Math.atan(tilt * 0.37 / h) : 0;
        const base = x + w * 0.5 + (angle ? tilt * 0.37 : 0);
        const at = (dx: number, dy: number, dz: number): XYZ =>
            [base + dx * Math.cos(angle) - dy * Math.sin(angle),
             y + w * 0.5 * Math.sin(angle) + dx * Math.sin(angle) + dy * Math.cos(angle), z + dz];
        const rot: XYZ = [0, 0, angle];
        const color = leather[(seed + i * 3 + Math.floor(rand() * 2)) % leather.length];
        b.box('#d7ad75', at(0, h / 2, -0.144), [w - 0.012, h - 0.015, 0.281], rot);
        for (const s of [-1, 1])
            b.box(color, at(s * (w / 2 - 0.004), h / 2, -0.145), [0.008, h, 0.29], rot);
        b.add(spine, color, at(0, h / 2, 0), [w / 2, h, 0.017], rot);
        const band = (dy: number, height: number, c: string) =>
            b.add(emboss, c, at(0, dy, 0.0011), [w / 2 + 0.001, height, 0.0179], rot);
        const stamp = (dy: number, width: number, height: number, c: string, turn = 0) =>
            b.add(flat, c, at(0, dy, 0.0186), [width, height, 1], [0, 0, angle + turn]);
        const style = (seed + i) % 4;
        for (const side of [-1, 1]) {
            const dy = side < 0 ? 0.043 : h - 0.037;
            band(dy, 0.005, gold);
            if (style !== 1) band(dy + side * 0.012, 0.0028, '#d79849');
        }
        if (style === 0 || style === 2) {
            band(h * 0.69, 0.069, style ? '#582e20' : '#183038');
            stamp(h * 0.703, w * 0.57, 0.006, gold);
            stamp(h * 0.672, w * 0.39, 0.003, gold);
            stamp(h * 0.31, 0.018, 0.018, gold, Math.PI / 4);
        } else if (style === 1) {
            for (let j = 0; j < 3; j++) stamp(h * 0.51 + (j - 1) * 0.028, 0.012, 0.012, gold, Math.PI / 4);
        } else {
            band(h * 0.24, 0.01, '#523022');
            band(h * 0.78, 0.01, '#523022');
        }
        x += w + 0.004;
    }
    spine.dispose();
    emboss.dispose();
    flat.dispose();
}

export function stack(b: Batch, x: number, y: number, z: number, n: number) {
    for (let i = 0; i < n; i++) {
        const w = 0.437 - i * 0.028, h = y + i * 0.062;
        const cover = leather[(i * 3 + 2) % leather.length];
        b.place([0, 0, 0], [x, h, z], 0.158 * Math.sin(i * 4 + x), () => {
            for (const dy of [0.004, 0.058]) b.box(cover, [0, dy, 0], [w, 0.008, 0.291]);
            b.box(linen, [0, 0.031, 0], [w - 0.012, 0.046, 0.275]);
            for (const dy of [0.02, 0.036])
                b.box('#b68b5b', [0, dy, 0.138], [w - 0.018, 0.0026, 0.002]);
            if (i % 2) {
                b.box(cover, [0, 0.031, 0.142], [w, 0.059, 0.015]);
                for (const s of [-1, 1]) for (const d of [0.03, 0.042])
                    b.box(gold, [s * (w / 2 - d), 0.031, 0.151], [0.004, 0.051, 0.003]);
                b.box(gold, [0, 0.031, 0.151], [0.019, 0.019, 0.002], [0, 0, 0.785]);
            } else if (i === n - 1) {
                b.box('#b8462e', [-0.09, 0.036, 0.153], [0.028, 0.003, 0.037]);
                b.box('#b8462e', [-0.09, 0.009, 0.175], [0.028, 0.06, 0.004], [-0.19, 0, 0]);
            }
        });
    }
}

export function turned(b: Batch, color: string, center: XYZ, profile: number[][], sides = 26) {
    const surface = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), sides);
    b.add(surface, color, center, unit);
    surface.dispose();
}

// Ruled surfaces for cambered sailcloth, foliage and planked hull sides.
function cloth(b: Batch, color: string, cols: number, rows: number, point: (u: number, v: number) => XYZ) {
    const xyz: number[] = [], index: number[] = [];
    for (let i = 0; i <= rows; i++) for (let j = 0; j <= cols; j++) {
        const k = xyz.length / 3;
        xyz.push(...point(j / cols, i / rows));
        if (i && j) {
            const a = k - cols - 2, d = k - cols - 1;
            index.push(a, d, k, a, k, k - 1);
        }
    }
    const geo = new BufferGeometry();
    geo.setAttribute('position', new Float32BufferAttribute(xyz, 3));
    geo.setIndex(index);
    geo.computeVertexNormals();
    b.add(geo, color, [0, 0, 0], unit);
    geo.dispose();
}

function leaf(b: Batch, origin: XYZ, a: number, length: number, tint: number) {
    const greens = [['#517c3e', '#83a744'], ['#71963c', '#aec849'], ['#356a37', '#619342']];
    const point = (w: number, t: number): XYZ => {
        const width = Math.pow(Math.sin(Math.PI * t), 0.63) * (0.56 - 0.49 * t);
        const dx = length * (width * w + (tint - 1) * 0.09 * t * t);
        const dy = length * (t - Math.abs(w) * 0.192 * Math.sin(Math.PI * t) * (1.36 - t));
        const dz = length * Math.sin(Math.PI * t) * (0.22 - Math.abs(w) * 0.10) + t * length * 0.03;
        return [origin[0] + dx * Math.cos(a) + dy * Math.sin(a),
            origin[1] + dx * Math.sin(a) - dy * Math.cos(a), origin[2] + dz];
    };
    for (const s of [-1, 1]) {
        cloth(b, greens[tint][s < 0 ? 0 : 1], 2, 8, (u, v) => point((s > 0 ? 1 : 0) - u, v));
        for (const t of [0.17, 0.38, 0.58]) {
            cloth(b, '#a1ba54', 1, 2, (u, v) => {
                const p = point(s * v * 0.82, t + (s > 0 ? u : 1 - u) * 0.013 + 0.2 * v);
                p[2] += 0.002;
                return p;
            });
        }
    }
    cloth(b, '#cacf63', 1, 7, (u, v) => {
        const p = point((0.5 - u) * 0.076, v);
        p[2] += 0.0012;
        return p;
    });
}

export function plant(b: Batch, metal: Batch, x: number, y: number, z: number, hanging: boolean) {
    const at: XYZ = [x, y, z];
    const ceramic = hanging ? '#aa6850' : '#24676c';
    turned(b, ceramic, at, [[0, 0], [0.095, 0], [0.096, 0.016], [0.126, 0.045],
        [0.139, 0.093], [0.135, 0.146], [0.123, 0.173], [0.138, 0.18], [0.138, 0.197], [0.113, 0.197]]);
    for (const [h, r] of [[0.016, 0.097], [0.161, 0.13], [0.195, 0.139]])
        metal.pole(gold, [x, y + h, z], r, 0.006, 1, 24);
    b.pole('#533923', [x, y + 0.189, z], 0.116, 0.009, 1, 20);
    const rand = randomSource(hanging ? 683 : 953);
    for (let i = 0; i < 15; i++) {
        const angle = i * 2.4;
        const dx = Math.cos(angle) * (0.062 + 0.062 * rand());
        const tip: XYZ = [x + dx, y + 0.23 + 0.12 * rand(), z + 0.108 * Math.sin(angle)];
        b.branch('#5a7336', [x + dx * 0.26, y + 0.193, z], tip, 0.004);
        const turn = Math.sign(dx) * ((hanging ? 0.65 : 1.25) + rand() * 1.74);
        leaf(b, tip, turn, 0.122 + 0.069 * rand(), i % 3);
    }
    if (!hanging) return;
    for (const s of [-1, 1]) {
        let last: XYZ = [x, y + 0.305, z];
        for (let i = 0; i < (s > 0 ? 11 : 8); i++) {
            const next: XYZ = [x + s * 0.077 + 0.043 * Math.sin(i * 0.86 + s), y + 0.305 - 0.067 * i,
                Math.min(-9.602, z + i * 0.104)];
            b.branch('#739047', last, next, 0.005, 1);
            leaf(b, next, (i % 2 ? -1 : 1) * (0.12 + rand() * 0.58), 0.18 - i * 0.005, i % 3);
            last = next;
        }
    }
}

function sloop(b: Batch, metal: Batch) {
    // The original middle opening runs from 1.400 to 1.931 metres.
    const x = 9.47, y = 1.4, z = -9.88;
    const at = (dx: number, dy: number, dz = 0): XYZ => [x + dx, y + dy, z + dz];
    b.box('#42251e', at(0, 0.014), [0.609, 0.028, 0.219]);
    b.box(teal, at(0, 0.033), [0.583, 0.013, 0.199]);
    metal.box(gold, at(0, 0.025, 0.111), [0.594, 0.004, 0.005]);
    for (const s of [-1, 1]) metal.pole(gold, at(s * 0.166, 0.058), 0.012, 0.05);
    // Plank strakes narrow towards the keel, with sheer at the bow.
    const hull = (u: number, v: number, side: number): XYZ => {
        const t = (u - 0.5) * 2;
        return at(t * (0.32 + v * 0.15), 0.069 + v * 0.112 + 0.034 * t * t,
            side * (1 - t * t) * (0.027 + 0.075 * Math.sin(v * 1.68)));
    };
    function strake(color: string, low: number, high: number) {
        for (const s of [-1, 1])
            cloth(b, color, 16, 2, (u, v) => hull(s > 0 ? u : 1 - u, low + (high - low) * v, s));
    }
    strake('#8d2821', 0, 0.42);
    strake('#c94829', 0.42, 0.57);
    strake('#ffe4ab', 0.57, 0.91);
    strake('#8a4628', 0.91, 1);
    cloth(b, '#c28349', 16, 1, (u, v) => hull(u, 1, 1 - v * 2));
    const head = at(-0.014, 0.491);
    b.branch('#76442d', at(-0.014, 0.17), head, 0.009);
    metal.pole(gold, head, 0.009, 0.024);
    for (const s of [-1, 1]) {
        const base = s > 0 ? 0.402 : 0.352;
        const height = s > 0 ? 0.214 : 0.255;
        const sail = (u: number, v: number): XYZ => {
            const belly = Math.sin(Math.PI * u) * (1 - v);
            return at(-0.014 + s * (0.012 + base * (1 - v) * u),
                0.212 + v * height + 0.013 * u * (1 - v) - 0.012 * belly, 0.056 * belly);
        };
        const strip = (low: number, high: number, color: string) =>
            cloth(b, color, 8, 1, (u, v) => sail(s > 0 ? u : 1 - u, low + (high - low) * v));
        for (let i = 0; i < 4; i++) {
            strip(i / 4, i / 4 + 0.237, s > 0 ? '#cd542e' : '#ffedc7');
            strip(i / 4 + 0.237, (i + 1) / 4, s > 0 ? '#f5914c' : '#e6b974');
        }
        b.branch('#8b4f26', sail(0, 0), sail(1, 0), 0.004, 1);
        b.branch(linen, head, at(s * 0.45, 0.205), 0.002, 1);
        b.branch('#624331', sail(0, 1), sail(1, 0), 0.002, 1);
    }
}

// Only replaces the shelf contents. The companion cabinet stays in furnish.ts.
export function companionContents(b: Batch, metal: Batch) {
    volumes(b, 8.975, 9.957, 0.88, 101);
    volumes(b, 8.985, 9.96, 1.993, 886);
    volumes(b, 9.393, 9.968, 2.52, 408);
    plant(b, metal, 9.19, 2.52, -9.831, true);
    sloop(b, metal);
}
