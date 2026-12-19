import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { InstancedBufferAttribute, InstancedMesh, Object3D, PlaneGeometry, Vector3 } from 'three';
import { ground, smooth } from '../world/land';
import { footprintLimit, type Footfalls } from './footfalls';
import type { Companion } from './motion';
import { waterLevel } from '../world/tide';

// One instanced draw for the whole trail. SDF toe and heel, with a raised
// edge and three tread bars that catch the light on the wet shelf.
const sole = `
varying vec2 uvSole;
varying vec2 imprint;
void main() {
    vec2 p=(uvSole-.5)*2.;
    float toe=length((p-vec2(0.,.28))/vec2(.77,.61));
    float heel=length((p+vec2(0.,.49))/vec2(.65,.38));
    float d=min(toe,heel);
    float mark=1.-smoothstep(.81,1.07,d);
    float rim=smoothstep(.72,.98,d)*(1.-smoothstep(.98,1.18,d));
    float tread=smoothstep(.38,.7,cos(21.*p.y+1.8*abs(p.x)));
    float wet=imprint.y;
    vec3 tint=mix(vec3(.33,.145,.068),vec3(.11,.091,.067),wet);
    tint+=rim*vec3(.78,.72,.55)+tread*wet*vec3(.21,.32,.47);
    float alpha=imprint.x*(mark*(.47+.21*wet-.145*tread)+.34*rim);
    gl_FragColor=vec4(tint,alpha);
    #include <colorspace_fragment>
}`;

export function Footprints({ trail, ray }: { trail: Footfalls; ray: Companion }) {
    const prints = useRef<InstancedMesh>(null!), dust = useRef<InstancedMesh>(null!);
    const plane = useMemo(() => {
        const g = new PlaneGeometry(0.29, 0.46);
        g.setAttribute('state', new InstancedBufferAttribute(new Float32Array(footprintLimit * 2), 2));
        return g;
    }, []);
    const frame = useMemo(() => new Object3D(), []);
    const up = useMemo(() => new Vector3(0, 1, 0), []);
    const normal = useMemo(() => new Vector3(), []);
    const spray = useRef<InstancedMesh>(null!);
    const drops = useMemo(() => Array.from({ length: 18 }, () => ({
        born: -Infinity, x: 0, z: 0, y: 0, vx: 0, vy: 0, vz: 0,
    })), []);
    useFrame((_, dt) => {
        const t = ray.swim.time;
        trail.update(t, dt);
        let count = 0, grains = 0;
        for (const p of trail.prints) {
            const age = t - p.born;
            if (age > 13 || p.wash >= 1) continue;
            if (p.deck) normal.set(0, 1, 0);
            else normal.set(ground(p.x - 0.12, p.z) - ground(p.x + 0.12, p.z), 0.24,
                ground(p.x, p.z - 0.12) - ground(p.x, p.z + 0.12)).normalize();
            frame.position.set(p.x, p.y + 0.013, p.z);
            frame.quaternion.setFromUnitVectors(up, normal);
            frame.rotateY(p.yaw);
            frame.rotateX(-Math.PI / 2);
            frame.scale.setScalar(1);
            frame.updateMatrix();
            plane.attributes.state.setXY(count, (1 - (p.deck ? smooth(age, 1, 4) : smooth(age, 7, 13))) * (1 - p.wash), +p.wet);
            prints.current.setMatrixAt(count++, frame.matrix);
            // A short kick of sand as the planted foot pushes off.
            const time = age - 0.105;
            if (p.wet || time < 0 || time > 0.31) continue;
            for (let i = 0; i < 6; i++) {
                const yaw = p.yaw + (i - 2.5) * 0.38;
                const h = time * (1.52 - i * 0.115 - 4.9 * time);
                if (h <= 0) continue;
                const d = 0.11 + time * (0.5 + i * 0.08);
                frame.position.set(p.x + d * Math.sin(yaw), p.y + h, p.z + d * Math.cos(yaw));
                frame.scale.setScalar((0.018 + 0.006 * (i % 3)) * (1 - time / 0.31));
                frame.updateMatrix();
                dust.current.setMatrixAt(grains++, frame.matrix);
            }
        }
        prints.current.count = count;
        dust.current.count = grains;
        if (count) {
            prints.current.instanceMatrix.needsUpdate = true;
            plane.attributes.state.needsUpdate = true;
        }
        if (grains) dust.current.instanceMatrix.needsUpdate = true;
        const w = ray.swim;
        const stroke = w.afloat && w.effort > .26;
        const drip = w.wet > 3.1 && (!w.active || (!w.descending && w.progress > .57));
        const wade = w.active && !w.afloat && !w.climbing && ray.speed > .2;
        let visible = 0;
        for (let i = 0; i < drops.length; i++) {
            const d = drops[i];
            if (w.reduced || !w.wet || ray.trial.active) { d.born = -Infinity; continue; }
            const side = i % 2 ? 1 : -1;
            const seed = (i * .618) % 1;
            // Spawn on the hand sweep, boot lift or release from the hem.
            // Once released, each drop follows its own world-space arc.
            const emit = stroke ? w.stroke > .13 + seed * .22 && w.stroke < .24 + seed * .22 :
                drip ? i < 6 && (t + seed) % .72 < .11 :
                wade && i < 10 && ray.gait.support === side && ray.gait.steps % 1 < .22;
            if (emit && t - d.born > .39) {
                const c = Math.cos(ray.yaw), s = Math.sin(ray.yaw);
                const along = stroke ? .48 - .24 * seed : drip ? -.18 : .16;
                const across = side * (stroke ? .37 + .22 * seed : .23);
                d.born = t;
                d.x = ray.x - s * along - c * across;
                d.z = ray.z - c * along + s * across;
                d.y = drip ? ray.y + .54 : waterLevel(d.x, d.z, t);
                d.vx = drip ? 0 : .51 * (s - c * side);
                d.vz = drip ? 0 : .51 * (c + s * side);
                d.vy = drip ? -.45 : (stroke ? 1.05 : .68) + seed * .81;
            }
            const age = t - d.born;
            if (age > .38) continue;
            const h = d.y + age * (d.vy - 4.9 * age);
            if (h < (drip ? ray.y : d.y)) continue;
            frame.position.set(d.x + d.vx * age, h, d.z + d.vz * age);
            frame.scale.setScalar((.012 + seed * .017) * (1 - age / .39));
            frame.updateMatrix();
            spray.current.setMatrixAt(visible++, frame.matrix);
        }
        spray.current.count = visible;
        if (visible) spray.current.instanceMatrix.needsUpdate = true;
    });
    return <>
        <instancedMesh ref={spray} args={[undefined, undefined, drops.length]} frustumCulled={false}>
            <icosahedronGeometry args={[1, 0]} />
            <meshBasicMaterial color="#dcfbff" />
        </instancedMesh>
        <instancedMesh ref={prints} args={[plane, undefined, footprintLimit]} frustumCulled={false}>
            <shaderMaterial transparent depthWrite={false} fragmentShader={sole} vertexShader={`
                attribute vec2 state;
                varying vec2 uvSole;
                varying vec2 imprint;
                void main() {
                    uvSole=uv;
                    imprint=state;
                    gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
                }`} />
        </instancedMesh>
        <instancedMesh ref={dust} args={[undefined, undefined, footprintLimit * 6]} frustumCulled={false}>
            <icosahedronGeometry args={[1, 0]} />
            <meshLambertMaterial color="#f2ca8a" />
        </instancedMesh>
    </>;
}
