import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { XYZ } from '../world/batch';

// Local -Z is forward. One rig per vehicle, driven by the world canvas.
export function buildRay() {
    const mat = (c: number, s = 12, sp = 0x272537) =>
        new T.MeshPhongMaterial({ color: c, shininess: s, specular: sp, side: T.DoubleSide });
    const unlit = (c: number) => new T.MeshBasicMaterial({ color: c, side: T.DoubleSide });
    const ivory = mat(0xf4e5cc, 35, 0x6b6256),
        pearl = mat(0xfff3dd, 38),
        gray = mat(0x49515c, 27),
        dark = mat(0x161d27, 42),
        solid = mat(0x252633, 16),
        black = mat(0x101722, 12, 0x080c12),
        rubber = mat(0x202330, 8, 0x08080a),
        metal = mat(0x94949a, 45),
        copper = mat(0xd28a3a, 40),
        gold = unlit(0xff9829),
        glow = unlit(0xffec9f),
        optic = mat(0x162638, 65, 0x636c8a);
    const put = <O extends T.Object3D>(parent: T.Object3D, obj: O, x = 0, y = 0, z = 0) => {
        obj.position.set(x, y, z);
        parent.add(obj);
        return obj;
    };
    const add = (par: T.Object3D, g: T.BufferGeometry, m: T.Material, ...p: XYZ | []) =>
        put(par, new T.Mesh(g, m), ...p);
    const group = (par: T.Group, ...p: XYZ | []) => put(par, new T.Group(), ...p);
    const rig = new T.Group(),
        body = group(rig),
        wheels: { mount: T.Group; u: T.Group; end: number }[] = [];
    const cyl = (p: T.Group, r: number, h: number, m: T.Material, x: number, y: number, z: number, n = 20) =>
        add(p, new T.CylinderGeometry(r, r, h, n), m, x, y, z);
    const bar = (p: T.Group, a: XYZ, b: XYZ, r: number, m: T.Material) => {
        let v = new T.Vector3(...a),
            w = new T.Vector3(...b),
            o = cyl(p, r, v.distanceTo(w), m, ...v.clone().lerp(w, 0.5).toArray(), 12);
        o.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), w.sub(v).normalize());
        return o;
    };
    function line(p: T.Group, pts: XYZ[], r: number, m: T.Material, closed = false) {
        const path = new T.CatmullRomCurve3(
            pts.map((x) => new T.Vector3(...x)),
            closed
        );
        return add(p, new T.TubeGeometry(path, Math.max(12, pts.length * 2), r, 5, closed), m);
    }
    function rounded(
        p: T.Group,
        w: number,
        h: number,
        d: number,
        r: number,
        m: T.Material,
        x: number,
        y: number,
        z: number
    ) {
        let geo = new T.BoxGeometry(w, h, d, 4, 4, 4),
            a = geo.attributes.position,
            n = geo.attributes.normal;
        for (let i = 0; i < a.count; i++) {
            const v = new T.Vector3().fromBufferAttribute(a, i),
                c = v.clone();
            (['x', 'y', 'z'] as const).forEach((k, j) => {
                const b = [w, h, d][j] / 2 - r;
                c[k] = Math.min(b, Math.max(-b, c[k]));
            });
            const dir = v.clone().sub(c).normalize();
            v.copy(c).addScaledVector(dir, r);
            a.setXYZ(i, v.x, v.y, v.z);
            n.setXYZ(i, dir.x, dir.y, dir.z);
        }
        return add(p, geo, m, x, y, z);
    }
    // Distinct warm rim and cool skylight across the satin shell and wheel treads.
    const grade = new T.Vector3(0.88, 0.42, 0.12);
    for (const m of [ivory, pearl, black, rubber, metal, dark, copper, gray, optic]) {
        m.onBeforeCompile = (shader) => {
            shader.uniforms.inkLight = { value: grade };
            shader.fragmentShader =
                'uniform vec3 inkLight;\n' +
                shader.fragmentShader.replace(
                    '#include <opaque_fragment>',
                    'float fres=pow(1.0-clamp(dot(normalize(vViewPosition),normal),0.0,1.0),2.25);\n' +
                        'float sun=clamp(dot(normal,normalize(vec3(-1.,.64,-.32))),0.,1.);\n' +
                        'float pp=pow(clamp(dot(normal,normalize(vec3(-.83,.46,.6))),0.,1.),9.);\n' +
                        'outgoingLight+=inkLight*(fres*(.11+1.7*sun)+.095*pp)+vec3(.05,.078,.13)*fres*max(normal.x,0.0);\n' +
                        '#include <opaque_fragment>'
                );
        };
    }
    rubber.color.setHex(0x343641);
    black.color.setHex(0x151721);
    ivory.color.setHex(0xe7decd);
    function halo(fill: string, stop: number) {
        const b = document.createElement('canvas');
        b.width = b.height = 128;
        const ct = b.getContext('2d')!;
        const g = ct.createRadialGradient(64, 64, 0, 64, 64, 64);
        for (const [k, v] of [
            [0, 1],
            [0.28, stop],
            [0.62, stop * 0.36],
            [1, 0],
        ])
            g.addColorStop(k, 'rgba(' + fill + ',' + v + ')');
        ct.fillStyle = g;
        ct.fillRect(0, 0, 128, 128);
        const t = new T.CanvasTexture(b);
        t.colorSpace = T.SRGBColorSpace;
        return t;
    }
    const shad = halo('25,19,35', 0.94);
    function shade(p: T.Group, x: number, z: number, a: number, b: number, opacity: number, y = 0) {
        let s = add(
            p,
            new T.PlaneGeometry(a, b),
            new T.MeshBasicMaterial({ map: shad, transparent: true, opacity, depthWrite: false }),
            x,
            y,
            z
        );
        s.rotation.x = -Math.PI / 2;
        return s;
    }
    shade(rig, 0, 0, 2.9, 3.1, 0.78, 0.036);
    rounded(body, 0.88, 0.28, 1.57, 0.1, black, 0, 0.425, 0);
    rounded(body, 0.99, 0.25, 1.66, 0.1, gray, 0, 0.49, 0);
    rounded(body, 0.85, 0.21, 1.71, 0.07, dark, 0, 0.46, 0);
    rounded(body, 0.51, 0.155, 1.76, 0.04, rubber, 0, 0.437, 0);
    for (let j = -3; j <= 3; j++) rounded(body, 0.018, 0.1, 0.038, 0.006, black, j * 0.057, 0.435, 0.877);
    for (const d of [-1, 1]) {
        for (const end of [-1, 1]) {
            const xx = 0.72 * d,
                zz = end * 0.632;
            const mount = group(rig, xx, 0.316, zz),
                u = group(mount);
            wheels.push({ mount, u, end });
            shade(rig, xx, zz, 0.61, 0.96, 0.94, 0.004);
            const axial = (r: number, h: number, m: T.Material, x: number) => {
                const q = cyl(u, r, h, m, x, 0, 0, 24);
                q.rotation.z = Math.PI / 2;
                return q;
            };
            axial(0.303, 0.231, black, 0);
            for (const side of [-1, 1]) {
                const ring = add(u, new T.TorusGeometry(0.243, 0.058, 9, 32), rubber, 0.084 * side, 0, 0);
                ring.rotation.y = Math.PI / 2;
                axial(0.206, 0.03, black, side * 0.138);
                axial(0.176, 0.03, metal, side * 0.15);
                axial(0.155, 0.032, solid, side * 0.154);
                axial(0.114, 0.035, copper, side * 0.16);
                axial(0.081, 0.035, gray, side * 0.166);
                axial(0.049, 0.04, dark, side * 0.17);
            }
            const pos = new T.Object3D(),
                tread = new T.InstancedMesh(new T.BoxGeometry(0.086, 0.038, 0.065), rubber, 78);
            for (let j = 0; j < 26; j++)
                for (let k = -1; k <= 1; k++) {
                    const a = (2 * Math.PI * (j + 0.24 * (k === 0 ? 0 : 1))) / 26;
                    pos.position.set(0.085 * k, 0.301 * Math.cos(a), 0.301 * Math.sin(a));
                    pos.rotation.set(a, k * 0.28, -k * 0.18);
                    pos.updateMatrix();
                    tread.setMatrixAt(j * 3 + k + 1, pos.matrix);
                }
            u.add(tread);
            bar(body, [d * 0.225, 0.295, zz], [d * 0.712, 0.318, zz], 0.056, gray);
            bar(body, [d * 0.23, 0.54, zz], [d * 0.68, 0.337, zz], 0.035, dark);
            bar(body, [d * 0.53, 0.315, zz + 0.09 * end], [d * 0.415, 0.61, zz + 0.09 * end], 0.031, metal);
            const pts: XYZ[] = [];
            for (let k = 0; k <= 65; k++) {
                let f = k / 65,
                    t = f * 11 * Math.PI;
                pts.push([
                    d * (0.53 - 0.105 * f) + 0.053 * Math.cos(t),
                    0.325 + 0.244 * f,
                    zz + 0.09 * end + 0.05 * Math.sin(t),
                ]);
            }
            line(body, pts, 0.013, copper);
        }
        rounded(body, 0.13, 0.21, 0.56, 0.05, gray, d * 0.513, 0.518, 0);
        rounded(body, 0.055, 0.103, 0.4, 0.022, copper, d * 0.586, 0.534, 0);
    }
    // Smooth cross sections of the tapered composite body.
    function shell(rows: number[][], m: T.Material, power = 0.78) {
        const verts = [],
            indices = [],
            segments = 64;
        const pow = (x: number) => Math.sign(x) * Math.pow(Math.abs(x), power);
        const contour = (row: number[], a: number): XYZ => {
            const [z, w, mid, rise, fall] = row;
            return [w * pow(Math.cos(a)), mid + (Math.sin(a) > 0 ? rise : fall) * pow(Math.sin(a)), z];
        };
        for (let j = 0; j < rows.length; j++)
            for (let i = 0; i < segments; i++) {
                verts.push(...contour(rows[j], (i / segments) * 2 * Math.PI));
                if (j === 0) continue;
                const a = (j - 1) * segments + i,
                    b = (j - 1) * segments + ((i + 1) % segments);
                indices.push(a, b, a + segments, b, b + segments, a + segments);
            }
        for (let i = 1, n = (rows.length - 1) * segments; i < segments - 1; i++)
            indices.push(0, i + 1, i, n, n + i, n + i + 1);
        const geo = new T.BufferGeometry();
        geo.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
        geo.setIndex(indices);
        geo.computeVertexNormals();
        add(body, geo, m);
        return (row: number[]) => Array.from({ length: 64 }, (_, i) => contour(row, (i / 64) * Math.PI * 2));
    }
    const hull = [
        [-0.988, 0.39, 0.716, 0.067, 0.065],
        [-0.933, 0.614, 0.739, 0.104, 0.142],
        [-0.76, 0.7, 0.754, 0.168, 0.193],
        [-0.47, 0.725, 0.772, 0.212, 0.208],
        [0, 0.695, 0.797, 0.238, 0.241],
        [0.42, 0.706, 0.8, 0.222, 0.215],
        [0.714, 0.742, 0.786, 0.179, 0.201],
        [0.875, 0.696, 0.783, 0.148, 0.18],
        [0.959, 0.598, 0.786, 0.096, 0.134],
    ];
    const outline = shell(hull, ivory, 0.97);
    for (const side of [-1, 1]) {
        line(
            body,
            hull.map(([z, w, h]) => [side * w, h - 0.018, z]),
            0.009,
            gray
        );
        line(
            body,
            hull.map(([z, w, h, u]) => [side * w * 0.589, h + u * 0.821, z]),
            0.0047,
            gray
        );
        line(
            body,
            hull.slice(1, -1).map(([z, w, h, u]) => [side * w * 0.62, h + u * 0.8, z]),
            0.008,
            pearl
        );
        line(
            body,
            [
                [-0.88, 0.57],
                [-0.72, 0.6],
                [0, 0.605],
                [0.68, 0.61],
                [0.895, 0.637],
            ].map(([z, y]) => [side * 0.445, y, z]),
            0.03,
            solid
        );
        const grille = rounded(body, 0.115, 0.023, 0.316, 0.011, gray, side * 0.456, 0.975, -0.16);
        grille.rotation.z = -side * 0.28;
        grille.rotation.x = -0.078;
        for (let j = 0; j < 5; j++) {
            const slat = rounded(
                body,
                0.087,
                0.012,
                0.013,
                0.004,
                black,
                side * 0.456,
                0.981 + 0.004 * j,
                -0.257 + j * 0.047
            );
            slat.rotation.z = -side * 0.28;
        }
        line(
            body,
            [
                [-0.71, 0.54, 0.9],
                [-0.47, 0.554, 0.925],
                [0, 0.52, 0.956],
                [0.42, 0.534, 0.947],
                [0.7, 0.554, 0.905],
                [0.88, 0.533, 0.878],
            ].map(([z, x, y]) => [side * x, y, z]),
            0.008,
            copper
        );
    }
    line(body, outline(hull[8]), 0.015, copper, true);
    const last = [0.99, 0.548, 0.769, 0.103, 0.099];
    const visor = shell(
        [[0.946, 0.622, 0.77, 0.123, 0.127], [0.977, 0.599, 0.77, 0.118, 0.115], last],
        dark,
        0.96
    );
    line(body, visor([0.984, 0.59, 0.768, 0.11, 0.115]), 0.011, black, true);
    const led = (xs: XYZ[]) => {
        line(body, xs, 0.016, gold);
        line(
            body,
            xs.map(([x, y, z]) => [x, y, z + 0.01]),
            0.0065,
            glow
        );
    };
    led([
        [-0.456, 0.748, 0.998],
        [0, 0.748, 1],
        [0.456, 0.748, 0.998],
    ]);
    led(
        Array.from({ length: 25 }, (_, i) => [
            -0.127 * Math.cos((i * Math.PI) / 24),
            0.748 + 0.102 * Math.sin((i * Math.PI) / 24),
            1,
        ])
    );
    const lamp = new T.Sprite(
        new T.SpriteMaterial({
            map: halo('255,78,4', 0.79),
            transparent: true,
            opacity: 0.8,
            depthWrite: false,
            blending: T.AdditiveBlending,
        })
    );
    lamp.scale.set(1.18, 0.46, 1);
    put(body, lamp, 0, 0.778, 1.04);
    const accent = unlit(0xeee3c9);
    const badge = [
        [
            [-0.108, 0],
            [-0.108, 0.062],
            [-0.084, 0.062],
            [-0.066, 0.055],
            [-0.069, 0.035],
            [-0.1, 0.03],
            [-0.083, 0.03],
            [-0.059, 0],
        ],
        [
            [-0.032, 0],
            [-0.005, 0.062],
            [0.025, 0],
        ],
        [
            [-0.022, 0.021],
            [0.015, 0.021],
        ],
        [
            [0.044, 0.062],
            [0.072, 0.033],
            [0.103, 0.062],
        ],
        [
            [0.072, 0.033],
            [0.072, 0],
        ],
    ];
    rounded(body, 0.33, 0.108, 0.05, 0.02, black, 0, 0.435, 0.903);
    for (const path of badge)
        for (let i = 1; i < path.length; i++) {
            const conv = ([x, y]: number[]): XYZ => [x, 0.405 + y, 0.931];
            bar(body, conv(path[i - 1]), conv(path[i]), 0.004, accent);
        }
    // Recessed blue sensor cowl, two daylight running lights and a low skid plate.
    // The stepped silhouette and the V inlay also read from a steep chase camera.
    const cold = unlit(0xe0fbff),
        cyan = unlit(0x65dbff),
        stopLight = unlit(0xff5036);
    const nose = mat(0x193543, 48, 0x446373);
    shell(
        [
            [-1.083, 0.428, 0.691, 0.107, 0.127],
            [-1.061, 0.524, 0.703, 0.129, 0.153],
            [-0.992, 0.597, 0.731, 0.146, 0.172],
            [-0.877, 0.58, 0.782, 0.131, 0.159],
            [-0.685, 0.49, 0.863, 0.11, 0.125],
            [-0.47, 0.35, 0.935, 0.081, 0.09],
            [-0.398, 0.25, 0.965, 0.043, 0.047],
        ],
        nose,
        0.62
    );
    rounded(body, 0.984, 0.189, 0.082, 0.04, optic, 0, 0.718, -1.069);
    rounded(body, 0.832, 0.105, 0.162, 0.034, solid, 0, 0.479, -1.011);
    rounded(body, 0.565, 0.065, 0.07, 0.022, metal, 0, 0.44, -1.036);
    for (let i = -3; i <= 3; i++) rounded(body, 0.021, 0.056, 0.028, 0.006, black, i * 0.068, 0.486, -1.094);
    for (const s of [-1, 1]) {
        const x = s * 0.317;
        rounded(body, 0.277, 0.139, 0.049, 0.023, gray, x, 0.727, -1.112);
        rounded(body, 0.247, 0.105, 0.053, 0.021, black, x, 0.727, -1.12);
        rounded(body, 0.211, 0.06, 0.029, 0.011, cyan, x, 0.735, -1.144);
        rounded(body, 0.188, 0.037, 0.03, 0.01, cold, x, 0.737, -1.15);
        rounded(body, 0.041, 0.095, 0.024, 0.009, cold, s * 0.41, 0.708, -1.151);
        rounded(body, 0.045, 0.026, 0.036, 0.009, gold, s * 0.482, 0.722, -1.096);
        bar(body, [s * 0.313, 0.529, -1.05], [s * 0.5, 0.605, -1.036], 0.031, copper);
        line(
            body,
            [
                [0, 0.92, -0.887],
                [s * 0.17, 0.967, -0.747],
                [s * 0.298, 1.002, -0.576],
            ],
            0.015,
            cyan
        );
        line(
            body,
            [
                [0, 0.944, -0.807],
                [s * 0.121, 0.98, -0.708],
                [s * 0.179, 1.012, -0.598],
            ],
            0.009,
            metal
        );
        // Rear position lights sit outside the amber sunrise signature.
        rounded(body, 0.077, 0.06, 0.044, 0.016, stopLight, 0.55 * s, 0.764, 0.979);
        rounded(body, 0.134, 0.061, 0.05, 0.018, dark, s * 0.412, 0.531, 0.909);
        rounded(body, 0.095, 0.024, 0.013, 0.005, stopLight, s * 0.412, 0.539, 0.938);
    }
    for (const [radius, z, material] of [
        [0.083, -1.116, metal],
        [0.065, -1.137, black],
        [0.039, -1.152, cyan],
        [0.028, -1.167, optic],
    ] as const) {
        const lens = cyl(body, radius, 0.028, material, 0, 0.725, z, 24);
        lens.rotation.x = Math.PI / 2;
    }
    rounded(body, 0.3, 0.045, 0.259, 0.02, gray, 0, 1.032, -0.055);
    cyl(body, 0.12, 0.035, black, 0, 1.066, -0.055);
    cyl(body, 0.109, 0.126, optic, 0, 1.141, -0.055);
    cyl(body, 0.113, 0.012, copper, 0, 1.09, -0.055);
    cyl(body, 0.114, 0.022, metal, 0, 1.211, -0.055);
    cyl(body, 0.099, 0.012, gray, 0, 1.227, -0.055);
    // Consolidate stationary sub-parts per material while leaving wheel joints free.
    function batch(group: T.Group) {
        const buckets = new Map<T.Material, T.BufferGeometry[]>();
        for (const mesh of [...group.children]) {
            if (!(mesh instanceof T.Mesh) || mesh instanceof T.InstancedMesh) continue;
            const geometry = mesh.geometry as T.BufferGeometry;
            mesh.updateMatrix();
            geometry.applyMatrix4(mesh.matrix);
            geometry.deleteAttribute('uv');
            if (!buckets.has(mesh.material)) buckets.set(mesh.material, []);
            buckets.get(mesh.material)!.push(geometry);
            group.remove(mesh);
        }
        buckets.forEach((parts, material) => {
            const merged = mergeGeometries(parts);
            const mesh = new T.Mesh(merged, material);
            mesh.castShadow = !material.transparent;
            group.add(mesh);
            parts.forEach((part) => part.dispose());
        });
    }
    batch(body);
    wheels.forEach((w) => batch(w.u));
    rig.traverse((obj) => {
        if (obj instanceof T.Mesh && !obj.material.transparent) obj.userData.bayHit = 'halt';
    });
    const dispose = () => {
        rig.traverse((obj) => {
            if (obj instanceof T.Mesh || obj instanceof T.Sprite) {
                if (obj instanceof T.InstancedMesh) obj.dispose();
                if (obj instanceof T.Mesh) obj.geometry.dispose();
                obj.material.map?.dispose();
                obj.material.dispose();
            }
        });
    };
    return { rig, body, wheels, lamp, dispose };
}
