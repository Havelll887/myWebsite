import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { type Group, type Mesh, type Material } from 'three';
import type { DriveSession } from '../player/Driver';
import { DoorMotion } from './doorMotion';
import { studio } from './land';
import { bayProjection, useBayPanorama } from './Sky';
import { floorShader, timberShader } from './Workshop';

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
    float upper=smoothstep(3.42,3.82,height);
    float horizon=smoothstep(-.19,.11,ray.y);
    vec3 reflected=texture2D(panorama,bayUV(ray),1.5).rgb;
    vec3 timber=vec3(.185,.109,.063);
    vec3 wash=mix(timber,vec3(.129,.32,.42),smoothstep(.35,2.1,height));
    vec3 tint=mix(wash,reflected,horizon*(.48+.31*upper));
    float strength=.085+.066*upper+.31*fresnel+.044*horizon;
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
    if (kind === 'Glow') return <meshBasicMaterial vertexColors color={[1.66, 1.25, 0.72]} />;
    if (kind === 'Wood')
        return <meshLambertMaterial vertexColors onBeforeCompile={base ? floorShader : timberShader} />;
    if (kind === 'Metal') return <meshPhongMaterial vertexColors shininess={49} specular="#cca678" />;
    if (kind === 'Roof') return <meshPhongMaterial vertexColors specular="#587487" shininess={18} />;
    return <meshLambertMaterial vertexColors />;
}
export function Cabin({ scene, session }: { scene: Group; session: DriveSession }) {
    const shell = useRef<Group>(null);
    const doors = useMemo(() => ({ entry: new DoorMotion('entry'), terrace: new DoorMotion('terrace') }), []);
    // Driver steps Ray at priority -1. Only transform the displayed meshes,
    // leaving the cached GLB and its local vertex data in the closed pose.
    useFrame((_, dt) => {
        if (!shell.current || session.paused) return;
        const u = session.ray.x - studio.x;
        const v = session.ray.z - studio.z;
        const entry = doors.entry.step(u, v, Math.min(dt, 0.1));
        const terrace = doors.terrace.step(u, v, Math.min(dt, 0.1));
        for (const part of shell.current.children) {
            const { leaf, pivot, slide, swing } = part.userData;
            if (!leaf) continue;
            if (slide) {
                part.position.x = slide * entry;
            } else {
                // Rotate about the hinge in cabin space: p + R * (vertex - p).
                part.rotation.y = swing * terrace;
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
                const glass = kind === 'Glass';
                return (
                    <mesh
                        key={mesh.name}
                        name={mesh.name}
                        geometry={mesh.geometry}
                        receiveShadow={!glass}
                        castShadow={!glass && kind !== 'Glow'}
                        renderOrder={glass ? 2 : 0}
                        userData={{ ...mesh.userData, bayHit: base ? 'platform' : 'studio' }}
                    >
                        <Finish kind={kind} base={base} />
                    </mesh>
                );
            })}
        </group>
    );
}
