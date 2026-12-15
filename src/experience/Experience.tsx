import { lazy, Suspense, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { DirectionalLight, Fog, HemisphereLight, Object3D } from 'three';
import { BayFixtures } from './world/BayFixtures';
import { Waypoint } from './player/Waypoint';
import { Driver, DriveProps } from './player/Driver';
import { Coast } from './world/Coast';
import { Sky } from './world/Sky';
import { Grove } from './world/Grove';
import { Meadow } from './world/Meadow';
import { setDaylight } from './world/daylight';
import type { BayTime } from './world/bayTime';

function Sunlight({ time }: { time: BayTime }) {
    const key = useRef<DirectionalLight>(null!);
    const ambient = useRef<HemisphereLight>(null!);
    const fog = useRef<Fog>(null!);
    const target = useMemo(() => new Object3D(), []);
    const last = useRef(-1);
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
                    shadow-mapSize={[2048, 2048]}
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

const Studio = lazy(() => import('./world/Studio'));

export default function Experience({ interior, english, ...props }: DriveProps & { interior: boolean; english: boolean }) {
    return (
        <div className="bay-world">
            <Canvas
                flat
                shadows
                gl={{ stencil: true }}
                dpr={[1, 1.5]}
                camera={{ position: [0, 4.55, 5.15], fov: 62, near: 0.085, far: 380 }}
            >
                <Sunlight time={props.session.time} />
                <Sky />
                <Coast session={props.session} />
                <BayFixtures />
                <Waypoint ray={props.session.ray} />
                <Grove />
                <Meadow />
                <Driver {...props} />
                {interior && (
                    <Suspense fallback={null}>
                        <Studio session={props.session} english={english} />
                    </Suspense>
                )}
            </Canvas>
        </div>
    );
}
