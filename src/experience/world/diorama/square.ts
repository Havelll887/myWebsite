import {
    BoxGeometry, Color, InstancedMesh, MathUtils, MeshLambertMaterial, Object3D, Sphere, Vector3,
} from 'three';
import { incident } from './plan';

// Three miniature figures share one draw call. All poses are functions of the
// drill clock, including the short shove and the walk back to the patrol car.
export function squareScene() {
    const people = new InstancedMesh(new BoxGeometry(), new MeshLambertMaterial(), 48);
    people.position.set(...incident);
    people.boundingSphere = new Sphere(new Vector3(0, 0.1, 0), 0.56);
    const part = new Object3D(), color = new Color();
    const up = new Vector3(0, 1, 0), direction = new Vector3();
    const skin = '#f6b782', shoes = '#192335', uniform = '#23487a';
    let count = 0;
    function put(tint: string) {
        part.updateMatrix();
        people.setMatrixAt(count, part.matrix);
        people.setColorAt(count++, color.set(tint));
    }
    function box(tint: string, x: number, y: number, z: number, w: number, h: number, d: number) {
        part.position.set(x, y, z);
        part.scale.set(w, h, d);
        part.quaternion.identity();
        put(tint);
    }
    function limb(tint: string, x: number, y: number, z: number, dx: number, dy: number, dz: number, w: number) {
        direction.set(dx, dy, dz);
        part.position.set(x + dx / 2, y + dy / 2, z + dz / 2);
        part.scale.set(w, direction.length() + 0.006, w);
        part.quaternion.setFromUnitVectors(up, direction.normalize());
        put(tint);
    }

    function figure(x: number, z: number, face: number, coat: string, stride: number,
        gesture: number, reach: number, lean: number) {
        const officer = face === 0, shoulder = x + lean;
        const pants = officer ? '#182d51' : '#24374a';
        limb(coat, x, 0.083, z, lean, 0.069, 0, 0.056);
        box(skin, shoulder, 0.18, z, 0.044, 0.048, 0.044);
        box(officer ? '#17335b' : '#342928', shoulder, 0.203, z, 0.05, 0.019, 0.05);
        if (officer) {
            box(pants, x, 0.093, z, 0.061, 0.013, 0.061);
            box('#192d44', x, 0.198, z + 0.017, 0.054, 0.007, 0.051);
            box('#a0e8ff', x, 0.131, z + 0.03, 0.052, 0.009, 0.005);
        }
        for (const s of [-1, 1]) {
            const step = s * stride, footZ = z + 0.017 * s;
            const lift = 0.012 * Math.abs(step);
            limb(pants, x, 0.084, footZ, step * 0.03, lift - 0.067, 0, 0.023);
            box(shoes, x + 0.03 * step + face * 0.007, 0.011 + lift, footZ, 0.034, 0.018, 0.024);
            const raise = gesture * (s > 0 || officer ? 1 : 0.46);
            const side = officer ? s : face;
            const elbow = side * (0.028 * raise + 0.044 * reach) - 0.014 * step;
            const drop = -0.044 + 0.032 * raise + 0.043 * reach;
            const forearm = side * (0.005 + 0.027 * raise + 0.04 * reach);
            const dy = -0.039 + 0.075 * raise + 0.04 * reach;
            const armZ = z + s * 0.035;
            limb(coat, shoulder, 0.148, armZ, elbow, drop, 0, 0.019);
            limb(skin, shoulder + elbow, 0.148 + drop, armZ, forearm, dy, 0, 0.017);
        }
    }

    function update(t: number) {
        count = 0;
        const ramp = (a: number, b: number) => MathUtils.smoothstep(t, a, b);
        const close = ramp(1, 4) - ramp(18, 21);
        const argue = ramp(3.8, 4.4) - ramp(5.7, 6);
        const push = ramp(6, 6.42) - ramp(6.48, 7.2);
        const recoil = ramp(6.38, 6.93) - ramp(17.5, 20.5);
        const walk = Math.sin(10 * t) * Math.sin(Math.PI * close);
        figure(-0.202 + close * 0.117 + push * 0.043, 0, 1, '#ff8438', walk,
            argue * (0.78 + 0.22 * Math.sin(t * 9)), push, 0.016 * push);
        figure(0.202 - close * 0.117 + recoil * 0.068, 0, -1, '#f7e7c0', -walk,
            argue * (0.66 + 0.31 * Math.cos(t * 10)), 0, 0.022 * push);
        const approach = ramp(16, 18) - ramp(21, 22.9);
        if (approach > 0) figure(-0.366 * (1 - approach), -0.154 + 0.1 * approach, 0, uniform,
            Math.sin(t * 14) * Math.sin(Math.PI * approach), ramp(17.6, 18.5) - ramp(20, 21), 0, 0);
        people.count = count;
        people.instanceMatrix.needsUpdate = true;
        people.instanceColor!.needsUpdate = true;
    }
    return { people, update };
}
