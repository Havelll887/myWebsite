import { BoxGeometry, LatheGeometry, RingGeometry, Vector2 } from 'three';
import { Batch, type XYZ } from '../batch';
import { print, sheet } from './shelfSurface';
import { articleBooks } from './articles';
import { plant } from './plants';
import { randomSource } from '../land';

const leather = [
    '#23585b', '#873627', '#263851', '#a15131', '#476756', '#52322c', '#215760',
    '#993f2a', '#374b59', '#995934', '#284d41', '#653328', '#28384b',
];
const teal = '#214c58', gold = '#efbc70', linen = '#f1d7a0';
const unit: XYZ = [1, 1, 1];

// Each edition has a rounded leather back, raised binding bands, two cover
// boards and a recessed page block. The first and last rings cap the spine.
const paper = '#fff6de';
function binding() {
    const levels = [0, 0, .014, .079, .095, .107, .122, .878, .893, .905, .921, .986, 1, 1];
    const spine = sheet(6, levels.length - 1, (u, v) => {
        const j = Math.round(v * (levels.length - 1));
        const t = levels[j], x = 2 * u - 1;
        const bulge = Math.pow(Math.max(0, 1 - x * x), .61);
        const rib = Math.abs(Math.min(t, 1 - t) - 0.1) < 0.01;
        return [x / 2, t, j === 0 || j === levels.length - 1 ? 0 : bulge * (rib ? 1.20 : t === 0 || t === 1 ? .8 : 1)];
    });
    const { uv } = spine.attributes;
    for (let i = 0; i < uv.count; i++) uv.setY(i, levels[Math.round(uv.getY(i) * (levels.length - 1))]);
    const pages = new BoxGeometry();
    print(pages, 5, 768, 512, 256, 512);
    return { spine, pages };
}

export function volumes(b: Batch, start: number, end: number, y: number, seed: number) {
    const rand = randomSource(seed);
    const n = Math.floor((end - start) / 0.096);
    const lean = n > 4 && seed % 2 ? 0.078 : 0;
    const sizes = Array.from({ length: n }, () => 0.66 + rand() * 0.70);
    const pitch = (end - start - lean) / sizes.reduce((a, v) => a + v, 0);
    const order = leather.map((_, i) => i);
    // A different permutation per shelf avoids repeating a whole sequence
    // of bindings, while keeping the same layout across page loads.
    for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1));
        [order[i], order[j]] = [order[j], order[i]];
    }
    let x = start;
    const books = sizes.map((size, i) => {
        const width = size * pitch - 0.005;
        const height = 0.282 + rand() * 0.137;
        const z = -9.754 + 0.044 * rand();
        const offset = i === n - 1 ? lean : 0;
        const edition = order[i % order.length];
        const book = {
            x: x + width / 2 + offset, y, z, width, height,
            angle: Math.atan(offset / height), leather: leather[edition], tile: coverTile(edition),
        };
        x += width + 0.005;
        return book;
    });
    bindRow(b, books);
}

// Atlas slots 0–8 hold the nautical titles and 9–15 the author's set.
// The four untitled cloth bindings occupy the end of the second row.
function coverTile(edition: number) {
    return edition < 9 ? edition : edition + 19;
}

function printCover(spine: ReturnType<typeof sheet>, tile: number) {
    print(spine, 4, (tile % 16) * 128, Math.floor(tile / 16) * 512, 128, 512);
}

export function authorsRow(b: Batch, metal: Batch) {
    bindRow(b, articleBooks.map((book, i) => ({ ...book, angle: 0, tile: 9 + i })), true);

    // A pair of enamel bookends with brass feet and finials. Keep the
    // front edges outside the spine hit boxes, including the foot mouldings.
    for (const side of [-1, 1]) {
        const book = articleBooks[side < 0 ? 0 : articleBooks.length - 1];
        const x = book.x + side * (book.width / 2 + .023);
        const y = book.y, z = book.z - .108;
        b.box('#133c42', [x, y + .152, z], [.029, .304, .252]);
        for (const h of [.014, .302]) {
            metal.box(gold, [x, y + h, z], [.043, .019, .266]);
            b.box(teal, [x, y + h + .011, z], [.036, .007, .258]);
        }
        metal.pole(gold, [x, y + .164, z + .127], .005, .264);
        metal.ellipsoid(gold, [x, y + .333, z + .104], [.019, .019, .019]);
    }
}

type Book = Pick<typeof articleBooks[number], 'x' | 'y' | 'z' | 'width' | 'height' | 'leather'> &
    { angle: number; tile: number };

