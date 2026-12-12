import { studio, studioShell, furniture, smooth, type Barrier } from '../world/land';

// Stop the camera boom at the first solid surface. Only the optically solid
// parts of the studio are considered, so a view through the doorway stays open.
function entry(x: number, z: number, dx: number, dz: number, box: Barrier) {
    const a = (box.x - x - box.rx - 0.16) / dx,
        b = (box.x - x + box.rx + 0.16) / dx;
    const c = (box.z - z - box.rz - 0.16) / dz,
        d = (box.z - z + box.rz + 0.16) / dz;
    const enter = Math.max(Math.min(a, b), Math.min(c, d));
    return enter > 0 && enter <= Math.min(Math.max(a, b), Math.max(c, d)) ? enter : Infinity;
}

export function roomCamera(x: number, z: number, yaw: number, pitch: number, zoom: number) {
    const side = Math.abs(x - studio.x),
        depth = z - studio.z;
    if (side > 4.85 || depth < -3.19 || depth > 8.5) return null;
    const mix = (1 - smooth(depth, 4.55, 8.5)) * (1 - smooth(side, 1.1, 2.9) * smooth(depth, 5.28, 6.35));
    if (!mix) return null;
    const dx = Math.sin(yaw) || 1e-9,
        dz = Math.cos(yaw) || 1e-9;
    const underRoof = depth < 5.34 || (side < 1.28 && dz < 0);
    const maxDistance = zoom + (Math.min(zoom, 3.95) - zoom) * mix;
    const slope = Math.tan(pitch);
    let radius = maxDistance * Math.cos(pitch);
    let minHeight = 0;
    if (underRoof) {
        for (const wall of studioShell) radius = Math.min(radius, entry(x, z, dx, dz, wall));
        // A bookcase or computer can obstruct a low orbit. A high camera passes above it.
        for (const prop of furniture) {
            const distance = entry(x, z, dx, dz, prop);
            if (distance >= radius) continue;
            if (prop.z < studio.z - 2.5) radius = distance;
            else if (prop.z < studio.z - 0.9 && prop.rx > 0.6 && 0.73 + distance * slope < 2.05)
                radius = distance;
            else minHeight = Math.max(minHeight, 1.71 * smooth(radius - distance, 0, 0.67));
        }
    }
    const heightLimit = 2.19 + (1 - mix) * zoom;
    radius = Math.min(radius, (heightLimit - 0.65) / slope);
    const distance = radius / Math.cos(pitch);
    const close = 1 - smooth(distance, 0.82, 2.75);
    // Aim above the brim when the wall brings us close. Keep both the requested
    // yaw and zoom intact. The full orbit returns as the wall clears the sightline.
    const height = Math.min(
        heightLimit,
        Math.max(minHeight, 0.55 + radius * slope + mix * 0.12 + close * 0.98)
    );
    const tilt = -pitch + Math.min(0.275, zoom * 0.074);
    const shoulder = Math.atan2(1.18 + close * 0.25 - height, Math.max(0.64, radius));
    const eyes = 0.18 - pitch * 0.51;
    const aim = eyes + (shoulder - eyes) * smooth(distance, 0.74, 1.53);
    return { radius, height, tilt: tilt + (aim - tilt) * mix };
}
