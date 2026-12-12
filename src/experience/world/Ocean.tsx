import { useFrame } from '@react-three/fiber';
import { useMemo } from 'react';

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

const surfaceShader = `
varying vec3 pos;
uniform float t;
${noiseGLSL}
void main(){
    vec2 p=pos.xz;
    vec3 view=normalize(pos-cameraPosition);
    float distanceToEye=length(pos-cameraPosition);
    float k=p.y+65.;
    float coast=-10.+2.6*sin(-p.y*.12)+1.3*cos(p.y*.19)-26.*exp(-k*k/327.);
    float depth=max(coast-p.x,0.);
    vec2 uv=vec2(p.x+p.y,p.y-p.x)*1.39;
    float fine=grain(uv*vec2(1.3,5.5)+vec2(-t*.7,t*1.12));
    float wide=grain(uv*vec2(.55,2.)+vec2(t*.23,t*.68));
    float ripple=.6*fine+.4*wide;
    float waves=grain(p*.43+vec2(-.3*t,ripple*.53));
    float waveShine=smoothstep(.68,.75,ripple);
    float d=smoothstep(.35,10.,depth*.78+waves*1.35);
    vec3 deep=mix(vec3(.006,.205,.38),vec3(.012,.106,.265),smoothstep(6.,80.,distanceToEye));
    vec3 water=mix(vec3(.072,.582,.53),deep,d);
    water*=.74+.39*waves+.24*ripple;
    water+=vec3(.062,.102,.155)*waveShine;
    float caustic=abs(sin(7.*waves+p.x*1.5+sin(p.y*1.73+t)+ripple*1.7));
    water+=vec3(.32,.29,.18)*(1.-smoothstep(.01,.20,caustic))*(1.-d)*.55;
    float band=depth-waves*.29-.12*sin(t*1.3+p.y*1.6);
    float foam=max(1.-smoothstep(.0,.31,band),1.-smoothstep(.01,.08,abs(band-.55)))*(.67+fine*.5);
    water=mix(water,vec3(.94,1.,1.),clamp(foam,0.,.94));
    vec2 dir=normalize(view.xz);
    float angle=length(dir-vec2(-.643,-.766));
    float sun=exp(-angle*angle*235.);
    float highlights=smoothstep(.65,.81,ripple+.035*sun);
    float horizon=smoothstep(32.,184.,distanceToEye);
    water=mix(water,vec3(.24,.39,.70),horizon);
    water+=vec3(1.,.49,.18)*sun*(.014+highlights*.89+.42*horizon);
    water+=vec3(1.,.78,.54)*.29*smoothstep(.86,.94,fine)*smoothstep(.61,.77,wide);
    float shade=(1.-smoothstep(.7,1.9,abs(p.y+16.)))*smoothstep(-19.,-17.,p.x);
    shade+=1.-smoothstep(.52,1.25,length(vec2((p.x+15.)*.44,p.y+13.46)));
    water*=1.-.39*shade;
    gl_FragColor=vec4(water,1.);
    #include <colorspace_fragment>
}`;

export function Ocean() {
    const uniforms = useMemo(() => ({ t: { value: 0 } }), []);
    useFrame(({ clock }) => {
        uniforms.t.value = clock.elapsedTime;
    });
    return (
        <mesh rotation-x={-Math.PI / 2} userData={{ bayHit: 'water' }}>
            <planeGeometry args={[520, 520, 160, 160]} />
            <shaderMaterial
                uniforms={uniforms}
                vertexShader={`
            varying vec3 pos;
            uniform float t;
            void main(){
                pos=(modelMatrix*vec4(position,1.)).xyz;
                pos.y+=.044*sin(.95*pos.x-t)*cos(.72*pos.z+t*.56);
                gl_Position=projectionMatrix*viewMatrix*vec4(pos,1.);
            }`}
                fragmentShader={surfaceShader}
            />
        </mesh>
    );
}
