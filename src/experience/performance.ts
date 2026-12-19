import { MathUtils } from 'three';
import type { Goal } from './player/motion';
import { studio } from './world/land';
import { layout } from './world/studioPlan';

export const quality = [
    { dpr: 0.8, shadow: 512, grass: 0.35, flowerShadowDistance: 0 },
    { dpr: 1.1, shadow: 1024, grass: 0.65, flowerShadowDistance: 6 },
    { dpr: 1.5, shadow: 2048, grass: 1, flowerShadowDistance: 12 },
];

export function initialQuality(cores: number, memory?: number) {
    if ((cores && cores <= 4) || (memory && memory <= 2)) return 0;
    return cores <= 8 || (memory && memory <= 4) ? 1 : 2;
}

// Require consecutive slow windows. Ignore stalls during loading or tab switches.
export class FrameBudget {
    private seconds = 0;
    private frames = 0;
    private streak = 0;

    sample(dt: number, tier: number) {
        if (dt <= 0 || dt > 0.25) return tier;
        this.seconds += dt;
        this.frames++;
        if (this.seconds < 2) return tier;
        const fps = this.frames / this.seconds;
        this.frames = this.seconds = 0;
        if (tier > 0 && fps < (tier === 2 ? 47 : 33)) {
            this.streak = Math.min(0, this.streak) - 1;
        } else if (tier < 2 && fps > (tier === 0 ? 50 : 65)) {
            this.streak = Math.max(0, this.streak) + 1;
        } else this.streak = 0;
        if (this.streak > -2 && this.streak < 5) return tier;
        const next = tier + Math.sign(this.streak);
        this.streak = 0;
        return next;
    }
}

// Coordinates relative to the cabin. Include the west deck and all three doors.
export function distanceToCabin(x: number, z: number) {
    return Math.hypot(Math.max(layout.rail - x, 0, x - layout.east),
        Math.max(layout.back - z, 0, z - layout.porch));
}

function nearCabin(x: number, z: number) {
    return distanceToCabin(x - studio.x, z - studio.z) < 13;
}

export function approachingCabin(x: number, z: number, goal: Goal | null) {
    if (nearCabin(x, z)) return true;
    if (typeof goal === 'string') return goal !== 'dock' && goal !== 'shallows';
    return goal !== null && nearCabin(goal[0], goal[1]);
}

// Fade over the outer three metres. Damping also covers a sudden quality change.
export function flowerShadowCoverage(previous: number, distance: number, tier: number, dt: number) {
    const edge = quality[tier].flowerShadowDistance;
    const target = 1 - MathUtils.smoothstep(distance, edge - 3, edge);
    const next = MathUtils.damp(previous, target, 9, Math.min(dt, 0.1));
    return Math.abs(next - target) < 0.002 ? target : next;
}
