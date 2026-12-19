import { useEffect, useMemo, useRef, type RefObject } from 'react';
import { useLoader, useThree, useFrame } from '@react-three/fiber';
import { BayModel } from '../models';
import { useBayMap } from '../textures';
import { MathUtils, PerspectiveCamera, Vector3 } from 'three';
import { roomCamera } from './roomCamera';
import type { TowerAction } from './towerVisit';
import { buildRay } from './model';
import { Footfalls, footing } from './footfalls';
import { Footprints } from './Footprints';
import { TapPair } from './taps';
import { boatCamera, framing, instrumentView } from './boatCamera';
import { helm, type TrialAction } from './seaTrial';
import { Companion, type Destination } from './motion';
import { canDescend, type WaterAction } from './swim';
import { pier } from '../world/pier';
import { promptAnchors, type Fixture } from '../world/fixtures';
import { pick, type Selection } from './picking';
import type { BaySound } from '../sound';
import { clamp, studio, onBoards } from '../world/land';
import { CabinDoors } from '../world/doorMotion';
import { BayTime, cabinDaylight, daylightAt } from '../world/bayTime';
import { ClockView } from './clockView';
import { BookView } from './bookView';
import { CabinView } from './cabinView';
import { isCabinPlace } from '../world/cabinPlaces';
const portraitAngle = 0.632;
const landscapeAngle = -0.076;
const openingPitch = 0.31;
const openingDistance = 5.6;

useLoader.preload(BayModel, 'ray');

export class DriveSession {
    portrait = false;
    ray = new Companion();
    doors = new CabinDoors();
    time = new BayTime();
    clockView = new ClockView();
    bookView = new BookView();
    cabin = new CabinView();
    paused = false;
    cameraYaw = landscapeAngle;
    pitch = openingPitch;
    zoom = openingDistance;
    visitOnArrival: Fixture | null = null;
    cameraHeight: number | null = null;
    cameraRadius: number | null = null;
    reduced = false;
    lighthouseReady = false;
    background = false;
    resuming = false;
    orbit = 0;
    dragging = false;
    landView: { yaw: number; zoom: number; pitch: number } | null = null;
    onward: Destination | null = null;
    onBoatSpeed?: (knots: string) => void;
    releaseStick?: () => void;
    releaseView?: () => void;
    release() {
        this.releaseStick?.();
        this.releaseView?.();
        this.ray.brake();
    }
    climbLadder() {
        if (!this.paused && (this.ray.swim.active ? this.ray.swim.grab(this.ray) : this.ray.descend())) {
            this.visitOnArrival = null;
            this.releaseStick?.();
        }
    }
    cancelBoat() {
        this.onward = null;
        this.ray.trial.cancelAction(this.ray);
    }
    useBoat() {
        if (this.paused) return;
        this.visitOnArrival = null;
        this.releaseStick?.();
        this.ray.trial.use(this.ray);
    }
    useTower() {
        if (this.paused || !this.lighthouseReady) return;
        this.visitOnArrival = this.onward = null;
        this.releaseStick?.();
        this.ray.beacon.use(this.ray);
        this.cameraHeight = this.cameraRadius = null;
    }
    jump() {
        if (!this.paused && this.ray.jump()) this.visitOnArrival = null;
    }
    reset() {
        this.cabin.reset();
        this.release();
        this.visitOnArrival = this.onward = this.landView = null;
        this.orbit = 0;
        this.ray.reset();
        this.doors = new CabinDoors();
        this.cameraYaw = this.portrait ? portraitAngle : landscapeAngle;
        this.pitch = this.portrait ? 0.465 : openingPitch;
        this.zoom = this.portrait ? 5.65 : openingDistance;
        this.cameraHeight = this.cameraRadius = null;
    }
}
export type DriveProps = {
    sound: BaySound;
    session: DriveSession;
    onReady: () => void;
    prompt: RefObject<HTMLButtonElement>;
    onTrial: (action: TrialAction) => void;
    onWater: (action: WaterAction) => void;
    onTower: (action: TowerAction) => void;
    onNear: (id: Fixture | null) => void;
    onVisit: (id: Fixture) => void;
    onPick: (selection: Selection, confirmed: boolean) => void;
};
const directions: Record<string, string> = {
    ArrowUp: 'KeyW',
    ArrowDown: 'KeyS',
    ArrowLeft: 'KeyA',
    ArrowRight: 'KeyD',
};

