import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { DoubleSide, MeshDepthMaterial, RGBADepthPacking, type Group, type InstancedMesh, type Mesh, type Material } from 'three';
import type { DriveSession } from '../player/Driver';
import { staticRaycast } from '../player/picking';
import { studio } from './land';
import { distanceToCabin, flowerShadowCoverage } from '../performance';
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

function flowerDepth() {
    const coverage = { value: 0 };
    const material = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    // Stable coverage in the light's texels, so overlapping petals fade together.
    // This pass never changes the leaves or blossoms visible to the camera.
    material.onBeforeCompile = shader => {
        shader.uniforms.flowerCoverage = coverage;
        shader.fragmentShader = 'uniform float flowerCoverage;\n' + shader.fragmentShader.replace(
            '#include <alphatest_fragment>',
            `#include <alphatest_fragment>
            float threshold = fract(52.982 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
            if (threshold >= flowerCoverage) discard;`
        );
    };
    return { material, coverage };
}

export function Cabin({ scene, session, tier }: { scene: Group; session: DriveSession; tier: number }) {
    const shell = useRef<Group>(null);
    const depth = useMemo(flowerDepth, []);
    useEffect(() => () => depth.material.dispose(), [depth]);
    // Driver steps Ray at priority -1. Only transform the displayed meshes,
    // leaving the cached GLB and its local vertex data in the closed pose.
    useFrame(({ camera }, dt) => {
        if (!shell.current) return;
        const distance = distanceToCabin(camera.position.x - studio.x, camera.position.z - studio.z);
        depth.coverage.value = flowerShadowCoverage(depth.coverage.value, distance, tier, dt);
        const { entry, terrace, garden } = session.doors;
        for (const part of shell.current.children) {
            if ('isInstancedMesh' in part) {
                part.castShadow = depth.coverage.value > 0.002;
                continue;
            }
            const { leaf, pivot, slide, swing } = part.userData;
            if (!leaf || session.paused) continue;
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
                // Blossoms and foliage are separate sprays. Keep every original
                // placement together at every distance and vary only their shadows.
                const flowers = mesh as InstancedMesh;
                if (flowers.isInstancedMesh) {
                    return (
                        <instancedMesh
                            key={mesh.name}
                            name={mesh.name}
                            args={[mesh.geometry, undefined, flowers.count]}
                            instanceMatrix={flowers.instanceMatrix}
                            customDepthMaterial={depth.material}
                            receiveShadow
                        >
                            <Finish kind={kind} base={false} />
                        </instancedMesh>
                    );
                }
                const base = mesh.name === 'CabinBaseWood';
                const platform = base || mesh.name === 'CabinBaseMetal';
                const glass = kind === 'Glass';
                return (
                    <mesh
                        key={mesh.name}
                        name={mesh.name}
                        geometry={mesh.geometry}
                        raycast={staticRaycast(mesh.geometry)}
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
