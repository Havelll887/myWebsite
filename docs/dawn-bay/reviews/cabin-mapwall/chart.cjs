// Offline plate for cabin-mapwall-chart.webp. Run with ts-node and @napi-rs/canvas.
require('ts-node').register({ transpileOnly: true, compilerOptions: { module: 'CommonJS', target: 'es2020' } });
const { createCanvas, Path2D } = require('@napi-rs/canvas');
const { writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { plate, projectCoast } = require('../../../../src/experience/world/mapwall/plan');
const { piles, ladder } = require('../../../../src/experience/world/pier');
const { berth } = require('../../../../src/experience/player/navigation');
const {
    randomSource, shore, grassEdge, studio, pier, workshop, tower, paths, hamlet, stones, trees,
} = require('../../../../src/experience/world/land');

const { width, height } = plate;
const canvas = createCanvas(width, height);
const c = canvas.getContext('2d');
c.lineCap = c.lineJoin = 'round';
const rnd = randomSource(6281);
const tau = 2 * Math.PI;
const ink = '#163847', cream = '#fff1bf', gold = '#f6c15e', red = '#cb5034';
const moss = '#477454', pine = '#255952';

function paint(path, fill, stroke, line = 2) {
    const p = typeof path === 'string' ? new Path2D(path) : path;
    if (fill) {
        c.fillStyle = fill;
        c.fill(p);
    }
    if (stroke) {
        c.strokeStyle = stroke;
        c.lineWidth = line;
        c.stroke(p);
    }
}
function oval(x, y, rx, ry, color, stroke, line, angle = 0) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, angle, 0, tau);
    paint(p, color, stroke, line);
}
function at(x, y, size, draw) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    draw();
    c.restore();
}
function gradient(y1, y2, colors) {
    const g = c.createLinearGradient(0, y1, 0, y2);
    colors.forEach((s, i) => g.addColorStop(i / (colors.length - 1), s));
    return g;
}
function label(text, x, y, size, family = 'Georgia') {
    c.font = 'bold ' + size + 'px "' + family + '"';
    c.textAlign = 'center';
    c.fillStyle = cream;
    c.fillText(text, x, y);
}

// Map land.ts in a single projection. Keep the little bends and use the actual
// beach width, including the wide pale landing at the pier.
function coast(edge, lift = 0) {
    const p = new Path2D();
    p.moveTo(-60, -60);
    for (let z = -104; z < 35; z += 0.105) {
        const { u, v } = projectCoast(edge(z), z);
        p.lineTo(u, v + lift + 2 * Math.sin(z * 1.48) + 1.6 * Math.cos(z * 4.8) + 2 * rnd());
    }
    p.lineTo(width + 60, -60);
    return p;
}
const waterline = coast(shore);
const bank = coast(grassEdge);
c.fillStyle = gradient(335, 850, ['#37a3a3', '#21798a', '#125770', '#0b3c58']);
c.fillRect(0, 0, width, height);
for (let i = 9; i >= 1; i--) {
    const p = coast(shore, 2.45 * i * i);
    paint(p, '#61dbbe16', i % 3 ? '#c1ecd744' : '#d3f7d785', i % 3 ? 1.1 : 2);
}
for (let i = 0; i < 1600; i++) {
    const x = width * rnd(), y = 365 + 510 * rnd();
    oval(x, y, rnd() * 15 + 1, rnd() * 1.55, i % 3 ? '#dffad934' : '#0b354533');
}
for (let i = 0; i < 24; i++) {
    c.save();
    c.translate(1872, 697);
    c.rotate(i * tau / 24);
    paint('M0 0H2130', null, '#ffecad45', 1.2);
    c.restore();
}
for (let i = 0; i < 20; i++) {
    c.fillStyle = '#f1e6b32e';
    c.fillRect(54 + 108 * i, 0, 1.5, height);
    c.fillRect(0, 54 + 108 * i, width, 1.5);
}
paint(waterline, '#e7b873', '#f9ffd6', 12);
paint(waterline, null, '#266361', 3);
c.save();
c.clip(waterline);
paint(waterline, null, '#ffe7a8', 30);
paint(bank, gradient(20, 540, ['#47755b', '#9eb567', '#cfcb78', '#91ad62']), '#f7d788', 5);
c.clip(bank);

