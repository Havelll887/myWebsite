/* eslint-env jest */
import { AnimationClip, Group, NumberKeyframeTrack } from 'three';
import { BookMotion } from './bookMotion';
import { reading } from '../studioPlan';

const { x, z, rx, rz } = reading.table;
const front = [x, z + rz + 0.65];
const aisle = [x, z + rz + 1.2];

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
    const step = (position, ticks = 1) => {
        for (let i = 0; i < ticks; i++) motion.step(...position, 1 / 60);
        return book.position.y;
    };
    return { step, motion, portrait };
}

test('the first spread opens only for Ray, then waits for an explicit turn', () => {
    const { step, motion, portrait } = setup();
    expect(step([12.75, -10.5], 200)).toBe(0);
    expect(step([x + rx + 0.67, z + rz + 0.67], 120)).toBe(0);
    expect(motion.turn(1)).toBe(false);
    expect(portrait.visible).toBe(false);
    expect(step(front, 40)).toBeCloseTo(16);
    expect(portrait.visible).toBe(true);
    expect(motion.turn(1)).toBe(false);
    expect(step([x + rx + 0.94, z], 700)).toBeCloseTo(80);
    expect(motion.turn(-1)).toBe(false);
});

test('both directions stop at the correct project and ignore clicks mid-turn', () => {
    const { step, motion } = setup();
    step(front, 260);
    for (const [direction, stop] of [[1, 188], [1, 290], [1, 404], [-1, 290], [-1, 188], [-1, 80]]) {
        expect(motion.turn(direction)).toBe(true);
        expect(motion.turn(direction)).toBe(false);
        expect(step(front, 400)).toBeCloseTo(stop);
        if (stop === 404) expect(motion.turn(1)).toBe(false);
    }
});

test('walking away closes the last spread without replaying earlier projects', () => {
    const { step, motion, portrait } = setup();
    for (let page = 0; page < 3; page++) {
        step(front, 300);
        motion.turn(1);
    }
    expect(step(front, 300)).toBeCloseTo(404);
    expect(step(aisle, 100)).toBeLessThan(232);
    for (let i = 0; i < 120; i++) {
        step(aisle);
        expect(portrait.visible).toBe(false);
    }
    expect(step(aisle)).toBe(0);
    expect(step([x - rx - 0.65, z], 280)).toBeCloseTo(80);
});

test('the cover can reverse halfway on re-approach', () => {
    const { step } = setup();
    const opening = step(front, 50);
    const closing = step(aisle);
    expect(closing).toBeCloseTo(opening - 1.2);
    expect(step(front)).toBeCloseTo(closing + 0.4);
});
