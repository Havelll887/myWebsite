import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useFrame, useLoader } from '@react-three/fiber';
import { BufferGeometry, Float32BufferAttribute, MathUtils, Mesh, MeshStandardMaterial, RingGeometry } from 'three';
import type { BaySound } from '../sound';
import { BayModel } from '../models';
import type { DriveSession } from '../player/Driver';
import { studio } from './land';
import { archivePlan, layout, reading } from './studioPlan';
import { cabinDaylight } from './bayTime';
import { dioramaSteps, type createDiorama } from './diorama';
import { dioramaPlan } from './diorama/plan';
import { createDioramaMarkers } from './diorama/markers';
import { useFurnishedModel } from './furnitureFinish';
import { RoomPart, useRoomBuild } from './RoomPart';

// Shallow contact falloff, independent of the moving sun. One draw for all
// the new pieces, without shading the open stretches of floor between them.
function furnitureContacts() {
    const positions: number[] = [], offsets: number[] = [], shapes: number[] = [];
    function patch(x: number, z: number, rx: number, rz: number, blur: number, opacity: number, angle = 0) {
        const c = Math.cos(angle), s = Math.sin(angle);
        for (const [i, j] of [[-1, -1], [-1, 1], [1, 1], [-1, -1], [1, 1], [1, -1]]) {
            const u = i * (rx + blur), v = j * (rz + blur);
            positions.push(x + c * u + s * v, layout.level + .003, z + c * v - s * u);
            offsets.push(u, v);
            shapes.push(rx, rz, blur, opacity);
        }
    }
    const { center, halfWidth, halfDepth } = dioramaPlan;
    patch(center[0], center[2], halfWidth - .34, halfDepth - .34, .58, .39);
    patch(center[0], center[2], halfWidth - .36, halfDepth - .36, .16, .61);
    patch(6.08, -9.97, 5.13, .28, .36, .57);
    patch(-2.85, -7.1, .34, .39, .34, .54);
    patch(-.4, -9.59, .42, .31, .36, .54);
    patch(-1.63, -7.91, .08, .08, .52, .45);
    patch(-1.96, 2.61, 1.02, .3, .49, .29, -.08);
    patch(-2.78, 2.68, .29, .33, .23, .56, -.08);
    patch(.17, 2.65, .49, .31, .41, .49, .34);
    for (const { x, z, rx, rz } of Object.values(reading)) patch(x, z, rx - .12, rz - .1, .35, .5);
    patch(15.79, 1.06, 1.43, .96, .52, .67);
    patch(15.81, -2.61, 2.34, .22, .28, .57);
    patch(archivePlan.x, archivePlan.z, 1.14, .25, .25, .62);
    patch(9.4, 4.855, 1.07, .18, .35, .57);
    patch(-5.98, -6.90, .42, .33, .48, .45);
    patch(-6.13, -9.01, .42, .33, .48, .45);
    patch(-6.66, -6.24, .04, .04, .27, .61);
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new Float32BufferAttribute(positions, 3));
    geometry.setAttribute('uv', new Float32BufferAttribute(offsets, 2));
    geometry.setAttribute('footprint', new Float32BufferAttribute(shapes, 4));
    return geometry;
}

// The wall gets the second interval, between decor and capture.
const pieces = ['desk', 'decor', null, 'capture'];
type Props = { session: Pick<DriveSession, 'ray' | 'paused' | 'reduced'>; english: boolean };

