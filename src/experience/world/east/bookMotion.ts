import { AnimationMixer, LoopOnce, type AnimationAction, type AnimationClip, type Object3D } from 'three';
import { reading } from '../studioPlan';

const { x, z, rx, rz } = reading.table;

// The GLB owns the timing of the leaf, then the folded skyline, towers and bridge.
// Sample a single playhead in both directions, including reversals mid-turn.
export class BookMotion {
    private readonly mixer: AnimationMixer;
    private readonly action: AnimationAction;
    private near = false;

    constructor(root: Object3D, clip: AnimationClip) {
        this.mixer = new AnimationMixer(root);
        this.action = this.mixer.clipAction(clip).setLoop(LoopOnce, 1);
        this.action.paused = true;
        this.action.play();
        this.mixer.update(0);
    }

    // Ray in cabin space. Separate thresholds keep the book still at the table edge.
    step(u: number, v: number, dt: number) {
        const distance = Math.hypot(Math.max(0, Math.abs(u - x) - rx), Math.max(0, Math.abs(v - z) - rz));
        if (distance <= 0.8) this.near = true;
        else if (distance >= 1.15) this.near = false;

        const duration = this.action.getClip().duration;
        const next = Math.max(0, Math.min(duration, this.action.time + dt * (this.near ? 1 : -1.45)));
        if (next === this.action.time) return;
        this.action.time = next;
        this.mixer.update(0);
    }
}
