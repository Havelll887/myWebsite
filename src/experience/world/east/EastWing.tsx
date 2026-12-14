import { useMemo } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { DriveSession } from '../../player/Driver';
import { studio } from '../land';
import { BookMotion } from './bookMotion';

export function EastWing({ session }: { session: Pick<DriveSession, 'ray' | 'paused'> }) {
    const { scene, animations } = useLoader(GLTFLoader, process.env.PUBLIC_URL + '/models/cabin-east.glb');
    const { root, book } = useMemo(() => {
        const root = scene.clone();
        const clip = animations.find((animation) => animation.name === 'EastOpen');
        if (!clip) throw new Error('Missing EastOpen in cabin-east.glb');
        root.traverse((node) => {
            node.castShadow = node.receiveShadow = true;
        });
        return { root, book: new BookMotion(root, clip) };
    }, [scene, animations]);

    useFrame((_, delta) => {
        if (!session.paused) {
            book.step(session.ray.x - studio.x, session.ray.z - studio.z, Math.min(delta, 0.1));
        }
    });
    return <primitive object={root} position={[studio.x, studio.floor, studio.z]} dispose={null} />;
}
