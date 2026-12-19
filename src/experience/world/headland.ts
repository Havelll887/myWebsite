import { BufferGeometry, Vector3 } from 'three';
import { ConvexGeometry } from 'three/examples/jsm/geometries/ConvexGeometry.js';
import { Batch, type XYZ } from './batch';
import { ground, randomSource, shore, tower } from './land';

// Small wave-cut ledges at the waterline. The continuous walls themselves
// belong to the terrain, including their physical surface and wet line.
export function headland(b: Batch, pebble: BufferGeometry) {
    const r = randomSource(346);
    const rock = ['#777082', '#8b8186', '#9a8b81', '#777589', '#877883'];
    function rib(from: XYZ, to: XYZ, width: number, depth: number, index: number) {
        const [x, , z] = from;
        const dx = to[0] - x, dz = to[2] - z;
        const span = width / (2 * Math.hypot(dx, dz));
        const points: Vector3[] = [];
        for (const [t, w, bulge] of [[0, .56, 0], [.21, 1, .28], [.73, .9, .36], [1, .55, 0]]) {
            for (const side of [-1, 1]) {
                const edge = w * side * span * (.69 + .42 * r());
                const along = t - .11 * side * w * r();
                const u = x + along * dx + dz * edge;
                const v = z + along * dz - dx * edge;
                const h = from[1] + t * (to[1] - from[1]) + bulge * depth + .13 * r() + .32 * edge;
                points.push(new Vector3(u, h, v), new Vector3(u + .28, h - depth, v - .23));
            }
        }
        const slab = new ConvexGeometry(points);
        b.add(slab, rock[index % rock.length], [0, 0, 0], [1, 1, 1]);
        slab.dispose();
    }
    rib([-34.54,-.43,-71.87], [-30.94,.56,-68.38], 2.86, .95, 2);
    rib([-35.26,-.39,-68.21], [-31.33,1.54,-66.55], 2.28, 1.4, 3);
    rib([-35.38,-.26,-66.89], [-32.96,.47,-66.13], 1.67, .86, 0);
    rib([-34.67,-.31,-64.17], [-32.8,.32,-64.5], 1.06, .58, 1);
    rib([-34.14,-.28,-61.62], [-30.39,1.03,-59.42], 2.25, 1.18, 4);
    rib([-32.29,-.33,-58.04], [-28.61,.75,-56.37], 1.61, .86, 0);
    rib([-31.63,-.34,-56.52], [-28.41,.31,-55.48], 1.56, .74, 2);
    rib([-36.05, -.23, -63.04], [-34.38, .24, -63.64], 1.33, .67, 1);
    rib([-34.88, -.18, -59.43], [-33.86, .11, -59.78], .77, .42, 0);
    for (let i = 0; i < 115; i++) {
        const z = -57.1 + r() * 6.4, x = shore(z) + r() * 2.8;
        const h = .056 + .31 * r() ** 2 * Math.min(1, (-z - 50) / 4);
        const y = ground(x, z);
        if (y > .65) continue;
        b.add(pebble, rock[i % rock.length], [x, y - h * .11, z], [1.42 * h, h * .72, h], [.1, r() * 6, .2]);
    }
    // Set the seaward parapet beyond the camera route, broken at the lookout.
    for (const side of [-1, 1]) for (let j = 0; j < 3; j++) {
        for (let i = 0; i < 4; i++) {
            const z = tower.z + side * (.94 + .37 * i + (j % 2) * .105);
            const x = tower.x - 3.8 + .047 * (z - tower.z) ** 2;
            b.box(j === 2 ? '#b39e83' : rock[i + j], [x, 5.854 + .151 * j, z],
                [j === 2 ? .37 : .315, .146, .36], [.012 * r(), -.09 * (z - tower.z), 0]);
        }
    }
}
