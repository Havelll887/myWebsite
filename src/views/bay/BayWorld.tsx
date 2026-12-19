import {
    useCallback,
    useEffect,
    useImperativeHandle,
    useRef,
    useState,
    useSyncExternalStore,
    type PointerEvent,
    type MutableRefObject,
} from 'react';
import type { BaySound } from '@/experience/sound';
import Experience from '@/experience/Experience';
import { DriveSession } from '@/experience/player/Driver';
import type { TrialAction } from '@/experience/player/seaTrial';
import type { TowerAction } from '@/experience/player/towerVisit';
import { canDescend, ladderApproach, type WaterAction } from '@/experience/player/swim';
import type { Destination } from '@/experience/player/motion';
import { type Fixture } from '@/experience/world/fixtures';
import type { Selection } from '@/experience/player/picking';
import type { Copy } from './copy';
import { ClockPanel } from './ClockPanel';
import { BookReader } from './BookReader';
import { isCabinPlace, type CabinPlace } from '@/experience/world/cabinPlaces';
import { CabinControls } from './CabinControls';

export type DriveActions = (action: Destination | 'reset') => void;

function Stick({ s }: { s: DriveSession }) {
    const active = useRef<number | null>(null);
    const control = useRef<HTMLDivElement>(null);
    useEffect(() => {
        s.releaseStick = () => {
            active.current = null;
            control.current?.removeAttribute('style');
            s.ray.stick = { x: 0, y: 0 };
        };
        return () => { s.releaseStick?.(); s.releaseStick = undefined; };
    }, [s]);
    function move(e: PointerEvent<HTMLDivElement>) {
        if (active.current !== e.pointerId) return;
        const el = e.currentTarget;
        const bounds = el.getBoundingClientRect();
        const x = e.clientX - bounds.left - bounds.width * 0.5,
            y = e.clientY - bounds.top - bounds.height * 0.5;
        const radius = bounds.width * 0.34;
        const len = Math.hypot(x, y);
        const travel = len / radius;
        const speed = Math.max(0, (Math.min(1, travel) - 0.12) / 0.88);
        const sprint = Math.min(1, Math.max(0, (travel - 1) / 0.42));
        const scale = speed / (len || 1);
        s.ray.stick = { x: x * scale, y: -y * scale, sprint };
        const offset = 1 / Math.max(1.42, travel);
        el.style.setProperty('--dx', x * offset + 'px');
        el.style.setProperty('--dy', y * offset + 'px');
    }
    function release(e: PointerEvent<HTMLDivElement>) {
        if (active.current !== e.pointerId) return;
        active.current = null;
        s.ray.stick = { x: 0, y: 0 };
        e.currentTarget.removeAttribute('style');
    }
    return (
        <div
            ref={control}
            className="bay-stick"
            aria-hidden="true"
            onPointerDown={(e) => {
                if (active.current !== null) return;
                active.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                s.visitOnArrival = null;
                s.ray.cancel();
                move(e);
            }}
            onPointerMove={move}
            onPointerUp={release}
            onPointerCancel={release}
            onLostPointerCapture={release}
        >
            <i />
        </div>
    );
}

