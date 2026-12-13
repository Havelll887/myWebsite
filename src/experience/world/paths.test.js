/* eslint-env jest */
import { passable, walkingTarget } from '../player/motion';
import { ground, paths, roadDistance, roadEdge, surface } from './land';
import { layPaths } from './paving';

test('the approach and east trail keep their surveyed widths and the fork has no grass seam', () => {
    expect(roadEdge(0, -2)).toBeCloseTo(-1.31);
    expect(roadEdge(1.31, -2)).toBeCloseTo(0);
    const eastern = paths[3];
    const [x, z] = eastern[5];
    const dx = eastern[6][0] - x,
        dz = eastern[6][1] - z;
    for (const side of [-1, 1]) {
        const n = (side * 1.03) / Math.hypot(dx, dz);
        expect(roadEdge(x + dx / 2 + n * dz, z + dz / 2 - n * dx)).toBeCloseTo(0, 6);
    }
    expect(roadEdge(...eastern[0])).toBeCloseTo(-1.31);
});

test('trail grades follow each bend and the walkable east route stays clear', () => {
    for (const path of paths.slice(2)) {
        let slope = 0,
            crossfall = 0;
        for (let i = 1; i < path.length; i++) {
            const [a, b] = path[i - 1],
                dx = path[i][0] - a,
                dz = path[i][1] - b;
            const length = Math.hypot(dx, dz),
                count = Math.ceil(length / 0.05);
            let prev = ground(a, b);
            for (let k = 1; k <= count; k++) {
                const x = a + (dx * k) / count,
                    z = b + (dz * k) / count,
                    y = ground(x, z);
                if (roadDistance(x, z) > 1e-5 || (z >= -47.75 && !passable(x, z)))
                    throw Error('blocked trail ' + [x, z]);
                slope = Math.max(slope, (Math.abs(y - prev) * count) / length);
                for (const side of [-1, 1]) {
                    const edge = ground(x + (side * dz) / length, z - (side * dx) / length);
                    crossfall = Math.max(crossfall, Math.abs(y - edge));
                }
                prev = y;
            }
        }
        expect(slope).toBeLessThan(0.34);
        expect(crossfall).toBeLessThan(0.17);
    }
});

test('flagstones are flush with the path and stop short of the first wooden step', () => {
    const gravel = {};
    let nearest = 0,
        highest = 0;
    layPaths(
        {
            add(mesh) {
                if (mesh === gravel) return;
                const p = mesh.attributes.position;
                const center = [p.getX(0), p.getZ(0)];
                expect(walkingTarget(...center)).toEqual(center);
                for (let i = 0; i < p.count; i++) {
                    const x = p.getX(i),
                        z = p.getZ(i);
                    if (x < 27.42 || roadEdge(x, z) > 0) throw Error('stone outside approach ' + [x, z]);
                    nearest = Math.min(nearest, z);
                    highest = Math.max(highest, p.getY(i) - surface(x, z));
                }
            },
        },
        gravel
    );
    expect(nearest).toBeGreaterThan(-12.6);
    expect(nearest).toBeLessThan(-12.45);
    expect(highest).toBeLessThan(0.02);
});
