/* eslint-env jest */
import { Group, Mesh, PerspectiveCamera, PlaneGeometry } from 'three';
import { Companion, passable, walkingTarget } from '../player/motion';
import { roomCamera } from '../player/roomCamera';
import { pick } from '../player/picking';
import { Footfalls, footing, footprintLimit } from '../player/footfalls';
import { ground, onPier, pier, shore, surface, tower, workshop } from './land';
import { crossesRail, lowTarget } from './pier';
import { waterLevel } from './tide';

const dt = 1 / 90;
test('the two stair treads descend into the low landing, with independent pier and beach access', () => {
    expect(pier.entry - pier.join).toBeCloseTo(10);
    expect(pier.halfWidth * 2).toBeCloseTo(3.2);
    expect(pier.join - pier.end).toBeCloseTo(6);
    expect(pier.south - pier.north).toBeCloseTo(7.2);
    expect(pier.landing).toBeCloseTo(2.2);
    const [x] = lowTarget;
    expect(surface(x, pier.south - 0.2)).toBeCloseTo(0.72);
    expect(surface(x, pier.south + 0.19)).toBeCloseTo(0.56);
    expect(surface(x, pier.south + 0.57)).toBeCloseTo(0.40);
    expect(crossesRail(-14.72, -15.42, -15, -15.1)).toBe(true);
    expect(crossesRail(-5.9, -15.18, -6, -15.5)).toBe(true);
    expect(walkingTarget(-11.6, -16.59)).toEqual([-11.6, -16.59]);
    expect(passable(-12, -14.4)).toBe(false);
    expect(passable(pier.entry + 1, pier.south)).toBe(true);
});

test.each([false, true])('keyboard / stick (%s) can walk from the beach to the lookout and back down both steps', touch => {
    const ray = new Companion();
    ray.x = pier.entry + 1;
    ray.z = pier.z;
    for (const [x, z] of [[-19, -16], [-19, -20], [-19, -16], [lowTarget[0], -16], lowTarget]) {
        const dx = Math.sign(x - ray.x) * Number(Math.abs(x - ray.x) > 0.05);
        const dz = Math.sign(z - ray.z) * Number(Math.abs(z - ray.z) > 0.05);
        if (touch) ray.stick = { x: dx, y: -dz };
        else ray.keys.add(dx < 0 ? 'KeyA' : dx > 0 ? 'KeyD' : dz < 0 ? 'KeyW' : 'KeyS');
        for (let i = 0; i < 650 && Math.hypot(ray.x - x, ray.z - z) > 0.04; i++) {
            ray.step(dt);
            if (!passable(ray.x, ray.z)) throw Error('unsafe step');
        }
        ray.brake();
        expect(Math.hypot(ray.x - x, ray.z - z)).toBeLessThan(0.05);
    }
    expect(ray.trial.action(ray)).toBe('loading');
    ray.boatAsset = 'ready';
    expect(ray.trial.action(ray)).toBe('board');
    expect(footing(ray.x, ray.z)).toBe('wood');
});

test('Ray can reach the tower via the beach and return through the open meadow to the garden', () => {
    const ray = new Companion();
    expect(roomCamera(tower.x, tower.z - 3, 0, 0.31, 5.6).radius).toBeLessThan(1.4);
    for (const point of [[-5, -12], [-5, -22], [-8.16, -39.52], [-13, -47], [-24.5, -62.45],
        [-28.9, -65], [-26, -68], [-23, -65], [-15.5, -57], [-4, -52.6],
        [1, -51.28], [12.5, -46.6], [24.65, -34.44], [-24.5, -62.45], lowTarget]) {
        expect(ray.go(point)).toBe(true);
        for (let i = 0; i < 3200 && ray.goal; i++) {
            const y = ray.y;
            ray.step(dt);
            if (!passable(ray.x, ray.z) || Math.abs(ray.y - y) > 0.085)
                throw Error('unsafe step at ' + [ray.x, ray.z]);
        }
        expect(ray.goal).toBeNull();
        expect(Math.hypot(ray.x - point[0], ray.z - point[1])).toBeLessThan(0.02);
    }
    for (const p of [[tower.x, tower.z], [workshop.x, workshop.z], [1, -53], [-15, -54.9]]) {
        expect(ray.go(p)).toBe(false);
    }
});

