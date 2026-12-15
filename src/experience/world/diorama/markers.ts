import {
    type Camera, CanvasTexture, Group, LatheGeometry, MathUtils, Mesh, MeshBasicMaterial,
    PlaneGeometry, SRGBColorSpace, Vector2, Vector3,
} from 'three';
import type { createDiorama } from './index';
import { stages, symbols } from './labels';

type Diorama = ReturnType<typeof createDiorama>;
type Kind = keyof typeof symbols | 'incident';

// Dimensions in metres on the miniature. The stems meet the bottom edge
// of each sign, so an orbit never changes the length or side of a leader.
function marker(kind: Kind, width: number, height: number, lift: number) {
    const root = new Group();
    root.name = 'Diorama-' + kind;
    const canvas = document.createElement('canvas');
    canvas.width = 384;
    canvas.height = Math.round(canvas.width * height / width);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    const material = new MeshBasicMaterial({
        map: texture, transparent: true, depthWrite: false, toneMapped: false,
    });
    const face = new Mesh(new PlaneGeometry(width, height).translate(0, height / 2, 0), material);
    face.position.y = lift;
    const profile = [
        new Vector2(0, 0), new Vector2(.023, .018), new Vector2(.021, .032),
        new Vector2(.006, .045), new Vector2(.006, lift), new Vector2(0, lift),
    ];
    const stem = new Mesh(new LatheGeometry(profile, 8),
        new MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false }));
    root.add(stem, face);
    let last = '';

    // Only the ink changes. No screen-space positioning or per-frame uploads.
    function paint(title: string, value: string, color: string, step = -1) {
        const key = value + color + step;
        if (key === last) return;
        last = key;
        stem.material.color.set(color);
        const c = canvas.getContext('2d')!;
        const { width: w, height: h } = canvas;
        const incident = kind === 'incident';
        const middle = (h - (incident ? 11 : 0)) / 2;
        c.clearRect(0, 0, w, h);
        c.beginPath();
        c.moveTo(2, 2);
        c.lineTo(w - 2, 2);
        c.lineTo(w - 2, h - 14);
        c.lineTo(w - 14, h - 2);
        c.lineTo(2, h - 2);
        c.closePath();
        const tint = c.createLinearGradient(0, 0, 0, h);
        tint.addColorStop(0, '#153d49');
        tint.addColorStop(1, '#061b2a');
        c.fillStyle = tint;
        c.fill();
        c.strokeStyle = color;
        c.lineWidth = 3;
        c.stroke();
        c.save();
        c.translate(14, middle - 24);
        c.scale(2, 2);
        c.lineWidth = 1.9;
        c.lineCap = c.lineJoin = 'round';
        const path = incident ? (step === 3 ? 'M3 12l6 6L21 5' : 'M12 2L23 21H1ZM12 9v5m0 3v.1') : symbols[kind];
        c.stroke(new Path2D(path));
        c.restore();
        c.textBaseline = 'middle';
        c.font = 'bold 40px "Microsoft YaHei", sans-serif';
        c.fillStyle = color;
        c.textAlign = 'right';
        const valueWidth = Math.min(156, c.measureText(value).width);
        c.fillText(value, w - 15, middle, valueWidth);
        c.fillStyle = '#fff6dc';
        c.textAlign = 'left';
        c.fillText(title, 73, middle, w - 105 - valueWidth);
        if (incident) {
            for (let i = 0; i < 4; i++) {
                c.fillStyle = i <= step ? color : '#486472';
                c.fillRect(14 + 90 * i, h - 14, 85, 6);
            }
        }
        texture.needsUpdate = true;
    }

    function aim(eye: Vector3, opacity: number) {
        const dx = eye.x - root.position.x, dz = eye.z - root.position.z;
        const dy = eye.y - root.position.y - lift;
        const range = Math.hypot(dx, dy, dz);
        const yaw = Math.atan2(dx, dz);
        // Face the visitor without locking the plane parallel to the screen.
        // A slight upward rake keeps the lettering legible from above the table.
        const pitch = Math.atan2(dy, Math.hypot(dx, dz));
        face.rotation.set(-.15 - .46 * Math.max(0, pitch), yaw - .38 * Math.sin(yaw), 0, 'YXZ');
        const fade = opacity * MathUtils.smoothstep(range, 1.4, 3.1) * (1 - MathUtils.smoothstep(range, 10, 14));
        material.opacity = .94 * fade;
        stem.material.opacity = .85 * fade;
        root.visible = fade > .01;
    }

    function dispose() {
        root.removeFromParent();
        face.geometry.dispose();
        stem.geometry.dispose();
        material.dispose();
        stem.material.dispose();
        texture.dispose();
    }
    return { root, paint, aim, dispose };
}

export function createDioramaMarkers(model: Diorama, english: boolean) {
    const { surface, plaza, patrol } = model.anchors;
    const bridge = marker('bridge', .80, .172, .22);
    const office = marker('office', .86, .18, .37);
    const car = marker('car', .74, .166, .18);
    const report = marker('incident', .94, .218, .49);
    bridge.root.position.set(1.91, .86, -.66);
    office.root.position.set(-3.19, .31, -.53);
    report.root.position.copy(plaza.position);
    report.root.position.y += .286;
    const markers = [bridge, office, car, report];
    for (const item of markers) surface.add(item.root);
    const eye = new Vector3();
    const lang = english ? 1 : 0;
    const text = (zh: string, en: string) => english ? en : zh;

    function update(camera: Camera, opacity: number) {
        if (!opacity) {
            for (const item of markers) item.root.visible = false;
            return;
        }
        surface.worldToLocal(camera.getWorldPosition(eye));
        // Read only the translation. Reversing the vehicle must not spin the sign.
        car.root.position.setFromMatrixPosition(patrol.matrix);
        car.root.position.y += .117;
        const { stage, bridgeCars } = model.telemetry;
        const { color, event, car: status, step } = stages[stage];
        const blue = stages.patrol.color;
        bridge.paint(text('河口大桥', 'Bridge'), bridgeCars + text(' 辆', bridgeCars === 1 ? ' car' : ' cars'), blue);
        office.paint(text('警务室', 'Outpost'), step === 0 ? text('接警', 'Alert') :
            step === 1 || step === 2 ? text('已派警', 'Sent') : text('值守中', 'On duty'), blue);
        car.paint(text('巡逻车', 'Patrol 01'), status[lang], '#56f5c9');
        if (stage !== 'patrol') report.paint(text('西广场', 'West Plaza'), event[lang], color, step);
        for (const item of markers) item.aim(eye, item === report ? opacity * model.telemetry.alert : opacity);
    }

    return { update, dispose: () => markers.forEach(item => item.dispose()) };
}
