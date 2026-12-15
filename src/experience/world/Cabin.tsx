import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, type Group, type Mesh, type Material } from 'three';
import type { DriveSession } from '../player/Driver';
import { studio } from './land';
import { bayProjection, useBayPanorama } from './Sky';
import { beamShader, floorShader } from './Workshop';
import { ceramicShader, fanlightShader, leafShader, liningShader, metalShader, shadeLamps } from './cabinLight';

// The GLB contains closed panes. Draw only the near face of each pane. Its
// front frame, rear frame and side doors all remain part of the physical model.
const glassVertex = `
varying vec3 axis;
varying vec3 world;
varying float height;
void main(){
    height=position.y;
    world=(modelMatrix*vec4(position,1.)).xyz;
    axis=mat3(modelMatrix)*normal;
    gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
}`;
const glassFragment = `
uniform sampler2D panorama;
varying vec3 axis;
varying vec3 world;
varying float height;
${bayProjection}
void main(){
    vec3 eye=normalize(cameraPosition-world);
    vec3 n=normalize(axis);
    vec3 ray=reflect(-eye,n);
    float grazing=1.-clamp(dot(eye,n),0.,1.);
    float fresnel=grazing*grazing*grazing;
    // The deep eaves shade the lower lights. Keep the horizon visible from
    // inside and pick up more reflected sky at the transoms and skylights.
    float upper=smoothstep(2.55,3.72,height);
    float horizon=smoothstep(-.19,.11,ray.y);
    vec3 reflected=baySky(ray,1.5);
    vec3 timber=vec3(.185,.109,.063);
    vec3 wash=mix(timber,vec3(.129,.32,.42),smoothstep(.35,2.1,height));
    wash*=mix(vec3(.22,.14,.22),vec3(1.),bayLight.x);
    vec3 tint=mix(wash,reflected,horizon*(.52+.35*upper));
    float gleam=1.-smoothstep(.015,.095,abs(ray.y+.22*ray.x-.3));
    tint+=vec3(.16,.225,.24)*gleam*(.25+.75*upper)*mix(.24,1.,bayLight.x);
    float strength=.062+.122*upper+.41*fresnel+.059*horizon+.047*gleam;
    gl_FragColor=vec4(tint,strength);
    #include <colorspace_fragment>
}`;

function Glazing() {
    const uniforms = useBayPanorama();
    return (
        <shaderMaterial
            transparent
            depthWrite={false}
            uniforms={uniforms}
            vertexShader={glassVertex}
            fragmentShader={glassFragment}
        />
    );
}

function Finish({ kind, base }: { kind: string; base: boolean }) {
    if (kind === 'Glass') return <Glazing />;
    if (kind === 'Opal') return <meshBasicMaterial vertexColors onBeforeCompile={fanlightShader} />;
    if (kind === 'Leaves')
        return <meshLambertMaterial vertexColors side={DoubleSide} onBeforeCompile={leafShader} />;
    if (kind === 'Ceramic')
        return <meshLambertMaterial vertexColors onBeforeCompile={ceramicShader} />;
    if (kind === 'Glow')
        return <meshBasicMaterial vertexColors color={[1.66, 1.25, 0.72]} onBeforeCompile={shadeLamps} />;
    if (kind === 'Wood')
        return <meshLambertMaterial vertexColors onBeforeCompile={base ? floorShader : beamShader} />;
    if (kind === 'Metal')
        return <meshPhongMaterial vertexColors shininess={49} specular="#cca678" onBeforeCompile={metalShader} />;
    if (kind === 'Roof')
        return <meshPhongMaterial vertexColors specular="#587487" shininess={18} onBeforeCompile={metalShader} />;
    return <meshLambertMaterial vertexColors onBeforeCompile={liningShader} />;
}
export function Cabin({ scene, session }: { scene: Group; session: DriveSession }) {
    const shell = useRef<Group>(null);
    // Driver steps Ray at priority -1. Only transform the displayed meshes,
    // leaving the cached GLB and its local vertex data in the closed pose.
    useFrame(() => {
        if (!shell.current || session.paused) return;
        const { entry, terrace, garden } = session.doors;
        for (const part of shell.current.children) {
            const { leaf, pivot, slide, swing } = part.userData;
            if (!leaf) continue;
            if (slide) {
                part.position.x = slide * entry.fraction;
            } else {
                // Rotate about the hinge in cabin space: p + R * (vertex - p).
                const door = leaf.startsWith('Garden') ? garden : terrace;
                part.rotation.y = swing * door.fraction;
                part.position.fromArray(pivot).negate().applyQuaternion(part.quaternion);
                part.position.x += pivot[0];
                part.position.y += pivot[1];
                part.position.z += pivot[2];
            }
        }
    });
    return (
        <group ref={shell} position={[studio.x, studio.floor, studio.z]}>
            {scene.children.map((node) => {
                const mesh = node as Mesh;
                if (!mesh.isMesh) return null;
                const kind = (mesh.material as Material).name;
                const base = mesh.name === 'CabinBaseWood';
                const platform = base || mesh.name === 'CabinBaseMetal';
                const glass = kind === 'Glass';
                return (
                    <mesh
                        key={mesh.name}
                        name={mesh.name}
                        geometry={mesh.geometry}
                        receiveShadow={!glass}
                        castShadow={!glass && kind !== 'Glow'}
                        renderOrder={glass ? 2 : 0}
                        userData={{
                            ...mesh.userData,
                            bayHit: mesh.name === 'CabinMailMetal' ? 'mail' : platform ? 'platform' : 'studio',
                        }}
                    >
                        <Finish kind={kind} base={base} />
                    </mesh>
                );
            })}
        </group>
    );
}
