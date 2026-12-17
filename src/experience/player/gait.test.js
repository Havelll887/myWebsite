/* eslint-env jest */
import { Gait, pelvisHeight, runSpeed, sprintSpeed, stepLength, stride } from './gait';

test.each([1.2, runSpeed, sprintSpeed])('the planted foot stays on the same spot at %i m/s', (speed) => {
    const gait = new Gait();
    const start = stride(0, speed).reach;
    const travel = speed * 0.06;
    gait.advance(0.06, travel, 0, false);
    const plant = stride(gait.steps, speed);
    expect(plant.lift).toBe(0);
    expect(plant.reach + travel).toBeCloseTo(start, 6);
    expect(stride(1.4, speed).lift).toBeGreaterThan(0.04);
    expect(stride(2, speed).reach).toBeCloseTo(start);
});

test('sprinting lengthens the step and carries the hips through a suspended phase', () => {
    expect(stepLength(sprintSpeed)).toBeGreaterThan(stepLength(runSpeed));
    expect(pelvisHeight(0.16, sprintSpeed)).toBeLessThan(0);
    expect(pelvisHeight(0.68, sprintSpeed)).toBeGreaterThan(0);
    for (const phase of [0.68, 1.68]) expect(stride(phase, sprintSpeed).lift).toBeGreaterThan(0);
});

test('either supporting foot can push off and the other foot takes the next step', () => {
    const gait = new Gait();
    for (const side of [1, -1]) {
        gait.advance(0.04, runSpeed * 0.04, 0, false);
        expect(gait.support).toBe(side);
        gait.pushOff();
        const start = gait.steps;
        gait.advance(0.6, 2.64, 0, true);
        expect(gait.steps).toBe(start);
        gait.touchDown(runSpeed);
        expect(gait.support).toBe(-side);
        expect(gait.steps % 1).toBe(0);
    }
});
