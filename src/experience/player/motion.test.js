/* eslint-env jest */
import { clearance, passable, Rover } from './motion';

test('Ray can navigate to either landmark and back from the other', () => {
    const car = new Rover();
    for (const name of ['dock', 'studio', 'dock']) {
        expect(car.go(name)).toBe(true);
        for (let i = 0; i < 1200 && car.goal; i++) {
            car.step(1 / 60);
            expect(passable(car.x, car.z)).toBe(true);
        }
        expect(car.goal).toBeNull();
        expect(car.near).toEqual(name);
    }
});
test('manual input cancels navigation, water and walls stop the car', () => {
    const car = new Rover();
    car.go('studio');
    car.keys.add('KeyW');
    car.yaw = Math.PI / 2;
    for (let i = 0; i < 210; i++) car.step(1 / 60);
    expect(car.goal).toBeNull();
    expect(car.x).toBeLessThan(-2);
    expect(car.x).toBeGreaterThan(-10);
    expect(car.speed).toBe(0);
    car.reset();
    car.x = 12.8;
    car.z = -12;
    car.keys.add('KeyW');
    for (let i = 0; i < 180; i++) car.step(1 / 60);
    expect(car.z).toBeGreaterThan(-15.6);
    expect(car.speed).toBe(0);
    car.keys.clear();
    car.keys.add('KeyS');
    car.step(0.016);
    expect(car.speed).toBeLessThan(0);
});

const run = (car, seconds) => {
    for (let i = 0; i < seconds * 90; i++) car.step(1 / 90);
};
test('steer progressively, hold a heading at rest and brake faster with Space', () => {
    const car = new Rover();
    car.keys.add('KeyD');
    run(car, 0.5);
    expect(car.yaw).toBe(0);
    expect(car.steering).toBeLessThan(-0.4);
    car.keys.add('KeyW');
    run(car, 0.4);
    expect(car.x).toBeGreaterThan(0);
    expect(car.yaw).toBeLessThan(0);
    car.reset();
    car.keys.add('KeyW');
    run(car, 0.6);
    const speed = car.speed;
    car.keys.clear();
    run(car, 0.15);
    const coasting = car.speed;
    car.speed = speed;
    car.keys.add('Space');
    run(car, 0.15);
    expect(car.speed).toBeLessThan(coasting);
    run(car, 0.4);
    expect(car.speed).toBe(0);
});
test('northern road stops once per encounter and reversing lets Ray leave', () => {
    const car = new Rover();
    car.z = -21;
    car.keys.add('KeyW');
    run(car, 5);
    expect(car.boundaryHits).toBe(1);
    expect(clearance(car.x, car.z)).toBeGreaterThanOrEqual(0);
    expect(car.z).toBeLessThan(-28);
    expect(car.speed).toBe(0);
    car.keys.clear();
    car.keys.add('KeyS');
    run(car, 1);
    expect(car.z).toBeGreaterThan(-27);
    car.keys.clear();
    car.keys.add('KeyW');
    run(car, 3);
    expect(car.boundaryHits).toBe(2);
    expect(car.go('studio')).toBe(true);
    expect(car.path.every(([x, z]) => clearance(x, z) >= 0)).toBe(true);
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
    const car = new Rover();
    car.x = 11.9;
    car.z = -12;
    car.keys.add('KeyW');
    run(car, 2);
    expect(car.speed).toBe(0);
    expect(car.boundaryHits).toBe(0);
    car.reset();
    car.keys.add('KeyS');
    run(car, 5);
    expect(car.boundaryHits).toBe(1);
    expect(car.z).toBeLessThanOrEqual(10);
});
