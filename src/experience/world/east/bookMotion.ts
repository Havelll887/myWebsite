import { AnimationMixer, LoopOnce, type AnimationAction, type AnimationClip, type Object3D } from 'three';
import { reading } from '../studioPlan';

const { x, z, rx, rz } = reading.table;

// The 24 fps EastPortfolio clip pauses at each finished spread. Its two flexible
// leaves turn on frames 108–136 and 212–240. The cover opens on frames 0–32.
const fps = 24;
const stops = [92, 194, 308];
const folds = [[212, 136], [108, 32]];

export class BookMotion {
    private readonly mixer: AnimationMixer;
    private readonly action: AnimationAction;
    private readonly models: Object3D[];
    private near = false;
    private page = 0;
    private frame = 0;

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
        else if (distance >= 1.15) this.near = false;

        const target = this.near ? stops[this.page] : 0;
        if (this.frame === target) return;

        const stride = dt * fps * (this.near ? 1 : 3);
        let next = this.frame + Math.sign(target - this.frame) * Math.min(Math.abs(target - this.frame), stride);
        if (!this.near) {
            // Fold the current scene and turn back the paper without replaying earlier projects.
            for (const [end, start] of folds) {
                if (this.frame >= end && next < end) next = Math.max(0, next - (end - start));
            }
            this.page = next > 212 ? 2 : next > 108 ? 1 : 0;
        }
        this.frame = next;
        this.action.time = Math.min(next / fps, this.action.getClip().duration);
        this.mixer.update(0);
        for (const model of this.models) model.visible = model.scale.x > 0.001;
    }
}
