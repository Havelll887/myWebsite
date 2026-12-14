import { CatmullRomCurve3, CylinderGeometry, TubeGeometry, Vector3 } from 'three';
import { Batch, type XYZ } from '../batch';
import { randomSource } from '../land';
import { print, sheet } from './shelfSurface';

const origin: XYZ = [0, 0, 0], unit: XYZ = [1, 1, 1];
const tau = Math.PI * 2;

function vessel(b: Batch, metal: Batch, hanging: boolean) {
    const glaze = hanging ? '#ac5837' : '#246367';
    const rim = hanging ? '#ea9956' : '#458e84';
    b.pole(glaze, [0, .009, 0], .126, .018, 1.09, 40);
    b.pole(rim, [0, .019, 0], .137, .006, 1, 40);
    // Lobes follow the thrown shape. The liner turns inwards under the lip.
    const profile = [[.086,.022], [.092,.034], [.116,.055], [.133,.086], [.135,.123],
        [.126,.168], [.127,.181], [.139,.186], [.139,.201], [.119,.204], [.113,.188]];
    const body = sheet(64, profile.length - 1, (u, v) => {
        const [r, h] = profile[Math.round(v * (profile.length - 1))];
        const a = tau * u;
        const radius = r + .0037 * Math.cos(16 * a) * Math.max(0, Math.sin(v * Math.PI * 1.47));
        return [radius * Math.sin(a), h, radius * Math.cos(a)];
    });
    b.add(body, glaze, origin, unit);
    body.dispose();
    const band = new CylinderGeometry(1, 1, 1, 48, 1, true);
    for (const [y, radius] of [[.036, .098], [.181, .13], [.196, .14]])
        metal.add(band, '#e6ac60', [0, y, 0], [radius, .004, radius]);
    band.dispose();
    b.pole('#462f1b', [0, .188, 0], .114, .011, 1, 32);
    for (let j = 0; j < 11; j++) {
        const a = j * 2.4, r = .084 + .014 * Math.cos(j);
        b.pole(j % 2 ? '#b17d4d' : '#795331', [r * Math.sin(a), .196, r * Math.cos(a)], .011, .01, .6, 6);
    }
}

function stem(b: Batch, knots: XYZ[], radius: number) {
    const curve = new CatmullRomCurve3(knots.map(p => new Vector3(...p)));
    const tube = new TubeGeometry(curve, knots.length * 2, radius, 5, false);
    b.add(tube, '#789545', origin, unit);
    tube.dispose();
}

// Run the blade from its petiole to the tip. Pitch lifts the blade out of the
// shelf plane. Roll and curl turn the two margins around the raised midrib.
function blade(b: Batch, tile: number, start: XYZ, angle: number, length: number,
    pitch: number, roll: number, tint: string) {
    const heart = tile !== 2;
    const ca = Math.cos(angle), sa = Math.sin(angle), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const leaf = sheet(8, 11, (u, v) => {
        const t = 1 - v, w = 2 * u - 1;
        const swell = Math.sin(Math.PI * t);
        const width = heart ? (.57 - .42 * t) * Math.pow(swell, .55) : .211 * Math.pow(swell, .84);
        const notch = heart ? .225 * Math.sqrt(Math.sin(Math.PI * Math.min(1, t * 2.19))) : 0;
        const tip = t - notch * Math.pow(Math.abs(w), 1.33);
        const twist = roll * (.45 + t);
        const edge = w * width + .128 * roll * t * t;
        const curl = (.195 - .096 * Math.abs(w) + .019 * w * w * Math.sin(19 * t + angle)) * swell - .053 * t * t;
        const across = edge * Math.cos(twist) - curl * Math.sin(twist);
        const lift = edge * Math.sin(twist) + curl * Math.cos(twist);
        const along = tip * cp - lift * sp;
        return [(sa * along + ca * across) * length, (sa * across - ca * along) * length,
            (sp * tip + cp * lift) * length];
    });
    print(leaf, 6, tile * 256, 512, 256, 512);
    b.add(leaf, tint, start, unit);
    // Back faces share the same UVs. Keep the rest of the joinery single-sided.
    const indices = leaf.getIndex()!;
    for (let i = 0; i < indices.count; i += 3) {
        const j = indices.getX(i);
        indices.setX(i, indices.getX(i + 2));
        indices.setX(i + 2, j);
    }
    leaf.computeVertexNormals();
    b.add(leaf, '#93b8a0', start, unit);
    leaf.dispose();
}

function prayerPlant(b: Batch) {
    const rand = randomSource(953);
    // Taller curled spears behind a lower skirt of outward arching blades.
    for (let i = 0; i < 17; i++) {
        const a = i * 2.4;
        const outer = i < 11;
        const x = Math.cos(a) * (outer ? .105 : .052);
        const z = Math.sin(a) * (outer ? .095 : .048);
        const tip: XYZ = [x, (outer ? .272 : .354) + .073 * rand(), z];
        stem(b, [[x * .19, .185, z * .28], [x * .5, .258, z * .48], tip], .0031);
        const lean = outer ? .85 + .74 * rand() : .18 + rand() * .68;
        const turn = Math.PI - lean * Math.sign(x);
        blade(b, 2, tip, turn, .163 + .057 * rand(), z * 4.5, rand() * 1.01 - .51,
            z < 0 ? '#a1c2ac' : i % 3 ? '#f1ffdc' : '#dbf7be');
    }
}

function pothos(b: Batch) {
    const rand = randomSource(683);
    for (let i = 0; i < 10; i++) {
        const a = i * 2.4, x = .082 * Math.cos(a), z = .077 * Math.sin(a);
        const tip: XYZ = [x, .261 + rand() * .086, z];
        stem(b, [[x * .32, .188, z * .33], [x * .6, .255, z * .5], tip], .0034);
        blade(b, i % 4 === 1 ? 1 : 0, tip, Math.sign(x) * (1.3 + rand() * 1.84),
            .111 + rand() * .038, z * 4.8, rand() - .44, z < 0 ? '#9fbb8e' : '#f7ffed');
    }
    // Two unequal runners sweep over the rim, clearing the oak nosing before
    // they turn down. Attach each new leaf to a node on the sinuous stem.
    for (const sign of [-1, 1]) {
        const knots: XYZ[] = [[0, .191, 0], [.05 * sign, .262, .079], [.092 * sign, .25, .169]];
        const count = sign > 0 ? 10 : 7;
        for (let i = 0; i < count; i++) {
            const x = sign * (.079 + .047 * Math.sin(i * .76 + sign));
            const y = .201 - i * .066 + .014 * Math.sin(i);
            const z = .223 + .009 * Math.cos(i * 1.9);
            const side = i % 2 ? -1 : 1;
            knots.push([x, y, z]);
            const stalk: XYZ = [x + side * (.028 + .021 * rand()), y + .034 * rand(), z + .008];
            b.branch('#89a845', [x, y, z], stalk, .0028);
            blade(b, i % 4 === (sign > 0 ? 0 : 1) ? 1 : 0, stalk,
                side * (.13 + rand() * .93), .144 - .006 * i + rand() * .022,
                .025 + rand() * .083, rand() * .94 - .47, i % 3 ? '#dfefd1' : '#a4c390');
        }
        stem(b, knots, .0041);
    }
}

export function plant(b: Batch, metal: Batch, x: number, y: number, z: number, hanging: boolean) {
    const at: XYZ = [x, y, z];
    b.place(origin, at, 0, () => {
        metal.place(origin, at, 0, () => vessel(b, metal, hanging));
        if (hanging) pothos(b);
        else prayerPlant(b);
    });
}
