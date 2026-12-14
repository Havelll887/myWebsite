import {
    type CatmullRomCurve3, Color, InstancedMesh, Matrix4, Mesh, MeshBasicMaterial,
    type Material, RingGeometry, Float32BufferAttribute, Vector3, CylinderGeometry, DoubleSide, AdditiveBlending,
} from 'three';
import { Batch, type XYZ } from '../batch';
import { amber, copper, cream, gold, heading, iron, type Kit, petrol, strip, white } from './kit';
import { along, bypass, direct, dispatch, incident, rail, street, viaduct } from './plan';

function deck(kit: Kit, path: CatmullRomCurve3, railway: boolean) {
    const b = kit.model, w = railway ? 0.084 : 0.129;
    strip(b, railway ? '#72695e' : '#415160', path, 2 * w, 0, -0.006);
    strip(b, '#86765f', path, 2 * w, 0, -0.071);
    for (const s of [-1, 1]) {
        strip(b, '#bea98c', path, 0, s * w, -0.071, 0.08);
        strip(b, cream, path, 0.024, s * w, 0.009);
        strip(b, '#f2dfb8', path, 0.009, s * (railway ? 0.032 : 0.093), 0.001);
        if (railway) strip(b, gold, path, 0.009, s * w, 0.03);
        else strip(kit.lit, '#4cd3ff', path, 0.013, s * w, 0.012);
    }
    for (let j = 0; j < 76; j++) {
        const p = along(path, j / 76);
        kit.shadows.push([p.x, p.z, w * 1.7]);
        if (railway) {
            for (const s of [-1, 1]) {
                const post = along(path, j / 76, w * s, 0.02);
                b.box(copper, post.toArray(), [0.008, 0.021, 0.008]);
            }
        } else {
            b.beam('#ffdb89', p.toArray(), along(path, (j + 0.52) / 76).toArray(), 0.011);
            if (j % 3 === 0) kit.lamp(along(path, j / 76, j % 2 ? w : -w).toArray(), 0.083);
        }
        if (j % 4 || (!railway && (p.x < -3.18 || p.x > 3.78 || (p.x > 1 && p.x < 2.89)))) continue;
        if (!railway && [direct, bypass].some(r => r.getSpacedPoints(50).some(q =>
            Math.hypot(q.x - p.x, q.z - p.z) < 0.197))) continue;
        b.pole('#bfa988', [p.x, p.y / 2 - 0.025, p.z], 0.055, p.y - 0.04, 0.8, 8);
        b.pole(cream, [p.x, p.y - 0.083, p.z], 0.061, 0.047, 1.4, 8);
    }
}

function arches({ model: b, lit, glints }: Kit) {
    // Paired parabolic ribs and a suspended deck span the navigable channel.
    for (const s of [-1, 1]) {
        const rib = (t: number, offset = 0): XYZ => {
            const x = 0.968 + 1.89 * t;
            return [x + 0.023 * s, 0.245 + 2.37 * t * (1 - t) + offset, -0.66 - 0.19 * (x - 1.91) + s * 0.133];
        };
        for (let i = 0; i < 32; i++) {
            const t = i / 32, u = (i + 1) / 32, p = rib(t);
            b.beam('#fff3d7', p, rib(u), 0.042);
            b.beam(gold, rib(t, 0.026), rib(u, 0.026), 0.01);
            if (i % 2 === 0 && i) b.beam(cream, [p[0], 0.25, p[2]], p, 0.009);
            if (i % 4 === 0) {
                lit.pole(white, rib(t, 0.028), 0.016, 0.024, 1, 5);
                glints.push(...rib(t, 0.029));
            }
        }
    }
    for (const x of [0.968, 2.858]) {
        const z = -0.66 - 0.19 * (x - 1.91);
        b.box('#b99c7c', [x, 0.096, z], [0.169, 0.19, 0.353], [0, 0.19, 0]);
        b.box(cream, [x, 0.185, z], [0.19, 0.044, 0.364], [0, 0.19, 0]);
        for (const s of [-1, 1]) lit.box(amber, [x, 0.11, z + 0.18 * s], [0.088, 0.06, 0.009], [0, 0.19, 0]);
    }
}

