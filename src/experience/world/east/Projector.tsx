import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, LinearFilter, Mesh, MeshBasicMaterial, SRGBColorSpace, Texture, VideoTexture } from 'three';
import { screen } from '../studioPlan';
import { cinemaDim } from '../bayTime';
import type { CabinView } from '../../player/cabinView';

function titleCard(english: boolean) {
    const canvas = document.createElement('canvas');
    canvas.width = 960;
    canvas.height = 540;
    const c = canvas.getContext('2d')!;
    c.fillStyle = '#112d36';
    c.fillRect(0, 0, 960, 540);
    c.strokeStyle = '#c18b50';
    c.lineWidth = 2;
    for (const inset of [25, 32]) c.strokeRect(inset, inset, 960-2*inset, 540-2*inset);
    c.fillStyle = '#edaa64';
    c.beginPath();
    c.arc(480, 201, 69, Math.PI, 2*Math.PI);
    c.fill();
    for (let i=0; i<5; i++) c.fillRect(396+12*i, 209+10*i, 168-24*i, 4);
    c.textAlign = 'center';
    c.fillStyle = '#ffedc5';
    c.font = 'bold 57px Georgia, SimSun, serif';
    c.fillText(english ? 'Dawn Bay Cinema' : '曦 光 放 映 室', 480, 340);
    c.font = '22px Georgia, serif';
    c.fillStyle = '#b3d3c6';
    c.fillText('P O R T    3 0 0 0     /     C I N E M A', 480, 406);
    const card = new CanvasTexture(canvas);
    card.colorSpace = SRGBColorSpace;
    return card;
}

// The GLB owns the surround. Two planes just clear its pearly lining, one
// matte and one active image. Letterbox without sampling outside the video.
export function Projector({ view, english }: { view: CabinView; english: boolean }) {
    const panel = useRef<Mesh>(null!);
    const material = useRef<MeshBasicMaterial>(null!);
    const card = useMemo(() => titleCard(english), [english]);
    const texture = useRef<Texture>();
    useEffect(() => () => card.dispose(), [card]);
    useEffect(() => () => {
        cinemaDim.value = 0;
        texture.current?.dispose();
    }, []);
    useFrame((_, dt) => {
        const source = view.projection;
        const dim = view.snapshot()?.mode;
        const target = dim === 'film' || dim === 'game' ? 1 : 0;
        cinemaDim.value += (target-cinemaDim.value)*(1-Math.exp(-dt*4.8));
        let map = texture.current;
        if (map?.image !== source && (source || map)) {
            map?.dispose();
            map = !source ? undefined : source instanceof HTMLVideoElement ?
                new VideoTexture(source) : new CanvasTexture(source);
            if (map) {
                map.colorSpace = SRGBColorSpace;
                map.generateMipmaps = false;
                map.minFilter = LinearFilter;
            }
            texture.current = map;
            material.current.needsUpdate = true;
        }
        if (map && source instanceof HTMLCanvasElement && view.frameDirty) {
            map.needsUpdate = true;
            view.frameDirty = false;
        }
        const aspect = source instanceof HTMLVideoElement && source.videoHeight ?
            source.videoWidth/source.videoHeight : screen.width/screen.height;
        const width = Math.min(screen.width, screen.height*aspect);
        panel.current.scale.set(width, width/aspect, 1);
        material.current.map = map ?? card;
    });
    return <group position={[screen.x, screen.y, screen.z]}>
        <mesh userData={{ bayHit: 'cinema' }}>
            <planeGeometry args={[screen.width, screen.height]} />
            <meshBasicMaterial color="#06090d" toneMapped={false} />
        </mesh>
        <mesh ref={panel} position-z={.002}>
            <planeGeometry />
            <meshBasicMaterial ref={material} map={card} toneMapped={false} />
        </mesh>
    </group>;
}
