import { type Group, type Mesh, type Material } from 'three';
import { studio } from './land';
import { floorShader, timberShader } from './Workshop';

// The GLB contains closed panes. Draw only the near face of each pane. Its
// front frame, rear frame and side doors all remain part of the physical model.
const glassVertex = `
varying vec3 point;
varying vec3 axis;
varying vec3 world;
void main(){
    point=position;
    world=(modelMatrix*vec4(point,1.)).xyz;
    axis=normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const glassFragment = `
varying vec3 point;
varying vec3 axis;
varying vec3 world;
void main(){
    vec3 eye=normalize(cameraPosition-world);
    float incidence=1.-abs(dot(eye,normalize(axis)));
    float across=abs(axis.x)>.72?point.z:point.x;
    vec3 ref=reflect(-eye,normalize(axis));
    float stripe=fract(across*.357+dot(ref.xz,vec2(.075,.16))-point.y*.179);
    float glint=1.-smoothstep(.029,.041,abs(stripe-.29));
    glint+=.68*(1.-smoothstep(.003,.012,abs(stripe-.36)));
    float sky=smoothstep(.55,3.32,point.y);
    vec3 tint=mix(vec3(.19,.135,.11),vec3(.115,.355,.53),sky);
    float gleam=1.-smoothstep(.06,.52,abs(ref.y-.06));
    vec3 reflection=mix(tint,vec3(.79,.88,1.),.47*glint+.17*gleam);
    gl_FragColor=vec4(reflection,.13+.11*sky+.31*incidence+.12*glint);
    #include <colorspace_fragment>
}`;

function Finish({ kind, base }: { kind: string; base: boolean }) {
    if (kind === 'Glass')
        return (
            <shaderMaterial
                transparent
                depthWrite={false}
                vertexShader={glassVertex}
                fragmentShader={glassFragment}
            />
        );
    if (kind === 'Glow') return <meshBasicMaterial vertexColors color={[1.66, 1.25, 0.72]} />;
    if (kind === 'Wood')
        return <meshLambertMaterial vertexColors onBeforeCompile={base ? floorShader : timberShader} />;
    if (kind === 'Metal') return <meshPhongMaterial vertexColors shininess={49} specular="#cca678" />;
    if (kind === 'Roof') return <meshPhongMaterial vertexColors specular="#587487" shininess={18} />;
    return <meshLambertMaterial vertexColors />;
}
export function Cabin({ scene }: { scene: Group }) {
    return (
        <group position={[studio.x, studio.floor, studio.z]}>
            {scene.children.map((node) => {
                const mesh = node as Mesh;
                if (!mesh.isMesh) return null;
                const kind = (mesh.material as Material).name;
                const base = mesh.name === 'CabinBaseWood';
                const glass = kind === 'Glass';
                return (
                    <mesh
                        key={mesh.name}
                        name={mesh.name}
                        geometry={mesh.geometry}
                        receiveShadow={!glass}
                        castShadow={!glass && kind !== 'Glow'}
                        renderOrder={glass ? 2 : 0}
                        userData={{ bayHit: base ? 'platform' : 'studio' }}
                    >
                        <Finish kind={kind} base={base} />
                    </mesh>
                );
            })}
        </group>
    );
}
