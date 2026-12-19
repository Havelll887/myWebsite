import { useEffect, useMemo } from 'react';
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, MeshLambertMaterial } from 'three';
import { surfaceMap } from './surfaceMap';
import { studio } from './land';
import { noiseGLSL } from './Ocean';
import { lanterns } from './furnish';
import { bindDaylight, cabinLight, lampCycle, windowLight } from './cabinLight';
import { baySun } from './daylight';
import { cabinDaylight, cinemaDim } from './bayTime';
import { reading } from './studioPlan';

const finish = surfaceMap();
export const timberShader: MeshLambertMaterial['onBeforeCompile'] = (shader) => {
    bindDaylight(shader, cabinLight + windowLight);
    shader.uniforms.cabinSun = { value: baySun };
    shader.uniforms.finish = { value: finish };
    shader.vertexShader =
        'varying vec3 vBoard, vStock;\n' +
        shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        vStock=position;
        vBoard=(modelMatrix*vec4(position,1.)).xyz;
    `
        );
    shader.fragmentShader =
        'uniform sampler2D finish; varying vec3 vBoard, vStock;\n' +
        noiseGLSL +
        '\n' +
        shader.fragmentShader
            .replace(
                '#include <color_fragment>',
                `
        #include <color_fragment>
        vec3 p=vBoard;
        vec3 q=p-vec3(${studio.x},${studio.floor},${studio.z});
        vec3 face=abs(normalize(cross(dFdx(p),dFdy(p))));
        bool dock=p.x< -6. && vStock.x< -6.;
        vec2 uv=vec2(face.x>.7?vStock.z:vStock.x,vStock.y);
        if(face.y>.7)uv=dock?vStock.zx:vStock.xz;
        #ifdef BAY_BEAM
        // Grain runs along the cedar staves, across the header and lintel.
        bool frontBoard=q.z>5.51 && q.z<5.53 && q.x>11.7 && q.x<18.6;
        bool sideBoard=q.x>18.81 && q.x<18.83 && q.z>-3.08 && q.z<5.3;
        bool cedar=(frontBoard||sideBoard) && q.y>.486 && q.y<2.482;
        if(cedar){
            float plank=frontBoard?(q.x-11.7)*19./6.9:
                        q.z>=-1.1?(q.z+1.1)*18./6.4:(q.z+3.08)*5./1.78;
            uv=vec2(q.y*.52+.72*floor(plank),plank*1.02);
        }
        #endif
        vec4 detail=texture2D(finish,uv*vec2(.76,1.78));
        vec3 pigment=diffuseColor.rgb;
        float timber=smoothstep(.044,.16,pigment.r-pigment.b);
        float yarn=texture2D(finish,uv*3.7).a;
        float wash=grain(uv*vec2(1.7,7.3)+.01);
        diffuseColor.rgb*=mix(1.,.761+.24*detail.b+.226*wash,timber);
        if(dock) diffuseColor.rgb*=mix(.48,1.,smoothstep(.08,.71,p.y));
    `
            )
            .replace(
                '#include <normal_fragment_maps>',
                `
                #include <normal_fragment_maps>
                vec3 N=inverseTransformDirection(normal,viewMatrix);
                vec3 tangent=face.x>.7 || (face.y>.7&&dock)?vec3(0.,0.,1.):vec3(1.,0.,0.);
                vec2 relief=(detail.rg-.5)*timber*.37;
                N=normalize(N+relief.x*tangent+relief.y*cross(N,tangent));
                normal=transformDirection(N,viewMatrix);
            `
            )
            .replace(
                '#include <opaque_fragment>',
                `
        // Warm bounce pools inside, cooler cel shadows on the beams and the eaves.
        vec2 hall=q.xz-vec2(7.6,-2.5);
        vec2 edges=vec2(11.2,8.)-abs(hall);
        float room=smoothstep(-.13,.24,min(edges.x,edges.y))*(1.-smoothstep(4.0,5.4,q.y));
        vec3 d=vec3(abs(q.x-4.)-3.48,(q.y-4.13)*.81,abs(q.z+.05)-3.82);
        if(q.x>11.6) d=vec3(q.x-14.8,(q.y-2.61)*.81,abs(q.z+.31)-4.09);
        vec3 task=q-vec3(-2.76,1.60,-7.39);
        vec3 screen=q-vec3(-2.91,1.82,-8.53);
        float lamps=lampPower();
        float sunlight=smoothstep(.04,.49,cabinDay);
        vec3 light=cabinSun;
        float wrap=smoothstep(-.13,.16,dot(N,light));
        float lit=smoothstep(.08,.24,dot(N,normalize(-d)));
        float bounce=.061+lamps*(.074+(.46+1.29*lit)/(.48+dot(d,d))+.91/(.23+dot(task,task)));
        outgoingLight*=mix(vec3(1.),mix(vec3(.49,.55,.73),vec3(.96,.93,.91),wrap),room);
        vec3 eye=normalize(cameraPosition-p);
        float glint=smoothstep(.934,.982,dot(N,normalize(light+eye)))*mix(.18,1.,sunlight);
        outgoingLight+=room*glint*mix(vec3(.14,.12,.094),vec3(.042,.021,.009),timber);
        float eaves=smoothstep(3.06,4.7,q.y)*(1.-smoothstep(.15,1.4,min(edges.x,edges.y)));
        float baseShade=1.-smoothstep(.31,1.22,q.y);
        outgoingLight*=1.-room*(.36*eaves+.24*baseShade);
        outgoingLight+=room*(vec3(.019,.081,.14)+diffuseColor.rgb*.13)/(.39+dot(screen,screen));
        vec3 a=vec3(abs(q.x-4.)-4.17,q.y-3.684,q.z-6.03);
        vec3 deck=vec3(q.x+5.78,q.y-2.78,abs(q.z+.3)-4.);
        float porch=lamps*(1.12/(.43+dot(a,a))+.93/(.53+dot(deck,deck)));
        float level=smoothstep(.41,.54,dot(outgoingLight,vec3(.3,.59,.11)));
        outgoingLight*=mix(vec3(1.18,1.19,1.32),vec3(1.1,1.04,.97),level);
        outgoingLight+=diffuseColor.rgb*vec3(1.,.61,.244)*(room*bounce+porch);
        // Spread the overhead light on the floor and reading nook at night.
        float indirect=(1.-sunlight)*room*(.045+.39/(1.+.36*dot(d.xz,d.xz)));
        outgoingLight+=indirect*diffuseColor.rgb*vec3(1.,.68,.39);
        #ifdef BAY_BEAM
        float roofShade=smoothstep(2.68,4.79,q.y)*(1.-.61*max(0.,N.y));
        outgoingLight*=mix(vec3(1.),vec3(.64,.69,.86),roofShade);
        outgoingLight+=vec3(.13,.057,.014)*porch;
        if(cedar){
            float seam=fract(uv.y/1.02);
            float reliefEdge=.34*smoothstep(.90,.995,seam)-.46*(1.-smoothstep(.0,.08,seam));
            float vertical=smoothstep(.48,1.,q.y)*(1.-smoothstep(1.81,2.51,q.y));
            vec3 shade=mix(vec3(.42,.49,.70),vec3(.88,.86,.89),vertical);
            outgoingLight*=shade*(.89+reliefEdge+.23*detail.b);
            if(frontBoard){
                // Lantern light hits the timber below its hood, not the interior.
                vec2 lamp=vec2(abs(q.x-14.11)-1.45,q.y-1.964);
                float lampPool=pool(lamp*vec2(1.57,1.24))+.52*pool(lamp*vec2(4.2,2.2));
                outgoingLight+=diffuseColor.rgb*vec3(1.92,1.46,.67)*lampPool*lamps*(1.+reliefEdge);
            } else {
                outgoingLight*=vec3(.76,.86,1.09)+.18*smoothstep(4.,8.,5.3-q.z);
            }
        }
        if(q.x>11.6 && q.z>=-3.09 && q.z<5.41 && q.x<18.72)
            outgoingLight+=sconce(q)*vec3(.44,.17,.036);
        #endif
        if(q.x>11.6 && q.z>=-3.09 && q.z<5.41 && q.x<18.72) outgoingLight*=1.-.81*cinemaDim;
        #ifdef BAY_FURNITURE
        if(q.z< -9.57 && q.x>.6 && (q.x<7.7 || (q.x>8.9 && q.x<10.07))){
            float shelfY=fract((q.y-.45)/.512);
            float recess=(1.-smoothstep(-10.18,-9.69,q.z))*step(q.y,3.08);
            outgoingLight*=1.-recess*(.36+.38*smoothstep(.49,.94,shelfY));
            outgoingLight+=pictureWash(q)*(diffuseColor.rgb+.06)*vec3(1.53,.87,.25);
        }
        #endif
        #include <opaque_fragment>
    `
            );
};

export const beamShader: MeshLambertMaterial['onBeforeCompile'] = (shader, renderer) => {
    timberShader(shader, renderer);
    shader.fragmentShader = '#define BAY_BEAM\n' + shader.fragmentShader;
};

export const furnitureShader: MeshLambertMaterial['onBeforeCompile'] = (shader, renderer) => {
    timberShader(shader, renderer);
    shader.fragmentShader = '#define BAY_FURNITURE\n' + shader.fragmentShader;
};

export const floorShader: MeshLambertMaterial['onBeforeCompile'] = (shader, renderer) => {
    timberShader(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec2 foot=q.xz;
        float ao=smoothstep(0.,.49,min(edges.x,edges.y));
        vec2 dividerGap=max(vec2(12.95-foot.x,abs(foot.y+3.185)-.13),0.);
        ao*=smoothstep(0.,.55,length(dividerGap));
        outgoingLight*=mix(vec3(1.),vec3(.62,.70,.86),room);
        if(room>0. && sunlight>0.){
            float dust=smoothstep(.09,.76,grain(foot*.92)+.31*grain(foot*3.8));
            vec2 tableAtHeight=foot+cabinSun.xz*((.81-q.y)/max(.1,cabinSun.y));
            vec2 tableShadow=max(abs(tableAtHeight-vec2(${reading.table.x},${reading.table.z}))
                                 -vec2(${reading.table.rx},${reading.table.rz}),0.);
            float sun=max(windowPatch(q)*(.35+.49*dust),gardenLight(q)*(.59+.39*dust));
            sun*=smoothstep(0.,.115,length(tableShadow))*sunlight*room;
            vec3 sunTint=mix(vec3(1.,.49,.135),vec3(.68,.63,.5),cabinSun.y);
            outgoingLight+=sun*sunTint*(diffuseColor.rgb*.95+.07);
        }
        outgoingLight*=mix(1.,.29+.71*ao,room);
        vec2 lamplight=foot-vec2(8.51,4.87);
        outgoingLight+=diffuseColor.rgb*vec3(.7,.31,.067)*lamps*room*pool(lamplight*.94);
        if(foot.y>5.45 && foot.y<7.6) {
            vec2 bench=vec2(max(abs(foot.x-14.11)-1.71,0.),foot.y-5.98);
            float shade=.62*pool(bench*vec2(3.4,2.7));
            shade+=.79*pool((foot-vec2(16.91,6.07))*2.7)+.74*pool((foot-vec2(17.79,6.13))*4.1);
            shade+=.77*pool((foot-vec2(-3.02,5.97))*4.2)+.79*pool((foot-vec2(-2.37,5.92))*5.);
            outgoingLight*=1.-min(.84,shade);
        }
        #include <opaque_fragment>
    `
    );
};

