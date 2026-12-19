/* eslint-env jest */
import { Companion, passable } from './motion';
import { beachEntry, inBay, ladderApproach, ladderDuration, shallows, waterCrossing } from './swim';
import { ground, shore } from '../world/land';
import { lowTarget, pier, ladder } from '../world/pier';
import { waterLevel } from '../world/tide';
import { berth } from './navigation';
import { Footfalls } from './footfalls';

function run(ray, seconds, hz = 90) {
    for (let i = 0; i < seconds * hz; i++) ray.step(1 / hz);
}
function arrive(ray, hz = 60) {
    for (let i = 0; i < 90 * hz && (ray.goal || ray.swim.climbing); i++) ray.step(1 / hz);
    expect(ray.goal).toBeNull();
    expect(ray.swim.climbing).toBe(false);
}
function walkIntoSea(ray, hz = 60) {
    expect(ray.go('shallows')).toBe(true);
    arrive(ray, hz);
    expect(ray.swim.action(ray)).toBeNull();
    ray.stick.x = -1;
    run(ray, 1, hz);
    expect(ray.swim.action(ray)).toBe('wade');
    run(ray, 3, hz);
    expect(ray.swim.afloat).toBe(true);
    ray.stick.x = 0;
    run(ray, 1, hz);
    return ray;
}
const swim = (hz = 60) => walkIntoSea(new Companion(), hz);

test('a stroke stays in world space through a turn, then its bounded slot is reused', () => {
    const ray = swim();
    const { swim: stroke } = ray;
    const size = stroke.ripples.length;
    stroke.splash(ray, .5, .2, .9);
    const i = stroke.ripples.findIndex(hit => hit.w === .9);
    const point = stroke.ripples[i].clone(), direction = stroke.axes[i].clone();
    ray.yaw += Math.PI / 2;
    ray.x -= 1;
    ray.step(.01);
    expect(stroke.ripples[i]).toEqual(point);
    expect(stroke.axes[i]).toEqual(direction);
    run(ray, 10);
    expect(stroke.ripples.length).toBe(size);
    expect(stroke.ripples[i].z).toBeGreaterThan(point.z);
});

