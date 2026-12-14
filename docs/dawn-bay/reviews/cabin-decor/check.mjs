/** Run from the project root with node docs/dawn-bay/reviews/cabin-decor/check.mjs. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Box3, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const data = await readFile(new URL('../../../../public/models/cabin-decor.glb', import.meta.url));
const { scene, cameras, animations } = await new GLTFLoader().parseAsync(
    data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), ''
);
scene.updateMatrixWorld(true);
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-4, a + ' vs ' + b);
const point = name => scene.getObjectByName(name).getWorldPosition(new Vector3());
const bounds = obj => new Box3().setFromObject(obj, true);
const roots = new Map(scene.children.map(obj => [obj.name, bounds(obj)]));
assert.equal(cameras.length + animations.length, 0);
assert.equal(roots.size, 6);
let draws = 0, tris = 0;
scene.traverse(obj => {
    assert.ok(!obj.isLight && !obj.isCamera);
    if (!obj.isMesh) return;
    draws++;
    const { attributes, index } = obj.geometry;
    const { position, normal, color } = attributes;
    assert.ok(normal.count === position.count && color.count === position.count && !obj.material.map);
    for (const attr of [position, normal, color]) assert.ok(attr.array.every(Number.isFinite));
    assert.ok(index.array.every(i => i < position.count));
    tris += index.count / 3;
});
console.log({ draws, tris, bytes: data.length });
for (const [name, x, z, radius, yaw] of [
    ['TerraceChairA', -5.92, -6.95, .53, -2.05],
    ['TerraceChairB', -5.96, -8.8, .53, -.895],
    ['TerraceTable', -6.96, -7.91, .45],
    ['TerraceDaisies', -6.38, -6.25, .22],
]) {
    const obj = scene.getObjectByName(name);
    near(obj.position.distanceTo(new Vector3(x, .33, z)), 0);
    // Only the woven mat is allowed outside the table's collision square.
    obj.traverse(child => {
        if (!child.isMesh) return;
        const p = child.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
            const v = new Vector3().fromBufferAttribute(p, i).applyMatrix4(child.matrixWorld);
            if (v.y > .35) assert.ok(Math.max(Math.abs(v.x - x), Math.abs(v.z - z)) < radius, name);
        }
    });
    if (yaw === undefined) continue;
    const seat = obj.getObjectByName(name + 'Seat');
    const at = point(seat.name);
    near(seat.position.distanceTo(new Vector3(0, .48, .09)), 0);
    near(seat.getWorldDirection(new Vector3()).distanceTo(new Vector3(Math.sin(yaw), 0, Math.cos(yaw))), 0);
    const ray = new Raycaster(at.clone().add(new Vector3(0, 1, 0)), new Vector3(0, -1, 0));
    const [hit] = ray.intersectObject(obj, true);
    near(hit.point.distanceTo(at), 0);
    assert.equal(hit.object.name, name + 'Cloth');
    const copy = obj.clone();
    copy.position.set(0, 0, 0);
    copy.quaternion.identity();
    copy.updateMatrixWorld(true);
    near(bounds(copy).min.y, 0);
}
for (const [name, box] of roots) {
    near(box.min.y, .33);
    console.log(name, ...[box.min, box.max].map(p => p.toArray().map(v => +v.toFixed(4))));
}
const cabinet = roots.get('FrontWindowConsole');
near(cabinet.min.x, 8.25);
near(cabinet.max.x, 10.55);
near(cabinet.min.z, 4.62);
near(cabinet.max.z, 5.09);
near(point('FrontWindowVinyl').y, 1.2);
near(point('FrontWindowTea').y, 1.12);
near(point('TeaService').y, .782);
assert.ok(roots.get('EntryRunner').max.y < .355);

// Check the approach and return routes plus the window-side walk.
// The table's bounding box conservatively includes its round mat.
roots.delete('EntryRunner');
const paths = [
    [[.32, -2.5], [-6.1, -2.5], [-6.1, -5.36]],
    [[-6.1, -5.36], [-4.48, -5.36], [-4.48, -9.4]],
    [[-6.1, -2.5], [-6.1, -.15], [-4.48, -.15], [-4.48, 6.8], [4, 6.8]],
    [[4, 6.8], [4, -.85]],
    [[4, 3.55], [9.4, 3.55], [11.95, 3.1], [16.64, 3.1]],
];
for (const path of paths) {
    let gap = Infinity;
    for (let j = 1; j < path.length; j++) {
        const [x, z] = path[j - 1], [u, v] = path[j];
        const n = Math.ceil(Math.hypot(u - x, v - z) / .05);
        for (let i = 0; i <= n; i++) {
            const p = new Vector3(x + i / n * (u - x), .6, z + i / n * (v - z));
            for (const box of roots.values()) gap = Math.min(gap, box.distanceToPoint(p));
        }
    }
    console.log('Closest approach (m)', gap.toFixed(3));
    assert.ok(gap > .63);
}
