import { layout } from './studioPlan';

type Opening = 'entry' | 'terrace';

// Measure to the moving area rather than to a point. The side leaves swing
// across the outer 1.26 m of deck already reserved in studioShell.
function proximity(which: Opening, u: number, v: number) {
    if (which === 'entry') {
        const across = Math.max(0, Math.abs(u - layout.door) - layout.doorHalf);
        return Math.hypot(across, v - layout.front - 0.167);
    }
    const across = Math.max(0, Math.abs(v - layout.sideDoor) - layout.sideHalf - 0.04);
    return Math.hypot(across, Math.max(0, u - layout.west, layout.west - 1.26 - u));
}

// Each pair has its own timer and hysteresis. The camera, navigation goal
// and click target never open a door. Both manual and assisted walks use Ray.
export class DoorMotion {
    private progress = 0;
    private hold = 0;

    constructor(private readonly which: Opening) {}

    step(u: number, v: number, dt: number) {
        const distance = proximity(this.which, u, v);
        const entry = this.which === 'entry';
        const range = entry ? 3.2 : 2.7;
        if (distance <= range || (this.hold > 0 && distance < range + 0.45)) {
            this.hold = 0.65;
        } else {
            this.hold = Math.max(0, this.hold - dt);
        }
        // Allow for the player's 4.4 m/s top speed even at low frame rates.
        // Full clearance before the 0.63 m walking footprint reaches the leaf.
        const minimum = (range - distance) / (range - 0.85);
        const change = this.hold > 0 ? dt / (entry ? 0.53 : 0.44) : -dt / 0.83;
        const p = Math.min(1, Math.max(0, minimum, this.progress + change));
        this.progress = p;
        return p * p * (3 - 2 * p);
    }
}
