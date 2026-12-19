// World metres. The centreline of the original shore approach stays fixed.
const entry = -6.417, z = -16, halfWidth = 1.6;
const join = entry - 10, end = join - 6, south = z + halfWidth;
export const pier = {
    entry, join, end, z, halfWidth, south, north: south - 7.2,
    x: join - 3, deck: 0.72, low: 0.4, landing: 2.2, tread: 0.38,
};
const { north, deck, low, landing, tread } = pier;
export const lowTarget: [number, number] = [join + landing / 2, south + 1.46];
export const ladder = {
    x: join + landing + .19, z: south + 1.32, half: .34,
    top: .94, rung: .21, spacing: .29,
};

export function onPier(x: number, z: number) {
    if (x < end || x > entry || z < north || z > south + landing) return false;
    if (z > south) return x >= join && x <= join + landing;
    return x <= join || z >= south - 2 * halfWidth;
}

export function pierHeight(x: number, z: number) {
    if (x < join || x > join + landing) return deck;
    // The visual risers are discrete. Interpolate over the length of each boot.
    const drop = (deck - low) / 2;
    const step = (edge: number) => Math.min(1, Math.max(0, (z - edge) / 0.30 + 0.5));
    return deck - drop * (step(south) + step(south + tread));
}

// Inset the exposed edges only. Adjacent rectangles overlap at the two openings.
// Inset posts by 15 cm, then reserve 15 cm for the lantern and 66 cm for the brim.
const rail = 0.97;
export const dockLimits = { end: end + rail, halfLane: halfWidth - rail };
const lanes = [
    [end + rail, join - rail, north + rail, south - rail],
    [join - rail, entry, pier.z - dockLimits.halfLane, pier.z + dockLimits.halfLane],
    [join + 0.57, join + landing - 0.57, south - rail, south + landing - 0.47],
];

export function pierWalkable(x: number, z: number) {
    return lanes.some(([l, r, n, s]) => x >= l && x <= r && z >= n && z <= s);
}

// Ray cannot cross an exposed edge to reach the beach. The short throat
// between the last two posts is the only connection to land.
const throat = entry + 0.48;
export function pierAccess(x: number, z: number) {
    if (x <= entry) return onPier(x, z) ? pierWalkable(x, z)
        : Math.abs(z - pier.z) >= halfWidth + 0.48;
    return x >= throat || Math.abs(z - pier.z) <= dockLimits.halfLane ||
        Math.abs(z - pier.z) >= halfWidth + 0.48;
}

// A sample grid alone can miss a sliver of rope at an inside corner.
// Split there and check one point in each constant-membership interval.
const cutsX = [throat, ...lanes.flatMap(([l, r]) => [l, r])];
const cutsZ = [pier.z - halfWidth - 0.48, pier.z + halfWidth + 0.48,
    ...lanes.flatMap(([, , n, s]) => [n, s])];
export function crossesRail(x: number, z: number, a: number, b: number) {
    if (Math.min(x, a) >= throat || Math.max(x, a) < end ||
        Math.min(z, b) > south + landing || Math.max(z, b) < north) return false;
    const ts = [0, 1];
    for (const edge of cutsX) {
        const t = (edge - x) / (a - x);
        if (t > 0 && t < 1) ts.push(t);
    }
    for (const edge of cutsZ) {
        const t = (edge - z) / (b - z);
        if (t > 0 && t < 1) ts.push(t);
    }
    if (ts.length === 2) return false;
    ts.sort((u, v) => u - v);
    for (let i = 1; i < ts.length; i++) {
        const t = (ts[i - 1] + ts[i]) / 2;
        if (!pierAccess(x + t * (a - x), z + t * (b - z))) return true;
    }
    return false;
}

export function pierTarget(x: number, z: number): [number, number] {
    if (z > south) {
        const [l, r, , s] = lanes[2];
        return [Math.min(r, Math.max(l, x)), Math.min(s, z)];
    }
    let best = Infinity, point: [number, number] = lowTarget;
    for (const [l, r, n, s] of lanes) {
        const a = Math.min(r, Math.max(l, x)), b = Math.min(s, Math.max(n, z));
        const d = (a - x) ** 2 + (b - z) ** 2;
        if (d < best) {
            best = d;
            point = [a, b];
        }
    }
    return point;
}

type Post = [number, number];
const inset = 0.15;
const nw: Post = [end + inset, north + inset], ne: Post = [join - inset, north + inset];
const sw: Post = [end + inset, south - inset], se: Post = [join - inset, south - inset];
function row(a: Post, b: Post, spans: number) {
    return Array.from({ length: spans + 1 }, (_, i): Post => [
        a[0] + (b[0] - a[0]) * i / spans, a[1] + (b[1] - a[1]) * i / spans,
    ]);
}
const bend: Post = [ne[0], z - halfWidth + inset];
export const rails = [
    row([entry - 0.35, bend[1]], bend, 4),
    row(bend, ne, 2), row(ne, nw, 3), row(nw, sw, 3), row(sw, se, 3),
    row([join + landing + inset, south - inset], [entry - 0.35, south - inset], 3),
];
export const piles = [...rails.map(line => line.slice(0, -1)).flat(), se, rails[5][3]];
export const lowPiles: Post[] = [join + 0.17, join + landing - 0.17].map(x => [x, south + landing - 0.17]);
