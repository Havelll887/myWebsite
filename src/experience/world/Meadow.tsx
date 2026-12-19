import { useMemo, useEffect, useLayoutEffect } from 'react';
import { useFrame } from '@react-three/fiber';
import { foliageUniforms } from './daylight';
import { Box3, DoubleSide, Float32BufferAttribute, InstancedBufferAttribute, InstancedBufferGeometry, ShaderMaterial, Sphere, Vector3 } from 'three';
import { isLawn, ground, onBoards, roadEdge, randomSource, grassEdge, walls, intersects, cover, smooth, shore } from './land';
import { rockCover } from './cliff';

// One instanced fan of tapered, bent blades. Only the tips flutter.
function meadow() {
    const r = randomSource(1976),
        blades: number[] = [],
        indices: number[] = [];
    const cells = new Map<number, { bounds: Box3; tufts: number[]; paint: number[] }>();
    const origin = new Vector3();
    for (let i = 0; i < 8; i++) {
        const cx = (r() - 0.5) * 1.52,
            cz = r() - 0.5;
        const w = 0.024 + 0.044 * r(),
            h = 0.54 + 0.6 * r(),
            lean = cx * 0.33 + 0.37 * r(),
            rz = 0.28 * r() - 0.14;
        const j = i * 5;
        blades.push(
            cx - w,
            0,
            cz,
            cx + w,
            0,
            cz,
            cx - w * 0.58 + lean * 0.37,
            0.59 * h,
            cz + rz * 0.35,
            cx + w * 0.58 + lean * 0.37,
            0.59 * h,
            cz + rz * 0.35,
            cx + lean,
            h,
            cz + rz
        );
        indices.push(j, j + 1, j + 2, j + 2, j + 1, j + 3, j + 2, j + 3, j + 4);
    }
    for (let i = 0; i < 29700; i++) {
        const near = i < 14000;
        const cape = i >= 24100;
        const x = cape ? r() * 43 - 30 : near ? r() * 16 - 6 : r() * 50 - 11;
        const z = cape ? r() * 21 - 70 : near ? r() * 15 - 11 : r() * 57 - 50;
        if (cape && (Math.hypot(x + 26, z + 65) < 3.64 || rockCover(x - shore(z), z) > .18)) continue;
        const edge = roadEdge(x, z);
        const inland = x - grassEdge(z);
        if (
            inland < r() * 0.39 ||
            edge < -0.32 + r() * 0.58 ||
            walls.slice(0, 3).some((w) => intersects(x, z, w, 0.09))
        )
            continue;
        const patch = Math.sin(x * 2.7 + z * 0.5) + Math.cos(z * 2.46 + x * 0.98) + Math.cos(z * 0.62 - x);
        // Low isolated shoots give way to taller tufts towards the meadow.
        const growth = smooth(inland + 0.18 * patch, 0, 1.4);
        const size =
            (0.18 + 0.19 * r() + 0.035 * patch) *
            (0.29 + 0.71 * growth) *
            (isLawn(x, z) ? 0.56 : near ? 1 : 1.44) *
            (0.45 + 0.55 * smooth(edge, -0.32, 0.88));
        const hue = 0.36 + 0.36 * r() + 0.16 * patch, lean = r() * 0.94 - 0.47;
        // Keep the existing meadow seed sequence when omitting the new rear steps.
        if (onBoards(x, z)) continue;
        const key = Math.floor(x / 16) + 16 * Math.floor(z / 16);
        let cell = cells.get(key);
        if (!cell) {
            cell = { bounds: new Box3(), tufts: [], paint: [] };
            cells.set(key, cell);
        }
        origin.set(x, ground(x, z) - 0.058, z);
        cell.bounds.expandByPoint(origin);
        cell.tufts.push(x, origin.y, z, size);
        cell.paint.push(hue, cover(x, z), lean);
    }
    return Array.from(cells.values(), ({ bounds, tufts, paint }) => {
        const grass = new InstancedBufferGeometry();
        grass.setIndex(indices);
        grass.setAttribute('position', new Float32BufferAttribute(blades, 3));
        grass.setAttribute('tuft', new InstancedBufferAttribute(new Float32Array(tufts), 4));
        grass.setAttribute('paint', new InstancedBufferAttribute(new Float32Array(paint), 3));
        // The vertex shader positions the fans and sways their tips in world space.
        grass.boundingSphere = bounds.expandByScalar(1).getBoundingSphere(new Sphere());
        return grass;
    });
}

export function Meadow({ density }: { density: number }) {
    const blades = useMemo(meadow, []);
    const material = useMemo(() => new ShaderMaterial({
        side: DoubleSide,
        uniforms: { time: { value: 0 }, ...foliageUniforms },
        vertexShader: `
            attribute vec4 tuft;
            attribute vec3 paint;
            uniform vec3 leafLight, leafHaze;
            uniform float time;
            varying vec3 rgb;
            void main(){
                vec3 local=position;
                float phase=tuft.x*1.04+tuft.z*.63;
                float wind=.09*sin(phase+time*2.)+.05*sin(tuft.z*2.7-time*3.3);
                local.z+=local.x*paint.z;
                local.x+=(paint.z*.36+wind)*local.y*local.y;
                vec4 eye=viewMatrix*vec4(tuft.xyz+local*tuft.w,1.);
                gl_Position=projectionMatrix*eye;
                vec3 tip=mix(vec3(.20,.32,.034),vec3(.83,.81,.147),clamp(paint.x,0.,1.));
                vec3 root=vec3(.065,.14,.027);
                rgb=mix(root,tip,smoothstep(.04,1.21,local.y));
                rgb+=vec3(.21,.117,.033)*smoothstep(.8,.9,local.y);
                rgb=mix(rgb,rgb*vec3(.29,.49,.81)+vec3(.01,.02,.04),paint.y);
                rgb=mix(rgb*leafLight,leafHaze,smoothstep(18.,108.,-eye.z));
            }`,
        fragmentShader: `
            varying vec3 rgb;
            void main(){
                gl_FragColor=vec4(rgb,1.);
                #include <colorspace_fragment>
            }`,
    }), []);
    useEffect(() => () => {
        blades.forEach(geometry => geometry.dispose());
        material.dispose();
    }, [blades, material]);
    useLayoutEffect(() => {
        for (const patch of blades) patch.instanceCount = Math.ceil(patch.attributes.tuft.count * density);
    }, [density, blades]);
    useFrame(({ clock }) => {
        material.uniforms.time.value = clock.elapsedTime;
    });
    return <>{blades.map((geometry, i) => (
        <mesh key={i} geometry={geometry} material={material} />
    ))}</>;
}
