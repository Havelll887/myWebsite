import { useRef, useState } from 'react';
import { OptionalPart } from '../OptionalPart';
import { useFrame } from '@react-three/fiber';
import type { DriveSession } from '../player/Driver';
import type { BaySound } from '../sound';
import { studio } from './land';
import { GrandClock } from './GrandClock';
import { CabinFittings } from './CabinFittings';
import { EastWing } from './east/EastWing';
import { Projector } from './east/Projector';
import { MapWall } from './mapwall';
import { RoomPart } from './RoomPart';

// The shell, navigation and doors are already live. A slow texture or book
// should never hold back the other rooms or replace the world with a loader.
export default function Studio({ session, english, sound }: { session: DriveSession; english: boolean; sound: BaySound }) {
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
                <OptionalPart><Projector view={session.cabin} english={english} /></OptionalPart>
                {stage >= 2 && <OptionalPart><MapWall withCompanion /></OptionalPart>}
                <OptionalPart><CabinFittings session={session} sound={sound} english={english} stage={stage} /></OptionalPart>
            </group>
            {stage >= 4 && <RoomPart><EastWing session={session} /></RoomPart>}
        </>
    );
}
