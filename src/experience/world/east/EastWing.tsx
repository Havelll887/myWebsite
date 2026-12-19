import { useLayoutEffect, useMemo } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { Mesh } from 'three';
import { BayModel } from '../../models';
import type { DriveSession } from '../../player/Driver';
import { studio } from '../land';
import { useFurnishedModel } from '../furnitureFinish';
import { BookMotion } from './bookMotion';
import { followBookLanguage } from './bookLanguage';
import { bookLight } from './bookLight';

export function EastWing({ session }: { session: Pick<DriveSession, 'ray' | 'paused' | 'bookView'> }) {
    const { scene, animations } = useLoader(BayModel, 'cabin-east');
    const root = useFurnishedModel(scene);
    const { book, spine } = useMemo(() => {
        const clip = animations.find((animation) => animation.name === 'EastPortfolio');
        const spine = root.getObjectByName('EastBook');
        if (!clip || !spine) throw new Error('Missing EastPortfolio or EastBook in cabin-east.glb');
        const book = new BookMotion(root, clip);
        // While closing, a raised leaf or a folding miniature can be closer
        // to the ray than the cover. Keep those hits on the same interaction.
        root.traverse(node => {
            if (node instanceof Mesh && (node.material.name === 'EastFolio' ||
                node.name === 'EastLeaf' || node.scale.x < .001)) node.userData.bayHit = 'book';
        });
        return { book, spine };
    }, [root, animations]);
    const view = session.bookView;
    useLayoutEffect(() => {
        const unbind = view.bind(book, spine);
        const unprint = followBookLanguage(root);
        const light = bookLight(root, spine, book);
        const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
        const sync = () => { view.reduced = preference.matches; };
        sync();
        preference.addEventListener('change', sync);
        return () => {
            preference.removeEventListener('change', sync);
            light.dispose();
            unprint();
            unbind();
        };
    }, [book, root, spine, view]);

    useFrame(({ clock }, delta) => {
        // Start the cover after the camera has cleared Ray's hat.
        // Folding the last page still runs when the reader returns to a seat.
        if (book.reading ? view.ready : !book.closed) book.step(Math.min(delta, .1), view.reduced);
        const distance = Math.hypot(session.ray.x - studio.x - spine.position.x,
            session.ray.z - studio.z - spine.position.z);
        book.light.time.value = view.reduced ? 0 : clock.elapsedTime;
        book.light.idle.value = !book.reading && !session.paused && book.closed
            ? Math.max(0, Math.min(1, (10 - distance) / 4)) : 0;
    });

    return <primitive object={root} position={[studio.x, studio.floor, studio.z]} dispose={null} />;
}
