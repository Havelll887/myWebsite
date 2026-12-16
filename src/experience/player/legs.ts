import { Bone, MathUtils, Skeleton, SkinnedMesh } from 'three';

// The GLB has a rigid piston, with its round knee bearing 115 mm below
// the hip. Split it there on the instance only, keeping the cached GLB intact.
const thigh = 0.115;
const shin = 0.203;
export const hipHeight = 0.478;
export const legLength = thigh + shin;

export function articulateLegs(mesh: SkinnedMesh) {
    const bones = mesh.skeleton.bones.slice();
    const geometry = mesh.geometry.clone();
    const { position, skinIndex } = geometry.attributes;
    for (const side of ['R', 'L']) {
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
            if (skinIndex.getX(i) !== hipIndex) continue;
            const height = position.getY(i);
            // The long shaft is one cylinder. Seat its upper cap inside the
            // bearing so it cannot stick through the coat when the knee bends.
            if (height > hipHeight) position.setY(i, height - thigh);
            else if (height > pivot - 0.056) continue;
            skinIndex.setX(i, kneeIndex);
        }
    }
    mesh.geometry = geometry;
    mesh.updateWorldMatrix(true, false);
    for (const bone of bones) bone.updateWorldMatrix(true, false);
    mesh.bind(new Skeleton(bones), mesh.bindMatrix);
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
