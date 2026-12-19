import { CanvasTexture, MathUtils, SRGBColorSpace } from 'three';
import type { SeaTrial } from '../player/seaTrial';
import { berth } from '../player/seaTrial';
import { shore, tower } from './land';
import { pier } from './pier';

const width = 1296, height = 360;
const cx = 715, cy = 180;
const arc = Math.PI * .75;
const cyan = '#69f6e0', white = '#f3ffff', amber = '#ffb352';
const x = (a: number) => 374 + 2.63 * a, y = (b: number) => 257 + 2.63 * b;
const scaleAngle = (speed: number) => arc * (1 - MathUtils.clamp(speed, 0, 20) / 10);
export const dialOffset = (cx - width / 2) * .32 / height;

// Zero is at seven-thirty. Sweep on power-up, then track actual speed.
// The needle is a separate mesh, so steering never uploads a full texture per frame.
export function needleAngle(knots: number, seconds: number, reduced: boolean) {
    const speed = reduced ? knots : MathUtils.lerp(
        20 * MathUtils.smoothstep(seconds, .06, .59), knots, MathUtils.smoothstep(seconds, .59, 1.22));
    return scaleAngle(speed);
}

export function plotter() {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const c = canvas.getContext('2d')!;
    function text(value: string, a: number, b: number, size: number, color = white) {
        c.fillStyle = color;
        c.font = 'bold ' + size + 'px Arial, sans-serif';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText(value, a, b);
    }
    function line(a: number, b: number, d: number, e: number, color: string, weight = 1) {
        c.beginPath();
        c.moveTo(a, b);
        c.lineTo(d, e);
        c.lineWidth = weight;
        c.strokeStyle = color;
        c.stroke();
    }
    function disk(a: number, b: number, r: number, color: string | CanvasGradient) {
        c.beginPath();
        c.arc(a, b, r, 0, 2 * Math.PI);
        c.fillStyle = color;
        c.fill();
    }
    const panel = c.createLinearGradient(0, 0, 55, height);
    panel.addColorStop(0, '#224357');
    panel.addColorStop(.47, '#0a2231');
    panel.addColorStop(1, '#061520');
    c.fillStyle = panel;
    c.fillRect(0, 0, width, height);

    // North-up chart. The depth bands, tower, dock and own ship share one
    // projection, with extra space to the west for the compass rose.
    c.save();
    c.beginPath();
    if (c.roundRect) c.roundRect(16, 16, 505, 328, 18);
    else c.rect(16, 16, 505, 328);
    c.strokeStyle = '#82b8c6';
    c.lineWidth = 3;
    c.stroke();
    c.clip();
    const sea = c.createLinearGradient(40, 50, 470, 345);
    sea.addColorStop(0, '#083559');
    sea.addColorStop(.7, '#046385');
    sea.addColorStop(1, '#0eb7af');
    c.fillStyle = sea;
    c.fillRect(0, 0, 530, height);
    for (const [offset, color] of [[-22,'#057799'],[-12,'#078ea2'],[-7,'#17acb3'],
        [-3,'#54d5c6'],[-1,'#f1cb85'],[0,'#83b877'],[3,'#418d74'],[11,'#226a63']] as const) {
        c.beginPath();
        c.moveTo(530, -2);
        for (let z = -100; z <= 42; z++) c.lineTo(x(shore(z) + offset), y(z));
        c.lineTo(530, height);
        c.fillStyle = color;
        c.fill();
        c.strokeStyle = '#d5ffff44';
        c.stroke();
    }
    for (let i = 0; i < 10; i++) {
        line(51 + i * 53, 0, 51 + i * 53, height, '#bbffff29');
        line(0, 23 + i * 53, 530, 23 + i * 53, '#bbffff29');
    }
    disk(76, 77, 41, '#062d4fb0');
    for (let i = 0; i < 16; i++) {
        const a = i * Math.PI / 8;
        line(76 + 38 * Math.cos(a), 77 + 38 * Math.sin(a),
            76 + 32 * Math.cos(a), 77 + 32 * Math.sin(a), white, i % 4 ? 1 : 3);
    }
    text('N', 76, 53, 17);
    text('▲', 76, 79, 29, amber);
    c.fillStyle = '#ecdfbf';
    const deck = (l: number, r: number, n: number, s: number) =>
        c.fillRect(x(l), y(n), x(r) - x(l), y(s) - y(n));
    deck(pier.end, pier.join, pier.north, pier.south);
    deck(pier.join, pier.entry, pier.z - pier.halfWidth, pier.south);
    deck(pier.join, pier.join + pier.landing, pier.south, pier.south + pier.landing);
    disk(x(tower.x), y(tower.z), 14, '#ffe67555');
    disk(x(tower.x), y(tower.z), 7, amber);
    disk(x(tower.x), y(tower.z), 4, white);
    disk(x(berth.x), y(berth.z), 14, amber);
    disk(x(berth.x), y(berth.z), 10, '#056987');
    line(49, 310, 102, 310, white, 3);
    text('20 m', 76, 288, 19);
    c.restore();


    // Polished concentric bezel, sunken face and graduated luminous track.
    const rim = c.createLinearGradient(cx-100, 30, cx+90, 325);
    for (const [f, color] of [[0,'#426171'],[.19,'#fcfcf3'],[.41,'#516275'],
        [.64,'#082438'],[.86,'#b6d2d7'],[1,'#425361']] as const) rim.addColorStop(f,color);
    disk(cx,cy,174,'#03131f');
    disk(cx,cy,169,rim);
    disk(cx,cy,162,'#031521');
    const face = c.createRadialGradient(cx,cy,28,cx,cy,156);
    face.addColorStop(0,'#223e4f');
    face.addColorStop(.78,'#0e2636');
    face.addColorStop(1,'#06101b');
    disk(cx,cy,155,face);
    for (let i = 0; i <= 80; i++) {
        const a = scaleAngle(i / 4);
        const dx = -Math.sin(a), dy = -Math.cos(a);
        const r = i % 8 === 0 ? 128 : i % 4 === 0 ? 135 : 142;
        line(cx + dx*r, cy + dy*r, cx + dx*152, cy + dy*152,
            i >= 68 ? amber : i % 4 ? '#74acbb' : cyan, i % 4 ? 2 : 5);
        if (!(i % 8)) text(String(i/4), cx+dx*109, cy+dy*109, 24, i >= 68 ? amber : white);
    }
    text('kn', cx, cy+54, 23, cyan);
    text('HDG', 953, 59, 26, cyan);
    line(913, 156, 1254, 156, '#6c96a6', 2);
    text('PWR', 953, 210, 24, cyan);
    text('BAT', 953, 293, 24, cyan);
    c.strokeStyle = '#92c4d1';
    c.lineWidth = 3;
    c.strokeRect(1018,268,213,51);
    c.fillStyle = '#92c4d1';
    c.fillRect(1233,282,9,24);
    for (let i = 0; i < 8; i++) {
        c.fillStyle = i < 7 ? '#84e594' : '#2c4755';
        c.fillRect(1026+i*25,276,21,35);
    }
    text('ϟ', 1121, 295, 38, '#102837');
    const fixed = document.createElement('canvas');
    fixed.width = width;
    fixed.height = height;
    fixed.getContext('2d')!.drawImage(canvas,0,0);
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    let last = '';
    function update(state: SeaTrial, speed: string) {
        const { yaw, x: a, z: b } = state.boat;
        const heading = (Math.round(270 - yaw * 180 / Math.PI) % 360 + 360) % 360;
        const power = Math.round(14 * state.thrust);
        const key = [Math.round(x(a)), Math.round(y(b)), speed, heading, power].join('/');
        if (last === key) return;
        last = key;
        c.drawImage(fixed,0,0);
        text(speed, cx, cy+104, 53);
        text(heading.toString().padStart(3,'0') + '°', 1133, 67, 73);
        text(power < 0 ? 'R' : power > 0 ? 'D' : 'N', 953, 107, 32, power < 0 ? amber : white);
        for (let i = 0; i < 14; i++) {
            c.fillStyle = i < Math.abs(power) ? power < 0 || i > 11 ? amber : cyan : '#304e5e';
            c.fillRect(1018 + i * 17, 190, 12, 39);
        }
        c.save();
        // Keep the marker inside the chart after passing its printed extent.
        c.translate(MathUtils.clamp(x(a), 36, 501), MathUtils.clamp(y(b), 36, 324));
        c.rotate(heading * Math.PI / 180);
        c.setLineDash([7,6]);
        line(0,-19,0,-Math.min(80, 33 + state.knots*3),white,3);
        c.setLineDash([]);
        c.beginPath();
        c.moveTo(0,-19);
        c.lineTo(11,13);
        c.lineTo(0,8);
        c.lineTo(-11,13);
        c.closePath();
        c.strokeStyle = '#003853';
        c.lineWidth = 5;
        c.stroke();
        c.fillStyle = white;
        c.fill();
        c.restore();
        map.needsUpdate = true;
    }
    return { map, update };
}
