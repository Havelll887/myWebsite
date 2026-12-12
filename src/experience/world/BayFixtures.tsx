import { useFrame, useLoader } from '@react-three/fiber';
import { CanvasTexture, Mesh, SRGBColorSpace, Sprite, Group, Vector3 } from 'three';
import { useMemo, useEffect, useRef } from 'react';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { Clearance } from './occlusion';
import { fixtures, fixtureIds } from './fixtures';

export type Signs = { studio: string; dock: string };

// Lettering is painted onto the case and a second board below the AY crest.
// These planes use local coordinates, never the camera projection or screen edges.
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
    if (id === 'studio')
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
    return (
        <>
            {[-1, 1].map((side) => (
                <mesh
                    key={side}
                    position={[side * 0.522, 0.272, 0]}
                    rotation-y={(side * Math.PI) / 2}
                    userData={{ bayHit: id }}
                >
                    <planeGeometry args={[0.54, 0.153]} />
                    <meshBasicMaterial map={map} />
                </mesh>
            ))}
            <group position={[0, 0.75, -0.345]} rotation-x={-0.23}>
                <mesh position-z={-0.063} rotation-y={Math.PI} userData={{ bayHit: id }}>
                    <planeGeometry args={[0.93, 0.24]} />
                    <meshBasicMaterial map={map} />
                </mesh>
            </group>
        </>
    );
}
// The brass tip is fixed to the lid in model space. A camera-facing face keeps
// the lettering legible edge-on, with ordinary depth testing and no screen clamp.
function ArchiveSign({ label }: { label: string }) {
    const sign = useRef<Sprite>(null);
    const map = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = 768;
        canvas.height = 320;
        const c = canvas.getContext('2d')!;
        c.lineJoin = 'round';
        c.lineCap = 'round';
        const brass = c.createLinearGradient(0, 0, 0, 300);
        brass.addColorStop(0, '#fff2b8');
        brass.addColorStop(0.57, '#ffca67');
        brass.addColorStop(1, '#ffec9a');
        const board = new Path2D('M68 18H700L746 64V177L700 223H423L384 275L345 223H68L22 177V64Z');
        c.shadowColor = '#142037';
        c.shadowBlur = 14;
        c.shadowOffsetY = 6;
        c.fillStyle = '#112e42';
        c.fill(board);
        c.shadowColor = 'transparent';
        c.strokeStyle = brass;
        c.lineWidth = 10;
        c.stroke(board);
        c.fillStyle = brass;
        c.fill(new Path2D('M384 244L416 276L384 308L352 276Z'));
        c.strokeStyle = brass;
        c.lineWidth = 10;
        c.stroke(new Path2D('M139 87Q111 64 76 72V155Q112 148 139 169Q166 148 202 155V72Q166 64 139 87V169'));
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = 'bold 104px "Segoe UI","Microsoft YaHei",sans-serif';
        c.fillStyle = '#fff4d8';
        c.fillText(label, 463, 118, 454);
        const texture = new CanvasTexture(canvas);
        texture.colorSpace = SRGBColorSpace;
        return texture;
    }, [label]);
    useEffect(() => () => map.dispose(), [map]);
    useFrame(({ camera, size }) => {
        if (!sign.current) return;
        const width = Math.min(184, Math.max(122, size.height * 0.154));
        const scale = (width * 2) / (camera.projectionMatrix.elements[5] * size.height);
        sign.current.scale.set(scale, (scale * 320) / 768, 1);
    });
    return (
        <sprite ref={sign} center-y={0.04} position={[0, 1.025, -0.41]} userData={{ bayHit: 'dock' }}>
            <spriteMaterial map={map} fog={false} sizeAttenuation={false} transparent depthWrite={false} />
        </sprite>
    );
}
export function BayFixtures({ signs, clearance }: { signs: Signs; clearance: Clearance }) {
    const studio = useRef<Group>(null);
    const mail = useRef<Group>(null);
    const position = useMemo(() => new Vector3(), []);
    useFrame(({ camera }) => {
        // The studio plaque and box should leave with the cut-away wall.
        for (const ref of [studio, mail]) {
            if (!ref.current) continue;
            position.copy(ref.current.position).applyMatrix4(camera.matrixWorldInverse);
            ref.current.visible = -position.z > clearance.value;
        }
    });
    const { scene } = useLoader(GLTFLoader, process.env.PUBLIC_URL + '/models/bay-props.glb');
    return (
        <>
            {fixtureIds.map((id) => {
                const { name, position, yaw, marker } = fixtures[id];
                const mesh = scene.getObjectByName(name) as Mesh;
                const size = id === 'studio' ? 0.096 : id === 'dock' ? 0.073 : 0.031;
                return (
                    <group
                        key={name}
                        ref={id === 'dock' ? undefined : id === 'mail' ? mail : studio}
                        position={position}
                        rotation-y={yaw}
                    >
                        {id === 'dock' && <ArchiveSign label={signs.dock} />}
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
                        <group position={marker} rotation-x={id === 'dock' ? -0.23 : 0}>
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
                    </group>
                );
            })}
        </>
    );
}
