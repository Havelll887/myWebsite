/* eslint-env jest */
import { approachingCabin, flowerShadowCoverage, FrameBudget, initialQuality } from './performance';
import { studio } from './world/land';
import { gardenEntry, layout } from './world/studioPlan';

test('the arrival and pier stay outside the preload range, all entrances are covered', () => {
    expect(approachingCabin(0, 0, null)).toBe(false);
    expect(approachingCabin(-15, -16, null)).toBe(false);
    expect(approachingCabin(0, 0, 'dock')).toBe(false);
    expect(approachingCabin(0, 0, 'shallows')).toBe(false);
    expect(approachingCabin(0, 0, [-15, -16])).toBe(false);
    for (const [x, z] of [[layout.door, layout.toe], [layout.rail, layout.sideDoor],
        [gardenEntry.center, gardenEntry.toe]]) {
        expect(approachingCabin(studio.x + x, studio.z + z, null)).toBe(true);
        expect(approachingCabin(0, 0, [studio.x + x, studio.z + z])).toBe(true);
    }
    expect(approachingCabin(0, 0, 'clock')).toBe(true);
});

test('flower shadows fade across distance and quality changes without switching in a single frame', () => {
    const settled = (start, distance, tier) => {
        let value = start;
        for (let i = 0; i < 60; i++) value = flowerShadowCoverage(value, distance, tier, 1 / 60);
        return value;
    };
    expect(settled(1, 12, 2)).toBe(0);
    expect(settled(0, 10.5, 2)).toBeCloseTo(0.5);
    expect(settled(0, 9, 2)).toBe(1);
    expect(settled(0, 4.5, 1)).toBeCloseTo(0.5);
    const dimmed = flowerShadowCoverage(1, 2, 0, 1 / 60);
    expect(dimmed).toBeGreaterThan(0.8);
    expect(dimmed).toBeLessThan(1);
    expect(settled(dimmed, 2, 0)).toBe(0);
});

test('constrained hardware starts low even on a high DPI display', () => {
    expect(initialQuality(4)).toBe(0);
    expect(initialQuality(12, 2)).toBe(0);
    expect(initialQuality(8, 8)).toBe(1);
    expect(initialQuality(16, 8)).toBe(2);
});

test('a stall does not change quality, sustained slow frames lower it and recovery takes longer', () => {
    const budget = new FrameBudget();
    let tier = 2;
    function run(frames, dt) {
        for (let i = 0; i < frames; i++) tier = budget.sample(dt, tier);
        return tier;
    }
    expect(run(8, 0.6)).toBe(2);
    expect(run(64, 1 / 32)).toBe(2);
    expect(run(64, 1 / 32)).toBe(1);
    expect(run(128, 1 / 32)).toBe(0);
    expect(run(128, 1 / 32)).toBe(0);
    expect(run(512, 1 / 64)).toBe(0);
    expect(run(128, 1 / 64)).toBe(1);
    expect(run(640, 1 / 64)).toBe(1);
    expect(run(1280, 1 / 128)).toBe(2);
});