function BoatControls({ s, action, t }: { s: DriveSession; action: NonNullable<TrialAction>; t: Copy['trial'] }) {
    const readout = useRef<HTMLOutputElement>(null);
    const activated = useRef(-Infinity);
    const driving = action === 'leave' || action === 'return' || action === 'dock';
    const pending = ['boarding', 'leaving', 'returning', 'docking'].includes(action);
    const underway = driving || action === 'returning' || action === 'docking';
    useEffect(() => {
        if (!underway) return;
        const update = (knots: string) => {
            const boat = s.ray.trial;
            const hint = boat.assist || boat.docked ? '' : boat.contact ? t.contact :
                boat.straight ? t.clear : boat.limited ? t.slow : '';
            const value = knots + ' ' + t.knots + (hint ? ' · ' + hint : '');
            if (readout.current && readout.current.value !== value) readout.current.value = value;
        };
        update(s.ray.trial.knots.toFixed(1));
        s.onBoatSpeed = update;
        return () => { s.onBoatSpeed = undefined; };
    }, [s, t, underway]);
    return <>
        <div className="bay-trial">
            {action === 'leave' && <div><span>{t.help}</span><span>{t.touch}</span></div>}
            {underway && <output aria-live="off" ref={readout} />}
            {pending ? <>
                <div>{t[action]}</div>
                <button className="bay-use" onClick={e => {
                    // A double tap on Board lands on Cancel after the state change.
                    if (!e.detail || performance.now() - activated.current > 300) s.cancelBoat();
                }}><kbd>Esc</kbd>{t.cancel}</button>
            </> : <div className="bay-landing-actions"><button className="bay-use" disabled={action === 'loading'} onClick={() => {
                activated.current = performance.now();
                s.useBoat();
            }}>
                {action !== 'loading' && <kbd>E</kbd>}{t[action]}
            </button>
            {canDescend(s.ray) && <button className="bay-use" onClick={() => s.climbLadder()}>
                <kbd>F</kbd>{t.descend}
            </button>}
            </div>}
        </div>
        {driving && <button className="bay-jump bay-brake" onPointerDown={e => {
            e.preventDefault();
            e.currentTarget.setPointerCapture(e.pointerId);
            s.ray.keys.add('Space');
        }} onLostPointerCapture={() => s.ray.keys.delete('Space')}
            onPointerUp={() => s.ray.keys.delete('Space')}
            onPointerCancel={() => s.ray.keys.delete('Space')}
            onClick={e => { if (!e.detail) s.cancelBoat(); }}>{t.brake}</button>}
    </>;
}

