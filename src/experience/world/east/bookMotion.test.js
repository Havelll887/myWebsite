/* eslint-env jest */
import { AnimationClip, Group, NumberKeyframeTrack } from 'three';
import { BookMotion } from './bookMotion';
import { reading } from '../studioPlan';

const { x, z, rx, rz } = reading.table;

function setup() {
    const page = new Group();
    const clip = new AnimationClip('EastOpen', 3, [
        new NumberKeyframeTrack('.position[y]', [0, 3], [0, 1]),
    ]);
    const motion = new BookMotion(page, clip);
    return (u, v, frames = 1) => {
        for (let i = 0; i < frames; i++) motion.step(u, v, 1 / 60);
        return page.position.y;
    };
}

test('starts shut, opens from the long or short edge, holds and closes after departure', () => {
    const step = setup();
    expect(step(12.75, -10.5, 200)).toBe(0);
    expect(step(x, z + rz + 0.94, 120)).toBe(0);
    expect(step(x, z + rz + 0.68, 230)).toBe(1);
    expect(step(x + rx + 0.94, z, 120)).toBe(1);
    expect(step(x, z + rz + 1.2, 180)).toBe(0);
    expect(step(x - rx - 0.65, z, 90)).toBeCloseTo(0.5);
});

test('uses distance to the corner and reverses smoothly from the current page angle', () => {
    const step = setup();
    expect(step(x + rx + 0.67, z + rz + 0.67, 120)).toBe(0);
    const half = step(x + rx + 0.48, z + rz + 0.56, 90);
    expect(half).toBeCloseTo(0.5);
    const closing = step(x, z + 2);
    expect(closing).toBeLessThan(half);
    expect(closing).toBeGreaterThan(half - 0.01);
    expect(step(x, z - rz - 0.68)).toBeGreaterThan(closing);
});
