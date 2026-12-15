/* eslint-env jest */
import { AnimationClip, Group, NumberKeyframeTrack, PerspectiveCamera, Vector3 } from 'three';
import { BookMotion } from './bookMotion';
import { BookView } from '../../player/bookView';

function setup() {
    const book = new Group();
    const portrait = new Group();
    portrait.name = 'Portrait';
    book.add(portrait);
    const clip = new AnimationClip('EastPortfolio', 404 / 24, [
        new NumberKeyframeTrack('.position[y]', [0, 404 / 24], [0, 404]),
        new NumberKeyframeTrack('Portrait.scale[x]', [0, 6, 29, 80, 100].map(f => f / 24), [0, 0, 1, 1, 0]),
    ]);
    const motion = new BookMotion(book, clip);
    const step = (ticks = 1) => {
        for (let i = 0; i < ticks; i++) motion.step(1 / 60);
        return book.position.y;
    };
    return { step, motion, portrait };
}

test('the cover waits for explicit reading, curls up and settles on the introduction', () => {
    const { step, motion, portrait } = setup();
    expect(step(600)).toBe(0);
    expect(motion.turn(1)).toBe(false);
    expect(portrait.visible).toBe(false);
    motion.open();
    step(35);
    expect(motion.edge.y).toBeGreaterThan(.5);
    expect(portrait.visible).toBe(true);
    expect(motion.turn(1)).toBe(false);
    expect(step(240)).toBeCloseTo(80);
    expect(motion.edge.y).toBeCloseTo(0);
    expect(motion.turn(-1)).toBe(false);
});

test('both directions stop at the correct project and ignore clicks mid-turn', () => {
    const { step, motion } = setup();
    motion.open();
    step(260);
    for (const [direction, stop] of [[1, 188], [1, 290], [1, 404], [-1, 290], [-1, 188], [-1, 80]]) {
        expect(motion.turn(direction)).toBe(true);
        expect(motion.turn(direction)).toBe(false);
        expect(step(400)).toBeCloseTo(stop);
        if (stop === 404) expect(motion.turn(1)).toBe(false);
    }
});

test('exit closes the last spread without replaying earlier projects', () => {
    const { step, motion, portrait } = setup();
    motion.open();
    for (let page = 0; page < 3; page++) {
        step(300);
        motion.turn(1);
    }
    expect(step(300)).toBeCloseTo(404);
    motion.close();
    expect(step(40)).toBeLessThan(232);
    for (let i = 0; i < 120; i++) {
        step();
        expect(portrait.visible).toBe(false);
    }
    expect(step()).toBe(0);
    motion.open();
    expect(step(280)).toBeCloseTo(80);
});

test('exit during a turn is reversible and reduced motion skips to each stop', () => {
    const { step, motion } = setup();
    motion.open();
    const opening = step(50);
    motion.close();
    expect(step()).toBeLessThan(opening);
    motion.open();
    for (const stop of [80, 188, 290, 404]) {
        motion.step(.016, true);
        expect(step()).toBeCloseTo(stop);
        motion.turn(1);
    }
    motion.close();
    motion.step(.016, true);
    expect(step()).toBe(0);
});

test.each([16 / 9, 390 / 844])('reading fits the boards, taps real pages and restores the orbit at %f', aspect => {
    const { motion } = setup();
    const camera = new PerspectiveCamera(62, aspect, .085, 380);
    camera.position.set(5, 6, 7);
    camera.lookAt(4, 3, 2);
    const old = camera.clone();
    const spine = new Group();
    spine.position.set(15, .908, -7);
    spine.rotation.y = .1;
    const view = new BookView();
    const detach = view.bind(motion, spine);
    motion.open();
    motion.step(.1, true);
    view.focus(camera, .55);
    const project = (x, z) => spine.localToWorld(new Vector3(x, 0, z)).project(camera);
    for (const x of [-.52, .52]) {
        for (const z of [-.34, .34]) {
            const corner = project(x, z);
            expect(Math.abs(corner.x)).toBeLessThan(1);
            expect(Math.abs(corner.y)).toBeLessThan(.8);
        }
    }
    const off = project(.69, 0);
    view.tap(off.x, off.y);
    expect(motion.page).toBe(0);
    const right = project(.26, .12);
    view.tap(right.x, right.y);
    expect(motion.page).toBe(1);
    motion.step(.1, true);
    const left = project(-.26, -.2);
    view.tap(left.x, left.y);
    expect(motion.page).toBe(0);
    motion.close();
    expect(view.focus(camera, .55)).toBe(false);
    expect(camera.position).toEqual(old.position);
    expect(camera.quaternion.angleTo(old.quaternion)).toBeCloseTo(0);
    expect(camera.zoom).toBe(old.zoom);
    detach();
});
