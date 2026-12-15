import { AnimationMixer, LoopOnce, MathUtils, Vector2, type AnimationAction, type AnimationClip, type Object3D } from 'three';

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
    reading = false;
    page = 0;
    onChange?: () => void;
    // X and height of the turning edge in the book's local frame (metres).
    readonly edge = new Vector2(.52, 0);
    readonly light = { time: { value: 0 }, idle: { value: 0 }, edge: { value: this.edge } };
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

    get busy() {
        return this.frame !== stops[this.page];
    }

    get closed() {
        return this.frame === 0;
    }

    get openAmount() {
        return MathUtils.smoothstep(this.frame, 18, 32);
    }

    open() {
        this.reading = true;
        this.page = 0;
        this.seek(0);
    }

    close() {
        this.reading = false;
        // Don't replay the previous pop-ups as the stack folds shut.
        this.closeCutoff = turns[this.pageAt(this.frame)].reveal;
    }

    turn(direction: -1 | 1) {
        const next = this.page + direction;
        if (!this.reading || this.busy || next < 0 || next >= stops.length) return false;
        this.page = next;
        this.onChange?.();
        return true;
    }

    step(dt: number, reducedMotion = false) {
        const target = this.reading ? stops[this.page] : 0;
        if (this.frame === target) return;
        // Let the curling leaf read clearly, at a slightly slower pace than the pop-up.
        const turning = turns.some(({ start, end }) => this.frame >= start && this.frame <= end);
        const rate = this.reading ? (turning ? 1.13 : 2.1) : 7;
        const stride = reducedMotion ? Infinity : dt * fps * rate;
        let next = this.frame + Math.sign(target - this.frame) * Math.min(Math.abs(target - this.frame), stride);
        if (!this.reading) {
            // Fold the current scene and turn back the paper without replaying earlier projects.
            for (let i = turns.length - 1; i > 0; i--) {
                const start = turns[i].start;
                if (this.frame >= start && next < start) next = Math.max(0, next - (start - turns[i - 1].end));
            }
        }
        this.seek(next);
        if (next === target && this.reading) this.onChange?.();
    }

    private seek(next: number) {
        this.frame = next;
        const { start, end } = turns[this.pageAt(next)];
        const angle = Math.PI * MathUtils.smoothstep(next, start, end);
        const length = start === 0 ? .52 : .49;
        this.edge.set(length * Math.cos(angle), length * Math.sin(angle));
        this.action.time = Math.min(next / fps, this.action.getClip().duration);
        this.mixer.update(0);
        const show = this.reading || next > this.closeCutoff;
        for (const model of this.models) model.visible = show && model.scale.x > 0.001;
    }

    private pageAt(frame: number) {
        for (let i = turns.length - 1; i > 0; i--) {
            if (frame > turns[i].start) return i;
        }
        return 0;
    }
}
