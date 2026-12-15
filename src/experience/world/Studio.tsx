import { Suspense } from 'react';
import type { DriveSession } from '../player/Driver';
import { studio } from './land';
import { GrandClock } from './GrandClock';
import { CabinFittings } from './CabinFittings';
import { EastWing } from './east/EastWing';
import { MapWall } from './mapwall';

// The shell, navigation and doors are already live. A slow texture or book
// should never hold back the other rooms or replace the world with a loader.
export default function Studio({ session, english }: { session: DriveSession; english: boolean }) {
    return (
        <>
            <group position={[studio.x, studio.floor, studio.z]}>
                <GrandClock time={session.time} />
                <Suspense fallback={null}>
                    <MapWall withCompanion />
                </Suspense>
                <CabinFittings session={session} english={english} />
            </group>
            <Suspense fallback={null}>
                <EastWing session={session} />
            </Suspense>
        </>
    );
}
