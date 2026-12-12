// All indoor dimensions are relative to the centre of the cabin. The approach
// coordinates leave space for a turn before Ray reaches the equipment.
export const exhibits = ['work', 'scan', 'robot'] as const;
export type Exhibit = (typeof exhibits)[number];

export const displays = {
    work: {
        name: 'Computer',
        x: -0.26,
        z: -2.15,
        angle: 0,
        height: 2.294,
        rx: 1.46,
        rz: 0.55,
        approach: [-0.72, -0.22],
    },
    scan: {
        name: 'Scanner',
        x: -3.08,
        z: 0.04,
        angle: 0.83,
        height: 2.53,
        rx: 0.88,
        rz: 0.72,
        approach: [-1.46, 1.07],
    },
    robot: {
        name: 'Rover',
        x: 3.06,
        z: -1.43,
        angle: -0.68,
        height: 2.444,
        rx: 0.9,
        rz: 0.88,
        approach: [1.8, 0.22],
    },
} as const;
