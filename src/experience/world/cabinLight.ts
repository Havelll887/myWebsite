import type { MeshLambertMaterial } from 'three';
import { noiseGLSL } from './Ocean';

// Cabin-local metres. The same pools cross the material boundaries between
// plaster, cabinets, floor and trim without adding point lights to the bay.
export const cabinLight = `
float pool(vec2 p) {
    return exp2(-dot(p,p));
}
float pictureWash(vec3 q) {
    float dy=3.89-q.y;
    float dx=min(abs(q.x-4.11),abs(abs(q.x-4.13)-2.17));
    float cone=pool(vec2(dx/(.56+.22*max(dy,0.)),dy*.84));
    return cone*smoothstep(-.09,.23,dy)*(1.-smoothstep(.4,.95,abs(q.z+10.08)));
}
// Three pairs of cinema sconces, with their spill cut off by the solid walls.
float sconce(vec3 q) {
    vec3 d=vec3(abs(q.x-15.81)-2.285,q.y-1.98,q.z+2.923);
    vec3 east=vec3(abs(q.z-1.78)-2.08,q.y-2.141,q.x-18.465);
    vec3 front=vec3(abs(q.x-15.145)-2.735,q.y-2.141,q.z-5.165);
    if(dot(east,east)<dot(d,d)) d=east;
    if(dot(front,front)<dot(d,d)) d=front;
    return pool(d.xy*vec2(3.1,1.63))*pool(vec2(d.z*2.9,0.));
}
// Project one soft patch through the reading bay skylight. Continue it from
// the floor over the seat and the book instead of lighting each prop separately.
float gardenLight(vec3 q) {
    vec2 pane=q.xz-vec2(.49,-.15)*(3.93-q.y)-vec2(14.65,-5.925);
    vec2 edge=vec2(1.76,2.325)-abs(pane);
    float opening=smoothstep(-.14,.13,min(edge.x,edge.y));
    float bar=abs(mod(pane.y,1.55)-.775);
    return opening*(.13+.87*smoothstep(.025,.12,bar));
}
`;

// Only the static shell uses these finishes. Its vertices are already in
// cabin space, so the projection stays fixed when the player turns.
type Modify = MeshLambertMaterial['onBeforeCompile'];
export const liningShader: Modify = (shader) => {
    shader.vertexShader = 'varying vec3 lining;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nlining=position;'
    );
    shader.fragmentShader = 'varying vec3 lining;\n' + noiseGLSL + cabinLight + shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 q=lining;
        vec3 N=inverseTransformDirection(normal,viewMatrix);
        vec2 uv=vec2(abs(N.x)>.7?q.z:q.x,q.y);
        float fibre=grain(uv*18.)-.5;
        if(q.z < -10.26 && q.z > -10.36 && N.z>.9 && q.x>.7 && q.x<11.51){
            // Rough linen, with contact under the header and behind the shelves.
            float edge=min(min(q.x-.71,11.5-q.x),min(q.y-.33,4.56-q.y));
            vec2 shelf=max(vec2(abs(abs(q.x-4.13)-2.17)-1.21,q.y-3.18),0.);
            vec2 chart=max(abs(q.xy-vec2(4.11,2.91))-vec2(.86,.86),0.);
            float contact=(.46+.54*smoothstep(.0,.58,edge))
                         *(1.-.59*pool(shelf*4.5))*(1.-.56*pool(chart*10.));
            vec3 amber=vec3(1.,.61,.22);
            outgoingLight*=vec3(.72,.73,.88)+.083*fibre;
            outgoingLight+=amber*(pictureWash(q)*.85+.09*pool((q.xy-vec2(9.,2.3))*.74));
            outgoingLight*=contact;
        } else if(q.x>12.94 && q.z>=-3.09 && q.z<5.39 && q.x<18.73){
            outgoingLight*=vec3(.62,.75,.89)+fibre*.15;
            outgoingLight+=sconce(q)*vec3(.69,.315,.069);
        }
        #include <opaque_fragment>
        `
    );
};

// A thin band of sky on the dark metal and a warmer specular edge on brass.
export const metalShader: Modify = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 eye=normalize(vViewPosition);
        vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float rim=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
        float brass=step(.22,diffuseColor.r);
        float band=1.-smoothstep(.02,.14,abs(r.y+.19*r.x-.12));
        vec3 sheen=mix(vec3(.072,.143,.219),vec3(.84,.47,.14),brass);
        outgoingLight+=sheen*(.57*rim+.48*band+.12*smoothstep(0.,.8,r.y));
        #include <opaque_fragment>
        `
    );
};
