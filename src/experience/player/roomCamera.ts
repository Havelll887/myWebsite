import { gardenEntry, layout } from '../world/studioPlan';
import {
    gardenPortal, studio, tower, studioShell, trees, stations, furniture, ground, surface, smooth, type Barrier,
} from '../world/land';

const canopyRadius = 3.65;
const trunks = trees.map(([x, z]) => ({ x, z, base: ground(x, z) }));

// A door opening leaves the boom free to travel between two rooms.
function entry(x: number, z: number, dx: number, dz: number, box: Barrier) {
    const a = (box.x - x - box.rx - 0.16) / dx,
        b = (box.x - x + box.rx + 0.16) / dx;
    const c = (box.z - z - box.rz - 0.16) / dz,
        d = (box.z - z + box.rz + 0.16) / dz;
    const enter = Math.max(Math.min(a, b), Math.min(c, d));
    return enter > 0 && enter <= Math.min(Math.max(a, b), Math.max(c, d)) ? enter : Infinity;
}

export function roomCamera(x: number, z: number, yaw: number, pitch: number, zoom: number, gardenOpen = 0) {
    const { rail, east, back, front, west, study } = layout;
    const u = x - studio.x,
        v = z - studio.z;
    const offset = Math.max(rail - u, u - east, back - v, v - front);
    const dx = Math.sin(yaw) || 1e-9,
        dz = Math.cos(yaw) || 1e-9;
    const slope = Math.tan(pitch);
    const mix = 1 - smooth(offset, 0.15, 3.65);
    const outside = zoom * Math.cos(pitch);
    let radius = outside;
    // Ease in at the sides of a canopy, before the lens reaches the branches.
    // Only shorten the boom; keep the chosen yaw, pitch and zoom in the session.
    if (offset > 0) {
        const eye = surface(x, z) + 0.55;
        for (const { x: tx, z: tz, base } of trunks) {
            const along = (tx - x) * dx + (tz - z) * dz;
            if (along <= 0 || along > outside + 4.5) continue;
            const lateral = Math.abs((tx - x) * dz - (tz - z) * dx);
            // The east lane slopes away. A low orbit can clear the trunk
            // but climb into the far half of the crown before reaching the lens.
            const far = Math.min(outside, along + canopyRadius);
            const reach = 0.72 + canopyRadius * smooth(eye - base + far * slope, 1.46, 3.18);
            if (lateral >= reach) continue;
            const influence =
                (1 - smooth(lateral, reach * 0.53, reach)) *
                smooth(offset, 0, 1.6) *
                smooth(along, 0, Math.max(0.45, lateral));
            // Let the camera go under a nearby crown, but keep it clear of
            // the trunk. At a grazing angle only the near arc can interfere.
            const crown = along - Math.sqrt(reach * reach - lateral * lateral);
            const stop = Math.max(0.48, Math.min(3.58, along - 0.78), crown);
            radius = Math.min(radius, outside + (stop - outside) * influence);
        }
    }
    // The lighthouse is solid even when the visitor is behind it.
    if (z < tower.z + zoom + 2) {
        const a = tower.x - x, b = tower.z - z;
        const along = a * dx + b * dz, side = a * dz - b * dx;
        if (along > 0 && Math.abs(side) < 1.86)
            radius = Math.min(radius, Math.max(0.48, along - Math.sqrt(1.86 ** 2 - side ** 2)));
    }
    if (offset > zoom + 1 && radius === outside) return null;
    // Wall returns also matter when circling outside or looking back from the lawn.
    for (const wall of studioShell) radius = Math.min(radius, entry(x, z, dx, dz, wall));
    // The lower garden transom spans the passage. Keep the boom outside the
    // swing until both leaves have cleared it, even when looking in from the lawn.
    const inPortal =
        Math.abs(x - gardenPortal.x) <= gardenPortal.rx + 0.16 &&
        Math.abs(z - gardenPortal.z) <= gardenPortal.rz + 0.16;
    const portal = inPortal ? 0 : entry(x, z, dx, dz, gardenPortal);
    if (portal < radius) {
        // Bring a long boom back through the opening before the closing delay
        // expires. The camera is already on Ray's side when the leaves move.
        const retract = gardenOpen < 1 && !inPortal ? 1 : smooth(portal, 0.9, 2.45);
        radius = portal + (radius - portal) * (1 - retract);
    }
    let minHeight = 0;
    for (const prop of furniture) {
        const distance = entry(x, z, dx, dz, prop);
        if (distance >= radius) continue;
        if (prop.z < studio.z - 9.4 || stations.includes(prop) || prop.x === studio.x + layout.mailX) {
            radius = distance;
        } else minHeight = Math.max(minHeight, 1.78 * smooth(radius - distance, 0, 0.64));
    }
    if (!mix && radius === outside) return null;
    // The main trusses are higher than the reading room and the west eaves.
    // Apply the lower cap before crossing a doorway, including from the porch.
    const spanMin = Math.min(u, u + dx * radius),
        spanMax = Math.max(u, u + dx * radius);
    const westRoof = 1 - smooth(spanMin, west - 0.8, west + 1.5);
    const eastRoof = smooth(spanMax, study - 1, study + 1);
    const ceiling = Math.min(3.67 - 1.47 * westRoof, 3.67 - 1.06 * eastRoof);
    const roofLimit = ceiling + (1 - mix) * zoom;
    const header = gardenEntry.head - layout.level - 0.18;
    const toDoor = Math.max(Math.abs(u - gardenEntry.center) - gardenEntry.half, Math.abs(v - back));
    const headroom = portal < radius ? header : header + smooth(toDoor, 0.55, 1.35) * zoom;
    const limit = Math.min(roofLimit, headroom);
    radius = Math.min(radius, (limit - 0.67) / slope);
    const distance = radius / Math.cos(pitch);
    const close = 1 - smooth(distance, 0.82, 2.75);
    const height = Math.min(
        limit,
        Math.max(Math.min(minHeight, 0.65 + radius * 0.73), 0.55 + radius * slope + mix * 0.12 + close * 0.98)
    );
    const tilt = -pitch + Math.min(0.275, zoom * 0.074);
    const shoulder = Math.atan2(1.18 + close * 0.25 - height, Math.max(0.64, radius));
    const eyes = 0.18 - pitch * 0.51;
    const aim = eyes + (shoulder - eyes) * smooth(distance, 0.74, 1.53);
    return { radius, height, tilt: tilt + (aim - tilt) * Math.max(mix, 1 - smooth(distance, 1.8, 4.5)) };
}
