import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';
import type { XYZ } from '../batch';
import { layout } from '../studioPlan';

// Cabinet coordinates start on the floor. The miniature itself starts at sea level.
export const dioramaPlan = {
    center: [6.105, layout.level, -4.6] as XYZ,
    halfWidth: 4.5, halfDepth: 2.4, sea: 0.8,
    approach: [6.105, layout.level, -1.25] as XYZ,
    focus: [6.105, layout.level + 0.94, -4.6] as XYZ,
};
export const bank = 0.056, street = bank + 0.008;
export const halfX = 4.34, halfZ = 2.24;
export const incident: XYZ = [-1.36, street, 0.41];

export function route(...points: XYZ[]) {
    return new CatmullRomCurve3(points.map(p => new Vector3(...p)));
}

export const rail = route(
    [-3.96, 0.28, -0.38], [-3.97, 0.28, 0.51], [-3.61, 0.28, 1.34],
    [-2.48, 0.28, 1.8], [-0.76, 0.28, 1.79], [0.35, 0.28, 1.58],
    [0.82, 0.28, 1.1], [0.87, 0.28, 0.22],
);
export const viaduct = route(
    [-3.47, street, 1.05], [-3.26, 0.164, 1.04], [-2.94, 0.266, 0.97], [-2.22, 0.28, 0.64],
    [-1.71, 0.28, 0.05], [-1.02, 0.245, -0.39], [-0.07, 0.24, -0.39],
    [0.65, 0.24, -0.43], [1.91, 0.24, -0.66], [3.17, 0.24, -0.89],
    [3.68, 0.15, -0.88], [4.1, street, -0.59],
);
export const depot: XYZ = [-2.92, street, -0.15];
export const hospital: XYZ = [-0.04, street, 0.98];
export const direct = route(
    depot, [-2.32, street, -0.25], [-1.79, street, 0.034], incident,
    [-0.88, street, 0.78], [-0.48, street, 0.92], hospital,
);
export const bypass = route(
    depot, [-3.17, street, 0.35], [-2.91, street, 0.76], [-2.41, street, 1.13],
    [-1.61, street, 1.33], [-0.93, street, 1.26], hospital,
);

// All distances are fractions of measured arc length, including carriage offsets.
export function along(path: CatmullRomCurve3, t: number, side = 0, lift = 0) {
    const p = path.getPointAt(t);
    const tangent = path.getTangentAt(t);
    return new Vector3(p.x - side * tangent.z, p.y + lift, p.z + side * tangent.x);
}

export const cycle = 28;

// Fictional readings at key frames of one drill. The chart, water footprint,
// road signals and status labels all sample the same scenario clock.
const waterSeries = [[0, 0], [4, 0], [6, 10], [9, 25], [11, 31], [14, 36],
    [16, 33], [18, 35], [21, 23], [22, 12], [23, 6], [24, 0], [28, 0]];
const rainfall = [[0, 4], [4, 32], [8, 68], [12, 58], [16, 39], [22, 10], [27, 4], [28, 4]];
function sample(series: number[][], t: number) {
    for (let i = 1; i < series.length; i++) {
        const [end, value] = series[i];
        if (t <= end) {
            const [start, previous] = series[i - 1];
            return MathUtils.lerp(previous, value, (t - start) / (end - start));
        }
    }
    return 0;
}
export function depthAt(seconds: number) {
    return sample(waterSeries, MathUtils.euclideanModulo(seconds, cycle));
}

export function dispatch(seconds: number) {
    const t = MathUtils.euclideanModulo(seconds, cycle);
    const ramp = (a: number, b: number) => MathUtils.smoothstep(t, a, b);
    const depth = depthAt(t);
    // Hold the closure through drainage, even as the water drops below the
    // trigger. These timings and levels are only for the miniature.
    const stage = t >= 24 ? 'clear' : t >= 21 ? 'draining' :
        t >= 9 ? 'closed' : depth >= 10 ? 'warning' : 'watch';
    // The van reaches the clinic before the low road floods. The return journey
    // only starts once the high route has lit up. No timer or frame history.
    return {
        time: t,
        // A single plane traverses the miniature as the incident opens and clears.
        scan: MathUtils.lerp(-5, 5, ramp(6, 13) * (1 - ramp(23, 28))),
        stage, depth, rain: Math.round(sample(rainfall, t)),
        water: depth / 36,
        alert: ramp(5.95, 6) * (1 - ramp(23.85, 24)),
        divert: ramp(10, 11) * (1 - ramp(23.5, 24)),
        returnTrip: t >= 9 && t < 25,
        progress: t < 9 ? ramp(0.5, 5.9) : 1 - ramp(11.1, 21),
    } as const;
}
