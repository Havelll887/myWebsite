import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { CanvasTexture, Mesh, MeshPhongMaterial, SRGBColorSpace, Vector2 } from 'three';
import { type BayTime, cabinDaylight } from './bayTime';
import { clockFace } from './clockPlan';
import { clockCase, pivot, suspension } from './clockCase';
import { surfaceMap } from './surfaceMap';

const clockHit = { bayHit: 'clock' };

// Paint the two halves once. Only the UV transform changes as the day advances.
function skyWheel() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 512;
    const c = canvas.getContext('2d')!;
    c.translate(256, 256);
    const sky = c.createLinearGradient(0, -190, 0, 160);
    sky.addColorStop(0, '#266986');
    sky.addColorStop(0.34, '#67acb6');
    sky.addColorStop(0.54, '#efaa65');
    sky.addColorStop(0.55, '#293c63');
    sky.addColorStop(1, '#0f203b');
    c.fillStyle = sky;
    c.fillRect(-256, -256, 512, 512);
    const tau = Math.PI * 2;
    c.fillStyle = '#ffe59c';
    for (let i = 1; i <= 50; i++) {
        const x = (i * 137) % 450 - 225, y = 23 + (i * i * 7) % 163;
        if (Math.hypot(x, y - 94) < 46) continue;
        const s = i % 5 ? 1.8 : 4;
        c.beginPath();
        c.moveTo(x, y - s * 1.5);
        c.lineTo(x + s, y);
        c.lineTo(x, y + s * 1.5);
        c.lineTo(x - s, y);
        c.fill();
    }
    c.beginPath();
    c.arc(0, 94, 32, 0, tau);
    c.arc(13, 84, 30, 0, tau);
    c.save();
    c.clip('evenodd');
    c.beginPath();
    c.arc(0, 94, 32, 0, tau);
    c.fill();
    c.restore();
    c.translate(0, -94);
    for (let i = 0; i < 24; i++) {
        c.rotate(tau / 24);
        c.beginPath();
        c.moveTo(-3, -38);
        c.lineTo(0, i % 2 ? -53 : -71);
        c.lineTo(3, -38);
        c.fill();
    }
    const sun = c.createRadialGradient(-8, -9, 1, 0, 0, 35);
    sun.addColorStop(0, '#fffde3');
    sun.addColorStop(0.64, '#ffdb5c');
    sun.addColorStop(1, '#f59636');
    c.fillStyle = sun;
    c.beginPath();
    c.arc(0, 0, 34, 0, tau);
    c.fill();
    const map = new CanvasTexture(canvas);
    map.colorSpace = SRGBColorSpace;
    map.center.set(0.5, 0.5);
    map.anisotropy = 4;
    return map;
}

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
            vec2 face=p.xy-vec2(0.,${pivot.y});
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
                vec2 radial=p.y<-.6 ? p.xy+vec2(0.,.895) : face;
                float sheen=dot(normalize(radial+vec2(.0001)),vec2(.84,.54));
                float brush=pow(abs(sheen),6.);
                outgoingLight*=.75+.25*brush+.10*sheen;
                outgoingLight+=c*(.17+.31*soft)+warm*(.29*streak+.2*edge+.28*brush);
            } else if(c.r>c.b){
                vec2 uv=abs(p.x)>.45 && p.y>.2 && p.y<2.54 ? p.yx : p.xy;
                float wood=texture2D(grainMap,uv*vec2(.92,2.04)).b;
                float shadow=smoothstep(.446,.51,length(face+vec2(.002,.014)));
                float trim=smoothstep(.0,.09,abs(p.y-2.50));
                outgoingLight*=(.70+.6*wood)*(.42+.58*shadow)*(.62+.38*trim);
            } else if(p.z<-.49){
                float gap=min(.397-abs(p.x),min(p.y-.265,1.545-p.y));
                outgoingLight*=.43+.76*smoothstep(.0,.24,gap);
            }
            #include <opaque_fragment>
        `);
    };
    return { geometry, grain, finish, angles, wheel: skyWheel() };
}

export function GrandClock({ time }: { time: BayTime }) {
    const { geometry, grain, finish, angles, wheel } = useMemo(movement, []);
    const hour = useRef<Mesh>(null!), minute = useRef<Mesh>(null!), bob = useRef<Mesh>(null!);
    useEffect(() => () => {
        Object.values(geometry).forEach(g => g.dispose());
        wheel.dispose();
        grain.dispose();
        finish.dispose();
    }, [geometry, grain, finish, wheel]);
    useFrame(({ clock }) => {
        const hours = time.hours();
        wheel.rotation = (hours - 12) * Math.PI / 12;
        angles.set(hours * Math.PI / 6, hours * 2 * Math.PI);
        hour.current.rotation.z = -angles.x;
        minute.current.rotation.z = -angles.y;
        // The pendulum stays continuous when the dial is scrubbed.
        bob.current.rotation.z = 0.136 * Math.sin(clock.elapsedTime * Math.sqrt(9.81 / 0.895));
    });
    return (
        <group position={[clockFace.x, clockFace.y - pivot.y, clockFace.z - pivot.z]}>
            <mesh name="ClockCase" geometry={geometry.body} material={finish} castShadow receiveShadow userData={clockHit} />
            <mesh geometry={geometry.sky} userData={clockHit}>
                <meshBasicMaterial map={wheel} />
            </mesh>
            <mesh ref={hour} geometry={geometry.hour} material={finish} userData={clockHit} position={[0, pivot.y, 0.061]} />
            <mesh ref={minute} geometry={geometry.minute} material={finish} userData={clockHit} position={[0, pivot.y, 0.076]} />
            <mesh ref={bob} geometry={geometry.bob} material={finish} userData={clockHit} position={[0, suspension, -0.122]} />
            <mesh geometry={geometry.glass} userData={clockHit} renderOrder={1}>
                <meshPhongMaterial color="#8eafbc" specular="#eedbaa" transparent opacity={0.107} depthWrite={false} />
            </mesh>
        </group>
    );
}