export default function BayWorld({
    entered,
    english,
    sound,
    muted,
    unmute,
    paused,
    onVisit,
    onReady,
    t,
    actions,
}: {
    entered: boolean;
    english: boolean;
    sound: BaySound;
    muted: boolean;
    unmute: () => void;
    paused: boolean;
    onVisit: (id: Exclude<Fixture, 'clock' | 'book' | CabinPlace>) => void;
    onReady: () => void;
    t: Copy;
    actions: MutableRefObject<DriveActions | null>;
}) {
    const [session] = useState(() => new DriveSession());
    const cabin = useSyncExternalStore(session.cabin.subscribe, session.cabin.snapshot);
    const prompt = useRef<HTMLButtonElement>(null);
    const [trial, setTrial] = useState<TrialAction>(null);
    const [tower, setTower] = useState<TowerAction>(null);
    const [water, setWater] = useState<WaterAction>(null);
    const [near, setNear] = useState<Fixture | null>(null);
    const [ready, loaded] = useState(false);
    const [clockOpen, setClockOpen] = useState(false);
    const [reading, setReading] = useState(false);
    const [notice, setNotice] = useState<'blocked' | null>(null);
    useEffect(() => {
        session.paused = paused || clockOpen || reading || !!cabin;
        if (session.paused) session.release();
    }, [session, paused, clockOpen, reading, cabin]);
    const visit = useCallback((id: Fixture) => {
        if (isCabinPlace(id)) {
            session.release();
            session.ray.cancel();
            session.ray.gait.reset();
            session.cabin.enter(id);
            return;
        }
        if (id === 'book') {
            if (!session.bookView.motion) return;
            session.ray.brake();
            session.bookView.motion.open();
            sound.cue('open');
            setReading(true);
            return;
        }
        if (id !== 'clock') return onVisit(id);
        session.ray.brake();
        session.time.begin();
        sound.cue('open');
        setClockOpen(true);
    }, [onVisit, session, sound]);
    useEffect(() => {
        if (!notice) return;
        const timer = window.setTimeout(() => setNotice(null), 3000);
        return () => window.clearTimeout(timer);
    }, [notice]);
    const travel = useCallback<DriveActions>(
        (action) => {
            if (session.cabin.snapshot()) session.cabin.exit();
            session.visitOnArrival = null;
            setNotice(null);
            if (action === 'reset') {
                session.reset();
                return;
            }
            if (session.ray.trial.active || session.ray.swim.climbing || session.ray.beacon.active) {
                if (session.ray.beacon.active) session.ray.beacon.leave();
                session.onward = action;
                return;
            }
            if (!session.ray.go(action)) setNotice('blocked');
            else {
                if (action === 'clock' || isCabinPlace(action)) session.visitOnArrival = action;
                sound.cue('go');
            }
        },
        [session, sound]
    );
    useImperativeHandle(actions, () => travel, [travel]);
    const select = useCallback(
        (hit: Selection, confirmed: boolean) => {
            const ray = session.ray;
            if (session.paused) return;
            if (hit === 'ladder') {
                session.climbLadder();
                return;
            }
            if (!confirmed && hit !== 'halt' && (ray.goal || !ray.near || hit !== ray.near)) return;
            setNotice(null);
            if (hit === 'halt' || hit === 'blocked') {
                session.visitOnArrival = null;
                ray.cancel();
                session.release();
                sound.cue(hit === 'halt' ? 'stop' : 'edge');
                if (hit !== 'halt') setNotice(hit);
                return;
            }
            if (typeof hit !== 'string') {
                session.visitOnArrival = null;
                session.releaseStick?.();
                const sea = 'water' in hit;
                if (!(sea ? ray.selectWater(hit.water) : ray.go(hit))) setNotice('blocked');
                else sound.cue('go');
                return;
            }
            if (hit === 'dock' || hit === 'studio') {
                // A landmark is a route. Only things inside the room and the mailbox open panels.
                travel(hit);
            } else if (ray.near === hit) {
                session.visitOnArrival = null;
                ray.cancel();
                ray.brake();
                visit(hit);
            } else if (ray.go(hit)) {
                sound.cue('go');
                session.visitOnArrival = hit;
            } else setNotice('blocked');
        },
        [session, visit, sound, travel]
    );
    return (
        <>
            <Experience
                session={session}
                sound={sound}
                ready={entered}
                paused={paused}
                english={english}
                prompt={prompt}
                onTrial={setTrial}
                onWater={setWater}
                onTower={setTower}
                onNear={setNear}
                onReady={() => {
                    loaded(true);
                    onReady();
                }}
                onVisit={visit}
                onPick={select}
            />
            {cabin && <CabinControls session={session} activity={cabin} english={english}
                sound={sound} muted={muted} unmute={unmute} paused={paused || reading}
                read={() => visit('book')} work={() => onVisit('work')} />}
            {ready && !paused && !clockOpen && !reading && !cabin && (
                <>
                    {!session.ray.swim.climbing && (!trial || !['boarding', 'leaving', 'docking', 'returning'].includes(trial)) &&
                        <Stick key={session.ray.trial.active ? 'helm' : 'land'} s={session} />}
                    {trial && <BoatControls s={session} t={t.trial} action={trial} />}
                    {tower && <div className="bay-trial">
                        {tower !== 'enter' && <output aria-live="polite">
                            {tower === 'gallery' ? t.tower.view : t.tower.stairs}
                        </output>}
                        <button className="bay-use" onClick={() => session.useTower()}>
                            <kbd>E</kbd>{t.tower[tower]}
                        </button>
                    </div>}
                    {water && <div className="bay-trial" data-water={water}>
                        {water === 'climb' ?
                            <button className="bay-use" onClick={() => session.climbLadder()}>
                                <kbd>E</kbd>{t.swim[water]}
                            </button> :
                            <output aria-live="polite">{t.swim[water]}</output>}
                        {water === 'swim' && <button className="bay-use" onClick={() =>
                            select({ water: ladderApproach }, true)}>{t.swim.ladder}</button>}
                    </div>}
                    {!session.ray.beacon.active && !session.ray.trial.active && !session.ray.swim.active && <button
                        className="bay-jump"
                        aria-label={t.jump}
                        onPointerDown={(e) => {
                            if (e.button !== 0) return;
                            e.preventDefault();
                            session.jump();
                        }}
                        onClick={(e) => {
                            if (e.detail === 0) session.jump();
                        }}
                    >
                        <svg viewBox="0 0 32 32" aria-hidden="true">
                            <path d="M7 14 16 5l9 9M16 6v15M6 27h20" />
                        </svg>
                    </button>}
                </>
            )}
            {reading && (
                <BookReader view={session.bookView} english={english} t={t.book} close={() => setReading(false)} />
            )}
            {clockOpen && <ClockPanel session={session} t={t.time} close={() => setClockOpen(false)} />}
            {near && !paused && !clockOpen && !reading && !cabin && (
                <button
                    key={near}
                    ref={prompt}
                    hidden
                    className="bay-use"
                    onClick={() => select(near, false)}
                >
                    <kbd>E</kbd>
                    {t.prompts[near]}
                </button>
            )}
            <div className="bay-callout" role="status" aria-live="polite">
                {notice && (
                    <p>
                        <b>RAY</b>
                        {t[notice]}
                    </p>
                )}
            </div>
        </>
    );
}
