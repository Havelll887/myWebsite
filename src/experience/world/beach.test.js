/* eslint-env jest */
import { Companion, goalPoint, passable, walkingTarget } from '../player/motion';
import { beachWidth, grassEdge, ground, pier, shore, surface, terrain, yardHeight } from './land';

const { coast, dock, proposal } = require('../../../docs/dawn-bay/terrain/site.js');

test('the tower face uses continuous bedrock down to the water, with a level apron above', () => {
    const grid = terrain();
    const { position, bedrock } = grid.attributes;
    let samples = 0;
    for (let i = 0; i < position.count; i++) {
        const z = position.getZ(i), x = position.getX(i), y = position.getY(i);
        if (x < -35 || x > -30 || z < -68 || z > -61 || y < .15 || y > 4.8) continue;
        if (bedrock.getX(i) < .58 || Math.abs(ground(x, z) - y) > .025)
            throw Error('exposed soil or detached rock at ' + [x, y, z]);
        samples++;
    }
    expect(samples).toBeGreaterThan(900);
    expect(ground(-26, -65)).toBeCloseTo(5.8, 4);
    grid.dispose();
});

test('main and north beach widen inland only, retaining the terrace and pier entrance', () => {
    expect([pier.entry, pier.z, pier.deck]).toEqual([dock.entry, dock.z, dock.deck]);
    const [edge, back, , front] = proposal.terrace;
    for (let row = -550; row <= 0; row++) {
        const z = row / 10;
        expect(shore(z)).toBeCloseTo(coast(z), 6);
        expect(grassEdge(z)).toBeCloseTo(coast(z) + beachWidth(z), 6);
        if (z >= -42 && z <= -32) expect(beachWidth(z)).toBeCloseTo(12.5, 6);
        if (z >= -18 && z <= -13) expect(beachWidth(z)).toBeCloseTo(10.5, 6);
        if (z > -50 && (z < -18.2 || z > -13)) expect(passable(shore(z), z)).toBe(true);
        if (z >= back && z <= front) expect(ground(edge, z)).toBeCloseTo(yardHeight(edge, z), 5);
    }
});

test('the visible sand follows the contact surface and fades halfway at the surveyed edge', () => {
    const mesh = terrain();
    const { position, sandMask } = mesh.attributes;
    let crossings = 0;
    let maxOffset = 0;
    let maxGap = 0;
    for (let i = 1; i < position.count; i++) {
        const z = position.getZ(i);
        if (z < -30 || z > -2) continue;
        const x = position.getX(i);
        const a = sandMask.getX(i - 1),
            b = sandMask.getX(i);
        if (b === 1) maxGap = Math.max(maxGap, Math.abs(position.getY(i) - ground(x, z)));
        if (a >= 0.5 && b < 0.5) {
            const midpoint = x - ((x - position.getX(i - 1)) * (0.5 - b)) / (a - b);
            maxOffset = Math.max(maxOffset, Math.abs(midpoint - grassEdge(z)));
            crossings++;
        }
    }
    mesh.dispose();
    expect(crossings).toBeGreaterThan(65);
    expect(maxOffset).toBeLessThan(0.04);
    expect(maxGap).toBeLessThan(0.001);
});

test('the dry shelf stays low across the landing and leaves the deck step at 4 cm', () => {
    for (let row = -180; row <= -130; row++) {
        const z = row / 10;
        for (let i = 50; i <= 70; i++) {
            const x = shore(z) + i / 10;
            expect(passable(x, z)).toBe(true);
            expect(ground(x, z)).toBeLessThan(0.84);
            expect(Math.abs(ground(x, z) - ground(x - 0.1, z))).toBeLessThan(0.009);
        }
    }
    expect(surface(pier.entry, pier.z) - surface(pier.entry + 0.01, pier.z)).toBeCloseTo(0.04, 5);
});

test('Ray can cross the new sand in both directions and use the pier without clipping its ropes', () => {
    const ray = new Companion();
    for (const target of [[-2, -11], [-4, -22], 'dock', [-2, -16], [-3, -9]]) {
        const [x, z] = goalPoint(target);
        expect(walkingTarget(x, z)).toEqual([x, z]);
        expect(ray.go(target)).toBe(true);
        for (let frame = 0; frame < 900 && ray.goal; frame++) {
            const y = surface(ray.x, ray.z);
            ray.step(1 / 60);
            expect(passable(ray.x, ray.z)).toBe(true);
            expect(Math.abs(y - surface(ray.x, ray.z))).toBeLessThan(0.06);
        }
        expect(ray.goal).toBeNull();
        expect(Math.hypot(ray.x - x, ray.z - z)).toBeLessThan(0.02);
    }
});
