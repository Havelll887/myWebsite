import { useLoader } from '@react-three/fiber';
import { CanvasTexture, Mesh, SRGBColorSpace } from 'three';
import { useMemo, useEffect } from 'react';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { fixtures, fixtureIds } from './fixtures';

export type Signs = { studio: string };

// Lettering is fixed to the board below the AY crest.
function Sign({ id, label }: { id: keyof Signs; label: string }) {
    const map = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 768;
        canvas.height = 184;
        const c = canvas.getContext('2d')!;
        c.fillStyle = '#16384a';
        c.fillRect(0, 0, 768, 184);
        c.lineWidth = 5;
        c.strokeStyle = '#d9a65c';
        c.strokeRect(8, 8, 752, 168);
        c.font = '600 102px "Segoe UI","Microsoft Yahei",sans-serif';
        c.fillStyle = '#ffedc7';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(label, 384, 90, 658);
        const texture = new CanvasTexture(canvas);
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = 4;
        return texture;
    }, [label]);
    useEffect(() => () => map.dispose(), [map]);
    return (
        <group position={[0, -0.416, 0.03]}>
            <mesh userData={{ bayHit: id }}>
                <boxGeometry args={[1.32, 0.317, 0.084]} />
                <meshLambertMaterial color="#9c673f" />
            </mesh>
            <mesh position-z={0.044} userData={{ bayHit: id }}>
                <planeGeometry args={[1.29, 0.299]} />
                <meshBasicMaterial map={map} />
            </mesh>
        </group>
    );
}
export function BayFixtures({ signs }: { signs: Signs }) {
    const { scene } = useLoader(GLTFLoader, process.env.PUBLIC_URL + '/models/bay-props.glb');
    return (
        <>
            {fixtureIds.map((id) => {
                const { name, position, yaw } = fixtures[id];
                const mesh = scene.getObjectByName(name) as Mesh;
                const size = 0.096;
                return (
                    <group key={name} position={position} rotation-y={yaw}>
                        {id !== 'mail' && <Sign id={id} label={signs[id]} />}
                        <mesh
                            name={name}
                            geometry={mesh.geometry}
                            userData={{ bayHit: id }}
                            castShadow
                            receiveShadow
                        >
                            <meshLambertMaterial vertexColors emissive="#33251b" emissiveIntensity={0.4} />
                        </mesh>
                        {/* Enamel inlay on the actual face. It has the same transform and depth test as its host. */}
                        {id !== 'mail' && (
                            <group position={fixtures[id].marker}>
                                <mesh rotation-z={Math.PI / 4} userData={{ bayHit: id }}>
                                    <boxGeometry args={[size * 1.42, size * 1.42, 0.012]} />
                                    <meshBasicMaterial color="#ffdc92" />
                                </mesh>
                                <mesh position-z={0.007} rotation-z={Math.PI / 4}>
                                    <planeGeometry args={[size * 1.12, size * 1.12]} />
                                    <meshBasicMaterial color="#173949" />
                                </mesh>
                                <mesh position-z={0.008} rotation-z={Math.PI / 4}>
                                    <planeGeometry args={[size * 0.62, size * 0.62]} />
                                    <meshBasicMaterial color="#fff4b7" />
                                </mesh>
                            </group>
                        )}
                    </group>
                );
            })}
        </>
    );
}
