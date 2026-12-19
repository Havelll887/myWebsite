/* eslint-env jest */
import { surface } from '../world/land';
import { streamer } from './streamers';
import { Vector3 } from 'three';

test.each([-1, 1])('cabin ribbon %i drops onto the cushion without a phantom helm backrest', side => {
    const ribbon = streamer(side);
    const {position} = ribbon.geometry.attributes;
    const cols = ribbon.geometry.parameters.widthSegments+1;
    for (const pinY of [-.04, 0, .03]) {
        ribbon.update(1/60, 0, 0, 0, 0, {seat:1, speed:0, pinY, cushion:true});
        for (let i=0; i<position.count; i++) {
            expect(position.getY(i)).toBeLessThan(.77);
            if (i>=cols*13) {
                expect(position.getY(i)+pinY).toBeGreaterThan(.402);
                expect(position.getY(i)+pinY).toBeLessThan(.466);
            }
        }
    }
    ribbon.geometry.dispose();
});

test.each([-1, 1])('helm ribbon %i rests over the chair, lifts in the slipstream and settles again', side => {
    const ribbon = streamer(side);
    const { position } = ribbon.geometry.attributes;
    const columns = ribbon.geometry.parameters.widthSegments + 1;
    const center = (columns - 1) / 2;
    const point = i => new Vector3().fromBufferAttribute(position, center + i * columns);
    function sample(speed, frames) {
        for (let i = 0; i < frames; i++) ribbon.update(1 / 60, 0, 0, 0, 0, { seat: 1, speed });
        // The cushion crown is at 1.138 m and the bottom of the back shell
        // extends 70.65 cm behind the root. Check both faces of the fold.
        for (let i = 4; i <= 7; i++) expect(point(i).y + .32).toBeGreaterThan(1.138);
        for (let i = 10; i <= 20; i++) {
            expect(point(i).z).toBeLessThan(-.7065);
            expect(Math.abs(point(i).x)).toBeLessThan(.36);
        }
        return point(20);
    }
    const still = sample(0, 180);
    expect(point(10).y - still.y).toBeGreaterThan(.27);
    expect(sample(1, 1).distanceTo(still)).toBeLessThan(.025);
    const moving = sample(1, 179);
    expect(moving.y).toBeGreaterThan(still.y + .14);
    expect(moving.z).toBeLessThan(still.z - .18);
    expect(sample(0, 180).distanceTo(still)).toBeLessThan(.105);
});

function trail(side, hz = 60) {
    const ribbon = streamer(side);
    const { position } = ribbon.geometry.attributes;
    const cols = ribbon.geometry.parameters.widthSegments + 1;
    const center = (cols - 1) / 2;
    let x = 0,
        z = -4;
    function point(i) {
        return [position.getX(i), position.getY(i), position.getZ(i)];
    }
    function step(seconds, speed = 0, yaw = 0) {
        for (let i = 0; i < Math.round(hz * seconds); i++) {
            z += (speed * Math.cos(yaw)) / hz;
            x += (speed * Math.sin(yaw)) / hz;
            ribbon.update(1 / hz, yaw, x, surface(x, z) + 0.013, z);
        }
        return point(position.count - 1 - center);
    }
    return { step, point, root: () => point(center), count: position.count };
}

test.each([-1, 1])('silk %i hangs under its pin, trails the moving case and falls after braking', (side) => {
    const { step, root, point, count } = trail(side);
    const rest = step(1),
        pin = root();
    const onset = step(1 / 60, 3.6);
    const run = step(0.8, 3.6);
    const braking = step(1 / 60);
    const stop = step(2);

    expect(rest[0]).toBeCloseTo(pin[0], 2);
    expect(rest[2]).toBeCloseTo(pin[2], 2);
    expect(rest[1]).toBeLessThan(0.18);
    expect(onset[1]).toBeCloseTo(rest[1], 1);
    expect(run[1]).toBeGreaterThan(rest[1] + 0.28);
    expect(run[2]).toBeLessThan(pin[2] - 0.42);
    expect(braking[1]).toBeGreaterThan(rest[1] + 0.23);
    expect(stop[2]).toBeCloseTo(pin[2], 1);
    for (let i = 0; i < count; i++) {
        const [x, y, z] = point(i);
        expect(y).toBeGreaterThan(-0.01);
        expect(side * x).toBeGreaterThan(0.12);
        expect(z).toBeLessThan(-0.35);
    }
});

test('integration agrees at 10 and 60 Hz, including a wrap past pi', () => {
    const a = trail(1, 10),
        b = trail(1);
    for (const speed of [0, 3.4, 0]) {
        const slow = a.step(1, speed, Math.PI - 0.001);
        const fast = b.step(1, speed, -Math.PI + 0.001);

        slow.forEach((v, i) => expect(v).toBeCloseTo(fast[i], 1));
    }
    const before = a.step(0.3, 0, Math.PI - 0.001);
    const after = a.step(0.1, 0, -Math.PI + 0.001);
    expect(Math.abs(before[0] - after[0])).toBeLessThan(0.01);
});

test('a turn carries momentum and the two tails stay apart', () => {
    for (const side of [-1, 1]) {
        const { step, point, count } = trail(side);
        step(0.2);
        const before = step(0.8, 3.8);
        for (let i = 1; i <= 15; i++) {
            const tail = step(1 / 60, 3.8, i * 0.075);
            if (i === 5) expect(tail[0]).toBeGreaterThan(before[0] + 0.035);
            for (let j = 0; j < count; j += 11) {
                const [x, y, z] = point(j);
                expect(Number.isFinite(x + y + z)).toBe(true);
                expect(x * side).toBeGreaterThan(0.04);
                expect(z).toBeLessThan(-0.25);
            }
        }
    }
});

test.each([-1, 1])('idle breathing on a slope cannot re-excite tail %i', (side) => {
    const ribbon = streamer(side);
    const { position } = ribbon.geometry.attributes;
    const z = -4;
    ribbon.update(1 / 60, 0, 0, surface(0, z), z);
    let settled;
    for (let i = 0; i < 540; i++) {
        const y = surface(0, z) + 0.013 + 0.006 * (1 + Math.sin(i / 24));
        ribbon.update(i % 3 ? 1 / 60 : 0.025, 0.88, 0, y, z);
        if (i === 150) settled = position.array.slice();
        if (i > 150) {
            expect(Math.abs(position.getY(position.count - 1) - settled[settled.length - 2])).toBeLessThan(
                0.00001
            );
            expect(Math.abs(position.getZ(position.count - 1) - settled[settled.length - 1])).toBeLessThan(
                0.00001
            );
        }
    }
});

test('running silk curves and twists instead of staying edge-on', () => {
    const { step, point, count } = trail(1);
    step(0.2);
    step(0.55, 4.2);
    const heights = [],
        widths = [];
    for (let i = 0; i < 40; i++) {
        step(1 / 60, 4.2);
        const end = point(count - 1),
            mid = point((count - 1) / 2);
        heights.push(mid[1] - (point(6)[1] + end[1]) * 0.5);
        widths.push(Math.abs(end[1] - point(count - 13)[1]));
    }
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(0.035);
    expect(Math.max(...widths)).toBeGreaterThan(0.055);
});
