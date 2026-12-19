import type { MeshStandardMaterial } from 'three';
import { skyUniforms } from './daylight';

// An analytic sky/sea reflection for the launch. Follow the bay light and
// viewer without capturing a cubemap or reflecting the whole scene twice.
export function boatFinish(material: MeshStandardMaterial) {
    if (material.name === 'NonSlip') {
        material.onBeforeCompile = shader => {
            shader.vertexShader = 'varying vec2 deckCoord;\n' + shader.vertexShader.replace(
                '#include <begin_vertex>', '#include <begin_vertex>\n deckCoord=position.xz;');
            shader.fragmentShader = 'varying vec2 deckCoord;\n' + shader.fragmentShader.replace(
                '#include <color_fragment>', `#include <color_fragment>
                vec2 weave=mat2(.8,.6,-.6,.8)*deckCoord*42.;
                float fade=1.-smoothstep(.2,.65,length(fwidth(weave)));
                vec2 rib=sin(weave*6.283185);
                diffuseColor.rgb*=.965+fade*(.07*rib.x+.07*rib.y+.09*rib.x*rib.y);`);
        };
        return;
    }
    const finish: Record<string, number> = {
        Stainless: .87, Champagne: .52, Lagoon: .24, Porcelain: .12, Visor: .68,
    };
    const gain = finish[material.name];
    if (!gain) return;
    material.onBeforeCompile = shader => {
        shader.uniforms.reflectionStrength = { value: gain };
        shader.uniforms.bayHorizon = skyUniforms.bayHorizon;
        shader.uniforms.baySunDir = skyUniforms.baySunDir;
        shader.uniforms.bayLight = skyUniforms.bayLight;
        shader.fragmentShader = `
            uniform vec3 bayHorizon, baySunDir, bayLight;
            uniform float reflectionStrength;
        ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
            vec3 eyeDir=normalize(vViewPosition);
            vec3 reflected=inverseTransformDirection(reflect(-eyeDir,normal),viewMatrix);
            float sunlit=.15+.85*max(bayLight.x,bayLight.y);
            float rim=pow(clamp(1.-dot(eyeDir,normal),0.,1.),3.);
            float horizon=1.-smoothstep(.01,.19,abs(reflected.y-.07));
            vec3 sky=mix(bayHorizon,vec3(.16,.41,.68)*sunlit,smoothstep(.02,.85,reflected.y));
            vec3 sea=vec3(.02,.25,.28)*sunlit*(.7+.3*cos(26.*reflected.y+reflected.x*4.));
            vec3 environment=mix(sea,sky,smoothstep(-.16,.04,reflected.y));
            environment+=sunlit*(.67*horizon+vec3(1.,.78,.48)*pow(max(0.,dot(reflected,baySunDir)),24.));
            outgoingLight+=environment*reflectionStrength*(.48+.52*rim);
            #include <opaque_fragment>
        `);
    };
}