function follow(camera: PerspectiveCamera, s: DriveSession, groundY: number, dt: number) {
    const { x, z } = s.ray;
    const beacon = s.ray.beacon;
    const baseFov = 62 + 12 * clamp((1.59 - camera.aspect) / .48, 0, 1);
    const targetFov = beacon.active ? Math.max(76, baseFov) : baseFov;
    if (camera.fov !== targetFov) {
        camera.fov = targetFov;
        camera.updateProjectionMatrix();
    }
    if (beacon.active) {
        camera.position.set(x, beacon.height + 1.29, z);
        camera.rotation.set(clamp(beacon.pitch + beacon.tilt, -1.28, 1.23), beacon.yaw + beacon.look, 0, 'YXZ');
        camera.updateMatrixWorld();
        return false;
    }
    const { trial } = s.ray;
    const detail = instrumentView(s.cameraYaw, s.pitch, s.zoom, trial.helmView);
    const heading = trial.boat.yaw;
    const yaw = s.cameraYaw + heading - detail * .91;
    const water = s.ray.swim;
    const afloat = water.active ? MathUtils.smoothstep(-groundY, .02, .6) : 0;
    const ladderView = MathUtils.smoothstep(water.progress, 0, .16) * (1 - MathUtils.smoothstep(water.progress, .81, 1));
    // Only lift the eye when looking past the deck. Keep the face visible
    // under the wide brim when following from open water.
    const nearPier = 1 - MathUtils.smoothstep(Math.hypot(
        Math.max(pier.end - x, 0, x - pier.entry), Math.max(pier.north - z, 0, z - pier.south - pier.landing)
    ), 2, 6);
    const behind = MathUtils.smoothstep((pier.z - z) * Math.cos(yaw) + (pier.x - x) * Math.sin(yaw), -1, 2);
    const deckPitch = MathUtils.lerp(s.pitch, Math.max(.34, s.pitch), trial.deckView);
    const waterPitch = MathUtils.lerp(deckPitch, Math.max(.23 + .43 * nearPier * behind, s.pitch), afloat);
    const pitch = MathUtils.lerp(waterPitch, Math.max(waterPitch, .44), ladderView);
    const zoom = s.zoom;
    const room = roomCamera(x, z, yaw, pitch, zoom, s.doors.garden.fraction);
    const target = room?.radius ?? zoom * Math.cos(pitch);
    // Pull in before the near plane touches a wall. Ease the return past a door jamb.
    const last = s.cameraRadius ?? target;
    const radius =
        room && target > last && s.cameraHeight !== null
            ? last + (target - last) * (1 - Math.exp(-dt * 7))
            : target;
    s.cameraRadius = radius;
    const y = s.cameraHeight ?? groundY;
    s.cameraHeight = y + (groundY - y) * (1 - Math.exp(-dt * 7));
    const height = room?.height ?? .55 + .34 * afloat + zoom * Math.sin(pitch);
    camera.position.set(
        x + radius * Math.sin(yaw) + detail * (-.59 * Math.cos(heading) + .43 * Math.sin(heading)),
        s.cameraHeight + height,
        z + radius * Math.cos(yaw) + detail * (.59 * Math.sin(heading) + .43 * Math.cos(heading))
    );
    const tilt = framing(pitch, zoom, trial.deckView, radius, height, room?.tilt);
    const look = MathUtils.lerp(tilt, Math.atan2(1.24 - height, radius), afloat);
    const ladderTilt = Math.atan2(.78 + groundY - s.cameraHeight - height, radius);
    camera.rotation.set(MathUtils.lerp(look, ladderTilt, ladderView), yaw, 0, 'YXZ');
    camera.updateMatrixWorld();
    return !room || Math.hypot(radius, room.height - 1.24) > 1.04;
}
export function Driver({
    sound,
    session: s,
    onReady,
    onVisit,
    prompt,
    onTrial,
    onWater,
    onTower,
    onNear,
    onPick,
}: DriveProps) {
    const { gl, camera, size, scene } = useThree();
    const hero = useLoader(BayModel, 'ray');
    const paint = useBayMap('paint');
    const normals = useBayMap('normal');
    const light = useBayMap('light');
    const model = useMemo(() => buildRay(hero.scene, paint, normals, light), [hero, paint, normals, light]);
    const trail = useMemo(() => new Footfalls(), []);
    const anchor = useMemo(() => new Vector3(), []);
    const lastTrial = useRef<TrialAction>(null);
    const lastWater = useRef<WaterAction>(null);
    const lastTower = useRef<TowerAction>(null);
    const previous = useRef<Fixture | null>(null);
    const drawn = useRef(false);
    const loaded = useRef(false);
    useEffect(() => {
        if (!(camera instanceof PerspectiveCamera)) return;
        const aspect = size.width / size.height;
        const portrait = aspect < 1.01;
        if (portrait !== s.portrait) {
            const atStart =
                s.ray.x === 0 &&
                s.ray.z === 0 &&
                !s.ray.goal &&
                s.cameraYaw === (s.portrait ? portraitAngle : landscapeAngle);
            s.portrait = portrait;
            if (atStart) s.reset();
        }
        camera.fov = 62 + 12 * clamp((1.59 - aspect) / 0.48, 0, 1);
        camera.updateProjectionMatrix();
    }, [camera, size.width, size.height, s]);
    useEffect(() => () => model.dispose(), [model]);
    useEffect(() => {
        const canvas = gl.domElement,
            ray = s.ray;
        const media = window.matchMedia('(prefers-reduced-motion: reduce)');
        const preference = () => { s.reduced = media.matches; };
        preference();
        media.addEventListener('change', preference);
        const pointers = new Map<number, { x: number; y: number }>();
        let tap: { x: number; y: number; id: number } | null = null;
        const taps = new TapPair();
        const interrupt = (e: PointerEvent) => {
            if (e.target !== canvas || e.button !== 0) taps.clear();
        };
        const separation = () => {
            const [a, b] = Array.from(pointers.values());
            return Math.hypot(a.x - b.x, a.y - b.y);
        };
        const down = (e: PointerEvent) => {
            if (s.paused || s.background || e.button !== 0) return;
            s.dragging = true;
            canvas.setPointerCapture(e.pointerId);
            pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
            tap = pointers.size === 1 ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
            if (!tap) taps.clear();
        };
        const move = (e: PointerEvent) => {
            const a = pointers.get(e.pointerId);
            if (!a || s.paused) return;
            if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 6) return;
            tap = null;
            taps.clear();
            const pinch = pointers.size === 2 ? separation() : 0;
            if (pointers.size === 1 && ray.beacon.active) {
                ray.beacon.look -= (e.clientX - a.x) * .006;
                ray.beacon.tilt = clamp(ray.beacon.tilt - (e.clientY - a.y) * .004, -1.15, 1.15);
            } else if (pointers.size === 1) {
                s.cameraYaw -= (e.clientX - a.x) * 0.006;
                s.pitch = clamp(s.pitch + (e.clientY - a.y) * 0.004, 0.18, 1.36);
            }
            a.x = e.clientX;
            a.y = e.clientY;
            if (pinch && !ray.beacon.active) s.zoom = clamp((s.zoom * pinch) / Math.max(1, separation()), 2.35, 11);
        };
        const up = (e: PointerEvent) => {
            if (!pointers.has(e.pointerId)) return;
            const click =
                tap &&
                tap.id === e.pointerId &&
                e.type === 'pointerup' &&
                Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 6;
            tap = null;
            pointers.delete(e.pointerId);
            s.dragging = pointers.size > 0;
            s.orbit = 1.8;
            if (!click || s.paused || ray.beacon.active || ray.trial.active || ray.swim.climbing) {
                taps.clear();
                return;
            }
            const confirmed = taps.confirm(e);
            // A single press may stop Ray or open something already within reach.
            const atLadder = ray.swim.action(ray) === 'climb' || canDescend(ray);
            if (!confirmed && !ray.goal && !ray.near && !atLadder) return;
            // While walking, the first press only has a meaning on Ray.
            const hit = pick(scene, camera, canvas, e, !confirmed && !!ray.goal, ray.swim.time, atLadder);
            if (hit) onPick(hit, confirmed);
        };
        const wheel = (e: WheelEvent) => {
            if (s.paused || e.ctrlKey) return;
            e.preventDefault();
            if (ray.beacon.active) return;
            taps.clear();
            s.orbit = 2.5;
            s.zoom = clamp(s.zoom * Math.exp(e.deltaY * 0.001), 2.35, 11);
        };
        const key = (e: KeyboardEvent) => {
            if (s.paused || s.background || e.ctrlKey || e.altKey || e.metaKey) return;
            taps.clear();
            const code = directions[e.code] || e.code;
            if (e.type === 'keydown' && e.repeat) {
                if (code === 'Space' || directions[e.code]) e.preventDefault();
                return;
            }
            if (ray.swim.climbing && code !== 'KeyR' && code !== 'Escape') return;
            if (code === 'Space' && ray.trial.active) {
                e.preventDefault();
                if (e.type === 'keyup') ray.keys.delete('Space');
                else {
                    if (ray.trial.assist) s.cancelBoat();
                    ray.keys.add('Space');
                }
                return;
            }
            if (code === 'ShiftLeft' || code === 'ShiftRight') {
                if (e.type === 'keydown') ray.keys.add(code);
                else ray.keys.delete(code);
                return;
            }
            if (
                code === 'Space' &&
                !ray.goal && !['KeyA', 'KeyD', 'KeyW', 'KeyS'].some((key) => ray.keys.has(key)) &&
                e.target instanceof HTMLButtonElement &&
                e.target.matches(':focus-visible')
            )
                return;
            if (code === 'Space') {
                e.preventDefault();
                if (e.type === 'keydown') s.jump();
                return;
            }
            if (['KeyA', 'KeyD', 'KeyW', 'KeyS'].includes(code)) {
                e.preventDefault();
                if (e.type === 'keydown') {
                    s.visitOnArrival = null;
                    ray.cancel();
                    if (!ray.trial.active || (ray.trial.mode === 'helm' && !ray.trial.assist))
                        ray.keys.add(code);
                } else ray.keys.delete(code);
            }
            if (e.type === 'keydown') {
                if (code === 'KeyR') s.reset();
                if (code === 'KeyF' && canDescend(ray)) s.climbLadder();
                if (code === 'KeyE') {
                    if (ray.beacon.action(ray)) s.useTower();
                    else if (ray.trial.action(ray)) s.useBoat();
                    else if (ray.swim.action(ray) === 'climb') s.climbLadder();
                }
                if (code === 'KeyE' && ray.near) {
                    s.visitOnArrival = null;
                    ray.cancel();
                    onPick(ray.near, true);
                }
                if (code === 'Escape') {
                    if (ray.beacon.active && ray.beacon.action(ray) !== 'gallery') ray.beacon.stopped = true;
                    if (ray.trial.active) s.cancelBoat();
                    s.onward = null;
                    s.visitOnArrival = null;
                    ray.cancel();
                    s.release();
                }
            }
        };
        const release = () => {
            s.dragging = false;
            tap = null;
            pointers.clear();
            taps.clear();
        };
        s.releaseView = release;
        window.addEventListener('pointerdown', interrupt, true);
        window.addEventListener('keydown', key);
        window.addEventListener('keyup', key);
        const pause = () => {
            s.release();
            s.background = true;
            sound.motor(0, 0);
        };
        const resume = () => {
            s.resuming = s.background;
            s.background = document.hidden;
        };
        const visibility = () => document.hidden ? pause() : resume();
        window.addEventListener('blur', pause);
        window.addEventListener('focus', resume);
        document.addEventListener('visibilitychange', visibility);
        canvas.addEventListener('pointerdown', down);
        canvas.addEventListener('pointermove', move);
        canvas.addEventListener('pointerup', up);
        canvas.addEventListener('pointercancel', up);
        canvas.addEventListener('lostpointercapture', up);
        canvas.addEventListener('wheel', wheel, { passive: false });
        return () => {
            s.release();
            s.releaseView = undefined;
            window.removeEventListener('pointerdown', interrupt, true);
            window.removeEventListener('keydown', key);
            window.removeEventListener('keyup', key);
            window.removeEventListener('blur', pause);
            window.removeEventListener('focus', resume);
            document.removeEventListener('visibilitychange', visibility);
            media.removeEventListener('change', preference);
            sound.motor(0, 0);
            canvas.removeEventListener('pointerdown', down);
            canvas.removeEventListener('pointermove', move);
            canvas.removeEventListener('pointerup', up);
            canvas.removeEventListener('pointercancel', up);
            canvas.removeEventListener('lostpointercapture', up);
            canvas.removeEventListener('wheel', wheel);
        };
    }, [gl, s, onPick, camera, scene, sound]);
    useFrame(({ camera, clock }, delta) => {
        const dt = s.resuming ? 1 / 90 : Math.min(delta, .1);
        s.resuming = false;
        cabinDaylight.value = daylightAt(s.time.hours());
        if (s.clockView.focus(camera as PerspectiveCamera, size.width, size.height, s.time.editing, dt) ||
            s.bookView.focus(camera as PerspectiveCamera, dt, size.height)) {
            model.rig.visible = false;
            return;
        }
        if (s.cabin.focus(camera as PerspectiveCamera, s.ray, model, dt, s.reduced)) return;
        if ((s.paused || s.background || document.hidden) && loaded.current) {
            sound.motor(0, 0);
            return;
        }
        const ray = s.ray;
        ray.viewYaw = s.cameraYaw;
        const goal = ray.goal;
        const step = Math.floor(ray.gait.steps);
        const landing = ray.landing;
        const water = ray.swim;
        water.time = clock.elapsedTime - dt;
        water.reduced = s.reduced;
        const stroke = Math.floor(water.phase - .28);
        const mount = water.progress;
        ray.beacon.reduced = s.reduced;
        const tread = ray.beacon.tread;
        for (let time = dt; time > 0; time -= 1 / 90) ray.step(Math.min(time, 1 / 90));
        water.time = clock.elapsedTime;
        const boat = ray.trial;
        if (boat.active) {
            boat.float(clock.elapsedTime, dt, s.reduced);
            sound.motor(Math.abs(boat.thrust), boat.wake);
            if (s.onward && boat.mode === 'helm' && !boat.assist) {
                if (!boat.docked) boat.returnHome();
                else boat.use(ray);
            }
        } else {
            sound.motor(0, 0);
            if (s.onward && !water.climbing && !ray.beacon.active) {
                if (ray.go(s.onward) && (s.onward === 'clock' || isCabinPlace(s.onward)))
                    s.visitOnArrival = s.onward;
                s.onward = null;
            }
        }
        boatCamera(s, dt);
        s.doors.step(ray.x - studio.x, ray.z - studio.z, dt);
        const boards = onBoards(ray.x, ray.z);
        const landed = ray.landing > landing;
        if (tread !== ray.beacon.tread) sound.step('wood');
        if (water.afloat && water.effort > .2 && stroke !== Math.floor(water.phase - .28)) sound.step('stroke');
        if (mount && !water.climbing) sound.step(water.active ? 'water' : 'wood');
        else if (water.climbing && ((mount < .16 && water.progress >= .16 && !water.descending) ||
            (mount > .19 && water.progress <= .19))) sound.step('water');
        else if (water.climbing && [.32, .455, .59, .694, .794, .885, .963].some(p =>
            (mount < p) !== (water.progress < p))) sound.step('wood');
        else if (landed || step !== Math.floor(ray.gait.steps)) {
            const material = trail.contact(ray, clock.elapsedTime);
            if (material === 'water') water.splash(ray, ray.gait.support * .163, .18, .49);
            if (material) sound.step(material);
        }
        if (goal && !ray.goal && !s.visitOnArrival) sound.cue('arrive');
        if (goal && !ray.goal && s.visitOnArrival) {
            const at = s.visitOnArrival;
            s.visitOnArrival = null;
            if (at === goal) onVisit(at);
        }
        const trial = ray.trial.action(ray);
        const tower = s.lighthouseReady ? ray.beacon.action(ray) : null;
        if (tower !== lastTower.current) {
            lastTower.current = tower;
            onTower(tower);
        }
        const action = water.action(ray);
        if (action !== lastWater.current) {
            lastWater.current = action;
            onWater(action);
        }
        if (trial !== lastTrial.current) {
            lastTrial.current = trial;
            onTrial(trial);
        }
        const fixture = ray.goal ? null : ray.near;
        const near = fixture === 'book' && !s.bookView.motion ? null : fixture;
        if (previous.current !== near) {
            previous.current = near;
            onNear(near);
        }
        const floor = ray.floor;
        const y = ray.airborne ? ray.y : floor;
        const sand = !ray.trial.active && !ray.airborne && footing(ray.x, ray.z) === 'dry';
        const sink = sand ? 0.023 + 0.012 * Math.cos(ray.gait.steps * 2 * Math.PI) : 0;
        model.rig.position.set(ray.x, ray.trial.active ? y : y + 0.013 - sink, ray.z);
        if (boat.mode === 'helm') {
            // Apply the very same waterline transform to Ray and the hull.
            model.rig.rotation.set(boat.roll, boat.boat.yaw, boat.pitch, 'YXZ');
            model.rig.position.set(helm.x, helm.base, helm.z).applyQuaternion(model.rig.quaternion);
            model.rig.position.add(anchor.set(boat.boat.x, boat.heave, boat.boat.z));
            model.rig.rotateY(-Math.PI / 2);
        } else model.rig.rotation.set(0, ray.yaw + Math.PI, 0, 'YXZ');
        model.animate(dt, ray, y - floor, sink);
        // Follow the landing surface. Keep the indoor camera below the beams.
        const close = clamp((4.5 - s.zoom) / 2.15, 0, 1);
        const cameraY = boards ? floor : floor + (y - floor) * (0.32 + 0.53 * close);
        model.rig.visible = follow(camera as PerspectiveCamera, s, cameraY, dt);
        const button = prompt.current;
        if (near && button) {
            anchor.set(...promptAnchors[near]).project(camera);
            const left = ((anchor.x + 1) * size.width) / 2;
            let top = ((1 - anchor.y) * size.height) / 2;
            // When a prop fills the frame, move the tether down its front face.
            if (top < 142) {
                anchor.set(...promptAnchors[near]);
                anchor.y -= 0.94;
                anchor.project(camera);
                top = Math.min(142, ((1 - anchor.y) * size.height) / 2);
            }
            // Keep the pointer over the object. Never pin an offscreen interaction
            // to the HUD, and avoid covering the mobile header.
            const visible =
                anchor.z < 1 &&
                anchor.z > -1 &&
                left > 12 &&
                left < size.width - 12 &&
                top > 89 &&
                top < size.height;
            button.hidden = !visible;
            if (visible) {
                const half = button.offsetWidth * 0.5;
                const shift = clamp(left, half + 8, size.width - half - 8) - left;
                button.style.setProperty('--shift', shift + 'px');
                button.style.transform =
                    'translate3d(' + left + 'px,' + top + 'px,0) translate(calc(-50% + var(--shift)), -100%)';
            }
        }
        // Reveal only after a complete frame with the sky, terrain and props has been rendered.
        if (!drawn.current) {
            // Queue the first frame's shader programs together before the first draw
            // asks the driver for individual uniform locations.
            gl.compile(scene, camera);
            drawn.current = true;
            return;
        }
        if (!loaded.current) {
            loaded.current = true;
            onReady();
        }
    }, -1);
    return <><primitive object={model.rig} /><Footprints trail={trail} ray={s.ray} /></>;
}
