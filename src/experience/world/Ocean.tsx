import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { BufferAttribute, PlaneGeometry, Vector2, Vector4 } from 'three';
import type { Companion } from '../player/motion';
import { rippleCount } from '../player/swim';
import { piles, lowPiles, pier } from './pier';
import { wavesGLSL } from './tide';
import { ground } from './land';
import { staticRaycast } from '../player/picking';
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
    const grid = new PlaneGeometry(2, 2, 192, 224);
    const positions = grid.attributes.position;
    const bottom = new Float32Array(positions.count);
    const expand = (v: number) => v * 32 + Math.sign(v) * 234 * Math.pow(Math.abs(v), 12);
    for (let i = 0; i < positions.count; i++) {
        const x = expand(positions.getX(i)) - 9;
        const z = -expand(positions.getY(i)) * 1.36 - 27;
        positions.setXYZ(i, x, 0, z);
        bottom[i] = Math.abs(x) < 46 && Math.abs(z) < 94 ? Math.max(-3, ground(x, z)) : -3;
    }
    grid.computeBoundingSphere();
    grid.setAttribute('bottom', new BufferAttribute(bottom, 1));
    return grid;
}

const posts = [...piles, ...lowPiles].map(([x, z]) => new Vector2(x, z));
const decks = [
    new Vector4(pier.join, pier.south - pier.halfWidth * 2, pier.entry, pier.south),
    new Vector4(pier.end, pier.north, pier.join, pier.south),
    new Vector4(pier.join, pier.south, pier.join + pier.landing, pier.south + pier.landing),
];

