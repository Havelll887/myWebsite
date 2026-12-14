import {
    CatmullRomCurve3, Color, DataTexture, DodecahedronGeometry, Float32BufferAttribute,
    LinearFilter, MathUtils, PlaneGeometry, Vector3,
} from 'three';
import { type Kit, strip, cream, tau } from './kit';
import { bank, halfX, halfZ, along, rail, viaduct, direct, bypass } from './plan';

const { sin, cos, hypot } = Math;
const smooth = MathUtils.smoothstep;
export const beacon = [2.56, 1.28] as const;

function west(z: number) {
    return -0.41 + 1.52 * smooth(z, -2.25, -1.04) - 0.22 * smooth(z, -1.03, -0.39)
        + 1.04 * smooth(z, -0.4, 0.97) + 0.12 * sin(5.7 * z) * smooth(z, 0.6, 1.75);
}
function east(x: number) {
    return -2.23 + 0.76 * smooth(x, 0.07, 1.86) + 1.12 * smooth(x, 2.3, 3.32)
        + 0.22 * smooth(x, 3.21, 4.34);
}

function terrain(x: number, z: number) {
    const ridge = (u: number, v: number, w: number, h: number) =>
        Math.max(0, 1 - hypot(x - u, z - v) / w) * h;
    const y = Math.max(ridge(-3.56, -1.39, 1.49, 1.08), ridge(-2.66, -1.78, 1.12, 0.76),
        ridge(-4.23, -0.96, 0.96, 0.69), ridge(-1.92, -2.07, 0.94, 0.38),
        ridge(4.13, -2.24, 0.76, 0.44), ridge(2.39, -2.35, 0.63, 0.24));
    const relief = 0.078 * sin(x * 11 - z * 4) * cos(z * 9 + x * 2) + 0.032 * sin(z * 27 + x * 7);
    return bank + Math.max(0, y + relief * smooth(y, 0, 0.24))
        * (1 - smooth(z, -0.84, -0.22));
}

