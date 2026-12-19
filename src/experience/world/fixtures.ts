import { displays, layout, reading, type Exhibit } from './studioPlan';
import { studio } from './land';
import { clockFace } from './clockPlan';
import { articleShelf } from './mapwall/articles';
import type { XYZ } from './batch';
import { cabinAnchor, type CabinPlace } from './cabinPlaces';
export { displays, exhibits, type Exhibit } from './studioPlan';
export type Fixture = 'mail' | 'studio' | 'clock' | 'book' | 'articles' | Exhibit | CabinPlace;
function anchor(id: Exhibit): XYZ {
    const { x, z, height } = displays[id];
    return [studio.x + x, studio.floor + height, studio.z + z];
}
export const promptAnchors: Record<Fixture, XYZ> = {
    deskSeat: cabinAnchor('deskSeat'),
    deckA: cabinAnchor('deckA'),
    deckB: cabinAnchor('deckB'),
    porch: cabinAnchor('porch'),
    gardenSeat: cabinAnchor('gardenSeat'),
    windowSeat: cabinAnchor('windowSeat'),
    cinema: cabinAnchor('cinema'),
    vinyl: cabinAnchor('vinyl'),
    articles: [
        studio.x + articleShelf.x,
        studio.floor + articleShelf.y + articleShelf.hitSize[1] / 2,
        studio.z + articleShelf.z,
    ],
    book: [studio.x + reading.table.x, studio.floor + 1.57, studio.z + reading.table.z],
    clock: [studio.x + clockFace.x, studio.floor + clockFace.y + 0.54, studio.z + clockFace.z],
    studio: [studio.x + layout.door, studio.floor + 2.82, studio.z + layout.front],
    mail: [studio.x + layout.mailX, studio.floor + 2.25, studio.z + layout.mailZ],
    work: anchor('work'),
    scan: anchor('scan'),
    robot: anchor('robot'),
};
