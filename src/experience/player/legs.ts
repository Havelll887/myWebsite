import { Bone, MathUtils, Skeleton, SkinnedMesh } from 'three';
import { bindRaincoat } from './raincoat';

// The GLB has a rigid piston, with its round knee bearing 115 mm below
// the hip. Split it there on the instance only, keeping the cached GLB intact.
const thigh = 0.115;
const shin = 0.203;
export const hipHeight = 0.478;
export const legLength = thigh + shin;

// The padded collar rises 146 mm above the ankle. The chassis extends
// 49 mm below the hip, and its front edge dips further as Ray leans.
export function minimumAnkleDrop(lean: number) {
    const forwardDip = 0.035 * MathUtils.smoothstep(lean, 0.14, 0.43)
        + 0.022 * MathUtils.smoothstep(lean, 0.42, 0.65);
    return 0.146 + 0.049 + 0.004 + forwardDip;
}

export function bootLift(lift: number, room: number, pitch: number, roll: number) {
    // Reserve space for the upper edge of the collar when the sole tilts.
    const rim = 0.02 * MathUtils.smoothstep(Math.abs(pitch) + Math.abs(roll), 0, 0.5);
    return MathUtils.clamp(room - rim * MathUtils.smoothstep(lift, 0, 0.09), 0, lift);
}

// The sleeves are flared 0.729 radians from vertical in ray.py. Flex in
// the plane of each forearm, using the cuff as the elbow bearing.
export const sleeveAngle = 0.729;

export function articulateLimbs(mesh: SkinnedMesh) {
    const bones = mesh.skeleton.bones.slice();
    const geometry = mesh.geometry.clone();
    const { position, skinIndex, _finish: finish } = geometry.attributes;
    for (const side of ['R', 'L']) {
        const sign = side === 'R' ? -1 : 1;
        const arm = mesh.skeleton.getBoneByName('Arm' + side)!;
        const elbow = new Bone();
        elbow.name = 'Elbow' + side;
        elbow.position.set(sign * Math.sin(sleeveAngle), 0, -Math.cos(sleeveAngle)).multiplyScalar(0.238);
        arm.add(elbow);
        const elbowIndex = bones.push(elbow) - 1;
        const armIndex = bones.indexOf(arm);
        const hip = mesh.skeleton.getBoneByName('Hip' + side)!;
        const boot = mesh.skeleton.getBoneByName('Boot' + side)!;
        const knee = new Bone();
        knee.name = 'Knee' + side;
        knee.position.z = -thigh;
        hip.add(knee);
        knee.add(boot);
        boot.position.z = -shin;

        const hipIndex = bones.indexOf(hip);
        const kneeIndex = bones.push(knee) - 1;
        const pivot = hipHeight - thigh;
        for (let i = 0; i < position.count; i++) {
            if (skinIndex.getX(i) === armIndex) {
                // Leave the cloth and sleeve lining with the upper arm.
                if (finish.getX(i) !== 4 && finish.getX(i) !== 8) skinIndex.setX(i, elbowIndex);
                continue;
            }
            if (skinIndex.getX(i) !== hipIndex) continue;
            const height = position.getY(i);
            // The long shaft is one cylinder. Seat its upper cap inside the
            // bearing so it cannot stick through the coat when the knee bends.
            if (height > hipHeight) position.setY(i, height - thigh);
            else if (height > pivot - 0.056) continue;
            skinIndex.setX(i, kneeIndex);
        }
    }
    const panels = bindRaincoat(geometry, bones);
    mesh.geometry = geometry;
    mesh.updateWorldMatrix(true, false);
    for (const bone of bones) bone.updateWorldMatrix(true, false);
    mesh.bind(new Skeleton(bones), mesh.bindMatrix);
    return panels;
}

// Solve hip → knee → ankle in the sagittal plane. Beyond full extension
// the boot slides on its piston, as in the original running gait.
export function poseLeg(hip: Bone, knee: Bone, boot: Bone, reach: number, drop: number, tilt: number, lean: number) {
    const length = Math.hypot(reach, drop);
    const angle = Math.acos(MathUtils.clamp((length * length - thigh * thigh - shin * shin) / (2 * thigh * shin), -1, 1));
    const upper = -Math.atan2(reach, drop) - Math.atan2(shin * Math.sin(angle), thigh + shin * Math.cos(angle));
    hip.rotation.x = upper - lean;
    knee.rotation.x = angle;
    boot.position.z = -Math.max(shin, length - thigh);
    boot.rotation.x = tilt - upper - angle;
}
