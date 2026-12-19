/* eslint-env jest */
import { Quaternion, Vector3 } from 'three';
import { Companion, passable } from './motion';
import { approach, navigable } from './navigation';
import { berth, helm } from './seaTrial';
import { lowTarget, pier } from '../world/pier';
import { glove } from './helmPose';
import { legLength, minimumAnkleDrop, sleeveAngle } from './legs';

function advance(ray, seconds) {
    for (let i = 0; i < seconds * 90; i++) ray.step(1 / 90);
}
test('actual GLB shoulders, bent elbows and boot pistons reach the trial helm', () => {
    const data = require('fs').readFileSync('public/models/ray.glb');
    const glb = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)));
    const mesh = glb.meshes.find(m => m.name === 'Ray');
    const { min, max } = glb.accessors[mesh.primitives[0].attributes.POSITION];
    expect(max[0] - min[0]).toBeCloseTo(1.308, 3);
    expect(max[1]).toBeCloseTo(1.707, 3);
    expect(Math.hypot(helm.foot, helm.drop)).toBeLessThan(legLength);
    expect(helm.drop).toBeGreaterThan(minimumAnkleDrop(0));
    expect(helm.base + 0.478 - helm.drop - 0.16).toBeCloseTo(0.423);
    for (const side of [-1, 1]) {
        const joint = glb.nodes.find(n => n.name === (side === 1 ? 'ArmL' : 'ArmR'));
        for (const wheel of [-0.49, 0, 0.49]) {
            const a = new Quaternion(), b = new Quaternion();
            glove(side)(wheel, 1, a, b);
            const axis = new Vector3(side * Math.sin(sleeveAngle), 0, -Math.cos(sleeveAngle));
            const palm = axis.clone().multiplyScalar(0.201);
            palm.y = -0.05;
            palm.applyQuaternion(b).addScaledVector(axis, 0.238).applyQuaternion(a)
                .add(new Vector3(...joint.translation));
            expect(palm.x).toBeCloseTo(side * helm.radius * Math.cos(wheel), 5);
            expect(-palm.y).toBeCloseTo(helm.reach, 5);
            expect(helm.base + palm.z).toBeCloseTo(helm.wheelY - side * helm.radius * Math.sin(wheel), 5);
        }
    }
});
function landing() {
    const ray = new Companion();
    [ray.x, ray.z] = lowTarget;
    ray.boatAsset = 'ready';
    return ray;
}
function captain() {
    const ray = landing();
    ray.trial.use(ray);
    advance(ray, 5.3);
    expect(ray.trial.action(ray)).toBe('leave');
    return ray;
}
function home(ray, limit = 45) {
    const t = ray.trial;
    t.use(ray);
    for (let i = 0; i < limit * 90 && t.assist; i++) {
        const before = t.boat;
        ray.step(1 / 90);
        if (!navigable(t.boat) || Math.hypot(before.x - t.boat.x, before.z - t.boat.z) > .105)
            throw Error(JSON.stringify([before, t.boat]));
    }
    expect(t.boat).toEqual({ ...berth, yaw: 0 });
    expect(t.speed).toBe(0);
    expect(t.action(ray)).toBe('leave');
}

test('asset gate, retry, low landing, double use, hand support, moving cushions and boots', () => {
    const ray = new Companion(), t = ray.trial;
    expect(ray.go('dock')).toBe(true);
    advance(ray, 14);
    expect(t.action(ray)).toBe('loading');
    ray.boatAsset = 'retry';
    t.use(ray);
    expect(t.active).toBe(false);
    expect(ray.boatAsset).toBe('loading');
    ray.boatAsset = 'ready';
    expect(t.action(ray)).toBe('board');
    expect(ray.floor).toBeCloseTo(.4);
    t.use(ray);
    advance(ray, 1.32);
    expect(t.fold).toBe(1);
    expect(t.gate).toBe(1);
    expect(t.grab).toBe(1);
    expect(t.boot(1).reach).toBeGreaterThan(.16);
    expect(t.boot(-1).reach).toBeLessThan(-.16);
    expect(ray.jump()).toBe(false);
    t.use(ray);
    ray.keys.add('KeyW');
    advance(ray, 4);
    expect(t.fold + t.gate).toBe(0);
    expect(t.grip + t.feet).toBe(2);
    expect(t.action(ray)).toBe('leave');
    expect(ray.x).toBeCloseTo(berth.x + helm.x);
    expect(ray.go('studio')).toBe(false);
    expect(t.docked).toBe(true);
    expect(pier.join - berth.x - 2.8).toBeCloseTo(.16);
    t.use(ray);
    advance(ray, 4.15);
    expect(t.grab).toBeGreaterThan(.3);
    advance(ray, 1.6);
    expect(t.active).toBe(false);
    expect([ray.x, ray.z]).toEqual(lowTarget);
    expect(passable(ray.x, ray.z)).toBe(true);
    expect(ray.go('studio')).toBe(true);
});

