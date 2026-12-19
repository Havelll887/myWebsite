import { MathUtils, Plane, Quaternion, Raycaster, Vector2, Vector3, type Object3D, type PerspectiveCamera } from 'three';
import type { BookMotion } from '../world/east/bookMotion';

// Use the exported hinge for both framing and taps. Its local +Z points at
// the reader, even when Ray approached the table from the garden side.
export class BookView {
    motion?: BookMotion;
    notes = { zh: [] as string[], en: [] as string[] };
    private spine?: Object3D;
    private camera?: PerspectiveCamera;
    private eye = new Vector3();
    private rotation = new Quaternion();
    private zoom = 1;
    private target = new Vector3();
    private plane = new Plane(new Vector3(0, 1, 0));
    private blend = 0;
    reduced = false;
    private listeners = new Set<() => void>();
    available = () => !!this.motion;
    subscribe = (listener: () => void) => {
        this.listeners.add(listener);
        return () => { this.listeners.delete(listener); };
    };

    bind(motion: BookMotion, spine: Object3D) {
        this.motion = motion;
        this.spine = spine;
        // The print script also exports the body copy, in reading order.
        // An older cached book still works without the small-screen transcript.
        this.notes = {
            zh: JSON.parse(spine.userData.notesZh ?? '[]'),
            en: JSON.parse(spine.userData.notesEn ?? '[]'),
        };
        this.listeners.forEach(listener => listener());
        return () => {
            this.motion = undefined;
            this.spine = undefined;
            this.listeners.forEach(listener => listener());
        };
    }

    get ready() {
        return this.blend === 1;
    }

    focus(camera: PerspectiveCamera, dt: number, height = 768) {
        const active = this.motion?.reading;
        if (!active && !this.blend) return false;
        if (!this.blend) {
            this.camera = camera;
            this.eye.copy(camera.position);
            this.rotation.copy(camera.quaternion);
            this.zoom = camera.zoom;
        }
        this.blend = MathUtils.clamp(this.blend + (active ? 1 : -1) * (this.reduced ? 1 : dt * 2), 0, 1);
        if (!this.blend || !this.spine) {
            this.blend = 0;
            camera.position.copy(this.eye);
            camera.quaternion.copy(this.rotation);
            camera.zoom = this.zoom;
            camera.updateProjectionMatrix();
            this.camera = undefined;
            return false;
        }
        const k = MathUtils.smoothstep(this.blend, 0, 1);
        const lift = this.motion!.edge.y;
        // Leave space for the vertical leaf and the controls. On phones fit
        // both boards to the width without pushing the eye through the roof.
        const zoom = MathUtils.clamp(camera.aspect * 1.6, 1, 1.65);
        const half = Math.max(.49 + .17 * lift, .614 / camera.aspect);
        const radius = half * zoom / Math.tan(camera.fov * Math.PI / 360) + .17;
        this.spine.getWorldPosition(this.target);
        this.plane.constant = -this.target.y;
        this.target.y += .025 + .18 * lift;
        // Keep the front boards clear of the reader in short landscape windows.
        const bar = MathUtils.clamp((630 - height) / 290, 0, 1);
        this.target.y -= .13 * bar;
        camera.position.set(0, .815, .58).applyQuaternion(this.spine.quaternion)
            .multiplyScalar(radius).add(this.target);
        camera.lookAt(this.target);
        camera.position.lerp(this.eye, 1 - k);
        camera.quaternion.slerp(this.rotation, 1 - k);
        camera.zoom = MathUtils.lerp(this.zoom, zoom, k);
        camera.updateProjectionMatrix();
        camera.updateMatrixWorld();
        return true;
    }

    tap(x: number, y: number) {
        if (!this.camera || !this.spine || !this.ready) return;
        const ray = new Raycaster();
        ray.setFromCamera(new Vector2(x, y), this.camera);
        const point = ray.ray.intersectPlane(this.plane, new Vector3());
        if (!point) return;
        this.spine.worldToLocal(point);
        if (Math.abs(point.z) <= .35 && Math.abs(point.x) <= .53 && Math.abs(point.x) > .018)
            this.motion?.turn(point.x > 0 ? 1 : -1);
    }
}
