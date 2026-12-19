import * as T from 'three';
import { clone } from 'three/examples/jsm/utils/SkeletonUtils.js';
import { createSilhouette } from '../world/occlusion';
import type { Companion } from './motion';
import { articulateLimbs, bootLift, hipHeight, legLength, minimumAnkleDrop, poseLeg, sleeveAngle } from './legs';
import { pelvisHeight, runSpeed, sprintSpeed, stride } from './gait';
import { ledgeAt, surface } from '../world/land';
import { berth, helm } from './seaTrial';
import { glove } from './helmPose';
import type { SeatPose } from './seatMotion';
import { streamer } from './streamers';
import { ladder } from '../world/pier';
import { skyUniforms } from '../world/daylight';

// The light atlas stores baked visibility, roughness and a broken shadow edge.
// Keep the room lights, with a separate shape light for the face and oilcloth.
function pigments(paint: T.Texture, normalMap: T.Texture, light: T.Texture, sea: T.Vector2) {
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
        shader.uniforms.bayLight = skyUniforms.bayLight;
        shader.uniforms.sea = { value: sea };
        shader.vertexShader =
            'attribute float _finish; varying float finish, elevation; varying vec3 rest;\n' +
            shader.vertexShader.replace(
                '#include <begin_vertex>',
                '#include <begin_vertex>\nrest=position; finish=_finish;'
            ).replace(
                '#include <project_vertex>',
                '#include <project_vertex>\nelevation=(modelMatrix*vec4(transformed,1.)).y;'
            );
        shader.fragmentShader =
            'varying float finish, elevation; varying vec3 rest; uniform sampler2D lightAtlas; uniform vec3 bayLight; uniform vec2 sea;\n' +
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
        if(sea.y>.001 && finish>2.5){
            float day=max(bayLight.x,bayLight.y);
            float wet=1.-smoothstep(-.05,.32,elevation-sea.x);
            float below=1.-smoothstep(-.16,.015,elevation-sea.x);
            vec3 night=vec3(.34,.46,.68)+vec3(.11,.12,.18)*sky;
            vec3 immersed=outgoingLight*mix(night,vec3(1.),day)*(1.-.30*wet);
            immersed+=vec3(.058,.16,.21)*wet*(.26+.74*rim);
            immersed=mix(immersed,vec3(.008,.19,.26)*(.36+.64*day),below*.88);
            outgoingLight=mix(outgoingLight,immersed,sea.y);
        }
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
    return mesh;
}

