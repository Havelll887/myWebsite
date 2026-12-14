import { AnimationMixer, LoopOnce, type AnimationAction, type AnimationClip, type Object3D } from 'three';
import { reading } from '../studioPlan';

const { x, z, rx, rz } = reading.table;

// The portrait and three projects start rising while their leaf is still turning.
const fps = 24;
const stops = [80, 188, 290, 404];
const turns = [
    { start: 0, end: 32, reveal: 6 },
    { start: 96, end: 124, reveal: 103 },
    { start: 204, end: 232, reveal: 211 },
    { start: 308, end: 336, reveal: 314 },
];

export class BookMotion {
    private readonly mixer: AnimationMixer;
    private readonly action: AnimationAction;
    private readonly models: Object3D[];
    private near = false;
    private page = 0;
    private frame = 0;
    private closeCutoff = 0;

    constructor(root: Object3D, clip: AnimationClip) {
        this.mixer = new AnimationMixer(root);
        this.action = this.mixer.clipAction(clip).setLoop(LoopOnce, 1);
        this.action.paused = true;
        this.action.play();
        this.mixer.update(0);
        // The exported miniatures start collapsed inside the paper. Skip their
        // draw calls and raycasts until the relevant part of the clip begins.
        this.models = root.children.filter((child) => child.scale.x < 0.001);
        this.models.forEach((child) => (child.visible = false));
    }

    turn(direction: -1 | 1) {
        const next = this.page + direction;
        if (!this.near || this.frame !== stops[this.page] || next < 0 || next >= stops.length) return false;
        this.page = next;
        return true;
    }

    // Distances are measured from Ray to the tabletop rectangle in cabin space.
    step(u: number, v: number, dt: number) {
        const distance = Math.hypot(Math.max(0, Math.abs(u - x) - rx), Math.max(0, Math.abs(v - z) - rz));
        if (distance <= 0.8) this.near = true;
        else if (distance >= 1.15 && this.near) {
            this.near = false;
            // No earlier miniature should peek through when skipping back across the leaves.
            this.closeCutoff = turns[this.pageAt(this.frame)].reveal;
        }

        const target = this.near ? stops[this.page] : 0;
        if (this.frame === target) return;

        const stride = dt * fps * (this.near ? 1 : 3);
        let next = this.frame + Math.sign(target - this.frame) * Math.min(Math.abs(target - this.frame), stride);
        if (!this.near) {
            // Fold the current scene and turn back the paper without replaying earlier projects.
            for (let i = turns.length - 1; i > 0; i--) {
                const start = turns[i].start;
                if (this.frame >= start && next < start) next = Math.max(0, next - (start - turns[i - 1].end));
            }
            this.page = this.pageAt(next);
        }
        this.frame = next;
        this.action.time = Math.min(next / fps, this.action.getClip().duration);
        this.mixer.update(0);
        const show = this.near || next > this.closeCutoff;
        for (const model of this.models) model.visible = show && model.scale.x > 0.001;
    }

    private pageAt(frame: number) {
        for (let i = turns.length - 1; i > 0; i--) {
            if (frame > turns[i].start) return i;
        }
        return 0;
    }
}
