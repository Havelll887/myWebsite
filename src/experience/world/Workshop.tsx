import { AdditiveBlending, DoubleSide, MeshLambertMaterial } from 'three';
import { surfaceMap } from './surfaceMap';
import { studio } from './land';
import { noiseGLSL } from './Ocean';
import { lanterns } from './furnish';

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
        float timber=smoothstep(.044,.16,pigment.r-pigment.b);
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
        vec3 d=vec3(abs(q.x)-2.,(q.y-2.41)*.68,q.z-1.55);
        float room=(1.-smoothstep(3.2,3.62,abs(q.z)))*(1.-smoothstep(4.75,5.,abs(q.x)))*(1.-smoothstep(3.25,3.43,q.y));
        vec3 task=vec3(q.x+.92,q.y-1.98,q.z+1.9);
        vec3 screen=vec3(q.x,q.y-1.65,q.z+2.);
        vec3 light=normalize(vec3(-.6,.79,.53));
        float wrap=smoothstep(-.13,.16,dot(N,light));
        float lit=smoothstep(.08,.24,dot(N,normalize(-d)));
        float bounce=.13+(.46+1.29*lit)/(.48+dot(d,d))+.91/(.23+dot(task,task));
        outgoingLight*=mix(vec3(1.),mix(vec3(.49,.55,.73),vec3(.96,.93,.91),wrap),room);
        vec3 eye=normalize(cameraPosition-p);
        float glint=smoothstep(.934,.982,dot(N,normalize(light+eye)));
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
        float floorMask=1.-smoothstep(.36,.61,q.y);
        vec2 foot=q.xz;
        float ao=smoothstep(.0,.39,length(max(abs(foot-vec2(0.,-2.05))-vec2(1.17,.46),0.)));
        ao*=smoothstep(.0,.42,length(max(abs(vec2(abs(foot.x),foot.y)-vec2(2.96,-1.06))-vec2(.65,.495),0.)));
        ao*=smoothstep(.05,.65,length(max(abs(foot-vec2(3.68,1.12))-vec2(.54,1.23),0.)));
        ao*=smoothstep(.0,.67,length(foot-vec2(2.35,1.55)));
        ao*=smoothstep(.14,.66,length(foot-vec2(-3.99,2.36)));
        ao*=smoothstep(.21,.75,length(foot-vec2(1.04,-1.18)));
        ao*=smoothstep(.0,.49,2.75+foot.y);
        ao*=smoothstep(0.,.48,4.74-abs(foot.x));
        outgoingLight*=mix(1.,.34+.66*ao,floorMask*room);
        float leg=min(length(abs(vec2(abs(q.x)-2.96,q.z+1.06))-vec2(.618,.391)),length(abs(vec2(q.x,q.z+2.05))-vec2(1.228,.391)));
        outgoingLight*=1.-.55*room*floorMask*(1.-smoothstep(.01,.18,leg));
        float glow=step(.98,pigment.r)*step(.74,pigment.g);
        outgoingLight=mix(outgoingLight,pigment*vec3(1.75,1.,.63),glow);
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
