import { useEffect, useMemo } from 'react';
import { AdditiveBlending, BufferGeometry, Float32BufferAttribute, MeshLambertMaterial } from 'three';
import { surfaceMap } from './surfaceMap';
import { studio } from './land';
import { noiseGLSL } from './Ocean';
import { lanterns } from './furnish';
import { bindDaylight, cabinLight, lampCycle, windowLight } from './cabinLight';
import { baySun } from './daylight';
import { cabinDaylight } from './bayTime';

import { windRose } from './prints';
import { displays, lounge, reading, type Exhibit } from './studioPlan';

function point(id: Exhibit) {
    const { x, z } = displays[id];
    return 'vec2(' + x.toFixed(4) + ',' + z.toFixed(4) + ')';
}
function rotate(id: Exhibit) {
    const a = displays[id].angle,
        c = Math.cos(a),
        s = Math.sin(a);
    return 'mat2(' + [c, s, -s, c].map((n) => n.toFixed(5)).join(',') + ')';
}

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
        #ifdef BAY_EQUIPMENT
        float timber=1.-step(.5,abs(vFinish-1.));
        #else
        float timber=smoothstep(.044,.16,pigment.r-pigment.b);
        #endif
        float textile=step(.335,q.y)*step(q.y,.353)*step(abs(q.x-4.),2.325)*step(abs(q.z+6.72),1.70);
        float sofa=step(abs(q.x-4.),1.86)*step(abs(q.z+8.42),.58);
        textile=max(textile,sofa*step(q.y,1.75)*step(.38,q.y));
        #ifdef BAY_FURNITURE
        float bench=step(.76,q.y)*step(q.y,1.71)*step(-10.28,q.z)*step(q.x,18.49)*
                    max(step(13.94,q.x)*step(q.z,-9.13),step(17.33,q.x)*step(q.z,-5.54));
        textile=max(textile,bench);
        #endif
        timber*=1.-textile;
        float yarn=texture2D(finish,uv*3.7).a;
        float wash=grain(uv*vec2(1.7,7.3)+.01);
        diffuseColor.rgb*=mix(1.,.761+.24*detail.b+.226*wash,timber);
        diffuseColor.rgb*=1.+textile*.32*(yarn-.5);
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
        vec2 localDesk=${rotate('work')}*(q.xz-${point('work')});
        vec3 task=vec3(localDesk.x+.99,q.y-2.03,localDesk.y+.14);
        vec3 screen=vec3(localDesk.x,q.y-1.81,localDesk.y+.175);
        float lamps=lampPower();
        float sunlight=smoothstep(.04,.49,cabinDay);
        vec3 light=cabinSun;
        float wrap=smoothstep(-.13,.16,dot(N,light));
        float lit=smoothstep(.08,.24,dot(N,normalize(-d)));
        float bounce=.061+lamps*(.074+(.46+1.29*lit)/(.48+dot(d,d))+.91/(.23+dot(task,task)));
        outgoingLight*=mix(vec3(1.),mix(vec3(.49,.55,.73),vec3(.96,.93,.91),wrap),room);
        vec3 eye=normalize(cameraPosition-p);
        float glint=smoothstep(.934,.982,dot(N,normalize(light+eye)))*mix(.18,1.,sunlight);
        #ifdef BAY_EQUIPMENT
        glint*=1.-.92*step(5.5,vFinish);
        #endif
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
                vec2 lamp=vec2(abs(q.x-15.15)-2.3184,q.y-1.964);
                float lampPool=pool(lamp*vec2(1.57,1.24))+.52*pool(lamp*vec2(4.2,2.2));
                outgoingLight+=diffuseColor.rgb*vec3(1.92,1.46,.67)*lampPool*lamps*(1.+reliefEdge);
            } else {
                outgoingLight*=vec3(.76,.86,1.09)+.18*smoothstep(4.,8.,5.3-q.z);
            }
        }
        if(q.x>11.6 && q.z>=-3.09 && q.z<5.41 && q.x<18.72)
            outgoingLight+=sconce(q)*vec3(.44,.17,.036);
        #endif
        #ifdef BAY_FURNITURE
        if(q.z< -9.57 && q.x>.6 && (q.x<7.7 || (q.x>8.9 && q.x<10.07))){
            float shelfY=fract((q.y-.45)/.512);
            float recess=(1.-smoothstep(-10.18,-9.69,q.z))*step(q.y,3.08);
            outgoingLight*=1.-recess*(.36+.38*smoothstep(.49,.94,shelfY));
            outgoingLight+=pictureWash(q)*(diffuseColor.rgb+.06)*vec3(1.53,.87,.25);
        }
        if(q.x>11.6 && q.z< -3.29){
            float sun=sunlight*gardenLight(q)*max(0.,dot(N,light));
            outgoingLight+=sun*(diffuseColor.rgb+.024)*mix(vec3(1.24,.83,.34),vec3(.76,.69,.55),light.y);
            vec2 book=q.xz-vec2(${reading.table.x},${reading.table.z});
            vec2 journal=max(abs(mat2(.995,.1,-.1,.995)*book-vec2(.026,-.011))-vec2(.393,.251),0.);
            if(q.y<.905) outgoingLight*=1.-.78*pool(journal*18.);
        }
        if(bench>.5 || sofa>.5){
            float crease=1.-smoothstep(.0,.091,abs(q.y-mix(1.024,1.003,bench)));
            float piping=pow(1.-clamp(dot(eye,N),0.,1.),3.);
            float rise=smoothstep(.96,1.69,q.y);
            outgoingLight*=vec3(.85,1.06,1.14)*(1.-.41*crease)*(.92+.55*rise);
            outgoingLight+=vec3(.17,.091,.043)*piping*smoothstep(.8,1.35,q.y)*mix(.48,1.,sunlight);
            outgoingLight+=vec3(.068,.041,.019)*rise*rise*bench*mix(.44,1.,sunlight);
        }
        #endif
        #ifdef BAY_EQUIPMENT
        // Batch IDs from studio.py. Brass catches the warm rim of the sunset,
        // blued steel reflects a narrow window, rubber stays matte.
        float brass=1.-step(.5,abs(vFinish-2.));
        float steel=1.-step(.5,abs(vFinish-3.));
        float glass=1.-step(.5,abs(vFinish-4.));
        float led=1.-step(.5,abs(vFinish-5.));
        vec3 reflected=reflect(-eye,N);
        float band=1.-smoothstep(.055,.16,abs(reflected.y-.25+.22*reflected.x));
        float edge=pow(1.-clamp(dot(N,eye),0.,1.),3.);
        float rim=band*(.29+.54*smoothstep(-.3,.7,reflected.z))+.44*edge;
        outgoingLight+=rim*(brass*vec3(.82,.45,.16)+steel*vec3(.31,.36,.45)+glass*vec3(.25,.62,.82))*mix(.45,1.,sunlight);
        outgoingLight=mix(outgoingLight,pigment*1.65,led);
        #else
        float glow=step(.98,pigment.r)*step(.74,pigment.g);
        // The ivory sail in the clock bookcase is cloth, not a lamp.
        if(q.x>8.9 && q.x<10.07 && q.z< -9.57) glow=0.;
        outgoingLight=mix(outgoingLight,pigment*vec3(1.75,1.,.63),glow*lamps);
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

