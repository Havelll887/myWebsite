import { CubicBezierCurve3, CylinderGeometry, TubeGeometry, Vector3, type MeshPhongMaterial } from 'three';
import { type Batch, type XYZ } from '../batch';
import { bindDaylight } from '../cabinLight';
import { turned } from './collections';
import { mapWall } from './plan';

const bronze = '#95582c', gold = '#e2a350', bead = '#ffe1a0';
export const lampHeight = 3.749;
export const lampOffset = 1.15;

// A spun enamel shade with a rolled brass lip. The reflector and the opal
// lens sit inside its mouth, so the bulb is shielded from a standing viewer.
export function lamps(metal: Batch, glow: Batch) {
    const boss = new CylinderGeometry(1, 1, 1, 32);
    const z = -9.935;
    const lens = Array.from({ length: 10 }, (_, i) => {
        const a = i * Math.PI / 18;
        return [0.133 * Math.sin(a), 0.036 - 0.073 * Math.cos(a)];
    });
    const { bookcase, frame } = mapWall;
    for (const x of [bookcase, frame.x - lampOffset, frame.x + lampOffset]) {
        const wall = x === bookcase ? -10.3 : -10.274;
        const mount = (radius: number, depth: number, face: number, color: string) =>
            metal.add(boss, color, [x, 3.939, wall + face - depth / 2],
                [radius, depth, radius], [Math.PI / 2, 0, 0]);
        mount(0.107, 0.017, 0.017, bronze);
        mount(0.098, 0.009, 0.026, gold);
        mount(0.087, 0.012, 0.038, '#194444');
        mount(0.048, 0.022, 0.06, bronze);
        mount(0.034, 0.027, 0.087, gold);
        for (const s of [-1, 1])
            metal.ellipsoid(bead, [x + s * 0.071, 3.939, wall + 0.039], [0.006, 0.006, 0.004]);
        const neck = new TubeGeometry(new CubicBezierCurve3(
            new Vector3(0, 3.939, wall + 0.08), new Vector3(0, 3.939, wall + 0.136),
            new Vector3(0, 4.115, z), new Vector3(0, 3.954, z)
        ), 24, 0.014, 10, false);
        metal.add(neck, gold, [x, 0, 0], [1, 1, 1]);
        neck.dispose();

        const foot: XYZ = [x, lampHeight, z];
        turned(metal, '#17605a', foot, [
            [0.258, 0.007], [0.255, 0.02], [0.241, 0.026], [0.212, 0.035],
            [0.183, 0.053], [0.16, 0.079], [0.141, 0.111], [0.13, 0.124],
            [0.116, 0.135], [0.09, 0.146], [0.067, 0.15], [0.06, 0.16],
        ], 40);
        turned(metal, gold, foot, [
            [0.216, 0.01], [0.246, -0.001], [0.257, -0.001],
            [0.262, 0.005], [0.261, 0.012], [0.256, 0.017], [0.25, 0.017],
        ], 40);
        turned(metal, bead, foot, [[0.21, 0.037], [0.204, 0.041]], 40);
        turned(metal, bronze, foot, [
            [0.035, 0.125], [0.096, 0.117], [0.155, 0.061], [0.216, 0.01],
        ], 40);
        turned(metal, gold, foot, [
            [0.078, 0.149], [0.08, 0.154], [0.076, 0.162], [0.051, 0.168],
            [0.041, 0.176], [0.036, 0.196], [0.028, 0.201], [0.024, 0.211], [0, 0.211],
        ]);
        metal.pole(bronze, [x, lampHeight + 0.184, z], 0.042, 0.008, 1, 24);
        turned(glow, '#ffeed2', foot, [...lens, [0.09, 0.107], [0, 0.117]], 40);
    }
    boss.dispose();
}

// Long highlights on the enamel follow the window mullions as the camera
// turns. The brushed fittings have a much broader, warmer reflection.
export const metalFinish: MeshPhongMaterial['onBeforeCompile'] = (shader) => {
    bindDaylight(shader);
    shader.vertexShader = 'varying float shadePart;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nshadePart=step(3.6,position.y);'
    );
    shader.fragmentShader = 'varying float shadePart;\n' + shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 eye=normalize(vViewPosition);
        vec3 r=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        vec3 pigment=diffuseColor.rgb;
        float edge=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
        float sky=1.-smoothstep(.02,.3,abs(r.y+.14*r.x-.25));
        float strip=1.-smoothstep(.012,.16,abs(r.x-.27*r.y+.48));
        float fill=.16+.84*cabinDay;
        if(pigment.g>pigment.r){
            vec3 delta=(r-normalize(vec3(-.54,.75,.38)))*vec3(6.,1.8,2.35);
            float gloss=exp2(-dot(delta,delta))+.13*sky;
            outgoingLight=outgoingLight*.78+pigment*(.16+.29*fill)
                +vec3(.37,.6,.64)*(.29*edge+.39*gloss)*fill;
            outgoingLight+=lampPower()*vec3(.069,.031,.008)*edge;
        } else {
            float band=1.-smoothstep(.0,.31,abs(r.y-.29*r.x+.39));
            vec3 brass=vec3(1.,.63,.22);
            outgoingLight=outgoingLight*.7+pigment*(.16+.34*sky+.11*fill)
                +brass*(.15*band+.33*strip+.13*edge)*(.53+.47*fill);
            float underside=smoothstep(.2,.9,-inverseTransformDirection(normal,viewMatrix).y);
            outgoingLight+=lampPower()*shadePart*underside*brass*.29;
        }
        #include <opaque_fragment>
        `
    );
};

export const opalFinish: MeshPhongMaterial['onBeforeCompile'] = (shader) => {
    bindDaylight(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float falloff=smoothstep(-.14,.99,dot(normal,normalize(vViewPosition)));
        vec3 milk=vec3(.49,.44,.35)*(.52+.48*falloff);
        vec3 core=mix(vec3(.97,.47,.16),vec3(1.39,1.04,.66),falloff);
        outgoingLight=diffuseColor.rgb*mix(milk,core,lampPower());
        #include <opaque_fragment>
        `
    );
};