function Furniture({ name, sound, session }: { name: string; sound: BaySound; session: Props['session'] }) {
    const { scene } = useLoader(BayModel, 'cabin-' + name);
    const root = useFurnishedModel(scene);
    const disk = useMemo(() => root.getObjectByName('FrontWindowVinyl'), [root]);
    const label = useMemo(() => disk && new Mesh(new RingGeometry(.006, .034, 32),
        new MeshStandardMaterial({ roughness: .67 })), [disk]);
    const previous = useRef(sound.music.record);
    const swap = useRef(1);
    useFrame((_, dt) => {
        if (!disk || !label) return;
        const { record, playing } = sound.music;
        if (record !== previous.current) {
            swap.current = 0;
            previous.current = record;
        }
        swap.current = session.reduced ? 1 : Math.min(1, swap.current + dt*1.65);
        const t = swap.current;
        disk.position.y = .87 + .136*Math.sin(Math.PI*t);
        if (t >= .5) label.material.color.set({ bay: '#c76038', prelude: '#38897e', joy: '#edb64c' }[record]);
        if (!session.reduced && playing && !sound.muted && !sound.screening) disk.rotation.y -= dt*3.49;
    });
    useLayoutEffect(() => {
        if (!disk || !label) return;
        label.rotation.x = -Math.PI/2;
        label.position.y = .01;
        disk.add(label);
        return () => {
            disk.remove(label);
            label.material.dispose();
            label.geometry.dispose();
        };
    }, [disk, label]);
    return <primitive object={root} dispose={null} />;
}

function City({ session, english, city }: Props & { city: ReturnType<typeof createDiorama> }) {
    const markers = useRef<ReturnType<typeof createDioramaMarkers> | null>(null);
    const elapsed = useRef(0);
    useLayoutEffect(() => {
        const layer = createDioramaMarkers(city, english);
        markers.current = layer;
        return () => {
            markers.current = null;
            layer.dispose();
        };
    }, [city, english]);
    useEffect(() => () => city.dispose(), [city]);
    useFrame(({ camera }, dt) => {
        const u = session.ray.x - studio.x, v = session.ray.z - studio.z;
        const { center, halfWidth, halfDepth } = dioramaPlan;
        const distance = Math.hypot(Math.max(0, Math.abs(u - center[0]) - halfWidth),
            Math.max(0, Math.abs(v - center[2]) - halfDepth));
        if (!session.paused && distance < 16) {
            elapsed.current += Math.min(dt, .1);
            city.update(elapsed.current, cabinDaylight.value);
        }
        const nearby = !session.paused && !session.ray.near &&
            u > layout.west && u < layout.study && v > layout.back && v < layout.front;
        markers.current?.update(camera, nearby ? 1 - MathUtils.smoothstep(distance, 3, 4.25) : 0);
    });
    return <primitive object={city.root} dispose={null} />;
}

export function CabinFittings({ stage, sound, ...props }: Props & { stage: number; sound: BaySound }) {
    const contacts = useMemo(furnitureContacts, []);
    useEffect(() => () => contacts.dispose(), [contacts]);
    const [approaching, setApproaching] = useState(false);
    const city = useRoomBuild(approaching ? dioramaSteps : null);
    useFrame(() => {
        if (approaching) return;
        const { x, z } = props.session.ray;
        // Build the animated miniature once, on the approach from any of the three doors.
        if (Math.hypot(x - studio.x - dioramaPlan.center[0], z - studio.z - dioramaPlan.center[2]) < 24) setApproaching(true);
    });
    return (
        <>
            {pieces.slice(0, stage + 1).map(name => name && (
                <RoomPart key={name}>
                    <Furniture name={name} sound={sound} session={props.session} />
                </RoomPart>
            ))}
            {city && <RoomPart><City {...props} city={city} /></RoomPart>}
            <mesh geometry={contacts}>
                <shaderMaterial transparent depthWrite={false}
                    vertexShader={`
                        attribute vec4 footprint;
                        varying vec4 shape;
                        varying vec2 edge;
                        void main(){
                            shape=footprint;
                            edge=uv;
                            gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
                        }
                    `}
                    fragmentShader={`
                        varying vec4 shape;
                        varying vec2 edge;
                        void main(){
                            float d=length(max(abs(edge)-shape.xy,0.))/shape.z;
                            gl_FragColor=vec4(.051,.021,.029,shape.w*(1.-smoothstep(.0,1.,d)));
                        }
                    `}
                />
            </mesh>
        </>
    );
}