const surfaceShader = `
varying vec3 pos;
varying float waterDepth;
uniform float t;
uniform vec2 posts[${posts.length}];
uniform vec4 decks[3], boat, swimmer, strokes;
uniform vec4 ripples[${rippleCount}];
uniform vec2 axes[${rippleCount}];
uniform vec2 motion;
uniform bool fineWake;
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
    vec2 uv=vec2(.9*p.x+.44*p.y,.9*p.y-.44*p.x);
    float waves=grain(uv*.52+vec2(-.19*t,.08*t));
    float wide=grain(uv*vec2(.93,3.6)+vec2(.21*t,.58*t)+waves*1.65);
    float fine=grain(vec2(uv.x-.4*uv.y,uv.y+.28*uv.x)*vec2(3.1,11.)+vec2(-t*.47,t*1.28)+wide*1.36);
    float ripple=.52*fine+.48*wide;
    // Slope of the displaced surface, with smaller crossing wind waves.
    float swell=.07424*cos(1.28*p.x-1.44*t+.73*sin(p.y*1.15));
    float chop=.019*cos(2.9*p.x+1.5*p.y-2.3*t);
    vec2 slope=vec2(swell+2.9*chop,swell*.656*cos(1.15*p.y)+1.5*chop-.0512*sin(3.2*p.y+1.07*t));
    slope+=vec2(.19*(wide-.5),.23*(fine-.5))*(1.-smoothstep(15.,80.,distanceToEye));
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 reflected=reflect(view,N);
    float fresnel=pow(1.-clamp(dot(N,-view),0.,1.),3.);
    float d=smoothstep(.58,2.48,depth+.14*(waves-.5));
    vec3 deep=mix(vec3(.008,.19,.31),vec3(.008,.081,.205),smoothstep(7.,75.,distanceToEye));
    vec3 lagoon=mix(vec3(.29,.79,.636),vec3(.022,.51,.51),smoothstep(.025,.86,depth));
    vec3 water=mix(lagoon,deep,d);
    water*=.74+.27*waves+.21*wide+.54*dot(N.xz,vec2(.72,.69));
    float foam=0.;
    float opacity=1.;
    if(distanceToEye<43. && depth<2.4){
        float detail=(1.-smoothstep(14.,43.,distanceToEye))*(1.-smoothstep(1.3,2.4,depth));
        vec2 drift=p+vec2(-.27*t,.07*t);
        float swirl=grain(drift*1.74);
        float streak=grain(drift*vec2(5.8,3.2)+swirl);
        vec2 refraction=.19*vec2(sin(p.y*2.2+t*.75),cos(p.x*2.8-t*.8))+.23*vec2(waves,swirl);
        vec2 bend=.11*vec2(sin(p.x*6.+swirl*2.+.54*t),sin(5.*p.y+waves*3.-.6*t));
        float net=0.;
        if(depth<1.18){
            float light=cells((p+refraction+1.55*bend)*vec2(2.12,1.8)+.16*t);
            net=(1.-smoothstep(.0,.18,light))*streak*smoothstep(.27,.66,swirl)*(1.-smoothstep(.22,1.18,depth));
        }
        float wash=1.-smoothstep(.012,.41,depth+.056*swirl);
        vec3 sand=mix(vec3(.35,.77,.59),vec3(.83,.66,.4),wash*wash);
        water=mix(water,sand*(.82+.28*swirl),wash*detail);
        water+=vec3(.14,.195,.155)*detail*(net+.08*streak)*smoothstep(.015,.19,depth);
        // The active swash is attached to the moving waterline. The second
        // crest erodes into small flecks, leaving pools of clear water.
        vec2 bubbles=drift*vec2(9.4,6.6)+1.8*refraction+.61*streak;
        float spray=grain(bubbles*2.47);
        float pores=grain(bubbles+spray*.33);
        float edge=depth+.039*(streak-.5)+.024*(spray-.5);
        // Blend just the last few centimetres of the swash into the wet
        // ground. The foam crest travels slightly behind its thinning edge.
        opacity=smoothstep(.0,.031,depth+.009*(spray-.5))*mix(.48,1.,smoothstep(.04,.48,depth));
        float lip=1.-smoothstep(.002,.020,abs(edge-.024));
        float froth=1.-smoothstep(.015,.07+.104*swirl,edge);
        float shards=smoothstep(.39,.58,.47*streak+.25*spray+.28*swirl+.34*(.5-pores));
        float outer=depth+.057*(streak-.5)+.07*(swirl-.5);
        float crest=max(0.,cos(outer*15.+t*1.51+swirl*2.6+.81*sin(p.y*1.7)));
        float fragment=pow(crest,5.)*smoothstep(.32,.66,swirl)*smoothstep(.034,.13,depth)*(1.-smoothstep(.15,.64,depth));
        foam=max(lip*.89,froth*(.24+.64*shards+.28*spray));
        foam+=fragment*(.12+.37*shards)+.1*shards*(1.-smoothstep(.07,.28,depth));
        if(p.x>decks[1].x-.6 && p.x<decks[0].z+.6 && p.y>decks[1].y-.6 && p.y<decks[2].w+.6){
            float closest=1.;
            for(int i=0;i<${posts.length};i++){
                vec2 delta=p-posts[i];
                closest=min(closest,dot(delta,delta));
            }
            float wake=sqrt(closest)+.055*(streak-.5);
            foam+=.61*(1.-smoothstep(.11,.25,wake))+.38*(1.-smoothstep(.0,.047,abs(wake-.31-.058*sin(2.*t+p.y))))*shards;
        }
        foam*=detail;
    }
    float sun=bayReflection(view);
    float day=max(bayLight.x,bayLight.y);
    vec3 tint=mix(vec3(.133,.157,.38),vec3(1.),day);
    water*=tint;
    vec3 reflectedSky=mix(bayHorizon,vec3(.18,.46,.74)*tint,smoothstep(.0,.67,reflected.y));
    float facets=smoothstep(.52,.86,.48*wide+.28*fine+.24*waves+dot(N.xz,vec2(.43,.75)));
    water=mix(water,reflectedSky,clamp(.08+.56*fresnel+.14*facets,0.,.8));
    float glints=pow(max(dot(reflected,baySunDir),0.),128.);
    water+=bayGlint*glints*(.43+1.37*fine)*smoothstep(-.04,.13,baySunDir.y);
    water+=mix(vec3(.013,.047,.075),vec3(.11,.196,.228),day)
        *smoothstep(.718,.852,ripple)*(.44+.7*waves);
    float highlights=smoothstep(.65,.81,ripple+.035*sun);
    float horizon=smoothstep(32.,184.,distanceToEye);
    water=mix(water,bayHorizon,horizon);
    float arc=exp(-3.*abs(view.y+baySunDir.y));
    water+=bayGlint*sun*(.014+highlights*(.56+.48*arc)*smoothstep(.018,.65,depth)+.42*horizon);
    water+=tint*vec3(1.,.78,.54)*.29*smoothstep(.86,.94,fine)*smoothstep(.61,.77,wide);
    float shade=0.;
    for(int i=0;i<3;i++){
        vec4 deck=decks[i];
        vec2 edge=max(deck.xy-p,p-deck.zw);
        shade=max(shade,1.-smoothstep(-.2,.67,max(edge.x,edge.y)));
    }
    vec2 rel=p-boat.xy;
    vec2 local=vec2(dot(rel,boat.zw),dot(rel,vec2(-boat.w,boat.z)));
    float hull=length(vec2(max(abs(local.x)-1.53,0.),local.y));
    shade=max(shade,1.-smoothstep(.88,1.57,hull));
    water*=1.-.42*shade;
    if (motion.x > .007 && abs(local.y) < 8. && abs(local.x) < 18.) {
        float aft = local.x * motion.y;
        float trail = max(0., aft - 2.55);
        float span = 2. + 13. * motion.x;
        float across = abs(local.y);
        float chop = fineWake ? grain(p*6. + t*.75) : fine;
        float crest = abs(across - .72 - .29*trail + .33*(chop-.5));
        float arms = (1.-smoothstep(.025,.33+.05*trail,crest)) * smoothstep(1.8,3.,aft);
        float froth = (1.-smoothstep(.36,1.1+.17*trail,across)) * smoothstep(2.45,2.87,aft);
        float bow = 1.-smoothstep(.025,.33,abs(hull-1.14+.19*(chop-.5)));
        float fade = 1.-smoothstep(.16*span,span,trail);
        foam += (arms + froth*.93 + bow*.72) * fade * (.34+.82*chop) * sqrt(motion.x);
    }
    water=mix(water,tint*vec3(.90,1.,.98),clamp(foam,0.,.97));
    if(strokes.x>0. && distance(p,swimmer.xy)<4.5){
        vec2 delta=p-swimmer.xy;
        vec2 q=vec2(dot(delta,swimmer.zw),dot(delta,vec2(-swimmer.w,swimmer.z)));
        float noise=grain(p*11.+vec2(.61*t,-.34*t));
        float offset=.058*(noise-.5)+.041*(wide-.5);
        float radius=length(vec2(q.x,(q.y+.032+.092*strokes.y)*.83))+offset;
        float contact=strokes.z*(1.-smoothstep(.31,.61,radius));
        float rim=strokes.z*(1.-smoothstep(.0,.07,abs(radius-.345)))*(.55+.57*wide);
        float crest=0., trough=0., churn=0.;
        for(int i=0;i<${rippleCount};i++){
            vec4 hit=ripples[i];
            float age=t-hit.z;
            if(age<0. || age>1.84 || hit.w<.001) continue;
            vec2 u=p-hit.xy-.12*age*axes[i];
            float outward=dot(axes[i],u);
            float side=dot(vec2(-axes[i].y,axes[i].x),u);
            float span=.18+.39*age;
            float sprayMask=1.-smoothstep(span*.28,span,abs(side));
            // A short, outward travelling bow. Only the breaking parts
            // catch light, leaving a softer shadow on their leeward side.
            float front=outward+.82*side*side/span+1.58*offset-.055-age*(.42-.076*age);
            float fade=hit.w*(1.-smoothstep(.03,1.49,age));
            float broken=smoothstep(.32,.8,.49*wide+.58*noise+.19*fine);
            float band=.058+.034*age;
            float lip=1.-smoothstep(.0,band,abs(front));
            crest+=fade*broken*sprayMask*lip;
            trough+=fade*sprayMask*(.34+.66*broken)*(1.-smoothstep(.0,band*1.8,abs(front+.095)));
            float r=length(u-.26*outward*axes[i])+offset;
            churn+=fade*(1.-smoothstep(.0,.217+.25*age,r))*(1.-smoothstep(.0,.89,age));
        }
        vec3 spray=mix(vec3(.24,.57,.73),vec3(.81,1.,.965),day);
        float flecks=fineWake ? smoothstep(.4,.76,grain(p*34.+t*.74)+.3*(noise-.5)) : noise;
        float froth=clamp(.52*crest+(.23+.45*flecks)*rim+churn*(.19+.81*flecks),0.,.87);
        water*=1.-.27*contact-.34*min(1.,trough);
        water+=vec3(.003,.056,.062)*(contact+churn*.62);
        water=mix(water,spray,froth*strokes.x);
        opacity*=1.-contact*(.37-.24*froth);
    }
    gl_FragColor=vec4(water,opacity);
    #include <colorspace_fragment>
}`;

