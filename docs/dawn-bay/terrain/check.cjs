// T0 geometric checks. These do not change or depend on live game navigation.
const assert = require('node:assert/strict');
const { proposal: p, coast, dock, origin, foundation } = require('./site.js');
const { body, terrace, steps, deck, paths, garden, zone } = p;
const close = (a, b) => assert(Math.abs(a - b) < 1e-5, a + ' vs ' + b);
const rectDistance = ([x, z], [l, b, r, f]) =>
    Math.hypot(Math.max(0, l - x, x - r), Math.max(0, b - z, z - f));
const [wx, wz] = p.workshop;
const obstacles = [
    ...p.trees.map(([x, z]) => [x - 0.38, z - 0.38, x + 0.38, z + 0.38]),
    ...p.rocks.map(([x, z]) => [x - 0.62, z - 0.5, x + 0.62, z + 0.5]),
];
const lawn = [zone[0], zone[1], 27.42, zone[3]];
const west = [-1.2, body[1], terrace[0], terrace[3]];
const main = [terrace[0], body[1], body[2], deck[3]];
const shop = [wx - 4.8, wz - 3.4, wx + 4.8, wz + 3.4];
for (const [rect, w, d] of [
    [body, 22.4, 16],
    [terrace, 4.8, 18.4],
    [deck, 22.4, 2.4],
    [steps, 19.2, 1.2],
    [lawn, 23.92, 5.5],
    [garden, 27.2, 4.8],
]) {
    close(rect[2] - rect[0], w);
    close(rect[3] - rect[1], d);
}
close(terrace[2], body[0]);
close(terrace[1], body[1]);
close(steps[1], deck[3]);
close(deck[1], body[3]);
close(p.grade(terrace[0]), 1.82);
close(foundation + p.rise - p.grade(terrace[0]), 1.29);
assert(shop[3] < garden[1] - 3.5);
for (const [l, b, r, t] of [...obstacles, shop]) {
    for (const [x, z, u, v] of [main, west, lawn, garden, steps])
        assert(l >= u || r <= x || t <= z || b >= v);
}
assert.deepEqual(paths[1].at(-1), [dock.entry, dock.z]);
assert(paths[2].includes(paths[3][0]) && paths[3].includes(paths[4][0]));
assert(paths[2].at(-1)[0] > steps[0] + 0.63 && paths[2].at(-1)[0] < steps[2] - 0.63);
close(paths[2].at(-1)[1], steps[3]);
const routeSamples = [];
let count = 0,
    minGap = Infinity;
for (const [i, path] of paths.slice(0, 5).entries()) {
    for (let j = 1; j < path.length; j++) {
        const [x, z] = path[j - 1],
            dx = path[j][0] - x,
            dz = path[j][1] - z;
        const n = Math.ceil(Math.hypot(dx, dz) / 0.05);
        for (let k = 0; k <= n; k++) {
            const a = [x + (k * dx) / n, z + (k * dz) / n],
                gap = Math.min(...obstacles.map((r) => rectDistance(a, r)));
            const halfWidth = i >= 3 ? 1.03 : 1.31;
            minGap = Math.min(gap, minGap);
            for (const r of [lawn, garden, west])
                assert(rectDistance(a, r) >= halfWidth, 'yard encroachment ' + a);
            assert(gap > 0.63 && rectDistance(a, main) > 0.63, 'blocked ' + a);
            if (i !== 4) assert(rectDistance(a, shop) > 0.63);
            routeSamples.push([a, halfWidth]);
            count++;
        }
    }
}
// Follow both view rays out to water. Keep rocks, tree trunks and the new paths out of the sight corridor.
for (const { from, via } of p.views) {
    const slope = (via[1] - from[1]) / (via[0] - from[0]);
    let sea = false;
    for (let x = terrace[0]; x > -22; x -= 0.05) {
        const z = from[1] + (x - from[0]) * slope;
        if (x < coast(z)) {
            sea = true;
            break;
        }
        assert(
            routeSamples.every(([[u, v], width]) => Math.hypot(x - u, z - v) > width + 0.03),
            'path in view'
        );
        assert(
            obstacles.every((r) => rectDistance([x, z], r) > 0.63),
            'view blocked ' + x + ' ' + z
        );
    }
    assert(sea, 'view must reach the sea');
}
if (process.argv.includes('--sample')) {
    const shore = Array.from({ length: 901 }, (_, i) => {
        const z = i / 10 - 65;
        return [z, coast(z), p.sand(z)];
    });
    process.stdout.write(JSON.stringify({ ...p, shore, dock, origin, foundation }));
} else console.log(count + ' samples OK. Minimum axis clearance to rocks/trees ' + minGap.toFixed(2) + ' m.');
