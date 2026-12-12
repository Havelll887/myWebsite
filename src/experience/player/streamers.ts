import {
    BufferAttribute,
    Color,
    DynamicDrawUsage,
    Float32BufferAttribute,
    PlaneGeometry,
    Sphere,
    Vector3,
} from 'three';
import { clamp, surface, studioShell, furniture } from '../world/land';
import { wrap } from './motion';

const segments = 32;
const studioWalls = [...studioShell, ...furniture];
const across = [-1, -0.91, -0.81, -0.69, -0.61, -0.34, 0, 0.34, 0.61, 0.69, 0.81, 0.91, 1];
const { sin, cos } = Math;

// Each section remembers the heading and lift of the cloth. The longer
// response time towards the tips lets a change of speed or yaw travel down
// the fabric. Integrate unit tangents so corners never stretch the tails.
export function streamer(side: number) {
    const geometry = new PlaneGeometry(1, 1, across.length - 1, segments);
    const { position, normal } = geometry.attributes;
    (position as BufferAttribute).setUsage(DynamicDrawUsage);
    (normal as BufferAttribute).setUsage(DynamicDrawUsage);
    geometry.boundingSphere = new Sphere(new Vector3(0, 0.67, -0.82), 1.57);
    const dye = new Color(),
        colors: number[] = [];
    for (let i = 0; i <= segments; i++) {
        for (const w of across) {
            const stripe = Math.abs(w) === 0.69 || i === 27 || i === 29;
            dye.set(stripe ? '#ffe18c' : Math.abs(w) === 1 ? '#8c201b' : i > 29 ? '#d3441f' : '#ff5325');
            dye.multiplyScalar(0.74 + 0.22 * Math.cos(4 * w) + (0.17 * i) / segments);
            colors.push(dye.r, dye.g, dye.b);
        }
    }
    geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));
    const sections = Array.from({ length: segments + 1 }, () => ({ lift: 0, velocity: 0, lag: 0 }));
    let lastYaw: number | undefined;
    const tangent = new Vector3(),
        width = new Vector3(),
        up = new Vector3();
    function update(dt: number, time: number, pace: number, yaw: number, x: number, y: number, z: number) {
        const turn = wrap(yaw - (lastYaw ?? yaw));
        lastYaw = yaw;
        let px = side * 0.248,
            py = 0.79,
            pz = -0.401;
        const c = cos(yaw),
            s = sin(yaw);
        const step = (side > 0 ? 1.26 : 1.105) / segments;
        for (let i = 0; i <= segments; i++) {
            const u = i / segments;
            const section = sections[i];
            section.lag = clamp((section.lag + turn) * Math.exp(-dt / (0.03 + 0.26 * u)), -1.24, 1.24);
            const frequency = 19 - 11 * u;
            for (let remaining = dt; remaining > 0; remaining -= 1 / 90) {
                const h = Math.min(1 / 90, remaining);
                section.velocity +=
                    ((pace - section.lift) * frequency * frequency - 1.42 * frequency * section.velocity) * h;
                section.lift += section.velocity * h;
            }
            const lift = clamp(section.lift, 0, 1.1);
            const ripple = time * 4.9 - u * 8.6 + side * 1.17;
            const fan =
                side * (0.26 + 0.84 * Math.exp(-5 * u) + 0.115 * lift) +
                section.lag * 0.86 * u +
                u * (0.235 + 0.18 * lift) * sin(ripple * 0.73);
            const floor = surface(x + c * px + s * pz, z - s * px + c * pz) - y;
            const falling =
                (1 - lift) * (-1.2 + 0.97 * Math.exp(-5 * u)) +
                0.127 * lift +
                (0.17 + 0.51 * lift) * sin(ripple) * Math.sqrt(u) +
                0.22 * cos(ripple * 0.6);
            const clearance = clamp((py - floor - 0.144) / 0.29, 0, 1);
            const slope = falling < 0 ? falling * clearance + 0.32 * (1 - clearance) : falling;
            tangent.set(sin(fan) * cos(slope), sin(slope), -cos(fan) * cos(slope));
            if (i > 0) {
                px += step * tangent.x;
                py += step * tangent.y;
                pz += step * tangent.z;
                if (u > 0.16) {
                    // Keep both tails outside the pack and above sloping terrain.
                    if (-pz < 0.65) px = side * Math.max(0.34, side * px);
                    let wx = x + c * px + s * pz,
                        wz = z - s * px + c * pz;
                    for (const wall of studioWalls) {
                        const dx = wx - wall.x,
                            dz = wz - wall.z;
                        const insetX = wall.rx + 0.11 - Math.abs(dx),
                            insetZ = wall.rz + 0.11 - Math.abs(dz);
                        if (insetX > 0 && insetZ > 0) {
                            if (insetX < insetZ) wx += Math.sign(dx) * insetX;
                            else wz += Math.sign(dz) * insetZ;
                            px = c * (wx - x) - s * (wz - z);
                            pz = s * (wx - x) + c * (wz - z);
                        }
                    }
                    py = Math.max(py, floor + 0.14);
                }
            }
            const roll = side * 0.34 + (0.21 + 0.49 * lift) * sin(ripple * 0.79);
            width.set(cos(fan), 0, sin(fan)).applyAxisAngle(tangent, roll);
            up.crossVectors(tangent, width);
            const span = (0.032 + 0.06 * Math.min(u * 4, 1)) * (1 - 0.21 * u);
            for (let j = 0; j < across.length; j++) {
                const w = across[j],
                    d = w * span;
                const notch = -0.079 * (1 - Math.abs(w)) * u ** 7;
                const bow = 0.014 * (1 - w * w);
                position.setXYZ(
                    i * across.length + j,
                    px + width.x * d + tangent.x * notch + up.x * bow,
                    py + width.y * d + tangent.y * notch + up.y * bow,
                    pz + width.z * d + tangent.z * notch + up.z * bow
                );
            }
        }
        position.needsUpdate = true;
        geometry.computeVertexNormals();
    }
    return { geometry, update };
}
