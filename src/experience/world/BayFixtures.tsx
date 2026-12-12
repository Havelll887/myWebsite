import { useLoader } from '@react-three/fiber';
import { Mesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { fixtures, fixtureIds, type Fixture } from './fixtures';

export function BayFixtures({ onInteract }: { onInteract: (id: Fixture) => void }) {
    const { scene } = useLoader(GLTFLoader, process.env.PUBLIC_URL + '/models/bay-props.glb');
    return (
        <>
            {fixtureIds.map((id) => {
                const { name, position, yaw } = fixtures[id];
                const mesh = scene.getObjectByName(name) as Mesh;
                return (
                    <mesh
                        key={name}
                        name={name}
                        position={position}
                        rotation-y={yaw}
                        geometry={mesh.geometry}
                        castShadow
                        receiveShadow
                        onClick={(event) => {
                            event.stopPropagation();
                            if (event.delta < 6) onInteract(id);
                        }}
                    >
                        <meshLambertMaterial vertexColors emissive="#33251b" emissiveIntensity={0.4} />
                    </mesh>
                );
            })}
        </>
    );
}
