import type { MeshLambertMaterial } from 'three';
import { noiseGLSL } from './Ocean';

export const trailShader: MeshLambertMaterial['onBeforeCompile'] = (program) => {
    program.vertexShader =
        'varying vec3 land;\n' +
        program.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        land=position;
    `
        );
    program.fragmentShader =
        'varying vec3 land;\n' +
        noiseGLSL +
        '\n' +
        program.fragmentShader.replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        vec2 st=land.xz;
        float n=grain(st*1.8)+.46*grain(st*8.)+.24*grain(st*36.);
        float grit=grain(st*49.);
        float sand=smoothstep(.08,.3,diffuseColor.r-diffuseColor.g);
        diffuseColor.rgb*=.55+.41*n+.18*grit;
        float wet=1.-smoothstep(.07,.54,land.y+.035*n);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.63,.38,.22)*(.73+.22*n),wet*.74);
        float speck=smoothstep(.73,.92,grain(st*vec2(14.,25.)));
        diffuseColor.rgb*=1.-speck*.17*sand;
        float rut=abs(abs(st.x+.065*cos(st.y*.9))-.55);
        float groove=1.-smoothstep(.04,.102,rut+.042*(grit-.5));
        float marks=smoothstep(.4,.62,fract(st.y*9.+rut*3.));
        diffuseColor.rgb*=1.-smoothstep(-5.6,-2.7,st.y)*groove*(.072+.19*marks)*sand;
    `
        );
};

export const stoneShader: MeshLambertMaterial['onBeforeCompile'] = (program) => {
    program.vertexShader =
        'varying vec3 stone;\n' +
        program.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        stone=position;
    `
        );
    program.fragmentShader =
        'varying vec3 stone;\n' +
        noiseGLSL +
        '\n' +
        program.fragmentShader.replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        vec2 st=vec2(stone.x+stone.z*.48,stone.y*1.68-stone.x*.52+stone.z);
        float rough=grain(st*2.1)+grain(st*14.)*.38;
        float light=smoothstep(.68,.78,rough);
        float grainLine=1.-smoothstep(.006,.04,abs(rough-.56));
        vec3 shade=diffuseColor.rgb;
        vec3 lichen=mix(vec3(.117,.133,.225),shade*vec3(1.72,1.33,1.05),light);
        diffuseColor.rgb=mix(shade,lichen,.78)*(.83+.39*rough+.23*grainLine);
    `
        );
};

export const barkShader: MeshLambertMaterial['onBeforeCompile'] = (program) => {
    program.vertexShader =
        'varying vec3 trunk;\n' +
        program.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        trunk=position;
    `
        );
    program.fragmentShader =
        'varying vec3 trunk;\n' +
        noiseGLSL +
        '\n' +
        program.fragmentShader.replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        float twist=grain(trunk.xy*2.+trunk.z);
        float bark=grain(vec2((trunk.x+trunk.z)*19.+twist*1.8,trunk.y*2.4));
        diffuseColor.rgb*=mix(vec3(.68,.66,.78),vec3(2.22,1.79,1.42),bark);
    `
        );
};
