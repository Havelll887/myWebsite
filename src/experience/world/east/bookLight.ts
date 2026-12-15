import {
    AdditiveBlending, BoxGeometry, BufferGeometry, Float32BufferAttribute, Mesh, MeshBasicMaterial,
    PlaneGeometry, Points, ShaderMaterial, type MeshStandardMaterial, type Object3D,
} from 'three';
import type { BookMotion } from './bookMotion';

// Only the cloned ink material is modified. The same lighting follows the
// English print, the reverse of each sheet and the actual curled vertices.
export function bookLight(root: Object3D, spine: Object3D, book: BookMotion) {
    const page = root.getObjectByName('EastLastPage') as Mesh;
    const paper = page.material as MeshStandardMaterial;
    spine.updateWorldMatrix(true, false);
    const local = spine.matrixWorld.clone().invert();
    paper.onBeforeCompile = shader => {
        Object.assign(shader.uniforms, book.light, { bookSpace: { value: local } });
        shader.vertexShader = 'varying vec3 leaf; uniform mat4 bookSpace;\n' + shader.vertexShader.replace(
            '#include <project_vertex>',
            '#include <project_vertex>\nleaf=(bookSpace*modelMatrix*vec4(transformed,1.)).xyz;'
        );
        shader.fragmentShader = `
            varying vec3 leaf;
            uniform vec2 edge;
            uniform float time, idle;
        ` + shader.fragmentShader.replace('#include <opaque_fragment>', `
            float lifted=smoothstep(.012,.078,leaf.y);
            float hinge=1.-smoothstep(.0,.068,abs(leaf.x));
            float arc=smoothstep(.0,.16,edge.y);
            float penumbra=1.-smoothstep(.0,.12+.46*edge.y,abs(leaf.x-edge.x*.73));
            float base=length((leaf.xz-vec2(.25,.015))*vec2(.94,1.23));
            float relief=(1.-smoothstep(.038,.18,base))*(1.-lifted);
            // Local warm bounce keeps ink legible after sunset. The falling
            // shadow sweeps across the flat paper, never across the lifted tip.
            outgoingLight=outgoingLight*.62+diffuseColor.rgb*vec3(.64,.56,.45);
            outgoingLight*=1.-.3*hinge-.37*penumbra*arc*(1.-lifted)-.22*relief;
            float foil=smoothstep(.455,.49,abs(leaf.x));
            float glint=1.-smoothstep(.0,.062,abs(leaf.x+.42*leaf.z+.3-mod(.32*time,1.52)));
            outgoingLight+=vec3(1.,.61,.18)*(lifted*arc*(.072+.79*foil)+idle*(.16*glint+.052*foil));
            #include <opaque_fragment>
        `);
    };

    // The left board covers the embossed half of the mat as it comes down.
    const contact = new Mesh(new PlaneGeometry(1.15, .79), new ShaderMaterial({
        uniforms: { open: { value: 0 } }, transparent: true, depthWrite: false,
        vertexShader: `
            varying vec2 at;
            void main(){
                at=position.xy;
                gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
            }`,
        fragmentShader: `
            varying vec2 at;
            uniform float open;
            void main(){
                vec2 d=vec2(max(at.x-.506,-at.x-.506*open),abs(at.y+.006)-.323);
                float rim=length(max(d,0.));
                gl_FragColor=vec4(.021,.009,.005,.66*(1.-smoothstep(.01,.066,rim)));
            }`,
    }));
    contact.position.y = -.081;
    contact.rotation.x = -Math.PI / 2;
    contact.onBeforeRender = () => { contact.material.uniforms.open.value = book.openAmount; };

    // Tiny brass glints sit above the closed cover, then travel with the
    // paper edge. One depth-tested draw, no extra lights on the whole room.
    const dust = new BufferGeometry();
    dust.setAttribute('position', new Float32BufferAttribute(
        Array.from({ length: 18 }, (_, i) => [i / 18, (i * .618) % 1, (i * .413) % 1]).flat(), 3));
    const motes = new Points(dust, new ShaderMaterial({
        uniforms: book.light, transparent: true, depthWrite: false, blending: AdditiveBlending,
        vertexShader: `
            uniform vec2 edge;
            uniform float time, idle;
            varying float shine;
            void main() {
                float t=fract(position.x+time*.36);
                float turn=smoothstep(.015,.28,edge.y);
                vec3 p=vec3(.255+(position.y-.5)*.65,.116+t*.27,(position.z-.5)*.74);
                p.x+=.028*sin(5.*t+position.z*17.);
                vec3 moving=vec3(edge.x+.042*(position.y-.5),edge.y+.015+t*.054,(position.x-.5)*.636);
                p=mix(p,moving,turn);
                shine=sin(t*3.14159)*max(idle,turn);
                vec4 eye=modelViewMatrix*vec4(p,1.);
                gl_Position=projectionMatrix*eye;
                gl_PointSize=clamp((23.+19.*position.z)*projectionMatrix[1][1]/max(.5,-eye.z),3.,52.);
            }`,
        fragmentShader: `
            varying float shine;
            void main(){
                vec2 r=abs(gl_PointCoord-.5)*2.;
                float h=max(0.,1.-length(r));
                float star=pow(max(0.,1.-min(r.x,r.y)*12.),3.)*h;
                gl_FragColor=vec4(1.,.76,.31,shine*(.48*h*h*h+star));
            }`,
    }));
    dust.computeBoundingSphere();
    dust.boundingSphere!.center.set(0, .25, 0);
    dust.boundingSphere!.radius = .85;
    // Hit both the cover and its embossed rest, not the cup or the sofa.
    const hit = new Mesh(new BoxGeometry(1.08, .19, .708), new MeshBasicMaterial({ visible: false }));
    hit.position.y = .022;
    hit.userData.bayHit = 'book';
    spine.add(contact, motes, hit);
    return {
        dispose() {
            for (const mesh of [motes, contact, hit]) {
                mesh.removeFromParent();
                mesh.geometry.dispose();
                mesh.material.dispose();
            }
        },
    };
}
