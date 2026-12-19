import { BufferGeometry, CanvasTexture, Float32BufferAttribute, SRGBColorSpace } from 'three';
import { divider } from '../studioPlan';
import { type Batch, type XYZ } from '../batch';
import { type Joinery } from './joinery';
import { stack, volumes } from './collections';
import { plant } from './plants';

// Left to right as seen from the daybed, facing the back of the cinema wall.
// The two little prints are pinned to a brass rail below the high shelf.
const wall: XYZ = [15.81, 0, divider.study - .002];
const prints = [
    { x: -.97, y: 2.464, w: 1.31, h: .945, roll: 0, frame: true },
    { x: .869, y: 1.68, w: .69, h: .42, roll: -.053, frame: false },
    { x: 1.678, y: 1.641, w: .552, h: .504, roll: .073, frame: false },
];
const gold = '#efb865', bronze = '#8c512f', oak = '#b96c38', walnut = '#653326';
export function readingWall(b: Joinery, metal: Batch) {
    const origin: XYZ = [0, 0, 0];
    b.place(origin, wall, Math.PI, () => metal.place(origin, wall, Math.PI, () => {
        b.collections = false;
        for (const [mid, y, w] of [[-1.012, 1.453, 2.49], [1.218, 2.104, 2.122]]) {
            b.edged(walnut, [mid, y - .049, .185], [w, .098, .366], .014);
            b.edged(oak, [mid, y - .027, .19], [w + .024, .054, .38], .009);
            metal.box(gold, [mid, y - .066, .369], [w - .067, .006, .004]);
            for (const side of [-1, 1]) {
                const x = mid + side * (w / 2 - .212);
                metal.box(bronze, [x, y - .206, .019], [.056, .31, .036]);
                metal.box(gold, [x, y - .112, .171], [.053, .027, .32]);
                metal.beam(gold, [x, y - .317, .029], [x, y - .124, .29], .027);
                metal.ellipsoid(gold, [x, y - .334, .039], [.009, .009, .006]);
            }
        }
        for (const {x, y, w, h, roll, frame} of prints) {
            if (frame) {
                b.edged(walnut, [x, y, .033], [w + .15, h + .15, .064]);
                b.box('#f4deb6', [x, y, .067], [w + .092, h + .092, .008]);
                for (const s of [-1, 1]) {
                    b.edged(oak, [x, y + s * (h/2 + .066), .071], [w + .168, .043, .046]);
                    b.edged(oak, [x + s * (w/2 + .066), y, .071], [.043, h + .09, .046]);
                    metal.box(gold, [x, y + s * (h/2 + .044), .084], [w + .095, .009, .016]);
                    metal.box(gold, [x + s * (w/2 + .044), y, .084], [.009, h + .08, .016]);
                }
            } else {
                b.box('#f3deb7', [x, y, .048], [w + .027, h + .027, .007], [0, 0, roll]);
                metal.box(gold, [x, 1.913, .06], [.069, .117, .019], [0, 0, roll]);
                metal.ellipsoid(bronze, [x, 1.934, .075], [.015, .015, .006]);
            }
        }
        metal.branch(gold, [.46, 1.946, .044], [2.04, 1.946, .044], .011, 1);
        for (const x of [.46, 2.04]) metal.branch(bronze, [x, 1.946, 0], [x, 1.946, .062], .026, 1);
        b.collections = true;
        b.place([0, 0, -9.73], [0, 0, .321], 0, () => {
            volumes(b, -1.68, -.942, 1.453, 31);
            volumes(b, .362, 1.184, 2.104, 42);
        });
        stack(b, 1.477, 2.104, .19, 3);
        b.place([1, 0, 0], [-.557, 0, 0], 0, () => stack(b, 1, 1.453, .182, 2));
        plant(b, metal, -2.022, 1.453, .186, true);
        plant(b, metal, 2.005, 2.104, .19, false);
    }));
}

