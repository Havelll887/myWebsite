import type { MeshLambertMaterial } from 'three';
import { noiseGLSL } from './Ocean';
import { cabinDaylight, cinemaDim } from './bayTime';

type Modify = MeshLambertMaterial['onBeforeCompile'];

// One shared uniform for every fixture, including the additive halos. Leave
// the lamps on through twilight and switch off the last glow in daylight.
export const lampCycle = `
uniform float cabinDay;
uniform float cinemaDim;
float lampPower() {
    return 1.-smoothstep(.39,.97,cabinDay);
}
`;

export function bindDaylight(shader: Parameters<Modify>[0], extra = '') {
    shader.uniforms.cabinDay = cabinDaylight;
    shader.uniforms.cinemaDim = cinemaDim;
    shader.fragmentShader = lampCycle + extra + shader.fragmentShader;
}

export const shadeLamps: Modify = (shader) => {
    bindDaylight(shader);
    shader.vertexShader = 'varying float theatre;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\ntheatre=float(position.x>11.6 && position.z> -3.09 && position.z<5.41);'
    );
    shader.fragmentShader = 'varying float theatre;\n' + shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        outgoingLight*=mix(vec3(.37,.49,.68),vec3(1.),lampPower())*(1.-.91*cinemaDim*theatre);
        #include <opaque_fragment>
        `
    );
};

// The brass-set panes are coloured on both faces. Modulate the actual pane
// pigments so the whale stays dark when the interior backlight warms up.
export const fanlightShader: Modify = (shader) => {
    bindDaylight(shader);
    shader.vertexShader = 'varying vec2 fan;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nfan=position.xy-vec2(4.,5.84);'
    );
    shader.fragmentShader = 'varying vec2 fan;\n' + noiseGLSL + shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float edge=length(fan/vec2(3.02,2.04));
        float sun=length(fan-vec2(.34,1.49));
        float flecks=grain(fan*6.)*.082+grain(fan*47.)*.069;
        float bevel=1.-.34*smoothstep(.88,.995,edge);
        vec3 milk=mix(vec3(1.,.64,.33),vec3(.99,.99,1.),cabinDay);
        outgoingLight*=mix(vec3(.78,.9,1.),milk,smoothstep(.06,.85,diffuseColor.r))
                     *bevel*(.88+flecks+.29*exp2(-sun*sun*4.));
        outgoingLight+=vec3(.37,.25,.054)*exp2(-sun*sun*16.);
        #include <opaque_fragment>
        `
    );
};

export const leafShader: Modify = (shader) => {
    bindDaylight(shader);
    // UV runs across the blade and up its spine. Flowers use (0, 0).
    shader.vertexShader = 'varying vec2 blade;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nblade=uv;'
    );
    shader.fragmentShader = 'varying vec2 blade;\n' + shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float rim=pow(max(0.,1.-abs(dot(normal,normalize(vViewPosition)))),3.);
        outgoingLight+=diffuseColor.rgb*(vec3(.31,.34,.27)+.19*rim)*mix(.23,1.,cabinDay);
        float across=abs(blade.x*2.-1.);
        float pixel=fwidth(blade.x);
        float detail=1.-smoothstep(.034,.27,pixel);
        if(blade.y>0. && detail>0.){
            float vein=(1.-smoothstep(.005,.055+pixel,across))*.055/(.055+pixel);
            float fork=abs(fract(5.3*blade.y-1.15*across+.39*across*across)-.5);
            float sides=(1.-smoothstep(.012,.089+pixel,fork))*(1.-across)*(1.-smoothstep(.02,.076,pixel));
            float edge=smoothstep(.84,1.,across);
            vec3 pigment=mix(diffuseColor.rgb,vec3(.63,.78,.26),.37);
            outgoingLight+=pigment*(.39*vein+.24*sides+.12*edge)*detail*mix(.19,1.,cabinDay);
        }
        #include <opaque_fragment>
        `
    );
};

// Satin, iron-speckled stoneware. A broad sky wash follows the shoulder.
// Throwing marks and mineral flecks stay fixed on the clay as the camera moves.
export const ceramicShader: Modify = (shader) => {
    bindDaylight(shader);
    shader.vertexShader = 'varying vec3 porchPoint;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nporchPoint=position;'
    );
    shader.fragmentShader = 'varying vec3 porchPoint;\n' + noiseGLSL + shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        // Blend all three projections to avoid stretched flecks on the shoulder.
        vec3 w=N*N;
        vec3 p=porchPoint*vec3(22.,8.,22.);
        float slip=dot(w,vec3(grain(p.yz),grain(p.zx),grain(p.xy)))-.5;
        float lathe=sin(porchPoint.y*254.+slip*.89);
        p=porchPoint*118.;
        float iron=dot(w,smoothstep(vec3(.76),vec3(.96),vec3(grain(p.yz),grain(p.zx),grain(p.xy))));
        float wrap=smoothstep(-.86,.91,dot(N,normalize(vec3(-.71,.67,.22))));
        float day=mix(.19,1.,cabinDay);
        outgoingLight+=diffuseColor.rgb*day*(.09+.44*wrap);
        outgoingLight*=.71+.47*wrap+.23*slip+.034*lathe-.225*iron;
        outgoingLight+=vec3(.86,.93,.82)*day*.076*pow(wrap,4.);
        #include <opaque_fragment>
        `
    );
};

