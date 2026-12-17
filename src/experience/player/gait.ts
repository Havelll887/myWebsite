import { MathUtils } from 'three';

const { clamp, smoothstep } = MathUtils;
export const gravity = 9.81;
export const runSpeed = 4.4;
export const sprintSpeed = 6.1;
export const brakingRate = 24;
const recoveryRate = 3.8;

// Zero is when a normal stop would finish. At sprint speed the planted
// foot catches only part of the momentum. Two shorter steps absorb the rest.
class RunningStop {
    time: number;
    strength: number;
    readonly side: number;
    readonly stagger: number;
    private readonly carry: number;
    private readonly end: number;

    constructor(speed: number, steps: number) {
        this.time = -speed / brakingRate;
        this.strength = smoothstep(speed, 3.65, sprintSpeed);
        this.stagger = smoothstep(speed, runSpeed, sprintSpeed);
        this.carry = 1.85 * this.stagger;
        this.end = this.carry * (1 / recoveryRate - 1 / brakingRate);
        const travel = speed * speed / (2 * brakingRate);
        this.side = Math.round(steps + travel / stepLength(speed * 0.7)) % 2 ? -1 : 1;
    }

    speedAt(t: number) {
        return Math.max(0, -brakingRate * t, recoveryRate * (this.end - t));
    }

    get plantedSide() {
        if (this.stagger < 0.6 || this.time < -0.085) return 0;
        return this.time >= this.rearDown && this.time < this.frontDown ? -this.side : this.side;
    }

    private get rearDown() { return 0.25 - 0.12 * this.stagger; }
    private get frontDown() { return 0.42 - 0.04 * this.stagger; }

    pose() {
        const { time: t, strength, side, stagger, carry } = this;
        const pulse = (start: number, peak: number, end: number) =>
            strength * smoothstep(t, start, peak) * (1 - smoothstep(t, peak, end));
        const rear = smoothstep(t, 0.09 - 0.15 * stagger, this.rearDown);
        const front = smoothstep(t, 0.24 - 0.09 * stagger, this.frontDown);
        const speed = this.speedAt(t);
        const remaining = speed > carry ? speed * speed / (2 * brakingRate) + carry * this.end / 2
            : speed * speed / (2 * recoveryRate);
        const catchDistance = carry * carry / (2 * recoveryRate);
        const first = pulse(-0.115, 0.045 + 0.046 * stagger, 0.3);
        const second = stagger * pulse(0.16, 0.31, 0.49);
        const delay = 0.18 * stagger;
        return {
            side,
            brace: pulse(-0.19, -0.08, 0.045),
            tip: first * (1 + 0.36 * stagger) + 0.65 * second,
            shift: side * (stagger * first - 0.8 * second),
            absorb: stagger * (pulse(0.085, 0.155, 0.235) + 0.7 * pulse(0.33, 0.405, 0.48)),
            nod: pulse(-0.05, 0.11 + 0.045 * stagger, 0.32) + 0.51 * stagger * pulse(0.21, 0.365, 0.52),
            settle: pulse(0.14 + delay, 0.31 + delay, 0.55 + delay),
            plant: strength * smoothstep(t, -0.18, -0.085),
            // Both feet aim at the final resting point. Between swings the
            // ankle moves back by exactly the distance travelled by the hips.
            frontReach: remaining + (1 - front) * (0.083 + 0.10 * stagger - catchDistance),
            rearReach: remaining + (1 - rear) * (-0.144 + 0.035 * stagger - catchDistance),
            frontLift: Math.sin(Math.PI * front) * (0.024 + 0.059 * stagger),
            rearLift: Math.sin(Math.PI * rear) * (0.047 + 0.065 * stagger),
        };
    }
}

// Metres between alternating foot strikes. Lengthen the stride at speed
// instead of playing a short walking cycle faster and faster.
export function stepLength(speed: number) {
    return 0.34 + 0.155 * Math.min(speed, sprintSpeed);
}