export function Ocean({ ray, tier }: { ray: Companion; tier: number }) {
    const geometry = useMemo(oceanGrid, []);
    const uniforms = useMemo(() => ({
        t: { value: 0 }, fineWake: { value: true }, posts: { value: posts }, decks: { value: decks },
        boat: { value: new Vector4() }, motion: { value: new Vector2(0, 1) }, ...skyUniforms,
        swimmer: { value: new Vector4() }, strokes: { value: new Vector4() },
        ripples: { value: ray.swim.ripples }, axes: { value: ray.swim.axes },
    }), []);
    useFrame(() => {
        uniforms.t.value = ray.swim.time;
        uniforms.fineWake.value = tier > 0;
        const { x, z, yaw } = ray.trial.boat;
        uniforms.motion.value.x = ray.trial.wake;
        if (Math.abs(ray.trial.speed) > .05) uniforms.motion.value.y = Math.sign(ray.trial.speed);
        uniforms.boat.value.set(x, z, Math.cos(yaw), -Math.sin(yaw));
        const w = ray.swim;
        uniforms.swimmer.value.set(ray.x, ray.z, Math.cos(ray.yaw), -Math.sin(ray.yaw));
        uniforms.ripples.value = w.ripples;
        uniforms.axes.value = w.axes;
        const contact = w.active ? Math.min(1, Math.max(0, (w.level - w.height - .12) * 2.35)) : 0;
        uniforms.strokes.value.set(w.active || w.wet > 3 || w.ripples.some(h => w.time - h.z < 1.84) ? 1 : 0,
            w.effort, contact, 0);
    });
    return (
        <mesh geometry={geometry} raycast={staticRaycast(geometry)} userData={{ bayHit: 'water' }} renderOrder={-1}>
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
                ${wavesGLSL}
                waterDepth=pos.y-bottom;
                gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
            }`}
                fragmentShader={surfaceShader}
            />
        </mesh>
    );
}
