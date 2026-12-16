import * as T from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { createSilhouette } from '../world/occlusion';
import type { Companion } from './motion';
import { articulateLegs, hipHeight, legLength, poseLeg } from './legs';
import { streamer } from './streamers';

// The light atlas stores baked visibility, roughness and a broken shadow edge.
// Keep the room lights, with a separate shape light for the face and oilcloth.
function pigments(paint: T.Texture, normalMap: T.Texture, light: T.Texture) {
    paint.colorSpace = T.SRGBColorSpace;
    for (const map of [paint, normalMap, light]) {
        map.flipY = false;
        map.anisotropy = 4;
    }
    const material = new T.MeshPhongMaterial({
        map: paint,
        normalMap,
        normalScale: new T.Vector2(0.72, -0.72),
        shininess: 26,
        side: T.DoubleSide,
    });
    material.onBeforeCompile = (shader) => {
        shader.uniforms.lightAtlas = { value: light };
        shader.vertexShader =
            'attribute float _finish; varying float finish; varying vec3 rest;\n' +
            shader.vertexShader.replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\nrest=position; finish=_finish;'
            );
        shader.fragmentShader =
            'varying float finish; varying vec3 rest; uniform sampler2D lightAtlas;\n' +
            shader.fragmentShader.replace(
                '#include <opaque_fragment>',
                `
        vec3 data=texture2D(lightAtlas,vMapUv).rgb;
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        vec3 V=normalize(vViewPosition);
        vec3 R=reflect(-V,normal);
        vec3 K=normalize(vec3(-.62,.79,.36));
        float facing=dot(N,K)+.14*(data.b-.7);
        float fill=smoothstep(-.37,-.23,facing);
        float key=smoothstep(.18,.265,facing);
        float fleck=smoothstep(.71,.78,facing);
        float rim=pow(1.-abs(dot(V,normal)),3.);
        float rough=data.g;
        vec3 wash=mix(vec3(.51,.38,.43),vec3(.76,.63,.62),fill);
        wash=mix(wash,vec3(1.06,1.01,.91),key);
        wash+=fleck*vec3(.15,.135,.116);
        vec3 albedo=diffuseColor.rgb;
        vec3 shaded=albedo*wash + min(outgoingLight,albedo*1.3+.01)*.15;
        float sky=smoothstep(.12,.62,R.y);
        float hot=dot(R,normalize(vec3(-.56,.66,.48)));
        float glint=smoothstep(.929-.04*rough,.962+.012*rough,hot);
        float band=smoothstep(.30,.34+.22*rough,R.y)-smoothstep(.53,.568+.21*rough,R.y);
        float edge=rim*smoothstep(-.2,.55,normal.y-normal.x);
        float ao=mix(.22,1.,data.r);
        vec3 amber=vec3(1.,.64,.26);
        vec3 blue=vec3(.51,.74,1.);
        vec2 eye=vec2(abs(rest.x)-.094,rest.y-1.155)/vec2(.031,.076);
        if(finish<1.5){
            // Recessed honey glass. A round catch-light, a bright core and
            // a narrow amber edge, with no full-face bloom.
            float r=length(eye);
            float dotLight=1.-smoothstep(.12,.235,length((eye-vec2(-.21,.46))*vec2(1.,1.78)));
            shaded=mix(vec3(1.,.76,.175),vec3(1.,.30,.026),smoothstep(.42,1.03,r));
            shaded+=vec3(.41,.37,.14)*max(0.,-eye.y)+dotLight*vec3(1.,.78,.48);
            ao=1.;
        }else if(finish<2.5){
            shaded=albedo*vec3(1.6,1.16,.86);ao=1.;
        }else if(finish<3.5){
            float halo=exp(-max(0.,length(eye)-.89)*3.72);
            shaded=albedo*.83+vec3(.014,.018,.027)*sky+vec3(.36,.079,.004)*halo+.034*glint;
        }else if(finish<4.5){
            // Waxed canvas. Broad highlights ride the larger folds.
            shaded+=vec3(.112,.064,.011)*fleck+edge*amber*.22;
        }else if(finish<5.5){
            // Dyed, pebbled leather on the boots.
            shaded+=vec3(.026,.043,.045)*pow(max(0.,hot),6.)+edge*amber*.14;
        }else if(finish<6.5){
            // Satin verdigris with a broad cool sky reflection.
            shaded+=sky*blue*.088+band*.028+glint*vec3(.18,.14,.081)+edge*amber*.29;
        }else if(finish<7.5){
            shaded=albedo*(.54+.27*fill)+rim*.009;
        }else if(finish<8.5){
            shaded+=amber*(.053*pow(max(0.,hot),9.)+.112*edge);
        }else{
            // Brass, oxidised copper, polished piston steel and gunmetal.
            vec3 tint=finish<9.5?vec3(1.,.67,.265):finish<10.5?vec3(1.,.416,.161):
                finish<11.5?vec3(.76,.856,1.):vec3(.48,.62,.8);
            float spec=finish<9.5?.95:finish<10.5?.48:finish<11.5?.82:.36;
            float lower=1.-smoothstep(-.74,-.64,R.y);
            vec3 light=blue*(.09*sky+.41*band)+amber*.105*lower+vec3(.86*glint+.38*edge);
            shaded=shaded*(.65+.26*key)+tint*light*spec*(1.21-.77*rough);
        }
        outgoingLight=shaded*ao;
        #include <opaque_fragment>
        `
            );
    };
    return material;
}

