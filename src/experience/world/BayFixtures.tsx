import { useLoader } from '@react-three/fiber';
import { useMemo, useEffect } from 'react';
import { BackSide, CanvasTexture, FrontSide, Mesh, PlaneGeometry, Shape, SRGBColorSpace } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Batch } from './batch';
import { fixtures } from './fixtures';
import { pier } from './land';
import { useGeometry } from './Coast';

export type Signs = { studio: string; dock: string };
const studioHit = { bayHit: 'studio' };
const dockHit = { bayHit: 'dock' };

function sunrise(c: CanvasRenderingContext2D, x: number, y: number, ink: string) {
    c.save();
    c.translate(x, y);
    c.strokeStyle = c.fillStyle = ink;
    c.lineWidth = 8;
    c.lineCap = 'round';
    c.beginPath();
    c.arc(0, 0, 52, Math.PI, 2 * Math.PI);
    c.fill();
    for (let i = -3; i <= 3; i++) {
        c.save();
        c.rotate(i * 0.44);
        c.beginPath();
        c.moveTo(0, -69);
        c.lineTo(0, i % 2 ? -84 : -100);
        c.stroke();
        c.restore();
    }
    c.stroke(new Path2D('M-96 14H96 M-57 33H44 M-14 51H25'));
    c.restore();
}

function useLettering(label: string, sail = false) {
    const map = useMemo(() => {
        const canvas = document.createElement('canvas');
        canvas.width = sail ? 1024 : 1536;
        canvas.height = sail ? 384 : 256;
        const c = canvas.getContext('2d')!;
        if (sail) {
            c.fillStyle = '#ffedbf';
            c.fillRect(0, 0, 1024, 384);
            c.fillStyle = '#c44929';
            c.fillRect(0, 0, 48, 384);
            c.fillRect(974, 0, 50, 384);
            for (const y of [18, 359]) c.fillRect(0, y, 1024, 7);
            for (const y of [35, 346]) c.fillRect(0, y, 1024, 3);
            sunrise(c, 195, 213, '#ce5027');
        } else {
            sunrise(c, 185, 155, '#ffbf59');
            c.shadowColor = '#2e1710';
            c.shadowBlur = 6;
            c.shadowOffsetY = 8;
        }
        const zh = /[\u4e00-\u9fff]/.test(label);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = sail ? '#153945' : '#fff1c4';
        c.font = zh
            ? 'bold 174px "STKaiti","KaiTi","Songti SC","SimSun",serif'
            : sail
              ? 'bold 126px Georgia,serif'
              : 'bold 158px Georgia,serif';
        const width = sail ? 620 : 1030;
        const center = sail ? 629 : 856;
        const y = sail ? 198 : 136;
        if (zh) {
            Array.from(label).forEach((ch, i) =>
                c.fillText(ch, center + ((i + 0.5) / label.length - 0.5) * width, y, width / label.length)
            );
        } else c.fillText(label, center, y, width);
        const texture = new CanvasTexture(canvas);
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = 8;
        return texture;
    }, [label, sail]);
    useEffect(() => () => map.dispose(), [map]);
    return map;
}

// One carved wooden fascia spans the porch beam. Only the lettering is a decal.
function Fascia({ label }: { label: string }) {
    const map = useLettering(label);
    const plank = useMemo(() => {
        const profile = new Shape();
        profile.moveTo(-1.52, 0.266);
        profile.quadraticCurveTo(0, 0.372, 1.52, 0.266);
        profile.quadraticCurveTo(1.52, 0.137, 1.696, 0.137);
        profile.lineTo(1.696, -0.137);
        profile.quadraticCurveTo(1.52, -0.137, 1.52, -0.266);
        profile.quadraticCurveTo(0, -0.372, -1.52, -0.266);
        profile.quadraticCurveTo(-1.52, -0.137, -1.696, -0.137);
        profile.lineTo(-1.696, 0.137);
        profile.quadraticCurveTo(-1.52, 0.137, -1.52, 0.266);
        return profile;
    }, []);
    return (
        <group position={fixtures.studio.position}>
            <mesh position-z={-0.073} userData={studioHit} castShadow>
                <extrudeGeometry
                    args={[
                        plank,
                        { depth: 0.119, bevelSize: 0.033, bevelThickness: 0.027, bevelSegments: 3 },
                    ]}
                />
                <meshStandardMaterial color="#914427" />
            </mesh>
            <mesh scale={[0.979, 0.91, 1]} position-z={0.074} userData={studioHit}>
                <shapeGeometry args={[plank]} />
                <meshBasicMaterial color="#46251f" />
            </mesh>
            {[-1, 1].map((side) => (
                <mesh key={side} position={[side * 1.536, 0, 0.079]} userData={studioHit}>
                    <sphereGeometry args={[0.044, 12, 8]} />
                    <meshStandardMaterial color="#ec9c49" />
                </mesh>
            ))}
            <mesh position-z={0.078} userData={studioHit}>
                <planeGeometry args={[3, 0.5]} />
                <meshBasicMaterial map={map} transparent depthWrite={false} />
            </mesh>
        </group>
    );
}

