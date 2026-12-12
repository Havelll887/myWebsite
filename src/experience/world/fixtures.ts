import { displays, type Exhibit } from './studioPlan';
import { studio } from './land';
import type { XYZ } from './batch';
export const fixtures = {
    studio: {
        name: 'Nameplate',
        position: [studio.x, studio.floor + 3.655, studio.z + 5] as XYZ,
        yaw: 0,
        marker: [0.487, 0, 0.102] as XYZ,
    },
    mail: {
        name: 'Postbox',
        position: [studio.x + 1.975, studio.floor, studio.z + 5.63] as XYZ,
        yaw: -0.23,
    },
};
export const fixtureIds = Object.keys(fixtures) as (keyof typeof fixtures)[];
export { displays, exhibits, type Exhibit } from './studioPlan';
export type Fixture = keyof typeof fixtures | Exhibit;

function anchor(id: Exhibit): XYZ {
    const { x, z, height } = displays[id];
    return [studio.x + x, studio.floor + height, studio.z + z];
}
export const promptAnchors: Record<Fixture, XYZ> = {
    studio: [studio.x, studio.floor + 2.52, studio.z + 3.67],
    mail: [fixtures.mail.position[0], studio.floor + 1.76, fixtures.mail.position[2]],
    work: anchor('work'),
    scan: anchor('scan'),
    robot: anchor('robot'),
};
