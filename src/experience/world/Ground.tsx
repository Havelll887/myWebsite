import type { MeshLambertMaterial } from 'three';
import { noiseGLSL } from './Ocean';

export const trailShader: MeshLambertMaterial['onBeforeCompile'] = (program) => {
    program.vertexShader =
        'attribute float sandMask; varying float beach; varying vec3 land;\n' +
        program.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        land=position;
        beach=sandMask;
    `
        );
    program.fragmentShader =
        'varying float beach; varying vec3 land;\n' +
        noiseGLSL +
        '\n' +
        program.fragmentShader.replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        vec2 st=land.xz;
        float n=grain(st*1.8)+.46*grain(st*8.)+.24*grain(st*36.);
        float grit=grain(st*49.);
        float trail=smoothstep(.08,.3,diffuseColor.r-diffuseColor.g)*(1.-beach);
        diffuseColor.rgb*=mix(.55+.41*n+.18*grit,.80+.22*n+.11*grit,beach);
        // Small, broken wind ripples on dry sand. Fade before their spacing
        // drops below a few screen pixels, particularly at grazing angles.
        float footprint=max(fwidth(st.x),fwidth(st.y));
        if(beach>0. && land.y>-.2){
            float drift=grain(st*vec2(.81,1.42));
            float bend=grain(st*.55);
            float phase=st.x*24.+st.y*4.+2.*sin(st.y*2.2+st.x*.9)+6.*drift+11.*bend;
            float ridges=sin(phase)+.35*sin(2.*phase+.8);
            float detail=(1.-smoothstep(.03,.095,footprint))*smoothstep(.33,.76,drift);
            float level=land.y+.09*(n-.82)+.08*(bend-.5);
            float wet=1.-smoothstep(.16,.52,level);
            diffuseColor.rgb*=1.+.079*beach*(1.-wet)*detail*ridges;
            // A thin receding film picks up the sky at low viewing angles.
            float film=(1.-smoothstep(.08,.23,level))*smoothstep(-.2,-.07,land.y);
            float grazing=1.-clamp(normalize(cameraPosition-land).y,0.,1.);
            vec3 tide=vec3(.61,.36,.21)*(.8+.23*n)+vec3(.25,.3,.4)*film*(.35+grazing);
            diffuseColor.rgb=mix(diffuseColor.rgb,tide,wet*beach*.84*smoothstep(-.2,-.07,land.y));
        }
        float speck=smoothstep(.73,.92,grain(st*vec2(14.,25.)));
        diffuseColor.rgb*=1.-speck*(.17*trail+.12*beach);
        float rut=abs(abs(st.x+.065*cos(st.y*.9))-.55);
        float groove=1.-smoothstep(.04,.102,rut+.042*(grit-.5));
        float marks=smoothstep(.4,.62,fract(st.y*9.+rut*3.));
        diffuseColor.rgb*=1.-smoothstep(-5.6,-2.7,st.y)*groove*(.072+.19*marks)*trail;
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
