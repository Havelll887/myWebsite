import {
    BoxGeometry,
    BufferGeometry,
    CylinderGeometry,
    Color,
    Float32BufferAttribute,
    Matrix4,
    Matrix3,
    Quaternion,
    Vector3,
    Euler,
    SphereGeometry,
} from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const box = new BoxGeometry();
const ball = new SphereGeometry(1, 10, 7);
const up = new Vector3(0, 1, 0);
const cylinders = new Map<string, CylinderGeometry>();
export type XYZ = [number, number, number];

// Bake repeated rigid parts into one vertex-coloured mesh per landmark.
export class Batch {
    private positions: number[] = [];
    private normals: number[] = [];
    private colors: number[] = [];
    private indices: number[] = [];

    private frame?: Matrix4;
    // Place a whole group of parts without adding sub-meshes or draw calls.
    place(from: XYZ, to: XYZ, turn: number, build: (batch: Batch) => void, scale?: XYZ) {
        const parent = this.frame;
        this.frame = new Matrix4().makeRotationY(turn).setPosition(...to);
        if (scale) this.frame.scale(new Vector3(...scale));
        this.frame.multiply(new Matrix4().makeTranslation(-from[0], -from[1], -from[2]));
        if (parent) this.frame.premultiply(parent);
        build(this);
        this.frame = parent;
    }

    add(geo: BufferGeometry, colour: string, center: XYZ, scale: XYZ, rot: XYZ | Quaternion = [0, 0, 0]) {
        const q = rot instanceof Quaternion ? rot : new Quaternion().setFromEuler(new Euler(...rot, 'YXZ'));
        const m = new Matrix4().compose(new Vector3(...center), q, new Vector3(...scale));
        if (this.frame) m.premultiply(this.frame);
        const normal = new Matrix3().getNormalMatrix(m);
        const rgb = new Color(colour);
        const base = this.positions.length / 3;
        const a = geo.attributes,
            v = new Vector3();
        for (let i = 0; i < a.position.count; i++) {
            v.fromBufferAttribute(a.position, i).applyMatrix4(m);
            this.positions.push(v.x, v.y, v.z);
            v.fromBufferAttribute(a.normal, i).applyMatrix3(normal).normalize();
            this.normals.push(v.x, v.y, v.z);
            this.colors.push(rgb.r, rgb.g, rgb.b);
        }
        const idx = geo.index;
        for (let i = 0; i < (idx?.count ?? a.position.count); i++)
            this.indices.push(base + (idx ? idx.getX(i) : i));
    }
    box(c: string, center: XYZ, size: XYZ, rotation?: XYZ) {
        this.add(box, c, center, size, rotation);
    }
    cushion(c: string, center: XYZ, size: XYZ, rotation?: XYZ) {
        const geo = new RoundedBoxGeometry(...size, 3, 0.085);
        this.add(geo, c, center, [1, 1, 1], rotation);
        geo.dispose();
    }
    ellipsoid(c: string, center: XYZ, size: XYZ, rotation?: XYZ) {
        this.add(ball, c, center, size, rotation);
    }
    pole(c: string, center: XYZ, rad: number, height: number, top = 1, sides = 12) {
        const cylinder = this.cylinder(top, sides);
        this.add(cylinder, c, center, [rad, height, rad]);
    }
    private cylinder(top: number, sides: number) {
        const key = top + '/' + sides;
        if (!cylinders.has(key)) cylinders.set(key, new CylinderGeometry(top, 1, 1, sides));
        return cylinders.get(key)!;
    }
    branch(c: string, a: XYZ, b: XYZ, r: number, taper = 0.72) {
        const v = new Vector3(...a),
            w = new Vector3(...b);
        const length = v.distanceTo(w),
            q = new Quaternion().setFromUnitVectors(up, w.clone().sub(v).normalize());
        this.add(this.cylinder(taper, 9), c, v.lerp(w, 0.5).toArray() as XYZ, [r, length + 0.32 * r, r], q);
    }
    beam(c: string, a: XYZ, b: XYZ, width: number, depth = width) {
        const v = new Vector3(...a),
            w = new Vector3(...b);
        const length = v.distanceTo(w),
            rotation = new Quaternion().setFromUnitVectors(up, w.clone().sub(v).normalize());
        this.add(box, c, v.lerp(w, 0.5).toArray() as XYZ, [width, length, depth], rotation);
    }
    geometry() {
        const g = new BufferGeometry();
        g.setAttribute('position', new Float32BufferAttribute(this.positions, 3));
        g.setAttribute('normal', new Float32BufferAttribute(this.normals, 3));
        g.setAttribute('color', new Float32BufferAttribute(this.colors, 3));
        g.setIndex(this.indices);
        return g;
    }
}
