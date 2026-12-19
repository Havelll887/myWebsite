import { useEffect, useRef, useState } from 'react';
import type { CabinView } from '@/experience/player/cabinView';
import { drawRun, PostRun, type Round } from './postRun';

export function Arcade({ view, english, paused }: { view: CabinView; english: boolean; paused: boolean }) {
    const [run] = useState(() => new PostRun());
    const [round, show] = useState<Round>(run.round);
    const keys = useRef(new Set<string>());
    const label = (zh: string, en: string) => english ? en : zh;
    const names = { ready: label('开始游戏','Start'), running: label('暂停','Pause'), paused: label('继续','Resume'),
        won: label('再来一局','Play again'), lost: label('再来一局','Retry') };
    const [canvas] = useState(() => {
        const el = document.createElement('canvas');
        el.width = 960;
        el.height = 540;
        return el;
    });
    useEffect(() => {
        view.projection = canvas;
        return () => { view.projection = null; };
    }, [view, canvas]);
    useEffect(() => {
        const held = keys.current;
        const suspend = () => {
            held.clear();
            if (run.round === 'running') {
                run.toggle();
                show(run.round);
            }
        };
        if (paused) {
            suspend();
            return;
        }
        const context = canvas.getContext('2d')!;
        const key = (event: KeyboardEvent) => {
            if (event.altKey || event.ctrlKey || event.metaKey) return;
            const code = event.code;
            if (['ArrowLeft','ArrowRight','KeyA','KeyD'].includes(code)) {
                event.preventDefault();
                if (event.type === 'keydown') held.add(code);
                else held.delete(code);
            } else if (code === 'Space' && event.type === 'keydown' && !event.repeat) {
                event.preventDefault();
                run.toggle();
                show(run.round);
            }
        };
        let frame: number, last = performance.now();
        let rendered: Round | undefined;
        const update = (now: number) => {
            const right = held.has('ArrowRight') || held.has('KeyD');
            const left = held.has('ArrowLeft') || held.has('KeyA');
            run.step(Math.min((now-last)/1000, .08), Number(right)-Number(left));
            last = now;
            if (rendered !== run.round || run.round === 'running') {
                drawRun(context, run, english);
                view.frameDirty = true;
                if (run.round !== rendered) show(run.round);
                rendered = run.round;
            }
            frame = requestAnimationFrame(update);
        };
        update(last);
        window.addEventListener('keydown', key);
        window.addEventListener('keyup', key);
        window.addEventListener('blur', suspend);
        document.addEventListener('visibilitychange', suspend);
        return () => {
            held.clear();
            window.removeEventListener('keydown', key);
            window.removeEventListener('keyup', key);
            window.removeEventListener('blur', suspend);
            document.removeEventListener('visibilitychange', suspend);
            cancelAnimationFrame(frame);
        };
    }, [run, view, canvas, english, paused]);

    const steer = (right: boolean) => {
        const key = right ? 'ArrowRight' : 'ArrowLeft';
        return <button aria-label={right ? label('向右','Right') : label('向左','Left')}
            onPointerDown={e => {
                e.currentTarget.setPointerCapture(e.pointerId);
                keys.current.add(key);
            }}
            onLostPointerCapture={() => keys.current.delete(key)}
            onPointerUp={() => keys.current.delete(key)}
            onPointerCancel={() => keys.current.delete(key)}>{right ? '→' : '←'}</button>;
    };
    return <>
        {steer(false)}
        <button className="bay-accent" onClick={() => { run.toggle(); show(run.round); }}>{names[round]}</button>
        {steer(true)}
        {(round === 'running' || round === 'paused') &&
            <button onClick={() => {
                Object.assign(run, new PostRun());
                run.toggle();
                show(run.round);
            }}>{label('重开','Restart')}</button>}
    </>;
}
