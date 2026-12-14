import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { BufferAttribute, PlaneGeometry } from 'three';
import { ground } from './land';
import { bayLightGLSL, skyUniforms } from './daylight';

// Smooth value noise with no texture allocation, shared by land and ocean.
export const noiseGLSL = `
float hash21(vec2 p) {
    vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));
    q+=dot(q,q.yzx+19.19);
    return fract((q.x+q.y)*q.z);
}
float grain(vec2 p) {
    vec2 a=floor(p), b=fract(p); b=b*b*(3.-2.*b);
    return mix(mix(hash21(a),hash21(a+vec2(1,0)),b.x),mix(hash21(a+vec2(0,1)),hash21(a+1.),b.x),b.y);
}`;

// Concentrate the vertices around the accessible part of the bay. Sampling the
// same seabed as the terrain also follows the ramp where it meets the pier.
function oceanGrid() {
    const grid = new PlaneGeometry(2, 2, 192, 192);
    const positions = grid.attributes.position;
    const bottom = new Float32Array(positions.count);
    const expand = (v: number) => v * 32 + Math.sign(v) * 234 * Math.pow(Math.abs(v), 12);
    for (let i = 0; i < positions.count; i++) {
        const x = expand(positions.getX(i)) - 9;
        const z = -expand(positions.getY(i)) - 10;
        positions.setXYZ(i, x, 0, z);
        bottom[i] = Math.abs(x) < 46 && Math.abs(z) < 66 ? Math.max(-3, ground(x, z)) : -3;
    }
    grid.computeBoundingSphere();
    grid.setAttribute('bottom', new BufferAttribute(bottom, 1));
    return grid;
}

