import { CatmullRomCurve3, MathUtils, Vector3 } from 'three';
import type { XYZ } from '../batch';
import { cityTable, layout } from '../studioPlan';

// Cabinet coordinates start on the floor. The miniature itself starts at sea level.
export const dioramaPlan = {
    center: [cityTable.x, layout.level, cityTable.z] as XYZ,
    halfWidth: cityTable.rx, halfDepth: cityTable.rz, sea: 0.8,
    approach: [cityTable.x, layout.level, -1.25] as XYZ,
    focus: [cityTable.x, layout.level + 0.94, cityTable.z] as XYZ,
};
export const bank = 0.056, street = bank + 0.008;
export const halfX = 4.34, halfZ = 2.24;
export const incident: XYZ = [0.332, street, 1.137];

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
export const forecourt: XYZ = [-0.04, street, 0.98];
export const direct = route(
    depot, [-2.32, street, -0.25], [-1.79, street, 0.034], [-1.36, street, 0.41],
    [-0.88, street, 0.78], [-0.48, street, 0.92], forecourt,
);
export const bypass = route(
    depot, [-3.17, street, 0.35], [-2.91, street, 0.76], [-2.41, street, 1.13],
    [-1.61, street, 1.33], [-0.93, street, 1.26], forecourt,
);

// All distances are fractions of measured arc length, including carriage offsets.
export function along(path: CatmullRomCurve3, t: number, side = 0, lift = 0) {
    const p = path.getPointAt(t);
    const tangent = path.getTangentAt(t);
    return new Vector3(p.x - side * tangent.z, p.y + lift, p.z + side * tangent.x);
}

export const cycle = 28;

// Fictional public assistance call. The return route crosses the loop boundary,
// so the patrol keeps moving smoothly while the previous event clears.
export function dispatch(seconds: number) {
    const t = MathUtils.euclideanModulo(seconds, cycle);
    const ramp = (a: number, b: number) => MathUtils.smoothstep(t, a, b);
    const stage = t < 4 ? 'patrol' : t < 6 ? 'argument' : t < 8 ? 'reported' :
        t < 16 ? 'responding' : t < 21 ? 'onsite' : t < 24 ? 'resolved' : 'patrol';
    const returning = t < 6 || t >= 23;
    return {
        time: t, stage,
        scan: MathUtils.lerp(-5, 5, ramp(6, 13) * (1 - ramp(23, 28))),
        alert: ramp(4, 4.3) * (1 - ramp(23, 24)),
        guidance: ramp(8, 8.4) * (1 - ramp(16, 16.5)),
        returning,
        progress: returning ? 1 - MathUtils.smoothstep(t < 6 ? t + cycle : t, 23, cycle + 3.5)
            : ramp(8, 16),
    } as const;
}
