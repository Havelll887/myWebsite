import { useLoader, useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BackSide, Mesh, SRGBColorSpace, TextureLoader } from 'three';

// Share one cached panorama and one angular projection with the cabin glass.
export const bayProjection = `
vec2 bayUV(vec3 v) {
    float az=atan(v.x,-v.z);
    float x=fract(.496+az/6.283185+.154*sin(az)+.022*sin(az*2.));
    float y=clamp(.21+asin(clamp(v.y,-1.,1.))*1.22,.04,.993);
    // Keep the disc round where the wide-angle camera stretches the edge.
    x+=.012*tanh((x-.2703)*66.)*(1.-smoothstep(.04,.18,abs(x-.2703)));
    return vec2(x,y);
}`;

export function useBayPanorama() {
    const map = useLoader(TextureLoader, process.env.PUBLIC_URL + '/environments/bay-sky.webp');
    map.colorSpace = SRGBColorSpace;
    return useMemo(() => ({ panorama: { value: map } }), [map]);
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
                void main(){
                    vec3 v=normalize(dir);
                    vec2 coords=bayUV(v);
                    float x=coords.x, y=coords.y;
                    vec3 rgb=texture2D(panorama,coords).rgb;
                    // Blend the seam behind the arrival point.
                    float seam=smoothstep(.0,.055,min(x,1.-x));
                    rgb=mix(.5*(texture2D(panorama,vec2(.999,y)).rgb+texture2D(panorama,vec2(.001,y)).rgb),rgb,seam);
                    rgb*=vec3(1.06,1.07,1.12);
                    // Continue the distant sea up to the true horizon at every camera height.
                    float glint=exp(-235.*dot(normalize(v.xz)+vec2(.643,.766),normalize(v.xz)+vec2(.643,.766)));
                    vec3 haze=vec3(.24,.39,.70)+vec3(1.,.49,.18)*glint*.434;
                    gl_FragColor=vec4(mix(rgb,haze,1.-smoothstep(-.004,.001,v.y)),1.);
                    #include <colorspace_fragment>
                }
            `}
            />
        </mesh>
    );
}
