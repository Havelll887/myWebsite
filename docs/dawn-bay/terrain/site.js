// Dawn Bay • T3 site, beach and approaches. Horizontal units are metres, +Z points towards the steps.
// The survey is pinned to 1ce8329. This file is deliberately independent of the game.
const BaySite = (() => {
    const origin = [11.9, -21.7],
        foundation = 2.78;
    const dock = { entry: -6.417, end: -17.917, half: 1.155, z: -16, deck: 0.72 };
    const fork = [0, -5];
    const coast = (z) =>
        -10 + 2.6 * Math.sin(-z * 0.12) + 1.3 * Math.cos(z * 0.19) - 26 * Math.exp(-((z + 65) ** 2) / 327);
    const smooth = (t) => ((t = Math.max(0, Math.min(1, t))), t * t * (3 - 2 * t));
    const trees = [
        [5.96, -19.9],
        [17.9, -15.85],
        [17.7, -24.4],
        [8.3, -27.9],
        [23, -7],
        [12, 4],
        [-5, 7],
        [3, -27],
        [23, -23],
    ];
    const rocks = [
        [-4.85, -4.2],
        [-3.6, -1.1],
        [3.6, 0.16],
        [6.7, -6],
        [-5.45, -20],
        [-3, -19.75],
        [-2, -22],
        [6.7, -14.7],
        [15.3, -10.9],
        [17.7, -9.6],
        [3, -31],
    ];
    const approach = [[-1, 19], [0, 3], [0, 0], fork];
    const pathToDock = [fork, [-1.7, -7.6], [-4.5, -10.2], [-6.3, -13], [-6.9, -15.7], [-7.85, -16]];
    const headland = [
        [-1, -34],
        [-4, -43],
        [-10, -49],
        [-17, -54],
        [-23, -59],
        [-26, -65],
    ];
    const lanes = [
        [13, -29],
        [18, -30],
        [19, -31.3],
    ];
    const village = [
        [13, -29],
        [10, -37],
        [13, -48],
        [8, -60],
    ];
    // Box coordinates are [left, rear, right, front], in the same XZ frame as land.ts.
    function footprint(width, depth, deck, steps, run) {
        const [x, z] = origin,
            l = x - width / 2,
            r = x + width / 2,
            back = z - depth / 2,
            front = z + depth / 2;
        return {
            body: [l, back, r, front],
            deck: [l, front, r, deck],
            steps: [x - steps / 2, deck, x + steps / 2, deck + run],
        };
    }
    const current = {
        ...footprint(10.35, 6.92, -16.36, 2.8, 0.72),
        rail: -16.52,
        workshop: [19, -35],
        trees,
        rocks,
        sand: () => 4.18,
        paths: [
            approach,
            pathToDock,
            [fork, [2, -7.3], [5.2, -9.8], [9, -11.5], [11.4, -13.4], [11.9, -16.5]],
            [[5.2, -9.8], [3.8, -16], [3.6, -21], [4.3, -26], ...lanes],
            [[3.8, -16], [1, -23], ...headland],
            village,
        ],
    };
    // Keep the front line and west glazing fixed while increasing the interior only.
    const body = [8.3, -32.2, 30.7, -16.2],
        terrace = [3.5, body[1], body[0], -13.8];
    const deck = [body[0], body[3], body[2], terrace[3]],
        steps = [11.5, deck[3], body[2], -12.6];
    const junction = [28.5, -4.88],
        east = [35.25, -44.3],
        high = [12.6, -59.1];
    const workshop = [23, -54.7];
    const deskY = 7.91, teaZ = -deskY;
    const proposal = {
        deskY,
        teaZ,
        body,
        terrace,
        deck,
        steps,
        rise: 0.33,
        workshop,
        entry: [15.9, body[3]],
        sideDoor: [body[0], -24.2],
        divider: 23.5,
        zone: [terrace[0], steps[3], body[2], -7.1],
        garden: [terrace[0], -46.6, body[2], body[1]],
        grade: (x) => foundation + Math.max(-0.96, Math.min(0, (x - body[0]) * 0.2)),
        // From nominal shoreline to mid-point of grass transition in +X.
        sand: (z) => 4.18 + 3.62 * smooth((z + 30) / 12) * smooth((-z - 2) / 11),
        trees: [
            [2.13, -43.26],
            [32.12, -43.9],
            [37.88, -22.83],
            [7.65, -49.05],
            [36.77, -7.37],
            [12, 4],
            [-5, 7],
            [15.17, -49.8],
            [37.21, -14.65],
        ],
        rocks: [
            [-4.85, -4.2],
            [-3.6, -1.1],
            [3.6, 0.16],
            [5.17, -2.1],
            [-8.16, -39.52],
            [-6.38, -39.12],
            [-5.21, -40.32],
            [2.53, -47.89],
            [32.36, -21.58],
            [26.43, -2.14],
            [2.6, -48.75],
        ],
        // Keep the eastern route out of both yards. The northward extension is a future link.
        paths: [
            approach,
            [fork, [-1.98, -7.47], [-4.45, -10.5], [-5.7, -13.1], [-5.82, -15.4], [dock.entry, dock.z]],
            [
                fork,
                [3.4, -5.52],
                [7.4, -5.5],
                [12.1, -4.47],
                [17.1, -4.04],
                [22.3, -4.53],
                [26, -4.94],
                junction,
                [29.32, -6.57],
                [29.29, -8.68],
                [28.85, -10.95],
                [28.85, steps[3]],
            ],
            [
                junction,
                [30.8, -5.15],
                [32.63, -6.91],
                [33.91, -9.77],
                [34.98, -15.62],
                [34.62, -22.1],
                [35.51, -28.63],
                [35.25, -34.7],
                [35.64, -39.46],
                east,
                [36.3, -48.86],
                [36.21, -54.4],
                [34.81, -58.5],
                [30.7, -61.4],
                [23, -62.32],
                [17.8, -61.93],
                high,
            ],
            [east, [33.72, -47.44], [31.48, -49.42], [27.51, -50.33], [workshop[0], workshop[1] + 3.4]],
            [high, [9.6, -53.9], [4.8, -52.43], [3.3, -51.7], [1, -51.28], [-1.5, -52.02],
                [-4, -52.6], [-12, -53.38], [-15, -53.52], ...headland.slice(3)],
            [high, [8, -69.6]],
            [[4.8, -52.43], [8.85, -51.8], [11.2, -50.1], [12.5, -46.6]],
        ],
        views: [
            { from: [10.27, origin[1] - deskY], via: [2.8, origin[1] - deskY + 0.33] },
            { from: [5.98, origin[1] + teaZ + 0.96], via: [2.8, origin[1] + teaZ - 0.68] },
        ],
    };
    return { origin, foundation, dock, fork, coast, current, proposal };
})();
if (typeof module !== 'undefined') module.exports = BaySite;
