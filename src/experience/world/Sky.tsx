import { useLoader, useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BackSide, Mesh, SRGBColorSpace, TextureLoader } from 'three';
import { bayLightGLSL, skyUniforms } from './daylight';

// Share one cached panorama and one angular projection with the cabin glass.
export const bayProjection = `
${bayLightGLSL}
vec2 bayUV(vec3 v) {
    float az=atan(v.x,-v.z);
    float x=fract(.496+az/6.283185+.154*sin(az)+.022*sin(az*2.));
    float y=clamp(.21+asin(clamp(v.y,-1.,1.))*1.22,.04,.993);
    return vec2(x,y);
}

vec3 bayClouds(vec2 uv,float bias){
    vec3 paint=texture2D(panorama,uv,bias).rgb;
    // Replace the original baked sun with neighbouring strips of the same
    // cloud bank. The only visible disc is drawn in angular space below.
    float cut=length((uv-vec2(.2703,.240))*vec2(72.,24.));
    if(cut<1.3){
        vec3 west=texture2D(panorama,vec2(.250,uv.y),bias).rgb;
        vec3 east=texture2D(panorama,vec2(.291,uv.y),bias).rgb;
        paint=mix(mix(west,east,smoothstep(.25,.291,uv.x)),paint,smoothstep(.88,1.30,cut));
    }
    float seam=min(uv.x,1.-uv.x);
    if(seam<.055){
        vec3 a=texture2D(panorama,vec2(.999,uv.y),bias).rgb;
        vec3 b=texture2D(panorama,vec2(.001,uv.y),bias).rgb;
        paint=mix((a+b)*.5,paint,smoothstep(.0,.055,seam));
    }
    return paint;
}

// Keep the painted silhouettes, but separate their warm highlights from
// the sky. The water and glazing use the same horizon and light direction.
vec3 baySky(vec3 v,float bias){
    vec2 uv=bayUV(v);
    vec3 paint=bayClouds(uv,bias);
    float cloud=smoothstep(.075,.36,paint.r+.16*(.68-paint.b));
    float value=dot(paint,vec3(.37,.52,.11));
    float edge=smoothstep(.19,.81,value);
    float up=smoothstep(.0,.59,v.y);
    vec3 noon=mix(vec3(.53,.82,1.),vec3(.033,.29,.86),up);
    vec3 whites=mix(vec3(.16,.392,.79),vec3(1.,.997,.94),edge);
    noon=mix(noon,whites,cloud*(.56+.44*up));
    vec3 night=mix(vec3(.062,.119,.31),vec3(.005,.013,.066),up);
    night=mix(night,mix(vec3(.017,.03,.115),vec3(.164,.245,.46),edge*edge),cloud*.78);
    vec3 sky=mix(night,noon,bayLight.x);
    vec3 dusk=paint*vec3(1.06,1.07,1.12);
    vec3 dawn=mix(paint*vec3(.95,.98,1.24),noon,.29);
    sky=mix(sky,mix(dusk,dawn,smoothstep(.0,.52,baySunDir.x)),bayLight.y);
    // Only the cap above the painted panorama is procedural.
    sky=mix(sky,mix(vec3(.002,.005,.032),vec3(.032,.167,.623),max(bayLight.x,bayLight.y)),smoothstep(.55,.88,v.y));
    float d=length(v-baySunDir);
    float radius=mix(.026,.028,bayLight.z);
    float discDistance=d;
    // A wide field of view otherwise stretches the moon near the screen edge.
    // Keep reflected rays in angular space and preserve the broad halo.
    if(bias==0.){
        vec3 ray=mat3(viewMatrix)*v, centre=mat3(viewMatrix)*baySunDir;
        if(centre.z<-.33 && ray.z<-.10){
            vec2 offset=ray.xy/ray.z-centre.xy/centre.z;
            discDistance=mix(d,length(offset)*sqrt(-centre.z),smoothstep(.33,.52,-centre.z));
        }
    }
    float disc=1.-smoothstep(radius-.001,radius+.0012,discDistance);
    float halo=exp(-11.*d)+.26*exp(-3.8*d);
    vec3 orb=mix(vec3(1.35,1.26,.76),vec3(.80,.93,1.),bayLight.z);
    sky+=bayGlint*halo*mix(.76,.34,bayLight.z);
    sky=mix(sky,orb,disc);
    vec3 distant=bayHorizon+bayGlint*bayReflection(v)*.434;
    return mix(distant,sky,smoothstep(-.004,.001,v.y));
}`;

export function useBayPanorama() {
    const map = useLoader(TextureLoader, process.env.PUBLIC_URL + '/environments/bay-sky.webp');
    map.colorSpace = SRGBColorSpace;
    return useMemo(() => ({ panorama: { value: map }, ...skyUniforms }), [map]);
}

export function Sky() {
    const shell = useRef<Mesh>(null);
    const uniform = useBayPanorama();
    useFrame(({ camera }) => {
        shell.current?.position.copy(camera.position);
    });
    return (
        <mesh ref={shell} frustumCulled={false} renderOrder={-10}>
            <sphereGeometry args={[320, 48, 24]} />
            <shaderMaterial
                side={BackSide}
                depthWrite={false}
                uniforms={uniform}
                vertexShader={`
                varying vec3 dir;
                void main(){dir=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
            `}
                fragmentShader={`
                uniform sampler2D panorama;
                varying vec3 dir;
                ${bayProjection}
                // Scatter stable stars on the hemisphere, not on screen space.
                float stars(vec3 v){
                    vec2 st=v.xz/(1.+v.y)*94.;
                    vec3 p=fract(floor(st).xyx*vec3(.1031,.1030,.0973));
                    p+=dot(p,p.yxz+33.33);
                    vec3 seed=fract((p.xxy+p.yzz)*p.zyx);
                    vec2 offset=fract(st)-(.25+.5*seed.xy);
                    float point=exp(-dot(offset,offset)*390.);
                    return point*smoothstep(.91,1.,seed.z);
                }
                void main(){
                    vec3 v=normalize(dir);
                    vec3 rgb=baySky(v,0.);
                    if(bayLight.z>0. && v.y>.08){
                        float dim=smoothstep(.08,.34,v.y)*smoothstep(.05,.15,length(v-baySunDir));
                        rgb+=vec3(.8,.86,1.)*stars(v)*bayLight.z*dim;
                    }
                    gl_FragColor=vec4(rgb,1.);
                    #include <colorspace_fragment>
                }
            `}
            />
        </mesh>
    );
}
