// Match the vertex displacement of the water grid. A print is erased by
// the moving edge. The swimmer and the boat sample the same clock.
export function waterLevel(x: number, z: number, t: number) {
    return 0.058 * Math.sin(1.28 * x - 1.44 * t + 0.73 * Math.sin(z * 1.15))
        + 0.019 * Math.sin(2.9 * x + 1.5 * z - 2.3 * t)
        + 0.016 * Math.cos(3.2 * z + t * 1.07);
}
export const wavesGLSL = `
    float swell=.058*sin(1.28*pos.x-1.44*t+.73*sin(pos.z*1.15));
    pos.y+=swell+.019*sin(2.9*pos.x+1.5*pos.z-2.3*t)+.016*cos(3.2*pos.z+t*1.07);
`;