function bindRow(b: Batch, books: Book[], authorSet = false) {
    const { spine, pages } = binding();
    books.forEach(({ x, y, z, width: w, height: h, angle, tile, leather: color }, i) => {
        const depth = 0.225 + h * 0.18;
        const at = (dx: number, dy: number, dz: number): XYZ =>
            [x + dx * Math.cos(angle) - dy * Math.sin(angle),
             y + w * 0.5 * Math.sin(angle) + dx * Math.sin(angle) + dy * Math.cos(angle), z + dz];
        const rot: XYZ = [0, 0, angle];
        b.add(pages, paper, at(0, h / 2, -depth / 2 + .002), [w - 0.012, h - 0.014, depth - .004], rot);
        for (const s of [-1, 1]) {
            b.box(color, at(s * (w / 2 - .003), h / 2, -depth / 2), [.006, h, depth], rot);
            b.box('#341e1a', at(s * (w / 2 - .004), h / 2, -.009), [.008, h - .005, .005], rot);
        }
        printCover(spine, tile);
        const arch = Math.min(.026, w * .235);
        b.add(spine, authorSet ? '#f7ffff' : '#ffffff', at(0, 0, 0), [w, h, arch], rot);
        if (!authorSet && i % 5 === 1) {
            const ribbon = i > 1 ? '#d19539' : '#a13022';
            b.box(ribbon, at(0, h + .001, arch - .06), [.014, .003, .125], rot);
            b.box(ribbon, at(0, h - .014, arch + .002), [.014, .033, .003], rot);
        }
    });
    spine.dispose();
    pages.dispose();
}

export function stack(b: Batch, x: number, y: number, z: number, n: number) {
    const { spine, pages } = binding();
    for (let i = 0; i < n; i++) {
        const w = 0.437 - i * 0.028, h = y + i * 0.062;
        const edition = (i * 3 + Math.round(x * 8)) % leather.length;
        const cover = leather[edition];
        b.place([0, 0, 0], [x, h, z], 0.158 * Math.sin(i * 4 + x), () => {
            for (const dy of [0.004, 0.058]) b.box(cover, [0, dy, 0], [w, 0.008, 0.29]);
            b.add(pages, paper, [0, .031, 0], [.046, w - .012, .278], [0, 0, Math.PI / 2]);
            const face = i % 2 ? 1 : -1;
            printCover(spine, coverTile(edition));
            b.add(spine, '#ffffff', [-w / 2, .031, face * .144], [.062, w, .015], [0, face > 0 ? 0 : Math.PI, -face * Math.PI / 2]);
            if (face < 0 && i === n - 1) {
                b.box('#b8462e', [-0.09, 0.036, 0.153], [0.028, 0.003, 0.037]);
                b.box('#b8462e', [-0.09, 0.009, 0.175], [0.028, 0.06, 0.004], [-0.19, 0, 0]);
            }
        });
    }
    spine.dispose();
    pages.dispose();
}

export function turned(b: Batch, color: string, center: XYZ, profile: number[][], sides = 26) {
    const surface = new LatheGeometry(profile.map(([r, y]) => new Vector2(r, y)), sides);
    b.add(surface, color, center, unit);
    surface.dispose();
}

// Ruled surfaces for the cambered sails and the planked hull.
function cloth(b: Batch, color: string, cols: number, rows: number, point: (u: number, v: number) => XYZ) {
    const geo = sheet(cols, rows, point);
    b.add(geo, color, [0, 0, 0], unit);
    geo.dispose();
}

