import { studio, type XZ } from './land';
import { divider, layout, screen } from './studioPlan';
import type { XYZ } from './batch';

// Keep the prompt on the cushion. Offset Ray's hips towards the front edge
// so his short shins clear the upholstery, including the deep cinema sofa.
function chair(x: number, z: number, height: number, yaw: number, observer: number,
    walk: XZ, reach: number, forward: number) {
    return { x, z, height, yaw, observer, walk, reach,
        hipX: x + forward*Math.sin(yaw), hipZ: z + forward*Math.cos(yaw) };
}
export const seats = {
    deskSeat: chair(-1.68, -7.93, .525, -1.94, .54, [-.49, -7.8], 1.31, .148),
    deckA: chair(-6.07, -6.888, .39, -1.71, -2.74, [-4.52, -6.92], 1.72, .646),
    deckB: chair(-6.22, -9.025, .39, -1.405, -.39, [-4.63, -9.01], 1.74, .646),
    porch: chair(14.11, 6.17, .585, 0, -.78, [14.11, 7.25], 1.94, .116),
    gardenSeat: chair(15.6, -9.31, .555, 0, -.89, [14.18, -8.32], 2.11, .092),
    windowSeat: chair(17.59, -7.12, .562, -Math.PI/2, -.68, [16.68, -5.57], 2.03, .104),
    cinema: chair(15.79, .93, .463, Math.PI, -2.39, [13.32, .63], 2.16, .9),
};
export type Seat = keyof typeof seats;
export type CabinPlace = Seat | 'vinyl';
export const seatIds = Object.keys(seats) as Seat[];
const deck = { x: 10.173, z: 4.85, height: .88, walk: [9.98, 3.64] as XZ, reach: 1.98 };
export function isCabinPlace(id: string): id is CabinPlace {
    return id === 'vinyl' || seatIds.includes(id as Seat);
}
export function cinemaSide(x: number) {
    return x > seats.cinema.x ? .626 : -.626;
}
export function cabinTarget(id: CabinPlace) {
    const [x, z] = (id === 'vinyl' ? deck : seats[id]).walk;
    return { x: studio.x + x, z: studio.z + z };
}
export function cabinAnchor(id: CabinPlace): XYZ {
    const p = id === 'vinyl' ? deck : seats[id];
    return [studio.x+p.x, studio.floor+layout.level+p.height+.58, studio.z+p.z];
}
export function nearbyCabin(u: number, v: number): CabinPlace | null {
    if (v >= layout.front)
        return v < layout.porch && Math.abs(u-14.11) < 2.18 ? 'porch' : null;
    if (v < layout.back || u >= layout.east || u < layout.rail) return null;
    if (u < layout.west) {
        for (const id of ['deckA','deckB'] as const) {
            const p = seats[id];
            if (Math.hypot(u-p.x, v-p.z) < p.reach && (id === 'deckA' ? v > -7.94 : v <= -7.94)) return id;
        }
        return null;
    }
    if (v < 4.26 && Math.hypot(u-deck.x, v-deck.z) < deck.reach) return 'vinyl';
    const desk = seats.deskSeat;
    if (Math.hypot(u-desk.x, v-desk.z) < desk.reach && v < -7.06) return 'deskSeat';
    if (u < layout.study) return null;
    if (v < divider.study) {
        for (const id of ['gardenSeat','windowSeat'] as const) {
            const p = seats[id];
            if (Math.hypot(u-p.x, v-p.z) < p.reach) return id;
        }
        return null;
    }
    const sofa = seats.cinema;
    if (Math.hypot(Math.max(0, Math.abs(u-sofa.x)-1.17), v-sofa.z) < sofa.reach ||
        (v < -.8 && u > divider.end && v > divider.cinema)) return 'cinema';
    return null;
}

// Furniture is batched per material. Resolve the actual surface hit rather
// than letting a box around a sofa swallow the journal or the tabletop.
export function cabinHit(name: string, u: number, h: number, v: number): CabinPlace | null {
    if (name === 'DeskChair') return 'deskSeat';
    if (name.startsWith('TerraceChairA')) return 'deckA';
    if (name.startsWith('TerraceChairB')) return 'deckB';
    if (name.startsWith('FrontWindow') || name === 'ConsoleJoinery') return 'vinyl';
    if (name.startsWith('EastCinema')) return 'cinema';
    if (name.startsWith('EastStudy')) {
        if (v < -9.12) return 'gardenSeat';
        if (u > 17.29) return 'windowSeat';
    }
    if (u > 12.13 && u < 16.08 && v > 5.56 && v < 6.41 && h < 1.72) return 'porch';
    if (Math.abs(u-screen.x) < screen.width/2 && Math.abs(h-screen.y) < screen.height/2 &&
        Math.abs(v-screen.z) < .04) return 'cinema';
    return null;
}
