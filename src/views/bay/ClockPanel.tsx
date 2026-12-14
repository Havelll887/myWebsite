import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from 'react';
import type { DriveSession } from '@/experience/player/Driver';
import type { Copy } from './copy';
import './clock.scss';

const presets = [380, 720, 1080, 1320];
const two = (n: number) => String(n).padStart(2, '0');
const format = (minutes: number) => two(Math.floor(minutes / 60)) + ':' + two(minutes % 60);

export function ClockPanel({ session, t, close }: {
    session: DriveSession;
    t: Copy['time'];
    close: () => void;
}) {
    const { time, clockView } = session;
    const dialog = useRef<HTMLDialogElement>(null);
    const panel = useRef<HTMLElement>(null);
    const drag = useRef<{ id: number; angle: number; start: number; period: number } | null>(null);
    const [minutes, setMinutes] = useState(() => time.minute());
    const [auto, setAuto] = useState(time.automatic);

    useLayoutEffect(() => {
        const el = dialog.current!;
        const controls = panel.current!;
        el.showModal();
        const align = () => {
            const portrait = el.clientWidth / el.clientHeight < 1.16;
            el.classList.toggle('below', portrait);
            clockView.bottomInset = portrait ? controls.offsetHeight + 24 : 0;
        };
        align();
        const observer = new ResizeObserver(align);
        observer.observe(el);
        observer.observe(controls);
        return () => {
            observer.disconnect();
            el.close();
        };
    }, [clockView]);
    useEffect(() => {
        const timer = window.setInterval(() => setMinutes(time.minute()), 500);
        return () => window.clearInterval(timer);
    }, [time]);

    function preview(m: number | null) {
        time.setMinute(m);
        setMinutes(time.minute());
        setAuto(time.automatic);
    }
    function exit(apply: boolean) {
        time.finish(apply);
        close();
    }
    function bearing(e: PointerEvent<HTMLDialogElement>) {
        const rect = e.currentTarget.getBoundingClientRect();
        return clockView.bearing(e.clientX - rect.left, e.clientY - rect.top, rect.width, rect.height);
    }
    function start(e: PointerEvent<HTMLDialogElement>) {
        if (e.target !== e.currentTarget || e.button !== 0 || drag.current) return;
        const hand = bearing(e);
        if (!hand || hand.radius > 1.13 || hand.radius < 0.05) return;
        const period = hand.radius < 0.6 ? 720 : 60;
        drag.current = { id: e.pointerId, angle: hand.angle, start: minutes, period };
        e.currentTarget.setPointerCapture(e.pointerId);
    }
    function turn(e: PointerEvent<HTMLDialogElement>) {
        const last = drag.current;
        if (!last || e.pointerId !== last.id) return;
        const hand = bearing(e);
        if (!hand || hand.radius < 0.05) return;
        const delta = hand.angle - last.angle;
        last.start += Math.atan2(Math.sin(delta), Math.cos(delta)) * last.period / (2 * Math.PI);
        last.angle = hand.angle;
        preview(last.start);
    }
    const display = format(minutes);
    return (
        <dialog
            ref={dialog}
            className="bay-clock"
            aria-labelledby="bay-time-label"
            onCancel={(e) => { e.preventDefault(); exit(false); }}
            onPointerDown={start}
            onPointerMove={turn}
            onLostPointerCapture={(e) => { if (drag.current?.id === e.pointerId) drag.current = null; }}
        >
            <section ref={panel}>
                <div className="clock-title">
                    <h2 id="bay-time-label">{t.name}</h2>
                    <time dateTime={display}>{display}</time>
                </div>
                <p>{t.hint}</p>
                <input type="range" aria-label={t.time} aria-valuetext={display} min={0} max={1439}
                    value={minutes} onChange={(e) => preview(e.currentTarget.valueAsNumber)} />
                <div className="clock-scenes">
                    {presets.map((value, i) => (
                        <button key={value} type="button" aria-pressed={!auto && minutes === value}
                            onClick={() => preview(value)}>{t.scenes[i]}</button>
                    ))}
                </div>
                <label>
                    <input type="checkbox" role="switch" checked={auto}
                        onChange={(e) => preview(e.target.checked ? null : minutes)} />
                    {t.auto}
                </label>
                <div className="clock-actions">
                    <button type="button" onClick={() => exit(false)}>{t.cancel}</button>
                    <button type="button" onClick={() => exit(true)}>{t.apply}</button>
                </div>
            </section>
        </dialog>
    );
}
