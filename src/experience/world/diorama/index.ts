import {
    AdditiveBlending, BufferGeometry, DataTexture, DoubleSide, Float32BufferAttribute,
    Group, InstancedMesh, LinearFilter, LineBasicMaterial, LineSegments, Material, Mesh, MeshBasicMaterial, MeshPhongMaterial,
    PlaneGeometry, Points, PointsMaterial,
} from 'three';
import { surfaceMap } from '../surfaceMap';
import { cabinet, Kit } from './kit';
import { land, occlusion, plant, seaBed } from './coast';
import { dioramaPlan, dispatch, halfX, halfZ, incident } from './plan';
import { town } from './town';
import { transport } from './transport';

export { dioramaPlan } from './plan';

// Metre-based registration marks stay locked to the ground through orbit and zoom.
const grid = `
    uniform float scan;
    float coverage(float x) { return 1.-smoothstep(-.13,.13,x-scan); }
    vec3 boundary(float x) {
        float d=abs(x-scan);
        return vec3(.23,1.,.97)*(1.-smoothstep(.008,.031,d)+.51*exp(-d*11.));
    }
    float surveyGrid(vec2 p){
        vec2 g=abs(fract(p * 4. + .5)-.5) / max(fwidth(p*4.),vec2(.0001));
        return 1.-smoothstep(.1,.85,min(g.x,g.y));
    }
`;

// A shallow illuminated section plane makes the moving boundary legible over
// open water. The solid objects and shore use the same map-space X coordinate.
function sweep() {
    const mat = new MeshBasicMaterial({
        color: '#50f5ff', transparent: true, blending: AdditiveBlending,
        depthWrite: false, side: DoubleSide, toneMapped: false,
    });
    mat.forceSinglePass = true;
    mat.onBeforeCompile = shader => {
        shader.vertexShader = 'varying vec2 section;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>', '#include <begin_vertex>\nsection=uv;');
        shader.fragmentShader = 'varying vec2 section;\n' + shader.fragmentShader.replace(
            '#include <opaque_fragment>', `
                float tick = abs(fract(section.x*72.)-.5);
                diffuseColor.a *= (.36+.3*smoothstep(.44,.49,tick))*pow(1.-section.y,2.);
                #include <opaque_fragment>`);
    };
    const plane = new Mesh(new PlaneGeometry(halfZ * 2, 1.32), mat);
    plane.rotation.y = Math.PI / 2;
    plane.position.y = 0.66;
    return plane;
}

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
    const steps = dioramaSteps();
    let result = steps.next();
    while (!result.done) result = steps.next();
    return result.value;
}

