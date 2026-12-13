// T0 measurements, in metres from the Blender origin. +Z points to the front steps.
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
    mailX: -1.22,
    mailZ: 8.33,
} as const;
// Match the Blender trial placement on the forward half of the terrace.
export const lounge = {
    first: [-5.92, 4.9],
    second: [-5.96, 3.05],
    table: [-6.96, 3.94],
} as const;
export const exhibits = ['work', 'scan', 'robot'] as const;
export type Exhibit = (typeof exhibits)[number];

// Half-extents include the rotated housing and peripherals. Leave room for Ray to turn.
export const displays = {
    work: {
        name: 'Computer',
        x: -2.55,
        z: -8.01,
        angle: 1.33,
        height: 2.294,
        rx: 0.79,
        rz: 1.48,
        approach: [-0.94, -6.32],
    },
    scan: {
        name: 'Scanner',
        x: -2.32,
        z: 2.64,
        angle: 1.82,
        height: 2.53,
        rx: 0.91,
        rz: 0.93,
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
