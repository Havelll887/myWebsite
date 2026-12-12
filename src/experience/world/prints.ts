import { CanvasTexture, SRGBColorSpace } from 'three';

function paper(width: number, height: number) {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    return canvas.getContext('2d')!;
}
function finish(c: CanvasRenderingContext2D) {
    const map = new CanvasTexture(c.canvas);
    map.colorSpace = SRGBColorSpace;
    map.anisotropy = 4;
    return map;
}
function stroke(c: CanvasRenderingContext2D, ink: string, w: number, points: number[][]) {
    c.strokeStyle = ink;
    c.lineWidth = w;
    c.beginPath();
    points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    c.stroke();
}
function circle(c: CanvasRenderingContext2D, x: number, y: number, r: number, ink: string, w = 0) {
    c.beginPath();
    c.arc(x, y, r, 0, 2 * Math.PI);
    if (w) {
        c.lineWidth = w;
        c.strokeStyle = ink;
        c.stroke();
    } else {
        c.fillStyle = ink;
        c.fill();
    }
}
function shape(c: CanvasRenderingContext2D, ink: string, points: number[][]) {
    c.fillStyle = ink;
    c.beginPath();
    for (const [x, y] of points) c.lineTo(x, y);
    c.closePath();
    c.fill();
}

export function windRose() {
    const c = paper(768, 1080);
    c.translate(384, 540);
    const light = '#da9750',
        shadow = '#74362e',
        dark = '#522f33',
        mid = '#b66037',
        gold = '#f1bc6f',
        ink = '#244751';
    c.fillStyle = '#a44732';
    c.fillRect(-384, -540, 768, 1080);
    for (const [d, w, col] of [
        [14, 16, shadow],
        [32, 6, gold],
        [54, 34, ink],
        [76, 4, light],
        [90, 4, mid],
    ] as const) {
        c.lineWidth = w;
        c.strokeStyle = col;
        c.strokeRect(-384 + d, -540 + d, 768 - 2 * d, 1080 - 2 * d);
    }
    for (let i = 0; i < 4; i++) {
        const r = i % 2 ? 540 : 384,
            h = i % 2 ? 384 : 540;
        const n = i % 2 ? 18 : 12;
        for (let j = 0; j <= n; j++) {
            const x = ((2 * j) / n - 1) * (r - 54);
            shape(c, light, [
                [x - 18, -h + 54],
                [x, -h + 43],
                [x + 18, -h + 54],
                [x, -h + 65],
            ]);
            circle(c, x, -h + 54, 4, dark);
            if (j < n) circle(c, x + (r - 54) / n, -h + 54, 4, gold);
        }
        const corner = [
            [-r + 99, -h + 99],
            [-r + 204, -h + 99],
            [-r + 99, -h + 204],
        ];
        shape(c, shadow, corner);
        stroke(c, light, 3, corner);
        for (let j = 0; j < 5; j++)
            stroke(c, mid, 2, [
                [-r + 104, -h + 104],
                [-r + 180 - j * 19, -h + 104 + 19 * j],
            ]);
        c.rotate(Math.PI / 2);
    }
    for (const s of [-1, 1]) {
        for (let i = 0; i < 6; i++) {
            const pts = Array.from({ length: 177 }, (_, j) => {
                const x = j * 3 - 264;
                return [x, s * (366 + i * 11 + 8 * Math.sin(x * 0.039 + i * 0.33) - 0.00068 * x * x)];
            });
            stroke(c, i === 2 ? light : shadow, 3, pts);
        }
        circle(c, 0, 310 * s, 16, mid);
        circle(c, 0, 310 * s, 7, gold);
    }
    circle(c, 0, 0, 235, shadow);
    for (const [r, col, w] of [
        [248, mid, 3],
        [237, light, 5],
        [220, mid, 2],
        [193, light, 4],
        [167, mid, 2],
        [114, mid, 4],
    ] as const)
        circle(c, 0, 0, r, col, w);
    for (let i = 0; i < 64; i++) {
        stroke(c, i % 4 === 0 ? gold : mid, i % 4 ? 2 : 5, [
            [0, -214],
            [0, i % 4 ? -205 : -196],
        ]);
        c.rotate(Math.PI / 32);
    }
    for (const long of [false, true]) {
        for (let i = 0; i < 4; i++) {
            const r = long ? 216 : 157;
            shape(c, long ? light : mid, [
                [0, -r],
                [0, 0],
                [-43, -43],
            ]);
            shape(c, long ? ink : dark, [
                [0, -r],
                [0, 0],
                [43, -43],
            ]);
            stroke(c, light, 2, [
                [-43, -43],
                [0, -r],
                [43, -43],
            ]);
            c.rotate(Math.PI / 2);
        }
        c.rotate(Math.PI / 4);
    }
    circle(c, 0, 0, 56, ink);
    circle(c, 0, 0, 50, light, 4);
    circle(c, 0, 0, 29, gold);
    return finish(c);
}