function vehicle(train: boolean, emergency = false) {
    const b = new Batch(), length = train ? 0.281 : 0.139;
    const body = emergency ? '#ff9820' : '#fff2d1', side = train ? 0.059 : 0.038;
    b.box(iron, [0, 0.013, 0], [length - 0.016, 0.023, side * 1.78]);
    b.box(body, [0, 0.038, 0], [length, 0.037, side * 2]);
    b.box('#1b3747', [0, 0.066, 0], [length - 0.036, 0.043, side * 1.97]);
    b.box(body, [0, 0.092, 0], [length - 0.041, 0.016, side * 2]);
    for (const s of [-1, 1]) {
        b.box('#fff2a1', [0.5 * length, 0.04, side * s * 0.63], [0.005, 0.014, 0.019]);
        b.box('#c53922', [-0.5 * length, 0.04, side * s * 0.63], [0.005, 0.013, 0.019]);
        if (train) {
            b.box('#16787a', [0, 0.032, side * s], [length, 0.019, 0.006]);
            for (let j = -2; j <= 2; j++)
                b.box('#ffbd64', [0.043 * j, 0.066, side * s], [0.033, 0.029, 0.005]);
        }
        if (emergency) b.box('#ff5823', [0, 0.107, s * 0.02], [0.03, 0.019, 0.031]);
    }
    if (train) b.box('#9fb1aa', [0, 0.104, 0], [0.131, 0.013, 0.071]);
    return b.geometry();
}

function pose(path: CatmullRomCurve3, t: number, side = 0, reverse = false) {
    const v = path.getTangentAt(t);
    return new Matrix4().makeRotationY(heading(v) + (reverse ? Math.PI : 0))
        .multiply(new Matrix4().makeRotationZ(Math.asin(v.y) * (reverse ? -1 : 1)))
        .setPosition(along(path, t, side));
}

function traffic(material: Material) {
    const cars = new InstancedMesh(vehicle(false), material, 10);
    const train = new InstancedMesh(vehicle(true), material, 3);
    const van = new Mesh(vehicle(false, true), material);
    van.matrixAutoUpdate = false;
    // Conservative fixed bounds stop moving batches being culled at their first position.
    for (const [mesh, path] of [[cars, viaduct], [train, rail]] as const) {
        for (let i = 0; i < mesh.count; i++)
            mesh.setMatrixAt(i, pose(path, i / (mesh.count - 1)));
        mesh.computeBoundingSphere();
        mesh.boundingSphere!.radius += 0.28;
    }
    for (let i = 0; i < cars.count; i++) cars.setColorAt(i,
        new Color(['#fffefa', '#ec5838', '#3a898b', '#ffd06a', '#d2d4d7'][i % 5]));
    function update(seconds: number, state: ReturnType<typeof dispatch>) {
        const travel = (1 + Math.cos(seconds * Math.PI / 10)) / 2;
        const step = 0.297 / rail.getLength();
        for (let i = 0; i < 3; i++)
            train.setMatrixAt(i, pose(rail, step * (i + 0.5) + travel * (1 - 3 * step), 0, i === 0));
        let bridgeCars = 0;
        for (let i = 0; i < cars.count; i++) {
            const t = (seconds * 0.074 + i / 10) % 1, reverse = i % 2 === 0;
            const m = pose(viaduct, reverse ? 1 - t : t, reverse ? -0.051 : 0.051, reverse);
            const fade = Math.min(1, t * 30, (1 - t) * 30);
            const x = m.elements[12];
            if (x >= 0.968 && x <= 2.858) bridgeCars++;
            cars.setMatrixAt(i, m.scale(new Vector3(fade, fade, fade)));
        }
        train.instanceMatrix.needsUpdate = cars.instanceMatrix.needsUpdate = true;
        van.matrix.copy(pose(state.returnTrip ? bypass : direct, state.progress, 0, state.returnTrip));
        van.matrixWorldNeedsUpdate = true;
        return bridgeCars;
    }
    return { cars, train, van, update };
}