const surfaceShader = `
varying vec3 pos;
varying float waterDepth;
uniform float t;
${bayLightGLSL}
${noiseGLSL}
// Distance to the two closest sites. Their difference draws a broken network
// of light on the seabed and small pockets in the foam.
float cells(vec2 uv){
    vec2 id=floor(uv),st=fract(uv);
    vec2 nearest=vec2(5.);
    for(int i=-1;i<=1;i++){
        for(int j=-1;j<=1;j++){
            vec2 o=vec2(float(i),float(j));
            vec2 site=.18+.64*vec2(hash21(id+o),hash21(id+o+17.));
            vec2 v=o+site-st;
            float d=dot(v,v);
            nearest=vec2(min(nearest.x,d),min(nearest.y,max(nearest.x,d)));
        }
    }
    return sqrt(nearest.y)-sqrt(nearest.x);
}
void main(){
    vec2 p=pos.xz;
    vec3 view=normalize(pos-cameraPosition);
    float distanceToEye=length(pos-cameraPosition);
    float depth=max(waterDepth,0.);
    vec2 uv=vec2(p.x+p.y,p.y-p.x)*1.39;
    float fine=grain(uv*vec2(1.3,5.5)+vec2(-t*.7,t*1.12));
    float wide=grain(uv*vec2(.55,2.)+vec2(t*.23,t*.68));
    float ripple=.6*fine+.4*wide;
    float waves=grain(p*.43+vec2(-.3*t,ripple*.53));
    float waveShine=smoothstep(.68,.75,ripple);
    float d=smoothstep(.24,1.96,depth+.13*(waves-.5));
    vec3 deep=mix(vec3(.007,.19,.34),vec3(.014,.114,.265),smoothstep(8.,80.,distanceToEye));
    vec3 water=mix(vec3(.035,.58,.53),deep,d);
    water*=.76+.33*waves+.19*ripple;
    water+=vec3(.052,.079,.103)*waveShine;
    float foam=0.;
    float opacity=1.;
    if(distanceToEye<43. && depth<2.4){
        float detail=(1.-smoothstep(14.,43.,distanceToEye))*(1.-smoothstep(1.3,2.4,depth));
        vec2 drift=p+vec2(-.27*t,.07*t);
        float swirl=grain(drift*1.74);
        float streak=grain(drift*vec2(5.8,3.2)+swirl);
        vec2 refraction=.19*vec2(sin(p.y*2.2+t*.75),cos(p.x*2.8-t*.8))+.23*vec2(waves,swirl);
        vec2 bend=.11*vec2(sin(p.x*6.+swirl*2.+.54*t),sin(5.*p.y+waves*3.-.6*t));
        float light=cells((p+refraction+bend)*vec2(1.84,1.56)+.16*t);
        float net=(1.-smoothstep(.006,.12,light))*(.26+.74*streak)*smoothstep(.24,.74,swirl);
        float wash=1.-smoothstep(.012,.41,depth+.056*swirl);
        vec3 sand=mix(vec3(.28,.53,.46),vec3(.72,.49,.29),wash*wash);
        water=mix(water,sand*(.82+.28*swirl),wash*detail);
        water+=vec3(.21,.25,.19)*detail*(net+.06*streak)*smoothstep(.015,.19,depth);
        // The active swash is attached to the moving waterline. The second
        // crest erodes into small flecks, leaving pools of clear water.
        vec2 bubbles=drift*vec2(9.4,6.6)+1.8*refraction+.61*streak;
        float spray=grain(bubbles*2.47);
        float pores=grain(bubbles+spray*.33);
        float edge=depth+.039*(streak-.5)+.024*(spray-.5);
        // Blend just the last few centimetres of the swash into the wet
        // ground. The foam crest travels slightly behind its thinning edge.
        opacity=smoothstep(.0,.031,depth+.009*(spray-.5));
        float lip=1.-smoothstep(.002,.020,abs(edge-.024));
        float froth=1.-smoothstep(.015,.07+.104*swirl,edge);
        float shards=smoothstep(.39,.58,.47*streak+.25*spray+.28*swirl+.34*(.5-pores));
        float outer=depth+.057*(streak-.5)+.07*(swirl-.5);
        float crest=max(0.,cos(outer*21.+t*1.58+.63*sin(p.y*1.7)));
        float fragment=pow(crest,5.)*smoothstep(.32,.66,swirl)*smoothstep(.034,.13,depth)*(1.-smoothstep(.15,.64,depth));
        foam=max(lip*.89,froth*(.24+.64*shards+.28*spray));
        foam+=fragment*(.24+.67*shards)+.16*shards*(1.-smoothstep(.07,.28,depth));
        float pile=-7.1-2.12*clamp(floor((-p.x-7.1)/2.12+.5),0.,5.);
        float wake=length(vec2(p.x-pile,abs(p.y+16.)-1.21))+.044*(streak-.5);
        foam+=.48*(1.-smoothstep(.11,.27,wake))+.29*(1.-smoothstep(.0,.036,abs(wake-.33-.065*sin(2.*t))))*shards;
        foam*=detail;
    }
    float sun=bayReflection(view);
    float day=max(bayLight.x,bayLight.y);
    vec3 tint=mix(vec3(.133,.157,.38),vec3(1.),day);
    water*=tint;
    float highlights=smoothstep(.65,.81,ripple+.035*sun);
    float horizon=smoothstep(32.,184.,distanceToEye);
    water=mix(water,bayHorizon,horizon);
    float arc=exp(-3.*abs(view.y+baySunDir.y));
    water+=bayGlint*sun*(.014+highlights*(.56+.48*arc)*smoothstep(.018,.65,depth)+.42*horizon);
    water+=tint*vec3(1.,.78,.54)*.29*smoothstep(.86,.94,fine)*smoothstep(.61,.77,wide);
    float shade=(1.-smoothstep(.7,1.9,abs(p.y+16.)))*smoothstep(-19.,-17.,p.x);
    shade+=1.-smoothstep(.52,1.25,length(vec2((p.x+15.)*.44,p.y+13.46)));
    water*=1.-.39*shade;
    water=mix(water,tint*vec3(.90,1.,.98),clamp(foam,0.,.97));
    gl_FragColor=vec4(water,opacity);
    #include <colorspace_fragment>
}`;

export function Ocean() {
    const geometry = useMemo(oceanGrid, []);
    const uniforms = useMemo(() => ({ t: { value: 0 }, ...skyUniforms }), []);
    useFrame(({ clock }) => {
        uniforms.t.value = clock.elapsedTime;
    });
    return (
        <mesh geometry={geometry} userData={{ bayHit: 'water' }} renderOrder={-1}>
            <shaderMaterial
                transparent
                uniforms={uniforms}
                vertexShader={`
            varying vec3 pos;
            varying float waterDepth;
            attribute float bottom;
            uniform float t;
            void main(){
                pos=(modelMatrix*vec4(position,1.)).xyz;
                float swell=.058*sin(1.28*pos.x-1.44*t+.73*sin(pos.z*1.15));
                pos.y+=swell+.019*sin(2.9*pos.x+1.5*pos.z-2.3*t)+.016*cos(3.2*pos.z+t*1.07);
                waterDepth=pos.y-bottom;
                gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
            }`}
                fragmentShader={surfaceShader}
            />
        </mesh>
    );
}