// Broken washes, hatched folds on the ridges, and a light-facing slope.
for (let i = 0; i < 3400; i++) {
    const x = width * rnd(), y = 640 * rnd();
    oval(x, y, 10 + rnd() * 53, rnd() * 18, i % 2 ? '#f1cf6522' : '#2466561a', null, 0, -0.28);
}
for (let i = 0; i < 33; i++) {
    const x = rnd() * width, y = 40 + rnd() * 160;
    at(x, y, 0.62 + rnd(), () => {
        paint('M-140 0 Q-80 -10 0 -119 Q56 -22 127 0 Q-38 -35 -140 0', '#608454', '#496949');
        paint('M-140 0 Q-80 -10 0 -119 L-25 -60 L-12 -62 Q-36 -35 -26 -26 Q-80 -13 -140 0', '#adb565');
        for (let j = 0; j < 12; j++)
            paint(`M${j * 4 - 14} ${j * 5 - 84} l${8 + rnd() * 19} 26`, null, '#3d684d', 1.6);
    });
}
c.restore();

function pineTree(x, y, s) {
    at(x, y, s, () => {
        oval(5, 0, 12, 3, '#395e4d80');
        paint('M0 0V-14', null, '#694a32', 4);
        paint('M0 -42L-10 -24L-6 -24L-14 -13L-9 -14L-17 -6Q1 -1 16 -7L8 -16L14 -14L6 -26L10 -25Z',
            pine, '#204b46', 1.3);
        paint('M0 -40L-10 -24L-6 -24L-14 -13L-9 -14L-17 -6L-3 -9L0 -16L-5 -16L0 -25L-2 -25Z',
            rnd() < 0.6 ? '#98ae51' : '#6d994c');
    });
}
function groves(x, y, n, r) {
    for (let i = 0; i < n; i++) {
        const px = x + (rnd() - 0.5) * r;
        const py = y + (i / n - 0.5) * r * 0.42;
        if (py < projectCoast(grassEdge(px / 15.5 - 101), 0).v - 7)
            pineTree(px, py, rnd() * 0.57 + 0.44);
    }
}
for (let i = 0; i < 74; i++) {
    const x = rnd() * width;
    groves(x, x > 1585 || x < 425 ? 90 + rnd() * 312 : 30 + rnd() * 75, 16, 141);
}
for (const [x, z] of trees) {
    const { u, v } = projectCoast(x, z);
    groves(u, v, 7, 85);
}
for (const row of paths) {
    const path = new Path2D();
    row.forEach(([x, z], i) => {
        const { u, v } = projectCoast(x, z);
        if (i) path.lineTo(u, v);
        else path.moveTo(u, v);
    });
    paint(path, null, '#83593d', 15);
    paint(path, null, '#fce09c', 11);
    c.setLineDash([5, 7]);
    paint(path, null, '#b67541', 2);
    c.setLineDash([]);
}
function rock(x, y, size) {
    at(x, y, size, () => {
        paint('M-19 3L-9 -15L5 -17L19 -4L16 3L-4 6Z', '#807465', '#504b45', 2);
        paint('M-18 2L-9 -14L5 -16L-4 -5L-5 2Z', '#dac08b');
        paint('M-5 4L-3 -5L4 -14', null, '#504b45', 1.3);
    });
}
for (const [x, z] of stones) {
    const { u, v } = projectCoast(x, z);
    rock(u, v, 0.39 + 0.41 * rnd());
}
for (let i = 0; i < 88; i++) {
    const z = -91 + rnd() * 53;
    const { u, v } = projectCoast(shore(z), z);
    rock(u, v + 26 * rnd() - 16, 0.28 + 0.91 * rnd());
}

