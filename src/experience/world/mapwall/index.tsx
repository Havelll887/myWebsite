import { useEffect, useMemo } from 'react';
import { useLoader } from '@react-three/fiber';
import { type MeshLambertMaterial, SRGBColorSpace, TextureLoader } from 'three';
import { bindDaylight, metalShader, shadeLamps } from '../cabinLight';
import { timberShader } from '../Workshop';
import { buildMapWall } from './joinery';
import { mapWall } from './plan';

export { mapWall, mapAnchors } from './plan';

type Modify = MeshLambertMaterial['onBeforeCompile'];
const { frame, paper } = mapWall;

// Share the room's timber finish, with the shelf and lamp positions of this row.
const oakFinish: Modify = (shader, renderer) => {
    timberShader(shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        float under=1.-smoothstep(.0,.115,abs(q.y-.814));
        float setback=1.-smoothstep(-10.18,-9.69,q.z);
        if((q.x<3.34 || q.x>8.88) && q.y>.87){
            float ledge=q.y<1.369?1.338:q.y<1.962?1.931:q.y<2.489?2.458:3.007;
            outgoingLight*=1.-setback*(.36+.38*(1.-smoothstep(.0,.2,ledge-q.y)));
            float shelfBase=q.y<1.369?.88:q.y<1.962?1.4:q.y<2.489?1.993:2.52;
            outgoingLight*=.73+.27*smoothstep(.0,.074,abs(q.y-shelfBase));
            float spine=smoothstep(-9.77,-9.7,q.z);
            outgoingLight+=spine*diffuseColor.rgb*vec3(.18,.14,.084)*smoothstep(.0,.86,N.z);
        }
        if(q.z> -9.89 && (abs(q.x-3.637)<.16 || abs(q.x-9.19)<.148)){
            bool glaze=q.x<5.?q.y>1.1&&q.y<1.30:q.y>2.52&&q.y<2.718;
            if(glaze && pigment.g<max(pigment.r,pigment.b))
                outgoingLight+=vec3(.32,.26,.15)*pow(max(0.,dot(N,normalize(vec3(-.4,.17,.9)))),31.);
        }
        float beam=min(abs(q.x-2.125),abs(abs(q.x-6.105)-1.15));
        float depth=max(3.8-q.y,0.);
        float pictureBeam=pool(vec2(beam/(.62+.17*depth),depth*.68));
        outgoingLight+=diffuseColor.rgb*vec3(1.,.57,.23)*lampPower()*pictureBeam*.81;
        outgoingLight*=1.-.27*under;
        if(q.z< -10.27 && q.x>3.34){
            vec2 border=max(abs(q.xy-vec2(6.105,2.435))-vec2(2.4,1.065),0.);
            float contact=(1.-.56*pool(border*9.))*smoothstep(.92,1.33,q.y);
            float cone=pool(vec2(beam/(.52+.31*depth),depth*.94))*smoothstep(.0,.19,depth);
            vec3 linen=diffuseColor.rgb*mix(vec3(.15,.15,.23),vec3(.61,.65,.74),cabinDay);
            outgoingLight=contact*(linen+vec3(.68,.41,.145)*cone*lampPower());
        }
        #include <opaque_fragment>
        `
    );
};

// Paper catches two overlapping pools of light. No new shadow maps or per-frame work.
const chartFinish: Modify = (shader) => {
    bindDaylight(shader);
    shader.fragmentShader = shader.fragmentShader.replace(
        '#include <opaque_fragment>',
        `
        vec2 pt=vMapUv-vec2(.5);
        vec2 edge=(.5-abs(pt))*vec2(4.61,1.95);
        float lip=smoothstep(.0,.063,min(edge.x,edge.y));
        vec2 d=vec2((abs(pt.x)-.25)*5.1,(.5-pt.y)*1.57);
        float wash=exp2(-dot(d,d));
        vec3 night=vec3(.64,.49,.35)+wash*vec3(.85,.62,.27);
        outgoingLight*=mix(vec3(.91,.87,.81),night,lampPower())*(.48+.52*lip);
        #include <opaque_fragment>
        `
    );
};

// Sibling of GrandClock inside Studio's floor-corrected group.
export function MapWall({ withCompanion = false }: { withCompanion?: boolean }) {
    const chart = useLoader(TextureLoader, process.env.PUBLIC_URL + '/models/cabin-mapwall-chart.webp');
    chart.colorSpace = SRGBColorSpace;
    chart.anisotropy = 4;
    const parts = useMemo(() => buildMapWall(withCompanion), [withCompanion]);
    useEffect(() => () => Object.values(parts).forEach(geometry => geometry.dispose()), [parts]);

    return (
        <group name="CabinMapWall">
            <mesh geometry={parts.joinery} castShadow receiveShadow>
                <meshLambertMaterial vertexColors onBeforeCompile={oakFinish} />
            </mesh>
            <mesh geometry={parts.brass} receiveShadow>
                <meshPhongMaterial vertexColors specular="#d9a85c" shininess={43} onBeforeCompile={metalShader} />
            </mesh>
            <mesh geometry={parts.light}>
                <meshBasicMaterial vertexColors color={[1.64, 1.21, 0.68]} onBeforeCompile={shadeLamps} />
            </mesh>
            <mesh name="DawnBayChart" position={[frame.x, frame.y, paper.z]}>
                <planeGeometry args={[paper.width, paper.height]} />
                <meshBasicMaterial map={chart} onBeforeCompile={chartFinish} />
            </mesh>
        </group>
    );
}
