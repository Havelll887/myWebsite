/* eslint-env jest */
import { DirectionalLight, Fog, HemisphereLight } from 'three';
import { BayTime, daylightAt } from './bayTime';
import { baySun, setDaylight, skyUniforms } from './daylight';

const noon = new Date(2026, 11, 14, 12).getTime();
afterEach(() => jest.restoreAllMocks());

test('system time keeps running under a frozen preview, including on cancel', () => {
    const system = jest.spyOn(Date, 'now').mockReturnValue(noon);
    const time = new BayTime();
    expect(time.automatic).toBe(true);
    expect(time.hours()).toBe(12);
    time.begin();
    time.setMinute(380);
    system.mockReturnValue(noon + 90000);
    expect(time.minute()).toBe(380);
    expect(time.automatic).toBe(false);
    time.finish(false);
    expect(time.automatic).toBe(true);
    expect(time.minute()).toBe(721);
    expect(time.hours()).toBeCloseTo(12.025);
});

test('applying a manual time resumes ticking across midnight, syncing is reversible', () => {
    const system = jest.spyOn(Date, 'now').mockReturnValue(noon);
    const time = new BayTime();
    time.begin();
    time.setMinute(1445);
    expect(time.minute()).toBe(5);
    time.setMinute(-1);
    expect(time.minute()).toBe(1439);
    time.finish(true);
    system.mockReturnValue(noon + 120000);
    expect(time.minute()).toBe(1);
    expect(new BayTime().minute()).toBe(722);
    time.begin();
    time.setMinute(null);
    expect(time.minute()).toBe(722);
    time.finish(false);
    expect(time.minute()).toBe(1);
    time.begin();
    time.setMinute(null);
    time.finish(true);
    expect(time.automatic).toBe(true);
    expect(time.minute()).toBe(722);
});

test('morning and sunset light opposite sides of the cabin, midnight is continuous', () => {
    const sky = new HemisphereLight(), key = new DirectionalLight(), fog = new Fog(0);
    const set = hour => setDaylight(hour, sky, key, fog);
    set(6.33);
    expect(baySun.x).toBeGreaterThan(0);
    set(12);
    const noonY = baySun.y, noonLux = key.intensity;
    expect(daylightAt(12)).toBe(1);
    set(18);
    expect(baySun.x).toBeLessThan(0);
    expect(baySun.y).toBeLessThan(noonY);
    expect(key.position.clone().normalize().distanceTo(baySun)).toBeLessThan(1e-6);
    set(24);
    const before = baySun.clone();
    set(0);
    expect(daylightAt(0)).toBe(0);
    expect(key.intensity).toBeLessThan(noonLux);
    expect(skyUniforms.bayLight.value.z).toBe(1);
    expect(baySun.distanceTo(before)).toBeLessThan(1e-6);
});
