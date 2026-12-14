/* eslint-env jest */
import { AnimationClip, Group, NumberKeyframeTrack } from 'three';
import { BookMotion } from './bookMotion';
import { reading } from '../studioPlan';

const { x, z, rx, rz } = reading.table;
const front = [x, z + rz + 0.65];
const aisle = [x, z + rz + 1.2];

function setup() {
    const book = new Group();
    const clip = new AnimationClip('EastPortfolio', 308 / 24, [
        new NumberKeyframeTrack('.position[y]', [0, 308 / 24], [0, 308]),
    ]);
    const motion = new BookMotion(book, clip);
    const step = (position, ticks = 1) => {
        for (let i = 0; i < ticks; i++) motion.step(...position, 1 / 60);
        return book.position.y;
    };
    return { step, motion };
}

test('the first spread opens only for Ray, then waits for an explicit turn', () => {
    const { step, motion } = setup();
    expect(step([12.75, -10.5], 200)).toBe(0);
    expect(step([x + rx + 0.67, z + rz + 0.67], 120)).toBe(0);
    expect(motion.turn(1)).toBe(false);
    expect(step(front, 110)).toBeCloseTo(44);
    expect(motion.turn(1)).toBe(false);
    expect(step([x + rx + 0.94, z], 700)).toBeCloseTo(92);
    expect(motion.turn(-1)).toBe(false);
});

test('both directions stop at the correct project and ignore clicks mid-turn', () => {
    const { step, motion } = setup();
    step(front, 260);
    for (const [direction, stop] of [[1, 194], [1, 308], [-1, 194], [-1, 92]]) {
        expect(motion.turn(direction)).toBe(true);
        expect(motion.turn(direction)).toBe(false);
        expect(step(front, 400)).toBeCloseTo(stop);
        if (stop === 308) expect(motion.turn(1)).toBe(false);
    }
});

test('walking away closes the third spread without replaying earlier projects', () => {
    const { step, motion } = setup();
    for (let page = 0; page < 2; page++) {
        step(front, 300);
        motion.turn(1);
    }
    expect(step(front, 300)).toBeCloseTo(308);
    expect(step(aisle, 85)).toBeLessThan(136);
    expect(step(aisle, 70)).toBe(0);
    expect(step([x - rx - 0.65, z], 280)).toBeCloseTo(92);
});

test('the cover can reverse halfway on re-approach', () => {
    const { step } = setup();
    const opening = step(front, 50);
    const closing = step(aisle);
    expect(closing).toBeCloseTo(opening - 1.2);
    expect(step(front)).toBeCloseTo(closing + 0.4);
});
