import { BufferAttribute, DynamicDrawUsage, PlaneGeometry, Sphere, Vector3 } from 'three';
import { clamp, ledgeAt, smooth, surface, studioShell, furniture } from '../world/land';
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
    // The pack pin is in front of the rounded backrest. Lay the silk over
    // the narrow top first, then let the loose end fall behind the chair.
    const lip = 10;
    const tail = local.map(() => ({ p: new Vector3(), v: new Vector3(), last: new Vector3() }));
    let draped = false;
    function seatCloth(seat: number, wind: number, turn: number, offset: number, dt: number) {
        const n = Math.max(1, Math.ceil(Math.min(dt, .12) * 120));
        const h = Math.max(.0001, Math.min(dt / n, 1 / 120));
        phase += dt * (1.65 + wind * 9);
        flutter = wind;
        local[0].set(side * .258, .762, -.439);
        for (let i = 1; i <= lip; i++) {
            const u = (i - .5) / lip;
            const slope = (.93 - offset * 6) * (1 - smooth(u, .06, .54)) - 1.07 * smooth(u, .68, 1.04);
            const fold = -Math.PI / 2 + seat * (Math.PI / 2 + slope);
            delta.set(-side * seat * (side > 0 ? .26 : .11) * (1 - u * .64), sin(fold), -cos(fold));
            local[i].copy(local[i - 1]).addScaledVector(delta.normalize(), length);
        }
        const support = local[lip];
        if (!draped) {
            for (let i = lip + 1; i <= segments; i++) {
                tail[i].p.set(0, -length * (i - lip), 0);
                tail[i].v.setScalar(0);
            }
        }
        draped = true;
        // Work relative to the rear contact so translation of the boat
        // cannot kick the free cloth. Only airflow and turns lift the ends.
        for (let s = 0; s < n; s++) {
            for (let i = lip + 1; i <= segments; i++) {
                const { p, v, last } = tail[i];
                const u = (i - lip) / (segments - lip);
                const billow = sin(phase - 4.8 * u + side);
                last.copy(p);
                v.x += h * seat * (1.26 * cos(phase * .61 - 2.4 * u) + .66 * side + 9 * turn + 3 * wind * billow);
                v.y += h * (-9.81 + wind * wind * (6.1 + 9.5 * billow * u));
                v.z -= h * seat * (1.85 + 1.35 * billow + wind * (13.5 + 6.3 * billow));
                v.multiplyScalar(1 / (1 + h * (4.5 + v.length())));
                p.addScaledVector(v, h);
            }
            for (let pass = 0; pass < 9; pass++) {
                for (let i = lip + 1; i <= segments; i++) {
                    const a = tail[i - 1].p, b = tail[i].p;
                    delta.subVectors(b, a);
                    delta.multiplyScalar(1 - length / Math.max(.000001, delta.length()));
                    if (i > lip + 1) a.addScaledVector(delta, .5);
                    b.addScaledVector(delta, i === lip + 1 ? -1 : -.5);
                    b.z = Math.min(b.z, -.018 * seat * Math.min(1, (i - lip) / 3));
                }
            }
            for (let i = lip + 1; i <= segments; i++) {
                const { p, v, last } = tail[i];
                v.subVectors(p, last).multiplyScalar(1 / h).clampLength(0, 4);
                local[i].copy(support).add(p);
                local[i].y = Math.max(.09, local[i].y);
            }
        }
    }
    // A low seat has no raised rim behind the pack. Drop from the pin and
    // fold the loose end inwards along the upholstery, away from the wall.
    function cushionCloth(seat: number, offset: number) {
        local[0].set(side*.258, .762, -.439);
        const contact = .437-offset;
        for (let i=1; i<=segments; i++) {
            const u = (i-.5)/segments;
            const bend = smooth(u, .33, .54);
            const turn = smooth(u, .58, .85);
            const angle = seat*bend*(Math.PI/2);
            const inward = seat*(1.02-1.81*turn);
            delta.set(-side*sin(angle)*sin(inward), -cos(angle), -sin(angle)*cos(inward));
            local[i].copy(local[i-1]).addScaledVector(delta, length);
            const base = contact + .009*sin(u*15+side);
            local[i].y += seat*Math.max(0, base-local[i].y);
        }
    }
    function anchor(p: Vector3, origin: Vector3, c: number, s: number) {
        p.set(
            origin.x + c * side * 0.258 - s * 0.439,
            origin.y + 0.762,
            origin.z - s * side * 0.258 - c * 0.439
        );
    }
    function update(dt: number, yaw: number, x: number, y: number, z: number,
        aboard?: { seat: number; speed: number; turn?: number; pinY?: number; cushion?: boolean }, water?: number) {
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
        const settle = water === undefined ? clamp((still - 0.16) / 0.72, 0, 1) : 0;
        const steps = Math.max(1, Math.ceil(Math.min(dt, 0.12) * 120));
        const h = clamp(dt / steps, 0.0001, 1 / 120);
        const nearby = aboard ? [] : studioWalls.filter(
            (w) => Math.abs(w.x - x) < w.rx + 1.65 && Math.abs(w.z - z) < w.rz + 1.65
        );
        for (let step = 1; step <= steps && !aboard && settle < 1; step++) {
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
                const submerged = water === undefined ? 0 : clamp((water - p.y + .02) * 9, 0, 1);
                v.y += h * 15 * submerged;
                v.multiplyScalar(1 / (1 + h * (2.25 + 1.67 * v.length() + 13 * submerged)));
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
        if (!aboard && settle > 0) {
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
        if (aboard) {
            lastYaw = undefined;
            if (aboard.cushion) {
                draped = false;
                cushionCloth(aboard.seat, aboard.pinY ?? 0);
            } else seatCloth(aboard.seat, aboard.speed, aboard.turn ?? 0, aboard.pinY ?? 0, dt);
        } else draped = false;
        // Parallel transport keeps the wide face from flipping as it drops.
        width.set(1, 0, aboard ? 0 : side * 0.15);
        for (let i = 0; i <= segments; i++) {
            const p = local[i],
                u = i / segments;
            tangent.subVectors(local[Math.min(segments, i + 1)], local[Math.max(0, i - 1)]).normalize();
            width.addScaledVector(tangent, -width.dot(tangent)).normalize();
            const twist = aboard ? smooth(u, .44, .91) * (.29 * side + .29 * sin(phase - 4 * u + side)
                + .54 * flutter * cos(phase - 7 * u + side)) :
                side * (0.24 + 0.48 * flutter) * Math.min(1, u * 4) +
                0.43 * flutter * sin(phase - 6.6 * u + side);
            rolled.copy(width).applyAxisAngle(tangent, twist);
            if (aboard?.cushion) {
                // Keep the width of the ribbon flat too, not just its centre.
                delta.set(-tangent.z, 0, tangent.x).normalize();
                rolled.lerp(delta, aboard.seat*smooth(u,.33,.55)).normalize();
            }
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
