import type { MeshLambertMaterial } from 'three';
import { noiseGLSL } from './Ocean';

// Stable coordinates along and across the tilted beds. Face-on and
// edge-on views both include height instead of stretching the turf UVs.
const cliffGLSL = `
vec3 slate(vec3 p, vec3 slope) {
    vec3 w=pow(abs(slope),vec3(3.));
    w/=max(.001,w.x+w.y+w.z);
    vec2 q=vec2(.81*p.z+.59*p.x-.45*p.y, p.y-.23*p.z-.37*p.x);
    float broad=grain(q*.64)+.48*grain(q*1.83);
    float flecks=dot(w,vec3(grain(p.zy*5.7),grain(p.xz*5.7),grain(p.xy*5.7)))+.52*grain(q*29.);
    vec2 warp=vec2(broad,grain(q*.92+6.2))-.57;
    vec2 cell=q*vec2(.38,.64)+warp*.18+.023*flecks;
    vec2 at=floor(cell);
    float first=9., second=9., rock=0., signEdge=0.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
        vec2 id=at+vec2(float(i),float(j));
        vec2 seed=id+.16+.68*vec2(hash21(id),hash21(id+18.5));
        vec2 d=cell-seed;
        float dist=dot(d,d);
        if(dist<first){
            second=first;
            first=dist;
            signEdge=d.y;
            rock=hash21(id-4.6);
        }else second=min(second,dist);
    }
    float gap=sqrt(second)-sqrt(first);
    float breakage=smoothstep(.42,1.12,broad+.21*flecks);
    float seam=(1.-smoothstep(.003,.026+.02*flecks,gap))*breakage;
    float lip=smoothstep(.012,.034,gap)*(1.-smoothstep(.035,.11,gap))*smoothstep(.0,.45,signEdge);
    float strata=q.y+.21*broad+.047*flecks;
    float threads=grain(vec2(q.x*.91,strata*8.));
    float vein=1.-smoothstep(.014,.058,abs(fract(strata*1.18+.25*rock)-.43));
    float up=smoothstep(.28,.94,slope.y);
    vec3 body=mix(vec3(.087,.086,.153),vec3(.282,.213,.195),rock*.59+.32*broad);
    body=mix(body,vec3(.411,.319,.253),.64*up);
    body*=.65+.24*flecks+.26*threads+.14*broad+.29*vein*threads;
    body*=1.-seam*(.39+.23*rock);
    body+=lip*vec3(.096,.078,.057);
    float wet=1.-smoothstep(.26,.88,p.y+.27*(broad-.56));
    body=mix(body,body*vec3(.22,.31,.52)+vec3(.006,.017,.034),wet);
    float moss=smoothstep(.56,.83,slope.y)*smoothstep(.99,1.31,broad+.28*flecks)*smoothstep(.35,1.4,p.y);
    return mix(body,vec3(.155,.193,.058),moss*.78);
}
`;

export const trailShader: MeshLambertMaterial['onBeforeCompile'] = (program) => {
    program.vertexShader =
        'attribute float sandMask, verge, bedrock; varying float beach, vergeDistance, rockMask; varying vec3 land, faceUp;\n' +
        program.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        land=position;
        rockMask=bedrock;
        faceUp=normal;
        beach=sandMask;
        vergeDistance=(verge-.5)*3.;
    `
        );
    program.fragmentShader =
        'varying float beach, vergeDistance, rockMask; varying vec3 land, faceUp;\n' +
        noiseGLSL + cliffGLSL +
        '\n' +
        program.fragmentShader.replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        vec2 st=land.xz;
        float n=grain(st*1.8)+.46*grain(st*8.)+.24*grain(st*36.);
        float grit=grain(st*49.);
        float trail=(1.-smoothstep(-.3,.17,vergeDistance))*(1.-beach);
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
        // Worn dirt follows the bends. Break up the darker shoulder with
        // flecks of pale stone and grass, keeping the centre easy to read.
        if(vergeDistance<.46 && beach<1.){
            float patches=grain(st*.94);
            float border=vergeDistance+.23*(n-.85)+.31*(patches-.5);
            float lip=1.-smoothstep(.0,.36,abs(border+.13));
            float packed=1.-smoothstep(.04,.22,abs(border+.59));
            float fine=1.-smoothstep(.028,.08,footprint);
            float chips=smoothstep(.71,.82,grain(st*vec2(31.,38.))+.06*grit)*fine;
            vec3 path=diffuseColor.rgb;
            path*=1.-.19*lip-.10*packed*(.3+patches)+.12*chips*trail;
            path+=vec3(.13,.10,.048)*chips*lip;
            path=mix(path,path*vec3(.51,.83,.5),.62*smoothstep(-.17,.22,border)*lip);
            diffuseColor.rgb=mix(diffuseColor.rgb,path,1.-beach);
        }
        float rut=abs(abs(st.x+.065*cos(st.y*.9))-.55);
        float groove=1.-smoothstep(.04,.102,rut+.042*(grit-.5));
        float marks=smoothstep(.4,.62,fract(st.y*9.+rut*3.));
        diffuseColor.rgb*=1.-smoothstep(-5.6,-2.7,st.y)*groove*(.072+.19*marks)*trail;
        if(rockMask>.001){
            vec3 facet=normalize(cross(dFdx(land),dFdy(land)));
            vec3 slope=normalize(mix(faceUp,facet,.52));
            float edge=rockMask+(n-.85)*.19;
            float blend=smoothstep(.075,.59,edge);
            vec3 lip=mix(vec3(.125,.171,.046),diffuseColor.rgb,.58);
            vec3 grass=mix(diffuseColor.rgb,lip,smoothstep(.0,.25,edge));
            diffuseColor.rgb=mix(grass,slate(land,slope),blend);
        }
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
        noiseGLSL + cliffGLSL +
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
        if(stone.z < -50. && stone.x < -19.){
            vec3 slope=normalize(cross(dFdx(stone),dFdy(stone)));
            diffuseColor.rgb=slate(stone,slope);
        }
    `
        );
};

// Warm limestone and sea gravel have a fine mineral grain, separate from
// the patches of dark lichen on the coastal rocks.
export const pavingShader: MeshLambertMaterial['onBeforeCompile'] = (program) => {
    program.vertexShader =
        'varying vec3 paving;\n' +
        program.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        paving=vec3(position.xz,normal.y);
    `
        );
    program.fragmentShader =
        'varying vec3 paving;\n' +
        noiseGLSL +
        '\n' +
        program.fragmentShader.replace(
            '#include <color_fragment>',
            `
        #include <color_fragment>
        vec2 st=paving.xy;
        float fine=grain(st*58.);
        float flake=grain(st*vec2(6.,13.)+.23*fine);
        float rim=smoothstep(.5,.90,paving.z);
        float vein=1.-smoothstep(.01,.07,abs(flake-.52));
        diffuseColor.rgb*=(.79+.22*flake+.17*fine+.062*vein)*(.45+.55*rim);
        diffuseColor.rgb+=vec3(.095,.062,.031)*rim*(1.-smoothstep(.91,.994,paving.z));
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
