import { useFrame } from '@react-three/fiber';
import { useBayMap } from '../textures';
import { staticRaycast } from '../player/picking';
import { foliageUniforms } from './daylight';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { useEffect, useMemo } from 'react';
import {
    BufferGeometry,
    DoubleSide,
    Euler,
    Float32BufferAttribute,
    IcosahedronGeometry,
    InstancedBufferAttribute,
    InstancedBufferGeometry,
    Quaternion,
    SRGBColorSpace,
} from 'three';
import { Batch, XYZ } from './batch';
import {
    garden,
    isLawn,
    cover,
    grassEdge,
    ground,
    ledges,
    pier,
    randomSource,
    roadDistance,
    roadEdge,
    shore,
    stones,
    trees,
    walls,
    intersects,
} from './land';
import { stoneShader, pavingShader, barkShader } from './Ground';
import { layPaths } from './paving';
import { headland } from './headland';
import { rockCover } from './cliff';

function outcrop(flatTop = false) {
    const shape = new IcosahedronGeometry(1, 3);
    const v = shape.attributes.position;
    for (let i = 0; i < v.count; i++) {
        const x = v.getX(i),
            y = v.getY(i),
            z = v.getZ(i);
        const f =
            1 +
            0.106 * Math.sin(3 * x + 4 * z + y) +
            0.033 * Math.cos(11 * x - 5 * y) +
            0.032 * Math.sin(11 * z + y);
        if (flatTop) {
            // Keep the upper rim level and soften the irregular sides below it.
            const width = 1.11 + (f - 1) * 0.42;
            v.setXYZ(i, x * width, Math.min(1, y * 2.5), z * width);
        } else v.setXYZ(i, f * (x + 0.32 * y), Math.min(0.73 + 0.15 * x, y * f), z * f);
    }
    shape.deleteAttribute('uv');
    shape.deleteAttribute('normal');
    const smoothed = mergeVertices(shape);
    smoothed.computeVertexNormals();
    shape.dispose();
    return smoothed;
}

// A shallow ribbed fan, with its lip and hinge tucked into the sand.
function scallop() {
    const points = [],
        indices = [];
    const segments = 24;
    for (let i = 0; i <= 5; i++) {
        const t = i / 5;
        for (let j = 0; j <= segments; j++) {
            const a = (j / segments - 0.5) * 1.94;
            const r = (0.09 + t) * (Math.cos(a) ** 0.45 + (j % 2) * 0.025);
            const y = Math.sin(Math.PI * t) * (0.27 + (j % 2) * 0.062) * Math.cos(a * 1.56);
            const k = points.length / 3;
            points.push(r * Math.sin(a), y - 0.049, r * Math.cos(a) - 0.51);
            if (i && j) {
                const prev = k - segments - 1;
                indices.push(prev - 1, k - 1, k, prev - 1, k, prev);
            }
        }
    }
    const shell = new BufferGeometry();
    shell.setAttribute('position', new Float32BufferAttribute(points, 3));
    shell.setIndex(indices);
    shell.computeVertexNormals();
    return shell;
}

