import { useCallback, useEffect, useMemo, useRef } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { BufferGeometry, Mesh, DoubleSide, MeshPhongMaterial, Loader, type PlaneGeometry } from 'three';
import { BayModel } from '../models';
import { OptionalPart } from '../OptionalPart';
import { staticRaycast } from '../player/picking';
import { furnish, lanterns, plants } from './furnish';
import { Cabin } from './Cabin';
import type { DriveSession } from '../player/Driver';
import { cottage, distantLight, dock, ladderRails, landmarks } from './architecture';
import { Lighthouse } from './Lighthouse';
import { ladder } from './pier';
import { hamlet, terrainChunks } from './land';
import { Dayboat } from './Dayboat';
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

// The flower wall belongs to the cabin shell and stays in the first frame.
useLoader.preload(BayModel, 'bay-cabin');
useLoader.preload(TerrainLoader, 'bay-terrain');

function CoastDetails() {
    const { scene } = useLoader(BayModel, 'bay-studio');
    return (
        <>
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
        </>
    );
}

export function Coast({ session, tier, ready }: { session: DriveSession; tier: number; ready: boolean }) {
    const { scene: shell } = useLoader(BayModel, 'bay-cabin');
    const ground = useLoader(TerrainLoader, 'bay-terrain');
    const pier = useGeometry(dock);
    const rails = useGeometry(ladderRails);
    const handles = useRef<Mesh>(null!);
    useFrame(() => { handles.current.position.y = session.ray.swim.railTop - ladder.top; });
    const interior = useGeometry(useCallback(() => furnish(shell), [shell]));
    const village = useGeometry(cottage),
        buildings = useGeometry(landmarks);
    const proxy = useGeometry(distantLight);
    const distant = useRef<Mesh>(null!);
    useFrame(() => { distant.current.visible = !session.lighthouseReady; });
    return (
        <>
            <mesh geometry={ground} raycast={staticRaycast(ground)} userData={{ bayHit: 'land' }} receiveShadow>
                <meshLambertMaterial vertexColors onBeforeCompile={trailShader} />
            </mesh>
            <Cabin scene={shell} session={session} tier={tier} />
            <mesh geometry={interior} userData={{ bayHit: 'studio' }} castShadow receiveShadow>
                <meshLambertMaterial vertexColors onBeforeCompile={furnitureShader} />
            </mesh>
            {ready && <OptionalPart><CoastDetails /></OptionalPart>}
            <mesh geometry={pier} userData={{ bayHit: 'pier' }} castShadow receiveShadow>
                <meshLambertMaterial vertexColors onBeforeCompile={timberShader} />
            </mesh>
            <mesh geometry={rails} ref={handles} userData={{ bayHit: 'pier' }} castShadow receiveShadow>
                <meshPhongMaterial vertexColors shininess={48} />
            </mesh>
            <mesh geometry={buildings} userData={{ bayHit: 'land' }} castShadow receiveShadow>
                <meshLambertMaterial vertexColors />
            </mesh>
            <mesh ref={distant} geometry={proxy} userData={{ bayHit: 'lighthouse' }}>
                <meshLambertMaterial vertexColors />
            </mesh>
            {ready && <OptionalPart><Lighthouse session={session} /></OptionalPart>}
            {hamlet.map((h, i) => (
                <mesh
                    key={i}
                    userData={{ bayHit: 'land' }}
                    position={[h.x, h.y, h.z]}
                    scale={h.size}
                    rotation-y={h.angle}
                    geometry={village}
                >
                    <meshLambertMaterial vertexColors />
                </mesh>
            ))}
            <Dayboat session={session} tier={tier} />
            <Ocean ray={session.ray} tier={tier} />
        </>
    );
}