export class Gait {
    steps = 0;
    speed = 0;
    turn = 0;
    drive = 0;
    lead = 1;
    private previousSpeed = 0;
    private stop: RunningStop | null = null;

    reset() {
        this.steps = this.speed = this.turn = this.drive = this.previousSpeed = 0;
        this.lead = 1;
        this.stop = null;
    }
    get stopping() {
        return this.stop?.pose();
    }
    brakeSpeed(speed: number, dt: number) {
        if (!this.stop && speed > 3.65) this.stop = new RunningStop(speed, this.steps);
        if (this.stop) return Math.min(speed, this.stop.speedAt(this.stop.time + dt));
        return Math.max(0, speed - brakingRate * dt);
    }
    get support() {
        return Math.floor(this.steps) % 2 ? -1 : 1;
    }
    pushOff() {
        this.stop = null;
        // Finish the stance already under way, driving the opposite knee up.
        this.lead = this.steps % 1 < 0.67 ? -this.support : this.support;
    }
    touchDown(speed: number) {
        this.plant(this.lead);
        this.previousSpeed = this.speed = speed;
    }
    private plant(side: number) {
        this.steps = Math.ceil(this.steps);
        if (this.support !== side) this.steps++;
    }
    advance(dt: number, distance: number, turn: number, airborne: boolean, released = false) {
        if (dt <= 0) return;
        const velocity = distance / dt;
        if (airborne) this.stop = null;
        if (this.stop) {
            this.stop.time += dt;
            if (!released) this.stop.strength -= dt * 14;
            if (this.stop.time >= 0.55 + 0.18 * this.stop.stagger || this.stop.strength <= 0) this.stop = null;
        }
        const ease = 1 - Math.exp(-dt * 14);
        this.turn += (clamp(turn / (dt * 9), -1, 1) - this.turn) * ease;
        const acceleration = airborne ? 0 : (velocity - this.previousSpeed) / dt;
        this.drive += (clamp(acceleration / 18, -1, 1) - this.drive) * ease;
        if (airborne) return;
        this.previousSpeed = velocity;
        this.speed += (velocity - this.speed) * (1 - Math.exp(-dt * 22));
        const foot = released && this.stop?.plantedSide;
        if (!foot) this.steps += distance / stepLength(velocity);
        else if (foot !== this.support) this.plant(foot);
    }
}

// One foot takes two steps to complete a cycle. During stance the boot
// travels backwards exactly as far as the root advances. The heel then
// folds up behind the body before the knee swings through for the next step.
export function stride(phase: number, speed: number) {
    const length = stepLength(speed);
    const run = smoothstep(speed, 1.45, runSpeed);
    const span = Math.min(length * 1.04, 0.37 + 0.076 * run);
    const stance = span / length;
    const swing = clamp((phase - stance) / (2 - stance), 0, 1);
    const reach = phase <= stance ? span / 2 - phase * length
        : span * (smoothstep(swing, 0.075, 0.89) - 0.5) - 0.043 * run * Math.sin(2 * Math.PI * swing);
    const arc = Math.sin(Math.PI * swing);
    const lift = arc * (0.063 + 0.066 * run + 0.026 * run * Math.cos(Math.PI * swing));
    const tilt = arc * (0.14 + run * (0.22 + 0.31 * Math.cos(Math.PI * swing)));
    return { reach, lift, tilt };
}

export function pelvisHeight(phase: number, speed: number) {
    const length = stepLength(speed);
    const run = smoothstep(speed, 1.45, runSpeed);
    const stance = Math.min(1, (0.37 + 0.076 * run) / length);
    if (phase < stance) {
        return (0.012 - 0.053 * run) * Math.sin(Math.PI * phase / stance);
    }
    const flight = (1 - stance) * length / speed;
    const t = (phase - stance) / (1 - stance);
    return 0.5 * gravity * flight * flight * t * (1 - t);
}
