import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferGeometry, Mesh } from 'three';
import { boat, cabin, cottage, dock, landmarks } from './architecture';
import { hamlet, terrain } from './land';
import { withClearance, type Clearance } from './occlusion';
import { Ocean } from './Ocean';
import { trailShader } from './Ground';
import { timberShader, Windows } from './Workshop';

export function useGeometry(build: () => BufferGeometry) {
    const geometry = useMemo(build, [build]);
    useEffect(() => () => geometry.dispose(), [geometry]);
    return geometry;
}

export function Coast({ clearance }: { clearance: Clearance }) {
    const skiff = useRef<Mesh>(null);
    useFrame(({ clock }) => {
        if (!skiff.current) return;
        const t = clock.elapsedTime;
        skiff.current.position.y = 0.037 * Math.sin(t * 1.3);
        skiff.current.rotation.x = 0.026 * Math.sin(1.25 * t + 0.31);
        skiff.current.rotation.z = 0.012 * Math.sin(0.94 * t);
    });
    const ground = useGeometry(terrain),
        studio = useGeometry(cabin);
    const pier = useGeometry(dock),
        hull = useGeometry(boat);
    const village = useGeometry(cottage),
        buildings = useGeometry(landmarks);
    return (
        <>
            <mesh geometry={ground} userData={{ bayHit: 'land' }} receiveShadow>
                <meshLambertMaterial vertexColors onBeforeCompile={trailShader} />
            </mesh>
            <mesh geometry={studio} userData={{ bayHit: 'studio', clearance }} castShadow receiveShadow>
                <meshLambertMaterial
                    vertexColors
                    onBeforeCompile={withClearance(timberShader, clearance)}
                    customProgramCacheKey={() => 'studio'}
                />
            </mesh>
            <Windows clearance={clearance} />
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
                <meshLambertMaterial vertexColors />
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
