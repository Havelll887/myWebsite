/* eslint-env jest */
import { Box3, PerspectiveCamera, Vector3 } from 'three';
import { createDiorama } from './index';
import { createDioramaLabels } from './labels';
import { bypass, cycle, depthAt, direct, dispatch, incident, street, viaduct } from './plan';

// The shared Batch imports this ESM-only helper for cushions. This model uses
// the other primitives, so Jest's CommonJS transform need not load the addon.
jest.mock('three/examples/jsm/geometries/RoundedBoxGeometry.js', () => ({}));

test('the low road clears before warning and the return van takes the marked bypass', () => {
    expect(dispatch(6)).toMatchObject({ depth: 10, progress: 1 });
    expect(dispatch(8)).toMatchObject({ alert: 1, divert: 0, progress: 1 });
    expect(dispatch(16)).toMatchObject({ alert: 1, divert: 1, returnTrip: true, depth: 33 });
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

test('simulated depth, event labels and tracked response change together', () => {
    const model = createDiorama();
    const container = document.createElement('div');
    const labels = createDioramaLabels(container, model);
    const svg = container.firstElementChild;
    Object.defineProperties(svg, { clientWidth: { value: 1440 }, clientHeight: { value: 810 } });
    const camera = new PerspectiveCamera(28, 16 / 9, 0.05, 80);
    camera.position.copy(model.root.position).add(new Vector3(1.82, 8.96, 10.28));
    camera.lookAt(model.root.position.clone().add(new Vector3(-0.07, 0.63, 0)));
    camera.updateMatrixWorld();
    try {
        for (const [time, title, status] of [[0, '水深监测', '正常通行'], [6, '积水预警', '准备绕行'],
            [9, '积水警情', '道路封闭'], [16, '积水警情', '绕行中'], [20.9, '积水警情', '封路绕行'],
            [22, '积水回落', '维持封路'], [24, '警情解除', '恢复通行'], [28, '水深监测', '正常通行']]) {
            model.update(time);
            labels.update(camera);
            expect(svg.textContent).toContain(title);
            expect(svg.textContent).toContain(status);
            expect(svg.textContent.replace(/\s/g, '')).toContain(Math.round(depthAt(time)) + 'cm');
            expect(svg.textContent).toContain(model.telemetry.bridgeCars + ' 辆在桥');
            expect(svg.querySelector('[data-mark]').parentNode.firstElementChild.getAttribute('d')).toMatch(/^M0 0H253/);
        }
    } finally {
        labels.dispose();
        model.dispose();
    }
    expect(container.childElementCount).toBe(0);
});

test('the scan crosses from the mountains to the estuary and returns as the water clears', () => {
    expect(dispatch(6).scan).toBeLessThan(-4.5);
    expect(dispatch(9.5).scan).toBeCloseTo(0);
    expect(dispatch(16).scan).toBeGreaterThan(4.5);
    expect(dispatch(25.5).scan).toBeCloseTo(0);
    expect(dispatch(27.99).scan).toBeCloseTo(dispatch(0).scan);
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
