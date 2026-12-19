import { Component, lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { copy, initialLanguage, languageKey, type Language, type Panel, type Copy } from './copy';
import { BaySound } from '@/experience/sound';
import { retry } from '@/experience/retry';
import arrival from './arrival.webp';
import { articleBooks } from '@/experience/world/mapwall/articles';
import type { DriveActions } from './BayWorld';
import './bay.scss';
// Keep all bay styles in the HTML shell. A panel stylesheet shouldn't be
// another request that can prevent the 3D world from starting.
import './clock.scss';
import './book.scss';
import './cabin.scss';

const BayWorld = lazy(() => retry(() => import('./BayWorld')));
// Creating a throwaway context here starts the GPU before the loading screen
// can paint. SceneBoundary handles drivers that fail on real context creation.
const webgl = typeof WebGL2RenderingContext !== 'undefined';
const email = 'aoyue1122@outlook.com';

class SceneBoundary extends Component<
    { children: React.ReactNode; onFail: () => void },
    { failed: boolean }
> {
    state = { failed: false };
    static getDerivedStateFromError() {
        return { failed: true };
    }
    componentDidCatch() {
        this.props.onFail();
    }
    render() {
        return this.state.failed ? null : this.props.children;
    }
}

function Arrival({ t }: { t: Copy }) {
    return (
        <div className="bay-arrival" role="status">
            <div className="bay-beacon" aria-hidden="true">
                <i />
                <i />
                <i />
                <svg viewBox="0 0 120 68">
                    <path d="M15 43h90M36 43a24 24 0 0 1 48 0M39 52h42M51 61h18" />
                    <path d="M60 4v6M29 13l5 5M91 13l-5 5" />
                </svg>
            </div>
            <strong>{t.title}</strong>
            <span>
                {t.loading}
                <b aria-hidden="true">…</b>
            </span>
            <small className="bay-keys">{t.keyboard}</small>
            <small className="bay-touch">{t.tap}</small>
        </div>
    );
}

function Switch({ lang, toggle }: { lang: Language; toggle: () => void }) {
    return (
        <button
            className="bay-language"
            aria-label={copy[lang].lang}
            onClick={toggle}
            title={copy[lang].lang}
        >
            <svg viewBox="0 0 24 24" aria-hidden="true">
                <circle cx="12" cy="12" r="9" />
                <ellipse cx="12" cy="12" rx="4.1" ry="9" />
                <path d="M3 12h18" />
            </svg>
            <span lang={lang}>{lang === 'zh' ? '中文' : 'EN'}</span>
        </button>
    );
}

function Guide({ t }: { t: Copy }) {
    return (
        <section className="bay-guide">
            <h2>{t.controls}</h2>
            <p>{t.help}</p>
            <p>{t.swim.help}</p>
            <p className="bay-touch">{t.touch}</p>
            <div className="bay-keys">
                {[
                    [t.drive, 'W / S'],
                    [t.turn, 'A / D'],
                    [t.sprint, 'Shift'],
                    [t.jump, 'Space'],
                    [t.stop, 'Esc'],
                    [t.use, 'E'],
                    [t.reset, 'R'],
                ].map(([action, key]) => (
                    <div key={key}>
                        <span>{action}</span>
                        <kbd>{key}</kbd>
                    </div>
                ))}
                <p>{t.view}</p>
            </div>
        </section>
    );
}

function Sheet({
    panel,
    open,
    actions,
    lang,
    toggle,
}: {
    panel: Panel;
    open: (panel: Panel | null) => void;
    actions: React.MutableRefObject<DriveActions | null>;
    lang: Language;
    toggle: () => void;
}) {
    const sheet = useRef<HTMLDialogElement>(null);
    const heading = useRef<HTMLHeadingElement>(null);
    const t = copy[lang];
    const title = panel === 'menu' ? t.title : panel === 'studio' ? t.name : t[panel];
    const subtitle =
        panel === 'menu' ? t.menu : panel === 'studio' ? t.profile : panel === 'articles' ? 'Juejin' : t.role;
    useEffect(() => {
        const dialog = sheet.current!;
        dialog.showModal();
        return () => dialog.close();
    }, []);
    useEffect(() => {
        heading.current?.focus({ preventScroll: true });
        sheet.current?.scrollTo(0, 0);
    }, [panel]);
    function travel(action: Parameters<DriveActions>[0]) {
        actions.current?.(action);
        open(null);
    }
    return (
        <dialog
            className="bay-sheet"
            ref={sheet}
            aria-labelledby="bay-heading"
            onCancel={(e) => {
                e.preventDefault();
                open(null);
            }}
            onClick={(e) => {
                if (e.target === sheet.current && e.clientX < e.currentTarget.getBoundingClientRect().left)
                    open(null);
            }}
        >
            <div className="bay-sheet-bar">
                <button className="bay-menu-link" onClick={() => open(panel === 'menu' ? null : 'menu')}>
                    ‹　{panel === 'menu' ? t.back : t.menu}
                </button>
                <Switch lang={lang} toggle={toggle} />
                <button className="bay-close" onClick={() => open(null)} aria-label={t.close}>
                    ×
                </button>
            </div>
            <small>AO YUE　/　{subtitle}</small>
            <h1 id="bay-heading" tabIndex={-1} ref={heading}>
                {title}
            </h1>
            {panel === 'studio' && t.bio.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
            {panel === 'scan' && <p>{t.exhibit}</p>}
            {panel === 'robot' && <p>{t.concept}</p>}
            {panel === 'work' &&
                t.projects.map((project) => (
                    <article key={project.title}>
                        <h2>{project.title}</h2>
                        <small>{project.meta}</small>
                    </article>
                ))}
            {panel === 'articles' && (
                <ol className="bay-articles">
                    {articleBooks.map(({ title, url }) => (
                        <li key={url}>
                            <a href={url} target="_blank" rel="noopener noreferrer" title={t.readArticle}>
                                <span lang="zh-CN">{title}</span>
                                <span aria-hidden="true">↗</span>
                            </a>
                        </li>
                    ))}
                </ol>
            )}
            {panel === 'mail' && (
                <>
                    <p>{t.contact}</p>
                    <a className="bay-email" href={'mailto:' + email}>
                        {email} ↗
                    </a>
                </>
            )}
            <div className="bay-links">
                {panel !== 'studio' && (
                    <button onClick={() => open('studio')}>
                        {t.profile}
                        <span>↗</span>
                    </button>
                )}
                {(panel === 'scan' || panel === 'robot' || (panel !== 'work' && !actions.current)) && (
                    <button onClick={() => open('work')}>
                        {t.work}
                        <span>↗</span>
                    </button>
                )}
                {panel === 'menu' && (
                    <button onClick={() => open('articles')}>
                        {t.articles}
                        <span>↗</span>
                    </button>
                )}
                {panel === 'studio' && actions.current && (
                    <button onClick={() => travel('studio')}>
                        {t.toWork}
                        <span>↗</span>
                    </button>
                )}
                {panel === 'studio' && (
                    <button onClick={() => open('mail')}>
                        {t.mail}
                        <span>↗</span>
                    </button>
                )}
            </div>
            {panel === 'menu' && webgl && (
                <>
                    {actions.current && (
                        <section className="bay-travel">
                            <h2>{t.explore}</h2>
                            <button onClick={() => travel('dock')}>{t.go.dock}</button>
                            <button onClick={() => travel('shallows')}>{t.go.shallows}</button>
                            <button onClick={() => travel('studio')}>{t.go.studio}</button>
                            <button onClick={() => travel('lighthouse')}>{t.go.lighthouse}</button>
                            <button onClick={() => travel('clock')}>{t.go.clock}</button>
                            {(['gardenSeat', 'deckA', 'vinyl', 'cinema'] as const).map(id =>
                                <button key={id} onClick={() => travel(id)}>{t.go[id]}</button>)}
                            <button onClick={() => travel('reset')}>{t.reset}</button>
                        </section>
                    )}
                    <Guide t={t} />
                </>
            )}
        </dialog>
    );
}

export default function Bay() {
    const [sound] = useState(() => new BaySound());
    const [muted, setMuted] = useState(sound.muted);
    useEffect(() => {
        const unlock = (e: Event) => {
            if (e.target instanceof Element && e.target.closest('.bay-audio')) return;
            sound.unlock();
        };
        window.addEventListener('pointerup', unlock, true);
        window.addEventListener('keydown', unlock, true);
        document.addEventListener('visibilitychange', sound.sync);
        return () => {
            window.removeEventListener('pointerup', unlock, true);
            window.removeEventListener('keydown', unlock, true);
            document.removeEventListener('visibilitychange', sound.sync);
            sound.dispose();
        };
    }, [sound]);
    const [lang, setLang] = useState<Language>(initialLanguage);
    const [panel, open] = useState<Panel | null>(null);
    const [phase, setPhase] = useState<'loading' | 'reveal' | 'ready' | 'static' | 'failed'>(
        webgl ? 'loading' : 'static'
    );
    const fallback = phase === 'static' || phase === 'failed';
    const actions = useRef<DriveActions | null>(null);
    const t = copy[lang];
    const toggle = () => setLang((value) => (value === 'zh' ? 'en' : 'zh'));
    const visit = useCallback(
        (at: Panel) => {
            sound.cue('open');
            open(at);
        },
        [sound]
    );
    useEffect(() => {
        const title = document.title,
            language = document.documentElement.lang;
        document.title = t.title + ' · ' + (lang === 'zh' ? '敖越 AO YUE' : 'Ao Yue');
        document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
        try {
            localStorage.setItem(languageKey, lang);
        } catch {
            /* Retain in-memory selection. */
        }
        return () => {
            document.title = title;
            document.documentElement.lang = language;
        };
    }, [lang, t]);
    return (
        <main className="bay" aria-label={t.title} lang={lang} data-phase={phase}>
            {!fallback ? (
                <>
                    {phase !== 'ready' && <Arrival t={t} />}
                    <div
                        className="bay-entry"
                        onAnimationEnd={(e) => {
                            if (e.target === e.currentTarget && phase === 'reveal') setPhase('ready');
                        }}
                    >
                        <SceneBoundary onFail={() => setPhase('failed')}>
                            <Suspense fallback={null}>
                                <BayWorld
                                    entered={phase === 'ready'}
                                    english={lang === 'en'}
                                    t={t}
                                    sound={sound}
                                    muted={muted}
                                    unmute={() => { if (sound.muted) setMuted(sound.toggle()); }}
                                    paused={!!panel}
                                    onVisit={visit}
                                    actions={actions}
                                    onReady={() =>
                                        setPhase((phase) => (phase === 'loading' ? 'reveal' : phase))
                                    }
                                />
                            </Suspense>
                        </SceneBoundary>
                    </div>
                </>
            ) : (
                <>
                    <img className="bay-postcard" alt="" src={arrival}
                        onLoad={e => e.currentTarget.classList.add('loaded')} />
                    <div className="bay-notice">
                        <p>{phase === 'failed' ? t.failed : t.fallback}</p>
                        <button onClick={() => visit('work')}>{t.work} ↗</button>
                        {phase === 'failed' && (
                            <button onClick={() => window.location.reload()}>{t.retry}</button>
                        )}
                    </div>
                </>
            )}
            <header className="bay-header">
                <button className="bay-brand" onClick={() => visit('studio')} aria-label={t.identity}>
                    <svg viewBox="0 0 56 36" aria-hidden="true">
                        <path d="M2 31 18 4l15 27M11 31l7-12 6.9 12M27 4l11.5 19L50 4M38.5 23v8" />
                        <circle cx="50" cy="29" r="2.25" stroke="none" fill="#f5c582" />
                    </svg>
                    AO YUE
                </button>
                <nav>
                    <button
                        className="bay-audio"
                        aria-label={muted ? t.unmute : t.mute}
                        title={muted ? t.unmute : t.mute}
                        onClick={() => setMuted(sound.toggle())}
                    >
                        <svg viewBox="0 0 24 24" aria-hidden="true">
                            <path d="M3 9h4l5-4v14l-5-4H3Z" />
                            {muted ? (
                                <path d="m16 10 5 5m-5 0 5-5" />
                            ) : (
                                <path d="M15.5 8.5a5 5 0 0 1 0 7 M18 5.5a8.5 8.5 0 0 1 0 13" />
                            )}
                        </svg>
                    </button>
                    <Switch lang={lang} toggle={toggle} />
                    <button
                        className="bay-menu"
                        onClick={() => visit('menu')}
                        aria-label={t.menu}
                        title={t.menu}
                        aria-haspopup="dialog"
                    >
                        <svg viewBox="0 0 32 32" aria-hidden="true">
                            <path d="M4 11h24M12 21h16" />
                            <path d="M5 19l2 2-2 2-2-2z" fill="currentColor" stroke="none" />
                        </svg>
                    </button>
                </nav>
            </header>
            {panel && <Sheet panel={panel} open={open} actions={actions} lang={lang} toggle={toggle} />}
        </main>
    );
}