// Billboards share one transparent draw. Offsets keep each halo on the
// camera-facing surface of the lantern, while walls still occlude it.
function glowGeometry() {
    const geometry = new BufferGeometry();
    const centres: number[] = [];
    const offsets: number[] = [];
    const quad = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
    function halo(x: number, y: number, z: number, radius: number, front: number) {
        for (const [u, v] of quad) {
            centres.push(x, y, z);
            offsets.push(u, v, radius, front);
        }
    }
    for (const [x, y, z] of lanterns) halo(x, y - 0.024, z, 0.86, 0.145);
    const add = (x: number, y: number, z: number, radius: number, front: number) =>
        halo(x + studio.x, y + studio.floor, z + studio.z, radius, front);
    for (const s of [-1, 1]) {
        add(4 + s * 4.17, 3.684, 6.03, 1.24, 0.26);
        add(14.11 + s * 1.45, 1.964, 5.655, 0.77, 0.114);
        add(15.81 + s * 2.285, 1.98, -2.923, 0.55, 0.08);
        add(18.465, 2.141, 1.78 + s * 2.08, 0.55, 0.08);
        add(15.145 + s * 2.735, 2.141, 5.165, 0.55, 0.08);
    }
    geometry.setAttribute('position', new Float32BufferAttribute(centres, 3));
    geometry.setAttribute('offset', new Float32BufferAttribute(offsets, 4));
    return geometry;
}