test.each([.35, 1.43, 2.5, 4.67])('abort boarding at %s then reset during another crossing', seconds => {
    const ray = landing();
    ray.trial.use(ray);
    advance(ray, seconds);
    ray.trial.cancelAction(ray);
    ray.trial.cancelAction(ray);
    advance(ray, 6);
    expect(ray.trial.active).toBe(false);
    expect(ray.trial.fold).toBe(0);
    expect(ray.trial.action(ray)).toBe('board');
    ray.trial.use(ray);
    advance(ray, 1.4);
    ray.reset();
    expect(ray.trial.active).toBe(false);
    expect(ray.trial.fold).toBe(0);
    expect(ray.jump()).toBe(true);
});

test.each([-1, 1])('clear pier then turn %i, coast, brake, reverse independently and moor', sign => {
    const ray = captain(), t = ray.trial;
    ray.stick = { x: sign, y: 1 };
    advance(ray, .1);
    expect(t.lines).toBeGreaterThan(0);
    expect(t.speed).toBe(0);
    advance(ray, 3.15);
    expect(t.lines).toBe(0);
    expect(t.boat.yaw).toBe(0);
    expect(t.boat.x + 2.8).toBeLessThan(pier.end);
    advance(ray, 1.8);
    expect(t.boat.yaw * sign).toBeLessThan(-.7);
    const speed = t.speed;
    ray.brake();
    advance(ray, .5);
    expect(t.speed).toBeGreaterThan(0);
    expect(t.speed).toBeLessThan(speed);
    ray.keys.add('Space');
    advance(ray, 1.5);
    expect(t.speed).toBe(0);
    ray.brake();
    ray.keys.add('KeyS');
    advance(ray, .8);
    expect(t.speed).toBeLessThan(-1);
    home(ray);
});

test('drive beyond trial distance, reach lighthouse offshore, cancel return and cancel final alignment', () => {
    const ray = captain(), t = ray.trial;
    ray.keys.add('KeyW');
    advance(ray, 6.3);
    expect(t.boat.x).toBeLessThan(berth.x - 16);
    ray.keys.add('KeyD');
    advance(ray, 1.57);
    ray.keys.delete('KeyD');
    advance(ray, 5);
    expect(t.boat.z).toBeLessThan(-57);
    expect(t.knots).toBeGreaterThan(9);
    t.float(1, .1, false);
    expect(t.wake).toBeGreaterThan(0);
    expect(t.action(ray)).toBe('return');
    t.use(ray);
    advance(ray, 3);
    expect(t.assist).toBe('returning');
    t.cancelAction(ray);
    expect(t.assist).toBeNull();
    advance(ray, 1.5);
    t.use(ray);
    for (let i = 0; i < 3000 && t.boat.x < approach.x + 2; i++) ray.step(1 / 90);
    expect(t.assist).toBe('docking');
    t.cancelAction(ray);
    advance(ray, 1);
    expect(t.action(ray)).toBe('dock');
    expect(t.docked).toBe(false);
    home(ray);
    expect(t.wake).toBe(0);
});

test('shallow shelf, rocks, piers, ladder and fenders block bow or beam', () => {
    for (const [x,z,yaw] of [[-11,-26,0],[-35,-65,0],[-24,-16,0],[-14,-12,1.57],[-21,-23,1.57]])
        expect(navigable({x,z,yaw})).toBe(false);
    expect(navigable({ ...berth, yaw: 0 })).toBe(true);
    expect(navigable({ ...approach, yaw: 1.2 })).toBe(true);
});

test('the former sailing box is open and the boat can return from deep water', () => {
    const ray = captain(), t = ray.trial;
    ray.keys.add('KeyW');
    for (let i = 0; i < 180; i++) ray.step(.1);
    expect(t.contact).toBe(false);
    expect(t.boat.x).toBeLessThan(-100);
    expect(t.speed).toBeGreaterThan(5);
    for (const z of [-107, -90, 30, 60]) expect(navigable({x:-98,z,yaw:1})).toBe(true);
    expect(navigable(t.boat)).toBe(true);
    ray.brake();
    home(ray, 70);
});