test.each([10, 90])('continuous stick input starts swimming, then float and walk back at %i Hz', hz => {
    const ray = swim(hz);
    const { x, z } = ray;
    expect(ray.jump()).toBe(false);
    for (let i = 0; i < 8 * hz; i++) {
        ray.step(1 / hz);
        expect(ray.y - waterLevel(x, z, ray.swim.time)).toBeGreaterThan(-.81);
        expect(ray.y - waterLevel(x, z, ray.swim.time)).toBeLessThan(-.6);
    }
    expect([ray.x, ray.z]).toEqual([x, z]);
    ray.stick.x = 1;
    run(ray, 4.7, hz);
    expect(ray.swim.active).toBe(false);
    expect(ray.swim.wet).toBeGreaterThan(0);
    expect(ray.y).toBeGreaterThan(0);
    expect(passable(ray.x, ray.z)).toBe(true);
    expect(ray.speed).toBeGreaterThan(2.6);
});
test('swells cannot cycle flotation on a fixed bed, transition needs a sustained threshold', () => {
    const ray = new Companion();
    ray.z = -10;
    ray.x = shore(ray.z) - 8;
    ray.swim.active = true;
    ray.swim.depth = 1;
    run(ray, .24);
    expect(ray.swim.afloat).toBe(false);
    run(ray, .03);
    expect(ray.swim.afloat).toBe(true);
    while (ground(ray.x, ray.z) < -.665) ray.x += .005;
    run(ray, 35);
    expect(ray.swim.afloat).toBe(true);
    ray.x = shore(ray.z) - 1.9;
    run(ray, .24);
    expect(ray.swim.afloat).toBe(true);
    run(ray, .6);
    expect(ray.swim.afloat).toBe(false);
    while (ground(ray.x, ray.z) > -.635) ray.x -= .005;
    run(ray, 35);
    expect(ray.swim.afloat).toBe(false);
});
test('manual keyboard input takes over a route at the beach and swims without another action', () => {
    const ray = new Companion();
    expect(ray.selectWater([-26, -5])).toBe(true);
    for (let i = 0; i < 1500 && ground(ray.x, ray.z) > -.03; i++) ray.step(1 / 60);
    expect(ray.goal).not.toBeNull();
    expect(ray.swim.active).toBe(false);
    expect(ray.swim.action(ray)).toBeNull();
    ray.keys.add('KeyA');
    run(ray, 5);
    expect(ray.goal).toBeNull();
    expect(ray.swim.afloat).toBe(true);
    ray.keys.clear();
    run(ray, 1);
    expect(ray.speed).toBe(0);
    expect(ray.go('shallows')).toBe(true);
    arrive(ray);
    expect(ray.swim.active).toBe(false);
    expect(ray.swim.action(ray)).toBeNull();
});
test('one water destination walks and swims, one dry destination swims and walks', () => {
    const ray = new Companion();
    const target = [-19, -7];
    expect(ray.selectWater(target)).toBe(true);
    expect(ray.goal).toEqual(target);
    expect(ray.path.at(-1)).toEqual(target);
    arrive(ray);
    expect(ray.swim.afloat).toBe(true);
    expect([ray.x, ray.z]).toEqual(target);
    expect(ray.go([0, 0])).toBe(true);
    arrive(ray);
    expect(ray.swim.active).toBe(false);
    expect(Math.hypot(ray.x, ray.z)).toBeLessThan(.02);
});
test('transfer can be cancelled or replaced on land without a stale water leg', () => {
    const ray = new Companion();
    ray.selectWater([-20, -8]);
    run(ray, .5);
    ray.go('dock');
    arrive(ray);
    expect(ray.swim.active).toBe(false);
    expect(ray.y).toBeCloseTo(.4);
    expect(ray.descend()).toBe(true);
    expect(ray.descend()).toBe(false);
    run(ray, 1);
    expect(ray.swim.descending).toBe(true);
    expect(ray.jump()).toBe(false);
    ray.reset();
    expect(ray.swim.active).toBe(false);
    expect(ray.goal).toBeNull();
});
test('pier to water and back uses the ladder both ways and continues to the selected spot', () => {
    const ray = new Companion();
    ray.boatAsset = 'ready';
    ray.go('dock');
    arrive(ray);
    for (const [down, point] of [[true, [-21, -6]], [false, [-19.5, -19]]]) {
        expect(down ? ray.selectWater(point) : ray.go(point)).toBe(true);
        let steps = 0;
        for (let i = 0; i < 500 && ray.goal; i++) {
            const before = { x: ray.x, y: ray.y, z: ray.z };
            ray.step(.05);
            if (ray.swim.climbing) {
                expect(ray.swim.descending).toBe(down);
                expect(ray.trial.action(ray)).toBeNull();
                expect(Math.hypot(ray.x - before.x, ray.y - before.y, ray.z - before.z)).toBeLessThan(.25);
                if (ray.swim.boot(1).swing > .5) steps++;
            }
        }
        expect(steps).toBeGreaterThan(6);
        expect(ray.goal).toBeNull();
        expect(Math.hypot(ray.x - point[0], ray.z - point[1])).toBeLessThan(.02);
        expect(ray.swim.active).toBe(down);
    }
});
test('water route around the jetty, ladder lock, alternating rungs and dry land control', () => {
    const ray = swim();
    ray.boatAsset = 'ready';
    for (const target of [[-14, -29], ladderApproach]) {
        expect(ray.selectWater(target)).toBe(true);
        for (let i = 0; i < 700 && ray.goal; i++) {
            ray.step(.1);
            expect(inBay(ray.x, ray.z)).toBe(true);
            expect(ray.trial.action(ray)).toBeNull();
        }
        expect(ray.goal).toBeNull();
    }
    expect(ray.swim.action(ray)).toBe('climb');
    ray.keys.add('KeyW');
    expect(ray.swim.grab(ray)).toBe(true);
    expect(ray.swim.grab(ray)).toBe(false);
    expect(ray.jump()).toBe(false);
    expect(ray.go('studio')).toBe(false);
    expect(ray.keys.size).toBe(0);
    run(ray, .26 * ladderDuration);
    expect(ray.swim.boot(1).y).toBeGreaterThan(ray.swim.boot(-1).y);
    expect(ray.swim.grip).toBe(1);
    run(ray, .135 * ladderDuration);
    expect(ray.swim.boot(-1).y).toBeGreaterThan(ray.swim.boot(1).y);
    ray.stick.y = 1;
    run(ray, .64 * ladderDuration);
    expect(ray.swim.active).toBe(false);
    expect([ray.x, ray.z]).toEqual(lowTarget);
    expect(ray.y).toBeCloseTo(pier.low);
    expect(ray.stick.y).toBe(0);
    expect(ray.trial.action(ray)).toBe('board');
    expect(ray.go('studio')).toBe(true);
    arrive(ray);
    expect(ray.near).toBe('work');
});
test('cross-mode destinations, interruption, reset and boat priority', () => {
    const ray = swim();
    expect(ray.go('studio')).toBe(true);
    ray.keys.add('KeyA');
    run(ray, .5);
    expect(ray.goal).toBeNull();
    expect(ray.go('studio')).toBe(true);
    arrive(ray);
    expect(ray.near).toBe('work');
    walkIntoSea(ray);
    expect(ray.go('dock')).toBe(true);
    for (let i = 0; i < 1200 && !ray.swim.climbing; i++) ray.step(1/60);
    expect(ray.swim.climbing).toBe(true);
    ray.reset();
    expect([ray.x, ray.z, ray.swim.wet]).toEqual([0, 0, 0]);
    ray.boatAsset = 'ready';
    ray.go('dock');
    arrive(ray);
    ray.trial.use(ray);
    ray.keys.add('KeyW');
    run(ray, 9);
    expect(ray.trial.mode).toBe('helm');
    expect(ray.swim.action(ray)).toBeNull();
    expect(ray.swim.active).toBe(false);
    expect(ray.swim.grab(ray)).toBe(false);
    expect(ray.keys.size).toBe(0);
});
test('open water beyond the old limits keeps piles, hull and shore out of swim routes', () => {
    for (const point of [[-12,pier.z], [pier.x,pier.north], [berth.x,berth.z],
        [ladder.x,ladder.z], [0,0]]) expect(inBay(...point)).toBe(false);
    for (const point of [[-38,-60], [-41,0], [-43,19], [-58,-108]]) expect(inBay(...point)).toBe(true);
    expect(waterCrossing(-12,-21,-12,-11)).toBe(false);
    expect(waterCrossing(-22,-23.5,-23.5,-23)).toBe(false);
    expect(inBay(...shallows)).toBe(true);
    for (let z = -102; z <= 40; z += .5) {
        const point = beachEntry(-35, z);
        expect(passable(...point) && inBay(...point)).toBe(true);
    }
});
test('a tap beyond the lighthouse follows a beach entry and can return to the tower', () => {
    const ray = new Companion();
    const water = [-39, -64];
    expect(ray.selectWater(water)).toBe(true);
    arrive(ray);
    expect(ray.swim.active).toBe(true);
    expect(Math.hypot(ray.x - water[0], ray.z - water[1])).toBeLessThan(.02);
    expect(ray.go('lighthouse')).toBe(true);
    arrive(ray);
    expect(ray.swim.active).toBe(false);
    expect(ray.beacon.action(ray)).toBe('enter');
});
test('reduced motion follows the same waterline, then rail tops clear the hat through ascent', () => {
    const ray = swim();
    ray.swim.reduced = true;
    run(ray, 1);
    expect(ray.y - ray.swim.level).toBeCloseTo(-.658);
    ray.selectWater(ladderApproach);
    arrive(ray);
    ray.swim.grab(ray);
    for (let i = 0; i <= ladderDuration * 100 && ray.swim.climbing; i++) {
        ray.step(.01);
        if (ray.swim.progress > .14 && ray.swim.progress < .81) {
            expect(ray.swim.railTop).toBeLessThan(ray.y + 1.08);
            expect(ray.swim.railTop).toBeGreaterThanOrEqual(pier.low);
        }
    }
    expect(ray.swim.railTop).toBe(ladder.top);
    expect(ray.swim.active).toBe(false);
});
test('a swimmer leaves no submerged footsteps, then stamps wet prints on dry sand', () => {
    const ray = swim();
    const trail = new Footfalls();
    expect(trail.contact(ray, 1)).toBeNull();
    ray.go('shallows');
    arrive(ray);
    ray.x = shore(ray.z) + 3.3;
    expect(trail.contact(ray, 3)).toBe('dry');
    expect(trail.prints[0].wet).toBe(true);
    run(ray, 6);
    trail.contact(ray, 10);
    expect(trail.prints[1].wet).toBe(false);
});
