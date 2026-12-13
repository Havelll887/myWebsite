/* eslint-env jest */
import { displays, exhibits } from '../world/studioPlan';
import { TapPair } from './taps';
import { nearby, clearance, passable, Companion, walkingTarget, dockLimits } from './motion';
import { roomCamera } from './roomCamera';
import {
    ground,
    garden,
    isLawn,
    onBoards,
    paths,
    studioShell,
    trees,
    stones,
    workshop,
    studio,
    pier,
    onPier,
    surface,
} from '../world/land';

test('Ray can navigate to either landmark and back from the other', () => {
    const ray = new Companion();
    for (const name of ['dock', 'studio', 'dock']) {
        expect(ray.go(name)).toBe(true);
        for (let i = 0; i < 1800 && ray.goal; i++) {
            ray.step(1 / 60);
            expect(passable(ray.x, ray.z)).toBe(true);
        }
        expect(ray.goal).toBeNull();
        expect(ray.near).toEqual(name === 'dock' ? null : 'work');
    }
});
test('manual input cancels navigation, water and walls stop Ray', () => {
    const ray = new Companion();
    ray.go('studio');
    ray.keys.add('KeyW');
    ray.viewYaw = Math.PI / 2;
    for (let i = 0; i < 210; i++) ray.step(1 / 60);
    expect(ray.goal).toBeNull();
    expect(ray.x).toBeLessThan(-2);
    expect(ray.x).toBeGreaterThan(-10);
    expect(ray.speed).toBe(0);
    ray.reset();
    ray.x = 12.8;
    ray.z = -12;
    ray.keys.add('KeyW');
    for (let i = 0; i < 180; i++) ray.step(1 / 60);
    expect(ray.z).toBeGreaterThan(-15.6);
    expect(ray.speed).toBe(0);
    ray.keys.clear();
    ray.keys.add('KeyS');
    const prev = ray.z;
    ray.step(0.016);
    expect(ray.z).toBeGreaterThan(prev);
});

const run = (ray, seconds) => {
    for (let i = 0; i < seconds * 90; i++) ray.step(1 / 90);
};
test('movement follows the selected view, diagonal speed stays bounded and Space stops quickly', () => {
    const ray = new Companion();
    ray.keys.add('KeyD');
    run(ray, 0.5);
    expect(ray.z).toBeCloseTo(0);
    expect(ray.x).toBeGreaterThan(1);
    ray.keys.add('KeyW');
    run(ray, 0.5);
    expect(ray.z).toBeLessThan(-1);
    expect(ray.speed).toBeLessThanOrEqual(4.4);
    ray.reset();
    ray.keys.add('KeyW');
    run(ray, 0.6);
    const speed = ray.speed;
    ray.keys.clear();
    run(ray, 0.1);
    const coasting = ray.speed;
    ray.speed = speed;
    ray.keys.add('Space');
    run(ray, 0.1);
    expect(ray.speed).toBeLessThan(coasting);
    run(ray, 0.4);
    expect(ray.speed).toBe(0);
});
test('northern road stops once per encounter and reversing lets Ray leave', () => {
    const ray = new Companion();
    ray.x = 35.6;
    ray.z = -37;
    ray.keys.add('KeyW');
    run(ray, 5);
    expect(ray.boundaryHits).toBe(1);
    expect(clearance(ray.x, ray.z)).toBeGreaterThanOrEqual(0);
    expect(ray.z).toBeLessThan(-47.6);
    expect(ray.speed).toBe(0);
    ray.keys.clear();
    ray.keys.add('KeyS');
    run(ray, 1);
    expect(ray.z).toBeGreaterThan(-45);
    ray.keys.clear();
    ray.keys.add('KeyW');
    run(ray, 3);
    expect(ray.boundaryHits).toBe(2);
    expect(ray.go('studio')).toBe(true);
    expect(ray.path.every(([x, z]) => clearance(x, z) >= 0)).toBe(true);
});
test('unfinished areas are sealed, ordinary contacts do not raise an exploration reminder', () => {
    for (const [x, z] of [
        [workshop.x, workshop.z],
        [8, -50],
        [-26, -60],
        [38, -8],
        [0, 11],
    ])
        expect(passable(x, z)).toBe(false);
    const ray = new Companion();
    ray.x = 15.9;
    ray.z = -12;
    ray.keys.add('KeyW');
    run(ray, 6);
    expect(ray.z).toBeLessThan(-20);
    expect(ray.speed).toBe(0);
    expect(ray.boundaryHits).toBe(0);
    ray.reset();
    ray.keys.add('KeyS');
    run(ray, 5);
    expect(ray.boundaryHits).toBe(1);
    expect(ray.z).toBeLessThanOrEqual(10);
});

