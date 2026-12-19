import { useFrame } from '@react-three/fiber';
import { useMemo, useRef } from 'react';
import { Group, InstancedMesh, Mesh, Object3D, Vector3 } from 'three';
import { Companion, goalPoint } from './motion';
import { waterLevel } from '../world/tide';
import { onBoards, onPier, onTerrain, roadDistance, grassEdge, surface } from '../world/land';

const capacity = 150;
const up = new Vector3(0, 0, 1);
function markerHeight(x: number, z: number, t: number) {
    if (!onTerrain(x, z) || (!onPier(x, z) && surface(x, z) < 0)) return waterLevel(x, z, t) + .065;
    const grass = !onBoards(x, z) && !onPier(x, z) && x > grassEdge(z) && roadDistance(x, z) > 1.18;
    return Math.max(0.04, surface(x, z)) + (grass ? 0.29 : 0.084);
}

// Reuse the validated waypoints for the ground trace. Markers are depth-tested
// so they disappear behind a hill, Ray or an obstacle.
export function Waypoint({ ray }: { ray: Companion }) {
    const trace = useRef<InstancedMesh>(null);
    const end = useRef<Group>(null);
    const wave = useRef<Mesh>(null);
    const bead = useMemo(() => new Object3D(), []);
    const normal = useMemo(() => new Vector3(), []);
    useFrame(({ clock }) => {
        if (!trace.current || !end.current || !wave.current) return;
        const dots = trace.current,
            ring = end.current;
        ring.visible = dots.visible = !!ray.goal;
        if (!ray.goal) return;
        const [x, z] = goalPoint(ray.goal);
        ring.position.set(x, markerHeight(x, z, ray.swim.time), z);
        normal
            .set(
                surface(x - 0.12, z) - surface(x + 0.12, z),
                0.24,
                surface(x, z - 0.12) - surface(x, z + 0.12)
            )
            .normalize();
        if (!onTerrain(x, z) || surface(x, z) < 0) normal.set(0, 1, 0);
        ring.quaternion.setFromUnitVectors(up, normal);
        const phase = clock.elapsedTime * 1.8;
        wave.current.scale.setScalar(1.17 + 0.17 * Math.sin(phase));
        let count = 0;
        // Step backwards from the destination to keep each dot fixed as Ray advances.
        let px = x,
            pz = z,
            offset = 0.54;
        for (let i = ray.path.length - 2; i >= -1 && count < capacity; i--) {
            const [nx, nz] = i < 0 ? [ray.x, ray.z] : ray.path[i];
            const len = Math.hypot(nx - px, nz - pz);
            while (offset < len && count < capacity) {
                const a = px + ((nx - px) * offset) / len,
                    b = pz + ((nz - pz) * offset) / len;
                if (Math.hypot(ray.x - a, ray.z - b) > 0.94) {
                    bead.position.set(a, markerHeight(a, b, ray.swim.time), b);
                    bead.scale.setScalar(0.044 + 0.007 * Math.cos(phase + count * 0.56));
                    bead.updateMatrix();
                    dots.setMatrixAt(count++, bead.matrix);
                }
                offset += 0.44;
            }
            offset -= len;
            px = nx;
            pz = nz;
        }
        dots.count = count;
        dots.instanceMatrix.needsUpdate = true;
    });
    return (
        <>
            <instancedMesh
                ref={trace}
                args={[undefined, undefined, capacity]}
                frustumCulled={false}
                visible={false}
            >
                <sphereGeometry args={[1, 7, 5]} />
                <meshBasicMaterial color="#ffedb5" />
            </instancedMesh>
            <group ref={end} visible={false}>
                <mesh>
                    <ringGeometry args={[0.233, 0.315, 48]} />
                    <meshBasicMaterial color="#815739" transparent opacity={0.72} />
                </mesh>
                <mesh position-z={0.004}>
                    <ringGeometry args={[0.252, 0.297, 48]} />
                    <meshBasicMaterial color="#fff8d5" />
                </mesh>
                <mesh ref={wave}>
                    <ringGeometry args={[0.335, 0.355, 48]} />
                    <meshBasicMaterial color="#ffcf64" />
                </mesh>
                <mesh rotation-z={Math.PI / 4}>
                    <planeGeometry args={[0.121, 0.121]} />
                    <meshBasicMaterial color="#ffe493" />
                </mesh>
            </group>
        </>
    );
}
