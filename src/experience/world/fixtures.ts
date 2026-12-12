import { studio, pier } from './land';
import type { XYZ } from './batch';
export const fixtures = {
    studio: {
        name: 'Nameplate',
        position: [studio.x, studio.floor + 3.655, studio.z + 5] as XYZ,
        yaw: 0,
        offset: 0.52,
    },
    dock: {
        name: 'Archive',
        position: [-16.56, pier.deck + 0.21, pier.z + 1.43] as XYZ,
        yaw: 2.63,
        offset: 1.42,
    },
    mail: {
        name: 'Postbox',
        position: [studio.x + 1.975, studio.floor, studio.z + 5.63] as XYZ,
        yaw: -0.23,
        offset: 1.87,
    },
};
export type Fixture = keyof typeof fixtures;
export const fixtureIds = Object.keys(fixtures) as Fixture[];
