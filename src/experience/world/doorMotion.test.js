/* eslint-env jest */
import { DoorMotion } from './doorMotion';
import { layout } from './studioPlan';
import { studio } from './land';
import { Companion } from '../player/motion';

const { front, door, west, sideDoor } = layout;
const main = [door, front];
const sea = [west, sideDoor];
const hall = [4, 0];
const lounge = [-5.92, -6.95];

function settle(motion, point, time = 2) {
    let value;
    for (let i = 0; i < Math.ceil(time * 60); i++) value = motion.step(...point, 1 / 60);
    return value;
}

test('each pair starts closed and responds only to Ray near that opening', () => {
    const entry = new DoorMotion('entry');
    const terrace = new DoorMotion('terrace');
    for (const point of [hall, lounge, [-2.55, -8.01], [-1.22, 8.33]]) {
        expect(settle(entry, point)).toBe(0);
        expect(settle(terrace, point)).toBe(0);
    }
    expect(settle(entry, main)).toBe(1);
    expect(settle(terrace, main)).toBe(0);
    expect(settle(entry, sea)).toBe(0);
    expect(settle(terrace, sea)).toBe(1);
    expect(settle(terrace, lounge)).toBe(0);
});

test.each(['entry', 'terrace'])('%s holds for a pause or reversal and closes after exit', (name) => {
    const motion = new DoorMotion(name);
    const point = name === 'entry' ? main : sea;
    const approach = name === 'entry' ? [door, front + 3.3] : [west + 2.65, sideDoor];
    const starting = motion.step(...approach, 0.05);
    expect(starting).toBeGreaterThan(0);
    expect(starting).toBeLessThan(1);
    expect(settle(motion, point, 4)).toBe(1);
    expect(settle(motion, hall, 0.5)).toBe(1);
    const closing = settle(motion, hall, 0.4);
    expect(closing).toBeLessThan(1);
    expect(motion.step(...approach, 0.05)).toBeGreaterThan(closing);
    expect(settle(motion, hall)).toBe(0);
});

test.each([10, 30, 60])('both routes clear at full speed from either side at %i fps', (fps) => {
    for (const sign of [-1, 1]) {
        const frontDoor = new DoorMotion('entry');
        const side = new DoorMotion('terrace');
        for (let d = 5; d >= -0.63; d -= 4.4 / fps) {
            const a = frontDoor.step(door, front + 0.167 + sign * d, 1 / fps);
            const b = side.step(west + (sign < 0 ? -1.26 : 0) + sign * d, sideDoor, 1 / fps);
            if (d < 0.82) {
                expect(a).toBe(1);
                expect(b).toBe(1);
            }
        }
    }
});

test('actual navigation from the steps to the sea and back crosses both open pairs', () => {
    const ray = new Companion();
    const entry = new DoorMotion('entry');
    const terrace = new DoorMotion('terrace');
    const steps = [door, front + 3.1];
    ray.x = studio.x + steps[0];
    ray.z = studio.z + steps[1];
    for (const goal of [hall, [-6.1, sideDoor], hall, steps]) {
        expect(ray.go([studio.x + goal[0], studio.z + goal[1]])).toBe(true);
        let crossed = false;
        for (let i = 0; i < 600 && ray.goal; i++) {
            ray.step(1 / 60);
            const u = ray.x - studio.x;
            const v = ray.z - studio.z;
            const a = entry.step(u, v, 1 / 60);
            const b = terrace.step(u, v, 1 / 60);
            if (Math.abs(v - front) < 0.45 && Math.abs(u - door) < 1.8) {
                expect(a).toBe(1);
                crossed = true;
            }
            if (Math.abs(u - west) < 0.45 && Math.abs(v - sideDoor) < 1.2) {
                expect(b).toBe(1);
                crossed = true;
            }
        }
        expect(crossed).toBe(true);
        expect(ray.goal).toBeNull();
    }
});