// Leave the landing and the open centre clear. Use the existing rock batch
// and a separate seed so adding a shell never moves the garden.
function strandline(minerals: Batch, pebble: BufferGeometry) {
    const r = randomSource(564);
    const shell = scallop();
    for (let i = 0; i < 26; i++) {
        const z = -50 + i * 2.08 + r() * 0.9;
        if (Math.abs(z - pier.z) < 3) continue;
        const x = shore(z) + 0.75 + r() * 0.97;
        if (i % 3 === 1) {
            const sx = shore(z) - 0.47, y = ground(sx, z);
            const color = i % 2 ? '#ff824b' : '#e95431';
            const height = (x: number, z: number) => ground(x, z) + 0.023;
            minerals.ellipsoid(color, [sx, y + 0.026, z], [0.086, 0.035, 0.086]);
            for (let arm = 0; arm < 5; arm++) {
                const angle = z + arm * Math.PI * 0.4;
                const u = sx + 0.194 * Math.cos(angle), v = z + 0.194 * Math.sin(angle);
                minerals.branch(color, [sx, height(sx, z), z], [u, height(u, v), v], 0.055, 0.14);
                minerals.ellipsoid('#ffc37f', [(u + sx) / 2, (y + height(u, v)) / 2 + 0.044,
                    (z + v) / 2], [0.014, 0.013, 0.014]);
            }
        }
        for (let j = 0; j < 6; j++) {
            const u = x + (r() - 0.5) * 0.63,
                v = z + (r() - 0.5) * 1.18;
            if (roadDistance(u, v) < 0.92) continue;
            const h = ground(u, v);
            const roll = Math.atan((ground(u + 0.05, v) - h) / 0.05);
            const pitch = Math.atan((h - ground(u, v + 0.05)) / 0.05);
            const s = 0.024 + 0.079 * r() ** 2;
            const tilt = new Quaternion().setFromEuler(new Euler(pitch, r() * 6.28, roll, 'ZXY'));
            if (j < 2) {
                const size = 0.068 + s * 0.52;
                minerals.add(shell, j ? '#fff2d2' : '#f59c79', [u, h, v], [size, size, size], tilt);
            } else {
                minerals.add(pebble, j % 2 ? '#bb8667' : '#906c65', [u, h, v], [s, s * 0.36, s * 0.71], tilt);
            }
        }
    }
    shell.dispose();
}