export function LampGlows() {
    const glows = useMemo(glowGeometry, []);
    const uniforms = useMemo(() => ({ cabinDay: cabinDaylight, cinemaDim }), []);
    useEffect(() => () => glows.dispose(), [glows]);
    return (
        <mesh geometry={glows} renderOrder={3}>
            <shaderMaterial
                uniforms={uniforms}
                transparent
                depthWrite={false}
                blending={AdditiveBlending}
                vertexShader={`
                    attribute vec4 offset;
                    varying float theatre;
                    varying vec2 radial;
                    void main(){
                        vec3 q=position-vec3(${studio.x},${studio.floor},${studio.z});
                        theatre=float(q.x>11.6 && q.z> -3.09 && q.z<5.41);
                        radial=offset.xy;
                        vec4 center=modelViewMatrix*vec4(position,1.);
                        center.xy+=radial*offset.z;
                        center.z+=offset.w;
                        gl_Position=projectionMatrix*center;
                    }
                `}
                fragmentShader={`
                    ${lampCycle}
                    varying float theatre;
                    varying vec2 radial;
                    void main(){
                        float r=dot(radial,radial);
                        float glow=.34*exp2(-21.*r)+.17*exp2(-6.6*r);
                        gl_FragColor=vec4(1.,.52,.133,glow*lampPower()*(1.-.96*cinemaDim*theatre));
                    }
                `}
            />
        </mesh>
    );
}