test('return from a short departure stops before opening the transom', () => {
    const ray = captain(), t = ray.trial;
    ray.keys.add('KeyW');
    advance(ray, 1.2);
    expect(t.action(ray)).not.toBe('leave');
    home(ray, 10);
    t.use(ray);
    advance(ray, .9);
    t.cancelAction(ray);
    advance(ray, 2);
    expect(t.action(ray)).toBe('leave');
    ray.keys.add('KeyW');
    advance(ray, 5);
    ray.reset();
    expect(ray.trial.boat).toEqual({ ...berth, yaw: 0 });
    expect(ray.trial.wake).toBe(0);
});

test('braking continues to record a safe exit even when a turn would put the bow outside the bay', () => {
    const ray = captain(), t = ray.trial;
    t.docked = t.straight = false;
    t.lines = 0;
    t.boat = { x: -66.31, z: -82.55, yaw: -1.704 };
    t.speed = 3.15;
    home(ray);
    expect(t.lines).toBe(1);
});
test('reduced motion attenuates pitch, roll and heave without changing propulsion', () => {
    const ray = captain(), t = ray.trial;
    ray.keys.add('KeyW');
    advance(ray, 5);
    t.float(.7, 1, false);
    const full = Math.hypot(t.pitch,t.roll,t.heave);
    const speed = t.speed;
    t.float(.7, 1, true);
    expect(Math.hypot(t.pitch,t.roll,t.heave)).toBeLessThan(full * .25);
    expect(t.speed).toBe(speed);
    ray.reset();
    expect(ray.trial.pitch + ray.trial.heave + ray.trial.roll).toBe(0);
});

test('web GLB has independent metre-scale pivots and matching anchors after batching', () => {
    const data = require('fs').readFileSync('public/models/bay-dayboat.glb');
    const glb = JSON.parse(data.subarray(20, 20 + data.readUInt32LE(12)));
    const node = name => glb.nodes.find(n => n.name === name);
    const bounds = name => glb.accessors[glb.meshes[node(name).mesh].primitives[0].attributes.POSITION];
    // Upholstery, thread and piping must all stay inside the same moving
    // envelope. At full lift the local Y axis points towards starboard.
    const pad = bounds('Bench_Ivory');
    for (const name of ['Bench_Quilt', 'Bench_Stitch', 'Bench_Lagoon']) {
        expect(node('Bench').children).toContain(glb.nodes.indexOf(node(name)));
        const layer = bounds(name);
        for (let i = 0; i < 3; i++) {
            expect(layer.min[i]).toBeGreaterThanOrEqual(pad.min[i] - .01);
            expect(layer.max[i]).toBeLessThanOrEqual(pad.max[i] + .01);
        }
    }
    for (const name of ['Hull_Quilt', 'Hull_Stitch']) {
        expect(bounds(name).min[1]).toBeGreaterThan(.7);
    }
    for (const id of ['Gate', 'Wheel', 'Bench', 'BenchBase', 'Throttle']) expect(node(id).children.length).toBeGreaterThan(0);
    for (const [id, ...point] of [
        ['Wheel', helm.x - helm.reach, helm.wheelY, helm.z], ['Seat', helm.x, helm.seat, helm.z],
        ['Bench',2.65,.72,-.32], ['Gate',2.764,.41,-.32], ['Landing',3.19,.4,.26],
        ['Grab',2.78,1.06,.815], ['HandL',-.696,1.06,helm.z + helm.radius], ['FootR',-.51,.425,helm.z-.163],
    ]) point.forEach((v,i) => expect(node(id).translation[i]).toBeCloseTo(v, 4));
    const chart = node('Chart');
    expect(chart.rotation[2]).toBeCloseTo(Math.sin(.265 / 2), 5);
    // If batching loses the local mounting transform the bezel drops to
    // the waterline, leaving the live screen suspended above the console.
    const glass = glb.meshes[node('Hull_Graphite').mesh].primitives[0];
    const screen = glb.accessors[glass.attributes.POSITION];
    expect(screen.max[1]).toBeCloseTo(chart.translation[1] + .173, 2);
    const hull = glb.meshes[node('Hull_Porcelain').mesh].primitives[0];
    const { min, max } = glb.accessors[hull.attributes.POSITION];
    expect(max[0] - min[0]).toBeCloseTo(5.6, 2);
    expect(max[2] - min[2]).toBeCloseTo(2.5, 2);
});
