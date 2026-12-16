import { Suspense, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import type { DriveSession } from '../player/Driver';
import { studio } from './land';
import { GrandClock } from './GrandClock';
import { CabinFittings } from './CabinFittings';
import { EastWing } from './east/EastWing';
import { MapWall } from './mapwall';
import { RoomPart } from './RoomPart';

// The shell, navigation and doors are already live. A slow texture or book
// should never hold back the other rooms or replace the world with a loader.
export default function Studio({ session, english }: { session: DriveSession; english: boolean }) {
    const [stage, setStage] = useState(0);
    // Stagger the first render of new materials, even when the GLBs are cached.
    const elapsed = useRef(0);
    useFrame((_, dt) => {
        if (stage >= 4) return;
        elapsed.current += Math.min(dt, 0.1);
        if (elapsed.current >= 0.24) {
            elapsed.current = 0;
            setStage(stage + 1);
        }
    });
    return (
        <>
            <group position={[studio.x, studio.floor, studio.z]}>
                <RoomPart><GrandClock time={session.time} /></RoomPart>
                {stage >= 2 && <Suspense fallback={null}><MapWall withCompanion /></Suspense>}
                <CabinFittings session={session} english={english} stage={stage} />
            </group>
            {stage >= 4 && <RoomPart><EastWing session={session} /></RoomPart>}
        </>
    );
}
