import { BufferAttribute, DynamicDrawUsage, PlaneGeometry, Sphere, Vector3 } from 'three';
import { clamp, ledgeAt, surface, studioShell, furniture } from '../world/land';
import { wrap } from './motion';

const segments = 20;
const studioWalls = [...studioShell, ...furniture];
const across = [-1, -0.91, -0.81, -0.69, -0.61, -0.34, 0, 0.34, 0.61, 0.69, 0.81, 0.91, 1];
const { sin, cos } = Math;

// World-space position constraints. Air resistance depends on the fabric's
// velocity, including a turn in place. No target elevation or periodic wind.
export function streamer(side: number) {
    const geometry = new PlaneGeometry(1, 1, across.length - 1, segments);
    const { position, normal } = geometry.attributes;
    (position as BufferAttribute).setUsage(DynamicDrawUsage);
    (normal as BufferAttribute).setUsage(DynamicDrawUsage);
    geometry.boundingSphere = new Sphere(new Vector3(0, 0.67, -0.82), 1.57);
    // Parameterise by physical width instead of the number of edge loops.
    for (let i = 0; i <= segments; i++)
        for (let j = 0; j < across.length; j++) {
            geometry.attributes.uv.setXY(i * across.length + j, (across[j] + 1) * 0.5, 1 - i / segments);
        }
    const length = (side > 0 ? 0.738 : 0.714) / segments;
    const chain = Array.from({ length: segments + 1 }, () => ({
        point: new Vector3(),
        velocity: new Vector3(),
        start: new Vector3(),
        floor: 0,
    }));
    const last = new Vector3(),
        target = new Vector3(),
        base = new Vector3();
    const delta = new Vector3(),
        tangent = new Vector3(),
        width = new Vector3(),
        up = new Vector3();
    const local = chain.map(() => new Vector3());
    let lastYaw: number | undefined;
    let still = 1,
        phase = 0,
        flutter = 0;
    const rolled = new Vector3();
    function anchor(p: Vector3, origin: Vector3, c: number, s: number) {
        p.set(
            origin.x + c * side * 0.258 - s * 0.439,
            origin.y + 0.762,
            origin.z - s * side * 0.258 - c * 0.439
        );
    }
    function update(dt: number, yaw: number, x: number, y: number, z: number) {
        target.set(x, y, z);
        if (lastYaw === undefined || last.distanceToSquared(target) > 2 || dt > 0.28) {
            last.copy(target);
            lastYaw = yaw;
            still = 1;
            flutter = 0;
            for (let i = 0; i <= segments; i++) {
                const item = chain[i];
                anchor(item.point, last, cos(yaw), sin(yaw));
                item.point.y -= i * length;
                item.velocity.setScalar(0);
            }
        }
        const turn = wrap(yaw - lastYaw);
        const travel = Math.hypot(x - last.x, z - last.z);
        const speed = travel / Math.max(0.0001, dt);
        const vertical = Math.abs(y - last.y) / Math.max(0.0001, dt);
        still = speed < 0.025 && vertical < 0.05 && Math.abs(turn) < 0.0015 ? Math.min(still + dt, 1) : 0;
        const settle = clamp((still - 0.16) / 0.72, 0, 1);
        const steps = Math.max(1, Math.ceil(Math.min(dt, 0.12) * 120));
        const h = clamp(dt / steps, 0.0001, 1 / 120);
        const nearby = studioWalls.filter(
            (w) => Math.abs(w.x - x) < w.rx + 1.65 && Math.abs(w.z - z) < w.rz + 1.65
        );
        for (let step = 1; step <= steps && settle < 1; step++) {
            flutter += (Math.min(1, speed / 4) ** 2 - flutter) * (1 - Math.exp(-h * 12));
            phase += h * (6 + 2.65 * Math.min(4.5, speed));
            const f = step / steps,
                theta = lastYaw + turn * f,
                c = cos(theta),
                s = sin(theta);
            base.lerpVectors(last, target, f);
            anchor(chain[0].point, base, c, s);
            for (let i = 1; i <= segments; i++) {
                const item = chain[i],
                    p = item.point,
                    v = item.velocity;
                item.start.copy(p);
                // Relative airflow alternates across the silk. Apply the force before
                // solving lengths so the wave follows the cloth through turns.
                const u = i / segments;
                const ripple = phase - 8.4 * u + side * 1.22;
                const pressure = flutter * (0.54 + u * 0.76);
                v.y += h * (-9.81 + pressure * (26 * sin(ripple) + 7 * sin(ripple * 1.72)));
                const crosswind = h * pressure * 6.2 * cos(ripple * 0.74);
                v.x += c * crosswind;
                v.z -= s * crosswind;
                v.multiplyScalar(1 / (1 + h * (2.25 + 1.67 * v.length())));
                p.addScaledVector(v, h);
                const rock = ledgeAt(p.x, p.z);
                item.floor = (rock && base.y + 0.72 >= rock.top ? rock.top : surface(p.x, p.z)) + 0.024;
            }
            // A weak bending constraint spreads a sudden pull over the cloth.
            for (let i = 1; i < segments; i++) {
                delta.lerpVectors(chain[i - 1].point, chain[i + 1].point, 0.5);
                chain[i].point.lerp(delta, Math.min(0.2, h * 19));
            }
            for (let pass = 0; pass < 16; pass++) {
                for (let i = 1; i <= segments; i++) {
                    const p = chain[i].point,
                        prev = chain[i - 1].point;
                    delta.subVectors(p, prev);
                    delta.multiplyScalar(1 - length / Math.max(0.000001, delta.length()));
                    if (i > 1) prev.addScaledVector(delta, 0.5);
                    p.addScaledVector(delta, i > 1 ? -0.5 : -1);
                    // Sweep outside the pack, oilskin and boots during a turn.
                    const dx = p.x - base.x,
                        dz = p.z - base.z;
                    const lateral = side * (c * dx - s * dz),
                        depth = s * dx + c * dz;
                    const keepOut = Math.max(0, depth + (p.y > base.y + 0.33 ? 0.435 : 0.355));
                    const split = side * Math.max(0, 0.133 - lateral);
                    p.x += c * split - s * keepOut;
                    p.z -= s * split + c * keepOut;
                    for (const wall of nearby) {
                        const wx = p.x - wall.x,
                            wz = p.z - wall.z;
                        const ix = wall.rx + 0.07 - Math.abs(wx),
                            iz = wall.rz + 0.07 - Math.abs(wz);
                        if (ix > 0 && iz > 0) {
                            if (ix < iz) p.x += Math.sign(wx) * ix;
                            else p.z += Math.sign(wz) * iz;
                        }
                    }
                    p.y = clamp(p.y, chain[i].floor, base.y + 0.935);
                }
            }
            for (let i = 1; i <= segments; i++) {
                const { velocity, point, start, floor } = chain[i];
                velocity
                    .subVectors(point, start)
                    .multiplyScalar(1 / h)
                    .clampLength(0, 7);
                if (point.y <= floor + 0.001) velocity.multiplyScalar(0.58);
            }
        }
        // Put the chain to sleep after braking. Ignore the breathing offset so
        // intermittent floor contact cannot keep feeding energy into the tip.
        if (settle > 0) {
            anchor(base, target, cos(yaw), sin(yaw));
            // A wall can sit closer than the pack when backing against it.
            // Tuck the resting centreline towards the case in this situation.
            for (const wall of nearby) {
                const dx = base.x - wall.x,
                    dz = base.z - wall.z;
                const ix = wall.rx + 0.046 - Math.abs(dx),
                    iz = wall.rz + 0.046 - Math.abs(dz);
                if (ix > 0 && iz > 0) {
                    if (ix < iz) base.x += Math.sign(dx) * ix;
                    else base.z += Math.sign(dz) * iz;
                }
            }
            const rock = ledgeAt(base.x, base.z);
            const restFloor = (rock && base.y >= rock.top ? rock.top : surface(base.x, base.z)) + 0.028;
            const drop = Math.min(length, Math.max(0, base.y - restFloor) / segments);
            const blend = settle === 1 ? 1 : 1 - Math.exp(-dt * settle * 12);
            for (let i = 0; i <= segments; i++) {
                const item = chain[i];
                const bend = Math.min(i * 0.25, 1);
                anchor(delta, target, cos(yaw), sin(yaw));
                delta.lerp(base, bend);
                delta.y -= i * drop;
                item.point.lerp(delta, blend);
                item.velocity.multiplyScalar(1 - blend);
            }
            if (settle === 1) flutter = 0;
        }
        last.copy(target);
        lastYaw = yaw;
        const c = cos(yaw),
            s = sin(yaw);
        for (let i = 0; i <= segments; i++) {
            const p = chain[i].point;
            local[i].set(c * (p.x - x) - s * (p.z - z), p.y - y, s * (p.x - x) + c * (p.z - z));
        }
        // Parallel transport keeps the wide face from flipping as it drops.
        width.set(1, 0, side * 0.15);
        for (let i = 0; i <= segments; i++) {
            const p = local[i],
                u = i / segments;
            tangent.subVectors(local[Math.min(segments, i + 1)], local[Math.max(0, i - 1)]).normalize();
            width.addScaledVector(tangent, -width.dot(tangent)).normalize();
            const twist =
                side * (0.24 + 0.48 * flutter) * Math.min(1, u * 4) +
                0.43 * flutter * sin(phase - 6.6 * u + side);
            rolled.copy(width).applyAxisAngle(tangent, twist);
            up.crossVectors(tangent, rolled);
            const span = 0.03 + 0.053 * Math.min(u * 4, 1) - 0.012 * u;
            for (let j = 0; j < across.length; j++) {
                const w = across[j],
                    d = w * span,
                    bow = 0.008 * (1 - w * w);
                const notch = -0.057 * (1 - Math.abs(w)) * u ** 6;
                position.setXYZ(
                    i * across.length + j,
                    p.x + rolled.x * d + tangent.x * notch + up.x * bow,
                    p.y + rolled.y * d + tangent.y * notch + up.y * bow,
                    p.z + rolled.z * d + tangent.z * notch + up.z * bow
                );
            }
        }
        position.needsUpdate = true;
        geometry.computeVertexNormals();
    }
    return { geometry, update };
}
