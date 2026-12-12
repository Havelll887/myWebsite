import { studio, pier } from './land';
import type { XYZ } from './batch';
export const fixtures = {
    studio: {
        name: 'Nameplate',
        position: [studio.x, studio.floor + 3.655, studio.z + 5] as XYZ,
        yaw: 0,
        marker: [0.487, 0, 0.102] as XYZ,
    },
    dock: {
        name: 'Archive',
        position: [-16.56, pier.deck + 0.21, pier.z + 1.43] as XYZ,
        yaw: 2.63,
        marker: [0, 0.855, -0.225] as XYZ,
    },
    mail: {
        name: 'Postbox',
        position: [studio.x + 1.975, studio.floor, studio.z + 5.63] as XYZ,
        yaw: -0.23,
        marker: [0, 1.128, 0.286] as XYZ,
    },
};
export type Fixture = keyof typeof fixtures;
export const fixtureIds = Object.keys(fixtures) as Fixture[];
