import { displays, layout, reading, type Exhibit } from './studioPlan';
import { studio } from './land';
import { clockFace } from './clockPlan';
import type { XYZ } from './batch';
export { displays, exhibits, type Exhibit } from './studioPlan';
export type Fixture = 'mail' | 'studio' | 'clock' | 'book' | Exhibit;
export const mailbox: XYZ = [studio.x + layout.mailX, studio.floor, studio.z + layout.mailZ];
function anchor(id: Exhibit): XYZ {
    const { x, z, height } = displays[id];
    return [studio.x + x, studio.floor + height, studio.z + z];
}
export const promptAnchors: Record<Fixture, XYZ> = {
    book: [studio.x + reading.table.x, studio.floor + 1.57, studio.z + reading.table.z],
    clock: [studio.x + clockFace.x, studio.floor + clockFace.y + 0.54, studio.z + clockFace.z],
    studio: [studio.x + layout.door, studio.floor + 2.82, studio.z + layout.front],
    mail: [mailbox[0], studio.floor + 1.76, mailbox[2]],
    work: anchor('work'),
    scan: anchor('scan'),
    robot: anchor('robot'),
};
