import { Camera, Object3D, Raycaster, Vector2 } from 'three';
import type { Fixture } from '../world/fixtures';
import { onBoards, pier, surface, type XZ } from '../world/land';
import { clearance, walkingTarget } from './motion';

export type Selection = Fixture | 'dock' | XZ | 'water' | 'edge' | 'blocked' | 'halt';

// One ray per confirmed tap. The nearest solid surface wins, so terrain does not
// steal a click on the pier and props cannot be selected through a building.
export function pick(
    scene: Object3D,
    camera: Camera,
    canvas: HTMLCanvasElement,
    e: PointerEvent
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
        if (obj.visible && obj.userData.bayHit) solids.push(obj);
    });
    const hits = ray.intersectObjects(solids, false);
    // The occluded silhouette is visible and can still stop navigation.
    const hit = hits.find(({ object }) => object.userData.bayHit === 'halt') ?? hits[0];
    if (!hit) return null;
    const { x, z } = hit.point;
    const kind = hit.object.userData.bayHit;
    if (kind === 'solid') return null;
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
        if (clearance(x, z) < 0) return 'edge';
        return walkingTarget(x, kind === 'pier' ? pier.z : z) ?? 'blocked';
    }
    return kind;
}
