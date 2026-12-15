import { useLayoutEffect, useReducer, useRef } from 'react';
import type { BookView } from '@/experience/player/bookView';
import type { Copy } from './copy';
import './book.scss';

export function BookReader({ view, english, t, close }: {
    view: BookView;
    english: boolean;
    t: Copy['book'];
    close: () => void;
}) {
    const dialog = useRef<HTMLDialogElement>(null);
    const press = useRef<{ id: number; x: number; y: number } | null>(null);
    const [, refresh] = useReducer((n: number) => n + 1, 0);
    const book = view.motion!;
    const last = book.page === t.chapters.length - 1;
    const text = view.notes[english ? 'en' : 'zh'][book.page];
    useLayoutEffect(() => {
        const el = dialog.current!;
        book.onChange = refresh;
        el.showModal();
        return () => {
            book.onChange = undefined;
            el.close();
        };
    }, [book]);
    useLayoutEffect(() => {
        // The forward control leaves the tab order on the final spread.
        if (last && document.activeElement?.classList.contains('book-next'))
            dialog.current?.querySelector<HTMLButtonElement>('.book-close')?.focus({ preventScroll: true });
    }, [last]);
    function exit() {
        book.close();
        close();
    }
    return (
        <dialog
            className="bay-reader"
            ref={dialog}
            aria-label={t.title}
            onCancel={e => { e.preventDefault(); exit(); }}
            onKeyDown={e => {
                if (e.altKey || e.metaKey || e.ctrlKey || e.repeat) return;
                if (e.code === 'KeyE') {
                    e.stopPropagation();
                    exit();
                }
                if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
                    e.preventDefault();
                    book.turn(e.key === 'ArrowLeft' ? -1 : 1);
                }
            }}
            onPointerDown={e => {
                if (e.target !== e.currentTarget || e.button !== 0 || !e.isPrimary) return;
                press.current = { id: e.pointerId, x: e.clientX, y: e.clientY };
                e.currentTarget.setPointerCapture(e.pointerId);
            }}
            onPointerUp={e => {
                const start = press.current;
                if (!start || e.pointerId !== start.id) return;
                press.current = null;
                const dx = e.clientX - start.x, dy = e.clientY - start.y;
                if (Math.abs(dx) > Math.max(40, Math.abs(dy))) book.turn(dx < 0 ? 1 : -1);
                else if (Math.hypot(dx, dy) < 9) {
                    const bounds = e.currentTarget.getBoundingClientRect();
                    view.tap(2 * (e.clientX - bounds.left) / bounds.width - 1,
                        1 - 2 * (e.clientY - bounds.top) / bounds.height);
                }
            }}
            onPointerCancel={() => { press.current = null; }}
        >
            <nav aria-label={t.title} className={last ? 'last' : undefined}>
                <button aria-disabled={book.busy || !book.page} onClick={() => book.turn(-1)}
                    aria-label={t.previous} aria-keyshortcuts="ArrowLeft">
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l-7 7 7 7" /></svg>
                    <span>{t.previous}</span>
                </button>
                <div aria-live="polite" aria-atomic="true" aria-busy={book.busy}>
                    <small>0{book.page + 1} / 0{t.chapters.length}</small>
                    {t.chapters[book.page]}
                    {text && <p className="book-text">{text}</p>}
                </div>
                <button className="book-next" aria-disabled={book.busy || last}
                    onClick={() => book.turn(1)} aria-label={t.next} aria-keyshortcuts="ArrowRight">
                    <span>{t.next}</span>
                    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5l7 7-7 7" /></svg>
                </button>
                <button className="book-close" onClick={exit} aria-label={t.back} aria-keyshortcuts="Escape E">
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M5 18V5a2 2 0 0 1 2-2h12v14H7a2 2 0 0 0 0 4h12M9 3v14M18 17v4" />
                    </svg>
                    {t.back}
                    <kbd aria-hidden="true">Esc</kbd>
                </button>
            </nav>
        </dialog>
    );
}
