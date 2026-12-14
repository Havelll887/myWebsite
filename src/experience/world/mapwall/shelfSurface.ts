import { type BufferGeometry, PlaneGeometry } from 'three';
import { type XYZ } from '../batch';

// Pixel rectangles on cabin-mapwall-shelf.webp. Joinery copies the UVs into
// its shared mesh, so the individual covers and leaves need no extra draws.
export type Print = { kind: number; x: number; y: number; w: number; h: number };
export function print(g: BufferGeometry, kind: number, x: number, y: number, w: number, h: number) {
    g.userData.print = { kind, x, y, w, h };
}

export function sheet(cols: number, rows: number, point: (u: number, v: number) => XYZ) {
    const g = new PlaneGeometry(1, 1, cols, rows);
    const { position, uv } = g.attributes;
    for (let i = 0; i < position.count; i++)
        position.setXYZ(i, ...point(uv.getX(i), uv.getY(i)));
    g.computeVertexNormals();
    return g;
}
