/* eslint-env jest */
import { Bone, BufferGeometry, Float32BufferAttribute, Uint16BufferAttribute } from 'three';
import { runSpeed, sprintSpeed, stepLength, stride } from './gait';
import { bindRaincoat, CoatPanel } from './raincoat';

test('the raised knee opens only its own panel, which settles after release', () => {
    const right = new CoatPanel(-1), left = new CoatPanel(1);
    right.update(1 / 60, 1, sprintSpeed, 1, 0, 0);
    left.update(1 / 60, 0, sprintSpeed, 1, 0, 0);
    const opening = right.front.position.x;
    expect(opening).toBeLessThan(0);
    expect(left.front.position.x).toBe(0);
    right.update(1 / 60, 0, 0, 0, 0, 0);
    // The hem still has outward velocity for the first frame after release.
    expect(right.front.position.x).toBeLessThan(opening);
    for (let i = 0; i < 4; i++) right.update(1 / 60, 0, 0, 0, 0, 0);
    expect(right.front.position.x).toBeGreaterThan(opening);
    expect(right.front.position.x).toBeLessThan(0);
    for (let i = 0; i < 60; i++) right.update(1 / 60, 0, 0, 0, 0, 0);
    expect(right.front.position.x).toBeCloseTo(0, 5);
    expect(right.rear.rotation.x).toBeCloseTo(0, 5);
});

test('the tail trails a turn and catches more air on descent at different frame rates', () => {
    function pose(hz, vertical, turn) {
        const panel = new CoatPanel(1);
        for (let i = 0; i < hz / 5; i++) panel.update(1 / hz, 0, sprintSpeed, vertical, turn, 0);
        return panel.rear;
    }
    const falling = pose(30, -3, 1);
    expect(falling.rotation.x).toBeGreaterThan(pose(30, 3, 1).rotation.x);
    expect(falling.rotation.x).toBeCloseTo(pose(90, -3, 1).rotation.x, 6);
    expect(falling.position.x).toBeLessThan(0);
    expect(falling.position.x).toBeCloseTo(-pose(60, -3, -1).position.x, 6);
});

test('the hem follows alternate steps, with more travel at a run than a walk', () => {
    function excursion(speed) {
        const panels = [new CoatPanel(-1), new CoatPanel(1)];
        const offsets = [];
        for (let i = 0; i < 120; i++) {
            const step = i * speed / (60 * stepLength(speed));
            const heights = panels.map((panel, side) => {
                const { lift } = stride((step + side) % 2, speed);
                panel.update(1 / 60, 0, speed, 0, 0, 0, lift);
                return panel.front.position.z;
            });
            offsets.push(heights[0] - heights[1]);
        }
        expect(Math.min(...offsets)).toBeLessThan(-0.003);
        expect(Math.max(...offsets)).toBeGreaterThan(0.003);
        return Math.max(...offsets) - Math.min(...offsets);
    }
    expect(excursion(runSpeed)).toBeGreaterThan(excursion(1.5));
});

test('the panel weights preserve the original shoulder attachment and leave other vertices alone', () => {
    const spine = new Bone(), cape = new Bone();
    cape.name = 'Cape';
    spine.add(cape);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute([-.2, .5, .3, .2, .6, 0, 0, .8, 0], 3));
    const index = new Uint16BufferAttribute([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0], 4);
    const weights = new Float32BufferAttribute([1, 0, 0, 0, .6, .4, 0, 0, 1, 0, 0, 0], 4);
    geometry.setAttribute('skinIndex', index);
    geometry.setAttribute('skinWeight', weights);
    const bones = [spine, cape];
    const [right, left] = bindRaincoat(geometry, bones);
    expect(bones[index.getX(0)]).toBe(right.front);
    expect(bones[index.getY(1)]).toBe(left.rear);
    expect(weights.getX(1) + weights.getY(1)).toBeCloseTo(.4);
    expect(bones[index.getZ(1)]).toBe(spine);
    expect(weights.getZ(1)).toBeCloseTo(.6);
    expect(bones[index.getX(2)]).toBe(spine);
    expect(weights.getX(2)).toBe(1);
});
