import { useEffect, useMemo } from 'react';
import { Mesh, MeshStandardMaterial, type Group } from 'three';
import { bindDaylight } from './cabinLight';
import { studio } from './land';

// The GLBs keep their own albedo, normal maps and vertex AO. The soft light
// below comes from the room, in the same coordinates as the architectural rig.
const finish: MeshStandardMaterial['onBeforeCompile'] = (shader) => {
    bindDaylight(shader);
    shader.vertexShader = 'varying vec3 roomPoint;\n' + shader.vertexShader.replace(
        '#include <project_vertex>',
        `#include <project_vertex>
        roomPoint=(modelMatrix*vec4(transformed,1.)).xyz-vec3(${studio.x},${studio.floor},${studio.z});`
    );
    shader.fragmentShader = `
        varying vec3 roomPoint;
        float spill(vec3 delta) { return 1./(1.+dot(delta,delta)); }
    ` + shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec3 q=roomPoint;
        vec3 n=inverseTransformDirection(normal,viewMatrix);
        vec3 eye=normalize(vViewPosition);
        vec3 reflected=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float rim=1.-clamp(dot(eye,normal),0.,1.);
        float upper=smoothstep(-.65,.56,n.y);
        float rise=smoothstep(.32,1.25,q.y);
        float lamps=lampPower();
        float warm=.10;
        if(q.x>11.6){
            // Two separate light pools. No light from the study through the screen wall.
            vec3 pendant=vec3(14.8,2.61,q.z< -3.185 ? -4.4 : 3.78);
            warm+=1.02*spill((q-pendant)*.53);
            if(q.z< -3.185) warm+=.23*rise;
            else warm+=.62*spill((q-vec3(15.81,1.98,-2.923))*vec3(.38,.88,.97));
        } else if(q.x< -3.6){
            warm+=1.34*spill((q-vec3(-5.78,2.78,-4.3))*.5);
        } else {
            vec3 task=q-vec3(-2.76,1.60,-7.39);
            vec3 bench=q-vec3(-1.05,1.84,2.66);
            warm+=1.54*spill(task*1.9)+1.23*spill(bench*1.68);
            warm+=.72*spill((q-vec3(8.6,1.81,4.87))*1.53);
        }
        vec3 amber=vec3(1.,.627,.327);
        float bounce=(.46+.54*upper)*(.51+.49*rise);
        vec3 fill=vec3(.082,.093,.109)+amber*warm*(.12+.88*lamps);
        outgoingLight+=diffuseColor.rgb*bounce*fill;
        // The bay has a painted sky, with no HDR cubemap. Give polished fittings
        // a warm edge and a narrow window reflection, leaving canvas matte.
        float windowBand=1.-smoothstep(.01,.21,abs(reflected.y+.26*reflected.x-.34));
        vec3 metal=mix(vec3(.04),diffuseColor.rgb,metalnessFactor);
        outgoingLight+=metal*(1.-roughnessFactor)*(.28+.81*windowBand+.43*rim*rim);
        outgoingLight+=diffuseColor.rgb*rim*rim*(.08+.15*cabinDay);
        outgoingLight*=.65+.35*smoothstep(.33,.52,q.y);
        #include <opaque_fragment>
        `
    );
};

// One clone per material, never mutate the loader cache or dispose shared maps.
export function useFurnishedModel(scene: Group) {
    const model = useMemo(() => {
        const root = scene.clone();
        const finishes = new Map<MeshStandardMaterial, MeshStandardMaterial>();
        root.traverse(node => {
            if (!(node instanceof Mesh)) return;
            const m = node.material;
            if (!(m instanceof MeshStandardMaterial)) return;
            node.castShadow = node.receiveShadow = !m.transparent;
            // Preserve emissive artwork and the replaceable bilingual pages.
            if (m.transparent || m.emissiveMap || m.name === 'EastFolio' || m.emissive.getHex() !== 0) return;
            if (!finishes.has(m)) {
                const copy = m.clone();
                copy.onBeforeCompile = finish;
                finishes.set(m, copy);
            }
            node.material = finishes.get(m)!;
        });
        return { root, finishes };
    }, [scene]);
    useEffect(() => () => model.finishes.forEach(material => material.dispose()), [model]);
    return model.root;
}
