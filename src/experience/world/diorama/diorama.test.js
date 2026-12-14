/* eslint-env jest */
import { Box3, Vector3 } from 'three';
import { createDiorama } from './index';
import { bypass, cycle, direct, dispatch, incident, street, viaduct } from './plan';

// The shared Batch imports this ESM-only helper for cushions. This model uses
// the other primitives, so Jest's CommonJS transform need not load the addon.
jest.mock('three/examples/jsm/geometries/RoundedBoxGeometry.js', () => ({}));

test('the low road clears before warning and the return van takes the marked bypass', () => {
    expect(dispatch(6)).toMatchObject({ water: 0, progress: 1 });
    expect(dispatch(8)).toMatchObject({ alert: 1, divert: 0, progress: 1 });
    expect(dispatch(16)).toMatchObject({ alert: 1, divert: 1, returnTrip: true, water: 1 });
    expect(dispatch(24)).toMatchObject({ water: 0, divert: 0, alert: 0, progress: 0 });
    expect(dispatch(cycle)).toEqual(dispatch(0));
    let minDistance = Infinity;
    for (let frame = 0; frame < 10 * cycle; frame++) {
        const state = dispatch(frame / 10);
        if (!state.water) continue;
        const path = state.returnTrip ? bypass : direct;
        const distance = path.getPointAt(state.progress).distanceTo(new Vector3(...incident));
        minDistance = Math.min(minDistance, distance);
    }
    expect(minDistance).toBeGreaterThan(0.45);
});

test('both underpasses clear the van roof across the width of the bridge', () => {
    const span = viaduct.getSpacedPoints(500);
    for (const path of [direct, bypass]) {
        const road = path.getSpacedPoints(200);
        const crossing = span.filter(p => road.some(q => Math.hypot(p.x - q.x, p.z - q.z) < 0.19));
        expect(crossing.length).toBeGreaterThan(0);
        // 71 mm deck thickness, 116.5 mm van including its amber lamps.
        expect(Math.min(...crossing.map(p => p.y)) - 0.071 - street).toBeGreaterThan(0.1165);
    }
});

test('cabinet, miniature and moving fleet occupy the reserved cabin bounds', () => {
    const model = createDiorama();
    try {
        const bounds = new Box3();
        for (const time of [0, 5, 8, 10, 16, 20, 24, cycle]) {
            model.update(time, time % 2);
            bounds.union(new Box3().setFromObject(model.root, true));
        }
        expect(bounds.min.x).toBeCloseTo(1.605);
        expect(bounds.max.x).toBeCloseTo(10.605);
        expect(bounds.min.z).toBeCloseTo(-7);
        expect(bounds.max.z).toBeCloseTo(-2.2);
        expect(bounds.min.y).toBeCloseTo(0.33);
        expect(bounds.max.y).toBeLessThan(2.5);
        const anchor = model.anchors.flood.getWorldPosition(new Vector3());
        expect(anchor.x).toBeCloseTo(4.745);
        expect(anchor.y).toBeCloseTo(1.194);
        expect(anchor.z).toBeCloseTo(-4.19);
    } finally {
        model.dispose();
    }
});
