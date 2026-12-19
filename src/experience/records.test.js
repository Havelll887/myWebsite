import { readMusic, saveMusic } from './records';
import { BaySound } from './sound';

afterEach(() => localStorage.clear());
test('changing a record persists music only, never the movie override', () => {
    const sound = new BaySound();
    sound.setMusic({record:'joy', volume:.43, playing:false});
    sound.screen(true);
    const restored = new BaySound();
    expect(restored.music).toEqual({record:'joy', volume:.43, playing:false});
    expect(restored.screening).toBe(false);
    sound.screen(false);
    expect(sound.music.playing).toBe(false);
});

test('invalid saved gain or missing titles fall back to the existing bay mix', () => {
    saveMusic({ record: 'unknown', volume: 4, playing: true });
    expect(readMusic()).toEqual({record:'bay', volume:1, playing:true});
});
