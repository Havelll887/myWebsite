import { PerspectiveCamera, Plane, Quaternion, Raycaster, Vector2, Vector3 } from 'three';
import { clockFace } from '../world/clockPlan';
import { regulator } from '../world/mapwall/regulatorPlan';
import { studio } from '../world/land';

const centre = new Vector3(studio.x + clockFace.x, studio.floor + clockFace.y, studio.z + clockFace.z);
const dial = new Plane(new Vector3(0, 0, 1), -centre.z);
const target = new Vector3(centre.x, studio.floor + regulator.view.centerY, centre.z);

// A temporary close-up, independent of the walk camera's orbit and zoom.
export class ClockView {
    private eye = new Vector3();
    private rotation = new Quaternion();
    private camera?: PerspectiveCamera;
    private blend = 0;
    private ray = new Raycaster();
    private point = new Vector3();
    bottomInset = 0;

    focus(camera: PerspectiveCamera, width: number, height: number, active: boolean, dt: number) {
        if (!this.blend && !active) return false;
        if (!this.blend) {
            this.eye.copy(camera.position);
            this.rotation.copy(camera.quaternion);
            this.camera = camera;
        }
        this.blend = Math.min(1, Math.max(0, this.blend + (active ? 1 : -1) * dt * 2.2));
        if (!this.blend) {
            camera.clearViewOffset();
            camera.position.copy(this.eye);
            camera.quaternion.copy(this.rotation);
            this.camera = undefined;
            return false;
        }
        const ratio = this.blend * this.blend * (3 - 2 * this.blend);
        const inset = Math.min(this.bottomInset, height * 0.51);
        const visible = (height - inset) / height;
        const z = regulator.view.halfHeight / (Math.tan((camera.fov * Math.PI) / 360) * visible);
        camera.position.set(target.x - 0.13 * z, target.y + 0.06, target.z + z);
        camera.lookAt(target);
        camera.position.lerp(this.eye, 1 - ratio);
        camera.quaternion.slerp(this.rotation, 1 - ratio);
        const shift = inset ? 0 : Math.max(0, 370 - width * 0.34);
        camera.setViewOffset(width, height, -shift * ratio, inset * 0.5 * ratio, width, height);
        camera.updateMatrixWorld();
        return true;
    }

    // Intersect the actual hand plane, including the portrait off-axis framing.
    bearing(x: number, y: number, width: number, height: number) {
        if (!this.camera || this.blend < 1) return null;
        this.ray.setFromCamera(new Vector2(2 * x / width - 1, 1 - 2 * y / height), this.camera);
        if (!this.ray.ray.intersectPlane(dial, this.point)) return null;
        const delta = this.point.sub(centre);
        return { angle: Math.atan2(delta.x, delta.y), radius: delta.length() / clockFace.radius };
    }
}
