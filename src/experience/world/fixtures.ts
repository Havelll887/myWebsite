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
export const exhibits = ['work', 'scan', 'robot'] as const;
export type Exhibit = (typeof exhibits)[number];
export type Fixture = keyof typeof fixtures | Exhibit;

export const promptAnchors: Record<Fixture, XYZ> = {
    studio: [studio.x, studio.floor + 2.52, studio.z + 3.67],
    mail: [fixtures.mail.position[0], studio.floor + 1.76, fixtures.mail.position[2]],
    work: [studio.x, studio.floor + 2.294, studio.z - 2.1],
    scan: [studio.x - 2.96, studio.floor + 2.456, studio.z - 1.06],
    robot: [studio.x + 2.96, studio.floor + 2.444, studio.z - 1.06],
};
