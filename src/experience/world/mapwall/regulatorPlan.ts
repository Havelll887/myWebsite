// Drop-in dimensions for the tall case, including the 0.33 m finished floor.
// The movement and its hit plane must switch to these measurements together.
export const regulator = {
    pivot: { y: 2.735, z: 0.07 },
    dialScale: 0.77,
    suspension: 2.34,
    length: 1.34,
    amplitude: 0.078,
    view: { centerY: 2.08, halfHeight: 2.01 },
} as const;

export const regulatorFace = {
    x: 10.66,
    y: 0.33 + regulator.pivot.y,
    z: -9.61,
    radius: 0.456 * regulator.dialScale,
} as const;
