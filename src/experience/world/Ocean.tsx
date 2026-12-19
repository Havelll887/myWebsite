import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';
import { BufferAttribute, PlaneGeometry, Vector2, Vector3, Vector4 } from 'three';
import type { Companion } from '../player/motion';
import { rippleCount } from '../player/swim';
import { piles, lowPiles, pier } from './pier';
import { ocean, swellExposure, wavesGLSL } from './tide';
import { seabed } from './land';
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

// Keep short steps along the beach and sample the offshore swells several
// times per wavelength, even outside the bay viewed from the lighthouse.
function gridAxis(start: number, ...bands: [end: number, spacing: number][]) {
    const axis = [start];
    for (const [end, spacing] of bands) {
        const count = Math.ceil((end - start) / spacing);
        for (let i = 1; i <= count; i++) axis.push(start + (end - start) * i / count);
        start = end;
    }
    return axis;
}

function oceanGrid() {
    const reach = ocean.span * ocean.stretch;
    const xs = gridAxis(ocean.x - ocean.span, [-96, 4], [-36, 1.5], [-4, .34], [ocean.x + ocean.span, 4]);
    const zs = gridAxis(ocean.z - reach, [-112, 5], [-74, 1.5], [8, .45], [64, 1.5], [ocean.z + reach, 5]);
    const grid = new PlaneGeometry(2, 2, xs.length - 1, zs.length - 1);
    const positions = grid.attributes.position;
    const bottom = new Float32Array(positions.count);
    const exposure = new Float32Array(positions.count);
    for (let i = 0; i < positions.count; i++) {
        const x = xs[i % xs.length], z = zs[Math.floor(i / xs.length)];
        positions.setXYZ(i, x, 0, z);
        bottom[i] = seabed(x, z);
        exposure[i] = swellExposure(x, z);
    }
    grid.computeBoundingSphere();
    grid.setAttribute('bottom', new BufferAttribute(bottom, 1));
    grid.setAttribute('exposure', new BufferAttribute(exposure, 1));
    return grid;
}

const posts = [...piles, ...lowPiles].map(([x, z]) => new Vector2(x, z));
const decks = [
    new Vector4(pier.join, pier.south - pier.halfWidth * 2, pier.entry, pier.south),
    new Vector4(pier.end, pier.north, pier.join, pier.south),
    new Vector4(pier.join, pier.south, pier.join + pier.landing, pier.south + pier.landing),
];

