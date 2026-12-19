import { lazy, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { DirectionalLight, Fog, HemisphereLight, Object3D } from 'three';
import { Waypoint } from './player/Waypoint';
import { Driver, DriveProps } from './player/Driver';
import { Coast } from './world/Coast';
import { Sky } from './world/Sky';
import { Grove } from './world/Grove';
import { Meadow } from './world/Meadow';
import { setDaylight } from './world/daylight';
import type { BayTime } from './world/bayTime';
import { approachingCabin, FrameBudget, initialQuality, quality } from './performance';
import { OptionalPart } from './OptionalPart';
import { retry } from './retry';

function Sunlight({ time, resolution }: { time: BayTime; resolution: number }) {
    const key = useRef<DirectionalLight>(null!);
    const ambient = useRef<HemisphereLight>(null!);
    const fog = useRef<Fog>(null!);
    const target = useMemo(() => new Object3D(), []);
    const last = useRef(-1);
    useLayoutEffect(() => {
        const shadow = key.current.shadow;
        shadow.mapSize.set(resolution, resolution);
        shadow.map?.setSize(resolution, resolution);
        shadow.needsUpdate = true;
    }, [resolution]);
    useFrame(() => {
        const hour = time.hours();
        if (hour === last.current) return;
        last.current = hour;
        setDaylight(hour, ambient.current, key.current, fog.current);
    }, -2);
    return (
        <>
            <fog ref={fog} attach="fog" args={['#a6b8e1', 18, 126]} />
            <hemisphereLight ref={ambient} />
            {/* Centre the shadow camera on the playable bay throughout the arc. */}
            <group position={[4, 3, -18]}>
                <primitive object={target} />
                <directionalLight
                    ref={key}
                    target={target}
                    castShadow
                    shadow-bias={-0.00018}
                    shadow-normalBias={0.028}
                    shadow-camera-left={-41}
                    shadow-camera-right={41}
                    shadow-camera-top={38}
                    shadow-camera-bottom={-38}
                    shadow-camera-far={134}
                />
            </group>
        </>
    );
}

const Studio = lazy(() => retry(() => import('./world/Studio')));

function Interior({ session, sound, english }: Pick<DriveProps, 'session' | 'sound'> & { english: boolean }) {
    const [requested, requestRoom] = useState(false);
    useFrame(() => {
        if (requested) return;
        const { x, z, goal } = session.ray;
        if (approachingCabin(x, z, goal)) requestRoom(true);
    });
    // The deck chairs and furniture behind the windows remain visible from the coast.
    return requested ? (
        <OptionalPart>
            <Studio session={session} sound={sound} english={english} />
        </OptionalPart>
    ) : null;
}

function FrameLoop({ paused, ready, tier, change }: {
    paused: boolean; ready: boolean; tier: number; change: (tier: number) => void;
}) {
    const invalidate = useThree(state => state.invalidate);
    const budget = useMemo(() => new FrameBudget(), []);
    useEffect(() => {
        invalidate();
        if (!paused) return;
        const timer = window.setInterval(() => invalidate(), 125);
        return () => window.clearInterval(timer);
    }, [invalidate, paused]);
    useFrame((state, dt) => {
        if (paused) return;
        state.invalidate();
        if (!ready || document.hidden) return;
        const next = budget.sample(dt, tier);
        if (next !== tier) change(next);
    });
    return null;
}

export default function Experience({ ready, paused, english, ...props }: DriveProps & {
    ready: boolean; paused: boolean; english: boolean;
}) {
    const [initial] = useState(() => initialQuality(navigator.hardwareConcurrency,
        (navigator as Navigator & { deviceMemory?: number }).deviceMemory));
    const [tier, change] = useState(initial);
    const detail = quality[tier];
    return (
        <div className="bay-world" data-quality={tier}>
            <Canvas
                flat
                shadows
                frameloop="demand"
                gl={{ stencil: true, antialias: initial !== 0 }}
                dpr={[0.8, detail.dpr]}
                camera={{ position: [0, 4.55, 5.15], fov: 62, near: 0.085, far: 380 }}
            >
                <FrameLoop paused={paused && ready} ready={ready} tier={tier} change={change} />
                <Sunlight time={props.session.time} resolution={detail.shadow} />
                <Sky />
                <Coast session={props.session} tier={tier} ready={ready} />
                <Waypoint ray={props.session.ray} />
                <OptionalPart><Grove /></OptionalPart>
                <Meadow density={detail.grass} />
                <Driver {...props} />
                {ready && <Interior session={props.session} sound={props.sound} english={english} />}
            </Canvas>
        </div>
    );
}
