// Bake the library's cloth, tooling and botanical colours together, off the render path.
const { createCanvas } = require('@napi-rs/canvas');
const { writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
require('ts-node').register({ transpileOnly: true, compilerOptions: { module: 'CommonJS', target: 'es2020' } });
const { articleBooks } = require('../../../../src/experience/world/mapwall/articles');
const W = 2048, H = 1024;
const canvas = createCanvas(W, H), c = canvas.getContext('2d');
const gold = '#f0c577', light = '#ffe3a1';
let seed = 42718;
const rand = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

function tile(x, y, w, h, draw) {
    c.save();
    c.translate(x, y);
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    draw();
    c.restore();
}
function rect(x, y, w, h, color) {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
}
function rule(x, y, w, h, color, weight = 2) {
    c.lineWidth = weight;
    c.strokeStyle = color;
    c.strokeRect(x, y, w, h);
}
function label(text, x, y, size, color = light, font = 'Georgia', width = 106) {
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.font = 'bold ' + size + 'px "' + font + '"';
    c.fillStyle = color;
    c.fillText(text, x, y, width);
}
function rose(x, y, radius) {
    c.save();
    c.translate(x, y);
    c.lineWidth = 2;
    c.strokeStyle = gold;
    c.beginPath();
    c.arc(0, 0, radius * 0.82, 0, Math.PI * 2);
    c.stroke();
    for (let j = 0; j < 8; j++) {
        c.rotate(Math.PI / 4);
        c.fillStyle = j % 2 ? light : '#ce8a39';
        c.beginPath();
        c.moveTo(-radius * 0.17, 0);
        c.lineTo(0, -radius * (j % 2 ? 1 : 0.72));
        c.lineTo(radius * 0.17, 0);
        c.fill();
    }
    c.restore();
}
const editions = [
    ['#23585b', 'ATLAS', 'BAY'], ['#873627', '灯塔日志'], ['#263851', 'NIGHT SKY'],
    ['#a15131', 'TIDES', 'I'], ['#476756', '海岸植物志'], ['#52322c', 'VOYAGES'],
    ['#215760', 'WINDS', 'II'], ['#993f2a', '远航手记'], ['#374b59', 'SEA CHARTS'],
    ['#995934'], ['#284d41'], ['#653328'], ['#28384b'],
];
editions.forEach(([ink, title, volume], i) => tile(128 * (i < 9 ? i : i + 3), i < 9 ? 0 : 512, 128, 512, () => {
    rect(0, 0, 128, 512, ink);
    const g = c.createLinearGradient(0, 0, 128, 0);
    for (const [p, a] of [[0,'#140b0ace'],[.06,'#120b0858'],[.22,'#ffdda522'],[.49,'#fff4dd05'],[.91,'#1c141137'],[1,'#100709d9']])
        g.addColorStop(p, a);
    rect(0, 0, 128, 512, g);
    for (let k = 0; k < 470; k++) rect(rand() * 128, rand() * 512, 0.65, rand() * 10, '#f5d69a14');
    if (i % 3 !== 2) {
        rule(13, 20, 102, 472, '#d5a358', 1.6);
        for (const x of [19, 109]) for (const y of [28, 484]) rect(x - 2, y - 2, 4, 4, gold);
    }
    for (const y of [50, 462]) {
        rect(0, y - 7, 128, 15, '#351c1b70');
        rect(0, y - 5, 128, 4, gold);
        rect(0, y + 3, 128, 2, '#d99246');
    }
    if (!title) {
        for (const y of [123, 379]) {
            rect(0, y - 16, 128, 32, '#130e1575');
            for (const sign of [-1, 1]) rect(0, y + sign * 10, 128, 3, gold);
        }
        rose(64, 253, 24 + (i % 2) * 14);
    } else if (i % 3 === 0) {
        rect(0, 92, 128, 112, '#251612b0');
        rule(8, 97, 112, 100, gold);
        label(title, 64, 132, 25);
        rect(33, 155, 62, 1.7, gold);
        label(volume, 64, 177, 16, gold);
        rose(64, 314, 38);
        rect(40, 412, 48, 2, gold);
    } else if (i % 3 === 1) {
        rose(64, 102, 22);
        const gap = title.length === 5 ? 50 : 56;
        [...title].forEach((ch, j) => label(ch, 64, 261 + (j - (title.length - 1) / 2) * gap,
            39, light, 'Noto Serif SC'));
        for (const y of [402, 410]) rect(36, y, 56, 2, gold);
    } else {
        c.save();
        c.translate(64, 238);
        c.rotate(Math.PI / 2);
        rule(-149, -33, 298, 66, gold);
        label(title, 0, 2, 34, light, 'Georgia', 275);
        c.restore();
        rose(64, 420, 17);
    }
}));

// A single dawn over the bay spans the seven ivory spines. Project the
// artwork through the same three-pixel inset as the joinery UVs.
function baySpine(i) {
    c.save();
    c.translate(3 - i * 122, 0);
    const center = articleBooks.length * 61;
    const ink = '#134553';
    const hill = (y, amplitude, phase, color) => {
        c.beginPath();
        for (let x = -4; x <= center * 2 + 4; x += 2) {
            const rise = Math.sin(x * .028 + phase) + .4 * Math.sin(x * .053 + phase);
            c.lineTo(x, y - amplitude * rise);
        }
        c.lineTo(center * 2 + 4, 512);
        c.lineTo(-4, 512);
        c.fillStyle = color;
        c.fill();
    };
    // Headlands recede behind the gold sun. Gulls fly above the outer volumes.
    for (let k = -6; k <= 6; k++) {
        c.save();
        c.translate(center, 384);
        c.rotate(k * .237);
        rect(-1.1, -45 + (k % 2 ? 4 : 0), 2.2, 9, '#c1792b');
        c.restore();
    }
    c.beginPath();
    c.arc(center, 384, 31, 0, Math.PI * 2);
    c.fillStyle = '#dc8732';
    c.fill();
    hill(387, 10, .3, '#82b5a5');
    hill(393, 9, 2, '#36828a');
    hill(403, 8, 1.9, '#0d6070');
    hill(410, 6, -.5, '#deb463');
    hill(413, 6, -.5, ink);
    for (const x of [178, 690, 718]) {
        const y = x === 178 ? 349 : x === 690 ? 362 : 343;
        c.beginPath();
        c.moveTo(x - 12, y - 4);
        c.quadraticCurveTo(x - 5, y - 6, x, y + 2);
        c.quadraticCurveTo(x + 2, y - 5, x + 12, y - 7);
        c.lineWidth = 2.5;
        c.strokeStyle = ink;
        c.stroke();
    }
    c.restore();
}

articleBooks.forEach(({ leather, topic, imprint }, i) => tile(128 * (9 + i), 0, 128, 512, () => {
    rect(0, 0, 128, 512, leather);
    rect(0, 0, 128, 120, '#104956');
    rect(0, 118, 128, 5, '#c18b41');
    rect(0, 127, 128, 1.7, '#b98433');
    label(topic, 64, 88, 25, '#ffe1a1', 'Georgia', 108);
    [...imprint].forEach((ch, j) => label(ch, 64, 232 + (j - (imprint.length - 1) / 2) * 40,
        37, '#133543', 'Noto Serif SC'));
    baySpine(i);
    label(['I','II','III','IV','V','VI','VII'][i], 64, 437, 26, '#ffe3a1');
    for (const x of [13, 96]) rect(x, 436, 19, 1.8, gold);
    for (const y of [50, 462]) {
        rect(0, y - 10, 128, 20, '#082c33');
        for (const s of [-1, 1]) rect(0, y + s * 8, 128, 2, '#b9833e');
        rect(0, y - 2, 128, 4, gold);
    }
    // Cotton weave, deeper hinge shadows at the edges of each volume.
    for (let k = 0; k < 580; k++) rect(rand() * 128, rand() * 512, 1, rand() * 13, '#46261018');
    const edge = c.createLinearGradient(0, 0, 128, 0);
    for (const [p, v] of [[0,'#160e0cc9'],[.14,'#35190b34'],[.37,'#fffae512'],[.7,'#feefc900'],[1,'#1d0e0abb']])
        edge.addColorStop(p, v);
    rect(0, 0, 128, 512, edge);
}));

// Coordinates run along each bent blade. Paired veins sweep from the stalk
// to the edge. The third tile carries the pale feathering of a prayer plant.
for (let k = 0; k < 3; k++) tile(k * 256, 512, 256, 512, () => {
    const pale = k === 1, striped = k === 2;
    const g = c.createLinearGradient(0, 0, 242, 510);
    const tones = striped ? ['#145544', '#588943', '#24674f'] :
        pale ? ['#558533', '#9bc443', '#568b2b'] : ['#28592c', '#518e31', '#336038'];
    tones.forEach((s, i) => g.addColorStop(i / 2, s));
    rect(0, 0, 256, 512, g);
    for (const s of [-1, 1]) {
        for (let j = -1; j < 10; j++) {
            const y = j * 54 + rand() * 17;
            const curve = (t, d) => c.bezierCurveTo(
                128 + s * 35, t + 25, 128 + s * 96, t + d * 0.56, 128 + s * 141, t + d);
            const rise = 75 + 20 * rand();
            c.beginPath();
            c.moveTo(128, y);
            curve(y, rise);
            c.bezierCurveTo(128 + s * 87, y + 81, 128 + s * 38, y + 42, 128, y + 14);
            c.fillStyle = striped ? '#c3d573b0' : '#c2cf651f';
            c.fill();
            for (let l = 0; l < 15; l++) {
                const ty = y + l * 3.7;
                c.beginPath();
                c.moveTo(128, ty);
                curve(ty, rise + rand() * 10);
                c.lineWidth = l ? 1.4 : 3;
                c.strokeStyle = l ? '#e2ed9b20' : '#d9e88b99';
                c.stroke();
            }
        }
        if (!striped) for (let m = 0; m < 7; m++) {
            const cx = 128 + s * (24 + rand() * 91), cy = rand() * 472;
            for (let l = 0; l < 53; l++) {
                const t = rand() * 34;
                c.beginPath();
                c.ellipse(cx + s * (t + rand() * 13), cy + t + rand() * 17, 1 + rand() * 2, 1 + rand() * 7, -s * .64, 0, Math.PI * 2);
                c.fillStyle = pale ? '#f5ff9396' : '#d3ec6e60';
                c.fill();
            }
        }
    }
    for (const x of [0, 250]) rect(x, 0, 6, 512, '#d9eb7d66');
    rect(123, 0, 11, 512, '#27593399');
    rect(125, 0, 6, 512, '#d8e77e');
    rect(128, 0, 3, 512, '#a7c457');
});
tile(768, 512, 256, 512, () => {
    rect(0, 0, 256, 512, '#ffe8b5');
    for (let i = 0; i < 128; i++) rect(i * 2, 0, 1 + rand(), 512, 'rgba(103,49,19,' + (0.08 + rand() * 0.39) + ')');
    for (let i = 0; i < 930; i++) rect(rand() * 256, rand() * 512, 0.9, 1 + rand() * 9, '#7d4e3340');
});
tile(1024, 512, 512, 256, () => {
    rect(0, 0, 512, 256, '#163d50');
    for (let x = 0; x <= 512; x += 32) rect(x, 0, 1, 256, '#71a799');
    for (let y = 0; y <= 256; y += 32) rect(0, y, 512, 1, '#71a799');
    for (let i = 0; i < 27; i++) {
        const x = rand() * 500, y = rand() * 200;
        c.beginPath();
        for (let j = 0; j < 6; j++) {
            const u = x + j * 9, v = y + rand() * 41;
            c.lineTo(u, v);
            rect(u - 2, v - 2, 4.5, 4.5, light);
        }
        c.lineWidth = 1.25;
        c.strokeStyle = gold;
        c.stroke();
    }
});
tile(1024, 768, 512, 256, () => {
    rect(0, 0, 512, 256, '#fff3d0');
    for (let y = 0; y < 256; y += 128) {
        rule(10, 10 + y, 492, 108, '#784627', 5);
        label(y ? 'SPECIMENS' : 'FIELD NOTES', 256, 66 + y, 52, '#502719', 'Georgia', 462);
    }
});
const image = c.getImageData(0, 0, W, H);
for (let p = 0; p < image.data.length; p += 4) {
    const noise = 13 * (rand() + rand() - 1);
    for (let n = 0; n < 3; n++) image.data[p+n] += noise;
}
c.putImageData(image, 0, 0);
writeFileSync(resolve(__dirname, '../../../../public/models/cabin-mapwall-shelf.webp'), canvas.toBuffer('image/webp', 89));
