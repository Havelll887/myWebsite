/* eslint-env jest */
import { BoxGeometry, Mesh, PerspectiveCamera, PlaneGeometry } from 'three';
import { articleBooks, articleShelf } from '../world/mapwall/articles';
import { displays, exhibits, gardenEntry, layout, reading } from '../world/studioPlan';
import { CabinDoors } from '../world/doorMotion';
import { TapPair } from './taps';
import { runSpeed, sprintSpeed } from './gait';
import { nearby, clearance, passable, Companion, walkingTarget, dockLimits } from './motion';
import { roomCamera } from './roomCamera';
import { pick } from './picking';
import {
    ground,
    garden,
    isLawn,
    ledges,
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
test('the clock can be reached from spawn and from the garden without blocking the door', () => {
    const ray = new Companion();
    const path = [studio.x + gardenEntry.center, studio.z - 15.5];
    for (const goal of ['clock', path, 'clock']) {
        expect(ray.go(goal)).toBe(true);
        for (let i = 0; i < 1800 && ray.goal; i++) {
            ray.step(1 / 60);
            expect(passable(ray.x, ray.z)).toBe(true);
        }
        expect(ray.goal).toBeNull();
        expect(ray.near).toBe(goal === 'clock' ? 'clock' : null);
    }
    expect(nearby(studio.x + gardenEntry.center, studio.z + layout.back)).toBeNull();
});
test('the article shelf is reachable and only prompts in front of the white books', () => {
    const ray = new Companion();
    expect(ray.go('articles')).toBe(true);
    for (let i = 0; i < 1800 && ray.goal; i++) ray.step(1 / 60);
    expect(ray.goal).toBeNull();
    expect(ray.near).toBe('articles');
    expect(nearby(studio.x + 3.5, studio.z - 8.32)).toBe('articles');
    expect(nearby(studio.x + 6.1, studio.z - 8.32)).toBeNull();
    expect(nearby(studio.x + articleShelf.x, studio.z + layout.back)).toBeNull();
});

test('a single invisible target covers all seven article spines without selecting adjacent shelves', () => {
    const { x, y, z, hitSize } = articleShelf;
    const shelf = new Mesh(new BoxGeometry(...hitSize));
    shelf.position.set(x, y, z);
    shelf.material.visible = false;
    shelf.userData.bayHit = 'articles';
    shelf.updateMatrixWorld();
    const camera = new PerspectiveCamera();
    const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) };
    camera.position.set(x + 1, y + 1, z + 4);
    const aim = (u, v, w) => {
        camera.lookAt(u, v, w);
        camera.updateMatrixWorld();
        return pick(shelf, camera, canvas, { clientX: 50, clientY: 50 });
    };
    for (const book of articleBooks) expect(aim(...book.anchor)).toBe('articles');
    expect(aim(x - 0.8, y, z)).toBeNull();
    expect(aim(x, y + 0.5, z)).toBeNull();
    shelf.geometry.dispose();
    shelf.material.dispose();
});

