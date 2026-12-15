/* eslint-env jest */
import { Box3, Matrix4, PerspectiveCamera, Vector3 } from 'three';
import { squareScene } from './square';
import { createDiorama } from './index';
import { createDioramaLabels } from './labels';
import { createDioramaMarkers } from './markers';
import { bypass, cycle, depot, direct, dispatch, forecourt, street, viaduct } from './plan';

// The shared Batch imports this ESM-only helper for cushions. This model uses
// the other primitives, so Jest's CommonJS transform need not load the addon.
jest.mock('three/examples/jsm/geometries/RoundedBoxGeometry.js', () => ({}));

test('the two figures approach and separate, and the officer joins them only after arrival', () => {
    const { people, update } = squareScene();
    const bounds = new Box3(), matrix = new Matrix4();
    function pose(time) {
        update(time);
        const positions = [];
        for (let i = 0; i < people.count; i++) {
            people.getMatrixAt(i, matrix);
            positions.push(new Vector3().setFromMatrixPosition(matrix));
        }
        return { width: bounds.setFromPoints(positions).getSize(new Vector3()).x, parts: people.count };
    }
    try {
        const gesture = pose(5);
        expect(pose(6.42).width).toBeLessThan(gesture.width);
        expect(pose(7.5).width).toBeGreaterThan(gesture.width);
        expect(pose(15.9).parts).toEqual(gesture.parts);
        expect(pose(18).parts).toBeGreaterThan(gesture.parts);
        expect(pose(21).width).toBeGreaterThan(gesture.width);
        expect(pose(23).parts).toEqual(gesture.parts);
    } finally {
        people.geometry.dispose();
        people.material.dispose();
        people.dispose();
    }
});

test('the patrol leaves after the argument escalates and returns without jumping at the loop', () => {
    expect(dispatch(4)).toMatchObject({ stage: 'argument', guidance: 0 });
    expect(dispatch(6.4)).toMatchObject({ stage: 'reported', progress: 0, guidance: 0 });
    expect(dispatch(12)).toMatchObject({ stage: 'responding', progress: 0.5, guidance: 1 });
    expect(dispatch(16)).toMatchObject({ stage: 'onsite', progress: 1 });
    expect(dispatch(22)).toMatchObject({ stage: 'resolved', progress: 1, guidance: 0 });
    expect(dispatch(cycle)).toEqual(dispatch(0));
    const model = createDiorama();
    try {
        const position = time => {
            model.update(time);
            return new Vector3().setFromMatrixPosition(model.anchors.patrol.matrix);
        };
        expect(position(7.9).distanceTo(new Vector3(...depot))).toBeLessThan(0.001);
        expect(position(12).distanceTo(bypass.getPointAt(0.5))).toBeLessThan(0.001);
        expect(position(18).distanceTo(new Vector3(...forecourt))).toBeLessThan(0.001);
        expect(position(28.01).distanceTo(position(27.99))).toBeLessThan(0.02);
    } finally {
        model.dispose();
    }
});

test('both underpasses clear the patrol car roof across the width of the bridge', () => {
    const span = viaduct.getSpacedPoints(500);
    for (const path of [direct, bypass]) {
        const road = path.getSpacedPoints(200);
        const crossing = span.filter(p => road.some(q => Math.hypot(p.x - q.x, p.z - q.z) < 0.19));
        expect(crossing.length).toBeGreaterThan(0);
        // 71 mm deck thickness, 116.5 mm patrol car including its lightbar.
        expect(Math.min(...crossing.map(p => p.y)) - 0.071 - street).toBeGreaterThan(0.1165);
    }
});

test('the incident label tracks the response and clears after the square is calm', () => {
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
        for (const [time, title, status] of [[4, '发生口角', '待命'], [6.4, '双方推搡', '已接警'],
            [10, '肢体冲突', '出警中'], [18, '现场劝阻', '已到场'], [22, '双方分开', '已处置']]) {
            model.update(time);
            labels.update(camera);
            expect(svg.textContent).toContain(title);
            expect(svg.textContent).toContain(status);
            expect(svg.textContent).toContain(model.telemetry.bridgeCars + ' 辆在桥');
            const report = svg.querySelector('[data-mark]').closest('svg > g');
            expect(report.style.display).toBe('');
            expect(report.firstElementChild.style.opacity).toBe('1');
        }
        model.update(24);
        labels.update(camera);
        expect(svg.querySelector('[data-mark]').closest('svg > g').style.display).toBe('none');
    } finally {
        labels.dispose();
        model.dispose();
    }
    expect(container.childElementCount).toBe(0);
});

test('room markers shrink in perspective, stay on their pins, and leave no overlay on disposal', () => {
    // jsdom does not rasterise text. Exercise the real scene and perspective projection.
    const context = {
        clearRect() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() {}, stroke() {},
        save() {}, restore() {}, translate() {}, scale() {}, fillRect() {}, fillText() {},
        createLinearGradient: () => ({ addColorStop() {} }), measureText: () => ({ width: 112 }),
    };
    const draw = jest.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
    const originalPath = window.Path2D;
    window.Path2D = class {};
    const model = createDiorama();
    const markers = createDioramaMarkers(model, false);
    const camera = new PerspectiveCamera(62, 16 / 9, .085, 380);
    const bridge = model.root.getObjectByName('Diorama-bridge');
    const car = model.root.getObjectByName('Diorama-car');
    const face = bridge.children[1];
    const target = bridge.getWorldPosition(new Vector3());
    function widthAt(distance) {
        camera.position.copy(target);
        camera.position.z += distance;
        camera.lookAt(target);
        camera.updateMatrixWorld();
        markers.update(camera, 1);
        const point = x => face.localToWorld(new Vector3(x, 0, 0)).project(camera).x;
        return point(.4) - point(-.4);
    }
    try {
        expect(widthAt(4) / widthAt(8)).toBeCloseTo(2);
        expect(face.material.depthTest).toBe(true);
        expect(face.geometry.parameters.width).toBeLessThan(1);
        const rotation = face.quaternion.clone();
        camera.position.x += 4;
        markers.update(camera, 1);
        expect(rotation.angleTo(face.quaternion)).toBeGreaterThan(.1);
        expect(bridge.getWorldPosition(new Vector3())).toEqual(target);
        for (const t of [6, 23]) {
            model.update(t - .0001);
            markers.update(camera, 1);
            const before = car.position.clone();
            model.update(t);
            markers.update(camera, 1);
            expect(car.position.distanceTo(before)).toBeLessThan(.0001);
        }
        markers.update(camera, 0);
        expect(bridge.visible).toBe(false);
    } finally {
        markers.dispose();
        model.dispose();
        draw.mockRestore();
        if (originalPath) window.Path2D = originalPath;
        else delete window.Path2D;
    }
    expect(bridge.parent).toBeNull();
    expect(car.parent).toBeNull();
});

test('the scan crosses from the mountains to the estuary and returns after resolution', () => {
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
        const anchor = model.anchors.plaza.getWorldPosition(new Vector3());
        expect(anchor.x).toBeCloseTo(6.437);
        expect(anchor.y).toBeCloseTo(1.194);
        expect(anchor.z).toBeCloseTo(-3.463);
    } finally {
        model.dispose();
    }
});
