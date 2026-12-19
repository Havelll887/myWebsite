/* eslint-env jest */
import { MathUtils } from 'three';
import { Companion } from './motion';
import { lowTarget } from '../world/pier';
import { boatCamera, framing, instrumentView } from './boatCamera';
import { bearingDelta } from './navigation';
import { needleAngle } from '../world/plotter';

function session(pitch) {
    const ray = new Companion();
    [ray.x, ray.z] = lowTarget;
    ray.boatAsset = 'ready';
    return { ray, cameraYaw: -.076, pitch, zoom: 5.6, orbit: 0, dragging: false, landView: null, reduced: false };
}

function view(s) {
    const deck = s.ray.trial.deckView;
    const p = MathUtils.lerp(s.pitch, Math.max(.34, s.pitch), deck);
    const height = .55 + s.zoom * Math.sin(p);
    const radius = s.zoom * Math.cos(p);
    return { yaw: s.cameraYaw, tilt: framing(p, s.zoom, deck, radius, height), radius, height };
}

test.each([.18, .31, .465])('walk / helm transitions are continuous at pitch %s', pitch => {
    const s = session(pitch);
    const { ray } = s;
    const opening = view(s);
    let before = opening, turn = 0, tilt = 0, travel = 0;
    function play(seconds) {
        for (let i = 0; i < seconds * 60; i++) {
            ray.step(1 / 60);
            boatCamera(s, 1 / 60);
            const current = view(s);
            tilt = Math.max(tilt, Math.abs(current.tilt - before.tilt));
            turn = Math.max(turn, Math.abs(bearingDelta(current.yaw - before.yaw)));
            travel = Math.max(travel, Math.hypot(current.radius - before.radius, current.height - before.height));
            before = current;
        }
    }
    ray.trial.use(ray);
    play(6);
    expect(ray.trial.mode).toBe('helm');
    expect(before.yaw).toBeCloseTo(Math.PI / 2, 2);
    ray.trial.use(ray);
    play(8);
    expect(ray.trial.active).toBe(false);
    expect(s.landView).toBeNull();
    expect(before.tilt).toBeCloseTo(opening.tilt, 3);
    expect(before.radius).toBeCloseTo(opening.radius, 3);
    expect(tilt).toBeLessThan(.015);
    expect(turn).toBeLessThan(.03);
    expect(travel).toBeLessThan(.055);
});

test('cancelling with a manual orbit still held never forces a last-frame reset', () => {
    const s = session(.18), { ray } = s;
    ray.trial.use(ray);
    ray.step(.3);
    boatCamera(s, .3);
    s.cameraYaw = -2.44;
    s.zoom = 3.1;
    s.orbit = 1.8;
    ray.trial.cancelAction(ray);
    for (let i = 0; i < 36; i++) {
        ray.step(1 / 60);
        boatCamera(s, 1 / 60);
    }
    expect(ray.trial.active).toBe(false);
    expect(s.cameraYaw).toBe(-2.44);
    expect(s.zoom).toBe(3.1);
    expect(instrumentView(Math.PI / 2, .47, 2.35, 0)).toBe(0);
    expect(instrumentView(Math.PI / 2, .47, 2.35, 1)).toBe(1);
    expect(instrumentView(-Math.PI / 2, .47, 2.35, 1)).toBe(0);
});

test('dial sweeps once per power cycle, then reads knots in both directions', () => {
    const { ray } = session(.31), t = ray.trial;
    t.use(ray);
    for (let i = 0; i < 520; i++) ray.step(.01);
    const zero = .75 * Math.PI;
    expect(needleAngle(t.knots, t.poweredFor, false)).toBeCloseTo(zero, 3);
    expect(needleAngle(0, .59, false)).toBeCloseTo(-zero);
    expect(needleAngle(0, .59, true)).toBeCloseTo(zero);
    expect(needleAngle(0, 1.23, false)).toBeCloseTo(zero);
    t.speed = -10 * 1852 / 3600;
    expect(needleAngle(t.knots, 2, false)).toBeCloseTo(0);
    t.speed = 0;
    t.use(ray);
    ray.step(.01);
    expect(t.poweredFor).toBe(0);
});
