import { useLoader, useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { BackSide, Mesh, SRGBColorSpace, TextureLoader } from 'three';

export function Sky() {
    const shell = useRef<Mesh>(null);
    const map = useLoader(TextureLoader, process.env.PUBLIC_URL + '/environments/bay-sky.webp');
    map.colorSpace = SRGBColorSpace;
    const uniform = useMemo(() => ({ panorama: { value: map } }), [map]);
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
                void main(){
                    vec3 v=normalize(dir);
                    float x=fract(.377+atan(v.x,-v.z)/6.283185);
                    float y=clamp(.217 + asin(v.y)*.54, .04,.995);
                    vec3 rgb=texture2D(panorama,vec2(x,y)).rgb;
                    // Blend the seam behind the arrival point.
                    float seam=smoothstep(.0,.055,min(x,1.-x));
                    rgb=mix(.5*(texture2D(panorama,vec2(.999,y)).rgb+texture2D(panorama,vec2(.001,y)).rgb),rgb,seam);
                    gl_FragColor=vec4(rgb,1.);
                    #include <colorspace_fragment>
                }
            `}
            />
        </mesh>
    );
}
