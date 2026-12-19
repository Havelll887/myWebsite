import { MathUtils } from 'three';
import type { DriveSession } from './Driver';
import { bearingDelta } from './navigation';

const { damp, lerp } = MathUtils;
type Orbit = Pick<DriveSession, 'ray' | 'landView' | 'orbit' | 'cameraYaw' | 'pitch' | 'zoom' | 'dragging' | 'reduced'>;

// The landing, aisle and helm share a single continuous orbit. Borrow the
// walking angles once, even when direction reverses partway through a step.
export function boatCamera(s: Orbit, dt: number) {
    const { trial } = s.ray;
    if (trial.active && !s.landView) {
        s.landView = { yaw: s.cameraYaw, pitch: s.pitch, zoom: s.zoom };
        s.orbit = 0;
    }
    const saved = s.landView;
    if (!saved) return;
    s.orbit = Math.max(0, s.orbit - dt);
    if (s.dragging || s.orbit > 0) {
        if (!trial.active && s.dragging) s.landView = null;
        return;
    }
    const { deckView, helmView } = trial;
    const aisle = .32;
    const yaw = saved.yaw + bearingDelta(aisle - saved.yaw) * deckView + (Math.PI / 2 - aisle) * helmView;
    const pitch = lerp(saved.pitch, .47, deckView);
    const zoom = lerp(lerp(saved.zoom, 4.7, deckView), 6.3, helmView);
    const rate = s.reduced ? 2.6 : 4.8;
    const turn = bearingDelta(yaw - s.cameraYaw);
    s.cameraYaw += MathUtils.clamp(turn * (1 - Math.exp(-rate * dt)), -1.6 * dt, 1.6 * dt);
    if (trial.mode !== 'helm') {
        s.pitch = damp(s.pitch, pitch, rate, dt);
        s.zoom = damp(s.zoom, zoom, rate, dt);
    }
    // A short cancellation or a recent orbit can leave a residual angle.
    // Continue easing on shore instead of snapping on the last frame.
    if (!trial.active && Math.abs(turn) + Math.abs(pitch - s.pitch) + Math.abs(zoom - s.zoom) < .0005)
        s.landView = null;
}

// At the closest zoom, look past the port shoulder. Blending in both
// distance and azimuth keeps a continuous orbit when dragging past the bow.
export function instrumentView(yaw: number, pitch: number, zoom: number, helm: number) {
    const behind = MathUtils.smoothstep(Math.sin(yaw), .57, .98);
    const level = 1 - MathUtils.smoothstep(pitch, .63, 1.08);
    return helm * behind * level * (1 - MathUtils.smoothstep(zoom, 2.35, 4.15));
}

export function framing(pitch: number, zoom: number, deck: number, radius: number, height: number, tilt?: number) {
    const walking = tilt ?? -pitch + Math.min(.275, zoom * .074);
    return lerp(walking, Math.atan2(.98 - height, radius), deck);
}
