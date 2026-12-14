import { useLayoutEffect, useMemo } from 'react';
import { useFrame, useLoader, type ThreeEvent } from '@react-three/fiber';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { DriveSession } from '../../player/Driver';
import { studio } from '../land';
import { BookMotion } from './bookMotion';
import { followBookLanguage } from './bookLanguage';

export function EastWing({ session }: { session: Pick<DriveSession, 'ray' | 'paused'> }) {
    const { scene, animations } = useLoader(GLTFLoader, process.env.PUBLIC_URL + '/models/cabin-east.glb');
    const { root, book, spine } = useMemo(() => {
        const root = scene.clone();
        const clip = animations.find((animation) => animation.name === 'EastPortfolio');
        const spine = root.getObjectByName('EastBook');
        if (!clip || !spine) throw new Error('Missing EastPortfolio or EastBook in cabin-east.glb');
        root.traverse((node) => {
            node.castShadow = node.receiveShadow = true;
        });
        return { root, book: new BookMotion(root, clip), spine };
    }, [scene, animations]);
    useLayoutEffect(() => followBookLanguage(root), [root]);

    useFrame((_, delta) => {
        if (!session.paused) {
            book.step(session.ray.x - studio.x, session.ray.z - studio.z, Math.min(delta, 0.1));
        }
    });
    function turnPage(event: ThreeEvent<MouseEvent>) {
        if (session.paused || event.delta >= 6 || event.button !== 0) return;
        const p = spine.worldToLocal(event.point.clone());
        if (Math.abs(p.x) > 0.4 || Math.abs(p.z) > 0.26 || p.y < -0.02 || p.y > 0.27) return;
        if (book.turn(p.x > 0 ? 1 : -1)) event.stopPropagation();
    }

    return <primitive object={root} position={[studio.x, studio.floor, studio.z]} onClick={turnPage} dispose={null} />;
}
