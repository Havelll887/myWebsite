import type { Footing } from './player/footfalls';
import { groove, readMusic, saveMusic, type Music } from './records';

// A quiet 6/8 theme. Notes are MIDI pitches, rests are zero. The second
// pass answers a sparse melody with a higher, more active variation.
const measures = [
    [38, 57, 61, 66, 69],
    [33, 52, 57, 61, 71],
    [35, 54, 57, 62, 66],
    [31, 50, 57, 59, 66],
    [30, 49, 57, 61, 64],
    [35, 54, 57, 62, 66],
    [28, 52, 55, 59, 66],
    [33, 52, 57, 62, 64],
    [31, 50, 57, 59, 66],
    [33, 52, 57, 61, 71],
    [30, 49, 57, 61, 64],
    [35, 54, 57, 62, 66],
    [28, 50, 55, 59, 66],
    [33, 52, 57, 61, 64],
    [38, 54, 57, 61, 64],
    [33, 52, 57, 62, 64],
];
const air = [
    [78, 0, 76, 74, 0, 69],
    [0, 0, 71, 73, 0, 0],
    [74, 0, 0, 78, 0, 81],
    [0, 0, 78, 76, 0, 74],
    [73, 0, 0, 0, 0, 69],
    [71, 0, 74, 78, 0, 0],
    [76, 0, 0, 71, 0, 74],
    [0, 0, 0, 0, 0, 76],
    [78, 0, 81, 83, 0, 0],
    [81, 0, 76, 73, 0, 0],
    [0, 0, 73, 76, 0, 78],
    [74, 0, 0, 0, 0, 71],
    [69, 0, 71, 74, 0, 0],
    [73, 0, 0, 69, 0, 76],
    [74, 0, 0, 0, 0, 0],
    [0, 0, 0, 69, 0, 76],
];
const preference = 'dawn-bay.muted';
const eighth = 0.393;
type Cue = 'go' | 'stop' | 'arrive' | 'open' | 'edge';
const chimes: Record<Cue, number[]> = {
    go: [74, 81],
    stop: [69],
    arrive: [78, 81, 86],
    open: [81, 85],
    edge: [71, 66],
};
function readMuted() {
    try {
        return localStorage.getItem(preference) === '1';
    } catch {
        return false;
    }
}

