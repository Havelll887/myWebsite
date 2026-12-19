import { useEffect, useRef, useState } from 'react';
import type { CabinView } from '@/experience/player/cabinView';

function time(t: number) {
    const seconds = Math.floor(t);
    return Math.floor(seconds/60) + ':' + String(seconds%60).padStart(2, '0');
}

export function Film({ view, english, paused }: { view: CabinView; english: boolean; paused: boolean }) {
    const video = useRef<HTMLVideoElement>(null!);
    const input = useRef<HTMLInputElement>(null!);
    const url = useRef('');
    const [error, setError] = useState(false);
    const [playing, setPlaying] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const [duration, setDuration] = useState(0);
    const [position, seek] = useState(0);
    const [volume, setVolume] = useState(.8);
    const [large, expand] = useState(false);
    const label = (zh: string, en: string) => english ? en : zh;

    useEffect(() => {
        const film = video.current;
        film.volume = .8;
        const hide = () => { if (document.hidden) film.pause(); };
        document.addEventListener('visibilitychange', hide);
        return () => {
            document.removeEventListener('visibilitychange', hide);
            view.projection = null;
            film.pause();
            film.removeAttribute('src');
            film.load();
            if (url.current) URL.revokeObjectURL(url.current);
        };
    }, [view]);
    useEffect(() => {
        if (paused) video.current.pause();
    }, [paused]);
    useEffect(() => {
        if (paused) return;
        const keys = (event: KeyboardEvent) => {
            if (large && event.key === 'Escape') {
                event.preventDefault();
                expand(false);
            } else if (event.code === 'Space' && !event.repeat && loaded &&
                !(event.target instanceof HTMLButtonElement && event.target.matches(':focus-visible'))) {
                event.preventDefault();
                if (video.current.paused) play(video.current);
                else video.current.pause();
            }
        };
        window.addEventListener('keydown', keys, true);
        return () => window.removeEventListener('keydown', keys, true);
    }, [large, paused, loaded]);

    function play(film: HTMLVideoElement) {
        void film.play().catch(reason => {
            if (reason.name !== 'AbortError' && reason.name !== 'NotAllowedError') setError(true);
        });
    }
    return <>
        <input ref={input} hidden type="file" accept="video/*" onChange={e => {
            const file = e.target.files?.[0];
            if (!file) return;
            e.target.value = '';
            const film = video.current;
            film.pause();
            view.projection = null;
            if (url.current) URL.revokeObjectURL(url.current);
            url.current = URL.createObjectURL(file);
            setLoaded(false);
            expand(false);
            setDuration(0);
            seek(0);
            setError(false);
            film.src = url.current;
            play(film);
        }} />
        <video ref={video} playsInline className={large ? 'bay-film large' : 'bay-film'}
            onLoadedData={e => {
                const film = e.currentTarget;
                if (!film.videoWidth) {
                    film.pause();
                    setError(true);
                    return;
                }
                setLoaded(true);
                view.projection = film;
            }}
            onDurationChange={e => setDuration(Number.isFinite(e.currentTarget.duration) ? e.currentTarget.duration : 0)}
            onError={() => {
                view.projection = null;
                setLoaded(false);
                setError(true);
                setDuration(0);
                expand(false);
            }}
            onTimeUpdate={e => seek(e.currentTarget.currentTime)}
            onPlay={() => setPlaying(true)} onPause={() => setPlaying(false)}
            onClick={() => playing ? video.current.pause() : play(video.current)} />
        {error && <span role="alert">{label('无法播放，试试 MP4 或 WebM 文件','Cannot play this file. Try MP4 or WebM.')}</span>}
        <button className="bay-accent" onClick={() => input.current.click()}>
            {loaded ? label('换片','Change film') : label('选择本机影片','Open local video')}
        </button>
        {loaded && <>
            <button onClick={() => playing ? video.current.pause() : play(video.current)}>
                {playing ? label('暂停','Pause') : label('播放','Play')}
            </button>
            {!!duration && <label className="bay-progress">
                {time(position)}
                <input type="range" aria-label={label('影片进度','Seek')} min="0" max={duration} step=".1"
                    value={position} onChange={e => { video.current.currentTime = Number(e.target.value); }} />
                {time(duration)}
            </label>}
            <label>{label('音量','Volume')}
                <input type="range" min={0} max={1} step=".01" value={volume}
                    onChange={e => { video.current.volume = Number(e.target.value); setVolume(video.current.volume); }} />
            </label>
            <button onClick={() => expand(!large)}>{large ? label('回到幕布','Screen') : label('全窗','Expand')}</button>
        </>}
    </>;
}