function cottage(x, y, s, roof) {
    at(x, y, s, () => {
        oval(8, -2, 39, 9, '#62472655');
        paint('M-31 0V-35L-10 -53L31 -37V-3Z', '#e7a660', ink, 3);
        paint('M-30 0V-34L-10 -53L8 -32V0Z', cream, ink);
        paint('M-37 -29L-13 -59L19 -61L40 -34L6 -31L-13 -50L-30 -28Z', roof, ink, 3);
        paint('M-33 -31L-13 -55L17 -57', null, '#ffbf68', 3);
        paint('M-17 0V-22H-6V0M17 -10V-23H25V-10Z', ink);
    });
}
for (const house of [...hamlet].sort((a, b) => b.x - a.x)) {
    const { u, v } = projectCoast(house.x, house.z);
    const roof = rnd() < 0.7 ? red : pine;
    if (v > 70) cottage(u, v, house.size * 0.82, roof);
}
function mark(site, draw) {
    const { u, v } = projectCoast(site.x, site.z);
    at(u, v, 1, draw);
}
mark(workshop, () => {
    oval(10, 1, 78, 13, '#71563470');
    paint('M-70 0V-62H71V0Z', '#618479', ink, 4);
    paint('M-53 0V-36H53V0', ink);
    for (let i = -1; i <= 1; i++) at(i * 46, 0, 1, () => {
        paint('M-26 -52V-77L24 -96V-52Z', '#205664', ink, 4);
        paint('M-27 -76L24 -96', null, cream, 4);
        paint('M-17 -58V-69L15 -81V-58Z', gold);
        paint('M0 -75V-56', null, ink, 2);
        paint('M0 -34V-1', null, '#966443', 6);
    });
    paint('M-55 -38H55', null, gold, 8);
});
mark(studio, () => {
    oval(14, 4, 141, 16, '#61412c77');
    paint('M-119 0V-79L-34 -136L112 -77V0Z', '#ffe5a6', ink, 5);
    paint('M-110 -66H104V-8H-110Z', ink);
    for (let i = -102; i < 101; i += 27) {
        paint(`M${i} -59h19v44h-19Z`, i < 0 ? '#fdbc5b' : '#a7c7aa');
        paint(`M${i} -44h19`, null, ink, 3);
    }
    paint('M-144 -67L-40 -152L37 -154L142 -68L18 -66L-44 -127L-127 -59Z', '#245465', ink, 5);
    paint('M-139 -65L-40 -148L36 -150L138 -68M-39 -146L47 -68', null, '#6ea698', 6);
    paint('M-132 -57L-44 -132L20 -71L130 -71', null, '#b76832', 8);
    paint('M-72 -78A29 29 0 0 1 -14 -78Z', '#ffbf52', ink, 4);
    paint('M-43 -78V-106M-43 -78L-65 -96M-43 -78L-22 -96', null, ink, 3);
    paint('M-129 1H125M-127 -5H123', null, ink, 6);
    paint('M-129 -5H122', null, gold, 3);
    paint('M-48 1H41L53 20H-60Z', '#b37247', ink, 3);
    paint('M-51 6H43M-56 13H47', null, cream, 3);
});
mark(tower, () => {
    paint('M-8 -175L-369 -271L-392 -202Z', '#fff6b381');
    oval(7, 2, 65, 11, '#63452c77');
    paint('M-46 1L-35 -17H36L46 2Z', '#987957', ink, 4);
    paint('M-33 -13L-19 -140H19L32 -13Z', cream, ink, 5);
    paint('M-26 -88L-22 -129H22L25 -88Z', red, ink, 3);
    paint('M4 -139H19L31 -16H10Z', '#984e3880');
    paint('M-8 -15V-33Q0 -46 8 -33V-15ZM-6 -57V-71H4V-57ZM-6 -95V-109H4V-95Z', ink);
    paint('M-31 -132H31V-145H-31Z M-20 -145V-182L0 -206L21 -182V-145Z', red, ink, 4);
    paint('M-18 -149V-178H18V-149Z', gold, ink, 3);
    paint('M-27 -179H27M0 -204V-222M-29 -147V-159H29V-147', null, ink, 4);
    oval(0, -222, 5, 5, gold, ink);
    oval(-4, -165, 9, 13, '#fffde2');
});
mark(pier, () => {
    const u = z => (z - pier.z) * 15.5, v = x => (pier.x - x) * 8.4;
    function boards(w, e, n, s) {
        const l = u(n), r = u(s), top = v(e), bottom = v(w);
        paint(`M${l} ${top}H${r}V${bottom}H${l}Z`, '#c87d44', ink, 3);
        for (let y = top + 3; y < bottom - 1; y += 6) {
            paint(`M${l+1} ${y}H${r-1}`, null, '#7a482b', 1.6);
            paint(`M${l+1} ${y+2}H${r-1}`, null, '#ffc26c', 1.5);
        }
    }
    boards(pier.join, pier.entry, pier.z - pier.halfWidth, pier.south);
    boards(pier.end, pier.join, pier.north, pier.south);
    boards(pier.join, pier.join + pier.landing, pier.south, pier.south + pier.landing);
    for (const [x, z] of piles) {
        paint(`M${u(z)} ${v(x)}v-9`, null, ink, 5);
        oval(u(z), v(x)-9, 3, 2.6, gold);
    }
    at(u(ladder.z), v(ladder.x), 1, () => paint('M-5 2V-6H5V2M-5 -2H5', null, cream, 2));
    at(u(berth.z), v(berth.x), 1, () => {
        paint('M-16 -21H16Q20 10 0 23Q-20 10 -16 -21Z', cream, ink, 3);
        paint('M-13 3Q0 11 13 3L11 -4Q0 2 -11 -4Z', pine, ink, 2);
        paint('M-10 -14H10', null, gold, 4);
    });
});

