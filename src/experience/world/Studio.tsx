import { useMemo, useEffect } from 'react';
import { CanvasTexture, Mesh, SRGBColorSpace, Group } from 'three';
import { studio } from './land';
import { timberShader } from './Workshop';

// The display is a physical screen on the desk. A hand-drawn coastal
// elevation shares its colours and sunrise motif with the wall relief.
function desktop(label: string) {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 516;
    const c = canvas.getContext('2d')!;
    const sky = c.createLinearGradient(0, 0, 0, 350);
    sky.addColorStop(0, '#182946');
    sky.addColorStop(0.65, '#466388');
    sky.addColorStop(1, '#ef9781');
    c.fillStyle = sky;
    c.fillRect(0, 0, 960, 540);
    c.fillStyle = '#ffe2a2';
    c.beginPath();
    c.arc(725, 243, 117, 0, Math.PI * 2);
    c.fill();
    for (let j = 0; j < 3; j++) {
        c.beginPath();
        c.moveTo(0, 516);
        for (let i = 0; i < 961; i += 8) {
            const y =
                270 +
                j * 64 +
                Math.sin(i * 0.011 + j * 3.4) * 46 +
                Math.cos(i * 0.033) * 7 +
                8 * Math.cos(i * 0.071 + 2 * j);
            c.lineTo(i, y);
        }
        c.lineTo(960, 516);
        c.fillStyle = ['#416578', '#285361', '#153448'][j];
        c.fill();
    }
    for (let i = 0; i < 9; i++) {
        c.fillStyle = '#ffcb85';
        c.fillRect(680 + Math.cos(i * 40) * 38, 355 + i * 15, 100 - i * 10, 5);
    }
    c.fillStyle = '#ffe9b1';
    c.font = '600 32px Segoe UI,sans-serif';
    c.fillText('A O   Y U E     /     0 1', 64, 102);
    c.font = 'bold 86px "Segoe UI","Microsoft Yahei",sans-serif';
    c.fillStyle = '#fff7da';
    c.fillText(label, 57, 215, 568);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    return texture;
}

// The chart is a stylised illustration, with no project data or live survey.
function chart() {
    const canvas = document.createElement('canvas');
    canvas.width = 704;
    canvas.height = 640;
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#214759';
    c.fillRect(0, 0, 704, 640);
    c.lineWidth = 1;
    c.strokeStyle = '#59828a';
    for (let i = 0; i < 18; i++) {
        c.beginPath();
        c.moveTo(i * 42, 0);
        c.lineTo(i * 42, 640);
        c.moveTo(0, i * 42);
        c.lineTo(704, i * 42);
        c.stroke();
    }
    for (let j = 0; j < 29; j++) {
        c.beginPath();
        for (let i = 0; i < 110; i++) {
            const t = (2 * Math.PI * i) / 109;
            const r =
                (425 - j * 14) *
                (1 + 0.17 * Math.cos(3 * t + 0.044 * j) + 0.072 * Math.cos(8 * t - 0.072 * j));
            c.lineTo(184 + Math.cos(t) * r, 398 + Math.sin(t) * r * 0.821);
        }
        if (j === 8) {
            c.fillStyle = '#366868';
            c.fill();
        }
        c.lineWidth = j === 8 ? 5 : 2;
        c.strokeStyle = j === 8 ? '#f1d891' : j % 4 ? '#57949b' : '#91c3b6';
        c.stroke();
    }
    c.fillStyle = '#ffdf98';
    c.font = '600 26px Georgia';
    c.fillText('N', 595, 78);
    c.beginPath();
    c.moveTo(605, 90);
    c.lineTo(629, 197);
    c.lineTo(605, 165);
    c.lineTo(581, 197);
    c.closePath();
    c.fill();
    c.lineWidth = 3;
    c.strokeStyle = '#ffdf98';
    c.strokeRect(16, 16, 672, 608);
    for (let i = 0; i < 6; i++) {
        const x = 106 + i * 79,
            y = 443 - 46 * i - 43 * Math.sin(i * 4);
        c.beginPath();
        c.arc(x, y, 10, 0, Math.PI * 2);
        c.fill();
        if (i) {
            c.beginPath();
            c.moveTo(x - 79, 443 - 46 * (i - 1) - 43 * Math.sin((i - 1) * 4));
            c.lineTo(x, y);
            c.stroke();
        }
    }
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    return map;
}
export function Studio({ assets, label }: { assets: Group; label: string }) {
    const survey = useMemo(chart, []);
    useEffect(() => () => survey.dispose(), [survey]);
    const map = useMemo(() => desktop(label), [label]);
    useEffect(() => () => map.dispose(), [map]);
    return (
        <group position={[studio.x, studio.floor + 0.319, studio.z]}>
            <mesh position={[-3.42, 1.578, -3.001]}>
                <planeGeometry args={[2.27, 2.08]} />
                <meshBasicMaterial map={survey} />
            </mesh>
            {(
                [
                    ['Computer', 'work', 0, -2.05, 0],
                    ['Scanner', 'scan', -2.96, -1.06, 0.18],
                    ['Rover', 'robot', 2.96, -1.06, -0.22],
                ] as const
            ).map(([name, id, x, z, angle]) => (
                <group key={name} position={[x, 0, z]} rotation-y={angle}>
                    <mesh
                        name={name}
                        geometry={(assets.getObjectByName(name) as Mesh).geometry}
                        castShadow
                        receiveShadow
                        userData={{ bayHit: id }}
                    >
                        <meshLambertMaterial vertexColors onBeforeCompile={timberShader} />
                    </mesh>
                    {id === 'work' && (
                        <mesh position={[0, 1.479, -0.175]} userData={{ bayHit: id }}>
                            <planeGeometry args={[1.542, 0.826]} />
                            <meshBasicMaterial map={map} />
                        </mesh>
                    )}
                </group>
            ))}
        </group>
    );
}