// Unit quads carry a world position, size, texture tile and tint for each tuft.
function grove() {
    const r = randomSource(1997),
        b = new Batch(),
        origins: number[] = [],
        info: number[] = [],
        tints: number[] = [];
    const rock = outcrop(),
        minerals = new Batch();
    const pebble = new IcosahedronGeometry(1, 0);
    const frond = (
        tile: number,
        x: number,
        y: number,
        z: number,
        width: number,
        height: number,
        shade: number
    ) => {
        origins.push(x, y, z);
        info.push(width, height, tile, r() * 6.28);
        const c = tile > 1 ? cover(x, z) : 0;
        tints.push(
            shade * (0.94 + r() * 0.21) * (1 - 0.73 * c),
            shade * (0.86 + r() * 0.13) * (1 - 0.48 * c),
            shade * (0.78 + r() * 0.18 + 0.36 * c)
        );
    };
    for (let i = 0; i < trees.length; i++) {
        const [x, z] = trees[i];
        const y = ground(x, z),
            pine = i === 0 || i % 3 === 0 || (x === -15 && z === -59);
        const h = i === 0 ? 7.55 : 3.9 + r() * 3.5,
            k = i % 2 ? -1 : 1;
        const lean = i === 0 ? 1.48 : 0;
        const trunk: XYZ[] = [
            [x, y - 0.27, z],
            [x - 0.27 * k - lean * 0.28, y + 0.24 * h, z + 0.13],
            [x + 0.27 * k - lean * 0.58, y + h * 0.54, z - 0.17],
            [x + 0.04 * k - lean * 0.4, y + h * 0.8, z - 0.33],
            [x + 0.32 * k, y + h * 0.97, z - 0.47],
        ];
        for (let j = 0; j < 4; j++) {
            const w = h * (0.049 - 0.0085 * j);
            b.branch('#56392d', trunk[j], trunk[j + 1], w * 1.055);
            b.ellipsoid('#533931', trunk[j + 1], [w * 0.81, w * 1.4, w * 0.76]);
        }
        for (let j = 0; j < 10; j++) {
            const angle = j * 2.4,
                horiz = (0.54 - j * 0.034) * h * (0.69 + r() * 0.38);
            let tx = x + Math.cos(angle) * horiz - lean * 0.8,
                tz = z + Math.sin(angle) * horiz;
            const level = 0.49 + j * 0.052;
            const ty = y + h * level;
            const w = (pine ? 0.58 : 0.41) * h * (0.72 + 0.42 * r());
            // Keep the whole rotating leaf cluster outside the facade.
            const house = walls[0];
            if (intersects(tx, tz, house, w * 0.54)) {
                const dx = tx - house.x,
                    dz = tz - house.z;
                if (Math.abs(dx) - house.rx > Math.abs(dz) - house.rz) {
                    tx = house.x + Math.sign(x - house.x) * (house.rx + w * 0.54);
                } else {
                    tz = house.z + Math.sign(z - house.z) * (house.rz + w * 0.54);
                }
            }
            const origin = trunk[j < 3 ? 1 : j < 7 ? 2 : 3];
            const elbow: XYZ = [(tx + origin[0]) * 0.5, ty - h * 0.06, (tz + origin[2]) * 0.5];
            b.branch('#593c31', origin, elbow, h * 0.021, 0.56);
            b.branch('#60422d', elbow, [tx, ty + 0.11, tz], h * 0.012, 0.44);
            b.branch('#593c2c', elbow, [tx * 0.58 + elbow[0] * 0.42, ty + 0.24, tz - 0.34], h * 0.01, 0.41);
            frond(pine ? 0 : 1, tx, ty - h * 0.057, tz, w, pine ? w * 0.47 : w * 0.91, 0.82 + 0.23 * r());
            frond(
                pine ? 0 : 1,
                tx + (x - tx) * 0.24,
                ty + h * 0.04,
                tz + (z - tz) * 0.24,
                w * 0.72,
                pine ? w * 0.36 : w * 0.71,
                1.04
            );
        }
        frond(pine ? 0 : 1, x, y + h * 0.9, z, 0.55 * h, pine ? 0.29 * h : 0.52 * h, 1.14);
        for (let j = 0; j < 5; j++) {
            const a = j * 1.27;
            b.branch(
                '#58392d',
                [x, y + 0.36, z],
                [x + 0.77 * Math.cos(a), y - 0.08, z + 0.7 * Math.sin(a)],
                0.18,
                0.27
            );
        }
    }
    // Coastal outcrops around the headland. Cluster large blocks and smaller fallen rocks.
    for (let j = 0; j < 240; j++) {
        const z = -30 - r() * 65;
        const x = shore(z) + r() * 4.8 - 2;
        const y = ground(x, z),
            h = 0.26 + r() ** 2 * 1.35;
        if (y > 0.16 || z > -55) continue;
        if (z > -72.6) {
            // Keep the random phase of the older trees and beach decoration.
            r(); r(); r(); r();
            continue;
        }
        minerals.add(
            rock,
            r() > 0.5 ? '#857873' : '#636277',
            [x, y - 0.2, z],
            [1.5 * h, h, h * 1.3],
            [0.31 * r(), r() * 6.28, r() * 0.25]
        );
    }
    headland(minerals, pebble);
    const crown = outcrop(true);
    for (const stone of stones) {
        const [x, z] = stone;
        const ledge = ledges.find((item) => item.center === stone);
        const h = 0.31 + r() * 0.44;
        for (let i = 0; i < 8; i++) {
            const dx = i === 0 ? 0 : r() * 1.65 - 0.82,
                dz = i === 0 ? 0 : r() * 1.4 - 0.7;
            const radius = i === 0 ? h : 0.14 + h * r() * 0.48;
            // Consume the same random values so the rest of the grove stays put.
            const rotation: XYZ = [r() * 0.44, r() * 6, r() * 0.5];
            if (i === 0 && ledge) {
                minerals.add(crown, '#827a74', [x, ledge.top - ledge.rise, z],
                    [ledge.radius, ledge.rise, ledge.radius], [0, rotation[1], 0]);
                continue;
            }
            minerals.add(
                rock,
                ['#7a7271', '#766968', '#999281'][i % 3],
                [x + dx, ground(x + dx, z + dz) + radius * 0.11, z + dz],
                [radius * 1.27, radius * 0.82, radius],
                rotation
            );
        }
    }
    crown.dispose();
    for (let j = 0; j < 820; j++) {
        const x = r() * 50 - 9,
            z = 6 - r() * 66;
        if (
            isLawn(x, z) ||
            x < grassEdge(z) + 0.38 ||
            roadEdge(x, z) < 0.94 ||
            walls.some((w) => intersects(x, z, w, 1.02))
        )
            continue;
        const h = 0.2 + 0.63 * r() ** 2;
        frond(1, x, ground(x, z) - 0.16, z, h * 1.65, h, 0.97);
    }
    for (let i = 0; i < 740; i++) {
        const x = r() * 110 - 38,
            z = 16 - r() * 121;
        if (
            (x < 40 && x > -35 && z < 15 && z > garden.back - 4.1) ||
            (x < -8 && z > -58) ||
            x < grassEdge(z) + 0.82 ||
            roadDistance(x, z) < 1.8
        )
            continue;
        if ((x > -30 && x < 18 && z > -67) || rockCover(x - shore(z), z) > .12) continue;
        const h = 1.3 + 3.8 * r() ** 2;
        frond(r() > 0.5 ? 1 : 0, x, ground(x, z) - 0.55, z, h * 1.3, h, 0.72 + 0.36 * r());
    }
    for (let j = 0; j < 8000; j++) {
        const near = j < 2600;
        const x = near ? r() * 21 - 7.5 : r() * 48 - 13;
        const z = near ? 5 - r() * 24 : 13 - r() * 67;
        const side = roadEdge(x, z);
        if (
            isLawn(x, z) ||
            x < grassEdge(z) + 0.41 * r() ||
            side < -0.12 + 0.38 * r() ||
            walls.slice(0, 3).some((w) => intersects(x, z, w, 0.1))
        )
            continue;
        const patch = Math.sin(x * 2.4 + z * 0.8) + Math.cos(z * 2.7 + x * 0.45);
        const y = ground(x, z);
        const w = (near ? 0.21 : 0.36) + r() ** 2 * (near ? 0.42 : 0.56);
        if (r() > 0.74 || patch > 0.74 || !near) {
            frond(patch > 1.18 ? 3 : 2, x, y - 0.082, z, w, w * (0.54 + 0.39 * r()), 0.81 + 0.41 * r());
        }
    }
    for (let i = 0; i < 1250; i++) {
        const x = r() * 13 - 5,
            z = 4 - r() * 23;
        const d = roadDistance(x, z);
        if (d > 1.85 || r() > 0.11 + d * 0.44) continue;
        const w = 0.012 + r() ** 3 * 0.075;
        minerals.add(
            pebble,
            r() > 0.5 ? '#b88255' : '#d7b480',
            [x, ground(x, z) + 0.002, z],
            [w, 0.34 * w, 0.7 * w],
            [0, r() * 6, 0.12]
        );
    }
    strandline(minerals, pebble);
    const paving = new Batch();
    layPaths(paving, pebble);
    // A low border frames the garden without blocking the rear windows.
    for (let i = 0; i < 330; i++) {
        const x = 4 + 26.2 * r();
        if (Math.abs(x - 12.5) < 1.65) continue;
        const z =
            garden.back +
            0.6 +
            0.52 * r() +
            0.2 * Math.sin(1.76 * x) +
            2.85 * Math.pow(Math.abs(x - 17.1) / 13.1, 19);
        const h = 0.38 + r() * 0.43;
        frond(i % 4 === 0 ? 1 : i % 3 ? 3 : 2, x, ground(x, z) - 0.1, z, h * 1.32, h, 0.92 + r() * 0.26);
    }
    const quads = new InstancedBufferGeometry();
    // Taller flowering verges on the two sides of the fork.
    for (let j = 0; j < 680; j++) {
        const x = (j % 2 === 0 ? -1 : 1) * (1.37 + r() * 2.14);
        const z = 3.95 - r() * 11.5;
        if (roadDistance(x, z) < 1.31 || x < grassEdge(z) + 0.27) continue;
        const s = 0.18 + r() ** 1.6 * 0.43;
        const h = 0.68 + 0.31 * r();
        frond(
            Math.sin(4 * x - z * 0.77) > 0.83 ? 3 : 2,
            x,
            ground(x, z) - 0.071,
            z,
            s,
            h * s,
            0.86 + r() * 0.36
        );
    }
    const bloom = randomSource(2026);
    for (let i = 0; i < 880; i++) {
        const x = -30 + 41 * bloom(), z = -69 + 21 * bloom();
        if (x < grassEdge(z) || rockCover(x - shore(z), z) > .12 ||
            roadEdge(x, z) < .27 || Math.hypot(x + 26, z + 65) < 3.62) continue;
        const w = .22 + .38 * bloom();
        frond(bloom() < .88 ? 2 : 3, x, ground(x, z) - .07, z, w, w * .74, 1.03);
    }
    quads.setIndex([0, 1, 2, 2, 1, 3]);
    quads.setAttribute(
        'position',
        new Float32BufferAttribute([-0.5, 0, 0, 0.5, 0, 0, -0.5, 1, 0, 0.5, 1, 0], 3)
    );
    quads.setAttribute('anchor', new InstancedBufferAttribute(new Float32Array(origins), 3));
    quads.setAttribute('tile', new InstancedBufferAttribute(new Float32Array(info), 4));
    quads.setAttribute('tint', new InstancedBufferAttribute(new Float32Array(tints), 3));
    quads.instanceCount = origins.length / 3;
    return { quads, wood: b.geometry(), rocks: minerals.geometry(), slabs: paving.geometry() };
}

