import { Quaternion, Vector3 } from 'three';
import { sleeveAngle } from './legs';
import { helm } from './seaTrial';

// In the GLB's spine frame +Z is up and -Y is forward. Measure to the
// crook between the thumb and fingers, not the end of the last phalanx.
export function glove(side: number) {
    const axis = new Vector3(side * Math.sin(sleeveAngle), 0, -Math.cos(sleeveAngle));
    const upper = axis.clone().multiplyScalar(0.238);
    const lower = axis.clone().multiplyScalar(0.201);
    lower.y = -0.05;
    const a = upper.length(), b = lower.length();
    upper.normalize();
    lower.normalize();
    const target = new Vector3(), bend = new Vector3(), joint = new Vector3(), direction = new Vector3();
    const arm = new Quaternion(), cuff = new Quaternion();
    return (angle: number, weight: number, shoulder: Quaternion, elbow: Quaternion, local?: Vector3) => {
        const lateral = side * helm.radius;
        if (local) target.copy(local);
        else target.set(lateral * Math.cos(angle) - side * 0.211, -helm.reach + 0.009,
            helm.wheelY - helm.base - 0.799 - lateral * Math.sin(angle));
        const distance = target.length();
        const along = (a * a - b * b + distance * distance) / (2 * distance);
        bend.set(side, 0, -0.74);
        bend.addScaledVector(target, -bend.dot(target) / (distance * distance)).normalize();
        joint.copy(target).multiplyScalar(along / distance)
            .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - along * along)));
        arm.setFromUnitVectors(upper, direction.copy(joint).normalize());
        shoulder.slerp(arm, weight);
        target.sub(joint).normalize().applyQuaternion(arm.invert());
        cuff.setFromUnitVectors(lower, target);
        elbow.slerp(cuff, weight);
    };
}