export function transport(kit: Kit, vehicleMaterial: Material) {
    deck(kit, rail, true);
    deck(kit, viaduct, false);
    arches(kit);
    const fleet = traffic(vehicleMaterial);
    const red = new Batch(), green = new Batch();
    for (const path of [direct, bypass]) {
        const main = path === direct;
        strip(kit.model, '#c2ae8f', path, 0.251, 0, -0.005);
        strip(kit.model, '#455463', path, 0.206, 0, -0.002);
        for (const s of [-1, 1]) strip(kit.model, cream, path, 0.009, s * 0.09, -0.001);
        for (let i = 0; i < 25; i++) {
            const t = i / 25;
            const a = along(path, t), b = along(path, t + 0.021);
            kit.model.beam('#f3d698', a.toArray(), b.toArray(), 0.007);
            if (i % 3 === 0) kit.lamp(along(path, t, main ? -0.116 : 0.116).toArray(), 0.074);
            if (main) red.beam('#ffffff', along(path, t, 0, 0.009).toArray(),
                along(path, t + 0.027, 0, 0.009).toArray(), 0.032);
        }
    }
    strip(green, '#10f9ce', bypass, 0.042, 0, 0.009);
    for (let j = 1; j < 12; j++) for (const s of [-1, 1])
        green.beam('#defff5', along(bypass, j / 12, 0, 0.016).toArray(),
            along(bypass, j / 12 + 0.014, s * 0.039, 0.016).toArray(), 0.016);
    const [x, , z] = incident;
    for (const s of [-1, 1]) {
        const p: XYZ = [x + 0.19 * s, street + 0.074, z - 0.047 * s];
        kit.model.pole(petrol, p, 0.013, 0.15, 1, 6);
        red.pole('#ffffff', [p[0], p[1] + 0.09, p[2]], 0.03, 0.061, 1, 8);
    }
    const glow = (color: string) => new MeshBasicMaterial({ color, vertexColors: color === 'white',
        transparent: true, depthWrite: false, toneMapped: false });
    const alarm = new Mesh(red.geometry(), glow('white'));
    const detour = new Mesh(green.geometry(), glow('white'));
    const clock = { value: 0 };
    detour.material.onBeforeCompile = shader => {
        shader.uniforms.phase = clock;
        shader.vertexShader = 'varying float u;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>', '#include <begin_vertex>\nu=position.x*.67+position.z*.34;');
        shader.fragmentShader = 'varying float u;uniform float phase;\n' + shader.fragmentShader.replace(
            '#include <opaque_fragment>', `
                float pulse = pow(.5+.5*cos(u*16.+phase*6.),5.);
                outgoingLight += vec3(.66,.23,.29)*pulse;
                #include <opaque_fragment>`);
    };
    const pool = new RingGeometry(0, 1, 36, 7);
    const positions = pool.attributes.position, colors: number[] = [];
    const deep = new Color('#136793'), edge = new Color('#63deed');
    for (let i = 0; i < positions.count; i++) {
        const a = (i % 37) * Math.PI / 18, r = Math.floor(i / 37) / 7;
        const radius = r * (1 + r * (0.12 * Math.cos(a * 5) + 0.06 * Math.sin(a * 9)));
        positions.setXY(i, Math.cos(a) * radius, Math.sin(a) * radius);
        colors.push(...deep.clone().lerp(edge, r ** 3 + 0.28 * Math.sin(r * 17) ** 2).toArray());
    }
    pool.computeBoundingSphere();
    pool.setAttribute('color', new Float32BufferAttribute(colors, 3));
    const water = new Mesh(pool, glow('white'));
    const ring = new Mesh(new RingGeometry(0.949, 1, 52), glow('#ffc23e'));
    const fence = new Mesh(new CylinderGeometry(0.42, 0.42, 0.42, 48, 1, true), glow('#ff5237'));
    fence.position.set(x, street + 0.224, z);
    fence.material.side = DoubleSide;
    fence.material.forceSinglePass = true;
    fence.material.blending = AdditiveBlending;
    fence.material.onBeforeCompile = shader => {
        shader.uniforms.phase = clock;
        shader.vertexShader = 'varying vec2 vBand;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>', '#include <begin_vertex>\nvBand=uv;');
        shader.fragmentShader = 'varying vec2 vBand;uniform float phase;\n' + shader.fragmentShader.replace(
            '#include <opaque_fragment>', `
                float gap=abs(fract(vBand.x*32.-phase*.92)-.5);
                float edge=(1.-smoothstep(.0,.06,vBand.y))*smoothstep(.04,.16,gap);
                diffuseColor.a *= edge+.46*pow(1.-vBand.y,2.);
                #include <opaque_fragment>`);
    };
    for (const p of [water, ring]) {
        p.position.set(x, street + (p === water ? 0.03 : 0.039), z);
        p.rotation.set(-Math.PI / 2, 0, -0.7);
    }
    water.renderOrder = 1;
    ring.renderOrder = 2;
    return {
        parts: [fleet.train, fleet.cars, fleet.van, alarm, detour, water, ring, fence],
        van: fleet.van,
        update(seconds: number, state: ReturnType<typeof dispatch>) {
            clock.value = seconds;
            const bridgeCars = fleet.update(seconds, state);
            const pulse = (seconds * 0.82) % 1;
            const signal = state.stage === 'warning' ? '#ffad29' :
                state.stage === 'draining' ? '#ff9853' : '#ff4536';
            for (const item of [alarm, ring, fence]) item.material.color.set(signal);
            fence.material.opacity = state.alert * (0.84 + 0.16 * Math.sin(seconds * 4));
            alarm.material.opacity = state.alert * (0.82 + 0.18 * Math.cos(seconds * 5.15));
            detour.material.opacity = state.divert;
            water.material.opacity = state.water * 0.94;
            water.scale.set(0.31 * state.water, 0.17 * state.water, 1);
            ring.material.opacity = state.alert * (1 - pulse * pulse);
            ring.scale.setScalar(0.09 + pulse * 0.49);
            for (const part of [alarm, detour, water, ring, fence]) part.visible = part.material.opacity > 0;
            return bridgeCars;
        },
    };
}
