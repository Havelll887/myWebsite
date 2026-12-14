/** Run from the project root with node docs/dawn-bay/reviews/cabin-decor/check.mjs. */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { Box3, Raycaster, Vector3 } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const data = await readFile(new URL('../../../../public/models/cabin-decor.glb', import.meta.url));
// Node has no bitmap decoder. Read the actual embedded PNG headers here.
// The Blender preview separately decodes the images and renders the materials.
globalThis.self = globalThis;
globalThis.createImageBitmap = async blob => {
    const png = Buffer.from(await blob.arrayBuffer());
    assert.equal(blob.type, 'image/png');
    assert.equal(png.toString('hex', 0, 8), '89504e470d0a1a0a');
    return { width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
};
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
    assert.ok(normal.count === position.count && color.count === position.count);
    const mat = obj.material;
    if (['BayDecor_Teak', 'BayDecor_Canvas', 'BayDecor_Jute'].includes(mat.name)) {
        const maps = mat.name === 'BayDecor_Teak' ? [mat.map] : [mat.map, mat.normalMap];
        for (const { image } of maps) {
            assert.equal(image.width, 256);
            assert.equal(image.height, 256);
        }
        assert.ok(attributes.uv.count === position.count && attributes.uv.array.every(Number.isFinite));
    }
    for (const attr of [position, normal, color]) assert.ok(attr.array.every(Number.isFinite));
    assert.ok(index.array.every(i => i < position.count));
    tris += index.count / 3;
});
console.log({ draws, tris, bytes: data.length });
for (const [name, x, z, radius, yaw] of [
    ['TerraceChairA', -5.98, -6.9, null, -1.71],
    ['TerraceChairB', -6.13, -9.01, null, -1.405],
    ['TerraceTable', -6.36, -7.94, .45],
    ['TerraceDaisies', -6.66, -6.24, .22],
]) {
    const obj = scene.getObjectByName(name);
    near(obj.position.distanceTo(new Vector3(x, .33, z)), 0);
    // The table's woven mat can extend beyond its collision square.
    if (radius) obj.traverse(child => {
        if (!child.isMesh || child.name === 'TerraceJute') return;
        const p = child.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
            const v = new Vector3().fromBufferAttribute(p, i).applyMatrix4(child.matrixWorld);
            if (v.y > .35) assert.ok(Math.max(Math.abs(v.x - x), Math.abs(v.z - z)) < radius, name);
        }
    });
    if (yaw === undefined) continue;
    assert.equal(obj.getObjectByName(name + 'Cloth').material.name, 'BayDecor_Canvas');
    assert.equal(obj.getObjectByName(name + 'Wood').material.name, 'BayDecor_Teak');
    assert.ok(obj.getObjectByName(name + 'Brass').material.metalness > .5);
    const seat = obj.getObjectByName(name + 'Seat');
    near(seat.position.distanceTo(new Vector3(0, .43356, .09)), 0);
    near(seat.getWorldDirection(new Vector3()).distanceTo(new Vector3(Math.sin(yaw), 0, Math.cos(yaw))), 0);
    for (const anchor of ['Head', 'Seat', 'Heel']) {
        const at = point(name + anchor);
        const ray = new Raycaster(at.clone().add(new Vector3(0, 1, 0)), new Vector3(0, -1, 0));
        const [hit] = ray.intersectObject(obj, true);
        near(hit.point.distanceTo(at), 0);
        assert.equal(hit.object.name, name + 'Cloth');
    }
    const copy = obj.clone();
    copy.position.set(0, 0, 0);
    copy.quaternion.identity();
    copy.updateMatrixWorld(true);
    const local = bounds(copy);
    near(local.min.y, 0);
    // Both arcs touch the floor at the origin and rise equally fore and aft.
    const wood = copy.getObjectByName(name + 'Wood');
    const mat = scene.getObjectByName('TerraceJute');
    for (const x of [-.358, .358]) {
        for (const z of [-.55, -.32, 0, .32, .55]) {
            const ray = new Raycaster(new Vector3(x, -.1, z), new Vector3(0, 1, 0));
            const [hit] = ray.intersectObject(wood);
            const expected = 1.39 - Math.sqrt(1.39 ** 2 - z ** 2);
            assert.ok(Math.abs(hit.point.y - expected) < .001);
        }
    }
    const vertices = wood.geometry.attributes.position;
    for (let i = 0; i < vertices.count; i++) {
        const p = new Vector3().fromBufferAttribute(vertices, i);
        if (p.y > .05) continue;
        mat.worldToLocal(obj.localToWorld(p));
        assert.ok(Math.hypot(p.x, p.z) > .772, name + ' rocker touches the rug');
    }
    // Probe the back, seat, fold, calf and heel across the width of the pad.
    for (const z of [-.4, -.28, -.15, 0, .17, .398, .53, .66, .768, .785]) {
        for (const x of [-.28, 0, .28]) {
            const ray = new Raycaster(new Vector3(x, 1.2, z), new Vector3(0, -1, 0));
            const [top] = ray.intersectObject(copy, true);
            assert.equal(top.object.name, name + 'Cloth');
            assert.ok(top.point.y > .31);
        }
    }
    const actual = roots.get(name);
    const table = point('TerraceTable');
    const clearance = Math.max(table.z - actual.max.z, actual.min.z - table.z) - .44;
    assert.ok(clearance > .07);
    console.log(name, 'minimum side clearance (m)', clearance.toFixed(3));
    const [cx, cz, halfX, halfZ] = name.endsWith('A')
        ? [-6.04, -6.891, .793, .532] : [-6.19, -9.012, .8, .533];
    const collider = new Box3(new Vector3(cx-halfX, .3, cz-halfZ), new Vector3(cx+halfX, 1.45, cz+halfZ));
    assert.ok(collider.containsBox(actual));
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
assert.equal(scene.getObjectByName('TerraceJute').material.name, 'BayDecor_Jute');
assert.equal(scene.getObjectByName('CitrusTea').material.name, 'BayDecor_Glaze');
assert.ok(roots.get('EntryRunner').max.y < .355);

// Check the approach and return routes plus the window-side walk.
// The table's bounding box conservatively includes its oval mat.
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
