import { Bone, MathUtils, type BufferGeometry } from 'three';
import { sprintSpeed } from './gait';

const { clamp, smoothstep } = MathUtils;
const damping = 14;
const frequency = 15;
const stiffness = damping ** 2 + frequency ** 2;

// Damped response integrated analytically so a long frame cannot launch
// the hem. A knee can push the cloth out immediately, then let it settle.
class Spring {
    private value = 0;
    private velocity = 0;

    step(dt: number, target: number, floor = -Infinity) {
        const offset = this.value - target;
        const decay = Math.exp(-damping * dt);
        const c = Math.cos(frequency * dt), s = Math.sin(frequency * dt) / frequency;
        this.value = target + decay * (offset * c + (this.velocity + damping * offset) * s);
        this.velocity = decay * (this.velocity * c - (stiffness * offset + damping * this.velocity) * s);
        if (this.value < floor) {
            this.value = floor;
            this.velocity = Math.max(0, this.velocity);
        }
        return this.value;
    }
}

export class CoatPanel {
    readonly front = new Bone();
    readonly rear = new Bone();
    private readonly opening = new Spring();
    private readonly trail = new Spring();
    private readonly sway = new Spring();
    private readonly flutter = new Spring();

    constructor(readonly side: number) {}

    update(dt: number, pressure: number, speed: number, vertical: number, turn: number, drive: number,
        stepLift = 0, tip = 0) {
        const wind = Math.min(1, speed / sprintSpeed) ** 2;
        const fall = clamp(-vertical / 4, -1, 1);
        const open = this.opening.step(dt, pressure + 0.3 * tip, pressure);
        const trail = this.trail.step(dt, 0.32 * wind + 0.15 * fall + 0.09 * drive);
        const sway = this.sway.step(dt, -0.065 * turn * wind);
        // Follow this side's swing foot with a short lag. The stride already
        // carries the walk/run amplitude and stops advancing in flight.
        const ripple = this.flutter.step(dt, stepLift);
        this.front.position.set(this.side * 0.093 * open, 0, 0.12 * ripple);
        this.front.rotation.x = -0.17 * open - 0.25 * ripple;
        this.rear.position.set(sway, 0, 0.09 * ripple);
        this.rear.rotation.x = Math.max(0, trail + this.side * sway + 0.48 * ripple);
    }
}

// Split only the existing Cape influence. The collar stays pinned to
// Spine, and the lining, trim and outer fabric share the same deformation.
export function bindRaincoat(geometry: BufferGeometry, bones: Bone[]) {
    const cape = bones.findIndex((bone) => bone.name === 'Cape');
    const spine = bones.indexOf(bones[cape].parent as Bone);
    const panels = [-1, 1].map((side) => new CoatPanel(side));
    const first = bones.length;
    for (const panel of panels) {
        const suffix = panel.side < 0 ? 'R' : 'L';
        panel.front.name = 'HemFront' + suffix;
        panel.rear.name = 'HemBack' + suffix;
        bones[cape].add(panel.front, panel.rear);
        bones.push(panel.front, panel.rear);
    }
    const { skinIndex, skinWeight, position } = geometry.attributes;
    for (let i = 0; i < position.count; i++) {
        const weight = skinIndex.getX(i) === cape ? skinWeight.getX(i)
            : skinIndex.getY(i) === cape ? skinWeight.getY(i) : 0;
        if (!weight) continue;
        const front = first + (position.getX(i) < 0 ? 0 : 2);
        const blend = smoothstep(position.getZ(i), -0.19, 0.14);
        skinIndex.setXYZW(i, front, front + 1, spine, 0);
        skinWeight.setXYZW(i, weight * blend, weight * (1 - blend), 1 - weight, 0);
    }
    return panels;
}
