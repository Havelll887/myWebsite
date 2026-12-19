// A visit starts on the browser's local clock. The offset is session-only.
// A preview holds the chosen minute until Apply, while the original clock
// continues underneath it so Cancel never loses elapsed time.
export class BayTime {
    private offset: number | null = null;
    private preview: number | null | undefined;
    private sample = new Date();
    editing = false;

    get automatic() {
        return this.preview === null || (this.preview === undefined && this.offset === null);
    }

    now() {
        if (this.preview !== undefined) return this.preview ?? Date.now();
        return Date.now() + (this.offset ?? 0);
    }

    minute() {
        this.sample.setTime(this.now());
        return this.sample.getHours() * 60 + this.sample.getMinutes();
    }

    hours() {
        return (this.minute() + this.sample.getSeconds() / 60) / 60;
    }

    begin() {
        this.editing = true;
    }

    setMinute(value: number | null) {
        if (!this.editing) return;
        if (value === null) {
            this.preview = null;
            return;
        }
        const minutes = ((Math.round(value) % 1440) + 1440) % 1440;
        this.sample.setTime(Date.now());
        this.preview = this.sample.setHours(Math.floor(minutes / 60), minutes % 60, 0, 0);
    }

    finish(apply: boolean) {
        if (apply && this.preview !== undefined)
            this.offset = this.preview === null ? null : this.preview - Date.now();
        this.preview = undefined;
        this.editing = false;
    }
}

// One daylight weight for the exterior rig, the glazing and the cabin lights.
export const cabinDaylight = { value: 1 };
export const cinemaDim = { value: 0 };
export function daylightAt(hours: number) {
    const t = Math.max(0, Math.min(1, (hours - 5) / 2, (19.5 - hours) / 3));
    return t * t * (3 - 2 * t);
}
