import { DataTexture, RepeatWrapping, LinearMipMapLinearFilter, LinearFilter } from 'three';

// A small seamless material atlas. RG encodes the slope across and along
// a growth ring, B its colour variation, A the interlaced threads of canvas.
const side = 256;
function makePixels() {
    const data = new Uint8Array(side * side * 4);
    const height = new Float32Array(side * side);
    const { sin, cos, PI } = Math;
    const index = (x: number, y: number) => ((y + side) % side) * side + ((x + side) % side);
    for (let y = 0; y < side; y++) {
        for (let x = 0; x < side; x++) {
            const u = (x * 2 * PI) / side,
                v = (y * 2 * PI) / side;
            const p = v + 0.045 * cos(2 * u + 3 * v) + 0.037 * sin(u - 5 * v) + 0.018 * cos(4 * u + 3 * v);
            const w =
                sin(11 * p + 1.4 * sin(7 * v + u)) * 0.49 +
                sin(27 * p + 2 * cos(3 * u)) * 0.24 +
                sin(49 * p + u) * 0.18 +
                sin(93 * p + 3 * u) * 0.09;
            const i = index(x, y);
            height[i] = w;
            data[i * 4 + 2] = 128 + w * 125;
            data[i * 4 + 3] = 128 + 62 * (sin(32 * u + cos(16 * v)) + sin(32 * v + cos(16 * u)));
        }
    }
    for (let y = 0; y < side; y++)
        for (let x = 0; x < side; x++) {
            const i = index(x, y);
            data[i * 4] = 128 + 61 * (height[index(x - 1, y)] - height[index(x + 1, y)]);
            data[i * 4 + 1] = 128 + 61 * (height[index(x, y - 1)] - height[index(x, y + 1)]);
        }
    return data;
}

// The workshop, clock and miniature can share pixels while keeping independent
// texture lifetimes when React disposes individual props.
const pixels = makePixels();
export function surfaceMap() {
    const map = new DataTexture(pixels, side, side);
    map.wrapS = map.wrapT = RepeatWrapping;
    map.generateMipmaps = true;
    map.minFilter = LinearMipMapLinearFilter;
    map.magFilter = LinearFilter;
    map.anisotropy = 4;
    map.needsUpdate = true;
    return map;
}
