/* eslint-env jest */
import { surface } from '../world/land';
import { streamer } from './streamers';

function cloth(side, frameRate = 60) {
    const ribbon = streamer(side);
    const { position } = ribbon.geometry.attributes;
    let time = 0;
    function step(seconds, pace, yaw = 0) {
        for (let i = 0; i < Math.round(seconds * frameRate); i++) {
            time += 1 / frameRate;
            ribbon.update(1 / frameRate, time, pace, yaw, 0, surface(0, 0), 0);
        }
        const root = Math.floor((ribbon.geometry.parameters.widthSegments + 1) / 2);
        const tip = position.count - 1 - root;
        return [position.getX(tip), position.getY(tip), position.getZ(tip)];
    }
    return { step, position };
}

test.each([-1, 1])('tail %i lifts progressively, trails a turn and settles off the ground', (side) => {
    const { step, position } = cloth(side);
    const rest = step(1, 0);
    const first = step(1 / 60, 1);
    const raised = step(1, 1);
    expect(first[1]).toBeCloseTo(rest[1], 1);
    expect(raised[1]).toBeGreaterThan(rest[1] + 0.33);
    const turned = step(1 / 60, 1, 1.2);
    expect(turned[0]).toBeGreaterThan(raised[0] + 0.1);
    expect(step(1 / 60, 0, 1.2)[1]).toBeGreaterThan(rest[1] + 0.2);
    expect(step(1, 0, 1.2)[1]).toBeLessThan(0.38);
    for (let i = 0; i < position.count; i++) {
        expect(position.getY(i)).toBeGreaterThan(0.03);
        expect(side * position.getX(i)).toBeGreaterThan(0.19);
    }
});

test('cloth stays stable on long frames and across the yaw wrap', () => {
    const slow = cloth(1, 10);
    const fast = cloth(1, 60);
    for (const pace of [0, 1, 0]) {
        const a = slow.step(1, pace, Math.PI - 0.001);
        const b = fast.step(1, pace, -Math.PI + 0.001);
        a.forEach((value, i) => expect(value).toBeCloseTo(b[i], 1));
        const c = slow.step(0.1, pace, -Math.PI + 0.001);
        expect(Math.abs(a[0] - c[0])).toBeLessThan(0.3);
    }
});
