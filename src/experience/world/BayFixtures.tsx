import { useLoader } from '@react-three/fiber';
import { Mesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { mailbox } from './fixtures';

// The AY lettering now belongs to the physical lintel in the Blender model.
export function BayFixtures() {
    const { scene } = useLoader(GLTFLoader, process.env.PUBLIC_URL + '/models/bay-props.glb');
    return (
        <mesh
            name="Postbox"
            position={mailbox}
            rotation-y={-0.13}
            geometry={(scene.getObjectByName('Postbox') as Mesh).geometry}
            userData={{ bayHit: 'mail' }}
            castShadow
            receiveShadow
        >
            <meshLambertMaterial vertexColors emissive="#33251b" emissiveIntensity={0.4} />
        </mesh>
    );
}
