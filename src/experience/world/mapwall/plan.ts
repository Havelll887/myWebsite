import { pier, studio, tower, workshop } from '../land';

// Cabin space, +Z towards the front door. The right shelf and clock own x >= 8.88.
export const mapWall = {
    min: [0.91, 0.33, -10.3],
    max: [8.88, 4.12, -9.64],
    bookcase: 2.125,
    frame: { x: 6.105, y: 2.435, z: -10.237, width: 4.8, height: 2.13 },
    paper: { width: 4.61, height: 1.95, z: -10.18 },
    stand: [6.105, 0.33, -8.32],
} as const;

// Oblique harbour view from offshore. North points left, east points up.
// Shared by the offline illustration and the future map hit points, in pixels.
export const plate = { width: 2048, height: 864 };
export function projectCoast(x: number, z: number) {
    return { u: (z + 101) * 15.5, v: 365 - x * 8.4 };
}

function pin(site: { x: number; z: number }) {
    const { frame, paper } = mapWall;
    const { u, v } = projectCoast(site.x, site.z);
    return [
        frame.x + (u / plate.width - 0.5) * paper.width,
        frame.y + (0.5 - v / plate.height) * paper.height,
        paper.z,
    ] as const;
}

export const mapAnchors = {
    chart: [mapWall.frame.x, mapWall.frame.y, mapWall.paper.z],
    lighthouse: pin(tower),
    workshop: pin(workshop),
    cabin: pin(studio),
    pier: pin(pier),
} as const;
