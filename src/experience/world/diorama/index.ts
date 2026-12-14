import {
    AdditiveBlending, BufferGeometry, DataTexture, DoubleSide, Float32BufferAttribute,
    Group, InstancedMesh, LinearFilter, Material, Mesh, MeshBasicMaterial, MeshPhongMaterial,
    Points, PointsMaterial,
} from 'three';
import { surfaceMap } from '../surfaceMap';
import { cabinet, Kit } from './kit';
import { land, occlusion, plant, seaBed } from './coast';
import { dioramaPlan, incident } from './plan';
import { town } from './town';
import { transport } from './transport';

export { dioramaPlan } from './plan';

function halos(kit: Kit) {
    const g = new BufferGeometry();
    g.setAttribute('position', new Float32BufferAttribute(kit.glints, 3));
    const pixels = new Uint8Array(32 * 32 * 4).fill(255);
    for (let i = 0; i < 1024; i++) {
        const r = Math.hypot(i % 32 - 15.5, Math.floor(i / 32) - 15.5) / 16;
        pixels[i * 4 + 3] = 255 * Math.max(0, 1 - r) ** 3;
    }
    const map = new DataTexture(pixels, 32, 32);
    map.magFilter = map.minFilter = LinearFilter;
    map.needsUpdate = true;
    const mat = new PointsMaterial({
        map, color: '#ffac48', size: 0.57, transparent: true,
        blending: AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    return new Points(g, mat);
}

// All resources are local to this instance. The host supplies its own clock and
// daylight fraction. No DOM, global renderer state, lights or render loop here.
export function createDiorama() {
    const root = new Group(), map = new Group();
    root.name = 'CabinDiorama';
    root.position.set(...dioramaPlan.center);
    map.position.y = dioramaPlan.sea;
    root.add(map);
    const flood = new Group();
    flood.name = 'LowRoad';
    flood.position.set(...incident);
    map.add(flood);

    const kit = new Kit(), grain = surfaceMap();
    const day = { value: 0.5 }, clock = { value: 0 };
    const finish = (kind: 'town' | 'timber' | 'hill') => {
        const mat = new MeshPhongMaterial({
            vertexColors: true, side: DoubleSide, shininess: kind === 'timber' ? 44 : 14,
            specular: kind === 'timber' ? '#9f7551' : '#282b28',
        });
        mat.customProgramCacheKey = () => 'diorama-' + kind;
        mat.onBeforeCompile = shader => {
            shader.uniforms.day = day;
            shader.uniforms.grain = { value: grain };
            shader.vertexShader = 'varying vec3 localPos;\n' + shader.vertexShader.replace(
                '#include <begin_vertex>', '#include <begin_vertex>\nlocalPos = position;');
            const detail = kind === 'timber' ? `
                vec2 p = vec2(localPos.x+localPos.z, localPos.y*3.5+localPos.z*.65);
                float stripe = texture2D(grain,p*vec2(.36,.74)).b;
                outgoingLight *= .69+.61*stripe;
            ` : kind === 'hill' ? `
                float h = localPos.y*12.;
                float line = abs(fract(h)-.5)/max(.002,fwidth(h));
                float ink = (1.-smoothstep(.18,.85,line))*smoothstep(.11,.28,localPos.y);
                outgoingLight=mix(outgoingLight,vec3(.95,.64,.26),.48*ink);
            ` : '';
            shader.fragmentShader = 'uniform float day;uniform sampler2D grain;varying vec3 localPos;\n'
                + shader.fragmentShader.replace('#include <opaque_fragment>', `
                    outgoingLight += diffuseColor.rgb*mix(vec3(.19,.14,.11),vec3(.06),day);
                    ${detail}
                    #include <opaque_fragment>`);
        };
        return mat;
    };
    const sea = new MeshBasicMaterial({ vertexColors: true });
    sea.onBeforeCompile = shader => {
        shader.uniforms.grain = { value: grain };
        shader.uniforms.day = day;
        shader.uniforms.clock = clock;
        shader.vertexShader = 'varying vec2 bay;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>', '#include <begin_vertex>\nbay=position.xz;');
        shader.fragmentShader = 'uniform sampler2D grain;uniform float clock, day;varying vec2 bay;\n'
            + shader.fragmentShader.replace('#include <opaque_fragment>', `
                vec2 uv = bay*vec2(.53,.36);
                float n = texture2D(grain,uv+vec2(clock*.021,clock*.008)).b;
                float m = texture2D(grain,uv.yx*.68+vec2(clock*.01,-clock*.006)).b;
                float wave = n*.58+m*.42;
                float fleck = smoothstep(.69,.84,wave);
                float glow = abs(fract((bay.x+wave*.14)*2.55)-.5);
                float band = (1.-smoothstep(0.,.23,glow))*smoothstep(-1.3,-.4,bay.y);
                outgoingLight *= (.42+.68*day)*(.62+wave*.78);
                outgoingLight += fleck*(vec3(.16,.31,.4)+vec3(1.,.55,.17)*band*1.8);
                #include <opaque_fragment>`);
    };
    cabinet(kit);
    const hills = [land(kit, false), land(kit, true)];
    const enamel = finish('town');
    const railway = transport(kit, enamel);
    town(kit);
    plant(kit);
    const mask = occlusion(kit), terrain = finish('hill');
    terrain.map = mask;
    const windows = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const glow = halos(kit);
    const base = new Mesh(kit.shell.geometry(), finish('timber'));
    const city = new Mesh(kit.model.geometry(), enamel);
    base.castShadow = city.castShadow = true;
    base.receiveShadow = city.receiveShadow = true;
    root.add(base);
    map.add(city, new Mesh(kit.lit.geometry(), windows), glow, new Mesh(seaBed(), sea), ...railway.parts);
    for (const geometry of hills) {
        const ground = new Mesh(geometry, terrain);
        ground.receiveShadow = ground.castShadow = true;
        map.add(ground);
    }

    function update(seconds: number, daylight = 0.5) {
        day.value = daylight;
        clock.value = seconds;
        windows.color.setScalar(1.52 - 0.9 * daylight);
        glow.material.opacity = 1 - 0.67 * daylight;
        railway.update(seconds);
    }
    update(0);
    return {
        root, anchors: { flood, surface: map }, update,
        dispose() {
            root.removeFromParent();
            const materials = new Set<Material>();
            root.traverse(obj => {
                if (obj instanceof Mesh || obj instanceof Points) {
                    obj.geometry.dispose();
                    materials.add(obj.material);
                }
                if (obj instanceof InstancedMesh) obj.dispose();
            });
            materials.forEach(m => m.dispose());
            for (const texture of [grain, mask, glow.material.map]) texture?.dispose();
        },
    };
}