function createMix(ctx: AudioContext, music: Music, screening: boolean) {
    const main = ctx.createGain();
    main.gain.value = 0;
    main.connect(ctx.destination);
    // A short, diffuse stereo tail for the keys. No asset or decoding step.
    const reverb = ctx.createConvolver();
    const impulse = ctx.createBuffer(2, ctx.sampleRate * 2, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
        const samples = impulse.getChannelData(ch);
        for (let i = 0; i < samples.length; i++)
            samples[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / samples.length, 4);
    }
    reverb.buffer = impulse;
    const wet = ctx.createGain();
    wet.gain.value = 0.24;
    const musicLevel = ctx.createGain();
    musicLevel.gain.value = music.playing && !screening ? music.volume : 0;
    musicLevel.connect(main);
    reverb.connect(wet).connect(musicLevel);
    function cartridge() {
        const gain = ctx.createGain();
        gain.connect(musicLevel);
        gain.connect(reverb);
        return gain;
    }
    let keys = cartridge();

    function note(midi: number, at: number, volume: number, length: number, attack = 0.017, pan = 0, bus = keys) {
        const out = ctx.createStereoPanner();
        out.pan.value = pan;
        out.connect(bus);
        const hz = 440 * 2 ** ((midi - 69) / 12);
        // The extra partials die away before the fundamental.
        for (const [multiple, strength, sustain] of [
            [1, 1, 1],
            [2.001, 0.22, 0.61],
            [3.004, 0.084, 0.32],
        ]) {
            const voice = ctx.createOscillator(),
                env = ctx.createGain();
            const end = at + length * sustain;
            voice.frequency.value = hz * multiple;
            env.gain.setValueAtTime(0, at);
            env.gain.linearRampToValueAtTime(volume * strength, at + attack);
            env.gain.exponentialRampToValueAtTime(0.00001, end);
            voice.connect(env).connect(out);
            voice.start(at);
            voice.stop(end + 0.025);
        }
    }

    // Filtered wind and wash. Cross the two slow swells to avoid a fixed beat.
    const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate);
    const samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource(),
        surf = ctx.createBiquadFilter(),
        swash = ctx.createGain();
    source.buffer = noise;
    source.loop = true;
    surf.type = 'bandpass';
    surf.frequency.value = 510;
    surf.Q.value = 0.55;
    swash.gain.value = 0.024;
    source.connect(surf).connect(swash).connect(main);
    source.start();
    function sway(hz: number, amp: number, target: AudioParam) {
        const lfo = ctx.createOscillator(),
            amount = ctx.createGain();
        lfo.frequency.value = hz;
        amount.gain.value = amp;
        lfo.connect(amount).connect(target);
        lfo.start();
    }
    sway(0.115, 0.014, swash.gain);
    sway(0.161, 295, surf.frequency);

    // Two filtered bands of the existing surf noise. The narrow band
    // follows inverter load, the broader spray decays with the wake.
    function band(q: number) {
        const filter = ctx.createBiquadFilter(), volume = ctx.createGain();
        filter.type = 'bandpass';
        filter.Q.value = q;
        volume.gain.value = 0;
        source.connect(filter).connect(volume).connect(main);
        return { filter, volume };
    }
    const inverter = band(21), spray = band(.85);
    let silent = true, lastMotor = 0;
    let tick = 0,
        next = ctx.currentTime + 0.1;
    function schedule() {
        if (screening || !music.playing || !music.volume) return;
        const now = ctx.currentTime;
        if (next < now - 0.05) next = now + 0.03;
        while (next < now + 0.65) {
            if (music.record !== 'bay') {
                const tone = groove(music.record, tick++);
                if (tone.pitch) note(tone.pitch, next, .054, tone.length);
                next += tone.interval;
                continue;
            }
            const bar = Math.floor(tick / 6) % measures.length;
            const beat = tick % 6;
            const reply = Math.floor(tick / (6 * measures.length)) % 2;
            const chord = measures[bar];
            if (beat === 0) note(chord[0], next, 0.072, 4.6, 0.11, -0.08);
            const arpeggio = reply ? [1, 2, 4, 3, 2, 4] : [1, 2, 3, 4, 0, 2];
            const degree = arpeggio[beat];
            if (degree) note(chord[degree], next + 0.025, 0.029, 2.7, 0.025, -0.32);
            const melody = air[bar][beat];
            if (melody && (reply || beat !== 5 || bar % 2 === 1)) {
                note(melody, next, 0.042, 3.05, 0.028, 0.22);
                if (reply && beat === 0 && bar % 2 === 0)
                    note(melody + 12, next + 0.04, 0.009, 2.3, 0.05, 0.48);
            }
            tick++;
            next += eighth;
        }
    }
    schedule();
    const timer = window.setInterval(schedule, 220);
    return {
        main,
        record(value: Music, quiet: boolean) {
            const now = ctx.currentTime;
            if (value.record !== music.record) {
                keys.gain.setTargetAtTime(0, now, .07);
                keys = cartridge();
                keys.gain.setValueAtTime(0, now);
                keys.gain.setTargetAtTime(1, now + .12, .14);
                tick = 0;
                next = now + .18;
            }
            screening = quiet;
            music = value;
            musicLevel.gain.setTargetAtTime(quiet || !value.playing ? 0 : value.volume, now, .08);
            schedule();
        },
        motor(load: number, wash: number) {
            const off = load < .005 && wash < .005;
            const now = ctx.currentTime;
            if (off ? silent : now - lastMotor < .05) return;
            silent = off;
            lastMotor = now;
            inverter.filter.frequency.setTargetAtTime(170 + load * 410 + wash * 285, now, .12);
            inverter.volume.gain.setTargetAtTime(off ? 0 : .53 * load, now, .08);
            spray.filter.frequency.setTargetAtTime(970 + 1500 * wash, now, .15);
            spray.volume.gain.setTargetAtTime(off ? 0 : .089 * wash, now, .11);
        },
        cue(id: Cue) {
            chimes[id].forEach((pitch, i) =>
                note(pitch, ctx.currentTime + 0.008 + 0.094 * i, 0.064, 0.8, 0.007, 0, main)
            );
        },
        step(surface: Footing | 'stroke') {
            const tap = ctx.createBufferSource(),
                env = ctx.createGain(),
                filter = ctx.createBiquadFilter();
            const wood = surface === 'wood', stroke = surface === 'stroke', splash = surface === 'water' || stroke;
            const dry = surface === 'dry', damp = surface === 'wet';
            const life = stroke ? .44 : splash ? 0.21 : dry ? 0.16 : damp ? 0.085 : 0.115;
            filter.type = splash || dry ? 'bandpass' : 'lowpass';
            filter.frequency.value = wood ? 740 : dry ? 2750 : damp ? 940 : splash ? 1830 : 1250;
            filter.Q.value = splash ? 1.9 : 0.65;
            tap.buffer = noise;
            const at = ctx.currentTime + 0.005;
            env.gain.setValueAtTime(0, at);
            if (splash || dry) {
                filter.frequency.setValueAtTime(filter.frequency.value, at);
                filter.frequency.exponentialRampToValueAtTime(stroke ? 540 : splash ? 4900 : 780, at + life);
            }
            env.gain.linearRampToValueAtTime(wood || damp ? 0.063 : splash ? 0.08 : 0.042, at + 0.008);
            env.gain.exponentialRampToValueAtTime(0.0001, at + life);
            tap.connect(filter).connect(env).connect(main);
            tap.start(at, Math.random());
            tap.stop(at + life + 0.005);
            if (wood) note(49, at, 0.048, 0.19, 0.004, 0, main);
        },
        dispose() {
            window.clearInterval(timer);
        },
    };
}

