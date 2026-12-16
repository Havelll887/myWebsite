/* eslint-env jest */
import { Bone, Vector3 } from 'three';
import { hipHeight, legLength, poseLeg } from './legs';
import { Companion } from './motion';

test('the knee flexes while the ankle stays planted and the sole stays level', () => {
    const hip = new Bone(), knee = new Bone(), boot = new Bone();
    hip.add(knee);
    knee.add(boot);
    knee.position.z = -0.115;
    const ankle = new Vector3();
    for (const dip of [0, 0.05, 0.10, 0.12]) {
        const back = dip * 0.48;
        const lean = dip * 1.8;
        hip.position.set(0, back, hipHeight - dip);
        poseLeg(hip, knee, boot, back, legLength - dip, 0, lean);
        hip.rotation.x += lean;
        boot.getWorldPosition(ankle);
        expect(ankle.y).toBeCloseTo(0, 5);
        expect(ankle.z).toBeCloseTo(0.16, 5);
        expect(hip.rotation.x + knee.rotation.x + boot.rotation.x).toBeCloseTo(0);
        if (dip >= 0.1) expect(knee.rotation.x).toBeGreaterThan(Math.PI / 2);
    }
});

test('push-off extends before flight and impact speed controls the landing dip', () => {
    const ray = new Companion();
    ray.jump();
    let load = 0, compression = 0, impact = 0;
    for (let i = 0; i < 140; i++) {
        ray.step(1 / 90);
        if (ray.preparing) load = Math.max(load, ray.compression);
        if (ray.airborne) {
            expect(ray.compression).toBe(0);
            impact = -ray.verticalSpeed;
        }
        if (ray.landing) compression = Math.max(compression, ray.compression);
    }
    expect(load).toBeCloseTo(0.1, 2);
    expect(compression).toBeCloseTo(impact * 0.062 / 2, 2);
    expect(ray.compression).toBe(0);
});