const rippleLifetime = 1.84;
const surfaceShader = `
varying vec3 pos, longWave;
varying float waterDepth;
uniform float t;
uniform vec2 posts[${posts.length}];
uniform vec4 decks[3], boat, swimmer, strokes, palms;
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
    float windDetail=1.-smoothstep(15.,80.,distanceToEye);
    vec2 slope=vec2(swell+2.9*chop,swell*.656*cos(1.15*p.y)+1.5*chop-.0512*sin(3.2*p.y+1.07*t));
    slope=longWave.yz+slope*mix(.48,1.,windDetail)+vec2(.19*(wide-.5),.23*(fine-.5))*windDetail;
    vec3 N=normalize(vec3(-slope.x,1.,-slope.y));
    vec3 reflected=reflect(view,N);
    float fresnel=pow(1.-clamp(dot(N,-view),0.,1.),3.);
    float d=smoothstep(.58,2.48,depth+.14*(waves-.5));
    vec3 deep=mix(vec3(.008,.19,.31),vec3(.008,.081,.205),smoothstep(7.,75.,distanceToEye));
    vec3 lagoon=mix(vec3(.29,.79,.636),vec3(.022,.51,.51),smoothstep(.025,.86,depth));
    vec3 water=mix(lagoon,deep,d);
    water*=.74+.27*waves+.21*wide+.54*dot(N.xz,vec2(.72,.69));
    // Light passes through high crests, while troughs stay a deeper blue.
    water*=1.+.77*longWave.x;
    water+=vec3(.012,.19,.16)*max(0.,longWave.x);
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
        if(p.x < -25. && p.y < -52. && p.y > -74.){
            float reef=min(length((p-vec2(-35.05,-63.37))*vec2(.76,1.38))-.62,
                           length((p-vec2(-34.28,-59.61))*vec2(.86,1.5))-.41);
            float washLine=abs(reef-.13*sin(t*1.74+1.8*swirl)-.24*streak);
            foam+= (1.-smoothstep(.04,.33,washLine))*(.36+.65*shards);
            float surge=sin(t*1.55+.7*p.y)*.5+.5;
            float face=1.-smoothstep(.12,.95,depth+.16*spray-.26*surge);
            float belt=smoothstep(-74.,-71.,p.y)*(1.-smoothstep(-56.,-52.,p.y));
            float pulse=pow(max(0.,cos(8.1*depth-1.7*t+2.6*swirl+.5*streak)),3.);
            float breakwater=face*(.22+.7*shards+.47*pulse)*(.54+.69*surge);
            foam+=belt*breakwater;
            water=mix(water,water*vec3(.57,.71,.77),face*belt);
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
    water+=tint*vec3(1.,.78,.54)*.29*smoothstep(.86,.94,fine)*smoothstep(.61,.77,wide)*(1.-horizon);
    // Broken whitecaps only where several swells meet.
    float cap=smoothstep(.36,.58,longWave.x+.14*(waves-.5));
    foam+=cap*smoothstep(.47,.78,ripple)*.66*(1.-horizon);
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
        // The moving waterline follows the coat and palms. Only detached
        // crests below stay in world space when Ray turns or stops.
        float contact=strokes.z*(1.-smoothstep(.32,.66,radius));
        float broken=smoothstep(.32,.8,.49*wide+.58*noise+.19*fine);
        float rim=strokes.z*(1.-smoothstep(.0,.09,abs(radius-.375)))*broken;
        float palmDist=min(distance(q,palms.xy),distance(q,palms.zw))+offset;
        float scull=strokes.w*(1.-smoothstep(.055,.28,palmDist));
        float crest=0., trough=0., churn=0.;
        for(int i=0;i<${rippleCount};i++){
            vec4 hit=ripples[i];
            float age=t-hit.z;
            if(age<0. || age>${rippleLifetime} || hit.w<.001) continue;
            vec2 u=p-hit.xy-.12*age*axes[i];
            float outward=dot(axes[i],u);
            float side=dot(vec2(-axes[i].y,axes[i].x),u);
            float span=.24+.43*age;
            float sprayMask=1.-smoothstep(span*.28,span,abs(side));
            // A short, outward travelling bow. Only the breaking parts
            // catch light, leaving a softer shadow on their leeward side.
            float front=outward+.82*side*side/span+1.58*offset-.055-age*(.42-.076*age);
            float fade=hit.w*(1.-smoothstep(.18,${rippleLifetime},age));
            float band=.07+.036*age;
            float lip=1.-smoothstep(.0,band,abs(front));
            crest+=fade*broken*sprayMask*lip;
            trough+=fade*sprayMask*(.34+.66*broken)*(1.-smoothstep(.0,band*1.8,abs(front+.095)));
            float r=length(u-.26*outward*axes[i])+offset;
            churn+=fade*(1.-smoothstep(.0,.217+.25*age,r))*(1.-smoothstep(.0,.89,age));
        }
        vec3 spray=mix(vec3(.22,.53,.68),vec3(.91,1.,.985),day);
        float flecks=fineWake ? smoothstep(.4,.76,grain(p*34.+t*.74)+.3*(noise-.5)) : noise;
        // Darken the lee of each crest in bright water so it remains legible
        // against sky reflections without turning the night wake luminous.
        float froth=mix(.53,.91,day)*crest+(.24+.49*flecks)*rim
            +(churn+.67*scull)*(.19+.81*flecks);
        froth=clamp(froth,0.,.87);
        water*=1.-min(.74,.29*contact+mix(.34,.62,day)*min(1.,trough+.42*scull));
        water+=vec3(.003,.056,.062)*(contact+churn*.62);
        water=mix(water,spray,froth*strokes.x);
        opacity*=1.-contact*(.37-.24*froth);
    }
    gl_FragColor=vec4(water,opacity);
    #include <colorspace_fragment>
}`;

export function Ocean({ ray, tier }: { ray: Companion; tier: number }) {
    const geometry = useMemo(oceanGrid, []);
    const palm = useMemo(() => new Vector3(), []);
    const uniforms = useMemo(() => ({
        t: { value: 0 }, fineWake: { value: true }, posts: { value: posts }, decks: { value: decks },
        boat: { value: new Vector4() }, motion: { value: new Vector2(0, 1) }, ...skyUniforms,
        swimmer: { value: new Vector4() }, strokes: { value: new Vector4() }, palms: { value: new Vector4() },
        ripples: { value: ray.swim.ripples }, axes: { value: ray.swim.axes },
    }), [ray.swim]);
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
        const scull = w.active && !w.climbing ? w.blend * (w.reduced ? .38 : 1) : 0;
        if (scull > 0) {
            // The water shader projects onto the opposite axes to the rig.
            const hands = uniforms.palms.value;
            w.handStroke(-1, palm);
            hands.set(-palm.x, -palm.z, 0, 0);
            w.handStroke(1, palm);
            hands.z = -palm.x;
            hands.w = -palm.z;
        }
        uniforms.strokes.value.set(w.active || w.wet > 3 || w.ripples.some(h => w.time - h.z < rippleLifetime) ? 1 : 0,
            w.effort, contact, scull);
    });
    return (
        <mesh geometry={geometry} raycast={staticRaycast(geometry)} userData={{ bayHit: 'water' }} renderOrder={-1}>
            <shaderMaterial
                transparent
                uniforms={uniforms}
                vertexShader={`
            varying vec3 pos, longWave;
            varying float waterDepth;
            attribute float bottom, exposure;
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
