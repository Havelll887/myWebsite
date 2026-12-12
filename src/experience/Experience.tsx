import { Canvas } from '@react-three/fiber';
import { Suspense } from 'react';
import { BayFixtures } from './world/BayFixtures';
import type { Fixture } from './world/fixtures';
import { Driver, DriveProps } from './player/Driver';
import { Coast } from './world/Coast';
import { Sky } from './world/Sky';
import { Grove } from './world/Grove';
import { Meadow } from './world/Meadow';

export default function Experience({
    onInteract,
    ...props
}: DriveProps & { onInteract: (id: Fixture) => void }) {
    return (
        <div className="bay-world">
            <Canvas
                flat
                shadows
                dpr={[1, 1.5]}
                camera={{ position: [0, 4.55, 5.15], fov: 62, near: 0.085, far: 380 }}
            >
                <fog attach="fog" args={['#a6b8e1', 18, 126]} />
                <hemisphereLight args={['#e5eaff', '#ab8a99', 1.84]} />
                <directionalLight
                    position={[-42, 36, -37]}
                    intensity={3.48}
                    color="#ffdaa1"
                    castShadow
                    shadow-mapSize={[2048, 2048]}
                    shadow-bias={-0.00018}
                    shadow-normalBias={0.028}
                    shadow-camera-left={-35}
                    shadow-camera-right={35}
                    shadow-camera-top={35}
                    shadow-camera-bottom={-35}
                    shadow-camera-far={110}
                />
                <Sky />
                <Coast />
                <Suspense fallback={null}>
                    <BayFixtures onInteract={onInteract} />
                </Suspense>
                <Grove />
                <Meadow />
                <Driver {...props} />
            </Canvas>
        </div>
    );
}
