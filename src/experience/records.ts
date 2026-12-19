export const records = ['bay', 'prelude', 'joy'] as const;
export type RecordId = typeof records[number];
export type Music = { record: RecordId; volume: number; playing: boolean };
const setting = 'dawn-bay.record';
export function readMusic(): Music {
    const fallback: Music = { record: 'bay', volume: 1, playing: true };
    try {
        const value = JSON.parse(localStorage.getItem(setting) || 'null');
        if (value && records.includes(value.record) && typeof value.playing === 'boolean' &&
            Number.isFinite(value.volume) && value.volume >= 0 && value.volume <= 1)
            return { record: value.record, volume: value.volume, playing: value.playing };
    } catch { /* Storage can be disabled. */ }
    return fallback;
}
export function saveMusic(value: Music) {
    try { localStorage.setItem(setting, JSON.stringify(value)); } catch { /* Keep session settings. */ }
}

// Public-domain scores, rendered locally with the bay's keys. No recordings.
// J.S. Bach, BWV 846, Prelude, opening four measures, BGA XIV, Kroll (1866).
// Each half-bar repeats the last three notes. Hold the bass under the arpeggio.
const prelude = [
    [60,64,67,72,76], [60,62,69,74,77], [59,62,67,74,77], [60,64,67,72,76],
];
// Beethoven, Op.125, finale, first statement of the Joy theme (Schott, ca. 1826).
// Single-line reduction up in the keyboard register. Zero sustains the prior key.
const opening = [66,0,66,0,67,0,69,0, 69,0,67,0,66,0,64,0, 62,0,62,0,64,0,66,0];
const close = [64,0,0,62,62,0,0,0];
const joy = [
    ...opening, 66,0,0,64,64,0,0,0,
    ...opening, ...close,
    64,0,64,0,66,0,62,0, 64,0,66,67,66,0,62,0,
    64,0,66,67,66,0,64,0, 62,0,64,0,57,0,0,0,
    ...opening, ...close,
];
export function groove(record: 'prelude' | 'joy', tick: number) {
    if (record === 'joy') return { pitch: joy[tick % joy.length], interval: .383, length: 3.2 };
    const i = tick % 8, chord = prelude[Math.floor(tick / 16) % prelude.length];
    return { pitch: chord[i < 5 ? i : i - 3], interval: .244, length: i < 2 ? 3.35 : 1.81 };
}