test('rotating near a rail or the end of the dock keeps the entire footprint on the planks', () => {
    expect(passable(-17.46, pier.z)).toBe(false);
    expect(passable(-15, pier.z + 0.57)).toBe(false);
    for (const side of [-1, 1]) {
        const z = pier.z + side * dockLimits.halfLane;
        for (let i = 0; i < 72; i++) {
            const angle = (i * Math.PI) / 36;
            for (const dx of [-0.54, 0.54])
                for (const dz of [-0.474, 0.474]) {
                    const x = dockLimits.end + Math.cos(angle) * dx + Math.sin(angle) * dz;
                    const contactZ = z - Math.sin(angle) * dx + Math.cos(angle) * dz;
                    expect(onPier(x, contactZ)).toBe(true);
                    expect(surface(x, contactZ)).toBeCloseTo(pier.deck);
                }
        }
    }
});
test('sustained movement at the end, along either edge, and reverse cannot push Ray into the water', () => {
    for (const yaw of [Math.PI / 2, -Math.PI / 2, 0, Math.PI, 1.22, 1.97]) {
        const ray = new Companion();
        ray.x = -15;
        ray.z = pier.z;
        ray.viewYaw = yaw;
        ray.keys.add(yaw < 0 ? 'KeyS' : 'KeyW');
        run(ray, 4);
        expect(ray.x).toBeGreaterThanOrEqual(dockLimits.end);
        expect(Math.abs(ray.z - pier.z)).toBeLessThanOrEqual(dockLimits.halfLane);
        expect(ray.speed).toBe(0);
    }
});
test('custom navigation reaches a clicked point, changes route, and can exit a tight pier', () => {
    const ray = new Companion();
    const tip = walkingTarget(pier.end + 0.02, pier.z + 0.96);
    expect(tip).toEqual([dockLimits.end, pier.z]);
    for (const point of [[1.6, -6.8], tip, [-5.7, -12], [9, -12], [1, -20], [0, 0]]) {
        expect(ray.go(point)).toBe(true);
        for (let i = 0; i < 1500 && ray.goal; i++) {
            ray.step(1 / 60);
            expect(passable(ray.x, ray.z)).toBe(true);
        }
        expect(ray.goal).toBeNull();
        expect(Math.hypot(ray.x - point[0], ray.z - point[1])).toBeLessThan(0.02);
    }
    ray.go([1, -9]);
    run(ray, 0.45);
    ray.go([0, 3]);
    run(ray, 4);
    expect(ray.z).toBeCloseTo(3, 1);
    expect(ray.go([-15, -7])).toBe(false);
    expect(walkingTarget(1, -40)).toEqual([1, -40]);
    expect(walkingTarget(1, -48)).toBeNull();
});
test('navigation needs two close taps of the same kind and consumes the pair', () => {
    const taps = new TapPair();
    const tap = (timeStamp, clientX = 1, pointerType = 'mouse') =>
        taps.confirm({ timeStamp, clientX, clientY: 1, pointerType });
    expect(tap(10)).toBe(false);
    expect(tap(590)).toBe(false);
    expect(tap(640, 24)).toBe(false);
    expect(tap(760, 22)).toBe(true);
    expect(tap(780, 22)).toBe(false);
    expect(tap(850, 22, 'touch')).toBe(false);
    expect(tap(1260, 41, 'touch')).toBe(true);
    expect(tap(1300)).toBe(false);
    taps.clear();
    expect(tap(1420)).toBe(false);
});
test('joystick and keyboard move in the same world direction after rotating the view', () => {
    const touch = new Companion(),
        keys = new Companion();
    touch.viewYaw = keys.viewYaw = 1.62;
    touch.stick = { x: -1, y: 0 };
    keys.keys.add('KeyA');
    run(touch, 0.38);
    run(keys, 0.38);
    expect(touch.x).toBeCloseTo(keys.x);
    expect(touch.z).toBeCloseTo(keys.z);
    expect(touch.z).toBeGreaterThan(0.5);
    expect(touch.viewYaw).toBe(1.62);
});