export function* dioramaSteps() {
    const root = new Group(), map = new Group();
    root.name = 'CabinDiorama';
    root.position.set(...dioramaPlan.center);
    map.position.y = dioramaPlan.sea;
    root.add(map);
    const plaza = new Group();
    plaza.name = 'StationSquare';
    plaza.position.set(...incident);
    map.add(plaza);

    const kit = new Kit(), grain = surfaceMap();
    const day = { value: 0.5 }, clock = { value: 0 }, scan = { value: -5 };
    const plane = sweep();
    map.add(plane);
    const finish = (kind: 'town' | 'timber' | 'hill' | 'traffic') => {
        const mat = new MeshPhongMaterial({
            vertexColors: true, side: DoubleSide, shininess: kind === 'timber' ? 44 : 14,
            specular: kind === 'timber' ? '#9f7551' : '#282b28',
        });
        mat.customProgramCacheKey = () => 'diorama-' + kind;
        mat.onBeforeCompile = shader => {
            shader.uniforms.day = day;
            shader.uniforms.scan = scan;
            shader.uniforms.grain = { value: grain };
            shader.vertexShader = 'varying vec3 localPos;\n' + shader.vertexShader.replace(
                '#include <begin_vertex>', '#include <begin_vertex>\nlocalPos = position;');
            const detail = kind === 'timber' ? `
                vec2 p = vec2(localPos.x+localPos.z, localPos.y*3.5+localPos.z*.65);
                float stripe = texture2D(grain,p*vec2(.36,.74)).b;
                // Echo the recessed panels on the chart wall. Keep the digital
                // sweep on the miniature and leave the cabinet in warm room light.
                float foot=smoothstep(.01,.21,localPos.y);
                float lip=1.-smoothstep(.006,.095,abs(localPos.y-.578));
                float brass=smoothstep(.36,.58,diffuseColor.r)*smoothstep(.16,.31,diffuseColor.g);
                float sheen=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
                outgoingLight+=vec3(.28,.17,.06)*brass*(.31+sheen);
                outgoingLight *= (.69+.61*stripe)*(.52+.48*foot)*(1.-.26*lip);
            ` : kind === 'hill' ? `
                float h = localPos.y*12.;
                float line = abs(fract(h)-.5)/max(.002,fwidth(h));
                float ink = (1.-smoothstep(.18,.85,line))*smoothstep(.11,.28,localPos.y);
                vec3 natural = mix(outgoingLight,vec3(.95,.64,.26),.48*ink);
                float l = dot(outgoingLight, vec3(.25,.65,.1));
                outgoingLight = vec3(.008,.033,.075) + l*vec3(.08,.68,.94);
                outgoingLight += vec3(.01,.12,.19)*surveyGrid(localPos.xz)*.33;
                outgoingLight=mix(outgoingLight,vec3(.06,.6,.76),.57*ink);
                outgoingLight=mix(natural,outgoingLight,coverage(localPos.x))+boundary(localPos.x);
            ` : kind === 'town' ? `
                float l = dot(outgoingLight, vec3(.25,.65,.1));
                float h = smoothstep(.07,.98,localPos.y);
                float rim = pow(1.-abs(dot(normal,normalize(vViewPosition))), 3.);
                vec3 blue = vec3(.006,.016,.046) + l*mix(vec3(.18,.53,.79),vec3(.42,.93,1.18),h);
                blue += vec3(.017,.17,.26)*rim*(.36+h);
                // Keep amber and vermilion on the historic navigation lights.
                float warm = smoothstep(.26,.6,diffuseColor.r-diffuseColor.g);
                float weight = coverage(localPos.x)*(.86-.61*warm);
                outgoingLight = mix(outgoingLight,blue,weight)+boundary(localPos.x);
            ` : '';
            shader.fragmentShader = grid + 'uniform float day;uniform sampler2D grain;varying vec3 localPos;\n'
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
        shader.uniforms.scan = scan;
        shader.uniforms.clock = clock;
        shader.vertexShader = 'varying vec2 bay;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>', '#include <begin_vertex>\nbay=position.xz;');
        shader.fragmentShader = grid + 'uniform sampler2D grain;uniform float clock, day;varying vec2 bay;\n'
            + shader.fragmentShader.replace('#include <opaque_fragment>', `
                vec2 uv = bay*vec2(.53,.36);
                float n = texture2D(grain,uv+vec2(clock*.021,clock*.008)).b;
                float m = texture2D(grain,uv.yx*.68+vec2(clock*.01,-clock*.006)).b;
                float wave = n*.58+m*.42;
                float fleck = smoothstep(.69,.84,wave);
                float glow = abs(fract((bay.x+wave*.14)*2.55)-.5);
                float band = (1.-smoothstep(0.,.23,glow))*smoothstep(-1.3,-.4,bay.y);
                vec3 natural = outgoingLight*(.42+.68*day)*(.62+wave*.78)
                    + fleck*(vec3(.16,.31,.4)+vec3(1.,.55,.17)*band*1.8);
                outgoingLight *= (.54+.53*day)*(.62+wave*.75);
                outgoingLight += fleck*(vec3(.1,.28,.39)+vec3(1.,.55,.17)*band*1.4);
                outgoingLight += vec3(.0,.04,.073)*surveyGrid(bay);
                outgoingLight = mix(natural,outgoingLight,coverage(bay.x))+boundary(bay.x);
                #include <opaque_fragment>`);
    };
    cabinet(kit);
    yield;
    const hills = [land(kit, false)];
    yield;
    hills.push(land(kit, true));
    yield;
    const enamel = finish('town');
    const railway = transport(kit, finish('traffic'));
    yield;
    town(kit);
    yield;
    plant(kit);
    yield;
    const mask = occlusion(kit), terrain = finish('hill');
    terrain.map = mask;
    const windows = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
    const glow = halos(kit);
    const base = new Mesh(kit.shell.geometry(), finish('timber'));
    yield;
    const city = new Mesh(kit.model.geometry(), enamel);
    const outlines = new BufferGeometry();
    outlines.setAttribute('position', new Float32BufferAttribute(kit.outlines, 3));
    const edge = new LineBasicMaterial({
        color: '#65e5ff', transparent: true, opacity: 0.68, depthWrite: false, toneMapped: false,
    });
    for (const mat of [edge, windows]) {
        mat.onBeforeCompile = shader => {
            shader.uniforms.scan = scan;
            shader.vertexShader = 'varying float east;\n' + shader.vertexShader.replace(
                '#include <begin_vertex>', '#include <begin_vertex>\neast=position.x;');
            const paint = mat === edge ? 'diffuseColor.a *= coverage(east);' : `
                bool road = outgoingLight.b > outgoingLight.r;
                vec3 natural = road ? vec3(.93,.8,.55) : outgoingLight;
                vec3 cool = road ? outgoingLight : mix(vec3(.09,.42,.64),vec3(.34,.89,1.),outgoingLight.g);
                outgoingLight = mix(natural,cool,coverage(east)*.85)+boundary(east);`;
            shader.fragmentShader = grid + 'varying float east;\n' + shader.fragmentShader.replace(
                '#include <opaque_fragment>', paint + '\n#include <opaque_fragment>');
        };
    }
    const skyline = new LineSegments(outlines, edge);
    map.add(skyline);
    base.userData.bayHit = 'solid';
    base.castShadow = city.castShadow = true;
    base.receiveShadow = city.receiveShadow = true;
    root.add(base);
    map.add(city, new Mesh(kit.lit.geometry(), windows), glow, new Mesh(seaBed(), sea), ...railway.parts);
    for (const geometry of hills) {
        const ground = new Mesh(geometry, terrain);
        ground.receiveShadow = ground.castShadow = true;
        map.add(ground);
    }

    const telemetry = { ...dispatch(0), bridgeCars: 0 };
    function update(seconds: number, daylight = 0.5) {
        day.value = daylight;
        clock.value = seconds;
        windows.color.setScalar(1.52 - 0.9 * daylight);
        glow.material.opacity = 1 - 0.67 * daylight;
        const state = dispatch(seconds);
        scan.value = state.scan;
        plane.visible = Math.abs(state.scan) < halfX;
        plane.position.x = plane.visible ? state.scan : 0;
        skyline.visible = state.scan > -halfX;
        Object.assign(telemetry, state);
        telemetry.bridgeCars = railway.update(seconds, state);
    }
    update(0);
    return {
        root, anchors: { plaza, surface: map, patrol: railway.patrol }, telemetry, update,
        dispose() {
            root.removeFromParent();
            const materials = new Set<Material>();
            root.traverse(obj => {
                if (obj instanceof Mesh || obj instanceof Points || obj instanceof LineSegments) {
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