// Cabin-local metres. The same pools cross the material boundaries between
// plaster, cabinets, floor and trim without adding point lights to the bay.
export const cabinLight = `
float pool(vec2 p) {
    return exp2(-dot(p,p));
}
float pictureWash(vec3 q) {
    float dy=3.89-q.y;
    float dx=min(abs(q.x-4.955),min(abs(q.x-2.125),abs(q.x-7.255)));
    float cone=pool(vec2(dx/(.56+.22*max(dy,0.)),dy*.84));
    return cone*smoothstep(-.09,.23,dy)*(1.-smoothstep(.4,.95,abs(q.z+10.08)))*lampPower();
}
// Three pairs of cinema sconces, with their spill cut off by the solid walls.
float sconce(vec3 q) {
    vec3 d=vec3(abs(q.x-15.81)-2.285,q.y-1.98,q.z+2.923);
    vec3 east=vec3(abs(q.z-1.78)-2.08,q.y-2.141,q.x-18.465);
    vec3 front=vec3(abs(q.x-15.145)-2.735,q.y-2.141,q.z-5.165);
    if(dot(east,east)<dot(d,d)) d=east;
    if(dot(front,front)<dot(d,d)) d=front;
    return pool(d.xy*vec2(3.1,1.63))*pool(vec2(d.z*2.9,0.))*mix(.19,1.,lampPower());
}
`;

// Trace the same world-space direction used by the outdoor shadow map.
// The roof is pitched, so the intersection height changes along the ray.
export const windowLight = `
uniform vec3 cabinSun;
float gardenLight(vec3 q) {
    float slope=cabinSun.y+.14*cabinSun.x;
    float reach=(4.63-.14*(q.x-11.6)-q.y)/max(.1,slope);
    vec2 pane=q.xz+cabinSun.xz*reach-vec2(14.65,-5.925);
    vec2 edge=vec2(1.76,2.325)-abs(pane);
    float opening=smoothstep(-.14,.13,min(edge.x,edge.y));
    float bar=abs(mod(pane.y,1.55)-.775);
    return opening*(.13+.87*smoothstep(.025,.12,bar));
}
// Sun crosses the north half of the bay, from the study to the sea.
// Check the nearest of east/west and north, then reject blocked rays.
float windowPatch(vec3 q){
    vec2 toward=vec2(cabinSun.x>0.?18.7-q.x:q.x+3.5,q.z+10.4);
    vec2 t=toward/max(abs(cabinSun.xz),vec2(.001));
    bool side=t.x<t.y;
    vec3 hit=q+cabinSun*min(t.x,t.y);
    bool east=side&&cabinSun.x>0.;
    bool transom=east&&hit.z> -3.18;
    float top=hit.x>11.6?3.23:side?5.34:4.54;
    float opening=smoothstep(transom?2.54:.35,transom?2.69:.54,hit.y)
                  *(1.-smoothstep(top-.13,top+.08,hit.y));
    if(!side) opening*=smoothstep(5.35,5.61,abs(hit.x-6.105));
    // Don't let the study windows cast a second sun through the theatre.
    if(q.z> -3.185 && hit.z< -3.185){
        float crossX=q.x+cabinSun.x*(q.z+3.185)/max(.001,-cabinSun.z);
        opening*=1.-smoothstep(12.85,13.01,crossX);
    }
    float frames=side? (east?(hit.z+10.3)/1.75:(hit.z+2.5)/1.3):(hit.x-12.75)/.94;
    float post=abs(fract(frames+.5)-.5);
    return opening*smoothstep(.015,.097,post);
}
`;

