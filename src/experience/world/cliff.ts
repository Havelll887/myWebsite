import { MathUtils } from 'three';

const { smoothstep: smooth, lerp, clamp } = MathUtils;
const { sin, cos, abs } = Math;

// Cross-section of the exposed headland. At the point the turf is just
// west of the tower foundation. Towards the beach the shelves widen and
// descend, then meet the untouched sandy slope. Distance is from shore(z).
function exposure(z: number) {
    return smooth(-z, 52, 57);
}
function crest(z: number) {
    const bend = 1 - smooth(-z, 54, 63);
    return 2.05 + 6.35 * bend + 10.5 * smooth(-z, 67, 88)
        + .27 * sin(.94 * z) + .19 * sin(1.65 * z + 1.7);
}
export function rockCover(distance: number, z: number) {
    if (z >= -52 || distance > 15) return 0;
    return exposure(z) * (1 - smooth(distance - crest(z), -.68, .36));
}

export function cliffHeight(x: number, z: number, distance: number, base: number, upland: number) {
    if (z >= -52 || distance < -6 || distance > 17) return base;
    const lip = crest(z);
    if (distance > lip + 3.6) return base;
    const north = smooth(-z, 68, 83);
    const top = lerp(lerp(2.26, 5.8, smooth(-z, 53, 61.6)), upland, north);
    const apron = 1.65 + .38 * sin(.46 * z) + .27 * cos(1.68 * z + .2);
    const joint = z - .36 * distance + .14 * sin(2.1 * x + z);
    // Fissures narrow near the grass. The largest inlet cuts through the
    // southwest strata. Smaller faults break up the long northern wall.
    const cut = 1.51 * (1 - smooth(abs(joint + 61.7), .06, .86))
        + .78 * (1 - smooth(abs(joint + 67.1), .08, .7))
        + .62 * (1 - smooth(abs(joint + 56.4), .06, .64))
        + north * .81 * Math.pow(abs(sin(joint * .45)), 10);
    const shale = .37 * abs(sin(x * .74 + 1.42 * z)) + .17 * sin(3.74 * z - .27 * x)
        + .09 * cos(5.81 * x + 4.57 * z) - .18;
    const t = (distance + apron + (shale - cut) * (1 - smooth(distance, lip - 1.4, lip + .14))) / (lip + apron);
    const phase = .071 * sin(.83 * z + x * .24) + .042 * sin(1.6 * z);
    const terraces = .22 * smooth(t, -.05, .22 + phase)
        + .34 * smooth(t, .24 + phase, .54 + phase)
        + .44 * smooth(t, .51 + phase, 1.03);
    const section = .46 * terraces + .54 * clamp(t, 0, 1);
    const face = top * section + Math.min(0, t) * (lip + apron) * .52;
    const blend = exposure(z) * smooth(distance, -6, -3.2) * (1 - smooth(distance - lip, -.13, 3.6));
    return lerp(base, face, blend);
}
