import { studio } from '../world/land';
import { seats, seatIds, cabinHit } from '../world/cabinPlaces';
import { hipHeight } from './legs';
import { archivePlan } from '../world/studioPlan';
import { Companion, places, nearby, passable, findRoute, wrap } from './motion';
import { SeatMotion } from './seatMotion';
import { CabinView } from './cabinView';
import { Group, PerspectiveCamera } from 'three';

test.each([...seatIds, 'vinyl'])('%s is reachable from the bay, prompts at the dismount point', id => {
    const { x, z } = places[id];
    expect(passable(x, z)).toBe(true);
    expect(nearby(x, z)).toBe(id);
    expect(findRoute(0, 0, id).length).toBeGreaterThan(0);
});

test('keep the aisle behind the daybed open and stop before the cabinet', () => {
    expect(passable(studio.x+archivePlan.x, studio.z+archivePlan.z)).toBe(false);
    for (let u = 12.8; u < 17.9; u += .1)
        expect(passable(studio.x+u, studio.z+3.48)).toBe(true);
});

test('do not reach through glass or steal the book and the computer', () => {
    for (const id of ['work', 'book']) expect(nearby(places[id].x, places[id].z)).toBe(id);
    expect(nearby(studio.x+14.11, studio.z+5.04)).toBeNull();
    expect(cabinHit('EastStudyAsh', 15.44, 1, -6.87)).toBeNull();
    expect(cabinHit('EastStudyLinen', 17.73, 1, -8.208)).toBe('windowSeat');
    expect(cabinHit('EastCinemaAsh', 17, .75, -2.5)).toBe('cinema');
});

test.each(seatIds)('%s keeps the standing location valid and restores the camera', id => {
    const view = new CabinView(), camera = new PerspectiveCamera(64, 1.6, .085, 380);
    const walker = Object.assign(new Companion(), places[id], { yaw: 1.1 });
    const model = { rig: new Group(), animate: jest.fn() };
    camera.position.set(walker.x, walker.floor + 2.2, walker.z + 2);
    const origin = camera.position.clone();
    view.enter(id);
    const advance = () => view.focus(camera, walker, model, 1/60, true);
    expect(advance()).toBe(true);
    expect(view.snapshot().phase).toBe('entering');
    for (let i=0; i<360 && view.snapshot().phase !== 'ready'; i++) advance();
    expect(view.snapshot().phase).toBe('ready');
    view.change({ eyes: true });
    view.focus(camera, walker, model, .016, true);
    expect(model.rig.visible).toBe(false);
    expect(camera.position.toArray().every(Number.isFinite)).toBe(true);
    const throwHeight = id === 'cinema' ? .036 : 0;
    expect(model.rig.position.y + hipHeight - walker.floor).toBeCloseTo(seats[id].height + .061 + throwHeight, 4);
    expect(walker).toMatchObject(places[id]);
    view.exit();
    expect(advance()).toBe(true);
    expect(view.snapshot().phase).toBe('leaving');
    for (let i=0; i<360 && view.snapshot(); i++) advance();
    expect(view.snapshot()).toBeNull();
    expect(advance()).toBe(false);
    expect(camera.position.distanceTo(origin)).toBeLessThan(1e-6);
});

test('cancelling mid-transfer reverses from the current frame and restores controls', () => {
    const ray = Object.assign(new Companion(), places.porch);
    const view = new CabinView(), camera = new PerspectiveCamera();
    const model = { rig: new Group(), animate: jest.fn() };
    const advance = () => view.focus(camera, ray, model, 1/60, false);
    view.enter('porch');
    for (let i=0; i<52; i++) advance();
    expect(view.snapshot().phase).toBe('entering');
    const p = model.rig.position.clone();
    view.exit();
    expect(advance()).toBe(true);
    expect(model.rig.position.distanceTo(p)).toBeLessThan(.06);
    for (let i=0; i<60; i++) advance();
    expect(view.snapshot()).toBeNull();
    expect(model.rig.position.x).toBeCloseTo(ray.x);
    expect(model.rig.position.z).toBeCloseTo(ray.z);
});

test.each(seatIds)('%s approaches the edge before transferring weight, and steps away smoothly', id => {
    const ray = Object.assign(new Companion(), places[id], {yaw:1.51});
    const motion = new SeatMotion(id, ray, false);
    const model = { rig: new Group(), animate: jest.fn() };
    const steps = Math.ceil(motion.duration*60);
    for (const leaving of [false,true]) {
        const frames = [];
        for (let i=0; i<=steps; i++) {
            motion.step(ray, model, leaving ? 1-i/steps : i/steps, leaving, 1/60, false);
            const pose = model.animate.mock.calls.at(-1)[4];
            const p = model.rig.position.clone();
            const yaw = model.rig.rotation.y;
            if (i) {
                expect(p.distanceTo(frames[i-1].p)).toBeLessThan(.09);
                expect(Math.abs(wrap(yaw-frames[i-1].yaw))).toBeLessThan(.125);
            }
            frames.push({p,pose,yaw});
        }
        expect(frames.filter(({pose}) => pose?.sit > .02 && pose.sit < .98).length).toBeGreaterThan(20);
        expect(frames.some(({pose}) => pose?.compression > .05)).toBe(true);
        expect(frames.some(({pose}) => pose?.pitch > .23)).toBe(true);
        expect(frames.some(({p,pose}) => !pose && Math.hypot(p.x-ray.x,p.z-ray.z)>.12)).toBe(true);
        const last = frames.at(-1);
        if (leaving) {
            expect(last.p.x).toBeCloseTo(ray.x);
            expect(last.p.z).toBeCloseTo(ray.z);
            expect(wrap(last.yaw-ray.yaw-Math.PI)).toBeCloseTo(0);
        } else expect(last.pose.sit).toBe(1);
    }
});
