import { AdditiveBlending, DoubleSide, MeshLambertMaterial } from 'three';
import { surfaceMap } from './surfaceMap';
import { studio } from './land';
import { noiseGLSL } from './Ocean';
import { lanterns } from './furnish';

import { windRose } from './prints';
import { displays, type Exhibit } from './studioPlan';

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
        float textile=step(q.y,.37)*step(abs(q.x),1.33)*step(abs(q.z-1.03),1.885);
        textile=max(textile,step(3.,q.x)*step(abs(q.z-1.11),1.38)*step(q.x,4.43)*step(q.y,1.75));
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
        vec3 d=vec3(abs(q.x)-2.32,(q.y-2.71)*.68,q.z-1.55);
        float room=(1.-smoothstep(3.2,3.62,abs(q.z)))*(1.-smoothstep(4.75,5.,abs(q.x)))*(1.-smoothstep(3.25,3.43,q.y));
        vec3 task=vec3(q.x+1.168,q.y-2.03,q.z+1.993);
        vec3 screen=vec3(q.x+.26,q.y-1.795,q.z+2.325);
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
        float eaves=smoothstep(2.36,3.26,q.y)*smoothstep(2.2,3.1,abs(q.z));
        float baseShade=1.-smoothstep(.31,1.22,q.y);
        outgoingLight*=1.-room*(.36*eaves+.24*baseShade);
        outgoingLight+=room*(vec3(.019,.081,.14)+diffuseColor.rgb*.13)/(.39+dot(screen,screen));
        vec3 a=vec3(abs(q.x)-4.16,q.y-2.65,q.z-4.72);
        float porch=1.42/(.27+dot(a,a));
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
        if(q.y>.325 && abs(q.x)<1.331 && abs(q.z-1.03)<1.872){
            vec2 woven=vec2(q.x/2.66,(1.03-q.z)/3.74)+.5;
            diffuseColor.rgb=texture2D(runner,woven).rgb*(.84+.27*yarn);
        }
        #include <normal_fragment_begin>
    `
            )
            .replace(
                '#include <opaque_fragment>',
                `
        vec2 foot=q.xz;
        vec2 desk=foot-${point('work')};
        vec2 instrument=${rotate('scan')}*(foot-${point('scan')});
        vec2 cart=${rotate('robot')}*(foot-${point('robot')});
        float ao=smoothstep(.0,.48,length(max(abs(desk)-vec2(1.24,.47),0.)));
        ao*=smoothstep(.0,.39,length(max(abs(cart)-vec2(.62,.46),0.)));
        ao*=smoothstep(.01,.46,length(max(abs(instrument-vec2(-.5,-.32))-vec2(.31,.21),0.)));
        ao*=.48+.52*smoothstep(.03,.67,length(instrument));
        ao*=smoothstep(.05,.65,length(max(abs(foot-vec2(3.68,1.12))-vec2(.54,1.23),0.)));
        ao*=smoothstep(.0,.67,length(foot-vec2(2.35,1.55)));
        ao*=smoothstep(.14,.66,length(foot-vec2(-3.99,2.36)));
        ao*=smoothstep(.21,.75,length(foot-vec2(1.04,-1.18)));
        ao*=smoothstep(.0,.49,2.75+foot.y);
        ao*=smoothstep(0.,.48,4.74-abs(foot.x));
        float leg=min(length(abs(cart)-vec2(.555,.351)),length(abs(desk)-vec2(1.228,.391)));
        leg=min(leg,min(length(instrument-vec2(0.,-.584)),length(vec2(abs(instrument.x),instrument.y)-vec2(.506,.292))));
        float glassX=foot.x-(3.46-foot.y)*.94;
        float glassY=q.y+(3.46-foot.y)*.51;
        float opening=1.-smoothstep(.88,1.09,abs(glassX));
        float bars=smoothstep(.016,.146,abs(glassX-floor(glassX+.5)));
        float lightMask=max(opening,bars*smoothstep(.94,1.12,glassY))*
            (1.-smoothstep(4.69,5.,abs(glassX)))*(1.-smoothstep(2.43,2.83,glassY));
        float dust=smoothstep(.09,.76,grain(foot*.92)+.31*grain(foot*3.8));
        outgoingLight*=vec3(.85,.895,1.);
        outgoingLight+=room*lightMask*(.45+.59*dust)*vec3(1.,.57,.21)*(diffuseColor.rgb*.95+.07);
        outgoingLight*=mix(1.,.37+.63*ao,room);
        outgoingLight*=1.-.52*room*(1.-smoothstep(.022,.156,leg));
        #include <opaque_fragment>
    `
            );
};

const vertex = `
    varying vec2 vUv;
    varying vec3 vEye;
    void main(){
        vUv=uv;
        vec4 w=modelMatrix*vec4(position,1.);
        vEye=normalize(cameraPosition-w.xyz);
        gl_Position=projectionMatrix*viewMatrix*w;
    }`;
export function Windows() {
    const { x, z, floor: y } = studio;
    return (
        <>
            <mesh position={[x, y + 1.842, z + 3.459]} renderOrder={2}>
                <planeGeometry args={[9.97, 2.85]} />
                <shaderMaterial
                    side={DoubleSide}
                    forceSinglePass
                    transparent
                    depthWrite={false}
                    vertexShader={vertex}
                    fragmentShader={`
                varying vec2 vUv;
                varying vec3 vEye;
                void main(){
                    if(abs(vUv.x-.5)<.099)discard;
                    vec3 eye=normalize(vEye);
                    float incidence=1.-abs(eye.z);
                    float indoor=1.-step(0.,eye.z);
                    float band=vUv.x+eye.x*.074-vUv.y*.143;
                    float stripe=fract(band*4.41);
                    float glint=1.-smoothstep(.037,.048,abs(stripe-.31));
                    glint+=.65*(1.-smoothstep(.004,.011,abs(stripe-.383)));
                    float sky=smoothstep(.23,.97,vUv.y);
                    float pane=abs(fract(vUv.x*5.)-.5);
                    float rim=smoothstep(.44,.496,pane);
                    vec3 tint=mix(vec3(.24,.17,.129),vec3(.135,.32,.49),sky);
                    vec3 light=mix(vec3(.59,.76,.92),vec3(.75,.89,1.),indoor);
                    float alpha=.12+.12*sky+.32*incidence+.095*rim+.08*indoor;
                    float warmth=exp(-36.*pow(abs(vUv.y-.72),2.))*exp(-52.*pow(abs(pane-.24),2.));
                    vec3 reflection=mix(tint,light,glint*.64)+indoor*warmth*vec3(.32,.129,.017);
                    gl_FragColor=vec4(reflection,alpha+.14*glint);
                    #include <colorspace_fragment>
                }`}
                />
            </mesh>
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