export function buildRay(source: T.Group, paint: T.Texture, normals: T.Texture, light: T.Texture) {
    const rig = new T.Group();
    const body = new T.Group();
    rig.add(body);
    // Tapping Ray is a stop gesture. Follow the body and hat with small hit
    // volumes instead of skinning the entire animated costume on the CPU.
    const hitMaterial = new T.MeshBasicMaterial({ visible: false });
    const coatHit = new T.Mesh(new T.CapsuleGeometry(0.41, 0.8, 4, 10), hitMaterial);
    const hatHit = new T.Mesh(new T.CylinderGeometry(0.34, 0.69, 0.3, 12), hitMaterial);
    coatHit.position.y = 0.8;
    hatHit.position.y = 1.34;
    coatHit.userData.bayHit = hatHit.userData.bayHit = 'halt';
    body.add(coatHit, hatHit);
    const hero = clone(source);
    body.add(hero);
    const silhouette = createSilhouette();
    const mesh = skin(hero, 'Ray'),
        dome = skin(hero, 'Bell');
    const panels = articulateLimbs(mesh);
    const sea = new T.Vector2();
    const material = pigments(paint, normals, light, sea);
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
    const capeHeight = cape.position.z - hipHeight;
    cape.rotation.order = 'YXZ';
    spine.attach(coatHit);
    head.attach(hatHit);
    const limbs = ['R', 'L'].map((key, i) => {
        const side = i * 2 - 1;
        const hip = bone('Hip' + key);
        hip.rotation.order = 'YZX';
        return {
            side, hip, grip: glove(side), panel: panels[i],
            shoulder: bone('Arm' + key),
            elbow: bone('Elbow' + key),
            elbowAxis: new T.Vector3(Math.cos(sleeveAngle), 0, side * Math.sin(sleeveAngle)),
            knee: bone('Knee' + key),
            boot: bone('Boot' + key),
            eye: bone('Eye' + key),
        };
    });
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
    const { clamp, smoothstep, lerp } = T.MathUtils;
    const palm = new T.Vector3(), handTarget = new T.Vector3(), inverse = new T.Quaternion();
    let time = 0, pull = 0;
    function animate(dt: number, ray: Companion, clearance: number, sink = 0, rest?: SeatPose) {
        time += dt;
        const { swim } = ray;
        sea.set(swim.level, swim.active ? smoothstep(swim.level - swim.height, .08, .62) : 0);
        const floating = smoothstep(swim.blend, 0, 1);
        const pullUp = swim.grip;
        const stand = Math.sin(Math.PI * swim.stand);
        const paddle = floating * swim.effort;
        const hands = Math.max(floating, pullUp);
        const weight = Math.max(hands, swim.stepping);
        shadow.visible = !rest && !ray.trial.active && !swim.active;
        silhouette.setVisible(!rest && !ray.trial.active && !swim.active);
        shadow.position.y = sink - clearance;
        shadowMaterial.uniforms.strength.value = 1 / (1 + 3 * clearance);
        const { gait, trial } = ray;
        const { wheel, grab, stepWeight } = trial;
        const sit = rest?.sit ?? trial.sit;
        const wind = Math.min(1, Math.abs(trial.speed) / 7);
        const steering = sit * wheel * wind;
        const stop = gait.stopping;
        const brace = stop?.brace ?? 0, tip = stop?.tip ?? 0, settle = stop?.settle ?? 0;
        const shift = stop?.shift ?? 0;
        const absorb = stop?.absorb ?? 0;
        const dip = ray.compression + 0.022 * brace + 0.028 * tip + 0.051 * absorb + .067 * stand;
        const crouch = Math.min(1, dip / 0.115);
        const speed = ray.airborne ? ray.speed : gait.speed;
        const moving = smoothstep(speed, 0.02, 1.25);
        const run = smoothstep(speed, 1.5, runSpeed);
        const sprint = smoothstep(speed, runSpeed, sprintSpeed);
        const breath = Math.sin(time * (rest ? 1.62 : 2.5));

        // Carry the support foot through take-off. Start reaching for the next
        // surface before impact, even if it is higher than the take-off point.
        const prep = smoothstep(ray.preparation, 0.12, 0.95);
        const climb = ray.climbing;
        const climbGrip = climb === null ? 0 : 1 - smoothstep(climb, 0.3, 0.96);
        pull += (climbGrip - pull) * (1 - Math.exp(-dt * 30));
        const release = smoothstep(ray.flightTime, 0, 0.12);
        const air = !ray.airborne ? 0 : climb !== null ? 1 - smoothstep(climb, 0.7, 1)
            : smoothstep(ray.timeToGround, 0, 0.18) * (ray.jumping ? 1 : release);
        const flight = air * release;
        const jump = Math.max(prep, air);
        const tuck = ray.jumping ? air * Math.sin(Math.PI * ray.flightPhase) : 0;
        const rise = ray.jumping ? flight * (1 - smoothstep(ray.flightPhase, 0.18, 0.82)) : 0;
        const reaching = ray.airborne && (ray.jumping || release === 1);
        const free = run * tuck * (1 - pull);
        const spread = smoothstep(free, 0, 0.85);
        // Short strides keep the ankle underneath the chassis even at the apex.
        const beside = free * free * smoothstep(run, 0.72, 0.99);
        const step = reaching ? (gait.lead === 1 ? 0 : 1) : gait.steps % 2;
        const contact = (1 - stepWeight) * (1 - trial.feet) * moving * (1 - jump) * (1 - 0.62 * crouch) * (1 - (stop?.plant ?? 0));
        const swing = Math.cos(step * Math.PI + 0.33) * contact;
        const drive = gait.drive * (1 - jump);

        // Keep the hips centred over the supporting boot. The torso pitches
        // into acceleration and banks on turns, independently of the camera.
        const walkLean = 0.066 * moving + 0.105 * run + 0.115 * sprint + 0.11 * drive
            + 0.21 * crouch + 0.085 * run * tuck + 0.18 * pull
            - 0.10 * brace + 0.36 * tip - 0.105 * settle + .057 * grab
            + sit * (.033 * wind + .063 * Math.max(0, trial.thrust - wind));
        const lean = rest ? rest.pitch + .013*breath*sit : lerp(lerp(walkLean + .16 * stand, .28 + swim.effort * (.41 - .09 * swim.pull), floating),
            .16 + .2 * smoothstep(swim.progress, .54, .76), pullUp);
        const bank = (-gait.turn * (0.04 + 0.135 * run) * moving + 0.034 * swing
            - (stop?.side ?? 0) * 0.025 * tip - 0.125 * shift + .137 * steering) * (1 - weight)
            - swim.turn * .115 * floating + swim.sway;
        const back = 0.48 * dip - 0.019 * drive + 0.041 * brace - 0.075 * tip;
        const c = Math.cos(lean), s = Math.sin(lean), cb = Math.cos(bank), sb = Math.sin(bank);
        spine.rotation.set(restPitch + lean, -bank, 0);
        spine.position.set(hipHeight * sb, hipHeight * (1 - cb * c), -hipHeight * cb * s - back);
        const idle = ray.preparing || ray.airborne || ray.landing ? 0 : (1 - moving) * Math.max(0, 1 - tip);
        body.position.y = 0.006 * (1 + breath) * idle + pelvisHeight(step % 1, speed) * contact - dip;
        body.rotation.y = (0.07 + 0.07 * run) * swing + 0.105 * gait.lead * run * tuck + 0.11 * shift;
        body.rotation.y *= 1 - weight;
        body.position.y *= 1 - weight;

        if (trial.active || rest) {
            body.position.y *= (1 - sit) * (1 - stepWeight);
            body.rotation.y *= (1 - sit) * (1 - stepWeight);
        }
        head.rotation.set(
            0.017 * breath - (rest ? .22 : .54 + .51 * floating) * lean - 0.08 * tuck - 0.08 * pull + 0.14 * (stop?.nod ?? 0) - 0.04 * settle,
            0.44 * bank - 0.029 * Math.sin(time * 1.72) * idle,
            -0.65 * body.rotation.y + 0.115 * Math.sin(time * 0.93) * idle + 0.13 * gait.turn + .46 * steering
                + .38 * floating * swim.turn
        );
        // The collar follows the shoulders through the existing skin weights.
        // Keep the lower panels over the hips as the chest pitches and banks.
        const flex = Math.max(crouch, moving, tuck, pull, tip);
        const drape = capeHeight + 0.033 * flex + 0.073 * sit + .03 * trial.feet + .048 * weight;
        cape.rotation.set(-lean * (1 - .8 * floating), bank, 0);
        cape.position.set(drape * sb, drape * cb * s, hipHeight + drape * cb * c);
        cape.scale.x = 1 + 0.035 * flex - .07 * floating;
        const yaw = rig.rotation.y + body.rotation.y;
        const forwardX = Math.sin(yaw), forwardZ = Math.cos(yaw);
        // Sample the slope under the boots, keeping the pose local to this
        // surface so a neighbouring ledge cannot pull a foot through the air.
        const terrain = !rest && !ray.trial.active && !swim.climbing && !swim.afloat && clearance < 0.2 && !ledgeAt(ray.x, ray.z);
        const ground = terrain ? surface(ray.x, ray.z) : 0;
        const slope = (x: number, z: number) => terrain
            ? clamp((surface(ray.x + x * 0.22, ray.z + z * 0.22) - ground) / 0.22, -0.4, 0.4)
                * (1 - smoothstep(clearance, 0, 0.2)) : 0;
        const grade = slope(forwardX, forwardZ);
        const cross = slope(forwardZ, -forwardX);
        const pitch = Math.atan(grade);
        const roll = -Math.atan(cross * Math.cos(pitch));
        // On a cross slope the uphill sole edge is higher than the ankle's
        // centreline. Rotate around the sole, not the boot joint 16 cm up.
        const ankleRise = (hipHeight - legLength) * (Math.hypot(1, grade, cross) - 1);
        const minDrop = minimumAnkleDrop(lean);
        const highFoot = Math.abs(cross - sb * c) * Math.abs(limbs[0].hip.position.x)
            + Math.abs(grade) * 0.22 + ankleRise;
        body.position.y = Math.max(body.position.y, minDrop + highFoot - legLength);

        // Tilt both ribbon pins about the same hip pivot as the pack.
        for (let i = 0; i < ribbons.length; i++) {
            const ribbon = ribbons[i];
            const lateral = limbs[i].side * 0.258, height = 0.762 - hipHeight;
            const up = lateral * sb + height * cb;
            const pinX = lateral * (cb - 1) - height * sb;
            const pinY = up * c + 0.439 * s - height;
            const pinZ = up * s + 0.439 * (1 - c) - back;
            ribbon.cloth.position.set(pinX, pinY, pinZ);
            ribbon.update(dt, yaw, rig.position.x + pinZ * forwardX + pinX * forwardZ,
                rig.position.y + body.position.y + pinY, rig.position.z + pinZ * forwardZ - pinX * forwardX,
                rest ? { seat: sit, speed: 0, pinY, cushion: true } :
                    trial.active ? { seat: trial.feet, speed: wind, turn: steering, pinY } : undefined,
                swim.active ? swim.level : undefined);
        }
        if (trial.grip || grab || hands || stand) inverse.copy(spine.quaternion).invert();
        for (const { side, grip, shoulder, elbow, elbowAxis, hip, knee, boot, eye, panel } of limbs) {
            eye.scale.z = 1 - 0.94 * Math.max(0, 1 - Math.abs((time % 4.6) - 3.6) * 8);
            const leading = side === gait.lead;
            const counter = side * swing;
            const bend = (0.19 * moving + 0.51 * run + 0.22 * sprint) * (1 - 0.56 * jump)
                + 0.27 * crouch + 0.32 * pull;
            elbow.quaternion.setFromAxisAngle(elbowAxis, -bend);
            shoulder.rotation.z = 0;
            shoulder.rotation.x = (0.43 + 0.24 * run + 0.09 * sprint) * counter + 0.31 * bend
                + (ray.preparing ? 0.54 : -0.38) * crouch - 0.60 * rise - 0.98 * pull
                + (leading ? 0.52 : -0.52) * run * jump + side * 0.021 * breath * idle
                - 0.42 * brace + 0.58 * tip + 0.58 * side * shift - 0.26 * settle;
            shoulder.rotation.y = -side * (0.065 * moving + 0.12 * crouch + 0.34 * flight - 0.23 * pull
                + 0.24 * brace + 0.46 * tip + 0.12 * settle) - 0.4 * bank;

            const rail = grab && side === (trial.leaving ? -1 : 1);
            if (rest) {
                // Both hands reach ahead for balance, then lower beside the knees.
                palm.set(side*(.117-.052*rest.brace), -.23+.022*side-.123*rest.brace, -.33+.134*rest.brace);
                grip(0, Math.max(sit, rest.brace), shoulder.quaternion, elbow.quaternion, palm);
            }
            if (swim.climbing) shoulder.rotation.x += side * swim.sway * 3.8;
            if (hands || stand) {
                // Forward reach, broad sweep, fold the elbows in and glide.
                // World-horizontal targets keep the hands on the waterline.
                swim.handStroke(side, palm);
                if (stand) palm.lerp(handTarget.set(side * .224, .37, .19), stand);
                if (pullUp) {
                    const hand = swim.hand(side);
                    palm.lerp(handTarget.set(side * (ladder.half + hand.out) + ladder.z - ray.z,
                        hand.y - rig.position.y, ray.x - hand.x), smoothstep(swim.progress, .08, .17));
                }
                palm.y -= body.position.y;
                palm.sub(spine.position).applyQuaternion(inverse).sub(shoulder.position);
                grip(0, Math.max(hands, stand), shoulder.quaternion, elbow.quaternion, palm);
            }
            if (trial.grip || rail) {
                // Transform world contacts back through the current lean and
                // bank, so the steering hands don't drift with the shoulders.
                if (rail) {
                    const facing = trial.leaving ? -1 : 1;
                    const along = ray.x - berth.x;
                    palm.set((berth.z + .815 - ray.z) * facing, 1.06 - trial.height,
                        (along - clamp(along, 2.58, 2.78)) * facing);
                } else {
                    palm.set(side * helm.radius * Math.cos(wheel),
                        helm.wheelY - trial.height - side * helm.radius * Math.sin(wheel), helm.reach);
                }
                palm.y -= body.position.y;
                palm.sub(spine.position).applyQuaternion(inverse).sub(shoulder.position);
                grip(wheel, rail ? grab : trial.grip, shoulder.quaternion, elbow.quaternion, palm);
            }
            const foot = stride((step + (side < 0 ? 1 : 0)) % 2, speed);
            // The driving knee peaks first. The trailing heel folds later
            // as the front leg opens for impact.
            const kneeLift = leading ? 0.077 * jump + 0.048 * rise : 0.064 * flight - 0.047 * rise;
            let reach = back + contact * foot.reach + 0.032 * tuck
                + (leading ? 0.154 * jump + 0.025 * tuck : -0.184 * jump - 0.045 * flight - 0.045 * rise) * run
                + (leading ? 0.13 : -0.045) * pull;
            let stepLift = contact * foot.lift * (1 + swim.wade * .95);
            if (stop) {
                const front = side === stop.side;
                reach += stop.plant * (front ? stop.frontReach : stop.rearReach);
                stepLift += stop.plant * (front ? stop.frontLift : stop.rearLift);
            }
            const lift = stepLift + (0.1 - 0.026 * run) * tuck
                + kneeLift * run + (leading ? 0.067 : 0) * pull;
            const tilt = contact * foot.tilt + 0.21 * tuck + (leading ? -0.17 : 0.24) * run * flight;
            const floor = grade * (reach - back) + cross * hip.position.x + ankleRise;
            const standing = legLength + body.position.y + hip.position.x * sb * c - floor - (rest?.compression ?? 0);
            // Swing the knee out before tucking. Once the cuff is beside the
            // chassis it can rise above the clearance for a planted boot.
            hip.rotation.z = side * (leading ? 0.39 : 0.15) * spread;
            const room = standing - minDrop + (leading ? 0.091 : 0.058) * beside;
            const raised = bootLift(lift, room, tilt - pitch, roll);
            const planted = 1 - smoothstep(raised, 0, 0.08);
            // When the knee is already folded, limit toe-down rotation to
            // the clearance left under the 25 cm toe of the boot.
            const toe = Math.min(tilt, raised / 0.25);
            hip.rotation.y = bank;
            boot.rotation.y = roll * planted;
            let drop = standing - raised;
            if (stepWeight) {
                const crossing = trial.boot(side);
                reach = T.MathUtils.lerp(reach, crossing.reach, stepWeight);
                drop = T.MathUtils.lerp(drop, legLength + trial.height - .4 - crossing.raised, stepWeight);
            }
            if (weight) {
                const kick = swim.kick * paddle;
                const leg = swim.stepping;
                hip.rotation.z += side * (.12 * floating + .49 * kick);
                reach = lerp(reach, -.077 - .17 * swim.effort + .26 * kick, floating);
                drop = lerp(drop, .251 - .099 * swim.effort - .012 * kick, floating);
                if (leg) {
                    const contact = swim.boot(side);
                    reach = lerp(reach, ray.x - contact.x, leg);
                    const plantedDrop = legLength + ray.y - contact.y + hip.position.x * sb * c;
                    drop = lerp(drop, clamp(plantedDrop, .153, .368), leg);
                    stepLift += contact.swing * .09;
                }
            }
            const plant = rest ? sit : trial.feet;
            const tuckBoot = .054 * Math.sin(Math.PI * plant);
            // The heel hangs just past the seat edge. Preserve the natural ankle angle.
            const forward = rest ? .195 + .012*side : helm.foot;
            const below = rest ? .224 - .006*side : helm.drop;
            poseLeg(hip, knee, boot, lerp(reach, forward, plant),
                lerp(drop, below, sit) - tuckBoot - .025 * (plant - sit),
                lerp((toe - pitch * planted) * (1 - plant) * (1 - stepWeight), .26 + .58 * swim.effort, floating)
                    + (rest ? (.103-.028*side)*sit : 0), lean);
            const kneeDrive = smoothstep(-hip.rotation.x - lean, 0.8, 1.9);
            const pressure = (0.62 * sit + 0.2 * kneeDrive + (leading ? 0.8 * spread : 0)) * (1 - floating);
            panel.update(dt, pressure, speed, ray.verticalSpeed, gait.turn, drive, stepLift, tip);
        }
    }
    function dispose() {
        for (const resource of [
            material,
            coatHit.geometry,
            hatHit.geometry,
            hitMaterial,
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
    return { rig, animate, dispose };
}
