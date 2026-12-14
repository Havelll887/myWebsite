import { AdditiveBlending, MeshLambertMaterial } from 'three';
import { surfaceMap } from './surfaceMap';
import { studio } from './land';
import { noiseGLSL } from './Ocean';
import { lanterns } from './furnish';

import { windRose } from './prints';
import { displays, reading, type Exhibit } from './studioPlan';

function point(id: Exhibit) {
    const { x, z } = displays[id];
    return 'vec2(' + x.toFixed(4) + ',' + z.toFixed(4) + ')';
}
function rotate(id: Exhibit) {
    const a = displays[id].angle,
        c = Math.cos(a),
        s = Math.sin(a);
    return 'mat2(' + [c, s, -s, c].map((n) => n.toFixed(5)).join(',') + ')';
}

const finish = surfaceMap();
export const timberShader: MeshLambertMaterial['onBeforeCompile'] = (shader) => {
    shader.uniforms.finish = { value: finish };
    shader.vertexShader =
        'varying vec3 vBoard, vStock;\n' +
        shader.vertexShader.replace(
            '#include <begin_vertex>',
            `
        #include <begin_vertex>
        vStock=position;
        vBoard=(modelMatrix*vec4(position,1.)).xyz;
    `
        );
    shader.fragmentShader =
        'uniform sampler2D finish; varying vec3 vBoard, vStock;\n' +
        noiseGLSL +
        '\n' +
        shader.fragmentShader
            .replace(
                '#include <color_fragment>',
                `
        #include <color_fragment>
        vec3 p=vBoard;
        vec3 q=p-vec3(${studio.x},${studio.floor},${studio.z});
        vec3 face=abs(normalize(cross(dFdx(p),dFdy(p))));
        bool dock=p.x< -6. && vStock.x< -6.;
        vec2 uv=vec2(face.x>.7?vStock.z:vStock.x,vStock.y);
        if(face.y>.7)uv=dock?vStock.zx:vStock.xz;
        vec4 detail=texture2D(finish,uv*vec2(.76,1.78));
        vec3 pigment=diffuseColor.rgb;
        #ifdef BAY_EQUIPMENT
        float timber=1.-step(.5,abs(vFinish-1.));
        #else
        float timber=smoothstep(.044,.16,pigment.r-pigment.b);
        #endif
        float textile=step(.335,q.y)*step(q.y,.353)*step(abs(q.x-4.),2.325)*step(abs(q.z+6.72),1.70);
        float sofa=step(abs(q.x-4.),1.86)*step(abs(q.z+8.42),.58);
        textile=max(textile,sofa*step(q.y,1.75)*step(.38,q.y));
        timber*=1.-textile;
        float yarn=texture2D(finish,uv*3.7).a;
        float wash=grain(uv*vec2(1.7,7.3)+.01);
        diffuseColor.rgb*=mix(1.,.761+.24*detail.b+.226*wash,timber);
        diffuseColor.rgb*=1.+textile*.32*(yarn-.5);
        if(dock) diffuseColor.rgb*=mix(.48,1.,smoothstep(.08,.71,p.y));
    `
            )
            .replace(
                '#include <normal_fragment_maps>',
                `
                #include <normal_fragment_maps>
                vec3 N=inverseTransformDirection(normal,viewMatrix);
                vec3 tangent=face.x>.7 || (face.y>.7&&dock)?vec3(0.,0.,1.):vec3(1.,0.,0.);
                vec2 relief=(detail.rg-.5)*timber*.37;
                N=normalize(N+relief.x*tangent+relief.y*cross(N,tangent));
                normal=transformDirection(N,viewMatrix);
            `
            )
            .replace(
                '#include <opaque_fragment>',
                `
        // Warm bounce pools inside, cooler cel shadows on the beams and the eaves.
        vec2 hall=q.xz-vec2(7.6,-2.5);
        vec2 edges=vec2(11.2,8.)-abs(hall);
        float room=smoothstep(-.13,.24,min(edges.x,edges.y))*(1.-smoothstep(4.0,5.4,q.y));
        vec3 d=vec3(abs(q.x-4.)-3.48,(q.y-4.13)*.81,abs(q.z+.05)-3.82);
        if(q.x>11.6) d=vec3(q.x-14.8,(q.y-2.61)*.81,abs(q.z+.31)-4.09);
        vec2 localDesk=${rotate('work')}*(q.xz-${point('work')});
        vec3 task=vec3(localDesk.x+.99,q.y-2.03,localDesk.y+.14);
        vec3 screen=vec3(localDesk.x,q.y-1.81,localDesk.y+.175);
        vec3 light=normalize(vec3(-.6,.79,.53));
        float wrap=smoothstep(-.13,.16,dot(N,light));
        float lit=smoothstep(.08,.24,dot(N,normalize(-d)));
        float bounce=.13+(.46+1.29*lit)/(.48+dot(d,d))+.91/(.23+dot(task,task));
        outgoingLight*=mix(vec3(1.),mix(vec3(.49,.55,.73),vec3(.96,.93,.91),wrap),room);
        vec3 eye=normalize(cameraPosition-p);
        float glint=smoothstep(.934,.982,dot(N,normalize(light+eye)));
        #ifdef BAY_EQUIPMENT
        glint*=1.-.92*step(5.5,vFinish);
        #endif
        outgoingLight+=room*glint*mix(vec3(.14,.12,.094),vec3(.042,.021,.009),timber);
        float eaves=smoothstep(3.06,4.7,q.y)*(1.-smoothstep(.15,1.4,min(edges.x,edges.y)));
        float baseShade=1.-smoothstep(.31,1.22,q.y);
        outgoingLight*=1.-room*(.36*eaves+.24*baseShade);
        outgoingLight+=room*(vec3(.019,.081,.14)+diffuseColor.rgb*.13)/(.39+dot(screen,screen));
        vec3 a=vec3(abs(q.x-4.)-4.17,q.y-3.684,q.z-6.03);
        vec3 deck=vec3(q.x+5.78,q.y-2.78,abs(q.z+.3)-4.);
        float porch=1.12/(.43+dot(a,a))+.93/(.53+dot(deck,deck));
        float level=smoothstep(.41,.54,dot(outgoingLight,vec3(.3,.59,.11)));
        outgoingLight*=mix(vec3(1.18,1.19,1.32),vec3(1.1,1.04,.97),level);
        outgoingLight+=diffuseColor.rgb*vec3(1.,.61,.244)*(room*bounce+porch);
        #ifdef BAY_EQUIPMENT
        // Batch IDs from studio.py. Brass catches the warm rim of the sunset,
        // blued steel reflects a narrow window, rubber stays matte.
        float brass=1.-step(.5,abs(vFinish-2.));
        float steel=1.-step(.5,abs(vFinish-3.));
        float glass=1.-step(.5,abs(vFinish-4.));
        float led=1.-step(.5,abs(vFinish-5.));
        vec3 reflected=reflect(-eye,N);
        float band=1.-smoothstep(.055,.16,abs(reflected.y-.25+.22*reflected.x));
        float edge=pow(1.-clamp(dot(N,eye),0.,1.),3.);
        float rim=band*(.29+.54*smoothstep(-.3,.7,reflected.z))+.44*edge;
        outgoingLight+=rim*(brass*vec3(.82,.45,.16)+steel*vec3(.31,.36,.45)+glass*vec3(.25,.62,.82));
        outgoingLight=mix(outgoingLight,pigment*1.65,led);
        #else
        float glow=step(.98,pigment.r)*step(.74,pigment.g);
        outgoingLight=mix(outgoingLight,pigment*vec3(1.75,1.,.63),glow);
        #endif
        #include <opaque_fragment>
    `
            );
};

