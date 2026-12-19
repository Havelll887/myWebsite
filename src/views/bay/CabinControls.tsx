import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import type { DriveSession } from '@/experience/player/Driver';
import type { Activity } from '@/experience/player/cabinView';
import type { BaySound } from '@/experience/sound';
import { records, type Music } from '@/experience/records';
import { Film } from './Film';
import { Arcade } from './Arcade';

type Props = {
    session: DriveSession;
    activity: Activity;
    english: boolean;
    sound: BaySound;
    muted: boolean;
    unmute: () => void;
    paused: boolean;
    work: () => void;
    read: () => void;
};

function RecordShelf({ sound, english, muted, unmute }: Pick<Props, 'sound' | 'english' | 'muted' | 'unmute'>) {
    const [music, update] = useState(sound.music);
    function change(patch: Partial<Music>) {
        sound.setMusic(patch);
        update(sound.music);
    }
    const titles = english ? ['Dawn Bay', 'Prelude in C', 'Ode to Joy'] : ['曦光海湾', 'C 大调前奏曲', '欢乐颂'];
    return <div className="bay-records">
        <div className="bay-sleeves">
            {records.map((record, i) => <button key={record} data-record={record}
                aria-pressed={record === music.record}
                onClick={() => { unmute(); change({ record, playing: true, volume: music.volume || .6 }); }}>
                <svg viewBox="0 0 96 96" aria-hidden="true">
                    <circle cx="48" cy="42" r={20+i*5} />
                    <path d={['M0 61 35 43 62 58 96 37V96H0Z', 'M0 70 31 28 59 68 80 45 96 69V96H0Z',
                        'M0 50 39 62 96 48V96H0Z'][i]} />
                    <path d="M26 66h44M34 72h28M42 78h12" />
                </svg>
                <span>{titles[i]}<small>{['Port 3000', 'Bach · BWV 846', 'Beethoven · IX'][i]}</small></span>
            </button>)}
        </div>
        <div className="bay-level">
            <button onClick={() => {
                if (muted) unmute();
                change({ playing: muted || !music.playing });
            }}>{muted ? (english ? 'Unmute' : '开启声音') : music.playing ?
                (english ? 'Pause' : '暂停') : (english ? 'Play' : '播放')}</button>
            <input type="range" min="0" max="100" value={Math.round(music.volume*100)}
                aria-label={english ? 'Music volume' : '音乐音量'}
                onChange={e => change({ volume: Number(e.target.value)/100 })} />
            <output>{Math.round(music.volume*100)}%</output>
        </div>
    </div>;
}

export function CabinControls(props: Props) {
    const { session, activity, english, sound, paused, read, work } = props;
    const { id, eyes, mode } = activity;
    const view = session.cabin;
    const bookReady = useSyncExternalStore(session.bookView.subscribe, session.bookView.available);
    const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
    const label = (zh: string, en: string) => english ? en : zh;
    const seat = id !== 'vinyl';
    const cinema = id === 'cinema';
    useEffect(() => {
        if (mode !== 'film') return;
        sound.screen(true);
        return () => sound.screen(false);
    }, [mode, sound]);
    useEffect(() => {
        if (paused) return;
        const key = (event: KeyboardEvent) => {
            if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
            if (event.key === 'Escape' || (mode === 'rest' && event.code === 'KeyE')) {
                event.preventDefault();
                if (mode === 'rest') view.exit();
                else view.change({ mode: 'rest' });
            } else if (mode === 'rest' && seat && event.key.startsWith('Arrow')) {
                event.preventDefault();
                view.drag(event.key === 'ArrowLeft' ? -52 : event.key === 'ArrowRight' ? 52 : 0,
                    event.key === 'ArrowUp' ? -46 : event.key === 'ArrowDown' ? 46 : 0);
            }
        };
        window.addEventListener('keydown', key);
        return () => window.removeEventListener('keydown', key);
    }, [paused, mode, view, seat]);
    if (activity.phase !== 'ready') return null;
    return <section className="bay-cabin" hidden={paused} aria-label={label('小屋', 'Cabin')}>
        {mode === 'rest' && seat && <div className="bay-look"
            onPointerDown={e => {
                if (!e.isPrimary || e.button !== 0) return;
                pointer.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
                e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerMove={e => {
                const p = pointer.current;
                if (!p || p.id !== e.pointerId) return;
                view.drag(e.clientX-p.x, e.clientY-p.y);
                p.x = e.clientX;
                p.y = e.clientY;
            }}
            onLostPointerCapture={() => { pointer.current = null; }} />}
        <div className="bay-remote" data-mode={mode}>
            {!seat && <RecordShelf {...props} />}
            {mode === 'rest' && seat && <>
                {cinema && <>
                    <button className="bay-accent" onClick={() => view.change({ mode: 'film' })}>{label('放映影片','Film')}</button>
                    <button className="bay-accent" onClick={() => view.change({ mode: 'game' })}>{label('游戏机','Arcade')}</button>
                </>}
                {(id === 'gardenSeat' || id === 'windowSeat') && bookReady &&
                    <button onClick={read}>{label('翻阅立体书','Read book')}</button>}
                {id === 'deskSeat' && <button onClick={work}>{label('查看作品','Projects')}</button>}
                <button onClick={() => view.change({ eyes: !eyes })}>
                    {eyes ? label('看 Ray','See Ray') : label('第一视角','First person')}
                </button>
            </>}
            {mode === 'film' && <Film view={view} english={english} paused={paused} />}
            {mode === 'game' && <Arcade view={view} english={english} paused={paused} />}
            <button className="bay-exit" onClick={() => mode === 'rest' ? view.exit() : view.change({mode: 'rest'})}>
                {mode !== 'rest' ? label('返回沙发','Back to sofa') : seat ? label('起身','Stand up') : label('离开','Leave')}
            </button>
        </div>
    </section>;
}
