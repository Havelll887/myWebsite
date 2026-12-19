import { useLayoutEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { AdditiveBlending, DoubleSide, Group, MathUtils, Mesh, MeshPhongMaterial } from 'three';
import { BayModel } from '../models';
import type { DriveSession } from '../player/Driver';
import { bearing, foundation } from '../player/towerVisit';
import { staticRaycast } from '../player/picking';
import { tower } from './land';
import { noiseGLSL } from './Ocean';
import { bindDaylight } from './cabinLight';
import { cabinDaylight } from './bayTime';
import plan from './beacon.json';

type Finish = MeshPhongMaterial['onBeforeCompile'];
const deck = plan.steps * plan.rise;
// Positions in tower space. Evaluate only on the stairwell surfaces so the
// six lights don't add six full-scene light passes or shadow maps.
const lamps = plan.lamps.map(i => {
    const a = 2 * Math.PI * plan.turns * i / plan.steps, h = i * plan.rise + 1.53;
    const r = 1.688 - .0254 * h - .148;
    return `    lamp += pool(p - vec3(${(r * Math.sin(a)).toFixed(4)},${h.toFixed(3)},${(r * Math.cos(a)).toFixed(4)}));`;
}).join('\n');
const well = noiseGLSL + `
varying vec3 masonry, localN;
float pool(vec3 v){
    float d=dot(v,v);
    return (.11+.85*max(0.,dot(normalize(localN),-v)*inversesqrt(d+.01)))/(.084+d*2.8);
}
vec3 indirect(vec3 p){
    float lamp=0.;
${lamps}
    float sky=.06+.17*cabinDay;
    float top=smoothstep(9.8,12.1,p.y);
    vec3 ambient=vec3(.68,.85,1.)*sky*(1.+top+.48*localN.y);
    return ambient+vec3(1.,.51,.17)*lamp+vec3(.092,.043,.019);
}
`;
function localSurface(shader: Parameters<Finish>[0]) {
    bindDaylight(shader, well);
    shader.vertexShader = 'varying vec3 masonry, localN;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nmasonry=position;localN=normal;');
}
const render: Finish = shader => {
    localSurface(shader);
    shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>', `
        #include <color_fragment>
        vec2 wall=vec2(atan(masonry.x,masonry.z)*1.74,masonry.y);
        float salt=grain(wall*vec2(5.3,2.4))*.62+grain(wall*18.)*.38;
        float fleck=grain(wall*104.);
        float stripe=smoothstep(9.34,9.36,wall.y)*(1.-smoothstep(10.18,10.2,wall.y));
        float wear=1.-smoothstep(.25,1.89,wall.y-.86*(salt-.4));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.51,.048,.025),stripe);
        diffuseColor.rgb*=.92+salt*.11+.10*fleck;
        diffuseColor.rgb*=mix(vec3(1.),vec3(.68,.55,.46),wear*smoothstep(.38,.79,salt));
        diffuseColor.rgb*=1.-.32*smoothstep(10.72,11.62,wall.y);
    `).replace('#include <opaque_fragment>', `
        if(length(masonry.xz)+masonry.y*.0254 < 1.75){
            float a=atan(masonry.x,masonry.z);
            float h=masonry.y;
            float climb=${(deck / plan.turns).toFixed(4)};
            float level=mod(h-a*climb/6.2831853+.09,climb)-.09;
            // Thin limewash softens the joints. Leave enough contrast for
            // the open stair and the moving daylight in each window recess.
            vec2 course=vec2(a*31./6.2831853,h/.134);
            course.x+=.5*mod(floor(course.y),2.);
            vec2 joint=.5-abs(fract(course+.023*(salt-.5))-.5);
            float brick=smoothstep(.007,.029,joint.x)*smoothstep(.014,.063,joint.y);
            float tile=hash21(floor(course));
            vec3 plaster=vec3(.98,.903,.76)*(.8+.21*salt+.10*fleck+.07*tile);
            plaster*=.903+.097*brick;
            float contact=smoothstep(.05,.42,level)*(.57+.43*smoothstep(.0,.49,climb-level));
            outgoingLight=plaster*(indirect(masonry)+vec3(.035,.062,.096)*cabinDay)*(.69+.31*contact);
        }
        #include <opaque_fragment>
    `);
};
const staircase: Finish = shader => {
    localSurface(shader);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float r=length(masonry.xz);
        float angle=atan(masonry.x,masonry.z);
        vec2 st=vec2(angle*1.32,masonry.y);
        float gaps=grain(st*94.);
        float bright=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        float warmth=clamp(diffuseColor.r-diffuseColor.b,0.,.64);
        float metal=step(.26,warmth);
        vec3 color=diffuseColor.rgb*(.88+.24*gaps);
        vec3 indirectLight=indirect(masonry);
        vec3 shine=mix(vec3(.23,.37,.44),vec3(1.,.67,.29),metal);
        float edge=bright*.31+.23*pow(abs(localN.y),12.);
        outgoingLight=color*(indirectLight*1.2+.18)+outgoingLight*.17
            +shine*edge*(.12+indirectLight)+vec3(.048,.022,.009)*metal;
        #include <opaque_fragment>
    `);
};
const oak: Finish = shader => {
    localSurface(shader);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float across=(length(masonry.xz)-1.32)*193.;
        float g=grain(vec2(across,masonry.y*4.));
        float fiber=grain(vec2(across*5.+g,masonry.y*7.));
        vec3 wood=mix(vec3(.165,.039,.012),vec3(.54,.211,.072),.7*g+.3*fiber);
        float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        outgoingLight=wood*(.25+indirect(masonry)) + vec3(.19,.113,.058)*edge
           +vec3(.22,.148,.075)*pow(max(0.,localN.y),9.);
        #include <opaque_fragment>
    `);
};
const iron: Finish = shader => {
    bindDaylight(shader);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float grazing=pow(1.-abs(dot(normal,normalize(vViewPosition))),3.);
        outgoingLight+=vec3(.05,.067,.079)*grazing+.12*diffuseColor.rgb;
        #include <opaque_fragment>
    `);
};
const lenses: Finish = shader => {
    bindDaylight(shader);
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float glint=pow(abs(dot(normal,normalize(vViewPosition))),5.);
        outgoingLight=mix(outgoingLight,diffuseColor.rgb*(1.22+.68*glint)+vec3(.41,.13,.015),
            .34+.66*lampPower());
        #include <opaque_fragment>
    `);
};
const panes: Finish = shader => {
    shader.fragmentShader = shader.fragmentShader.replace('#include <opaque_fragment>', `
        float edge=pow(1.-abs(dot(normal,normalize(vViewPosition))),2.);
        diffuseColor.a=.12+.42*edge;
        outgoingLight+=vec3(.19,.27,.36)*(.35+edge);
        #include <opaque_fragment>
    `);
};

const exterior = { Plaster: render, Iron: iron, Stone: iron, LeafL: iron, LeafR: iron, Beacon: lenses, Glass: panes };
const interior = { Stair: staircase, Fittings: staircase, Oak: oak };

export function Lighthouse({ session }: { session: DriveSession }) {
    const { scene } = useLoader(BayModel, 'bay-lighthouse');
    const left = useRef<Mesh>(null!), right = useRef<Mesh>(null!), lamp = useRef<Group>(null!);
    const inside = useRef<Group>(null!);
    const intensity = useMemo(() => ({ power: { value: 0 } }), []);
    const phase = useRef(0);
    useLayoutEffect(() => {
        session.lighthouseReady = true;
        return () => { session.lighthouseReady = false; };
    }, [session]);
    useFrame(({ camera }, dt) => {
        const visit = session.ray.beacon;
        left.current.rotation.y = -visit.door * 1.5;
        right.current.rotation.y = visit.door * 1.5;
        const distance = Math.hypot(camera.position.x - tower.x, camera.position.z - tower.z);
        inside.current.visible = distance < 22 || visit.active;
        if (!session.paused && !session.background && !session.reduced) phase.current += Math.min(dt, .1) * .51;
        lamp.current.rotation.y = session.reduced ? 0 : 1.09 * Math.sin(phase.current);
        intensity.power.value = (1 - MathUtils.smoothstep(cabinDaylight.value, .08, .89)) *
            MathUtils.smoothstep(distance, 3, 9);
        lamp.current.visible = intensity.power.value > .004;
    });
    function parts(finishes: Record<string, Finish>) {
        return Object.entries(finishes).map(([name, shader]) => {
            const part = scene.getObjectByName('Tower' + name) as Mesh;
            const glass = name === 'Glass';
            const metal = name === 'Iron' || name === 'Stair';
            return <mesh key={name} geometry={part.geometry} position={part.position}
                ref={name === 'LeafL' ? left : name === 'LeafR' ? right : undefined}
                userData={{ bayHit: 'lighthouse' }} raycast={staticRaycast(part.geometry)}
                castShadow={!glass} receiveShadow={!glass}>
                <meshPhongMaterial vertexColors shininess={metal ? 48 : 11}
                    specular={metal ? '#9d8460' : '#302623'} side={DoubleSide}
                    transparent={glass} depthWrite={!glass} onBeforeCompile={shader}
                    customProgramCacheKey={() => 'lighthouse-' + shader.name} />
            </mesh>;
        });
    }
    return <group position={[tower.x, foundation, tower.z]}>
        <group rotation-y={bearing}>
            {parts(exterior)}
            <group ref={inside}>{parts(interior)}</group>
        </group>
        <group ref={lamp} position={[0, deck + 1.15, 0]}>
            <mesh rotation-z={-Math.PI / 2} position={[-21, 0, 0]}>
                <cylinderGeometry args={[.31, 3.44, 42, 32, 1, true]} />
                <shaderMaterial transparent depthWrite={false} blending={AdditiveBlending}
                    uniforms={intensity}
                    vertexShader={`varying vec2 surface;
                        void main(){surface=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`}
                    fragmentShader={`uniform float power; varying vec2 surface;
                        void main(){
                            float glow=power*pow(surface.y,2.5)*.12;
                            gl_FragColor=vec4(1.,.74,.39,glow);
                        }`} />
            </mesh>
            <mesh>
                <planeGeometry args={[4.4, 4.4]} />
                <shaderMaterial transparent depthWrite={false} blending={AdditiveBlending}
                    uniforms={intensity}
                    vertexShader={`varying vec2 q;
                        void main(){
                            q=uv-.5;
                            vec4 center=modelViewMatrix*vec4(0.,0.,0.,1.);
                            center.xy+=position.xy; center.z+=.51;
                            gl_Position=projectionMatrix*center;
                        }`}
                    fragmentShader={`varying vec2 q;uniform float power;
                        void main(){gl_FragColor=vec4(1.,.58,.21,power*.65*exp(-19.*dot(q,q)));}`} />
            </mesh>
        </group>
    </group>;
}
