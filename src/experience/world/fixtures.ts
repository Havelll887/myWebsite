import { studio, pier } from './land';
import type { XYZ } from './batch';
export const fixtures = {
    studio: {
        position: [studio.x, studio.floor + 3.655, studio.z + 5] as XYZ,
    },
    dock: {
        name: 'Archive',
        position: [-16.56, pier.deck + 0.21, pier.z + 1.43] as XYZ,
        yaw: 2.63,
    },
    mail: {
        name: 'Postbox',
        position: [studio.x + 1.975, studio.floor, studio.z + 5.63] as XYZ,
        yaw: -0.23,
    },
};
export type Fixture = keyof typeof fixtures;
