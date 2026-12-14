import { Color, MathUtils, Vector3, type DirectionalLight, type Fog, type HemisphereLight } from 'three';
import { daylightAt } from './bayTime';

// One visible bay. The directional light and projected window shadows read
// the same vector. The sky has its own elevation so the disc can actually set.
export const baySun = new Vector3(-0.63, 0.34, -0.74).normalize();
export const skyUniforms = {
    baySunDir: { value: new Vector3(-0.643, 0.04, -0.766) },
    bayLight: { value: new Vector3(1, 1, 0) }, // daylight, golden hour, moonlight
    bayHorizon: { value: new Color(0.24, 0.39, 0.70) },
    bayGlint: { value: new Color(1, 0.49, 0.18) },
};

// Foliage and grass are painted, unlit meshes, so apply the same transition
// as the terrain and keep their distant silhouettes in the scene's fog.
export const foliageUniforms = {
    leafLight: { value: new Color() },
    leafHaze: { value: new Color() },
};
const leaves = new Color('#485e96');
const sunlitLeaves = new Color('#fffefa');
const sunsetLeaves = new Color('#ffe1b8');

// Linear light palettes. The third colour keeps the original sunset.
const tones = (night: string, day: string, gold: string) =>
    [new Color(night), new Color(day), new Color(gold)] as const;
const atmosphere = tones('#344973', '#acd8f5', '#a6b8e1');
const ambient = tones('#8ba4eb', '#e0f2ff', '#e5eaff');
const ground = tones('#5e527a', '#b4a9a0', '#ab8a99');
const direct = tones('#a4c8ff', '#fff4da', '#ffdaa1');
const sea = tones('#243964', '#87bde7', '#86a8da');
const sparkle = tones('#86bcff', '#ffeccc', '#ffba76');
const smooth = MathUtils.smoothstep;

export function setDaylight(hours: number, sky: HemisphereLight, key: DirectionalLight, fog: Fog) {
    const day = daylightAt(hours);
    const dawn = smooth(hours, 5, 5.95) * (1 - smooth(hours, 6, 8.3));
    const dusk = smooth(hours, 16, 17.9) * (1 - smooth(hours, 18.1, 19.5));
    const gold = dawn + dusk;
    const moon = 1 - smooth(hours, 4.6, 5.4) + smooth(hours, 18.7, 19.6);
    const phase = ((hours - 12) * Math.PI) / 12;
    const bearing = MathUtils.lerp(-0.70 * Math.sin(phase), -0.72 + 0.22 * Math.sin(phase), moon);
    const sunHeight = 1.12 * Math.cos(((hours - 12) * Math.PI) / 12.5);
    const moonHeight = 0.41 * Math.cos((Math.min(hours, 24 - hours) * Math.PI) / 9.6);
    const elevation = Math.max(sunHeight, moonHeight);
    const dx = Math.sin(bearing);
    const dz = -Math.cos(bearing);
    skyUniforms.baySunDir.value.set(dx * Math.cos(elevation), Math.sin(elevation), dz * Math.cos(elevation));
    skyUniforms.bayLight.value.set(day, gold, moon);
    // Keep long shadows on the playable paths even at the horizon.
    baySun.copy(skyUniforms.baySunDir.value);
    baySun.y = Math.max(0.36, baySun.y);
    baySun.normalize();
    key.position.copy(baySun).multiplyScalar(68);
    const blend = (target: Color, [night, noon, sunset]: ReturnType<typeof tones>) =>
        target.copy(night).lerp(noon, day).lerp(sunset, gold);
    blend(fog.color, atmosphere);
    foliageUniforms.leafHaze.value.copy(fog.color);
    foliageUniforms.leafLight.value.copy(leaves).lerp(sunlitLeaves, day).lerp(sunsetLeaves, gold * .76);
    blend(sky.color, ambient);
    blend(sky.groundColor, ground);
    blend(key.color, direct);
    blend(skyUniforms.bayHorizon.value, sea);
    blend(skyUniforms.bayGlint.value, sparkle);
    // Cooler rose light arrives from the garden. Keep the sea-facing amber
    // palette for late afternoon so the two low-angle scenes read differently.
    key.color.b += 0.17 * dawn;
    sky.color.g += 0.06 * dawn;
    fog.color.r += 0.13 * dawn;
    skyUniforms.bayHorizon.value.b += 0.10 * dawn;
    skyUniforms.bayGlint.value.b += 0.26 * dawn;
    sky.intensity = MathUtils.lerp(0.92 + 1.01 * day, 1.84, gold);
    key.intensity = MathUtils.lerp(0.85 * moon + 3.28 * day, 3.48, gold);
}

// The panoramic horizon and the last rows of ocean vertices meet in these
// colours. Use the same azimuth for both specular streaks, also at night.
export const bayLightGLSL = `
uniform vec3 baySunDir, bayLight, bayHorizon, bayGlint;
float bayReflection(vec3 v){
    vec2 d=normalize(v.xz)-normalize(baySunDir.xz);
    float visible=smoothstep(-.10,.036,baySunDir.y);
    return exp(-235.*dot(d,d))*visible*(1.-.72*bayLight.z);
}`;