// The two small ornaments echo the moving whale on the clock and the sloop
// on its companion shelf. They are prints in the margin, not destinations.
at(1482, 655, 1, () => {
    for (let i = 0; i < 5; i++) oval(0, i * 7, 85 - 12 * i, 2, '#bbe9c68c');
    paint('M-76 -25Q-8 -18 79 -28L48 1H-47Z', red, ink, 4);
    paint('M-68 -19Q0 -15 65 -22', null, cream, 5);
    paint('M5 -23V-167', null, ink, 5);
    paint('M-70 -36Q-27 -70 -1 -151V-34Z', cream, ink, 3);
    paint('M11 -35V-137Q55 -100 64 -39Z', '#ffc26a', ink, 3);
    paint('M5 -166L-37 -155L5 -150Z', red, ink);
    paint('M-12 -107Q-28 -68 -55 -45H-21Z', '#f8d393');
});
at(244, 696, 1, () => {
    paint('M-148 -48Q-114 -56 -97 -21Q-88 -67 -60 -65Q-57 -39 -84 -15Q-67 16 -23 -12C64 -75 147 -35 138 11C131 55 11 66 -53 33Q-97 14 -105 -12Q-138 -12 -148 -48Z', '#7bc4b3', ink, 4);
    paint('M-93 -6Q-29 49 30 16Q107 42 136 9Q121 58 15 46Q-65 39 -93 -6Z', cream);
    paint('M16 7Q17 61 -52 65Q-16 42 -16 21', '#519399', ink, 3);
    for (let i = 0; i < 6; i++) {
        paint(`M${30 + 13*i} 26l-12 ${18 - i}`, null, '#916947', 1.6);
    }
    oval(76, -4, 6, 6, ink);
    oval(78, -6, 2, 2, cream);
    paint('M45 -45Q26 -86 11 -65M47 -49Q47 -104 69 -91M52 -51Q73 -84 84 -70', null, '#d6f8d8', 5);
});
for (const [x, y, r] of [[360,324,1],[407,294,.76],[315,300,.56],[1448,315,.75],[1492,282,.71]]) {
    at(x, y, r, () => paint('M-25 -10Q-8 -14 0 0Q8 -16 24 -15', null, ink, 4));
}

at(1872, 697, 0.6, () => {
    oval(0, 0, 118, 118, '#12465cba', gold, 3);
    for (const r of [106, 75, 66]) oval(0, 0, r, r, null, cream, 1.8);
    for (let i = 0; i < 72; i++) {
        c.rotate(tau / 72);
        paint(i % 3 ? 'M0 -106V-100' : 'M0 -106V-93', null, cream, 2);
    }
    for (let i = 0; i < 8; i++) at(0, 0, i % 2 ? 0.6 : 1, () => {
        c.rotate(i * tau / 8);
        paint('M0 -137L25 -24L0 0L-25 -24Z', i === 6 ? red : cream, ink, 3);
        paint('M0 -137L25 -24L0 0Z', i === 6 ? '#8d3028' : '#be7831');
    });
    oval(0, 0, 18, 18, gold, ink, 4);
    oval(0, 0, 7, 7, cream);
    for (const [text, x, y] of [['N',-155,10],['E',0,-146],['S',156,10],['W',0,165]])
        label(text, x, y, 29);
});
at(1024, 734, 1, () => {
    paint('M-47 -84A47 47 0 0 1 47 -84Z', gold, cream, 2);
    paint('M-256 -84H256M-165 -75H165M-63 -66H63', null, cream, 3);
    for (let i = -6; i <= 6; i++) at(0, -84, 1, () => {
        c.rotate(i * 0.236);
        paint(i % 2 ? 'M0 -55V-66' : 'M0 -55V-77', null, gold, 3);
    });
    c.shadowColor = '#03273e';
    c.shadowBlur = 7;
    label('D A W N   B A Y', 0, 16, 81);
    label('曦   光   海   湾', 0, 69, 39, 'Noto Serif SC');
    paint('M-279 55H-133L-115 55M115 55H279', null, gold, 3);
});
for (const d of [14, 24]) {
    c.strokeStyle = cream;
    c.lineWidth = d === 14 ? 4 : 2;
    c.strokeRect(d, d, width - d * 2, height - d * 2);
}
for (let i = 0; i < 60; i++) {
    c.fillStyle = gold;
    c.fillRect(24 + 34 * i, 14, 17, 10);
    c.fillRect(24 + 34 * i, height - 24, 17, 10);
}
for (const x of [24, width - 24]) for (const y of [24, height - 24]) {
    oval(x, y, 15, 15, ink, gold, 2);
    oval(x, y, 7, 7, cream);
}
const page = c.getImageData(0, 0, width, height);
for (let i = 0; i < page.data.length; i += 4) {
    const x = (i / 4) % width, y = Math.floor(i / 4 / width);
    const edge = Math.min(x, y, width - x, height - y);
    const fade = 17 * (rnd() + rnd() - 1) + 3 * Math.sin(x + 0.12 * y) - 24 * Math.exp(-edge / 33);
    for (let j = 0; j < 3; j++) page.data[i + j] += fade;
}
c.putImageData(page, 0, 0);
writeFileSync(resolve(__dirname, '../../../../public/models/cabin-mapwall-chart.webp'), canvas.toBuffer('image/webp', 85));