// One atlas for the linocut, reading slip and square postcard. Preserve the
// paper borders in geometry so the thin edges still catch light at a grazing angle.
export function studioPrints() {
    const canvas = document.createElement('canvas');
    canvas.width = 1536;
    canvas.height = 768;
    const c = canvas.getContext('2d')!;
    function coast(night: boolean) {
        const rect = (ink: string, x: number, y: number, w: number, h: number) => {
            c.fillStyle = ink;
            c.fillRect(x, y, w, h);
        };
        const shape = (ink: string, ...points: number[]) => {
            c.fillStyle = ink;
            c.beginPath();
            for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i+1]);
            c.fill();
        };
        const light = '#ffe3a0', dark = '#163e4a', sea = night ? '#205463' : '#348582';
        rect(night ? '#22566b' : '#f0b672', 0, 0, 1024, 768);
        c.fillStyle = light;
        c.beginPath();
        c.arc(386, 294, night ? 98 : 174, 0, 2 * Math.PI);
        c.fill();
        for (let i = 0; i < 18; i++)
            rect(night ? '#558491' : '#f7ce8e', (i * 479) % 1024, 64 + 18 * i, 56 + i * 7, 5);
        shape('#66948b', 0,274, 180,330, 241,317, 489,413, 600,394, 880,302, 1024,340, 1024,530, 0,530);
        rect(sea, 0, 422, 1024, 346);
        for (let i = 0; i < 114; i++) {
            const x = (i * 797) % 1024;
            rect(Math.abs(x - 337) < 78 ? light : '#84bdad', x, 432 + i * 2.5, 12 + i * 39 % 97, 3);
        }
        shape(dark, 0,315, 132,360, 179,411, 301,455, 0,480);
        shape(dark, 1024,310, 862,344, 735,332, 658,397, 594,429, 565,473, 1024,513);
        shape('#fff0c1', 724,354, 756,132, 803,132, 836,354);
        shape('#d0663d', 735,277, 743,223, 817,223, 825,277);
        rect(dark, 736, 126, 87, 13);
        rect(dark, 753, 82, 53, 47);
        rect(light, 762, 87, 35, 32);
        shape(dark, 733,82, 780,46, 826,82);
        shape('#fff2c2', 499,422, 499,537, 418,537);
        shape('#ea7d4a', 508,459, 560,537, 508,537);
        shape(dark, 401,546, 578,546, 547,572, 428,572);
        for (let i = 0; i < 3; i++) {
            const x = 170 + i * 70, y = 154 - 50 * Math.sin(i * 1.9);
            shape(dark, x-31,y-13, x,y-5, x+29,y-20, x,y+6);
        }
        rect(dark, 0, 650, 1024, 118);
        c.fillStyle = light;
        c.font = 'bold 48px Georgia, serif';
        c.textAlign = 'center';
        c.fillText(night ? 'N I G H T   W A T C H' : 'D A W N    B A Y', 512, 725);
    }
    c.save();
    c.beginPath();
    c.rect(0, 0, 1024, 768);
    c.clip();
    coast(false);
    c.restore();
    c.save();
    c.translate(1024, 320);
    c.scale(.5, 448/768);
    coast(true);
    c.restore();
    c.fillStyle = '#fceac5';
    c.fillRect(1024, 0, 512, 320);
    c.fillStyle = '#974932';
    c.font = 'bold 24px Georgia';
    c.fillText('R E A D I N G    /    0 1', 1070, 56);
    c.fillRect(1070, 77, 414, 3);
    c.fillStyle = '#244954';
    c.font = 'bold 45px SimSun, serif';
    c.fillText('海上生明月，', 1070, 148);
    c.fillText('天涯共此时。', 1165, 210);
    c.font = '27px SimSun, serif';
    c.fillText('张九龄《望月怀远》', 1220, 275);
    const texture = new CanvasTexture(canvas);
    texture.colorSpace = SRGBColorSpace;
    texture.anisotropy = 4;
    const points: number[] = [], uv: number[] = [];
    prints.forEach(({x, y, w, h, roll, frame}, i) => {
        const [x0, y0, width, height] = [[0,0,1024,768], [1024,0,512,320], [1024,320,512,448]][i];
        for (const [a, b] of [[0,0],[1,0],[1,1],[0,0],[1,1],[0,1]]) {
            const u = (a-.5)*w, v = (b-.5)*h;
            points.push(wall[0]-x-u*Math.cos(roll)+v*Math.sin(roll),
                y+u*Math.sin(roll)+v*Math.cos(roll), wall[2]-(frame ? .073 : .053));
            uv.push((x0+2+a*(width-4))/canvas.width, 1-(y0+2+(1-b)*(height-4))/canvas.height);
        }
    });
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(points, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(uv, 2));
    geometry.computeVertexNormals();
    return { texture, geometry };
}