function skin(group: T.Object3D, name: string) {
    const mesh = group.getObjectByName(name);
    if (!(mesh instanceof T.SkinnedMesh)) throw Error('Missing Ray skin ' + name);
    mesh.frustumCulled = false;
    mesh.userData.bayHit = 'halt';
    return mesh;
}

export function buildRay(source: T.Group, paint: T.Texture, normals: T.Texture, light: T.Texture) {
    const rig = new T.Group();
    const body = new T.Group();
    rig.add(body);
    const hero = clone(source);
    body.add(hero);
    const silhouette = createSilhouette();
    const mesh = skin(hero, 'Ray'),
        dome = skin(hero, 'Bell');
    articulateLegs(mesh);
    const material = pigments(paint, normals, light);
    mesh.material = material;
    mesh.castShadow = true;
    silhouette.outline(mesh);
    // A narrow inverted hull follows the skinned normals, including the hem.
    const ink = new T.MeshBasicMaterial({ color: 0x512e24, side: T.BackSide });
    ink.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader.replace(
            '#include <begin_vertex>',
            'vec3 transformed = position + normal * .0024;'
        );
    };
    const edge = new T.SkinnedMesh(mesh.geometry, ink);
    edge.bind(mesh.skeleton, mesh.bindMatrix);
    edge.frustumCulled = false;
    edge.renderOrder = 4;
    mesh.add(edge);
    function bone(name: string) {
        const joint = mesh.skeleton.getBoneByName(name);
        if (!joint) throw Error('Missing Ray bone ' + name);
        return joint;
    }
    const spine = bone('Spine'),
        head = bone('Head'),
        cape = bone('Cape');
    const restPitch = spine.rotation.x;
    const limbs = ['R', 'L'].map((key, i) => ({
        side: i * 2 - 1,
        shoulder: bone('Arm' + key),
        hip: bone('Hip' + key),
        knee: bone('Knee' + key),
        boot: bone('Boot' + key),
        eye: bone('Eye' + key),
    }));
    const silk = new T.MeshPhongMaterial({
        side: T.DoubleSide,
        shininess: 16,
        specular: 0x472016,
    });
    silk.onBeforeCompile = (shader) => {
        shader.vertexShader =
            'varying vec2 ribbon;\n' +
            shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nribbon=uv;');
        shader.fragmentShader =
            'varying vec2 ribbon;\n' +
            shader.fragmentShader
                .replace(
                    '#include <color_fragment>',
                    `
            float x=abs(ribbon.x*2.-1.);
            float y=ribbon.y;
            float w=clamp(fwidth(x)*.52,.004,.07);
            float aa=clamp(fwidth(y)*.56,.0007,.009);
            float piping=1.-smoothstep(.022-w,.022+w,abs(x-.802));
            float chevron=min(abs(y-.109),abs(y-.159));
            float trim=(1.-smoothstep(.009-aa,.009+aa,chevron))*(1.-smoothstep(.79,.83,x));
            vec2 mark=vec2(x/.235,(y-.23)/.033);
            float diamond=1.-smoothstep(.87,1.08,abs(mark.x)+abs(mark.y));
            vec3 red=mix(vec3(.71,.057,.022),vec3(.34,.012,.007),smoothstep(.65,1.,x));
            diffuseColor.rgb=mix(red,vec3(1.,.636,.129),max(diamond,max(piping,trim)));
        `
                )
                .replace(
                    '#include <opaque_fragment>',
                    `
            outgoingLight=.72*outgoingLight+.3*diffuseColor.rgb;
            #include <opaque_fragment>
        `
                );
    };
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

    dome.material = glass;
    const ribbons = [-1, 1].map((side) => {
        const ribbon = streamer(side);
        const cloth = new T.Mesh(ribbon.geometry, silk);
        cloth.castShadow = true;
        cloth.userData.bayHit = 'halt';
        silhouette.outline(cloth);
        body.add(cloth);
        return { ...ribbon, cloth };
    });
    const shadowMaterial = new T.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        uniforms: { strength: { value: 1 } },
        vertexShader:
            'varying vec2 p; void main(){p=uv-.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader:
            'uniform float strength; varying vec2 p;void main(){gl_FragColor=vec4(.08,.04,.09,.51*strength*(1.-smoothstep(.03,.49,length(p))));}',
    });
    const shadow = new T.Mesh(new T.PlaneGeometry(1.25, 0.94), shadowMaterial);
    shadow.rotation.x = -Math.PI / 2;
    rig.add(shadow);
    const strideRate = 4.65;
    const footfall = (distance: number) => Math.floor((distance * strideRate) / Math.PI + 0.5);
    let time = 0,
        pull = 0,
        pace = 0;
    function animate(dt: number, ray: Companion, clearance: number) {
        time += dt;
        shadow.position.y = -clearance;
        shadowMaterial.uniforms.strength.value = 1 / (1 + 3 * clearance);
        const air = ray.airborne ? T.MathUtils.smoothstep(clearance, 0, 0.21) : 0;
        const dip = ray.compression;
        const crouch = Math.min(1, dip / 0.115);
        const groundPace = ray.airborne ? 0 : Math.min(1, ray.speed / 3.5);
        pace += (groundPace - pace) * (1 - Math.exp(-dt * 18));
        const gait = pace * (1 - air) * (1 - 0.75 * crouch);
        const phase = ray.distance * strideRate,
            stride = Math.sin(phase) * gait,
            breath = Math.sin(time * 2.5);
        const t = ray.flightPhase;
        const grab = ray.climbing === null ? 0 : 1 - T.MathUtils.smoothstep(ray.climbing, 0.25, 0.94);
        pull += (grab - pull) * (1 - Math.exp(-dt * 28));
        const tuck = air * Math.sin(Math.PI * t);
        const sweep = air * (1 - T.MathUtils.smoothstep(t, 0.26, 0.86));
        const lead = Math.sin(phase) < 0 ? -1 : 1;
        const run = Math.min(1, ray.speed / 4.4);
        // Rotate the trunk about the hips. Hips move back under load while
        // the planted boots stay put; the chest and arms balance the weight.
        const lean = 0.21 * crouch + 0.1 * run * tuck + 0.13 * pull;
        const back = 0.48 * dip;
        const c = Math.cos(lean), s = Math.sin(lean);
        spine.rotation.x = restPitch + lean;
        spine.position.y = hipHeight * (1 - c);
        spine.position.z = -hipHeight * s - back;
        const breathLift = ray.preparing || ray.airborne || ray.landing ? 0 : 0.006 * (1 + breath) * (1 - gait);
        body.position.y = breathLift + 0.026 * gait * Math.cos(phase) ** 2 - dip;
        body.rotation.y = 0.101 * stride;

        // Blender's local Y is -Z in the bay. Drive the rest rig by actual
        // ground distance, so footfalls and stride stay in sync on a slow frame.
        head.rotation.set(
            0.017 * breath + 0.062 * gait - 0.48 * lean - 0.08 * tuck - 0.12 * pull,
            0.044 * stride - 0.029 * Math.sin(time * 1.72),
            -0.083 * stride + 0.115 * Math.sin(time * 0.93) * (1 - pace)
        );
        cape.rotation.x = 0.078 * gait - 0.017 * breath * (1 - gait) + 0.13 * air - 0.52 * lean;
        const yaw = rig.rotation.y + body.rotation.y;
        // The two pins sit 0.762 m up, 0.439 m behind Ray's origin.
        const pinY = (0.762 - hipHeight) * (c - 1) + 0.439 * s;
        const pinZ = (0.762 - hipHeight) * s + 0.439 * (1 - c) - back;
        for (const ribbon of ribbons) {
            const { x, y, z } = rig.position;
            ribbon.cloth.position.set(0, pinY, pinZ);
            ribbon.update(dt, yaw, x + pinZ * Math.sin(yaw), y + body.position.y + pinY, z + pinZ * Math.cos(yaw));
        }
        for (const { side, shoulder, hip, knee, boot, eye } of limbs) {
            eye.scale.z = 1 - 0.94 * Math.max(0, 1 - Math.abs((time % 4.6) - 3.6) * 8);
            const lift = gait * Math.max(0, side * Math.cos(phase));
            const split = side * lead * run;
            shoulder.rotation.x = side * (0.767 * stride + 0.021 * breath * (1 - pace))
                + (ray.preparing ? 0.46 : -0.36) * crouch - 0.69 * sweep + 0.34 * split * tuck - 0.8 * pull;
            shoulder.rotation.y = -side * (0.12 * crouch + air * (0.42 - 0.31 * pull));
            const reach = back + 0.213 * side * stride + tuck * (0.028 + split * 0.112);
            const drop = legLength + body.position.y - 0.105 * lift - (0.095 + split * 0.018) * tuck;
            poseLeg(hip, knee, boot, reach, drop, 0.34 * lift + (0.24 - 0.18 * split) * tuck, lean);
        }
    }
    function dispose() {
        for (const resource of [
            material,
            glass,
            ink,
            shadow.geometry,
            shadowMaterial,
            silhouette,
            silk,
            mesh.geometry,
            mesh.skeleton,
            ...ribbons.map((r) => r.geometry),
        ])
            resource.dispose();
        if (dome.skeleton !== mesh.skeleton) dome.skeleton.dispose();
    }
    return { rig, animate, footfall, dispose };
}
