/* eslint-env jest */
import { displays, exhibits } from '../world/studioPlan';
import { TapPair } from './taps';
import { nearby, clearance, passable, Companion, walkingTarget, dockLimits } from './motion';
import { roomCamera } from './roomCamera';
import { studio, pier, onPier, surface } from '../world/land';

test('Ray can navigate to either landmark and back from the other', () => {
    const ray = new Companion();
    for (const name of ['dock', 'studio', 'dock']) {
        expect(ray.go(name)).toBe(true);
        for (let i = 0; i < 1200 && ray.goal; i++) {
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
    ray.z = -21;
    ray.keys.add('KeyW');
    run(ray, 5);
    expect(ray.boundaryHits).toBe(1);
    expect(clearance(ray.x, ray.z)).toBeGreaterThanOrEqual(0);
    expect(ray.z).toBeLessThan(-28);
    expect(ray.speed).toBe(0);
    ray.keys.clear();
    ray.keys.add('KeyS');
    run(ray, 1);
    expect(ray.z).toBeGreaterThan(-27);
    ray.keys.clear();
    ray.keys.add('KeyW');
    run(ray, 3);
    expect(ray.boundaryHits).toBe(2);
    expect(ray.go('studio')).toBe(true);
    expect(ray.path.every(([x, z]) => clearance(x, z) >= 0)).toBe(true);
});
test('unfinished areas are sealed, ordinary contacts do not raise an exploration reminder', () => {
    for (const [x, z] of [
        [19, -30],
        [8, -50],
        [-26, -60],
        [23, -8],
        [0, 11],
    ])
        expect(passable(x, z)).toBe(false);
    const ray = new Companion();
    ray.x = 11.9;
    ray.z = -12;
    ray.keys.add('KeyW');
    run(ray, 5);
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
    for (const point of [[1.6, -6.8], tip, [-5.7, -12], [10, -13], [1, -20], [0, 0]]) {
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
    expect(walkingTarget(1, -33)).toBeNull();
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
test('indoor orbit stays under the ceiling and behind the solid parts of the wall', () => {
    for (const pitch of [0.18, 0.46, 0.96, 1.36]) {
        for (let i = 0; i < 72; i++) {
            const yaw = (i * Math.PI) / 36;
            const boom = roomCamera(studio.x - 1.92, studio.z + 0.2, yaw, pitch, 11);
            expect(boom.height).toBeLessThan(2.3);
            expect(boom.radius).toBeGreaterThan(0);
            expect(Math.abs(-1.92 + Math.sin(yaw) * boom.radius)).toBeLessThan(4.85);
            if (0.2 + Math.cos(yaw) * boom.radius >= 3.4) {
                // A camera outside the room must have passed through the open centre bay.
                expect(Math.abs(-1.92 + (3.34 - 0.2) * Math.tan(yaw))).toBeLessThan(1.01);
            }
        }
    }
    expect(roomCamera(0, 0, 0, 0.4, 5)).toBeNull();
});

test('prompts appear only within reach of the door or an exhibit and never on the pier', () => {
    const local = (x, z) => nearby(studio.x + x, studio.z + z);
    expect(local(0, 7.2)).toBeNull();
    expect(local(0, 5.58)).toBe('studio');
    expect(local(0, 2.45)).toBeNull();
    expect(local(0, 0.54)).toBe('work');
    expect(local(-2.18, 0.57)).toBe('scan');
    expect(local(1.93, 0.18)).toBe('robot');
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

test('shelf and flower boxes keep the camera and Ray clear without blocking the room', () => {
    const x = studio.x - 2.48,
        z = studio.z - 1.66;
    expect(passable(x, z)).toBe(true);
    expect(passable(studio.x - 4.05, z)).toBe(false);
    expect(passable(studio.x + 3.54, studio.z + 6.04)).toBe(false);
    expect(roomCamera(x, z, -Math.PI / 2, 0.27, 5).radius).toBeLessThan(1.89);
});
