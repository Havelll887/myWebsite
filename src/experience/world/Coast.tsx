import { useEffect, useMemo } from 'react';
import { BufferGeometry } from 'three';
import { boat, cabin, cottage, dock, landmarks } from './architecture';
import { hamlet, terrain } from './land';

export function useGeometry(build: () => BufferGeometry) {
    const geometry = useMemo(build, [build]);
    useEffect(() => () => geometry.dispose(), [geometry]);
    return geometry;
}

export function Coast() {
    const ground = useGeometry(terrain),
        studio = useGeometry(cabin);
    const pier = useGeometry(dock),
        hull = useGeometry(boat);
    const village = useGeometry(cottage),
        buildings = useGeometry(landmarks);
    return (
        <>
            <mesh geometry={ground} receiveShadow>
                <meshLambertMaterial vertexColors />
            </mesh>
            <mesh geometry={studio} castShadow receiveShadow>
                <meshLambertMaterial vertexColors />
            </mesh>
            <mesh geometry={pier} castShadow receiveShadow>
                <meshLambertMaterial vertexColors />
            </mesh>
            <mesh geometry={hull} position={[-15, 0, -13.4]} rotation-y={-0.22} castShadow>
                <meshLambertMaterial vertexColors />
            </mesh>
            <mesh geometry={buildings} castShadow receiveShadow>
                <meshLambertMaterial vertexColors />
            </mesh>
            {hamlet.map((h, i) => (
                <mesh
                    key={i}
                    position={[h.x, h.y, h.z]}
                    scale={h.size}
                    rotation-y={h.angle}
                    geometry={village}
                >
                    <meshLambertMaterial vertexColors />
                </mesh>
            ))}
            <mesh rotation-x={-Math.PI / 2}>
                <planeGeometry args={[550, 550]} />
                <meshBasicMaterial color="#29abc3" />
            </mesh>
        </>
    );
}
