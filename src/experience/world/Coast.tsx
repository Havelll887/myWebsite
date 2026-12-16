import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { BufferGeometry, Mesh, DoubleSide, MeshPhongMaterial, Loader, type PlaneGeometry } from 'three';
import { BayModel } from '../models';
import { furnish, lanterns, plants } from './furnish';
import { Cabin } from './Cabin';
import type { DriveSession } from '../player/Driver';
import { cottage, dock, landmarks } from './architecture';
import { hamlet, terrainChunks } from './land';
import { Ocean } from './Ocean';
import { trailShader } from './Ground';
import { furnitureShader, timberShader, LampGlows } from './Workshop';
import { bindDaylight } from './cabinLight';

export function useGeometry(build: () => BufferGeometry) {
    const geometry = useMemo(build, [build]);
    useEffect(() => () => geometry.dispose(), [geometry]);
    return geometry;
}

const lampGlass: MeshPhongMaterial['onBeforeCompile'] = (shader) => {
    bindDaylight(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float opal=step(.94,diffuseColor.r)*step(.74,diffuseColor.g)*step(.36,diffuseColor.b);
        float light=abs(dot(normal,normalize(vViewPosition)));
        vec3 core=mix(vec3(1.,.38,.063),vec3(1.32,1.06,.55),light);
        outgoingLight=mix(outgoingLight,core,opal*lampPower());
        #include <opaque_fragment>
    `
    );
};

// Thin petals transmit some of the window light even with their backs
// to the sun. Only the glazed pot gets a crisp environmental reflection.
const ceramicAndLeaves: MeshPhongMaterial['onBeforeCompile'] = (shader) => {
    bindDaylight(shader);
    shader.vertexShader =
        'varying float height;\n' +
        shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nheight=position.y;');
    shader.fragmentShader =
        'varying float height;\n' +
        shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
        vec3 eye=normalize(vViewPosition);
        vec3 reflectDir=reflect(-eye,normal);
        float leaf=step(.405,height);
        float petal=leaf*step(diffuseColor.g*.9,diffuseColor.r);
        float bounce=mix(.29,.49,leaf)+.21*petal;
        float rim=pow(1.-abs(dot(eye,normal)),3.);
        float glint=smoothstep(.93,.977,dot(reflectDir,normalize(vec3(-.56,.61,.57))));
        outgoingLight+=diffuseColor.rgb*vec3(1.1,1.,.88)*bounce*mix(.19,1.,cabinDay);
        outgoingLight+=mix(.23*glint,.05*rim,leaf)*vec3(1.,.78,.49)*cabinDay;
        #include <opaque_fragment>
    `
        );
};

class TerrainLoader extends Loader<PlaneGeometry> {
    load(_url: string, onLoad: (mesh: PlaneGeometry) => void, _progress?: unknown, onError?: (e: unknown) => void) {
        const chunks = terrainChunks();
        function advance() {
            try {
                const until = performance.now() + 8;
                do {
                    const next = chunks.next();
                    if (next.done) return onLoad(next.value);
                } while (performance.now() < until);
                setTimeout(advance, 0);
            } catch (error) {
                onError?.(error);
            }
        }
        setTimeout(advance, 0);
    }
}

const shellAssets = ['bay-studio', 'bay-cabin'];

// Start the shell requests while Canvas is still setting up its WebGL context.
useLoader.preload(BayModel, shellAssets);
useLoader.preload(TerrainLoader, 'bay-terrain');

export function Coast({ session, tier }: { session: DriveSession; tier: number }) {
    const [{ scene }, { scene: shell }] = useLoader(BayModel, shellAssets);
    const skiff = useRef<Mesh>(null);
    useFrame(({ clock }) => {
        if (!skiff.current) return;
        const t = clock.elapsedTime;
        skiff.current.position.y = 0.037 * Math.sin(t * 1.3);
        skiff.current.rotation.x = 0.026 * Math.sin(1.25 * t + 0.31);
        skiff.current.rotation.z = 0.012 * Math.sin(0.94 * t);
    });
    const ground = useLoader(TerrainLoader, 'bay-terrain');
    const pier = useGeometry(dock),
        hull = (scene.getObjectByName('Skiff') as Mesh).geometry;
    const interior = useGeometry(useCallback(() => furnish(shell), [shell]));
    const village = useGeometry(cottage),
        buildings = useGeometry(landmarks);
    return (
        <>
            <mesh geometry={ground} userData={{ bayHit: 'land' }} receiveShadow>
                <meshLambertMaterial vertexColors onBeforeCompile={trailShader} />
            </mesh>
            <Cabin scene={shell} session={session} tier={tier} />
            <mesh geometry={interior} userData={{ bayHit: 'studio' }} castShadow receiveShadow>
                <meshLambertMaterial vertexColors onBeforeCompile={furnitureShader} />
            </mesh>
            {lanterns.map((p, i) => (
                <mesh
                    key={'lamp' + i}
                    position={p}
                    geometry={(scene.getObjectByName('Pendant') as Mesh).geometry}
                    userData={{ bayHit: 'studio' }}
                >
                    <meshPhongMaterial
                        vertexColors
                        side={DoubleSide}
                        shininess={42}
                        specular="#735442"
                        onBeforeCompile={lampGlass}
                    />
                </mesh>
            ))}
            {plants.map(([name, p, s, a], i) => (
                <mesh
                    key={'flowers' + i}
                    position={p}
                    rotation-y={a}
                    scale={s}
                    geometry={(scene.getObjectByName(name) as Mesh).geometry}
                    userData={{ bayHit: 'studio' }}
                    castShadow
                    receiveShadow
                >
                    <meshPhongMaterial
                        vertexColors
                        side={DoubleSide}
                        shininess={17}
                        specular="#3f372b"
                        onBeforeCompile={ceramicAndLeaves}
                    />
                </mesh>
            ))}
            <LampGlows />
            <mesh geometry={pier} userData={{ bayHit: 'pier' }} castShadow receiveShadow>
                <meshLambertMaterial vertexColors onBeforeCompile={timberShader} />
            </mesh>
            <mesh
                ref={skiff}
                userData={{ bayHit: 'dock' }}
                geometry={hull}
                position={[-15, 0, -13.4]}
                rotation-y={-0.22}
                castShadow
            >
                <meshLambertMaterial vertexColors onBeforeCompile={timberShader} />
            </mesh>
            <mesh geometry={buildings} userData={{ bayHit: 'edge' }} castShadow receiveShadow>
                <meshLambertMaterial vertexColors />
            </mesh>
            {hamlet.map((h, i) => (
                <mesh
                    key={i}
                    userData={{ bayHit: 'edge' }}
                    position={[h.x, h.y, h.z]}
                    scale={h.size}
                    rotation-y={h.angle}
                    geometry={village}
                >
                    <meshLambertMaterial vertexColors />
                </mesh>
            ))}
            <Ocean />
        </>
    );
}
