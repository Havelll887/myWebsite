import { layout } from '../world/studioPlan';
import { studio, studioShell, trees, stations, furniture, smooth, type Barrier } from '../world/land';

// A door opening leaves the boom free to travel between two rooms.
function entry(x: number, z: number, dx: number, dz: number, box: Barrier) {
    const a = (box.x - x - box.rx - 0.16) / dx,
        b = (box.x - x + box.rx + 0.16) / dx;
    const c = (box.z - z - box.rz - 0.16) / dz,
        d = (box.z - z + box.rz + 0.16) / dz;
    const enter = Math.max(Math.min(a, b), Math.min(c, d));
    return enter > 0 && enter <= Math.min(Math.max(a, b), Math.max(c, d)) ? enter : Infinity;
}

export function roomCamera(x: number, z: number, yaw: number, pitch: number, zoom: number) {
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
        for (const [tx, tz] of trees) {
            const along = (tx - x) * dx + (tz - z) * dz;
            if (along <= 0 || along > outside + 4.5) continue;
            const lateral = Math.abs((tx - x) * dz - (tz - z) * dx);
            const reach = 0.72 + 3.65 * smooth(0.55 + along * slope, 1.46, 3.18);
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
    if (offset > zoom + 1 && radius === outside) return null;
    // Wall returns also matter when circling outside or looking back from the lawn.
    for (const wall of studioShell) radius = Math.min(radius, entry(x, z, dx, dz, wall));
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
    const limit = ceiling + (1 - mix) * zoom;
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
