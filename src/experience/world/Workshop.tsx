import { clearView, type Clearance } from './occlusion';
import { useMemo } from 'react';
import { AdditiveBlending, MeshLambertMaterial } from 'three';
import { studio } from './land';
import { noiseGLSL } from './Ocean';
import { lanterns } from './furnish';

export const timberShader: MeshLambertMaterial['onBeforeCompile'] = (shader) => {
    shader.vertexShader =
        'varying vec3 vBoard;\n' +
        shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        vBoard=position;
    `
        );
    shader.fragmentShader =
        'varying vec3 vBoard;\n' +
        noiseGLSL +
        '\n' +
        shader.fragmentShader
            .replace(
                '#include <color_fragment>',
                `
        #include <color_fragment>
        vec3 p=vBoard;
        float stripe=p.y*19.+p.z*.57+p.x*.27;
        float warp=grain(vec2(p.x+p.z,p.y*2.));
        vec2 uv=vec2((p.x+p.z)*2.,stripe+warp*1.95);
        float wood=grain(uv)+grain(uv*4.)*.44;
        float line=1.-smoothstep(.06,.14,abs(wood-.73));
        vec3 pigment=diffuseColor.rgb;
        float timber=smoothstep(.026,.09,pigment.r-pigment.b);
        diffuseColor.rgb*=mix(.89+.15*warp,.65+.38*wood+.105*line,timber);
    `
            )
            .replace(
                '#include <opaque_fragment>',
                `
        // Warm bounce pools inside, cooler cel shadows on the beams and the eaves.
        vec3 q=p-vec3(${studio.x},${studio.floor},${studio.z});
        vec3 d=vec3(abs(q.x)-2.,(q.y-2.41)*.68,q.z-1.55);
        float room=(1.-smoothstep(3.2,3.62,abs(q.z)))*(1.-smoothstep(4.75,5.,abs(q.x)))*(1.-smoothstep(3.25,3.43,q.y));
        float bounce=.47+1.8/(.43+dot(d,d));
        vec3 a=vec3(abs(q.x)-4.16,q.y-2.65,q.z-4.72);
        float porch=1.42/(.27+dot(a,a));
        float level=smoothstep(.41,.54,dot(outgoingLight,vec3(.3,.59,.11)));
        outgoingLight*=mix(vec3(1.18,1.19,1.32),vec3(1.1,1.04,.97),level);
        outgoingLight+=diffuseColor.rgb*vec3(1.,.61,.244)*(room*bounce+porch);
        float glow=step(.98,pigment.r)*step(.74,pigment.g);
        outgoingLight=mix(outgoingLight,pigment*vec3(1.75,1.,.63),glow);
        #include <opaque_fragment>
    `
            );
};

const vertex = `
    varying vec2 vUv;
    varying vec3 vEye;
    void main(){
        vUv=uv;
        vec4 w=modelMatrix*vec4(position,1.);
        vEye=normalize(cameraPosition-w.xyz);
        gl_Position=projectionMatrix*viewMatrix*w;
    }`;
export function Windows({ clearance }: { clearance: Clearance }) {
    const uniforms = useMemo(() => ({ clearance }), [clearance]);
    const { x, z, floor: y } = studio;
    const lights = useMemo(() => lanterns.map(([lx, ly, lz]) => [lx, ly, lz + 0.14] as const), []);
    return (
        <>
            <mesh position={[x, y + 1.842, z + 3.459]} renderOrder={2}>
                <planeGeometry args={[9.97, 2.85]} />
                <shaderMaterial
                    transparent
                    depthWrite={false}
                    vertexShader={vertex}
                    uniforms={uniforms}
                    fragmentShader={`
                ${clearView}
                varying vec2 vUv;
                varying vec3 vEye;
                void main(){
                    hideForeground();
                    vec3 eye=normalize(vEye);
                    float incidence=1.-max(0.,eye.z);
                    float band=vUv.x+eye.x*.21-vUv.y*.17;
                    float slash=1.-smoothstep(.01,.043,abs(fract(band*3.)-.21));
                    float sky=smoothstep(.14,1.,vUv.y);
                    vec3 tint=mix(vec3(.56,.23,.068),vec3(.143,.34,.56),sky);
                    gl_FragColor=vec4(tint+slash*.16,.087+.18*sky+.36*incidence+.09*slash);
                    #include <colorspace_fragment>
                }`}
                />
            </mesh>
            {lights.map((center, i) => (
                <mesh key={i} position={[...center]} renderOrder={3}>
                    <planeGeometry args={[1.62, 1.62]} />
                    <shaderMaterial
                        transparent
                        depthWrite={false}
                        blending={AdditiveBlending}
                        vertexShader={vertex}
                        uniforms={uniforms}
                        fragmentShader={`
                ${clearView}
                varying vec2 vUv;
                void main(){
                    hideForeground();
                    float r=length(vUv-.5);
                    float glow=pow(max(0.,1.-2.*r),3.);
                    gl_FragColor=vec4(1.,.52,.133,glow*.72);
                }`}
                    />
                </mesh>
            ))}
        </>
    );
}