test('the steps, door, computer and displays form a walkable route in both directions', () => {
    const ray = new Companion();
    let climbed = false;
    for (const goal of ['studio', 'scan', 'robot', 'work', 'mail', 'dock']) {
        expect(ray.go(goal)).toBe(true);
        for (let i = 0; i < 1800 && ray.goal; i++) {
            const y = surface(ray.x, ray.z);
            ray.step(1 / 60);
            expect(passable(ray.x, ray.z)).toBe(true);
            const here = surface(ray.x, ray.z);
            if (here > studio.floor + 0.05 && here < studio.floor + 0.3) climbed = true;
            expect(Math.abs(here - y)).toBeLessThan(0.115);
        }
        expect(ray.goal).toBeNull();
        expect(ray.near).toBe(goal === 'dock' ? null : goal === 'studio' ? 'work' : goal);
    }
    expect(climbed).toBe(true);
});
test('indoor orbit respects three roof heights and the real wall openings', () => {
    for (const [u, v, cap] of [
        [4, -2.5, 3.67],
        [-6, -1.5, 2.2],
        [14, -1, 2.61],
    ]) {
        for (const pitch of [0.18, 0.46, 0.96, 1.36])
            for (let i = 0; i < 72; i++) {
                const yaw = (i * Math.PI) / 36,
                    x = studio.x + u,
                    z = studio.z + v;
                const boom = roomCamera(x, z, yaw, pitch, 11);
                expect(boom.height).toBeLessThanOrEqual(cap + 0.001);
                expect(boom.radius).toBeGreaterThan(0);
                for (let r = 0.1; r <= boom.radius; r += 0.1) {
                    const a = x + Math.sin(yaw) * r,
                        b = z + Math.cos(yaw) * r;
                    if (studioShell.some((w) => Math.abs(a - w.x) < w.rx && Math.abs(b - w.z) < w.rz))
                        throw Error('camera behind wall');
                }
            }
    }
    expect(roomCamera(0, 0, 0, 0.4, 5)).toBeNull();
});

test('door, mail and exhibit prompts stay on the correct side of the glass', () => {
    const local = (u, v) => nearby(studio.x + u, studio.z + v);
    expect(local(4, 5.58)).toBe('studio');
    expect(local(-1.22, 9.55)).toBe('mail');
    expect(local(4, 0)).toBeNull();
    expect(local(-4.32, -7.55)).toBeNull();
    expect(local(-1.02, -6.8)).toBe('work');
    expect(local(0, 0.78)).toBe('robot');
    expect(local(-1.04, 0.94)).toBe('scan');
    expect(nearby(-15, pier.z)).toBeNull();
});

test('equipment blocks walking and low orbits, its new approach is walkable and selects just that station', () => {
    for (const id of exhibits) {
        const {
            x,
            z,
            approach: [u, v],
        } = displays[id];
        expect(passable(studio.x + x, studio.z + z)).toBe(false);
        expect(passable(studio.x + u, studio.z + v)).toBe(true);
        expect(nearby(studio.x + u, studio.z + v)).toBe(id);
        const boom = roomCamera(studio.x + u, studio.z + v, Math.atan2(x - u, z - v), 0.2, 5);
        expect(boom.radius).toBeLessThan(Math.hypot(x - u, z - v));
    }
});

