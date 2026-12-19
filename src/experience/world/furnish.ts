import { type Group, Raycaster } from 'three';
import { Batch, XYZ } from './batch';
import { studio } from './land';
import { archivePlan, layout } from './studioPlan';

const wood = '#7a4027',
    oak = '#c27a40',
    brass = '#edab4e',
    metal = '#28334a';
const at = (x: number, y: number, z: number): XYZ => [x + studio.x, y + studio.floor, z + studio.z];

export const lanterns: XYZ[] = [
    at(-5.78, 2.78, -4.3),
    at(-5.78, 2.78, 3.7),
    at(0.52, 4.13, -3.87),
    at(7.48, 4.13, -3.87),
    at(0.52, 4.13, 3.77),
    at(7.48, 4.13, 3.77),
    at(14.8, 2.61, -4.4),
    at(14.8, 2.61, 3.78),
];
export const plants: [string, XYZ, number, number][] = [
    ['Lilies', at(-2.84, 0.33, -0.19), 1.36, 0.16],
    ['Lilies', at(11, 0.33, 4.52), 1.32, -0.32],
];

function archive(b: Batch) {
    const blue = '#244653',
        cream = '#f2da99';
    b.box('#5a3025', at(-3.44, 0.58, -2.936), [2.33, 0.508, 0.521]);
    b.box(oak, at(-3.44, 0.841, -2.93), [2.42, 0.046, 0.601]);
    b.box(wood, at(-3.44, .81, -2.93), [2.385, .022, .578]);
    b.box(brass, at(-3.44, .827, -2.628), [2.351, .006, .005]);
    for (let j = 0; j < 3; j++)
        for (let i = 0; i < 2; i++) {
            const x = -4.012 + i * 1.146,
                h = 0.422 + 0.154 * j;
            b.box('#a85e31', at(x, h, -2.659), [1.109, 0.133, 0.046]);
            b.box('#673227', at(x, h, -2.631), [0.213, 0.079, 0.017]);
            b.box(cream, at(x, h, -2.619), [0.158, 0.047, 0.016]);
            for (const s of [-1, 1]) {
                const grip = x + s * .32;
                for (const end of [-.072, .072]) {
                    b.branch(wood, at(grip + end, h, -2.634), at(grip + end, h, -2.624), .025, 1);
                    b.branch(brass, at(grip + end, h, -2.624), at(grip + end, h, -2.584), .015, .86);
                }
                b.branch(brass, at(grip - .085, h, -2.584), at(grip + .085, h, -2.584), .013, 1);
                b.ellipsoid(brass, at(x + s * .095, h, -2.62), [.006, .006, .005]);
            }
        }
    // A pair of chart tubes and a brass field glass in a stitched case.
    for (let i = 0; i < 3; i++) {
        const z = -2.9 + 0.092 * i;
        b.branch(i === 2 ? '#f1bc64' : cream, at(-4.43, 0.918, z), at(-3.64 + i * 0.113, 0.918, z), 0.052, 1);
        for (const x of [-4.32, -3.988]) b.branch(wood, at(x, 0.918, z), at(x + 0.032, 0.918, z), 0.053, 1);
    }
    for (const x of [-2.71, -2.57]) {
        b.branch(blue, at(x, 0.95, -2.982), at(x, 0.95, -2.717), 0.049, 1.37);
        b.branch(brass, at(x, 0.95, -2.732), at(x, 0.95, -2.707), 0.07, 1);
        b.branch('#1d2841', at(x, 0.95, -2.705), at(x, 0.95, -2.689), 0.055, 1);
    }
    b.box(wood, at(-2.64, 0.893, -2.849), [0.39, 0.072, 0.314]);
}
// Narrow companion bay beside the clock. The bottom drawer, clock case and
// shelf fronts share a plinth line; the miniature sailboat fits the middle bay.
function clockShelf(b: Batch) {
    const x = 9.47;
    const walnut = '#874326';
    const honey = '#ba6937';
    b.box('#583021', at(x, 1.685, -10.249), [1.16, 2.71, 0.075]);
    for (const s of [-1, 1]) {
        b.box(walnut, at(x + s * 0.55, 1.684, -9.963), [0.07, 2.708, 0.56]);
        b.box(honey, at(x + s * 0.55, 1.684, -9.675), [0.046, 2.70, 0.028]);
    }
    b.box(walnut, at(x, 0.581, -9.945), [1.045, 0.491, 0.54]);
    b.box(honey, at(x, 0.61, -9.658), [0.962, 0.31, 0.027]);
    b.box(wood, at(x, 0.61, -9.638), [0.903, 0.245, 0.022]);
    b.ellipsoid(brass, at(x, 0.67, -9.594), [0.091, 0.041, 0.028]);
    for (const h of [0.415, 0.849, 1.369, 1.962, 2.489, 3.038]) {
        b.box(walnut, at(x, h, -9.966), [1.17, 0.062, 0.582]);
        b.box(honey, at(x, h, -9.653), [1.177, 0.048, 0.048]);
    }
    b.box(oak, at(x, 3.092, -9.952), [1.201, 0.053, 0.651]);
}

export function furnish(shell: Group) {
    const b = new Batch();
    clockShelf(b);
    b.place(at(-3.44, .326, -2.936), at(archivePlan.x, layout.level, archivePlan.z), Math.PI, archive);
    // Measure the actual joist or roof underside once, in the GLB's local coordinates.
    const up = new Raycaster();
    // Two hangers meet the metal frame and the glazed roof, not the timber.
    const beams = shell.children.filter(part => /^CabinUpper(Wood|Roof|Metal|Glass)$/.test(part.name));
    up.ray.direction.set(0, 1, 0);
    for (const [x, y, z] of lanterns) {
        const cap = y + 0.92;
        up.ray.origin.set(x - studio.x, cap - studio.floor, z - studio.z);
        const ceiling = up.intersectObjects(beams, false)[0];
        if (!ceiling) continue;
        const top = studio.floor + ceiling.point.y;
        b.branch(metal, [x, cap, z], [x, top, z], 0.018, 1);
        b.pole(brass, [x, top - 0.018, z], 0.065, 0.04, 1);
    }
    return b.geometry();
}