function sloop(b: Batch, metal: Batch) {
    // The original middle opening runs from 1.400 to 1.931 metres.
    const x = 9.47, y = 1.4, z = -9.88;
    const at = (dx: number, dy: number, dz = 0): XYZ => [x + dx, y + dy, z + dz];
    b.box('#42251e', at(0, 0.014), [0.609, 0.028, 0.219]);
    b.box(teal, at(0, 0.033), [0.583, 0.013, 0.199]);
    metal.box(gold, at(0, 0.025, 0.111), [0.594, 0.004, 0.005]);
    for (const s of [-1, 1]) metal.pole(gold, at(s * 0.166, 0.058), 0.012, 0.05);
    // Plank strakes narrow towards the keel, with sheer at the bow.
    const hull = (u: number, v: number, side: number): XYZ => {
        const t = (u - 0.5) * 2;
        return at(t * (0.32 + v * 0.15), 0.069 + v * 0.112 + 0.034 * t * t,
            side * (1 - t * t) * (0.027 + 0.075 * Math.sin(v * 1.68)));
    };
    function strake(color: string, low: number, high: number) {
        for (const s of [-1, 1])
            cloth(b, color, 16, 2, (u, v) => hull(s > 0 ? u : 1 - u, low + (high - low) * v, s));
    }
    // A dark sheer strake, brass ports and a raised toe rail trace the hull.
    strake('#872b25', 0, .37);
    strake('#c24a2c', .37, .51);
    strake('#f8d597', .51, .6);
    strake('#193e4b', .6, .89);
    strake('#f9d896', .89, .94);
    strake('#99552b', .94, 1);
    cloth(b, '#bf8046', 16, 1, (u, v) => hull(u, 1, 1 - v * 2));
    const bezel = new RingGeometry(.0044, .0074, 12);
    for (let i = 0; i < 9; i++) {
        const u = .18 + .08 * i;
        const port = hull(u, .748, 1);
        metal.add(bezel, gold, [port[0], port[1], port[2] + .002], unit, [0, (u - .5) * .92, 0]);
        b.ellipsoid('#172329', [port[0], port[1], port[2] + .001], [.0048, .0048, .002]);
    }
    bezel.dispose();
    for (const side of [-1, 1]) {
        let last = hull(0, 1, side);
        for (let i = 0; i <= 12; i++) {
            const p = hull(i / 12, 1, side);
            const rail: XYZ = [p[0], p[1] + .019, p[2]];
            metal.beam(gold, p, rail, .0033);
            if (i) b.beam('#b47744', last, rail, .003);
            last = rail;
        }
        // Pair of brass saddles cradling the keel.
        const foot = at(.166 * side, .062);
        for (const s of [-1, 1]) metal.branch(gold, foot, at(.166 * side, .106, .047 * s), .005, 1);
    }
    const head = at(-.014, .498);
    b.branch('#714127', at(-.014, .177), head, .009);
    metal.pole(gold, head, .008, .018);
    for (const h of [.216, .288, .346, .401, .468]) metal.pole(gold, at(-.014, h), .01, .007);
    b.branch('#713a21', at(-.393, .204), at(-.497, .227), .004, 1);
    b.branch(linen, head, at(-.497, .227), .0017, 1);
    b.branch(linen, head, at(.46, .222), .0017, 1);
    b.box('#6e391d', at(.231, .202), [.108, .033, .089]);
    b.box('#ebbd78', at(.231, .222), [.12, .01, .099]);
    for (let i = -1; i <= 1; i++) b.box(teal, at(.231 + i * .032, .204, .045), [.023, .018, .004]);

    // A fine-cut jib and a cambered gaff mainsail, each with sewn panels.
    for (const s of [-1, 1]) {
        const main = s > 0;
        const sail = (u: number, v: number): XYZ => {
            const belly = Math.sin(Math.PI * u) * (1 - (main ? .59 : .99) * v);
            const top = main ? .373 + .087 * u : .46;
            return at(-.014 + s * (.014 + (main ? .392 - .248 * v : .394 * (1 - v)) * u),
                (.244 + .014 * u) * (1 - v) + top * v - .007 * belly,
                .012 + .052 * belly + .004 * Math.sin(5 * Math.PI * u) * (1 - v));
        };
        const strip = (low: number, high: number, color: string) =>
            cloth(b, color, 12, 1, (u, v) => sail(main ? u : 1 - u, low + (high - low) * v));
        for (let i = 0; i < 5; i++) {
            strip(i / 5, i / 5 + .189, main ? '#c24e2d' : '#ffeac0');
            strip(i / 5 + .189, (i + 1) / 5, main ? '#ef8f4b' : '#dfb16e');
        }
        b.branch('#814729', sail(0, 0), sail(1, 0), .004, 1);
        b.branch(linen, sail(1, 0), at(s * .444, .207), .0018, 1);
        if (main) {
            b.branch('#764228', sail(0, 1), sail(1, 1), .004, 1);
            b.branch(linen, head, sail(1, 1), .0019, 1);
            b.branch(linen, sail(1, 1), sail(1, 0), .0018, 1);
        } else b.branch(linen, sail(0, 1), sail(1, 0), .0018, 1);
        b.branch('#bc8e53', at(-.014, .41, .015), at(s * .087, .193, .095), .0016, 1);
    }
    cloth(b, '#d5371f', 5, 1, (u, v) => at(-.116 + u * .102,
        .488 + (v - .5) * .034 * u + .006 * Math.sin(u * 6), .011 * Math.sin(u * 6)));
}

// Only replaces the shelf contents. The companion cabinet stays in furnish.ts.
export function companionContents(b: Batch, metal: Batch) {
    volumes(b, 8.975, 9.957, 0.88, 101);
    volumes(b, 8.985, 9.96, 1.993, 886);
    volumes(b, 9.393, 9.968, 2.52, 408);
    plant(b, metal, 9.19, 2.52, -9.831, true);
    sloop(b, metal);
}