test('T1 follows the accepted shell and keeps three times the original rear lawn clear', () => {
    const { proposal } = require('../../../docs/dawn-bay/terrain/site.js');
    expect(paths).toEqual(proposal.paths);
    expect(trees.slice(0, proposal.trees.length)).toEqual(proposal.trees);
    expect(stones.slice(0, proposal.rocks.length)).toEqual(proposal.rocks);
    expect([workshop.x, workshop.z]).toEqual(proposal.workshop);
    for (let x = 11.5; x <= 30.7; x += 0.05) expect(ground(x, -12.6)).toBeCloseTo(studio.floor, 5);
    for (let z = -32.2; z <= -13.81; z += 0.37)
        for (const x of [3.5, 3.74, 5.78, 8.3, 21, 30.7]) {
            expect(ground(x, z)).toBeCloseTo(proposal.grade(x), 5);
            expect(onBoards(x, z)).toBe(true);
            expect(surface(x, z)).toBeGreaterThanOrEqual(3.1099);
        }
    expect(ground(workshop.x, workshop.z)).toBeCloseTo(4.1);
    expect(passable(35, -18)).toBe(true);
    expect([garden.left, garden.back, garden.right, garden.front]).toEqual(proposal.garden);
    expect((garden.right - garden.left) * (garden.front - garden.back)).toBeCloseTo(3 * 27.2 * 4.8);
    expect(garden.back - (workshop.z + 3.4)).toBeCloseTo(4.7);
    for (let x = garden.left; x <= garden.right; x += 0.4)
        for (let z = garden.back; z < garden.front - 0.64; z += 0.4) {
            if (!isLawn(x, z) || Math.abs(ground(x, z) - proposal.grade(x)) > 0.001 || !passable(x, z))
                throw Error('garden obstruction ' + [x, z]);
        }
    expect(passable(23, -45.1)).toBe(true);
    expect(passable(9, -9)).toBe(true);
});

test('walk from the right-hand entry round the terrace and gardens without crossing glass, rails or risers', () => {
    const ray = new Companion();
    const go = (goal) => {
        expect(ray.go(goal)).toBe(true);
        for (let i = 0; i < 1800 && ray.goal; i++) {
            const y = surface(ray.x, ray.z);
            ray.step(1 / 60);
            if (!passable(ray.x, ray.z) || Math.abs(surface(ray.x, ray.z) - y) > 0.115)
                throw Error('bad crossing ' + [ray.x, ray.z]);
        }
        expect(ray.goal).toBeNull();
    };
    for (const goal of [
        [28.85, -12.45],
        [15.9, -24.2],
        [5.84, -24.2],
        [7.4, -16.02],
        [15.9, -15.23],
        [35, -20],
        [35, -44.3],
        [25.6, -45.8],
        [8.9, -45],
        [15.9, -34],
        [1, -20],
        'studio',
    ])
        go(goal);
    for (const [x, z] of [
        [8.3, -28],
        [8.3, -22.92],
        [3.73, -24.2],
        [11.5, -13.21],
        [30.7, -20],
        [23.5, -22.9],
        [5.98, -28.65],
        [5.94, -30.5],
        [4.94, -29.61],
    ])
        expect(passable(x, z)).toBe(false);
    for (const [x, z] of [
        [8.3, -24.2],
        [15.9, -16.2],
        [5.84, -24.2],
        [21.1, -13.1],
        [5.98, -16.8],
        [5.94, -18.65],
        [4.94, -17.76],
        [7.4, -28.65],
        [7.4, -16.8],
    ])
        expect(passable(x, z)).toBe(true);
});

test('the long boom retracts at the east and west garden trees without losing the open view', () => {
    const east = roomCamera(22.4, -39.1, 1.96, 0.49, 9.25);
    expect(east.radius).toBeLessThan(7);
    expect(roomCamera(5.38, -40.42, -2.19, 0.437, 7.26).radius).toBeLessThan(4.2);
    expect(roomCamera(19, -39, Math.PI, 0.4, 8)).toBeNull();
});
