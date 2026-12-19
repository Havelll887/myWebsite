import { useEffect, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { BufferGeometry, DoubleSide, Float32BufferAttribute, Group, MathUtils, Mesh, MeshStandardMaterial,
    MeshBasicMaterial, QuadraticBezierCurve3, Shape, TubeGeometry, Vector3 } from 'three';
import { Batch } from './batch';
import { BayModel } from '../models';
import type { DriveSession } from '../player/Driver';
import { berth } from '../player/seaTrial';
import { pier } from './pier';
import { boatFinish } from './boatFinish';
import { dialOffset, needleAngle, plotter } from './plotter';

const pearl = '#f9f8ee', inlay = '#b8cdd0', teal = '#086779', ink = '#183343', pad = '#ffebcf';
// Loft one continuous V-hull through longitudinal sections, leaving a
// break in the raised gunwale at the transom. Bow points towards local -X.
function shell() {
    const b = new Batch();
    const stations = [
        [-2.8, 0.001], [-2.62, 0.38], [-2.34, 0.68], [-2, 0.91], [-1.5, 1.12],
        [-0.85, 1.22], [-0.15, 1.25], [1.9, 1.23], [2.5, 1.18], [2.74, 1.07], [2.8, 0.96],
    ];
    function strip(color: string, y1: number, w1: number, y2: number, w2: number, bowOnly = false) {
        const vertices: number[] = [];
        for (const side of [-1, 1]) {
            for (let i = 1; i < stations.length; i++) {
                const [a, u] = stations[i - 1], [c, v] = stations[i];
                if (bowOnly && c > -1.5) break;
                const p = [a, y1, side * u * w1], q = [a, y2, side * u * w2];
                const r = [c, y1, side * v * w1], s = [c, y2, side * v * w2];
                vertices.push(...p, ...q, ...r, ...r, ...q, ...s);
            }
        }
        const g = new BufferGeometry();
        g.setAttribute('position', new Float32BufferAttribute(vertices, 3));
        g.computeVertexNormals();
        b.add(g, color, [0, 0, 0], [1, 1, 1]);
        g.dispose();
    }
    strip(teal, -0.36, 0, -0.08, 0.8);
    strip(teal, -0.08, 0.8, 0.43, 0.985);
    strip(inlay, 0.43, 0.985, 0.46, 1);
    strip(pearl, 0.46, 1, 0.77, 1);
    strip(pearl, 0.77, 1, 0.77, 0.87);
    strip(pearl, 0.77, 0.87, 0.39, 0.87);
    strip('#d4e0e1', 0.4, 0.88, 0.4, 0);
    strip(pearl, 0.77, 0.87, 0.77, 0, true);
    b.box(teal, [2.765, 0.13, 0], [0.07, 0.5, 1.92]);
    b.box(pearl, [2.75, 0.37, 0], [0.1, 0.06, 1.92]);
    b.box(pearl, [-1.52, 0.58, 0], [0.055, 0.36, 1.95]);
    for (const s of [-1, 1]) {
        b.branch(inlay, [-2, 0.8, s * 0.66], [-1.78, 0.8, s * 0.74], 0.027, 1);
        b.ellipsoid(s < 0 ? '#7bffc1' : '#ff6449', [-2.33, 0.655, s * 0.69], [0.105, 0.034, 0.047]);
    }
    b.cushion(pad, [1.63, 0.65, -0.8], [0.99, 0.32, 0.52]);
    b.cushion(pad, [2.42, 0.65, 0], [0.55, 0.32, 1.92]);
    b.cushion(pad, [2.62, 0.83, 0], [0.15, 0.5, 1.92]);
    b.cushion(pad, [0.29, 0.876, -0.24], [0.14, 0.49, 0.66]);
    b.cushion(pearl, [-1.22, 0.774, -0.09], [0.54, 0.74, 1.53]);
    b.cushion(ink, [-1.1, 1.154, 0.02], [0.16, 0.36, 1.21]);
    return b.geometry();
}

let pending: Promise<Group> | undefined;
function requestBoat() {
    if (!pending) pending = new BayModel().loadAsync('bay-dayboat').then(({ scene }) => {
        for (const name of ['Bench', 'BenchBase', 'Wheel', 'Gate', 'Throttle', 'Chart']) {
            if (!scene.getObjectByName(name)) throw Error('Missing dayboat part ' + name);
        }
        scene.traverse(obj => {
            if (!(obj instanceof Mesh)) return;
            obj.userData.bayHit = 'dock';
            obj.castShadow = obj.receiveShadow = !obj.material.transparent;
            if (obj.material instanceof MeshStandardMaterial) {
                boatFinish(obj.material);
                obj.material.side = DoubleSide;
                if (obj.material.name === 'Visor') {
                    obj.material.opacity = .21;
                    obj.material.forceSinglePass = true;
                }
                obj.material.depthWrite = !obj.material.transparent;
            }
        });
        return scene;
    }).catch(error => {
        pending = undefined;
        throw error;
    });
    return pending;
}

function mooring(x: number, y: number, z: number, post: number) {
    const end = new Vector3(post - berth.x, 1.056, pier.south - .15 - berth.z);
    return new TubeGeometry(new QuadraticBezierCurve3(new Vector3(x, y, z),
        new Vector3((x + end.x) / 2, .76, (z + end.z) / 2), end), 10, .018, 6);
}

type BoatProps = { session: DriveSession; tier: number };

const hand = new Shape();
hand.moveTo(-.004, -.025);
hand.lineTo(.004, -.025);
hand.lineTo(.0015, .131);
hand.lineTo(-.0015, .131);
hand.closePath();

function Cockpit({ scene, session, tier }: BoatProps & { scene: Group }) {
    const { ray } = session;
    const needle = useRef<Group>(null!);
    const face = useRef<MeshBasicMaterial>(null!);
    const lines = useRef<Group>(null!);
    const ropes = useMemo(() => [mooring(-1.94, .877, -.719, pier.end + .15),
        mooring(1.42, .86, -1.156, pier.join - .15)], []);
    const { hull, bench, base, gate, wheel, lever, chart, display } = useMemo(() => {
        const hull = scene.clone();
        const part = (id: string) => hull.getObjectByName(id)!;
        return { hull, bench: part('Bench'), base: part('BenchBase'), gate: part('Gate'), wheel: part('Wheel'),
            lever: part('Throttle'), chart: part('Chart'), display: plotter() };
    }, [scene]);
    const next = useRef(0);
    useEffect(() => {
        ray.boatAsset = 'ready';
        return () => display.map.dispose();
    }, [ray, display]);
    useFrame(({ clock }) => {
        const state = ray.trial;
        // Lift over the adjacent backrest before retracting the hinge.
        const lift = MathUtils.smoothstep(state.fold, 0, .54);
        base.position.y = .482 - .18 * MathUtils.smoothstep(state.fold, 0, .27);
        bench.position.set(2.65, .72 + .39 * lift, -.32 - .31 * MathUtils.smoothstep(state.fold, .55, 1));
        lines.current.visible = state.lines > .001;
        lines.current.children.forEach((rope, i) => {
            rope.scale.setScalar(state.lines);
            rope.position.copy(ropes[i].parameters.path.getPoint(0)).multiplyScalar(1 - state.lines);
        });
        bench.rotation.x = -Math.PI / 2 * state.fold;
        gate.position.y = .41 - .313 * state.gate;
        wheel.rotation.x = state.wheel;
        lever.rotation.z = .58 * state.thrust;
        needle.current.rotation.z = needleAngle(state.knots, state.poweredFor, session.reduced);
        face.current.color.setScalar(.13 + .87 * MathUtils.smoothstep(state.grip, .28, .97));
        if (clock.elapsedTime >= next.current) {
            const speed = state.knots.toFixed(1);
            display.update(state, speed);
            session.onBoatSpeed?.(speed);
            next.current = clock.elapsedTime + (tier ? .13 : .25);
        }
    });
    return <>
        <primitive object={hull} />
        <group ref={lines}>
            {ropes.map((geometry, i) => <mesh key={i} geometry={geometry}>
                <meshLambertMaterial color="#506372" />
            </mesh>)}
        </group>
        <group position={chart.position} quaternion={chart.quaternion}>
            <group rotation-y={Math.PI / 2}>
                <mesh userData={{ bayHit: 'dock' }}>
                    <planeGeometry args={[1.152, .32]} />
                    <meshBasicMaterial ref={face} map={display.map} toneMapped={false} />
                </mesh>
                <group ref={needle} position={[dialOffset, 0, .002]}>
                    <mesh>
                        <shapeGeometry args={[hand]} />
                        <meshBasicMaterial color="#ff7c33" />
                    </mesh>
                    <mesh position-z={.001}>
                        <circleGeometry args={[.015, 32]} />
                        <meshBasicMaterial color="#fcd196" />
                    </mesh>
                    <mesh position-z={.002}>
                        <circleGeometry args={[.01, 32]} />
                        <meshBasicMaterial color="#132535" />
                    </mesh>
                </group>
            </group>
        </group>
    </>;
}

export function Dayboat({ session, tier }: BoatProps) {
    const { ray } = session;
    const hull = useMemo(shell, []);
    const boat = useRef<Group>(null!);
    const [scene, setScene] = useState<Group>();
    const [near, setNear] = useState(false);
    const loading = useRef(false);
    const mounted = useRef(true);
    useEffect(() => {
        mounted.current = true;
        return () => { mounted.current = false; hull.dispose(); };
    }, [hull]);
    useFrame(() => {
        const state = ray.trial;
        boat.current.position.set(state.boat.x, state.heave, state.boat.z);
        boat.current.rotation.set(state.roll, state.boat.yaw, state.pitch, 'YXZ');
        const distance = Math.hypot(ray.x - berth.x, ray.z - berth.z);
        const close = state.active || distance < (near ? 21 : 15);
        if (close !== near) setNear(close);
        if (close && !scene && !loading.current && ray.boatAsset === 'loading') {
            loading.current = true;
            requestBoat().then(result => {
                if (mounted.current) setScene(result);
            }, () => {
                loading.current = false;
                if (mounted.current) ray.boatAsset = 'retry';
            });
        }
    });
    return (
        <group ref={boat} position={[berth.x, 0, berth.z]}>
            {near && scene ? <Cockpit scene={scene} session={session} tier={tier} /> : <>
                <mesh geometry={hull} castShadow receiveShadow userData={{ bayHit: 'dock' }}>
                    <meshPhongMaterial vertexColors side={DoubleSide} shininess={46} />
                </mesh>
                <mesh position={[-1.46, 1.135, -0.03]} rotation-z={-0.22}>
                    <boxGeometry args={[0.024, 0.66, 1.76]} />
                    <meshPhongMaterial transparent color="#92dcef" opacity={0.3} depthWrite={false} />
                </mesh>
            </>}
        </group>
    );
}