// Small original prints from around the bay. One print is also mounted in
// landscape format over the sofa. Use the same limited ink palette throughout.
export function seascape(variant: number) {
    const c = paper(1024, 512);
    const sky = c.createLinearGradient(0, 0, 0, 326);
    const pair = [
        ['#284e68', '#f1a25e'],
        ['#84668e', '#ffd291'],
        ['#375976', '#a7d3ce'],
        ['#35406c', '#eb8682'],
        ['#2190a1', '#ffe1a3'],
    ][variant % 5];
    sky.addColorStop(0, pair[0]);
    sky.addColorStop(1, pair[1]);
    c.fillStyle = sky;
    c.fillRect(0, 0, 1024, 512);
    const sun = 645 - variant * 65;
    circle(c, sun, 202, 105, '#fff7d323');
    circle(c, sun, 202, 82, '#ffdf9455');
    circle(c, sun, 202, 64, '#ffe4a1');
    for (let i = 0; i < 24; i++) {
        const x = ((i * 4241 + variant * 67) % 1160) - 80,
            y = 62 + 148 * (0.5 + 0.5 * Math.sin(i * 39.3));
        shape(c, '#fff1bd57', [
            [x - 71, y],
            [x, y - 3],
            [x + 78, y],
            [x + 130, y + 3],
            [x + 41, y + 4],
        ]);
    }
    for (let j = 0; j < 3; j++) {
        const pts = [[0, 390]];
        for (let i = 0; i <= 128; i++) {
            const h =
                53 * Math.sin(i * 0.076 + variant * 0.6 + j * 0.81) +
                22 * Math.sin(i * 0.21 + j) +
                6 * Math.cos(i * 0.93);
            pts.push([i * 8, 250 + j * 26 + h * (0.84 + 0.24 * Math.cos(i * 0.13))]);
        }
        shape(c, ['#826d89', '#496378', '#2a5565'][j], [...pts, [1024, 390]]);
    }
    const water = c.createLinearGradient(0, 320, 0, 512);
    water.addColorStop(0, '#539b9a');
    water.addColorStop(1, '#163c54');
    c.fillStyle = water;
    c.fillRect(0, 320, 1024, 192);
    for (let i = 0; i < 135; i++) {
        const x = ((i * 2441) % 1101) - 60,
            y = 321 + i * 1.398;
        stroke(c, Math.abs(x - sun) < 100 ? '#ffd697' : '#95cbbc88', 2 + Math.sin(i * 36), [
            [x, y],
            [x + 39 + 21 * Math.sin(i), y],
        ]);
    }
    if (variant % 2 === 0) {
        shape(c, '#193346', [
            [0, 274],
            [126, 248],
            [234, 266],
            [291, 257],
            [362, 276],
            [395, 341],
            [521, 381],
            [0, 417],
        ]);
        shape(c, '#f3c17e', [
            [177, 262],
            [201, 113],
            [237, 113],
            [254, 271],
        ]);
        shape(c, '#b96441', [
            [186, 209],
            [193, 172],
            [245, 172],
            [249, 209],
        ]);
        shape(c, '#244052', [
            [173, 103],
            [219, 75],
            [263, 103],
        ]);
        c.fillStyle = '#ffc763';
        c.fillRect(195, 103, 47, 32);
        for (let j = 0; j < 3; j++)
            stroke(c, '#26384a', 5, [
                [195 + j * 24, 99],
                [195 + j * 24, 135],
            ]);
        stroke(c, '#20374b', 11, [
            [181, 136],
            [257, 136],
        ]);
    }
    const x = 771 - variant * 68,
        y = 372 + variant * 11;
    shape(c, '#35283a', [
        [x - 86, y],
        [x + 73, y],
        [x + 51, y + 19],
        [x - 56, y + 19],
    ]);
    stroke(c, '#20384a', 5, [
        [x, y - 143],
        [x, y],
    ]);
    shape(c, '#ffeecc', [
        [x - 6, y - 133],
        [x - 71, y - 13],
        [x - 6, y - 19],
    ]);
    shape(c, '#df7240', [
        [x + 6, y - 113],
        [x + 15, y - 19],
        [x + 61, y - 13],
    ]);
    for (let i = 0; i < 5; i++) {
        const x = 328 + i * 39,
            y = 96 + Math.sin(i * 3.51) * 26;
        stroke(c, '#263849', 3, [
            [x - 14, y - 4],
            [x, y + 3],
            [x + 12, y - 7],
        ]);
    }
    return finish(c);
}
