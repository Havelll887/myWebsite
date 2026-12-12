import type { MeshLambertMaterial } from 'three';

export type Clearance = { value: number };

// Fade only the foreground geometry that could cover Ray. Screen-locked
// dithering keeps the depth buffer intact and the camera transform unchanged.
export const clearView = `
    uniform float clearance;
    void hideForeground(){
        float distanceToPlane=1./gl_FragCoord.w-clearance;
        if(distanceToPlane<.25){
            float threshold=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
            if(smoothstep(-.25,.25,distanceToPlane)<=threshold)discard;
        }
    }
`;

type Compile = MeshLambertMaterial['onBeforeCompile'];
export function withClearance(original: Compile, clearance: Clearance): Compile {
    return function (shader, renderer) {
        original(shader, renderer);
        shader.uniforms.clearance = clearance;
        shader.fragmentShader =
            clearView + shader.fragmentShader.replace('void main() {', 'void main() {\n hideForeground();');
    };
}
