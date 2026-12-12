import {
    useCallback,
    useEffect,
    useImperativeHandle,
    useRef,
    useState,
    type PointerEvent,
    type MutableRefObject,
} from 'react';
import Experience from '@/experience/Experience';
import { DriveSession } from '@/experience/player/Driver';
import type { Destination } from '@/experience/player/motion';
import { fixtureIds, fixtures, type Fixture } from '@/experience/world/fixtures';
import type { Copy } from './copy';

export type DriveActions = (action: Destination | 'reset') => void;

function Stick({ s }: { s: DriveSession }) {
    const active = useRef<number | null>(null);
    function move(e: PointerEvent<HTMLDivElement>) {
        if (active.current !== e.pointerId) return;
        const el = e.currentTarget;
        const bounds = el.getBoundingClientRect();
        const x = e.clientX - bounds.left - bounds.width * 0.5,
            y = e.clientY - bounds.top - bounds.height * 0.5;
        const radius = bounds.width * 0.34;
        const len = Math.max(radius, Math.hypot(x, y));
        const axis = (value: number) => Math.sign(value) * Math.max(0, (Math.abs(value / len) - 0.12) / 0.88);
        const turn = axis(x);
        const throttle = axis(-y);
        // Sideways thumb movements should make a slow arc, even with little forward pressure.
        s.car.stick = { x: turn, y: throttle < 0 ? throttle : Math.max(throttle, 0.41 * Math.abs(turn)) };
        el.style.setProperty('--dx', (radius * x) / len + 'px');
        el.style.setProperty('--dy', (radius * y) / len + 'px');
    }
    function release(e: PointerEvent<HTMLDivElement>) {
        if (active.current !== e.pointerId) return;
        active.current = null;
        s.car.stick = { x: 0, y: 0 };
        e.currentTarget.removeAttribute('style');
    }
    return (
        <div
            className="bay-stick"
            aria-hidden="true"
            onPointerDown={(e) => {
                if (active.current !== null) return;
                active.current = e.pointerId;
                e.currentTarget.setPointerCapture(e.pointerId);
                s.car.cancel();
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

export default function BayWorld({
    paused,
    onVisit,
    t,
    actions,
}: {
    paused: boolean;
    onVisit: (id: Fixture) => void;
    t: Copy;
    actions: MutableRefObject<DriveActions | null>;
}) {
    const [session] = useState(() => new DriveSession());
    const [ready, loaded] = useState(false);
    const [near, setNear] = useState<Destination | null>(null);
    const [goal, setGoal] = useState<Destination | null>(null);
    const [notice, setNotice] = useState<'edge' | 'blocked' | null>(null);
    const [intro, setIntro] = useState(true);
    useEffect(() => {
        session.paused = paused;
        if (paused) session.car.brake();
    }, [session, paused]);
    useEffect(() => {
        if (!ready) return;
        const timer = window.setTimeout(() => setIntro(false), 3900);
        return () => window.clearTimeout(timer);
    }, [ready]);
    useEffect(() => {
        if (!notice) return;
        const timer = window.setTimeout(() => setNotice(null), 3300);
        return () => window.clearTimeout(timer);
    }, [notice]);
    const update = useCallback((a: Destination | null, b: Destination | null) => {
        setNear(a);
        setGoal(b);
    }, []);
    const onBoundary = useCallback(() => setNotice('edge'), []);
    const travel = useCallback<DriveActions>(
        (action) => {
            setNotice(null);
            setIntro(false);
            if (action === 'reset') {
                session.reset();
                return;
            }
            session.cameraHold = 0;
            if (!session.car.go(action)) setNotice('blocked');
        },
        [session]
    );
    useImperativeHandle(actions, () => travel, [travel]);
    function interact(id: Fixture) {
        if (paused) return;
        if (id === 'mail') {
            const [x, , z] = fixtures.mail.position;
            const car = session.car;
            if (Math.hypot(car.x - x, car.z - z) < 5.6 && car.z > z - 0.5) {
                onVisit('mail');
                return;
            }
            id = 'studio';
        }
        if (id === goal) {
            session.car.cancel();
            session.car.brake();
        } else if (id === near) onVisit(id);
        else travel(id);
    }
    return (
        <>
            <Experience
                session={session}
                onChange={update}
                onReady={() => loaded(true)}
                onVisit={onVisit}
                onBoundary={onBoundary}
                onInteract={interact}
            />
            {ready && (
                <>
                    {fixtureIds.map((id) => {
                        const visiting = goal === id;
                        const here = id === near && !goal;
                        const label =
                            id === 'mail'
                                ? t.write
                                : visiting
                                  ? t.stop
                                  : here
                                    ? id === 'dock'
                                        ? t.work
                                        : t.profile
                                    : t[id];
                        const accessible = id === 'mail' ? t.mail : visiting || here ? label : t.go[id];
                        return (
                            <button
                                key={id}
                                ref={(button) => {
                                    session.pins[id] = button;
                                }}
                                className="bay-pin"
                                data-target={id}
                                data-active={visiting || here}
                                data-intro={intro && !goal && !near && id !== 'mail'}
                                aria-pressed={visiting}
                                aria-label={accessible}
                                onClick={() => interact(id)}
                            >
                                <span>{label}</span>
                                {id === 'mail' ? (
                                    <svg viewBox="0 0 24 24" aria-hidden="true">
                                        <rect x="2" y="5" width="20" height="14" rx="2" />
                                        <path d="m3 6 9 7 9-7" />
                                    </svg>
                                ) : (
                                    <i />
                                )}
                            </button>
                        );
                    })}
                    <Stick s={session} />
                    <div className="bay-callout" role="status" aria-live="polite">
                        {notice && (
                            <p>
                                <b>RAY</b>
                                {t[notice]}
                            </p>
                        )}
                    </div>
                </>
            )}
        </>
    );
}
