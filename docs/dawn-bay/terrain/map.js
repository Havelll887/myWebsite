// Scaled plan for local review. All painting below uses world metres until the label pass.
(() => {
    'use strict';
    const { coast, current, proposal, dock, origin, foundation } = BaySite;
    const $ = (id) => document.getElementById(id);
    const canvas = document.querySelector('canvas'),
        g = canvas.getContext('2d');
    const { PI, sin, cos, hypot, min, max } = Math,
        tau = PI * 2;
    const cap = (n, a, b) => min(b, max(a, n));
    let version = proposal,
        width,
        height,
        fit,
        scale,
        zoom = 1,
        cx,
        cz,
        frame;
    let c, seed;
    const rnd = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
    const pick = (items) => items[Math.floor(rnd() * items.length)];
    function draw(points, col, w = 0, close = false) {
        c.beginPath();
        for (const [x, z] of points) c.lineTo(x, z);
        if (close) c.closePath();
        if (w) {
            c.strokeStyle = col;
            c.lineWidth = w;
            c.stroke();
        } else {
            c.fillStyle = col;
            c.fill();
        }
    }
    function dot(x, z, r, col, h = r, a = 0) {
        c.beginPath();
        c.ellipse(x, z, r, h, a, 0, tau);
        c.fillStyle = col;
        c.fill();
    }
    function box(x, z, w, h, col, edge, thick = 0.04) {
        c.fillStyle = col;
        c.fillRect(x, z, w, h);
        if (edge) {
            c.lineWidth = thick;
            c.strokeStyle = edge;
            c.strokeRect(x, z, w, h);
        }
    }
    function line(a, b, col, w) {
        draw([a, b], col, w);
    }
    function bloom(x, z, r, col, n = 12) {
        const pts = [];
        for (let j = 0; j < n; j++) {
            const a = (tau * j) / n,
                rr = r * (0.68 + 0.36 * rnd());
            pts.push([x + rr * sin(a), z + rr * cos(a)]);
        }
        draw(pts, col);
    }
    function dash(points, col, w, a = 0.19, b = 0.16) {
        c.setLineDash([a, b]);
        draw(points, col, w);
        c.setLineDash([]);
    }
    function ocean() {
        const shorePath = (d, jitter = 0) => {
            const p = [];
            for (let i = -640; i <= 160; i++) {
                const z = i / 10;
                p.push([
                    coast(z) +
                        (typeof d === 'number' ? d : d(z)) +
                        jitter * (cos(z * 2.08) + 0.4 * cos(8.41 * z) + 0.18 * sin(z * 18)),
                    z,
                ]);
            }
            return p;
        };
        box(-35, -64, 83, 80, '#125c78');
        for (let i = 21; i >= 0; i--) {
            const d = -13.79 + 0.65 * i;
            draw(
                [[-35, -64], ...shorePath(d, 0.13), [-35, 16]],
                'hsla(' + (201 - i * 1.12) + ',68%,' + (24 + i * 1.84) + '%,.63)'
            );
        }
        for (let i = 0; i < 3100; i++) {
            const x = -22 + 15 * rnd(),
                z = -34 + 39 * rnd();
            if (x > coast(z) - 0.7) continue;
            dot(x, z, 0.1 + 0.43 * rnd(), i % 2 ? '#104c730c' : '#adf9f10b', 0.05 + rnd() * 0.12, -0.29);
        }
        for (let i = 0; i < 810; i++) {
            const x = -15 + (rnd() - 0.5) * 6 * rnd(),
                z = -24 + (rnd() - 0.5) * 9 * rnd();
            if (x > coast(z) - 0.8) continue;
            dot(x, z, 0.017 + rnd() * 0.131, '#fff8c2ac', 0.009 + rnd() * 0.016, -0.13);
        }
        for (let i = 0; i < 3600; i++) {
            const x = -32 + 38 * rnd(),
                z = -61 + 74 * rnd();
            if (x > coast(z)) continue;
            const length = 0.04 + 0.27 * rnd() ** 2;
            dot(
                x,
                z,
                length,
                0.5 < rnd() ? '#c4ffff50' : '#10557836',
                0.01 + 0.017 * rnd(),
                -0.13 + 0.35 * rnd()
            );
        }
        for (const d of [-13.2, -10, -7, -5.2, -3.7, -2.38, -1.28, -0.79])
            draw(shorePath(d, 0.12), '#c0f5e456', 0.027);
        for (const d of [-0.47, -0.29, -0.23, -0.09]) draw(shorePath(d, 0.08), '#eefff0a8', 0.037);
        for (let i = 0; i < 1400; i++) {
            const z = rnd() * 42 - 35;
            dot(coast(z) - 0.06 - rnd() ** 2 * 0.72, z, 0.009 + rnd() * 0.025, '#fbffeda8');
        }
        // Wet edge and wind-carved strand.
        for (const [d, col] of [
            [0, '#ffffe6'],
            [0.12, '#dcb681'],
            [0.4, '#e7c18a'],
            [0.68, '#f2d397'],
            [0.91, '#f7dfaa'],
        ])
            draw([...shorePath(d, 0.076), [48, 16], [48, -64]], col);
        const margin = (z) => coast(z) + version.sand(z);
        for (let i = 0; i < 5100; i++) {
            const z = -61 + 74 * rnd(),
                x = coast(z) + 0.48 + rnd() * (version.sand(z) - 0.48);
            dot(x, z, 0.012 + rnd() * 0.033, rnd() > 0.5 ? '#a4733e45' : '#fffce697', 0.016);
        }
        for (const d of [-0.64, -0.43, -0.16, 0, 0.32, 0.76])
            draw(
                [...shorePath((z) => version.sand(z) + d, 0.19), [48, 16], [48, -64]],
                d < -0.4 ? '#e2d58c' : d < 0 ? '#c9cb79' : d === 0 ? '#a9bf6e' : '#a7c47c'
            );
        // Broken patches of coastal heath.
        for (let i = 0; i < 3500; i++) {
            const x = rnd() * 58 - 12,
                z = -61 + 74 * rnd();
            if (x < margin(z) + 0.57) continue;
            const k = cos(1.37 * x + sin(z * 0.57)) + sin(1.56 * z) + 0.8 * sin(0.65 * x + 0.73 * z);
            bloom(x, z, 0.14 + rnd() * 0.81, k > 0 ? '#749d6319' : '#edf28d22', 8);
        }
        for (let i = 0; i < 24000; i++) {
            const x = rnd() * 58 - 12,
                z = -61 + 74 * rnd();
            if (x < margin(z) + 0.55) continue;
            dot(x, z, 0.008 + rnd() * 0.045, rnd() > 0.59 ? '#fcf6ac66' : '#25583e3b', 0.009 + rnd() * 0.018);
        }
        for (let i = 0; i < 365; i++) {
            const z = -61 + rnd() * 74,
                x = margin(z) + 0.08 + 1.13 * rnd();
            for (let j = 0; j < 6; j++)
                bloom(
                    x + 0.11 * cos(1.6 * j),
                    z + 0.18 * sin(1.9 * j),
                    0.05 + rnd() * 0.155,
                    pick(['#67965090', '#57805c77', '#f3e29791', '#bdd16f', '#ecdf7dbb']),
                    8
                );
        }
    }
    function grounds() {
        if (!version.garden) return;
        for (const [x, z, r, t] of [version.zone, version.garden]) {
            box(x, z, r - x, t - z, '#c4df80a0');
            for (let j = 0; j < 12; j++) box(x + ((r - x) * j) / 12, z, (r - x) / 24, t - z, '#e3e9952b');
            for (let j = 0; j < 265; j++)
                dot(x + rnd() * (r - x), z + rnd() * (t - z), 0.012 + 0.047 * rnd(), '#ffffc689', 0.017);
        }
        const [l, b, r] = version.garden;
        // A continuous flower border with short returns. Preserve the lawn in the centre.
        const edge = [
            [l + 0.46, b + 2.68],
            [l + 0.75, b + 1.45],
            [l + 1.8, b + 0.74],
            [l + 3.4, b + 0.6],
            [l + 5.2, b + 1.01],
            [l + 8.2, b + 0.51],
            [l + 10.2, b + 0.64],
            [l + 12, b + 0.94],
            [r - 2.75, b + 0.66],
            [r - 1.3, b + 0.87],
            [r - 0.68, b + 1.62],
            [r - 0.45, b + 2.64],
        ];
        draw(edge, '#6f8443', 1.05);
        draw(edge, '#526940', 0.83);
        for (let j = 1; j < edge.length; j++) {
            const [x, z] = edge[j - 1],
                dx = edge[j][0] - x,
                dz = edge[j][1] - z;
            const count = Math.ceil(hypot(dx, dz) * 6);
            for (let i = 0; i < count; i++) {
                const px = x + (dx * i) / count + 0.51 * (rnd() - 0.5),
                    pz = z + (dz * i) / count + 0.5 * (rnd() - 0.5);
                const petal = pick(['#ffecce', '#f4a373', '#fff6d7', '#f8cc58', '#e76b53', '#d6c5ee']);
                bloom(px, pz, 0.31 + rnd() * 0.24, pick(['#4d7953', '#749751', '#5e873c']));
                for (let k = 0; k < 7; k++) {
                    const xx = px + 0.25 * sin(k * 2.4),
                        zz = pz + 0.22 * cos(k * 2.4);
                    dot(xx, zz, 0.18, pick(['#7ca24a', '#487449', '#89a553']), 0.065, k * 0.7);
                    if (rnd() < 0.45) {
                        bloom(xx, zz, 0.1, petal, 8);
                        dot(xx, zz, 0.032, '#ffa849');
                    }
                }
            }
        }
    }
    function workshop() {
        // Context only, matching the obstacle envelope in land.ts.
        c.save();
        c.translate(version.workshop[0] - 19, version.workshop[1] + 35);
        const x = 14.2,
            z = -38.4;
        box(x + 0.2, z + 0.32, 9.6, 6.8, '#153f3848');
        box(x, z, 9.6, 6.8, '#4d645d', '#405349', 0.1);
        for (let i = 1; i < 14; i++) line([x + 0.685 * i, z], [x + 0.685 * i, z + 6.8], '#7b8f78', 0.06);
        box(x, z, 9.6, 3.4, '#233e426b');
        box(x, z + 3.3, 9.6, 0.2, '#94a08b');
        box(17.98, -32.1, 2.04, 0.5, '#c1a47a', '#435252');
        box(15.1, -34.05, 0.97, 1.47, '#516669', '#293f40', 0.09);
        box(15.14, -34.03, 0.88, 1.07, '#9eb9af', '#dad9a5', 0.044);
        box(21.53, -34.05, 0.97, 1.47, '#516669', '#293f40', 0.09);
        box(21.57, -34.03, 0.88, 1.07, '#9eb9af', '#dad9a5', 0.044);
        box(14.15, -31.73, 9.72, 0.13, '#604633');
        c.restore();
    }
    function groundPaths() {
        const routes = version.paths;
        const sideScale = version === proposal ? 2.06 / 2.62 : 0.78;
        for (const [stroke, w] of [
            ['#79945b66', 2.62],
            ['#e0cb8e', 2.26],
            ['#efce8f', 1.93],
            ['#f4dba0', 1.55],
        ]) {
            routes.forEach((p, i) => draw(p, stroke, w * (i >= 3 ? sideScale : 1)));
        }
        for (const trail of routes) {
            for (let j = 1; j < trail.length; j++) {
                const [x, z] = trail[j - 1],
                    dx = trail[j][0] - x,
                    dz = trail[j][1] - z,
                    l = hypot(dx, dz);
                for (let i = 0; i < l * 29; i++) {
                    const r = rnd(),
                        d =
                            (rnd() > 0.5 ? 1 : -1) *
                            (0.7 + 0.58 * rnd()) *
                            (routes.indexOf(trail) >= 3 ? 0.76 : 1);
                    dot(
                        x + r * dx - (d * dz) / l,
                        z + r * dz + (d * dx) / l,
                        rnd() * 0.063 + 0.012,
                        pick(['#b8834c4a', '#ffffcc8c', '#819b6150'])
                    );
                }
            }
        }
        if (version !== proposal) return;
        // Eleven courses along the last 6.6 m of the approach, flaring towards the steps.
        const entry = routes[2];
        let j = entry.length - 1;
        for (let i = 0; i < 11; i++) {
            const z = version.steps[3] + 0.36 + i * 0.6;
            while (j > 1 && z > entry[j - 1][1]) j--;
            const [a, b] = entry[j - 1], [u, v] = entry[j];
            const x = a + ((u - a) * (z - b)) / (v - b);
            const w = 2 - i * 0.085;
            const joint = x + (i % 2 ? -0.19 : 0.16);
            box(x - w / 2, z - 0.27, w, 0.54, '#dbcaab', '#a58d6b');
            line([joint, z - 0.27], [joint, z + 0.27], '#a58d6b', 0.04);
        }
    }
    function pine(x, z, r) {
        dot(x + 0.42 * r, z + 0.54 * r, 1.01 * r, '#314e4338', 0.83 * r, 0.44);
        const l = [];
        for (let i = 0; i < 10; i++) {
            const a = i * 2.4,
                rr = (0.58 + 0.14 * rnd()) * r;
            l.push([x + sin(a) * rr, z + cos(a) * rr, (0.32 + 0.12 * rnd()) * r]);
        }
        l.push([x, z, 0.69 * r]);
        for (const [px, pz, k] of l) {
            bloom(px + 0.08, pz + 0.11, k * 1.16, '#204e49');
            bloom(px, pz, k * 1.07, pick(['#356752', '#256051', '#437d55']));
            bloom(px - 0.08 * k, pz - 0.18 * k, k * 0.84, pick(['#609349', '#49805a', '#548e53']));
            for (let j = 0; j < 15; j++) {
                const a = rnd() * tau,
                    h = rnd() * 0.63 * k;
                bloom(
                    px + cos(a) * h - 0.13 * k,
                    pz + sin(a) * h - 0.18 * k,
                    (0.04 + 0.26 * rnd()) * k,
                    pick(['#7eaa52', '#a1bb54a0', '#c5cb6078', '#274d4044']),
                    8
                );
            }
        }
    }
    function boulder(x, z) {
        const r = 0.44 + 0.32 * rnd();
        for (let i = 0; i < 5; i++) {
            const a = i * 1.95,
                px = x + cos(a) * r * (i ? 0.87 : 0),
                pz = z + sin(a) * r * (i ? 0.78 : 0),
                k = i ? r * (0.25 + 0.23 * rnd()) : r;
            dot(px + 0.1, pz + 0.12, k, '#3c4d4940', k * 0.93);
            bloom(px, pz, k, '#646869', 7);
            bloom(px - 0.06, pz - 0.076, k * 0.91, '#9d9688', 7);
            bloom(px - 0.13 * k, pz - 0.24 * k, k * 0.6, '#c1b6a1', 6);
        }
    }
    function garden() {
        seed = 119;
        version.rocks.forEach(([x, z]) => boulder(x, z));
        version.trees.forEach(([x, z], i) =>
            pine(x, z, [1.58, 1.68, 1.67, 1.48, 1.83, 2.1, 2.1, 1.26, 1.25][i])
        );
        // The shrub masses are illustrative. Only trees and boulders represent fixed obstacles.
        for (let j = 0; j < 175; j++) {
            const x = rnd() * 47 - 5,
                z = -46 + 52 * rnd();
            if (version.garden && z < -3 && x < 36.6 && x > -5) continue;
            if ((z > -29 && x < 22 && z < -6) || x < coast(z) + version.sand(z) + 0.65) continue;
            if (hypot(x, z) < 6.9 || (z < -29 && x < 20)) continue;
            for (let k = 0; k < 7; k++) {
                const xx = x + 0.37 * cos(2 * k),
                    zz = z + 0.29 * sin(2 * k);
                bloom(xx, zz, rnd() * 0.32 + 0.08, pick(['#527847b0', '#638852aa', '#b3be4eb0']));
                dot(xx, zz, 0.033, '#ffefa8');
            }
        }
    }
    function jetty() {
        const { entry, end, z, half } = dock;
        box(end + 0.15, z - half + 0.29, entry - end, half * 2, '#17483e56');
        box(end, z - half, entry - end, half * 2, '#664533');
        for (let j = 0; j < 42; j++)
            box(
                end + 0.274 * j + 0.012,
                z - half + 0.045,
                0.25,
                half * 2 - 0.09,
                pick(['#cc8c53', '#d6a065', '#c28352', '#d6a66e'])
            );
        for (const s of [-1, 1]) {
            line([end, z + s * 1.03], [entry, z + s * 1.03], '#855638', 0.081);
            for (let j = 0; j < 6; j++) {
                const x = -7.1 - j * 2.12;
                dot(x, z + s * 1.21, 0.165, '#593b2c');
                dot(x - 0.02, z + s * 1.21 - 0.03, 0.106, j % 5 ? '#e0ac70' : '#fff2aa');
            }
        }
        line([-17.7, -14.79], [-16.15, -13.4], '#6c492e', 0.049);
        const hull = [
            [-16.54, -13.54],
            [-15.4, -13.94],
            [-14.41, -13.87],
            [-13.48, -13.52],
            [-13.59, -12.97],
            [-14.37, -12.84],
            [-15.55, -13.02],
        ];
        draw(hull, '#f1ddaa');
        draw(hull, '#714933', 0.103, true);
        for (const x of [-15.53, -14.91, -14.3]) line([x, -13.76], [x - 0.06, -13.02], '#ae6631', 0.144);
    }
    function building() {
        const { body, deck, steps } = version,
            [l, b, r, f] = body,
            [x, z] = origin;
        const dark = '#64452d',
            teal = '#235352',
            wood = '#c48449',
            cream = '#fff0bf',
            glass = '#60b9bb';
        const west = version.terrace ? version.terrace[0] : l;
        const door = version.entry?.[0] ?? x,
            m = version.entry ? 1.8 : 1.01;
        box(west + 0.25, b + 0.46, r - west + 0.17, deck[3] - b, '#324f4155');
        box(west, b, r - west, deck[3] - b, '#efb872', dark, 0.12);
        for (let j = b + 0.13; j < deck[3]; j += 0.24) line([west, j], [r, j], '#8e482c72', 0.028);
        box(l, b, r - l, f - b, '#fff2d3c9', dark, 0.16);
        box(l + 0.12, b + 0.12, r - l - 0.24, f - b - 0.24, '#f9e9bd78', '#cb945a', 0.048);
        for (const s of [-1, 1]) {
            const wall = s < 0 ? l : r;
            line([wall, f], [door + s * m, f], glass, 0.11);
            box(door + s * (m + 0.085) - 0.117, f - 0.145, 0.234, 0.287, dark);
            if (s > 0 || !version.terrace)
                line([wall + 0.07 * -s, f], [wall + 0.07 * -s, deck[3]], dark, 0.109);
        }
        box(door - m, f - 0.13, 2 * m, 0.26, '#f4c888');
        for (let j = 0; j < 3; j++) {
            const d = (steps[3] - steps[1]) / 3;
            box(steps[0], steps[1] + j * d, steps[2] - steps[0], d, '#f6c484', dark, 0.057);
        }
        const local = (u, v, w, h, col, edge) => box(x + u - w / 2, z + v - h / 2, w, h, col, edge);
        const flower = (u, v) => {
            dot(x + u, z + v, 0.32, dark);
            dot(x + u, z + v, 0.27, '#8c4923');
            for (let i = 0; i < 8; i++)
                dot(
                    x + u + 0.23 * sin(i * 2.39),
                    z + v + 0.23 * cos(i * 2.39),
                    0.22,
                    pick(['#577945', '#76974a', '#306549']),
                    0.105,
                    -i * 2.39
                );
            for (let i = 0; i < 5; i++)
                dot(
                    x + u + 0.116 * sin(i * 2.39),
                    z + v + 0.116 * cos(i * 2.39),
                    0.059,
                    i % 2 ? cream : '#ffa02c'
                );
        };
        if (version.terrace) {
            // Rail, deck and outward-opening pair of glass doors on the west wall.
            const fence = [
                [l - 0.12, b + 0.2],
                [west + 2.39, b + 0.2],
            ];
            for (let j = 0; j < 10; j++) fence.push([west + 0.24, b + 0.2 + 2 * j]);
            fence.push([west + 2.39, deck[3] - 0.2], [l - 0.12, deck[3] - 0.2]);
            draw(fence, dark, 0.18);
            draw(fence, '#fac687', 0.083);
            for (const [px, pz] of fence) box(px - 0.108, pz - 0.108, 0.216, 0.216, wood, dark, 0.07);
            line([r, b], [r, f], glass, 0.11);
            for (const px of [l, r]) {
                for (const pz of [b, version.sideDoor[1] - 1.3, version.sideDoor[1] + 1.3, f])
                    box(px - 0.125, pz - 0.125, 0.25, 0.25, teal);
            }
            const [gx, gz] = version.sideDoor;
            box(gx - 0.17, gz - 1.2, 0.34, 2.4, '#ffe9bd');
            for (const s of [-1, 1]) {
                const hinge = gz + s * 1.24;
                line([gx, hinge], [gx, s < 0 ? b + 0.17 : f - 0.17], glass, 0.12);
                line([gx, hinge], [gx - 1.24, hinge], teal, 0.14);
                line([gx, hinge], [gx - 1.24, hinge], '#87e0da', 0.067);
                const swing = Array.from({ length: 33 }, (_, i) => [
                    gx - 1.24 * cos((i * PI) / 64),
                    hinge - s * 1.24 * sin((i * PI) / 64),
                ]);
                dash(swing, teal, 0.036, 0.08, 0.064);
            }
            for (const range of [
                [l, 10.42],
                [version.divider, r],
            ])
                line([range[0], b], [range[1], b], glass, 0.097);
            for (const pz of [b + 0.1, version.sideDoor[1] + 1.3, f - 0.1])
                box(version.divider - 0.13, pz - 0.12, 0.26, 0.24, dark);
            line([version.divider, b], [version.divider, f], '#8d513564', 0.042);
            const { deskY, teaZ } = version;
            local(-2.85, -deskY - 0.16, 0.98, 2.95, wood, dark);
            local(-3.02, -deskY - 1, 0.111, 1.14, teal);
            local(-1.63, -deskY, 0.66, 0.72, teal, dark);
            local(-2.92, 2.64, 0.8, 1.94, wood, dark);
            local(0.1, 2.64, 1.04, 2.38, wood, dark);
            local(4, -6.72, 4.65, 3.4, '#c5653d', dark);
            local(4, -6.72, 4.42, 3.17, '#dd8551', cream);
            local(4, -8.42, 3.69, 1.13, teal, dark);
            for (let j = -1; j <= 1; j++) local(4 + 1.14 * j, -8.34, 1.08, 0.75, '#457874', '#75a89a');
            local(4, -6.71, 2.2, 0.88, '#e6a75f', dark);
            local(4.5, -6.71, 0.42, 0.32, cream, dark);
            dot(x + 3.52, z - 6.71, 0.175, teal);
            for (const u of [1.37, 6.63, 9.84]) local(u, -9.96, 1.14, 0.59, wood, dark);
            local(8.54, -6.78, 0.98, 1.1, teal, dark);
            local(8.6, -8.03, 0.64, 0.64, wood, dark);
            local(17.94, -7.02, 1.08, 5.54, teal, dark);
            for (let i = 0; i < 5; i++) local(17.94, -4.82 - i * 1.1, 0.9, 1.04, '#508485');
            local(16.35, -9.71, 2.1, 1.01, teal, dark);
            local(15.81, -7.19, 1.22, 1.84, wood, dark);
            local(15.81, -7.22, 0.49, 0.77, cream);
            local(18.11, 1.43, 0.7, 2.95, wood, dark);
            for (const [u, v, col] of [
                [-5.92, 0.96 + teaZ, '#e98432'],
                [-5.96, teaZ - 0.89, '#f7efcb'],
            ]) {
                dot(x + u, z + v, 0.56, dark);
                dot(x + u, z + v, 0.5, col);
                dot(x + u, z + v, 0.36, cream);
            }
            dot(x - 6.96, z + teaZ, 0.47, dark);
            dot(x - 6.96, z + teaZ, 0.41, '#d3944c');
        } else {
            local(0, 1.03, 2.66, 3.74, '#ba603f', cream);
            local(-0.26, -2.15, 2.7, 1.04, wood, dark);
            local(-0.26, -2.35, 1.63, 0.17, teal);
            dot(x - 3.08, z + 0.04, 0.66, dark);
            dot(x - 3.08, z + 0.04, 0.5, glass);
            local(3.06, -1.43, 1.64, 1, '#b9492b', dark);
            local(3.68, 1.12, 1.22, 2.54, teal, dark);
            for (const s of [-1, 1]) {
                line([x + s * 1.62, version.rail], [x + s * 4.91, version.rail], dark, 0.12);
                for (let i = 0; i < 4; i++) flower(s * (2.92 + 0.45 * i), 5.33);
            }
        }
    }
    function texture() {
        const page = document.createElement('canvas');
        const ratio = window.innerWidth < 720 ? 32 : 44;
        page.width = 80 * ratio;
        page.height = 80 * ratio;
        c = page.getContext('2d');
        c.scale(ratio, ratio);
        c.translate(32, 64);
        c.lineJoin = c.lineCap = 'round';
        seed = 98;
        ocean();
        grounds();
        groundPaths();
        workshop();
        garden();
        jetty();
        building();
        return page;
    }
    function measures() {
        const { body, deck, steps, zone } = version;
        const ink = '#153d43',
            rust = '#87451f',
            white = '#fffae8',
            sea = '#087977';
        // Dimensions are exact even as the camera zooms. Lettering stays readable.
        const unit = (v) => (v * min(1.23, max(0.68, scale / 19))) / scale;
        const text = (
            msg,
            x,
            z,
            size = 15,
            color = ink,
            bg = white,
            font = '"Microsoft YaHei", sans-serif',
            halo = 3.8
        ) => {
            c.save();
            c.fillStyle = color;
            c.textAlign = 'center';
            c.textBaseline = 'middle';
            c.font = 'bold ' + size + 'px ' + font;
            c.translate(x, z);
            c.scale(unit(1), unit(1));
            if (halo) {
                c.lineWidth = halo;
                c.strokeStyle = bg;
                c.strokeText(msg, 0, 0);
            }
            c.fillText(msg, 0, 0);
            c.restore();
        };
        function dim(x1, z1, x2, z2, str, vert = false) {
            const d = unit(5);
            c.save();
            c.translate(x1, z1);
            if (vert) c.rotate(PI / 2);
            const w = hypot(x2 - x1, z2 - z1);
            for (const [col, size] of [
                [white, 3.1],
                [ink, 1.25],
            ]) {
                line([0, 0], [w, 0], col, unit(size));
                for (const x of [0, w]) line([x, -d], [x, d], col, unit(size));
            }
            text(str, w / 2, 0, 13.5, ink, '#fff6dc', 'Consolas, monospace', 5);
            c.restore();
        }
        for (const p of version.paths.slice(0, 4)) {
            draw(p, '#fff1bf77', 0.16);
            dash(p, '#ac6039', max(0.05, unit(1.65)), 0.34, 0.23);
        }
        for (const p of version.paths.slice(4)) dash(p, '#ae6937', 0.052, 0.34, 0.22);
        const a = version === proposal;
        if (a) {
            for (const { from, via } of version.views) {
                const x = from[0] < 8 ? -18 : -16.5,
                    z = from[1] + ((via[1] - from[1]) * (x - from[0])) / (via[0] - from[0]);
                const dir = Math.atan2(z - from[1], x - from[0]);
                draw([from, [x, z]], '#fdfed48c', unit(3.7));
                dash([from, [x, z]], sea, unit(1.88), 0.26, 0.14);
                c.save();
                c.translate(x, z);
                c.rotate(dir);
                draw(
                    [
                        [0, 0],
                        [-0.37, -0.155],
                        [-0.3, 0],
                        [-0.37, 0.155],
                    ],
                    sea
                );
                c.restore();
                dot(...from, 0.154, sea);
                dot(...from, 0.071, white);
            }
            const tight = scale < 11.7;
            for (const [x, z, r, t] of [zone, version.garden])
                dash(
                    [
                        [x, z],
                        [r, z],
                        [r, t],
                        [x, t],
                        [x, z],
                    ],
                    rust,
                    unit(1.4),
                    0.16,
                    0.135
                );
            text('前院草坪', 15.63, -9.9, 15);
            text(tight ? '后院花园' : '后院花园  ·  392 ㎡', 17.1, -39.4, 15);
            if(!tight) dim(body[2]+.66,version.garden[1],body[2]+.66,body[1],'14.4 m',true);
            text(tight ? '露台' : '海景露台', 5.9, -19.15, 14, rust);
            if (!tight) {
                text('玻璃门', 9.83, -24.2, 12, sea);
                text('起居厅', 15.9, -22.12, 16);
                text('海景工位', 10.98, -26.89, 13.3);
                text('室内约 358 ㎡', 15.9, -20.65, 13, sea);
                text('阳光书房', 27.09, -22.12, 13.3);
                text('前 廊', 17.61, -14.93, 14, rust);
                dim(steps[0], steps[3] + 0.58, steps[2], steps[3] + 0.58, '19.2 m');
                dim(version.terrace[0], body[1] - 0.62, body[0], body[1] - 0.62, '4.8 m');
                dim(body[0], body[1] - 0.62, body[2], body[1] - 0.62, '22.4 m');
                dim(body[2] + 0.66, body[1], body[2] + 0.66, body[3], '16 m', true);
                dim(body[2] + 0.66, deck[1], body[2] + 0.66, deck[3], '2.4 m', true);
            } else text('室内 358 ㎡', 18.8, -22.03, 16);
            text(tight ? '草坡' : '临海草坡', 0.75, tight ? -22.7 : -19.28, 14, sea);
            text(tight ? '小径' : '东侧小径', 34.49, -17.95, 14, rust);
            if (!tight) text('通往后山', 35.6, -36.85, 13, rust);
            if (!tight) text('入户石径', 26.48, -8.83, 13, rust);
        } else {
            text('工作室', origin[0], origin[1], 17);
            text('门廊', origin[0], deck[1] + 0.84, 13, rust);
            if (scale >= 15) {
                dim(body[0], body[1] - 0.64, body[2], body[1] - 0.64, '10.35 m');
                dim(body[2] + 0.62, body[1], body[2] + 0.62, body[3], '6.92 m', true);
                dim(body[2] + 0.62, deck[1], body[2] + 0.62, deck[3], '1.88 m', true);
            }
        }
        const z = -18,
            x = coast(z);
        if (scale >= (a ? 11.7 : 15)) dim(x, z, x + version.sand(z), z, version.sand(z).toFixed(a ? 1 : 2) + ' m');
        const sx = coast(-10) + version.sand(-10) / 2 + 0.36;
        text('沙 滩', sx, -10.25, 17, rust);
        if (scale >= 15 && cz - height / 2 / scale < version.workshop[1] + 0.62)
            text('远景工坊', version.workshop[0], version.workshop[1] + 1.3, 13, white, '#39504a');
        text('木 码 头', -13.6, -18.22, 15, white, '#225f71', '"Microsoft YaHei"', 3);
        dot(0, -5, 0.24, ink);
        dot(0, -5, 0.135, white);
        text('岔路口', 1.09, -3.98, 14);
    }
    function guide() {
        const m = width < 610 ? 0.72 : 1;
        c.save();
        c.translate(34 * m, 111 * m);
        c.scale(m, m);
        draw(
            [
                [0, -31],
                [8, 13],
                [0, 6],
            ],
            '#fff3cb'
        );
        draw(
            [
                [0, -31],
                [-8, 13],
                [0, 6],
            ],
            '#215068'
        );
        draw(
            [
                [0, -31],
                [-8, 13],
                [0, 6],
                [8, 13],
            ],
            '#fff5d9',
            1,
            true
        );
        c.fillStyle = '#fffae7';
        c.font = 'bold 13px Georgia';
        c.textAlign = 'center';
        c.fillText('N', 0, -36);
        c.restore();
        c.save();
        const span = scale * (zoom > 2 ? 2 : 5);
        c.translate(width - 25 * m - span, height - 23 * m);
        const f = zoom > 2 ? 2 : 5;
        box(-10, -25, span + 20, 38, '#fffae3c9');
        for (let i = 0; i < f; i++)
            box((i * span) / f, 0, span / f, 5, i % 2 ? '#fffbe8' : '#193e45', '#193e45', 1);
        c.font = 'bold 12px Consolas';
        c.fillStyle = '#193e45';
        c.fillText('0', 0, -6);
        c.textAlign = 'end';
        c.fillText(f + ' m', span, -6);
        c.restore();
    }
    function paint() {
        const dpr = canvas.width / width;
        c = g;
        c.setTransform(dpr, 0, 0, dpr, 0, 0);
        c.lineJoin = c.lineCap = 'round';
        scale = fit * zoom;
        cx = cap(cx, -32 + width / 2 / scale, 48 - width / 2 / scale);
        cz = cap(cz, -64 + height / 2 / scale, 16 - height / 2 / scale);
        c.save();
        c.translate(width / 2, height / 2);
        c.scale(scale, scale);
        c.translate(-cx, -cz);
        c.drawImage(frame, -32, -64, 80, 80);
        if ($('annotate').checked) measures();
        c.restore();
        guide();
    }
    function fitAll() {
        cx = 9.2;
        cz = -24.1;
        zoom = 1;
        $('location').textContent = '';
        paint();
    }
    function resize() {
        const rect = canvas.getBoundingClientRect(),
            dpr = min(2, window.devicePixelRatio);
        width = rect.width;
        height = rect.height;
        canvas.width = width * dpr;
        canvas.height = height * dpr;
        fit = max(min(width / 60.6, height / 53), width / 80, height / 80);
        fitAll();
    }
    function adjust(mult, x = width / 2, y = height / 2) {
        const prev = scale;
        zoom = cap(zoom * mult, 1, 4);
        if (zoom === 1) return fitAll();
        const change = 1 / prev - 1 / (fit * zoom);
        cx += (x - width / 2) * change;
        cz += (y - height / 2) * change;
        paint();
    }
    function panel() {
        const a = version === proposal;
        $('before').setAttribute('aria-pressed', !a);
        $('after').setAttribute('aria-pressed', a);
        $('edition').textContent = a ? 'T3  /  道路与坡面' : '原场地  /  1ce8329';
        $('intro').textContent = a
            ? '沿前院走到右侧岔路。石径接上木台阶，另一条土路绕向后院。主路宽 2.62 米，东侧小径宽 2.06 米。'
            : '小屋夹在几株松树之间。门前的窄台阶接上坡道，草丛靠近水边，码头两侧的沙地较窄。';
        const { body, deck, steps } = version;
        const d = (v) => Number(v.toFixed(2));
        const labels = [
            [a ? '室内' : '主屋外墙', d(body[2] - body[0]) + ' × ' + d(body[3] - body[1])],
            a
                ? [
                      '临海露台',
                      d(version.terrace[2] - version.terrace[0]) +
                          ' × ' +
                          d(version.terrace[3] - version.terrace[1]),
                  ]
                : ['门廊进深', d(deck[3] - deck[1])],
            a
                ? ['室内面积（含墙）', d((body[2] - body[0]) * (body[3] - body[1]))]
                : ['台阶宽度', d(steps[2] - steps[0])],
            a ? ['后院花园', '27.2 × 14.4'] : ['码头段沙滩宽度', version.sand(dock.z)],
        ];
        $('dims').innerHTML = labels
            .map(
                ([name, value]) =>
                    '<div><dt>' +
                    name +
                    '</dt><dd>' +
                    value +
                    ' <span>' +
                    (name.includes('面积') ? '㎡' : 'm') +
                    '</span></dd></div>'
            )
            .join('');
        $('viewKey').hidden = $('courtKey').hidden = !a;
        $('sectionTitle').textContent = a ? '露台剖面' : '入口剖面';
        $('section').setAttribute(
            'aria-label',
            a
                ? '左侧木柱、斜撑和石基托起露台。外沿板面离地 1.29 米，右侧与室内齐平。'
                : '主屋到门廊、台阶和地坪的局部剖面，竖向放大示意'
        );
        if (a) {
            const y = foundation + version.rise,
                gap = y - version.grade(version.terrace[0]);
            $('height').textContent = '外沿离地 ' + gap.toFixed(2) + ' m';
            $('section').innerHTML = `
    <path d="M2 95 L65 95 L233 61 H314 V110 H2Z" fill="#e6d9b7"/>
    <path d="M2 95 L65 95 L233 61 H314" stroke="#79904e" stroke-width="2.3" fill="none"/>
    <path d="M234 58V3H313V58Z" fill="#ffebc7"/>
    <path d="M235 49V3H257V49M246 3V49M234 15H257" fill="#bedbda" stroke="#326264" stroke-width="2"/>
    <path d="M234 50H314V61H234Z" fill="#99715a"/>
    <path d="M65 50V11H71V50M68 14H92M68 42H92M84 15V42" fill="#b06e3e" stroke="#65452a" stroke-width="2.1"/>
    <path d="M74 82V53M75 74L103 54M145 70V53M146 65L167 54" stroke="#7a4829" stroke-width="6"/>
    <path d="M67 94V83H81V91ZM138 80V71H152V77Z" fill="#a69780" stroke="#696352"/>
    <path d="M64 49H234V56H64Z" fill="#e9ac65" stroke="#704426" stroke-width="1.8"/>
    <path d="M103 39V29m0 5H226m0 5V29 M59 49H50m5 0V95m-5 0h9" stroke="#38676a"/>
    <g fill="#284f57" text-anchor="middle" font-size="12.5" font-family="Microsoft YaHei,sans-serif">
     <text x="164" y="24">临海露台</text><text x="285" y="33">室内</text>
     <text x="24" y="76">1.29 m</text><text x="228" y="96">木柱 · 斜撑 · 石基</text>
    </g>`;
            $('stepNote').textContent =
                '从西侧双扇玻璃门走到露台，脚下保持齐平。草坡向海面降低，篱笆下方露出木构架。';
            return;
        }
        const f = foundation.toFixed(2),
            y = (foundation + 0.33).toFixed(2);
        $('height').textContent = '+' + f + ' → +' + y + ' m';
        const start = 42,
            end = start + 31 * (deck[3] - deck[1]),
            step = (31 * (steps[3] - steps[1])) / 3;
        let stair = 'M 5 47 H ' + end;
        for (let j = 0; j < 3; j++) stair += ' h ' + step + ' v 9';
        $('section').innerHTML =
            '<path d="M5 74H311V84H5" fill="#e8d9b6"/><path d="M5 74H311" stroke="#6b7452" stroke-width="1.5"/>' +
            '<path d="' +
            stair +
            ' H5Z" fill="#ebbd80" stroke="#754624" stroke-width="1.7"/>' +
            '<path d="M10 46V11H42V46M24 12V46M11 25H42" fill="#c4dcd5" stroke="#336469" stroke-width="2"/>' +
            '<path d="M43 36V26m0 5 H' +
            end +
            'm0 -5v10" stroke="#38676a"/>' +
            '<g fill="#2a5760" text-anchor="middle" font-size="13" font-family="Microsoft YaHei,sans-serif">' +
            '<text x="' +
            (start + end) / 2 +
            '" y="21">' +
            d(deck[3] - deck[1]) +
            ' m</text>' +
            '<text x="' +
            (end + 52) +
            '" y="49">3 级</text>' +
            '<text x="268" y="67">前院</text><text x="' +
            (start + end) / 2 +
            '" y="101">门廊</text>' +
            '<text x="270" y="101" font-size="11" fill="#785b3c">竖向放大</text></g>';
        $('stepNote').textContent = '原门廊从玻璃到板边约 1.88 米，栏杆以内约 1.72 米。';
    }
    function select(v) {
        if (version === v) return;
        version = v;
        panel();
        frame = texture();
        paint();
    }
    $('after').onclick = () => select(proposal);
    $('before').onclick = () => select(current);
    $('annotate').onchange = paint;
    $('fit').onclick = fitAll;
    $('out').onclick = () => adjust(0.76);
    $('in').onclick = () => adjust(1.35);
    canvas.addEventListener(
        'wheel',
        (e) => {
            e.preventDefault();
            adjust(Math.exp(cap(-e.deltaY * 0.0015, -0.4, 0.4)), e.offsetX, e.offsetY);
        },
        { passive: false }
    );
    canvas.onkeydown = (e) => {
        const n = 36 / scale;
        switch (e.key) {
            case 'ArrowRight':
                cx += n;
                break;
            case 'ArrowLeft':
                cx -= n;
                break;
            case 'ArrowUp':
                cz -= n;
                break;
            case 'ArrowDown':
                cz += n;
                break;
            case '+':
            case '=':
                adjust(1.3);
                break;
            case '-':
                adjust(0.78);
                break;
            case '0':
                fitAll();
                break;
            default:
                return;
        }
        e.preventDefault();
        paint();
    };
    const touches = new Map();
    const spread = () => {
        const [[x, z], [u, v]] = touches.values();
        return max(6, hypot(x - u, z - v));
    };
    canvas.onpointerdown = (e) => {
        canvas.setPointerCapture(e.pointerId);
        touches.set(e.pointerId, [e.offsetX, e.offsetY]);
    };
    canvas.onpointermove = (e) => {
        const x = e.offsetX,
            y = e.offsetY;
        if (touches.has(e.pointerId)) {
            const [px, py] = touches.get(e.pointerId),
                distance = touches.size === 2 ? spread() : 0;
            touches.set(e.pointerId, [x, y]);
            if (distance) adjust(spread() / distance, x, y);
            else {
                cx += (px - x) / scale;
                cz += (py - y) / scale;
                paint();
            }
        }
        const value = (v) => v.toFixed(1);
        $('location').textContent =
            'X ' + value(cx + (x - width / 2) / scale) + '   Z ' + value(cz + (y - height / 2) / scale);
    };
    canvas.onpointerleave = () => {
        $('location').textContent = '';
    };
    canvas.onpointerup =
        canvas.onlostpointercapture =
        canvas.onpointercancel =
            (e) => touches.delete(e.pointerId);
    panel();
    frame = texture();
    resize();
    new ResizeObserver(resize).observe(canvas);
})();
