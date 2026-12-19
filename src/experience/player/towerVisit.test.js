/* eslint-env jest */
import { BufferAttribute, BufferGeometry, DoubleSide, Mesh, MeshBasicMaterial, Raycaster, Vector3 } from 'three';
import { Companion, passable } from './motion';
import { entrance, foundation, bearing } from './towerVisit';
import { tower } from '../world/land';
import plan from '../world/beacon.json';

function advance(ray, t) {
    for (let i = 0; i < Math.round(t * 90); i++) ray.step(1 / 90);
}
function atDoor() {
    const ray = new Companion();
    Object.assign(ray, entrance);
    ray.beacon.use(ray);
    return ray;
}
test('the menu target leads to the same door as a double tap, with a return to the garden', () => {
    const ray = new Companion();
    expect(ray.beacon.action(ray)).toBeNull();
    expect(ray.go('lighthouse')).toBe(true);
    advance(ray, 42);
    expect(ray.beacon.action(ray)).toBe('enter');
    ray.beacon.use(ray);
    expect(ray.jump()).toBe(false);
    expect(ray.go('dock')).toBe(false);
    const treads = new Set();
    for (let i = 0; i < 1800; i++) {
        ray.step(1 / 90);
        treads.add(ray.beacon.tread);
    }
    expect(treads.size).toBe(plan.steps + 1);
    expect(ray.beacon.action(ray)).toBe('gallery');
    expect(ray.floor).toBeCloseTo(foundation + plan.steps * plan.rise);
    ray.keys.add('KeyA');
    advance(ray, 6);
    expect(Math.hypot(ray.x - tower.x, ray.z - tower.z)).toBeCloseTo(plan.gallery);
    expect(Math.abs(ray.beacon.arc)).toBeGreaterThan(.5);
    ray.beacon.use(ray);
    advance(ray, 22);
    expect(ray.beacon.active).toBe(false);
    expect(passable(ray.x, ray.z)).toBe(true);
    expect(ray.x).toBe(entrance.x);
    expect(ray.go([24.65, -34.44])).toBe(true);
});
test('reduced motion skips the spinning climb and still allows walking around the gallery', () => {
    const ray = atDoor();
    ray.beacon.reduced = true;
    ray.step(1/90);
    expect(ray.beacon.action(ray)).toBe('gallery');
    ray.stick.x = .8;
    advance(ray, 1);
    expect(ray.beacon.arc).toBeLessThan(-.4);
    ray.beacon.leave();
    ray.step(1/90);
    expect(ray.beacon.action(ray)).toBe('enter');
});
test('pause, reverse, resume and reset work in mid-flight', () => {
    const ray = atDoor();
    advance(ray, 5);
    const y = ray.floor;
    ray.beacon.stopped = true;
    advance(ray, 1);
    expect(ray.floor).toBe(y);
    ray.beacon.use(ray);
    ray.beacon.use(ray);
    advance(ray, 1);
    expect(ray.floor).toBeLessThan(y);
    ray.beacon.use(ray);
    advance(ray, 2);
    expect(ray.floor).toBeGreaterThan(y);
    ray.reset();
    expect(ray.beacon.active).toBe(false);
    expect(ray.jump()).toBe(true);
});

// Validate the uncompressed, shipped meshes rather than a second stair approximation.
test('the exported doorway and landing are open and every stair has headroom', () => {
    const data = require('fs').readFileSync('public/models/bay-lighthouse.glb');
    const end = 20 + data.readUInt32LE(12);
    const doc = JSON.parse(data.subarray(20, end));
    function attr(index) {
        const a = doc.accessors[index];
        const view = doc.bufferViews[a.bufferView];
        const size = a.type === 'VEC3' ? 3 : 1;
        const Type = { 5126: Float32Array, 5123: Uint16Array, 5125: Uint32Array }[a.componentType];
        return new BufferAttribute(new Type(data.buffer, data.byteOffset + end + 8 +
            (view.byteOffset || 0) + (a.byteOffset || 0), a.count * size), size);
    }
    const parts = doc.nodes.filter(n => !n.name.includes('Leaf')).map(n => {
        const m = doc.meshes[n.mesh].primitives[0];
        const g = new BufferGeometry().setAttribute('position', attr(m.attributes.POSITION)).setIndex(attr(m.indices));
        expect(m.attributes.COLOR_0).toBeDefined();
        const mesh = new Mesh(g, new MeshBasicMaterial({ side: DoubleSide }));
        mesh.name = n.name;
        return mesh;
    });
    const probe = new Raycaster();
    const dir = new Vector3(0, 1, 0);
    for (const x of [-.37, 0, .37]) {
        probe.set(new Vector3(x, 1.32, 2.34), new Vector3(0, 0, -1));
        expect(probe.intersectObjects(parts)[0].distance).toBeGreaterThan(.86);
    }
    for (let i = 0; i < plan.steps; i++) {
        const a = (i + .5) * plan.turns * 2 * Math.PI / plan.steps;
        const foot = new Vector3(Math.sin(a) * plan.radius, (i + 1) * plan.rise + .04, Math.cos(a) * plan.radius);
        probe.set(foot, dir);
        const up = probe.intersectObjects(parts)[0];
        if (up && up.distance < 1.71) throw Error('Headroom at tread ' + i + ': ' + up.object.name);
        probe.set(foot, new Vector3(0, -1, 0));
        expect(probe.intersectObjects(parts)[0].distance).toBeCloseTo(.04, 3);
    }
    const ray = atDoor();
    advance(ray, 19);
    const exit = new Vector3(ray.x - tower.x, 0, ray.z - tower.z).applyAxisAngle(dir, -bearing).normalize();
    probe.set(exit.clone().multiplyScalar(plan.radius).setY(plan.rise * plan.steps + 1.28), exit);
    expect(probe.intersectObjects(parts)).toHaveLength(0);
});
