import { CylinderGeometry, Shape, ShapeGeometry, TorusGeometry } from 'three';
import { Batch, type XYZ } from './batch';
import { fitRegulator } from './mapwall/regulator';

const pivot = { y: 2.05 };
const brass = '#eea643', rim = '#ffce66', bronze = '#bd7427';
const edge = '#69331f', dark = '#422120', navy = '#122f45';
const one: XYZ = [1, 1, 1];
const tau = Math.PI * 2;

function disk(b: Batch, color: string, y: number, z: number, r: number, depth: number, segments = 64) {
    b.add(new CylinderGeometry(r, r, depth, segments), color, [0, y, z], one, [Math.PI / 2, 0, 0]);
}

function bead(b: Batch, color: string, y: number, z: number, r: number, wire: number) {
    b.add(new TorusGeometry(r, wire, 6, 72), color, [0, y, z], one);
}

function dial(b: Batch) {
    const { y } = pivot, r = 0.456;
    disk(b, dark, y, 0, r + 0.005, 0.033);
    disk(b, brass, y, 0.024, r, 0.038);
    bead(b, rim, y, 0.038, r - 0.007, 0.008);
    bead(b, bronze, y, 0.043, 0.412, 0.008);
    disk(b, '#ffebc2', y, 0.032, 0.411, 0.024, 96);
    for (let i = 0; i < 60; i++) {
        const a = (i * tau) / 60;
        const hour = i % 5 === 0;
        const len = hour ? (i === 0 ? 0.031 : i === 5 || i === 55 ? 0.062 : 0.078) : 0.016;
        const xy = (radius: number, z: number): XYZ =>
            [Math.sin(a) * radius, y + Math.cos(a) * radius, z];
        const p = xy(0.388 - len / 2, 0.048);
        b.box(hour ? bronze : edge, p, [hour ? 0.013 : 0.0031, len, 0.007], [0, 0, -a]);
        if (hour) {
            b.box(rim, xy(0.388 - len / 2, 0.052), [0.005, len - 0.007, 0.002], [0, 0, -a]);
            b.ellipsoid(bronze, xy(0.433, 0.043), [0.009, 0.009, 0.005]);
            b.ellipsoid(rim, xy(0.433, 0.046), [0.005, 0.005, 0.005]);
        }
    }
    disk(b, navy, y, 0.068, 0.033, 0.041, 24);
    disk(b, brass, y, 0.091, 0.024, 0.008, 24);
    b.ellipsoid(rim, [0, y, 0.095], [0.011, 0.011, 0.007]);
}

function pendulum() {
    const b = new Batch(), y = -0.895;
    b.pole(brass, [0, -0.4, 0], 0.012, 0.8, 1, 16);
    b.pole(bronze, [0, y + 0.21, 0], 0.021, 0.073, 1, 16);
    disk(b, bronze, y, 0, 0.185, 0.032);
    disk(b, brass, y, 0.019, 0.174, 0.012);
    bead(b, rim, y, 0.016, 0.178, 0.007);
    for (let i = 0; i < 8; i++) {
        for (const s of [-1, 1]) {
            const star = new Shape();
            star.moveTo(0, 0);
            star.lineTo(0.022 * s, 0.043);
            star.lineTo(0, i % 2 ? 0.101 : 0.138);
            star.closePath();
            b.add(new ShapeGeometry(star), s < 0 ? rim : '#99551b', [0, y, 0.026], one, [0, 0, i * tau / 8]);
        }
    }
    b.ellipsoid(rim, [0, y, 0.028], [0.019, 0.019, 0.008]);
    return b.geometry();
}

export function clockCase() {
    return fitRegulator(dial, pendulum(), pivot.y);
}
