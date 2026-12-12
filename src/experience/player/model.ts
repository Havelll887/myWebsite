import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { createSilhouette } from '../world/occlusion';
import { Batch, type XYZ } from '../world/batch';

// Bake rigid details per joint. Local +Z is the visor, -Z the field pack.
export function buildRay() {
    const silhouette = createSilhouette();
    const rig = new T.Group();
    const enamel = new T.MeshPhongMaterial({
        vertexColors: true,
        shininess: 32,
        specular: 0x41404a,
        emissive: 0x151321,
    });
    const led = new T.MeshBasicMaterial({ vertexColors: true });
    const cream = '#ffefce',
        pearl = '#fff9e8',
        brass = '#f6ac40',
        navy = '#202d40',
        blue = '#246074',
        rubber = '#19212d',
        orange = '#f15522',
        yellow = '#ffad28',
        mint = '#81fff5';
    const geometries: T.BufferGeometry[] = [];
    function joint(parent: T.Group, at: XYZ) {
        const part = new T.Group();
        part.position.set(...at);
        parent.add(part);
        return part;
    }
    function mount(parent: T.Group, g: T.BufferGeometry, mat: T.Material) {
        const mesh = new T.Mesh(g, mat);
        mesh.castShadow = mat === enamel;
        mesh.userData.bayHit = 'halt';
        silhouette.outline(mesh);
        geometries.push(g);
        parent.add(mesh);
        return mesh;
    }
    function bake(parent: T.Group, build: (b: Batch) => void, material: T.Material = enamel) {
        const b = new Batch();
        build(b);
        return mount(parent, b.geometry(), material);
    }
    function round(b: Batch, c: string, p: XYZ, size: XYZ, r: number, rotation: XYZ = [0, 0, 0]) {
        const geo = new RoundedBoxGeometry(...size, r > 0.1 ? 6 : 3, r);
        b.add(geo, c, p, [1, 1, 1], rotation);
        geo.dispose();
    }
    const sphere = new T.SphereGeometry(1, 28, 16);
    const disk = new T.CylinderGeometry(1, 1, 1, 36);
    const body = joint(rig, [0, 0, 0]);
    const head = joint(body, [0, 1.065, 0.015]);
    const neck = joint(body, [0, 0.755, 0]);
    const scarf = joint(neck, [-0.17, 0, -0.18]);
    bake(body, (b) => {
        round(b, navy, [0, 0.44, 0], [0.42, 0.21, 0.36], 0.1);
        round(b, cream, [0, 0.58, 0], [0.52, 0.39, 0.45], 0.16);
        round(b, navy, [0, 0.586, 0.218], [0.217, 0.113, 0.036], 0.016);
        round(b, blue, [0, 0.535, -0.226], [0.414, 0.398, 0.22], 0.089);
        round(b, brass, [0, 0.553, -0.318], [0.337, 0.293, 0.052], 0.025);
        round(b, navy, [0, 0.551, -0.324], [0.315, 0.268, 0.06], 0.029);
        for (const side of [-1, 1]) {
            round(b, navy, [side * 0.164, 0.6, 0.174], [0.051, 0.24, 0.054], 0.021, [0, side * 0.43, 0]);
            round(b, brass, [side * 0.166, 0.573, 0.197], [0.057, 0.049, 0.028], 0.01, [0, side * 0.43, 0]);
        }
    });
    bake(
        body,
        (b) => {
            for (const x of [-0.056, 0, 0.056]) b.ellipsoid(mint, [x, 0.586, 0.238], [0.016, 0.016, 0.008]);
            const sunrise = new T.TorusGeometry(0.073, 0.013, 8, 24, Math.PI);
            b.add(sunrise, '#ffca54', [0, 0.55, -0.356], [1, 1, 1]);
            sunrise.dispose();
            b.box('#ffde88', [0, 0.545, -0.357], [0.236, 0.017, 0.015]);
            b.box('#ffbd42', [0, 0.51, -0.357], [0.139, 0.012, 0.015]);
        },
        led
    );
    bake(neck, (b) => {
        b.add(sphere, orange, [0, 0, 0], [0.323, 0.096, 0.298], [0, 0, 0.085]);
        b.add(sphere, yellow, [0, 0.039, 0], [0.33, 0.077, 0.292], [0, 0, -0.1]);
        b.add(sphere, orange, [-0.185, -0.005, -0.179], [0.104, 0.085, 0.093]);
    });
    bake(scarf, (b) => {
        round(b, orange, [-0.064, -0.06, -0.15], [0.128, 0.048, 0.35], 0.023, [-0.39, 0.43, 0]);
        round(b, yellow, [-0.155, -0.12, -0.274], [0.132, 0.052, 0.045], 0.018, [-0.39, 0.43, 0]);
    });
    bake(head, (b) => {
        round(b, cream, [0, 0, 0], [0.86, 0.618, 0.655], 0.26);
        round(b, pearl, [0, 0.01, 0.093], [0.888, 0.61, 0.565], 0.247);
        round(b, blue, [0, -0.016, 0.176], [0.828, 0.526, 0.477], 0.224);
        round(b, navy, [0, -0.014, 0.194], [0.804, 0.503, 0.472], 0.222);
        // Ear cups, two concentric gaskets and a bright enamel centre.
        for (const side of [-1, 1]) {
            for (const [c, x, r, w] of [
                [navy, 0.414, 0.152, 0.059],
                [brass, 0.45, 0.134, 0.051],
                [cream, 0.477, 0.107, 0.04],
                [blue, 0.498, 0.072, 0.012],
            ] as const)
                b.add(disk, c, [side * x, 0, 0.016], [r, w, r], [0, 0, Math.PI / 2]);
        }
        // Rear seam and vents make the heading readable from the chase view.
        for (const x of [-0.076, 0, 0.076]) round(b, blue, [x, -0.053, -0.328], [0.043, 0.089, 0.015], 0.007);
        b.branch(navy, [-0.213, 0.233, -0.065], [-0.308, 0.461, -0.09], 0.022, 0.76);
        b.add(sphere, brass, [-0.23, 0.273, -0.072], [0.055, 0.042, 0.055]);
        b.add(sphere, orange, [-0.311, 0.46, -0.09], [0.073, 0.073, 0.073]);
    });
    const screen = new T.MeshPhongMaterial({
        color: '#0a2033',
        emissive: '#06162b',
        shininess: 68,
        specular: 0x6899bc,
    });
    const face = mount(head, new RoundedBoxGeometry(0.773, 0.466, 0.414, 7, 0.202), screen);
    face.position.set(0, -0.014, 0.234);
    bake(
        head,
        (b) => {
            b.add(sphere, '#ffef84', [-0.313, 0.475, -0.078], [0.062, 0.062, 0.062]);
            for (const side of [-1, 1]) {
                b.add(sphere, mint, [side * 0.505, 0, 0.016], [0.01, 0.04, 0.04]);
                b.add(sphere, '#ff9e75', [side * 0.23, -0.07, 0.438], [0.045, 0.015, 0.009]);
            }
            const smile = new T.TorusGeometry(0.047, 0.009, 8, 18, Math.PI * 0.72);
            b.add(smile, mint, [0, -0.047, 0.443], [1, 1, 1], [0, 0, Math.PI * 1.14]);
            smile.dispose();
        },
        led
    );
    const eyes = joint(head, [0, 0.014, 0.442]);
    bake(
        eyes,
        (b) => {
            for (const side of [-1, 1]) {
                b.add(sphere, '#22dcd9', [side * 0.14, 0, 0], [0.048, 0.087, 0.016]);
                b.add(sphere, '#c6ffff', [side * 0.14, 0.01, 0.008], [0.037, 0.072, 0.014]);
                b.add(sphere, '#ffffff', [side * 0.14 - 0.009, 0.046, 0.02], [0.018, 0.019, 0.005]);
            }
        },
        led
    );
    const limbs = [-1, 1].map((side) => {
        const shoulder = joint(body, [side * 0.267, 0.641, 0]);
        const hip = joint(body, [side * 0.133, 0.39, 0]);
        const boot = joint(hip, [0, -0.26, 0]);
        bake(shoulder, (b) => {
            b.add(sphere, navy, [0, 0, 0], [0.092, 0.092, 0.092]);
            b.pole(blue, [0, -0.122, 0], 0.077, 0.196);
            round(b, pearl, [0, -0.165, 0], [0.19, 0.214, 0.2], 0.087);
            b.pole(brass, [0, -0.235, 0], 0.091, 0.039, 0.99, 26);
            b.add(sphere, navy, [0, -0.3, 0.02], [0.085, 0.091, 0.095]);
            b.add(sphere, blue, [-side * 0.043, -0.285, 0.087], [0.046, 0.056, 0.045]);
        });
        bake(hip, (b) => {
            b.pole(navy, [0, -0.122, 0], 0.077, 0.272);
            b.pole(blue, [0, -0.132, 0], 0.092, 0.073);
        });
        bake(boot, (b) => {
            round(b, rubber, [0, -0.084, 0.03], [0.246, 0.093, 0.338], 0.045);
            round(b, brass, [0, -0.05, 0.03], [0.25, 0.077, 0.342], 0.036);
            round(b, cream, [0, 0.018, 0.03], [0.247, 0.183, 0.331], 0.082);
            round(b, blue, [0, 0.037, -0.113], [0.153, 0.08, 0.06], 0.025);
        });
        return { side, shoulder, hip, boot };
    });
    sphere.dispose();
    disk.dispose();
    const shadowMaterial = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        vertexShader:
            'varying vec2 p; void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
            'varying vec2 p;void main(){gl_FragColor=vec4(.08,.04,.09,.51*(1.-smoothstep(.03,.49,length(p))));}',
    });
    const shadow = new T.Mesh(new T.PlaneGeometry(1.25, 0.94), shadowMaterial);
    shadow.rotation.x = -Math.PI / 2;
    rig.add(shadow);
    const strideRate = 4.65;
    const footfall = (distance: number) => Math.floor((distance * strideRate) / Math.PI + 0.5);
    let time = 0,
        pace = 0;
    function animate(dt: number, distance: number, speed: number) {
        time += dt;
        pace += (Math.min(1, speed / 3.5) - pace) * (1 - Math.exp(-dt * 15));
        const phase = distance * strideRate,
            stride = Math.sin(phase) * pace,
            breath = Math.sin(time * 2.5);
        body.position.y = 0.008 * (1 + breath) * (1 - pace) + 0.028 * Math.abs(stride);
        body.rotation.y = 0.105 * stride;
        head.rotation.set(
            -0.136 + 0.144 * pace + 0.032 * breath,
            -0.074 * stride + 0.105 * Math.sin(0.93 * time) * (1 - pace),
            0.043 * Math.sin(time * 1.72) - stride * 0.048
        );
        eyes.scale.y = 1 - 0.94 * Math.max(0, 1 - Math.abs((time % 4.6) - 3.6) * 8);
        scarf.rotation.x = 0.14 * Math.sin(time * 3.1) + 0.49 * pace;
        for (const { side, shoulder, hip, boot } of limbs) {
            const lift = pace * Math.max(0, side * Math.cos(phase));
            shoulder.rotation.set(0.62 * side * stride, 0, side * (0.256 + 0.048 * breath + 0.14 * pace));
            hip.rotation.x = -side * stride * 0.74;
            boot.position.y = -0.26 + 0.114 * lift;
            boot.rotation.x = -hip.rotation.x * 0.83 + 0.27 * lift;
        }
    }
    function dispose() {
        for (const resource of [...geometries, silhouette, enamel, led, screen, shadow.geometry, shadowMaterial])
            resource.dispose();
    }
    return { rig, animate, footfall, dispose };
}
