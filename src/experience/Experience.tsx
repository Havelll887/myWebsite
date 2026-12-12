import { Canvas } from '@react-three/fiber';
import { Driver, DriveProps } from './player/Driver';
import { Coast } from './world/Coast';
import { Sky } from './world/Sky';

export default function Experience(props: DriveProps) {
    return (
        <div className="bay-world">
            <Canvas
                flat
                shadows
                dpr={[1, 1.5]}
                camera={{ position: [0, 4.55, 5.15], fov: 62, near: 0.085, far: 380 }}
            >
                <fog attach="fog" args={['#adc3dd', 15, 108]} />
                <hemisphereLight args={['#fff3f5', '#af98a2', 1.6]} />
                <directionalLight
                    position={[-32, 26, 5]}
                    target-position={[0, 0, -16]}
                    intensity={2.45}
                    color="#ffdcaa"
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
                <Driver {...props} />
            </Canvas>
        </div>
    );
}
