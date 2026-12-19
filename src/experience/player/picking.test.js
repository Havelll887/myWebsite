/* eslint-env jest */
import { BoxGeometry, Group, Mesh, PerspectiveCamera, PlaneGeometry, Raycaster, Vector3 } from 'three';
import { staticRaycast, pick } from './picking';
import { waterLevel } from '../world/tide';
import { ladder } from '../world/pier';

test('a tap between rails works only within reach and cannot pass through Ray', () => {
    const scene = new Group(), camera = new PerspectiveCamera();
    camera.position.set(ladder.x + 4, .55, ladder.z);
    camera.lookAt(ladder.x, .55, ladder.z);
    camera.updateMatrixWorld();
    const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) };
    const tap = { clientX: 50, clientY: 50 };
    expect(pick(scene, camera, canvas, tap)).toBeNull();
    expect(pick(scene, camera, canvas, tap, false, 0, true)).toBe('ladder');
    const player = new Mesh(new BoxGeometry());
    player.position.set(ladder.x + 1, .55, ladder.z);
    player.userData.bayHit = 'halt';
    scene.add(player);
    scene.updateMatrixWorld();
    expect(pick(scene, camera, canvas, tap, false, 0, true)).toBe('halt');
});

test('a sloping ray hits the moving water, including the bay beyond the walking limit', () => {
    const mesh = new Mesh(new PlaneGeometry(100, 100).rotateX(-Math.PI / 2));
    mesh.userData.bayHit = 'water';
    const camera = new PerspectiveCamera();
    camera.position.set(-33, 5, 0);
    camera.lookAt(-33, 0, -4);
    camera.updateMatrixWorld();
    const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) };
    for (const time of [1, 3.5, 12]) {
        const { water: [x, z] } = pick(mesh, camera, canvas, { clientX: 50, clientY: 50 }, false, time);
        expect(x).toBeCloseTo(-33);
        expect(z).toBeCloseTo(-4 + .8 * waterLevel(x, z, time), 4);
    }
});

test.each([[0, true], [1, true], [1, false]])('batch picking agrees with the complete mesh at amplitude %i, indexed %s', (amplitude, indexed) => {
    const plane = new PlaneGeometry(40, 50, 42, 53).rotateX(-Math.PI / 2);
    const grid = indexed ? plane : plane.toNonIndexed();
    const pos = grid.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, amplitude * Math.sin(pos.getX(i) + pos.getZ(i)));
    const surface = new Mesh(grid);
    surface.position.set(3, 2, -1);
    surface.updateMatrixWorld();
    const accelerated = staticRaycast(grid);
    const origin = new Vector3(3, 6, 9);
    for (const x of [-20, 0, 4.14, 9, 35]) {
        for (const z of [-22, 0, 11]) {
            const ray = new Raycaster(origin, new Vector3(x, 2, z).sub(origin).normalize());
            const hits = [];
            accelerated.call(surface, ray, hits);
            const expected = [];
            surface.raycast(ray, expected);
            expect(hits.map(hit => hit.distance)).toEqual(expected.map(hit => hit.distance));
            expect(grid.drawRange).toEqual({ start: 0, count: Infinity });
        }
    }
    if (!indexed) plane.dispose();
    grid.dispose();
    surface.material.dispose();
});

test('the first tap during travel can stop the player without testing the scenery', () => {
    const scene = new Group();
    const camera = new PerspectiveCamera();
    camera.position.z = 5;
    camera.updateMatrixWorld();
    const player = new Mesh(new BoxGeometry());
    player.userData.bayHit = 'halt';
    const ground = new Mesh(new PlaneGeometry());
    ground.userData.bayHit = 'land';
    const check = jest.spyOn(ground, 'raycast');
    scene.add(player, ground);
    const canvas = { getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }) };
    const tap = { clientX: 50, clientY: 50 };
    expect(pick(scene, camera, canvas, tap, true)).toBe('halt');
    expect(check).not.toHaveBeenCalled();
    player.visible = false;
    expect(pick(scene, camera, canvas, tap, true)).toBeNull();
    expect(check).not.toHaveBeenCalled();
    expect(pick(scene, camera, canvas, tap)).toEqual([0, 0]);
    expect(check).toHaveBeenCalledTimes(1);
});