test('the entire headland, village road and workshop approaches accept clicks and routes', () => {
    const ray = new Companion();
    Object.assign(ray, { x: -24.5, z: -62.45 });
    for (const p of [[-26,-60], [-29,-61], [-26,-71], [8,-68], [8,-59], [16,-54], [35,-57], [41,-60]]) {
        expect(ray.go(p)).toBe(true);
        for (let i = 0; i < 3200 && ray.goal; i++) ray.step(dt);
        expect(ray.goal).toBeNull();
        expect(Math.hypot(ray.x - p[0], ray.z - p[1])).toBeLessThan(.02);
    }
});

test.each([[-20, -19.3], [-15.3, -13.1], [-12.5, -16.49]])('pick actual plank coordinates (%f, %f) above water', (x,z) => {
    const scene = new Group(), camera = new PerspectiveCamera();
    camera.position.set(x, 6, z);
    camera.rotation.x = -Math.PI / 2;
    camera.updateMatrixWorld();
    for (const kind of ['water', 'pier']) {
        const mesh = new Mesh(new PlaneGeometry(4, 4).rotateX(-Math.PI / 2));
        mesh.position.set(x, kind === 'water' ? 0 : surface(x, z), z);
        mesh.userData.bayHit = kind;
        scene.add(mesh);
    }
    scene.updateMatrixWorld();
    const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) };
    const hit = pick(scene, camera, canvas, { clientX: 50, clientY: 50 });
    expect(onPier(...hit)).toBe(true);
    expect(hit[0]).toBeCloseTo(x);
    expect(hit[1]).toBeCloseTo(z);
});

test('dry sand, wet sand and shallow splashes share a bounded trail and respect breaks in ground contact', () => {
    const ray = new Companion(), trail = new Footfalls();
    ray.yaw = 0;
    ray.z = -28;
    ray.x = shore(ray.z) + 4;
    for (let i = 0; i < 100; i++) expect(trail.contact(ray, i / 30)).toBe('dry');
    expect(trail.prints).toHaveLength(footprintLimit);
    expect(trail.prints.filter(p => p.born > 0)).toHaveLength(footprintLimit);
    ray.x = shore(ray.z) - 0.75;
    expect(passable(ray.x, ray.z)).toBe(true);
    expect(passable(ray.x - 2, ray.z)).toBe(false);
    expect(trail.contact(ray, 4)).toBe('water');
    ray.jump();
    for (let i = 0; i < 15; i++) ray.step(dt);
    expect(trail.contact(ray, 5)).toBeNull();
    ray.reset();
    [ray.x, ray.z] = lowTarget;
    expect(trail.contact(ray, 6)).toBe('wood');
    ray.boatAsset = 'ready';
    ray.trial.use(ray);
    expect(trail.contact(ray, 7)).toBeNull();
});
test('swells lift the open bay while the mooring and lighthouse rocks stay sheltered', () => {
    const levels = (x, z) => Array.from({ length: 240 }, (_, i) => waterLevel(x, z, i / 10));
    const offshore = levels(-48, -13);
    expect(Math.max(...offshore) - Math.min(...offshore)).toBeGreaterThan(.8);
    for (const [x, z] of [[pier.end, pier.south], [pier.x, pier.south + 1.4], [-35, -63]]) {
        expect(Math.max(...levels(x, z).map(Math.abs))).toBeLessThan(.1);
    }
});

test('a rising wave erases a wet print permanently', () => {
    const ray = new Companion(), trail = new Footfalls();
    ray.yaw = 0;
    ray.z = -28;
    const x = shore(ray.z) + 0.025;
    ray.x = x + 0.163;
    const y = ground(x, ray.z);
    let t = 0;
    while (t < 10 && waterLevel(x, ray.z, t) > y - 0.025) t += dt;
    expect(trail.contact(ray, t)).toBe('wet');
    const mark = trail.prints[0];
    expect(mark.wet).toBe(true);
    for (let i = 0; i < 600; i++) trail.update(t += dt, dt);
    expect(mark.wash).toBe(1);
});
