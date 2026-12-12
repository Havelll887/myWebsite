import * as T from 'three';
import { createSilhouette } from '../world/occlusion';
import { Batch, type XYZ } from '../world/batch';
import { noiseGLSL } from '../world/Ocean';
import { streamer } from './streamers';
import * as parts from './explorer';

// Paint wear is sampled in the joint's own coordinates, so it tracks each
// moving part and leaves the brass and oiled cloth untouched.
const patina: T.MeshPhongMaterial['onBeforeCompile'] = (shader) => {
    shader.vertexShader =
        'varying vec3 vLocal;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vLocal=position;');
    shader.fragmentShader =
        'varying vec3 vLocal;\n' +
        noiseGLSL +
        '\n' +
        shader.fragmentShader
            .replace(
                '#include <color_fragment>',
                `
        #include <color_fragment>
        vec2 p = (vLocal.xz+vLocal.y*vec2(.29,1.84))*13.;
        float salt = grain(p)+.52*grain(p*3.53)+.28*grain(p*9.1);
        float enamel = step(.038,diffuseColor.g-diffuseColor.r);
        float nick = smoothstep(1.294,1.371,salt);
        diffuseColor.rgb *= 0.86+.16*salt;
        diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.52,.213,.052),nick*enamel);
        `
            )
            .replace(
                '#include <opaque_fragment>',
                `
        float rim=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
        outgoingLight += rim*vec3(.19,.089,.033)*smoothstep(-.4,.52,normal.y-normal.x);
        #include <opaque_fragment>
        `
            );
};