export const equipmentShader: MeshLambertMaterial['onBeforeCompile'] = (shader, renderer) => {
    timberShader(shader, renderer);
    shader.vertexShader =
        'attribute float _stock; varying float vFinish;\n' +
        shader.vertexShader.replace('vStock=position;', 'vStock=position; vFinish=_stock;');
    shader.fragmentShader = '#define BAY_EQUIPMENT\nvarying float vFinish;\n' + shader.fragmentShader;
};

// Combine the moving window light and static contact shadows on the floor.
const rug = windRose();
export const floorShader: MeshLambertMaterial['onBeforeCompile'] = (shader, renderer) => {
    timberShader(shader, renderer);
    shader.uniforms.runner = { value: rug };
    shader.fragmentShader =
        'uniform sampler2D runner;\n' +
        shader.fragmentShader
            .replace(
                '#include <normal_fragment_begin>',
                `
        if(q.y>.335 && q.y<.353 && abs(q.x-4.)<2.325 && abs(q.z+6.72)<1.70){
            vec2 woven=vec2((q.x-4.)/4.65,(-6.72-q.z)/3.4)+.5;
            diffuseColor.rgb=texture2D(runner,woven).rgb*(.84+.27*yarn);
        }
        #include <normal_fragment_begin>
    `
            )
            .replace(
                '#include <opaque_fragment>',
                `
        vec2 foot=q.xz;
        vec2 desk=localDesk;
        vec2 instrument=${rotate('scan')}*(foot-${point('scan')});
        vec2 cart=${rotate('robot')}*(foot-${point('robot')});
        float ao=smoothstep(.0,.48,length(max(abs(desk)-vec2(1.24,.47),0.)));
        ao*=smoothstep(.0,.39,length(max(abs(cart)-vec2(.62,.46),0.)));
        ao*=smoothstep(.01,.46,length(max(abs(instrument-vec2(-.5,-.32))-vec2(.31,.21),0.)));
        ao*=.48+.52*smoothstep(.03,.67,length(instrument));
        ao*=smoothstep(.01,.55,length(max(abs(foot-vec2(4.,-8.42))-vec2(1.83,.50),0.)));
        ao*=smoothstep(.0,.5,length(max(abs(foot-vec2(4.,-6.71))-vec2(.92,.33),0.)));
        ao*=smoothstep(.06,.62,length(foot-vec2(-1.35,-8.87)));
        ao*=smoothstep(.01,.56,length(foot-vec2(8.54,-6.78)));
        ${Object.values(reading).map(({ x, z, rx, rz }) =>
            `ao*=smoothstep(.05,.56,length(max(abs(foot-vec2(${x},${z}))-vec2(${rx},${rz}),0.)));`
        ).join('\n')}
        ao*=smoothstep(0.,.49,min(edges.x,edges.y));
        vec2 shelving=max(vec2(abs(abs(foot.x-4.13)-2.17)-1.2,abs(foot.y+9.98)-.29),0.);
        ao*=smoothstep(0.,.34,length(shelving));
        vec2 clockCase=max(abs(foot-vec2(10.075,-9.96))-vec2(1.17,.32),0.);
        ao*=smoothstep(.01,.37,length(clockCase));
        vec2 dividerGap=max(vec2(12.95-foot.x,abs(foot.y+3.185)-.13),0.);
        ao*=smoothstep(0.,.55,length(dividerGap));
        vec2 table=abs(foot-vec2(${reading.table.x},${reading.table.z}));
        float leg=min(length(abs(cart)-vec2(.555,.351)),length(abs(desk)-vec2(1.228,.391)));
        leg=min(leg,min(length(instrument-vec2(0.,-.584)),length(vec2(abs(instrument.x),instrument.y)-vec2(.506,.292))));
        leg=min(leg,length(max(vec2(abs(table.x-.7)-.043,table.y-.485),0.)));
        outgoingLight*=mix(vec3(1.),vec3(.62,.70,.86),room);
        if(room>0. && sunlight>0.){
            float dust=smoothstep(.09,.76,grain(foot*.92)+.31*grain(foot*3.8));
            vec2 tableAtHeight=foot+cabinSun.xz*((.9-q.y)/max(.1,cabinSun.y));
            vec2 tableShadow=max(abs(tableAtHeight-vec2(${reading.table.x},${reading.table.z}))
                                 -vec2(${reading.table.rx},${reading.table.rz}),0.);
            float sun=max(windowPatch(q)*(.35+.49*dust),gardenLight(q)*(.59+.39*dust));
            sun*=smoothstep(0.,.115,length(tableShadow))*sunlight*room;
            vec3 sunTint=mix(vec3(1.,.49,.135),vec3(.68,.63,.5),cabinSun.y);
            outgoingLight+=sun*sunTint*(diffuseColor.rgb*.95+.07);
        }
        outgoingLight*=mix(1.,.29+.71*ao,room);
        outgoingLight*=1.-.52*room*(1.-smoothstep(.022,.156,leg));
        float deckContact=0.;
        ${Object.values(lounge).map(([x, z]) =>
            `deckContact+=pool((foot-vec2(${x},${z}))*2.15);`
        ).join('\n')}
        deckContact+=pool(vec2((foot.x-17.71)*1.55,(foot.y-5.95)*3.6));
        outgoingLight*=1.-.59*min(deckContact,1.);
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
        add(15.15 + s * 2.3184, 1.964, 5.655, 0.77, 0.114);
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
    const uniforms = useMemo(() => ({ cabinDay: cabinDaylight }), []);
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
                    varying vec2 radial;
                    void main(){
                        radial=offset.xy;
                        vec4 center=modelViewMatrix*vec4(position,1.);
                        center.xy+=radial*offset.z;
                        center.z+=offset.w;
                        gl_Position=projectionMatrix*center;
                    }
                `}
                fragmentShader={`
                    ${lampCycle}
                    varying vec2 radial;
                    void main(){
                        float r=dot(radial,radial);
                        float glow=.34*exp2(-21.*r)+.17*exp2(-6.6*r);
                        gl_FragColor=vec4(1.,.52,.133,glow*lampPower());
                    }
                `}
            />
        </mesh>
    );
}