export function Grove() {
    const atlas = useBayMap('foliage');
    atlas.colorSpace = SRGBColorSpace;
    const uniforms = useMemo(() => ({ atlas: { value: atlas }, time: { value: 0 }, ...foliageUniforms }), [atlas]);
    const { quads, wood, rocks, slabs } = useMemo(grove, []);
    useEffect(
        () => () => {
            quads.dispose();
            wood.dispose();
            rocks.dispose();
            slabs.dispose();
        },
        [quads, wood, rocks, slabs]
    );
    useFrame(({ clock }) => {
        uniforms.time.value = clock.elapsedTime;
    });
    return (
        <>
            <mesh geometry={wood} raycast={staticRaycast(wood)} userData={{ bayHit: 'land' }} castShadow receiveShadow>
                <meshLambertMaterial vertexColors onBeforeCompile={barkShader} />
            </mesh>
            <mesh geometry={rocks} raycast={staticRaycast(rocks)} userData={{ bayHit: 'land' }} castShadow receiveShadow>
                <meshLambertMaterial vertexColors onBeforeCompile={stoneShader} />
            </mesh>
            <mesh geometry={slabs} raycast={staticRaycast(slabs)} userData={{ bayHit: 'land' }} receiveShadow>
                <meshLambertMaterial vertexColors onBeforeCompile={pavingShader} />
            </mesh>
            <mesh geometry={quads} frustumCulled={false}>
                <shaderMaterial
                    uniforms={uniforms}
                    side={DoubleSide}
                    vertexShader={`
            attribute vec3 anchor;
            attribute vec3 tint;
            attribute vec4 tile;
            uniform float time;
            varying vec2 vUv;
            varying vec3 vTint;
            varying float haze;
            void main(){
                vec3 local=position;
                float wind=.044*sin(anchor.x*1.7+anchor.z*.68+time*1.8)+.023*sin(time*3.35-anchor.z);
                vec3 right=normalize(vec3(viewMatrix[0].x,0.,viewMatrix[2].x));
                vec3 offset=right*local.x*tile.x;
                offset.y=local.y*tile.y;
                offset.x+=wind*local.y*min(tile.y,1.);
                offset.z+=sin(tile.w)*tile.x*.11*local.y;
                vec4 eye=viewMatrix*vec4(anchor+offset,1.);
                gl_Position=projectionMatrix*eye;
                vTint=tint*mix(.61,1.22,local.y);
                haze=smoothstep(16.,108.,-eye.z);
                vec2 uv=vec2(position.x+.5,position.y);
                if(tile.w>3.14)uv.x=1.-uv.x;
                if(tile.z<.5)vUv=mix(vec2(.006,.596),vec2(.491,.89),uv);
                else if(tile.z<1.5)vUv=mix(vec2(.506,.542),vec2(.996,.956),uv);
                else if(tile.z<2.5)vUv=mix(vec2(.02,.115),vec2(.484,.402),uv);
                else vUv=mix(vec2(.515,.115),vec2(.984,.467),uv);
            }`}
                    fragmentShader={`
                uniform sampler2D atlas;
                uniform vec3 leafLight, leafHaze;
                varying vec2 vUv;
                varying vec3 vTint;
                varying float haze;
                void main(){
                    vec4 tex=texture2D(atlas,vUv);
                    if(tex.a<.47) discard;
                    vec3 leaf=tex.rgb*vTint;
                    gl_FragColor=vec4(mix(leaf*leafLight,leafHaze,haze),1.);
                    #include <colorspace_fragment>
                }`}
                />
            </mesh>
        </>
    );
}
