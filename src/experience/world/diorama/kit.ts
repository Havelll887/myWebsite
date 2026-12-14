import {
    BufferGeometry, type CatmullRomCurve3, ExtrudeGeometry, Float32BufferAttribute,
    PlaneGeometry, Shape, Vector3,
} from 'three';
import { Batch, type XYZ } from '../batch';
import { along, dioramaPlan } from './plan';

export const cream = '#f6e5c4', copper = '#c58748', gold = '#f3c171', petrol = '#164250';
export const white = '#ffedab', amber = '#ffad50', iron = '#33454a';
export const unit: XYZ = [1, 1, 1];
export const panel = new PlaneGeometry();
export const tau = Math.PI * 2;

export class Kit {
    shell = new Batch();
    model = new Batch();
    lit = new Batch();
    glints: number[] = [];
    outlines: number[] = [];
    shadows: XYZ[] = []; // ground x, z, radius
    private seed = 2817;

    random() {
        this.seed = Math.imul(this.seed, 16807) >>> 0;
        return this.seed / 4294967296;
    }

    lamp([x, y, z]: XYZ, height = 0.102) {
        this.model.pole(iron, [x, y + height / 2, z], 0.007, height, 0.64, 5);
        this.lit.pole(white, [x, y + height, z], 0.014, 0.026, 0.85, 6);
        this.glints.push(x, y + height, z);
    }
}

// One indexed strip for a curved surface. Give it a nonzero rise for vertical fascias.
export function strip(b: Batch, color: string, curve: CatmullRomCurve3, width: number,
    side = 0, lift = 0, rise = 0, segments = 64) {
    const p: number[] = [], indices: number[] = [];
    for (let i = 0; i <= segments; i++) {
        p.push(...along(curve, i / segments, side - width / 2, lift).toArray(),
            ...along(curve, i / segments, side + width / 2, lift + rise).toArray());
        if (i === segments) break;
        const k = i * 2;
        indices.push(k, k + 1, k + 2, k + 2, k + 1, k + 3);
    }
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(p, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    b.add(g, color, [0, 0, 0], unit);
    g.dispose();
}

export function footing(b: Batch, color: string, x: number, z: number, y: number,
    width: number, depth: number, height: number, radius: number, bevel: number) {
    const w = width / 2 - bevel, d = depth / 2 - bevel, r = radius - bevel;
    const face = new Shape();
    face.moveTo(-w + r, -d);
    face.lineTo(w - r, -d);
    face.quadraticCurveTo(w, -d, w, -d + r);
    face.lineTo(w, d - r);
    face.quadraticCurveTo(w, d, w - r, d);
    face.lineTo(-w + r, d);
    face.quadraticCurveTo(-w, d, -w, d - r);
    face.lineTo(-w, -d + r);
    face.quadraticCurveTo(-w, -d, -w + r, -d);
    const g = new ExtrudeGeometry(face, {
        depth: height - 2 * bevel, bevelSize: bevel, bevelThickness: bevel,
        bevelSegments: 1, bevelEnabled: bevel > 0, curveSegments: 4,
    });
    b.add(g, color, [x, y + bevel, z], unit, [-Math.PI / 2, 0, 0]);
    g.dispose();
}

export function cabinet({ shell: b }: Kit) {
    const { halfWidth, halfDepth, sea } = dioramaPlan;
    function course(y: number, h: number, inset: number, c: string, bevel = 0.005) {
        footing(b, c, 0, 0, y, 2 * (halfWidth - inset), 2 * (halfDepth - inset),
            h, 0.235, bevel);
    }
    course(0, 0.082, 0.316, '#321e19', 0.014);
    course(0.078, 0.06, 0.235, '#763923', 0.018);
    course(0.138, 0.016, 0.245, copper);
    course(0.154, 0.445, 0.284, '#573224', 0.018);
    course(0.59, 0.066, 0.225, '#935332', 0.016);
    course(0.656, 0.023, 0.18, petrol);
    course(0.679, 0.026, 0.079, copper);
    course(0.705, 0.058, 0, '#a25b32', 0.016);
    course(0.763, 0.012, 0.01, '#d08b4a');
    course(0.775, 0.021, 0.027, '#814024', 0.009);
    // The inner liner leaves space for the water and the raised shore.
    for (let i = 0; i < 4; i++) {
        const long = i % 2 === 0, n = long ? 7 : 3;
        const length = long ? 8.52 : 4.32;
        const front = (long ? halfDepth : halfWidth);
        b.place([0, 0, 0], [0, 0, 0], i * Math.PI / 2, side => {
            const z = front - 0.278;
            for (let j = 0; j < n; j++) {
                const w = (length - 0.58) / n, x = (j - (n - 1) / 2) * w;
                side.box('#8b4a2b', [x, 0.37, z], [w - 0.025, 0.411, 0.042]);
                side.box('#492d22', [x, 0.37, z + 0.023], [w - 0.108, 0.325, 0.012]);
                side.box('#18505a', [x, 0.37, z + 0.029], [w - 0.135, 0.294, 0.015]);
                for (const s of [-1, 1]) {
                    side.box(copper, [x, 0.37 + s * 0.137, z + 0.038], [w - 0.16, 0.008, 0.006]);
                    side.box(copper, [x + s * (w / 2 - 0.08), 0.37, z + 0.038], [0.008, 0.28, 0.006]);
                }
                side.box(gold, [x, 0.37, z + 0.04], [0.066, 0.066, 0.012], [0, 0, Math.PI / 4]);
            }
            side.box('#994625', [0, sea + 0.019, front - 0.099], [length + 0.25, 0.064, 0.123]);
            side.box(gold, [0, sea + 0.051, front - 0.14], [length + 0.23, 0.01, 0.019]);
            for (let j = 1; j < n * 8; j++) {
                const x = (j / (n * 8) - 0.5) * (length - 0.2);
                side.box(copper, [x, sea + 0.052, front - 0.098], [0.009, 0.005, j % 4 ? 0.023 : 0.058]);
            }
            if (long) for (const s of [-1, 1]) {
                const x = s * (length / 2 + 0.095);
                side.pole(copper, [x, sea + 0.036, front - 0.135], 0.101, 0.037, 1, 16);
                side.pole(gold, [x, sea + 0.062, front - 0.135], 0.073, 0.017, 0.86, 16);
            }
        });
    }
}

export function heading(v: Vector3) {
    return Math.atan2(-v.z, v.x);
}
