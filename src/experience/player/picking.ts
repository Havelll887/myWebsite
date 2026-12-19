import { Box3, BufferGeometry, Camera, Matrix4, Mesh, Object3D, Raycaster, Vector2, Vector3 } from 'three';
import type { Fixture } from '../world/fixtures';
import { onBoards, seabed, studio, surface, type XZ } from '../world/land';
import { cabinHit } from '../world/cabinPlaces';
import { walkingTarget } from './motion';
import { waterLevel } from '../world/tide';
import { inBay } from './swim';
import { ladder } from '../world/pier';
import { entrance } from './towerVisit';

export type Selection = Fixture | 'dock' | 'ladder' | XZ | { water: XZ } | 'blocked' | 'halt';

// The gaps between the two thin rails count as a tap while within reach.
const grips = new Box3(
    new Vector3(ladder.x - .4, -.1, ladder.z - ladder.half - .12),
    new Vector3(ladder.x + .15, ladder.top + .1, ladder.z + ladder.half + .12)
);

// Keep the render mesh intact. Adjacent triangles in the terrain, trees and
// cabin tend to be close together, so most batches can be skipped per tap.
const pickers = new WeakMap<BufferGeometry, Mesh['raycast']>();
export function staticRaycast(geometry: BufferGeometry): Mesh['raycast'] {
    const cached = pickers.get(geometry);
    if (cached) return cached;
    const { index, attributes: { position } } = geometry;
    const length = index ? index.count : position.count;
    const batch = 3 * 96;
    if (length <= batch) return Mesh.prototype.raycast;
    const point = new Vector3();
    const bounds: Box3[] = [];
    for (let first = 0; first < length; first += batch) {
        const box = new Box3();
        const end = Math.min(first + batch, length);
        for (let i = first; i < end; i++) {
            box.expandByPoint(point.fromBufferAttribute(position, index ? index.getX(i) : i));
        }
        bounds.push(box);
    }
    const cast: Mesh['raycast'] = function (this: Mesh, raycaster, hits) {
        const local = raycaster.ray.clone().applyMatrix4(new Matrix4().copy(this.matrixWorld).invert());
        const { start, count } = geometry.drawRange;
        try {
            for (let i = 0; i < bounds.length; i++) {
                if (!local.intersectsBox(bounds[i])) continue;
                const first = Math.max(i * batch, start);
                const end = Math.min((i + 1) * batch, start + count, length);
                if (first >= end) continue;
                geometry.setDrawRange(first, end - first);
                Mesh.prototype.raycast.call(this, raycaster, hits);
            }
        } finally {
            geometry.setDrawRange(start, count);
        }
    };
    pickers.set(geometry, cast);
    return cast;
}

// One ray per confirmed tap. The nearest solid surface wins, so terrain does not
// steal a click on the pier and props cannot be selected through a building.
export function pick(
    scene: Object3D,
    camera: Camera,
    canvas: HTMLCanvasElement,
    e: PointerEvent,
    haltOnly = false,
    time = 0,
    atLadder = false
): Selection | null {
    const rect = canvas.getBoundingClientRect();
    const ndc = new Vector2(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        1 - ((e.clientY - rect.top) / rect.height) * 2
    );
    const ray = new Raycaster();
    ray.setFromCamera(ndc, camera);
    const solids: Object3D[] = [];
    scene.traverseVisible((obj) => {
        const kind = obj.userData.bayHit;
        if (kind && (!haltOnly || kind === 'halt')) solids.push(obj);
    });
    const hits = ray.intersectObjects(solids, false);
    if (atLadder) {
        const point = ray.ray.intersectBox(grips, new Vector3());
        if (point && ray.ray.origin.distanceTo(point) <= (hits[0]?.distance ?? Infinity)) return 'ladder';
    }
    // The ocean's CPU mesh is flat. Refine its hit against the animated
    // surface before depth sorting, including taps just inside the swash.
    const sea = hits.find(h => h.object.userData.bayHit === 'water');
    if (sea && ray.ray.direction.y < -.13) {
        for (let i = 0; i < 4; i++) {
            const y = waterLevel(sea.point.x, sea.point.z, time);
            sea.distance = (y - ray.ray.origin.y) / ray.ray.direction.y;
            ray.ray.at(sea.distance, sea.point);
        }
        hits.sort((a, b) => a.distance - b.distance);
    }
    // The occluded silhouette is visible and can still stop navigation.
    const hit = hits.find(({ object }) => object.userData.bayHit === 'halt') ?? hits[0];
    if (!hit) return null;
    const { x, z } = hit.point;
    const kind = hit.object.userData.bayHit;
    if (kind === 'lighthouse')
        return [entrance.x, entrance.z];
    if (kind === 'water') {
        if (inBay(x, z) && seabed(x, z) < -.19) return { water: [x, z] };
        if (seabed(x, z) >= -0.19) return walkingTarget(x, z) ?? 'blocked';
        return 'blocked';
    }
    if (kind === 'solid' || kind === 'studio' || kind === 'platform') {
        const seat = cabinHit(hit.object.name, x-studio.x, hit.point.y-studio.floor, z-studio.z);
        if (seat) return seat;
        if (kind === 'solid') return null;
    }
    if (kind === 'platform') {
        // The plank bevel rises 12 mm in 2 mm (normal.y ≈ 0.164). Pick it
        // like the tread, but exclude vertical risers and raised trim.
        if (
            !onBoards(x, z) ||
            !hit.face ||
            hit.face.normal.y < 0.12 ||
            Math.abs(hit.point.y - surface(x, z)) > 0.125
        )
            return 'studio';
        return walkingTarget(x, z) ?? 'blocked';
    }
    if (kind === 'land' || kind === 'pier') {
        return walkingTarget(x, z) ?? 'blocked';
    }
    return kind;
}
