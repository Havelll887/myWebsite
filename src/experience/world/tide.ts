import { shore, smooth, terrainBounds } from './land';

// The navigation envelope follows the rendered sheet, including the
// coarse outer rows beyond the old chart and swimming area.
export const ocean = { x: -9, z: -27, span: 266, stretch: 1.36 };
export function overWaterMesh(x: number, z: number, halfX = 0, halfZ = 0) {
    return Math.abs(x - ocean.x) + halfX <= ocean.span &&
        Math.abs(z - ocean.z) + halfZ <= ocean.span * ocean.stretch;
}

// Keep the swash and the mooring sheltered. Beyond the ends of the land
// mesh the sea opens up on both sides of the island.
export function swellExposure(x: number, z: number) {
    const offshore = Math.max(shore(z) - x - 14, terrainBounds.north - z, z - terrainBounds.south);
    return smooth(offshore, 0, 19);
}

// Crossing swells, from the long incoming rollers to shorter wind waves.
// The wave vectors are in radians/metre. Longer waves travel faster.
const swells = [
    { kx: .16, kz: -.153, amplitude: .34 },
    { kx: .356, kz: -.061, amplitude: .21 },
    { kx: .258, kz: -.43, amplitude: .135 },
    { kx: .59, kz: .27, amplitude: .08 },
].map(w => ({ ...w, omega: Math.sqrt(9.81 * Math.hypot(w.kx, w.kz)) }));

// Match the vertex displacement of the water grid. A print is erased by
// the moving edge. The swimmer and the boat sample the same clock.
export function waterLevel(x: number, z: number, t: number) {
    const exposure = swellExposure(x, z);
    let height = 0;
    if (exposure > 0) {
        for (const w of swells) height += w.amplitude * Math.sin(w.kx * x + w.kz * z - w.omega * t);
    }
    return exposure * height + 0.058 * Math.sin(1.28 * x - 1.44 * t + 0.73 * Math.sin(z * 1.15))
        + 0.019 * Math.sin(2.9 * x + 1.5 * z - 2.3 * t)
        + 0.016 * Math.cos(3.2 * z + t * 1.07);
}
export const wavesGLSL = `
    const vec4 kx=vec4(${swells.map(w => w.kx)});
    const vec4 kz=vec4(${swells.map(w => w.kz)});
    const vec4 omega=vec4(${swells.map(w => w.omega)});
    vec4 amplitude=exposure*vec4(${swells.map(w => w.amplitude)});
    vec4 phase=kx*pos.x+kz*pos.z-omega*t;
    vec4 slope=amplitude*cos(phase);
    longWave=vec3(dot(amplitude,sin(phase)),dot(slope,kx),dot(slope,kz));
    pos.y+=longWave.x;
    float swell=.058*sin(1.28*pos.x-1.44*t+.73*sin(pos.z*1.15));
    pos.y+=swell+.019*sin(2.9*pos.x+1.5*pos.z-2.3*t)+.016*cos(3.2*pos.z+t*1.07);
`;
