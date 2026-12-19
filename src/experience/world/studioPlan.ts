// Measurements in metres from the Blender origin. +Z points to the front steps.
// The doors, collisions, placement and the camera all use these local coordinates.
export const layout = {
    west: -3.6,
    east: 18.8,
    back: -10.5,
    front: 5.5,
    study: 11.6,
    rail: -8.4,
    porch: 7.9,
    toe: 9.1,
    stairLeft: -0.4,
    level: 0.33,
    door: 4,
    doorHalf: 1.8,
    sideDoor: -2.5,
    sideHalf: 1.2,
    // Centre of the blue door recessed in the right-hand cedar screen.
    mailX: 10.845,
    mailZ: 5.7,
} as const;
// The rear leaves swing out over the landing, towards negative Z.
export const gardenEntry = {
    center: 12.75,
    half: 0.9,
    hinge: 0.94,
    sweep: 0.96,
    head: 2.83,
    left: 11.49,
    right: 14.01,
    landing: -11.54,
    toe: -12.74,
} as const;
export const divider = { end: 12.95, study: -3.29, cinema: -3.08 } as const;
export const archivePlan = { x: 15.81, z: 4.89, rx: 1.23, rz: .38 } as const;
export const screen = { x: 15.81, y: 2, z: -2.979, width: 3.2, height: 1.8 } as const;
export const reading = {
    north: { x: 16.15, z: -9.65, rx: 2.2, rz: 0.5 },
    east: { x: 17.85, z: -7.35, rx: 0.5, rz: 1.8 },
    table: { x: 15.445, z: -6.875, rx: 0.925, rz: 0.625 },
} as const;
// The sheltered end of the west deck, beyond the open side doors.
export const lounge = {
    first: [-6.04, -6.891],
    second: [-6.19, -9.012],
    table: [-6.36, -7.94],
} as const;
export const cityTable = { x: 6.105, z: -4.6, rx: 4.5, rz: 2.4 } as const;
export const exhibits = ['work', 'scan', 'robot'] as const;
export type Exhibit = (typeof exhibits)[number];

// Half-extents include the rotated housing and peripherals. Leave room for Ray to turn.
export const displays = {
    work: {
        name: 'Computer',
        x: -2.85,
        z: -8.295,
        angle: 1.33,
        height: 2.294,
        rx: 0.49,
        rz: 1.705,
        approach: [-0.94, -6.32],
    },
    scan: {
        name: 'Scanner',
        x: -1.96,
        z: 2.58,
        angle: 1.82,
        height: 2.53,
        rx: 1.27,
        rz: 0.67,
        approach: [-1.04, 0.94],
    },
    robot: {
        name: 'Rover',
        x: 0.28,
        z: 2.64,
        angle: -1.99,
        height: 2.444,
        rx: 0.91,
        rz: 0.9,
        approach: [0.04, 0.78],
    },
} as const;
