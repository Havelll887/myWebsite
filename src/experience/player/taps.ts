type Tap = Pick<PointerEvent, 'clientX' | 'clientY' | 'pointerType' | 'timeStamp'>;

// Use pointer events on both mouse and touch. A completed pair is consumed,
// so a third tap cannot immediately send Ray somewhere else.
export class TapPair {
    private previous: Tap | null = null;
    clear() {
        this.previous = null;
    }
    confirm(e: Tap) {
        const a = this.previous;
        const touch = e.pointerType === 'touch';
        const confirmed =
            !!a &&
            a.pointerType === e.pointerType &&
            e.timeStamp - a.timeStamp <= (touch ? 460 : 400) &&
            Math.hypot(e.clientX - a.clientX, e.clientY - a.clientY) <= (touch ? 26 : 12);
        this.previous = confirmed ? null : e;
        return confirmed;
    }
}