export const equipmentShader: MeshLambertMaterial['onBeforeCompile'] = (shader, renderer) => {
    timberShader(shader, renderer);
    shader.vertexShader =
        'attribute float _stock; varying float vFinish;\n' +
        shader.vertexShader.replace('vStock=position;', 'vStock=position; vFinish=_stock;');
    shader.fragmentShader = '#define BAY_EQUIPMENT\nvarying float vFinish;\n' + shader.fragmentShader;
};

// Project the incoming evening light through the front glazing onto the
// floor. The sill, door opening and glazing bars cast different shapes.
const rug = windRose();
export const floorShader: MeshLambertMaterial['onBeforeCompile'] = (shader, renderer) => {
    timberShader(shader, renderer);
    shader.uniforms.runner = { value: rug };
    shader.fragmentShader =
        'uniform sampler2D runner;\n' +
        shader.fragmentShader
            .replace(
                '#include <normal_fragment_begin>',
                `
        if(q.y>.335 && q.y<.353 && abs(q.x-4.)<2.325 && abs(q.z+6.72)<1.70){
            vec2 woven=vec2((q.x-4.)/4.65,(-6.72-q.z)/3.4)+.5;
            diffuseColor.rgb=texture2D(runner,woven).rgb*(.84+.27*yarn);
        }
        #include <normal_fragment_begin>
    `
            )
            .replace(
                '#include <opaque_fragment>',
                `
        vec2 foot=q.xz;
        vec2 desk=localDesk;
        vec2 instrument=${rotate('scan')}*(foot-${point('scan')});
        vec2 cart=${rotate('robot')}*(foot-${point('robot')});
        float ao=smoothstep(.0,.48,length(max(abs(desk)-vec2(1.24,.47),0.)));
        ao*=smoothstep(.0,.39,length(max(abs(cart)-vec2(.62,.46),0.)));
        ao*=smoothstep(.01,.46,length(max(abs(instrument-vec2(-.5,-.32))-vec2(.31,.21),0.)));
        ao*=.48+.52*smoothstep(.03,.67,length(instrument));
        ao*=smoothstep(.01,.55,length(max(abs(foot-vec2(4.,-8.42))-vec2(1.83,.50),0.)));
        ao*=smoothstep(.0,.5,length(max(abs(foot-vec2(4.,-6.71))-vec2(.92,.33),0.)));
        ao*=smoothstep(.06,.62,length(foot-vec2(-1.35,-8.87)));
        ao*=smoothstep(.01,.56,length(foot-vec2(8.54,-6.78)));
        ${Object.values(reading).map(({ x, z, rx, rz }) =>
            `ao*=smoothstep(.05,.56,length(max(abs(foot-vec2(${x},${z}))-vec2(${rx},${rz}),0.)));`
        ).join('\n')}
        ao*=smoothstep(0.,.49,min(edges.x,edges.y));
        float leg=min(length(abs(cart)-vec2(.555,.351)),length(abs(desk)-vec2(1.228,.391)));
        leg=min(leg,min(length(instrument-vec2(0.,-.584)),length(vec2(abs(instrument.x),instrument.y)-vec2(.506,.292))));
        // Project from the first window encountered by the ray, either west or south.
        float travel=min((5.5-foot.y)*.94,foot.x+3.6);
        float glassX=foot.x-travel;
        float glassY=q.y+travel*.51;
        float along=glassX< -3.59?foot.y+travel/.94+2.5:glassX-4.;
        float span=glassX< -3.59?1.2:1.8;
        float opening=1.-smoothstep(span-.1,span+.04,abs(along));
        float bars=smoothstep(.02,.17,abs(mod(abs(along)-span+.72,1.44)-.72));
        float lightMask=max(opening,bars*smoothstep(.29,.61,glassY))*(1.-smoothstep(3.35,3.8,glassY));
        float dust=smoothstep(.09,.76,grain(foot*.92)+.31*grain(foot*3.8));
        outgoingLight*=mix(vec3(1.),vec3(.81,.87,.99),room);
        outgoingLight+=room*lightMask*(.28+.36*dust)*vec3(1.,.57,.21)*(diffuseColor.rgb*.95+.07);
        outgoingLight*=mix(1.,.37+.63*ao,room);
        outgoingLight*=1.-.52*room*(1.-smoothstep(.022,.156,leg));
        #include <opaque_fragment>
    `
            );
};

export function LampGlows() {
    return (
        <>
            {lanterns.map((center, i) => (
                <mesh key={i} position={[...center]} renderOrder={3}>
                    <planeGeometry args={[1.62, 1.62]} />
                    <shaderMaterial
                        transparent
                        depthWrite={false}
                        blending={AdditiveBlending}
                        vertexShader={`
                            varying vec2 vUv;
                            void main(){
                                vUv=uv;
                                vec4 center=modelViewMatrix*vec4(0.,-.024,0.,1.);
                                center.xy+=position.xy;
                                center.z+=.143;
                                gl_Position=projectionMatrix*center;
                            }
                        `}
                        fragmentShader={`
                varying vec2 vUv;
                void main(){
                    float r=length(vUv-.5);
                    float glow=pow(max(0.,1.-2.*r),3.);
                    gl_FragColor=vec4(1.,.52,.133,glow*.33);
                }`}
                    />
                </mesh>
            ))}
        </>
    );
}
