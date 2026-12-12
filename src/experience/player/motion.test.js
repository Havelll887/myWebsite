/* eslint-env jest */
import { passable, Rover } from './motion';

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