test('the book is reachable, with a prompt around the table but not in the aisle', () => {
    const ray = new Companion();
    const { x, z, rx, rz } = reading.table;
    expect(ray.go('book')).toBe(true);
    for (let i = 0; i < 1800 && ray.goal; i++) ray.step(1 / 60);
    expect(ray.goal).toBeNull();
    expect(ray.near).toBe('book');
    expect(nearby(studio.x + x - rx - .74, studio.z + z)).toBe('book');
    expect(nearby(studio.x + x - rx - .8, studio.z + z + rz + .8)).toBeNull();
    expect(nearby(studio.x + x, studio.z + z + rz + 1.12)).toBeNull();
});
test('manual input cancels navigation, rocks and walls stop Ray', () => {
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
test('movement follows the selected view, diagonal speed stays bounded and braking stops immediately', () => {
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
    ray.keys.clear();
    run(ray, 0.1);
    expect(ray.speed).toBeGreaterThan(0);
    ray.brake();
    expect(ray.speed).toBe(0);
    run(ray, 0.4);
    expect(ray.speed).toBe(0);
});
test('a sprint jump keeps launch speed in flight and resumes the stride on the lead foot', () => {
    const ray = new Companion();
    ray.keys.add('KeyW');
    ray.keys.add('ShiftLeft');
    run(ray, 0.6);
    expect(ray.speed).toBeCloseTo(sprintSpeed);
    ray.jump();
    run(ray, 0.09);
    expect(ray.airborne).toBe(true);
    const { steps, lead } = ray.gait;
    ray.keys.delete('ShiftLeft');
    run(ray, 0.4);
    expect(ray.speed).toBeCloseTo(sprintSpeed);
    expect(ray.gait.steps).toBe(steps);
    for (let i = 0; i < 60 && ray.airborne; i++) ray.step(1 / 90);
    expect(ray.airborne).toBe(false);
    expect(ray.gait.support).toBe(lead);
    run(ray, 0.3);
    expect(ray.speed).toBeCloseTo(runSpeed);
});

test('the outer stick range ramps into sprint but retains the pier speed limit', () => {
    const ray = new Companion();
    ray.stick = { x: 0, y: 1, sprint: 0.5 };
    run(ray, 0.6);
    expect(ray.speed).toBeCloseTo((sprintSpeed + runSpeed) / 2);
    ray.reset();
    ray.x = pier.x;
    ray.z = pier.z;
    ray.stick = { x: 1, y: 0, sprint: 1 };
    run(ray, 0.6);
    expect(ray.speed).toBeCloseTo(3.15);
});

test('reversing at a sprint brakes before the change of direction', () => {
    const ray = new Companion();
    ray.keys.add('KeyW');
    ray.keys.add('ShiftRight');
    run(ray, 0.6);
    const z = ray.z;
    ray.keys.delete('KeyW');
    ray.keys.add('KeyS');
    run(ray, 0.1);
    expect(ray.z).toBeLessThan(z);
    expect(ray.gait.drive).toBeLessThan(0);
    run(ray, 0.55);
    expect(ray.z).toBeGreaterThan(z);
    expect(ray.speed).toBeCloseTo(sprintSpeed);
});

test.each([30, 60, 90])('a sprint stop carries through two steps and settles at %i Hz', (hz) => {
    const ray = new Companion();
    ray.keys.add('KeyW');
    ray.keys.add('ShiftLeft');
    run(ray, 0.6);
    ray.keys.clear();
    const releaseZ = ray.z;
    const contacts = [];
    let afterBrace, maxFront = 0, maxRear = 0;
    let planted, stopped;
    const peaks = { brace: 0, tip: 0, nod: 0, settle: 0 };
    const frames = {};
    for (let i = 0; i < hz; i++) {
        ray.step(1 / hz);
        const pose = ray.gait.stopping;
        if (!ray.speed) {
            if (!stopped) stopped = [ray.x, ray.z];
            expect([ray.x, ray.z]).toEqual(stopped);
        }
        if (!pose) continue;
        if (!planted) planted = pose.side;
        expect(pose.side).toBe(planted);
        if (pose.plant === 1 && contacts[contacts.length - 1] !== ray.gait.support)
            contacts.push(ray.gait.support);
        if (i === Math.floor(hz * 0.26)) afterBrace = ray.z;
        maxFront = Math.max(maxFront, pose.frontLift);
        maxRear = Math.max(maxRear, pose.rearLift);
        expect(Math.min(pose.frontLift, pose.rearLift)).toBeLessThan(0.001);
        for (const key of Object.keys(peaks)) {
            if (pose[key] > peaks[key]) {
                peaks[key] = pose[key];
                frames[key] = i;
            }
        }
    }
    expect(Math.min(...Object.values(peaks))).toBeGreaterThan(0.9);
    expect(frames.brace).toBeLessThan(frames.tip);
    expect(frames.tip).toBeLessThan(frames.nod);
    expect(frames.nod).toBeLessThan(frames.settle);
    expect(contacts).toEqual([planted, -planted, planted]);
    expect(maxRear).toBeGreaterThan(maxFront);
    expect(maxFront).toBeGreaterThan(0.07);
    expect(afterBrace - ray.z).toBeGreaterThan(0.2);
    expect(releaseZ - ray.z).toBeLessThan(1.2);
    expect(ray.speed).toBe(0);
    expect(ray.gait.stopping).toBeUndefined();
});

test('a sprint stop respects the rock rim and can be interrupted before the second step', () => {
    const rock = ledges[0];
    const ray = new Companion();
    ray.x = rock.center[0];
    ray.z = rock.center[1] + rock.radius + 3.35;
    ray.keys.add('KeyW');
    ray.keys.add('ShiftLeft');
    run(ray, 0.55);
    expect(ray.speed).toBeCloseTo(sprintSpeed);
    ray.keys.clear();
    run(ray, 0.55);
    expect(passable(ray.x, ray.z)).toBe(true);
    expect(ray.speed).toBe(0);
    ray.reset();
    ray.keys.add('KeyW');
    ray.keys.add('ShiftLeft');
    run(ray, 0.6);
    ray.keys.clear();
    run(ray, 0.42);
    expect(ray.gait.stopping).toBeDefined();
    expect(ray.speed).toBeGreaterThan(0);
    ray.keys.add('KeyD');
    run(ray, 0.1);
    expect(ray.x).toBeGreaterThan(0);
    expect(ray.gait.stopping).toBeUndefined();
});

test('releasing sprint alone keeps running, and a new command interrupts recovery', () => {
    const ray = new Companion();
    ray.keys.add('KeyW');
    ray.keys.add('ShiftLeft');
    run(ray, 0.6);
    ray.keys.delete('ShiftLeft');
    run(ray, 0.15);
    expect(ray.gait.stopping).toBeUndefined();
    ray.keys.clear();
    run(ray, 0.25);
    expect(ray.gait.stopping).toBeDefined();
    ray.keys.add('KeyD');
    ray.step(1 / 90);
    expect(ray.speed).toBeGreaterThan(0);
    run(ray, 0.1);
    expect(ray.gait.stopping).toBeUndefined();
    run(ray, 0.4);
    ray.keys.clear();
    run(ray, 0.15);
    expect(ray.gait.stopping).toBeDefined();
    ray.jump();
    expect(ray.gait.stopping).toBeUndefined();
});

test.each([30, 60, 90])('jump at %i Hz has one apex, no double jump and a grounded recovery', (hz) => {
    const ray = new Companion();
    const y = ray.y;
    expect(ray.jump()).toBe(true);
    expect(ray.jump()).toBe(false);
    let peak = 0;
    let airborne = 0;
    for (let i = 0; i < hz; i++) {
        ray.step(1 / hz);
        peak = Math.max(peak, ray.y - y);
        if (ray.airborne) {
            airborne++;
            if (ray.verticalSpeed > 0) expect(ray.jump()).toBe(false);
            const t = airborne / hz;
            expect(ray.y - y).toBeCloseTo(Math.sqrt(2 * 9.81 * 0.78) * t - 4.905 * t * t, 5);
        }
    }
    expect(peak).toBeCloseTo(0.78, 2);
    expect(airborne / hz).toBeCloseTo(0.8, 1);
    expect(ray.landing).toBeGreaterThan(0);
    expect(ray.y).toBe(y);
    expect(ray.distance).toBe(0);
    expect(ray.jump()).toBe(true);
});
test('a running jump keeps momentum, suspends footsteps and respects the pier limits', () => {
    const ray = new Companion();
    ray.keys.add('KeyW');
    run(ray, 0.4);
    ray.jump();
    run(ray, 0.1);
    const { distance, z } = ray;
    ray.keys.clear();
    ray.keys.add('KeyS');
    run(ray, 0.3);
    expect(ray.z).toBeLessThan(z - 0.9);
    expect(ray.distance).toBe(distance);
    ray.reset();
    expect(ray.airborne).toBe(false);
    ray.x = dockLimits.end + 0.3;
    ray.z = pier.z;
    ray.stick.x = -1;
    ray.jump();
    run(ray, 1);
    expect(ray.x).toBeGreaterThanOrEqual(dockLimits.end);
    expect(ray.y).toBe(pier.deck);
});
test('jump takes over navigation and braking in the air still lands', () => {
    const ray = new Companion();
    expect(ray.go('studio')).toBe(true);
    run(ray, 0.55);
    expect(ray.speed).toBeGreaterThan(3);
    const z = ray.z;
    ray.jump();
    expect(ray.goal).toBeNull();
    run(ray, 0.3);
    expect(ray.z).toBeLessThan(z - 0.5);
    expect(ray.airborne).toBe(true);
    ray.brake();
    run(ray, 0.75);
    expect(ray.airborne).toBe(false);
    expect(ray.y).toBe(surface(ray.x, ray.z));
});
test('a late press queues one jump after contact, an early one expires in the air', () => {
    for (const late of [false, true]) {
        const ray = new Companion();
        ray.jump();
        run(ray, late ? 0.88 : 0.65);
        expect(ray.verticalSpeed).toBeLessThan(0);
        ray.jump();
        expect(ray.verticalSpeed).toBeLessThan(0);
        run(ray, 0.53);
        expect(ray.airborne).toBe(late);
    }
});
test('a run continues through push-off, flight and landing without releasing the movement key', () => {
    const ray = new Companion();
    ray.keys.add('KeyW');
    run(ray, 0.4);
    ray.jump();
    for (let i = 0; i < 95; i++) {
        const z = ray.z;
        ray.step(1 / 90);
        expect(z - ray.z).toBeCloseTo(4.4 / 90, 5);
    }
    expect(ray.airborne).toBe(false);
    expect(ray.keys.has('KeyW')).toBe(true);
});
test.each(ledges)('jump from rest facing the $rise m rim, even after releasing the stick', (rock) => {
    const ray = new Companion();
    ray.x = rock.center[0] + 0.45;
    ray.z = rock.center[1] + rock.radius + 0.59;
    ray.yaw = 0;
    ray.jump();
    run(ray, 1.2);
    expect(ray.y).toBe(rock.top);
    expect(ray.airborne).toBe(false);
    expect(ray.speed).toBe(0);
});
test.each(ledges)('an angled run lands inside the $rise m rim and braking keeps Ray on top', (rock) => {
    for (const offset of [-0.65, 0, 0.65]) {
        const ray = new Companion();
        ray.x = rock.center[0] + offset;
        ray.z = rock.center[1] + 2.45;
        ray.keys.add('KeyW');
        run(ray, 0.31);
        ray.jump();
        for (let i = 0; i < 120; i++) {
            ray.step(1 / 90);
            if (ray.landing > 0) ray.keys.clear();
        }
        expect(ray.y).toBe(rock.top);
        expect(ray.airborne).toBe(false);
    }
});
test.each(ledges)('an off-centre sprint jump reaches the $rise m crown', (rock) => {
    for (const offset of [-0.35, 0, 0.35]) {
        const ray = new Companion();
        ray.x = rock.center[0] + offset;
        ray.z = rock.center[1] + rock.radius + 4.5;
        ray.keys.add('KeyW');
        ray.keys.add('ShiftLeft');
        run(ray, 48 / 90);
        expect(ray.speed).toBeCloseTo(sprintSpeed);
        ray.jump();
        for (let i = 0; i < 120 && !ray.landing; i++) ray.step(1 / 90);
        ray.keys.clear();
        run(ray, 0.3);
        expect(ray.y).toBe(rock.top);
        expect(ray.airborne).toBe(false);
    }
});
test.each(ledges)('Ray can jump or pull up onto the $rise m rock, then navigate down', (rock) => {
    const [x, z] = rock.center;
    const ray = new Companion();
    ray.x = x - 1.8;
    ray.z = z;
    ray.stick.x = 1;
    run(ray, 1);
    expect(ray.x).toBeLessThan(x - rock.radius);
    expect(passable(ray.x, ray.z)).toBe(true);
    ray.jump();
    let climbed = false;
    for (let i = 0; i < 90; i++) {
        ray.step(1 / 90);
        if (ray.climbing !== null) climbed = true;
        if (ray.landing > 0) ray.stick.x = 0;
    }
    expect(climbed).toBe(rock.rise > 0.75);
    expect(ray.y).toBe(rock.top);
    expect(ray.airborne).toBe(false);
    expect(ray.go([0, 0])).toBe(true);
    run(ray, 3);
    expect(ray.goal).toBeNull();
    expect(ray.y).toBeCloseTo(surface(0, 0));
});
test('walking off the rim starts a fall with a short jump grace period', () => {
    const rock = ledges[1];
    const ray = new Companion();
    ray.x = rock.center[0] + rock.radius - 0.015;
    ray.z = rock.center[1];
    ray.keys.add('KeyD');
    run(ray, 0.09);
    expect(ray.airborne).toBe(true);
    expect(ray.verticalSpeed).toBeLessThan(0);
    expect(ray.jump()).toBe(true);
    expect(ray.verticalSpeed).toBeGreaterThan(0);
    expect(ray.jump()).toBe(false);
});
test.each(ledges)('stopping just off the $rise m rim leaves both boots on passable ground', (rock) => {
    const ray = new Companion();
    ray.x = rock.center[0] + rock.radius - 0.015;
    ray.z = rock.center[1];
    ray.keys.add('KeyD');
    run(ray, 0.06);
    expect(ray.airborne).toBe(true);
    ray.brake();
    run(ray, 0.6);
    expect(ray.airborne).toBe(false);
    expect(passable(ray.x, ray.z)).toBe(true);
    expect(ray.y).toBe(surface(ray.x, ray.z));
    expect(ray.go([0, 0])).toBe(true);
    for (let i = 0; i < 270 && ray.goal; i++) {
        ray.step(1 / 90);
        expect(passable(ray.x, ray.z)).toBe(true);
    }
    expect(ray.goal).toBeNull();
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
    expect(passable(pier.end + 0.2, pier.z)).toBe(false);
    expect(passable(-15, pier.z + 0.57)).toBe(true);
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
        ray.x = -12;
        ray.z = pier.z;
        ray.viewYaw = yaw;
        ray.keys.add(yaw < 0 ? 'KeyS' : 'KeyW');
        run(ray, 7);
        expect(ray.x).toBeGreaterThanOrEqual(dockLimits.end);
        expect(passable(ray.x, ray.z)).toBe(true);
        expect(onPier(ray.x, ray.z)).toBe(true);
        expect(ray.speed).toBe(0);
    }
});
test('custom navigation reaches a clicked point, changes route, and can exit a tight pier', () => {
    const ray = new Companion();
    const tip = walkingTarget(pier.end + 0.02, pier.z + 0.96);
    expect(tip[0]).toBeCloseTo(dockLimits.end, 6);
    expect(tip[1]).toBeCloseTo(pier.z + dockLimits.halfLane, 6);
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
    expect(local(-1.22, 9.55)).toBeNull();
    expect(local(layout.mailX, 7.1)).toBe('mail');
    expect(local(layout.mailX, 4.44)).toBeNull();
    expect(local(4, 0)).toBeNull();
    expect(local(-4.32, -7.55)).toBeNull();
    expect(local(-1.02, -6.8)).toBe('work');
    expect(local(0, 0.78)).toBe('robot');
    expect(local(-1.04, 0.94)).toBe('scan');
    expect(nearby(-15, pier.z)).toBeNull();
});

test('the front deck connects the mailbox and seating to the west terrace', () => {
    for (let u = -5; u <= 17.8; u += .1)
        expect(passable(studio.x + u, studio.z + (u < 10 ? 6.94 : 7.22))).toBe(true);
    for (const u of [-3.02, 14.11, 16.91, 17.79])
        expect(passable(studio.x + u, studio.z + 6.24)).toBe(false);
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
    expect(trees.slice(1, proposal.trees.length)).toEqual(proposal.trees.slice(1));
    expect(trees).not.toContainEqual(proposal.trees[0]);
    expect(stones.slice(0, 6)).toEqual(proposal.rocks.filter(([, z]) => z > -35));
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
            // Only the two edges of the rear landing, steps and open leaves take up lawn.
            const u = x - studio.x, v = z - studio.z;
            const bySteps = v >= gardenEntry.toe - 0.67 && Math.abs(u - gardenEntry.center) < 1.94;
            if (!isLawn(x, z) || Math.abs(ground(x, z) - proposal.grade(x)) > 0.001 || (!bySteps && !passable(x, z)))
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
        [15.9, -22.95], // clear the front edge of the city table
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
        [26.9, -24.9],
        [5.98, -28.65],
        [5.94, -30.5],
        [4.94, -29.61],
    ])
        expect(passable(x, z)).toBe(false);
    for (const [x, z] of [
        [8.3, -24.2],
        [23.5, -22.9],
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

test('garden steps meet the lawn and landing, while the sides and divider block shortcuts', () => {
    const x = studio.x + gardenEntry.center;
    for (const [v, rise] of [[-12.74, 0], [-12.34, 0.11], [-11.94, 0.22], [-11.54, 0.33], [-10.5, 0.33]]) {
        const z = studio.z + v;
        expect(onBoards(x, z)).toBe(true);
        expect(surface(x, z)).toBeCloseTo(studio.floor + rise);
        expect(walkingTarget(x, z)).toEqual([x, z]);
        for (const edge of [gardenEntry.left, gardenEntry.right]) {
            expect(passable(studio.x + edge, z)).toBe(false);
        }
    }
    expect(onBoards(x, studio.z - 12.75)).toBe(false);
    for (const u of [10, 11.81, 13.69, 14, 16]) expect(passable(studio.x + u, studio.z + layout.back)).toBe(false);
    for (const u of [12.95, 15, 18.6]) expect(passable(studio.x + u, studio.z - 3.18)).toBe(false);
    for (const prop of Object.values(reading)) expect(passable(studio.x + prop.x, studio.z + prop.z)).toBe(false);
});

test('a click on the bevel of a garden tread lands there without selecting the entire cabin', () => {
    const x = 24.65, z = -33.84;
    const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) };
    const camera = new PerspectiveCamera();
    camera.position.set(x, 4, z + 1);
    camera.lookAt(x, 3, z);
    camera.updateMatrixWorld();
    const plank = new Mesh(new PlaneGeometry(1, 1));
    plank.position.set(x, 3, z);
    plank.userData.bayHit = 'platform';
    plank.updateMatrixWorld();
    const click = () => pick(plank, camera, canvas, { clientX: 50, clientY: 50 });
    expect(click()).toBe('studio');
    plank.geometry.rotateX(-Math.atan(2 / 12));
    const [a, b] = click();
    expect(a).toBeCloseTo(x);
    expect(b).toBeCloseTo(z);
    plank.geometry.dispose();
    plank.material.dispose();
});

test('the city table has a walkable loop and the new seats, bookcase and console stop Ray', () => {
    const open = (u, v) => passable(studio.x + u, studio.z + v);
    for (const [u, v] of [[6.105, -4.6], [2, -2.6], [10.2, -6.6], [9.4, 4.85], [-6, -6.9], [16.6, 1.2], [5, -10]]) {
        expect(open(u, v)).toBe(false);
    }
    for (let u = 0.55; u < 11.65; u += 0.1) {
        expect(open(u, -1.25)).toBe(true);
        expect(open(u, -8.32)).toBe(true);
    }
    for (let v = -8.32; v < -1.25; v += 0.1) {
        expect(open(0.55, v)).toBe(true);
        expect(open(11.65, v)).toBe(true);
    }
});

test('Ray can round the divider, descend into the garden, turn back and reach every exhibit', () => {
    const ray = new Companion();
    const doors = new CabinDoors();
    const local = (u, v) => [studio.x + u, studio.z + v];
    ray.x = studio.x + 13.45;
    ray.z = studio.z + 1.2;
    for (const goal of [local(12.75, -15.5), local(12.75, -7), ...exhibits]) {
        expect(ray.go(goal)).toBe(true);
        let crossed = false;
        for (let i = 0; ray.goal && i < 1200; i++) {
            const prev = surface(ray.x, ray.z);
            ray.step(1 / 60);
            const u = ray.x - studio.x, v = ray.z - studio.z;
            doors.step(u, v, 1 / 60);
            if (!passable(ray.x, ray.z) || Math.abs(surface(ray.x, ray.z) - prev) > 0.03)
                throw Error('invalid step ' + [u, v]);
            if (v < layout.back + 0.12 && v > layout.back - gardenEntry.sweep) {
                expect(Math.abs(u - gardenEntry.center)).toBeLessThan(0.25);
                expect(doors.garden.fraction).toBe(1);
                crossed = true;
            }
        }
        expect(ray.goal).toBeNull();
        if (typeof goal === 'string') expect(ray.near).toBe(goal);
        else expect(crossed).toBe(true);
    }
});

test('the boom respects both sides of the partition, the closed garden door and its low transom', () => {
    const boom = (u, v, yaw, pitch, open = 1) => roomCamera(studio.x + u, studio.z + v, yaw, pitch, 8, open);
    expect(boom(14, -1, Math.PI, 0.2).radius).toBeLessThan(2.08);
    expect(boom(14, -5, 0, 0.2).radius).toBeLessThan(1.71);
    expect(boom(12.75, -6, Math.PI, 0.2, 0).radius).toBeLessThan(4.5);
    expect(boom(12.75, -15, 0, 0.2, 0.5).radius).toBeLessThan(3.54);
    expect(boom(12.75, -15, 0, 0.2, 1).radius).toBe(boom(12.75, -15, 0, 0.2, 0).radius);
    expect(boom(12.75, -9, Math.PI, 0.2).radius).toBeGreaterThan(3);
    for (const v of [-11.5, -10.5, -10]) {
        for (const yaw of [0, Math.PI]) {
            expect(boom(12.75, v, yaw, 1).height).toBeLessThan(gardenEntry.head - layout.level - 0.1);
        }
    }
});

test('the long boom clears the removed west tree but still retracts at the east tree', () => {
    expect(roomCamera(33.5, -12.6, 0.87, 0.2, 8.4).radius).toBeLessThan(5);
    const east = roomCamera(22.4, -39.1, 1.96, 0.49, 9.25);
    expect(east.radius).toBeLessThan(7);
    expect(roomCamera(5.38, -40.42, -2.19, 0.437, 7.26)).toBeNull();
    expect(roomCamera(19, -39, Math.PI, 0.4, 8)).toBeNull();
});