// x/z are measured on the table. The bends use the same shoreline samples as
// the quay, so the masonry, shallow water and trees meet without a heightmap.
export function land(kit: Kit, right: boolean) {
    const g = right ? new PlaneGeometry(1, 1, 42, 14) : new PlaneGeometry(1, 1, 52, 54);
    const pos = g.getAttribute('position'), uv = g.getAttribute('uv'), colors: number[] = [];
    const c = new Color(), moss = new Color('#548561'), pine = new Color('#165849');
    const rock = new Color('#8b9080');
    for (let i = 0; i < pos.count; i++) {
        const a = uv.getX(i), b = uv.getY(i);
        const z0 = halfZ * (1 - 2 * b);
        // Most of the relief is on the western ridge. Spend fewer vertices on the plain.
        const x = right ? 0.07 + (halfX - 0.07) * a : a < 0.81
            ? -halfX + a * 3.79 : -1.27 + ((a - 0.81) / 0.19) * (west(z0) + 1.27);
        const z = right ? -halfZ + (1 - b) * (east(x) + halfZ) : z0;
        const h = terrain(x, z);
        pos.setXYZ(i, x, h, z);
        uv.setXY(i, x / 9 + 0.5, z / 4.8 + 0.5);
        c.copy(moss).lerp(pine, smooth(h, bank, 0.29)).lerp(rock, smooth(h, 0.56, 0.96));
        c.multiplyScalar(0.84 + kit.random() * 0.25);
        colors.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    g.computeVertexNormals();
    const quay = new CatmullRomCurve3(Array.from({ length: 65 }, (_, i) => {
        const x = 0.07 + (halfX - 0.07) * i / 64, z = -halfZ + 2 * halfZ * i / 64;
        return right ? new Vector3(x, bank, east(x)) : new Vector3(west(z), bank, z);
    }));
    const s = right ? -1 : 1;
    strip(kit.model, '#a58c6c', quay, 0, 0, right ? 0.005 : -0.067, 0.072 * s, 100);
    strip(kit.model, '#cbb89a', quay, 0.105, s * 0.052, 0.004, 0, 100);
    strip(kit.model, cream, quay, 0.024, s * 0.008, 0.009, 0, 100);
    for (let i = 1; i < 21; i++) {
        const p = along(quay, i / 21, s * 0.058);
        if (Math.abs(p.z + 0.3 + 0.18 * p.x) > 0.15) kit.lamp(p.toArray(), 0.087);
    }
    // Close the edges of the cutaway at the wooden frame, including the hills.
    const n = g.parameters.widthSegments, m = g.parameters.heightSegments;
    for (const [start, count, step] of [[0, n, 1], [right ? n : 0, m, n + 1], [m * (n + 1), n, 1]]) {
        if (right && start === m * (n + 1)) continue;
        const skirt = new PlaneGeometry(1, 1, count, 1);
        for (let i = 0; i <= count; i++) {
            const k = start + i * step;
            skirt.attributes.position.setXYZ(i, pos.getX(k), pos.getY(k), pos.getZ(k));
            skirt.attributes.position.setXYZ(i + count + 1, pos.getX(k), -0.008, pos.getZ(k));
        }
        skirt.computeVertexNormals();
        kit.model.add(skirt, '#365749', [0, 0, 0], [1, 1, 1]);
        skirt.dispose();
    }
    return g;
}

export function seaBed() {
    const g = new PlaneGeometry(halfX + 0.48, halfZ * 2, 54, 36)
        .rotateX(-Math.PI / 2).translate((halfX - 0.48) / 2, 0, 0);
    const p = g.attributes.position, colors: number[] = [];
    const shallows = new Color('#31adab'), deep = new Color('#104772'), c = new Color();
    for (let i = 0; i < p.count; i++) {
        const x = p.getX(i), z = p.getZ(i);
        const dist = Math.min(x - west(z), z - east(x), hypot(x - beacon[0], z - beacon[1]) - 0.32);
        c.copy(shallows).lerp(deep, smooth(dist, -0.05, 0.74));
        c.multiplyScalar(0.48 + 0.52 * smooth(Math.abs(z + 0.19 + 0.18 * x), 0, 0.25));
        colors.push(c.r, c.g, c.b);
    }
    g.setAttribute('color', new Float32BufferAttribute(colors, 3));
    return g;
}

export function plant(kit: Kit) {
    const stone = new DodecahedronGeometry(1);
    const palette = ['#104b43', '#1c6753', '#679846', '#387858', '#a2ae4d', '#ee8788'];
    const noTrees = [rail, viaduct, direct, bypass].flatMap(path => path.getSpacedPoints(100));
    function tree(x: number, z: number, high: boolean) {
        const y = terrain(x, z), size = (0.085 + kit.random() * 0.15) * (high ? 1.2 : 1);
        const dark = high || kit.random() < 0.4;
        const color = palette[Math.floor(kit.random() * (dark ? 4 : 6))];
        kit.model.pole('#624131', [x, y + size * 0.09, z], size * 0.061, size * 0.68, 0.7, 4);
        if (dark) {
            kit.model.pole(color, [x, y + size * 0.49, z], size * 0.36, size * 0.61, 0, 6);
            kit.model.pole(color, [x, y + size * 0.79, z], size * 0.279, size * 0.64, 0, 6);
        } else {
            kit.model.add(stone, color, [x, y + size * 0.55, z], [size * 0.41, size * 0.49, size * 0.41]);
        }
        kit.shadows.push([x, z, size * 0.72]);
    }
    // Plant in groves, leaving sight lines open to the two roads and the harbour.
    const groves = [
        [-4.24, -2.15, -1.53, -0.71, 335], [-4.22, -0.74, -3.31, 1.17, 54],
        [-4.21, 1.24, -2.54, 2.13, 70], [-2.63, 1.49, 0.77, 2.13, 115],
        [-2.86, 0.05, -1.46, 1.25, 70], [-1.43, 0.38, -0.42, 1.18, 38],
        [-1.27, -2.13, 0.92, -0.7, 80], [0.08, -0.25, 1.84, 2.17, 127],
        [0.8, -2.15, 4.21, -0.32, 141],
    ];
    for (const [x0, z0, x1, z1, n] of groves) {
        for (let i = 0; i < n; i++) {
            const x = x0 + kit.random() * (x1 - x0), z = z0 + kit.random() * (z1 - z0);
            if (x > west(z) - 0.17 && (x < 0.36 || z > east(x) - 0.15)) continue;
            if (noTrees.some(p => (x - p.x) ** 2 + (z - p.z) ** 2 < 0.032)) continue;
            if (kit.shadows.some(([cx, cz, r]) => (x - cx) ** 2 + (z - cz) ** 2 < (r * 0.73) ** 2)) continue;
            tree(x, z, terrain(x, z) > 0.125);
        }
    }
    const [bx, bz] = beacon;
    for (let i = 0; i < 52; i++) {
        const a = tau * kit.random(), d = i < 40 ? kit.random() * 0.4 : 0.4 + kit.random() * 0.23;
        const r = (0.095 + kit.random() * 0.1) * (1 - d);
        const x = bx + cos(a) * d, z = bz + sin(a) * d * 0.74;
        kit.model.add(stone, i % 3 ? '#7b817c' : '#bbac8f', [x, 0, z], [r * 1.23, r, r], [a, 0, a]);
        if (i % 5 === 0 && d < 0.37 && d > 0.18) tree(x, z, false);
    }
    stone.dispose();
}

// A single baked contact mask remains visible even with the cabin's broad sun shadow.
export function occlusion(kit: Kit) {
    const w = 576, h = 308, pixels = new Uint8Array(w * h * 4).fill(255);
    for (const [x, z, r] of kit.shadows) {
        const cx = (x / 9 + 0.5) * w, cy = (z / 4.8 + 0.5) * h, radius = r * w / 9;
        for (let i = Math.max(0, Math.floor(cx - radius)); i <= cx + radius && i < w; i++)
            for (let j = Math.max(0, Math.floor(cy - radius)); j <= cy + radius && j < h; j++) {
                const d = hypot(i - cx, j - cy) / radius, index = (j * w + i) * 4;
                const v = pixels[index] * (0.38 + 0.62 * smooth(d, 0.25, 1));
                pixels[index] = pixels[index + 1] = pixels[index + 2] = v;
            }
    }
    const texture = new DataTexture(pixels, w, h);
    texture.magFilter = texture.minFilter = LinearFilter;
    texture.needsUpdate = true;
    return texture;
}