function spar() {
    const b = new Batch();
    b.pole('#784429', [0, 1.38, 0], 0.06, 2.95, 0.78, 16);
    for (const y of [0.59, 1.81, 2.55, 2.71]) {
        b.pole('#344354', [0, y, 0], 0.076, 0.11);
        b.pole('#ebaa51', [0, y + 0.045, 0], 0.078, 0.022);
    }
    for (const y of [1.88, 2.49]) {
        for (const d of [-0.024, 0, 0.024]) b.pole('#ebc683', [0, y + d, 0], 0.073, 0.021);
        b.beam('#dfac61', [0, y, 0], [-0.16, y, 0], 0.021);
    }
    b.ellipsoid('#ebaa51', [0, 2.847, 0], [0.088, 0.107, 0.088]);
    return b.geometry();
}

// A curved, swallow-tailed signal flag. Its reverse has its own upright print.
function canvasFlag() {
    const g = new PlaneGeometry(1, 1, 40, 12);
    const { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++) {
        const u = 1 - uv.getX(i),
            v = uv.getY(i) - 0.5;
        const notch = 0.175 * (1 - 2 * Math.abs(v)) * u ** 10;
        position.setXYZ(
            i,
            -0.107 - u * 2.16 + notch,
            2.185 + v * 0.805 - u * (0.14 + 0.074 * Math.sin(6 * u)),
            u * 0.17 * Math.sin(9 * u + v * 0.49)
        );
    }
    g.computeVertexNormals();
    return g;
}

function Pennant({ label }: { label: string }) {
    const map = useLettering(label, true);
    const pole = useGeometry(spar);
    const flag = useGeometry(canvasFlag);
    const reverse = useMemo(() => {
        const g = flag.clone();
        const uv = g.attributes.uv;
        for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
        return g;
    }, [flag]);
    useEffect(() => () => reverse.dispose(), [reverse]);
    return (
        <group position={[-15.58, pier.deck + 0.62, pier.z - 1.21]} rotation-y={0.82}>
            <mesh geometry={pole} castShadow userData={dockHit}>
                <meshLambertMaterial vertexColors />
            </mesh>
            {[flag, reverse].map((geometry, i) => (
                <mesh key={i} geometry={geometry} userData={dockHit} castShadow>
                    <meshLambertMaterial
                        map={map}
                        side={i ? BackSide : FrontSide}
                        emissive="#7c6751"
                        emissiveMap={map}
                    />
                </mesh>
            ))}
        </group>
    );
}

export function BayFixtures({ signs }: { signs: Signs }) {
    const { scene } = useLoader(GLTFLoader, process.env.PUBLIC_URL + '/models/bay-props.glb');
    return (
        <>
            <Fascia label={signs.studio} />
            <Pennant label={signs.dock} />
            {(['mail', 'dock'] as const).map((id) => {
                const { name, position, yaw } = fixtures[id];
                const mesh = scene.getObjectByName(name) as Mesh;
                return (
                    <mesh
                        key={name}
                        name={name}
                        position={position}
                        rotation-y={yaw}
                        geometry={mesh.geometry}
                        userData={{ bayHit: id }}
                        castShadow
                        receiveShadow
                    >
                        <meshLambertMaterial vertexColors emissive="#33251b" emissiveIntensity={0.4} />
                    </mesh>
                );
            })}
        </>
    );
}