// Only the static shell uses these finishes. Its vertices are already in
// cabin space, so the projection stays fixed when the player turns.
export const liningShader: Modify = (shader) => {
    bindDaylight(shader, cabinLight);
    shader.vertexShader = 'varying vec3 lining;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nlining=position;'
    );
    shader.fragmentShader = 'varying vec3 lining;\n' + noiseGLSL + shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 q=lining;
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        vec2 uv=vec2(abs(N.x)>.7?q.z:q.x,q.y);
        float fibre=grain(uv*18.)-.5;
        if(q.z < -10.26 && q.z > -10.36 && N.z>.9 && q.x>.7 && q.x<11.51){
            // Rough linen, with contact under the header and behind the shelves.
            float edge=min(min(q.x-.71,11.5-q.x),min(q.y-.33,4.56-q.y));
            vec2 shelf=max(vec2(abs(q.x-4.895)-3.99,q.y-3.26),0.);
            vec2 tower=max(vec2(abs(q.x-10.08)-1.17,q.y-3.76),0.);
            float contact=(.46+.54*smoothstep(.0,.58,edge))
                         *(1.-.59*pool(shelf*4.5))*(1.-.64*pool(tower*5.));
            vec3 amber=vec3(1.,.61,.22);
            outgoingLight*=vec3(.72,.73,.88)+.083*fibre;
            outgoingLight+=amber*(pictureWash(q)*.85+lampPower()*(.063+.075*pool((q.xy-vec2(9.,2.3))*.74)));
            outgoingLight*=contact;
        } else if(q.x>13.09 && q.z< -3.28 && q.z> -3.3 && N.z<-.9){
            vec2 art=max(abs(q.xy-vec2(16.78,2.436))-vec2(.734,.55),0.);
            vec2 low=max(abs(q.xy-vec2(16.822,1.35))-vec2(1.24,.051),0.);
            vec2 high=max(abs(q.xy-vec2(14.592,2.00))-vec2(1.066,.051),0.);
            outgoingLight*=1.-.34*pool(art*13.)-.41*(pool(low*8.)+pool(high*8.));
        } else if(q.x>12.1 && q.z>5.55 && q.z<6.4 && q.x<16.1){
            // Canvas seat and striped cushion below the two exterior lanterns.
            vec2 lamps=vec2(abs(q.x-14.11)-1.45,q.y-1.964);
            outgoingLight+=diffuseColor.rgb*(.13*cabinDay+vec3(1.04,.55,.18)*pool(lamps)*lampPower());
            outgoingLight*=.92+.12*fibre+.12*N.y;
        } else if(q.x>12.94 && q.z>=-3.09 && q.z<5.39 && q.x<18.73){
            outgoingLight*=vec3(.62,.75,.89)+fibre*.15;
            outgoingLight+=sconce(q)*vec3(.69,.315,.069);
            outgoingLight*=1.-.86*cinemaDim;
        }
        #include <opaque_fragment>
        `
    );
};

// A thin band of sky on the dark metal and a warmer specular edge on brass.
export const metalShader: Modify = (shader) => {
    bindDaylight(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 eye=normalize(vViewPosition);
        vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float rim=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
        float brass=step(.22,diffuseColor.r);
        float band=1.-smoothstep(.02,.14,abs(r.y+.19*r.x-.12));
        vec3 sheen=mix(vec3(.072,.143,.219),vec3(.84,.47,.14),brass);
        outgoingLight+=sheen*(.57*rim+.48*band+.12*smoothstep(0.,.8,r.y))*mix(.19+.28*brass,1.,cabinDay);
        #include <opaque_fragment>
        `
    );
};
