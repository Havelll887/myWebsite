import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Mesh, MeshPhongMaterial, Vector2 } from 'three';
import { type BayTime, cabinDaylight } from './bayTime';
import { clockFace } from './clockPlan';
import { clockCase } from './clockCase';
import { regulator } from './mapwall/regulatorPlan';
import { surfaceMap } from './surfaceMap';

const clockHit = { bayHit: 'clock' };

const { pivot, suspension } = regulator;

function movement() {
    const geometry = clockCase();
    const grain = surfaceMap();
    const finish = new MeshPhongMaterial({ vertexColors: true, shininess: 62, specular: '#735437' });
    const angles = new Vector2();
    finish.onBeforeCompile = (shader) => {
        shader.uniforms.grainMap = { value: grain };
        shader.uniforms.daylight = cabinDaylight;
        shader.uniforms.hands = { value: angles };
        shader.vertexShader = 'varying vec3 casePos;\n' + shader.vertexShader.replace(
            '#include <begin_vertex>', '#include <begin_vertex>\ncasePos=position;'
        );
        shader.fragmentShader = `
            varying vec3 casePos;
            uniform sampler2D grainMap;
            uniform vec2 hands;
            uniform float daylight;
            float shadeHand(vec2 v, float a, float lengthM){
                vec2 dir=vec2(sin(a),cos(a));
                vec2 toTip=v-dir*clamp(dot(v,dir),0.,lengthM);
                return 1.-smoothstep(.0,.026,length(toTip));
            }
        ` + shader.fragmentShader.replace(
            '#include <opaque_fragment>',
            `
            vec3 c=diffuseColor.rgb;
            vec3 p=casePos;
            vec2 face=(p.xy-vec2(0.,${pivot.y}))/${regulator.dialScale};
            vec3 eye=normalize(vViewPosition);
            vec3 r=inverseTransformDirection(reflect(-eye, normal),viewMatrix);
            float edge=pow(1.-clamp(dot(eye,normal),0.,1.),3.);
            // Soft local reading light keeps the hands legible after sunset.
            vec3 warm=vec3(1.,.66,.33);
            outgoingLight=outgoingLight*.84+c*warm*mix(.36,.17,daylight);
            if(c.b>.33 && c.r>.92){
                float shade=max(shadeHand(face+vec2(.006,.009),hands.x,.266),
                                shadeHand(face+vec2(.009,.016),hands.y,.369));
                float lip=smoothstep(.353,.412,length(face));
                outgoingLight=(outgoingLight+vec3(.24,.18,.134))*(1.-.42*shade-.33*lip);
            } else if(c.r>.45 && c.g>.12){
                float streak=1.-smoothstep(.02,.2,abs(r.x-.52*r.y-.22));
                float soft=1.-smoothstep(.0,.58,abs(r.y+.28*r.x-.21));
                vec2 radial=p.y<-.6 ? p.xy+vec2(0.,${regulator.length}) : face;
                float sheen=dot(normalize(radial+vec2(.0001)),vec2(.84,.54));
                float brush=pow(abs(sheen),6.);
                outgoingLight*=.75+.25*brush+.10*sheen;
                outgoingLight+=c*(.17+.31*soft)+warm*(.29*streak+.2*edge+.28*brush);
            } else if(c.r>c.b){
                vec2 uv=abs(p.x)>.33 && p.y>.53 && p.y<3.14 ? p.yx : p.xy;
                float wood=texture2D(grainMap,uv*vec2(.92,2.04)).b;
                float shadow=smoothstep(.446,.51,length(face+vec2(.002,.014)));
                float trim=smoothstep(.0,.09,abs(p.y-3.13));
                outgoingLight*=(.70+.6*wood)*(.42+.58*shadow)*(.62+.38*trim);
            } else if(p.z<-.49){
                float gap=min(.294-abs(p.x),min(p.y-.567,2.291-p.y));
                outgoingLight*=.43+.76*smoothstep(.0,.24,gap);
            }
            #include <opaque_fragment>
        `);
    };
    return { geometry, grain, finish, angles };
}

export function GrandClock({ time }: { time: BayTime }) {
    const { geometry, grain, finish, angles } = useMemo(movement, []);
    const hour = useRef<Mesh>(null!), minute = useRef<Mesh>(null!), bob = useRef<Mesh>(null!);
    useEffect(() => () => {
        Object.values(geometry).forEach(g => g.dispose());
        grain.dispose();
        finish.dispose();
    }, [geometry, grain, finish]);
    useFrame(({ clock }) => {
        const hours = time.hours();
        angles.set(hours * Math.PI / 6, hours * 2 * Math.PI);
        hour.current.rotation.z = -angles.x;
        minute.current.rotation.z = -angles.y;
        // The pendulum stays continuous when the dial is scrubbed.
        bob.current.rotation.z = regulator.amplitude * Math.sin(clock.elapsedTime * Math.sqrt(9.81 / regulator.length));
    });
    return (
        <group position={[clockFace.x, clockFace.y - pivot.y, clockFace.z - pivot.z]}>
            <mesh name="ClockCase" geometry={geometry.body} material={finish} castShadow receiveShadow userData={clockHit} />
            <mesh ref={hour} geometry={geometry.hour} material={finish} userData={clockHit} position={[0, pivot.y, 0.061]} />
            <mesh ref={minute} geometry={geometry.minute} material={finish} userData={clockHit} position={[0, pivot.y, 0.076]} />
            <mesh ref={bob} geometry={geometry.bob} material={finish} userData={clockHit} position={[0, suspension, -0.122]} />
            <mesh geometry={geometry.glass} userData={clockHit} renderOrder={1}>
                <meshPhongMaterial color="#8eafbc" specular="#eedbaa" transparent opacity={0.107} depthWrite={false} />
            </mesh>
        </group>
    );
}