export class BaySound {
    muted = readMuted();
    music = readMusic();
    screening = false;
    setMusic(patch: Partial<Music>) {
        this.music = { ...this.music, ...patch };
        saveMusic(this.music);
        this.mix?.record(this.music, this.screening);
    }
    screen(quiet: boolean) {
        this.screening = quiet;
        this.mix?.record(this.music, quiet);
    }
    private ctx?: AudioContext;
    private mix?: ReturnType<typeof createMix>;
    private suspendTimer?: number;
    private lastStep = 0;
    // Called synchronously by the first pointer/key gesture, never on load.
    unlock = () => {
        if (this.muted || document.hidden || typeof AudioContext === 'undefined') return;
        if (!this.ctx) {
            try {
                this.ctx = new AudioContext();
                this.mix = createMix(this.ctx, this.music, this.screening);
            } catch {
                this.dispose();
                return;
            }
        }
        if (
            this.ctx.state !== 'running' ||
            this.suspendTimer !== undefined ||
            this.mix?.main.gain.value === 0
        ) {
            this.sync();
        }
    };
    sync = () => {
        const ctx = this.ctx;
        if (!ctx || !this.mix) return;
        window.clearTimeout(this.suspendTimer);
        this.suspendTimer = undefined;
        const gain = this.mix.main.gain;
        gain.cancelScheduledValues(ctx.currentTime);
        if (this.muted || document.hidden) {
            gain.setTargetAtTime(0, ctx.currentTime, 0.02);
            this.suspendTimer = window.setTimeout(() => {
                void ctx.suspend().catch(() => {});
            }, 140);
        } else {
            void ctx.resume().catch(() => {});
            gain.setTargetAtTime(0.56, ctx.currentTime, 0.17);
        }
    };
    toggle() {
        this.muted = !this.muted;
        try {
            localStorage.setItem(preference, this.muted ? '1' : '0');
        } catch {
            /* Use the in-memory setting. */
        }
        if (!this.ctx) this.unlock();
        else this.sync();
        return this.muted;
    }
    cue(id: Cue) {
        if (!this.muted && !document.hidden) this.mix?.cue(id);
    }
    motor(load: number, wash: number) {
        if (!this.muted && !document.hidden) this.mix?.motor(load, wash);
    }
    step(surface: Footing | 'stroke') {
        if (!this.ctx || this.muted || document.hidden || this.ctx.currentTime - this.lastStep < 0.165)
            return;
        this.lastStep = this.ctx.currentTime;
        this.mix?.step(surface);
    }
    dispose = () => {
        window.clearTimeout(this.suspendTimer);
        this.mix?.dispose();
        void this.ctx?.close().catch(() => {});
        this.mix = undefined;
        this.ctx = undefined;
    };
}
