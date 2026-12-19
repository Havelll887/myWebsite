import { grassEdge, ground, ledgeAt, onBoards, onPier, smooth, surface } from '../world/land';
import { waterLevel } from '../world/tide';
import type { Companion } from './motion';

export type Footing = 'land' | 'wood' | 'dry' | 'wet' | 'water';
export function footing(x: number, z: number, time?: number): Footing {
    if (onPier(x, z) || onBoards(x, z)) return 'wood';
    if (x > 3.5 || x > grassEdge(z) || ledgeAt(x, z)) return 'land';
    const h = ground(x, z);
    if (h < (time === undefined ? 0 : waterLevel(x, z, time))) return 'water';
    return h < 0.31 ? 'wet' : 'dry';
}

export const footprintLimit = 36;
export class Footfalls {
    private cursor = 0;
    readonly prints = Array.from({ length: footprintLimit }, () => ({
        x: 0, z: 0, y: 0, yaw: 0, born: -Infinity, wet: false, wash: 0, deck: false,
    }));
    contact(ray: Companion, t: number) {
        if (ray.airborne || ray.trial.active || ray.swim.afloat || ray.swim.climbing) return null;
        const { x, z, yaw, gait } = ray;
        const kind = footing(x, z, t);
        if ((kind === 'wood' && !ray.swim.wet) || kind === 'land') return kind;
        // Local +X points left on Ray. Stamp the planted boot at heel strike.
        const ahead = 0.2 * smooth(gait.speed, 0, 1.4), side = gait.support * 0.163;
        const a = x - Math.sin(yaw) * ahead - Math.cos(yaw) * side;
        const b = z - Math.cos(yaw) * ahead + Math.sin(yaw) * side;
        const material = footing(a, b, t);
        const deck = material === 'wood' && ray.swim.wet > 0 && onPier(a, b);
        if (material === 'dry' || material === 'wet' || deck) {
            Object.assign(this.prints[this.cursor], {
                x: a, y: surface(a, b), z: b, born: t, yaw, wet: material === 'wet' || ray.swim.wet > 0, wash: 0, deck,
            });
            this.cursor = (this.cursor + 1) % footprintLimit;
        }
        return material;
    }

    update(t: number, dt: number) {
        for (const p of this.prints) {
            if (t - p.born > 13 || p.wash >= 1) continue;
            if (p.wet && (p.wash > 0 || waterLevel(p.x, p.z, t) >= p.y - 0.012))
                p.wash = Math.min(1, p.wash + dt * 4.6);
        }
    }
}
