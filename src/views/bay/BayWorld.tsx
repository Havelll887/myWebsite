import { useCallback, useEffect, useState, type PointerEvent } from 'react';
import Experience from '@/experience/Experience';
import { DriveSession } from '@/experience/player/Driver';
import { ids, places, type Destination } from '@/experience/player/motion';

function Stick({ s }: { s: DriveSession }) {
    function move(e: PointerEvent<HTMLDivElement>) {
        const el = e.currentTarget;
        if (!el.hasPointerCapture(e.pointerId)) return;
        const bounds = el.getBoundingClientRect();
        const x = e.clientX - bounds.left - bounds.width * 0.5;
        const y = e.clientY - bounds.top - bounds.height * 0.5;
        const r = Math.max(32, Math.hypot(x, y));
        const use = (v: number) => (Math.abs(v / r) < 0.1 ? 0 : v / r);
        s.car.stick = { x: use(x), y: -use(y) };
        el.style.setProperty('--dx', (32 * x) / r + 'px');
        el.style.setProperty('--dy', (32 * y) / r + 'px');
    }
    return (
        <div
            className="bay-stick"
            aria-hidden="true"
            onPointerDown={(e) => {
                e.currentTarget.setPointerCapture(e.pointerId);
                s.car.cancel();
                move(e);
            }}
            onPointerMove={move}
            onLostPointerCapture={(e) => {
                s.car.stick = { x: 0, y: 0 };
                e.currentTarget.removeAttribute('style');
            }}
        >
            <i />
        </div>
    );
}

export default function BayWorld({
    paused,
    onVisit,
}: {
    paused: boolean;
    onVisit: (id: Destination) => void;
}) {
    const [session] = useState(() => new DriveSession());
    const [ready, loaded] = useState(false);
    const [near, setNear] = useState<Destination | null>(null);
    const [goal, setGoal] = useState<Destination | null>(null);
    const [warning, warn] = useState(false);
    useEffect(() => {
        session.paused = paused;
        if (paused) session.car.brake();
    }, [session, paused]);
    const update = useCallback((a: Destination | null, b: Destination | null) => {
        setNear(a);
        setGoal(b);
    }, []);
    const go = (id: Destination) => {
        if (id === near) onVisit(id);
        else if (goal === id) {
            session.car.cancel();
            session.car.brake();
        } else warn(!session.car.go(id));
    };
    return (
        <>
            <Experience session={session} onChange={update} onReady={() => loaded(true)} onVisit={onVisit} />
            {ready && (
                <>
                    {ids.map((id) => (
                        <button
                            key={id}
                            ref={(button) => {
                                session.pins[id] = button;
                            }}
                            className="bay-pin"
                            data-target={id}
                            aria-pressed={goal === id}
                            aria-label={
                                (near === id ? '查看' : goal === id ? '停止前往' : '前往') + places[id].label
                            }
                            onClick={() => go(id)}
                        >
                            <span>{goal === id ? '停止导航' : places[id].label}</span>
                            <i />
                        </button>
                    ))}
                    <footer className="bay-hud">
                        <div className="bay-location">
                            <strong>{near ? places[near].label : '曦光海湾'}</strong>
                            <small>
                                {near === 'dock' ? 'The Pier' : near === 'studio' ? 'Studio' : 'Dawn Bay'}
                            </small>
                        </div>
                        <Stick s={session} />
                        <div className="bay-hint" role="status">
                            {goal ? (
                                <button onClick={() => go(goal)}>前往{places[goal].label} · 停止导航</button>
                            ) : near ? (
                                <button onClick={() => go(near)}>
                                    {near === 'dock' ? '查看 R3D Core' : '认识敖越'}　↗
                                </button>
                            ) : warning ? (
                                '暂时无法通行，请回到岔路'
                            ) : (
                                <>
                                    <span className="bay-keys">WASD 驾驶　·　拖动环视　·　滚轮缩放</span>
                                    <span className="bay-touch">摇杆驾驶　·　拖动环视</span>
                                </>
                            )}
                        </div>
                        <button
                            className="bay-reset"
                            onClick={() => {
                                session.reset();
                                warn(false);
                            }}
                            aria-label="回到岔路口"
                            title="回到岔路口 (R)"
                        >
                            <span>回到岔路</span>
                            <svg viewBox="0 0 28 28">
                                <path d="M8 4l-5 6 6 4M4 10a10 10 0 1 1 0 8" />
                            </svg>
                        </button>
                    </footer>
                </>
            )}
        </>
    );
}