// The joint axes use local +Z for the face and -Z for the field pack.
export function buildRay() {
    const rig = new T.Group();
    const silhouette = createSilhouette();
    const enamel = new T.MeshPhongMaterial({ vertexColors: true, shininess: 24, specular: 0x47413a });
    enamel.onBeforeCompile = patina;
    const fabric = new T.MeshPhongMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        shininess: 14,
        specular: 0x423118,
        emissive: 0x532400,
    });
    const silk = new T.MeshPhongMaterial({
        vertexColors: true,
        side: T.DoubleSide,
        emissive: 0x621605,
        shininess: 14,
        specular: 0x644326,
    });
    const led = new T.MeshBasicMaterial({ vertexColors: true });
    const glass = new T.MeshPhongMaterial({
        color: '#a7deff',
        specular: 0xffffff,
        shininess: 48,
        transparent: true,
        depthWrite: false,
        opacity: 0.32,
    });
    glass.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
          vec3 viewDir=normalize(vViewPosition);
          float fresnel=pow(1.-abs(dot(normal,viewDir)),2.);
          vec3 reflection=reflect(-viewDir,normal);
          float glint=smoothstep(.923,.991,dot(reflection,normalize(vec3(-.72,.67,.13))));
          float sky=smoothstep(.15,.46,reflection.y);
          outgoingLight=mix(vec3(1.,.4,.1),vec3(.6,.81,1.),sky)+.65*fresnel+1.8*glint;
          diffuseColor.a=.12+.2*sky+.41*fresnel+.55*glint;
          #include <opaque_fragment>
        `
        );
    };
    fabric.onBeforeCompile = (shader) => {
        shader.fragmentShader = shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
          float fold=smoothstep(-.2,.35,dot(normal,vec3(-.78,.62,.26)));
          outgoingLight*=mix(vec3(.93,.74,.65),vec3(1.31,1.27,1.12),fold);
          #include <opaque_fragment>
        `
        );
    };
    const screen = new T.MeshPhongMaterial({
        color: '#201820',
        emissive: '#100a11',
        specular: 0x35272a,
        shininess: 24,
    });
    screen.onBeforeCompile = (shader) => {
        shader.vertexShader =
            'varying vec3 facePos;\n' +
            shader.vertexShader.replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\n facePos=position;'
            );
        shader.fragmentShader =
            'varying vec3 facePos;\n' +
            shader.fragmentShader.replace(
                '#include <opaque_fragment>',
                `
          vec2 delta = vec2(abs(facePos.x)-.429,facePos.y+.053);
          outgoingLight += vec3(.48,.104,.009)*exp(-dot(delta*vec2(5.,2.7),delta*vec2(5.,2.7)));
          #include <opaque_fragment>
        `
            );
    };
    const geometries: T.BufferGeometry[] = [];
    function joint(parent: T.Group, at: XYZ) {
        const bone = new T.Group();
        bone.position.set(...at);
        parent.add(bone);
        return bone;
    }
    function mount(parent: T.Group, geometry: T.BufferGeometry, material: T.Material) {
        const mesh = new T.Mesh(geometry, material);
        mesh.userData.bayHit = 'halt';
        mesh.castShadow = material === enamel || material === fabric || material === silk;
        if (!material.transparent) silhouette.outline(mesh);
        geometries.push(geometry);
        parent.add(mesh);
        return mesh;
    }
    function bake(parent: T.Group, build: (b: Batch) => void, material: T.Material = enamel) {
        const b = new Batch();
        build(b);
        return mount(parent, b.geometry(), material);
    }
    const body = joint(rig, [0, 0, 0]);
    const head = joint(body, [0, 1.125, 0]);
    const hat = joint(head, [0, 0.097, 0]);
    hat.rotation.x = -0.12;
    bake(head, parts.faceShell);
    bake(hat, parts.helmet);
    bake(hat, parts.lamp, led);
    const dome = mount(hat, new T.SphereGeometry(0.23, 48, 20, 0, Math.PI * 2, 0, Math.PI / 2), glass);
    dome.position.y = 0.253;
    const face = mount(head, new T.SphereGeometry(1, 40, 24), screen);
    face.position.set(0, -0.009, 0.115);
    face.scale.set(0.24, 0.186, 0.2);
    const eyes = joint(head, [0, -0.018, 0.297]);
    bake(eyes, parts.lights, led);
    bake(body, parts.torso);
    bake(body, parts.sunBadge, led);
    const coat = bake(body, parts.raincoat, fabric);

    const ribbons = [-1, 1].map((side) => {
        const ribbon = streamer(side);
        mount(body, ribbon.geometry, silk);
        return ribbon;
    });
    const limbs = [-1, 1].map((side) => {
        const shoulder = joint(body, [side * 0.199, 0.764, 0.004]);
        const hip = joint(body, [side * 0.147, 0.471, 0]);
        const boot = joint(hip, [0, -0.31, 0]);
        bake(shoulder, (b) => parts.arm(b, side));
        bake(hip, (b) => parts.leg(b, side));
        bake(boot, (b) => parts.shoe(b, side));
        return { side, shoulder, hip, boot };
    });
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
        body.position.y = 0.006 * (1 + breath) * (1 - pace) + 0.026 * pace * Math.cos(phase) ** 2;
        body.rotation.y = 0.101 * stride;
        head.rotation.set(
            -0.195 + 0.085 * pace + 0.024 * breath,
            -0.074 * stride + 0.115 * Math.sin(0.93 * time) * (1 - pace),
            0.044 * Math.sin(time * 1.72) - stride * 0.044
        );
        eyes.scale.y = 1 - 0.94 * Math.max(0, 1 - Math.abs((time % 4.6) - 3.6) * 8);
        coat.rotation.y = -0.13 * stride;
        coat.scale.z = 1 + 0.118 * pace + 0.024 * breath;
        for (const ribbon of ribbons) {
            const { x, y, z } = rig.position;
            ribbon.update(dt, time, pace, rig.rotation.y + body.rotation.y, x, y, z);
        }
        for (const { side, shoulder, hip, boot } of limbs) {
            const lift = pace * Math.max(0, side * Math.cos(phase));
            shoulder.rotation.set(0.73 * side * stride, 0, side * (0.569 + 0.053 * breath + 0.077 * pace));
            // Extend the piston on the supporting foot as the hips travel
            // past it. Only the returning foot lifts from the ground.
            const reach = 0.217 * side * stride;
            const drop = 0.31 + body.position.y - 0.119 * lift;
            hip.rotation.x = -Math.atan2(reach, drop);
            boot.position.y = -Math.hypot(reach, drop);
            boot.rotation.x = -hip.rotation.x + 0.42 * lift;
        }
    }
    function dispose() {
        for (const resource of [
            ...geometries,
            silhouette,
            enamel,
            fabric,
            silk,
            led,
            glass,
            screen,
            shadow.geometry,
            shadowMaterial,
        ])
            resource.dispose();
    }
    return { rig, animate, footfall, dispose };
}
