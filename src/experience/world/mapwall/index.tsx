import { useCallback, useEffect, useMemo } from 'react';
import { useLoader } from '@react-three/fiber';
import { ImageBitmapLoader, Loader, type MeshLambertMaterial, SRGBColorSpace, Texture, TextureLoader } from 'three';
import { bindDaylight } from '../cabinLight';
import { lampHeight, lampOffset, metalFinish, opalFinish } from './lights';
import { timberShader } from '../Workshop';
import { mapWallSteps } from './joinery';
import { studioPrints } from './study';
import { RoomPart, useRoomBuild } from '../RoomPart';
import { retry } from '../../retry';
import { articleShelf } from './articles';
import { mapWall } from './plan';

export { articleBooks } from './articles';
export { mapWall, mapAnchors } from './plan';

type Modify = MeshLambertMaterial['onBeforeCompile'];
const { frame, paper } = mapWall;

// Carry a single material tag in the same batch as the existing timber.
const oakFinish: Modify = (shader, renderer) => {
    timberShader(shader, renderer);
    shader.vertexShader = 'attribute float surfaceKind; varying float stock;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\nstock=surfaceKind;'
    );
    shader.fragmentShader = 'varying float stock;\n' + shader.fragmentShader.replace(
        '#include <map_fragment>', 'if(stock>3.5){\n#include <map_fragment>\n}'
    ).replace(
        '#include <normal_fragment_maps>',
        `
        if(stock<1.5){
            vec2 board=stock>.5?uv.yx:uv;
            float figure=grain(board*vec2(1.97,4.16));
            board.y+=.061*(figure-.5);
            detail=texture2D(finish,board*vec2(.48,1.24));
            float rings=.96+.39*(detail.b-.5)+.26*(figure-.5);
            diffuseColor.rgb=pigment*vec3(1.,.94,.91)*rings;
        }else{
            timber=0.;
            diffuseColor.rgb=pigment;
        }
        #include <normal_fragment_maps>
        `
    ).replace(
        '#include <opaque_fragment>',
        `
        float beam=min(abs(q.x-${mapWall.bookcase}),abs(abs(q.x-${frame.x})-${lampOffset}));
        float drop=${lampHeight}-q.y;
        float depth=max(drop,0.);
        float lightCone=pool(vec2(beam/(.236+.92*depth),depth*.78))*smoothstep(-.054,.11,drop);
        vec3 honey=vec3(1.,.57,.23)*lampPower();

        if(q.x>12.95){
            float contact=min(abs(q.y-1.453),abs(q.y-2.104));
            outgoingLight*=.76+.24*smoothstep(.0,.055,contact);
            outgoingLight+=pigment*vec3(.14,.084,.046)*lampPower();
        }else if(stock<2.5 && stock>1.5){
            // Woven linen behind the map. A narrow shadow sits just under
            // the frame, while a broad wash falls on either side of it.
            vec2 border=max(abs(q.xy-vec2(${frame.x},${frame.y}+.014))-vec2(2.4,1.065),0.);
            float contact=(1.-.64*pool(border*9.))*smoothstep(.97,1.38,q.y);
            float rail=min(4.065-q.y,2.705-abs(q.x-${frame.x}));
            contact*=.62+.38*smoothstep(.0,.135,rail);
            float mount=length(vec2(beam,q.y-3.939));
            contact*=.57+.43*smoothstep(.086,.158,mount);
            float weave=.93+.2*(yarn-.5)+.12*grain(uv*27.);
            vec3 linen=pigment*mix(vec3(.128,.16,.21),vec3(.6,.65,.72),cabinDay);
            outgoingLight=contact*weave*(linen+honey*lightCone*.93);
        }else{
            float under=1.-smoothstep(.0,.115,abs(q.y-.814));
            if((q.x<3.34 || q.x>8.88) && q.y>.87){
                float ledge=q.y<1.369?1.338:q.y<1.962?1.931:q.y<2.489?2.458:3.007;
                float shelfBase=q.y<1.369?.88:q.y<1.962?1.4:q.y<2.489?1.993:2.52;
                float divider=q.x<3.34?abs(abs(q.x-2.125)-.581):abs(q.x-9.47);
                float inset=1.-smoothstep(-10.14,-9.675,q.z);
                float cavity=min(.546-divider,ledge-q.y);
                outgoingLight*=1.-inset*(.31+.48*(1.-smoothstep(.0,.18,cavity)));
                outgoingLight*=.63+.37*smoothstep(.0,.084,abs(q.y-shelfBase));
                if(stock>2.5){
                    // A soft, vertical glint on the high points of curved spines.
                    float spine=smoothstep(-9.78,-9.704,q.z);
                    float gleam=pow(max(0.,dot(N,normalize(vec3(-.32,.035,1.)))),13.);
                    outgoingLight*=.94+.12*yarn;
                    outgoingLight+=spine*(pigment*.16+vec3(.023,.014,.007)*gleam)*(.38+.62*cabinDay);
                }
            }
            if(stock<1.5){
                float rolled=smoothstep(.15,.81,N.y)*smoothstep(.13,.75,N.z);
                outgoingLight+=vec3(.129,.063,.025)*rolled*(.39+.61*cabinDay);
                if(q.y<1.1){
                    float shade=min(abs(q.y-.817),abs(q.y-1.04));
                    outgoingLight*=.71+.29*smoothstep(.0,.047,shade);
                }
                if(q.y>1.095 && q.y<1.102 && N.y>.85){
                    // Contact patches stop the jar, journals and tubes floating above the top.
                    vec2 a=(q.xz-vec2(3.637,-9.918))*vec2(8.,8.);
                    vec2 b=max(abs(q.xz-vec2(4.184,-9.872))-vec2(.214,.131),0.);
                    vec2 c=max(abs(q.xz-vec2(7.601,-9.874))-vec2(.214,.131),0.);
                    vec2 d=max(abs(q.xz-vec2(8.32,-9.906))-vec2(.39,.073),0.);
                    outgoingLight*=1.-.59*max(max(pool(a),pool(b*15.)),max(pool(c*15.),pool(d*15.)));
                }
            }
            if(stock>3.5 && stock<4.5){
                float foil=smoothstep(.32,.85,pigment.r);
                float roll=pow(max(0.,dot(N,normalize(vec3(.37,.1,1.)))),5.);
                outgoingLight+=vec3(.42,.25,.077)*foil*(.23+.77*roll)*(.43+.57*cabinDay);
                if(q.x>8.9 && q.y>2.0)
                    outgoingLight*=1.-.48*pool((q.xy-vec2(9.18,2.45))*vec2(5.8,3.3));
            }
            if(stock>5.5 && stock<6.5){
                float rim=pow(max(0.,dot(N,normalize(vec3(-.43,.49,.84)))),18.);
                float sky=clamp(.56+.38*N.y-.19*N.x,.15,1.);
                outgoingLight=outgoingLight*.73+(.34+.66*cabinDay)*
                    (pigment*vec3(.89,1.,.63)*(.28+.91*sky)+vec3(.057,.069,.025)*rim);
            }
            if(stock<3.5 && q.z> -9.89 && (abs(q.x-3.637)<.16 || abs(q.x-9.19)<.148)){
                bool glaze=q.x<5.?q.y>1.1&&q.y<1.30:q.y>2.52&&q.y<2.718;
                if(glaze)
                    outgoingLight+=vec3(.32,.26,.15)*pow(max(0.,dot(N,normalize(vec3(-.4,.17,.9)))),31.);
            }
            outgoingLight+=diffuseColor.rgb*honey*lightCone*.84;
            outgoingLight*=1.-.24*under;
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
        float drop=${lampHeight}-${frame.y}-pt.y*${paper.height};
        float offset=abs(pt.x)*${paper.width}-${lampOffset};
        vec2 d=vec2(offset/(.38+drop*.57),.73*drop);
        float wash=exp2(-dot(d,d));
        vec3 night=vec3(.56,.45,.34)+wash*vec3(1.11,.81,.41);
        outgoingLight*=mix(vec3(.91,.87,.81),night,lampPower())*(.48+.52*lip);
        #include <opaque_fragment>
        `
    );
};

// Decode the large prints from blobs off the main thread. ImageBitmap needs
// the Y flip at decode time, before WebGL uploads the pixels.
class WallPrint extends Loader<Texture> {
    load(url: string, loaded: (map: Texture) => void, progress?: (e: ProgressEvent) => void, error?: (e: unknown) => void) {
        const fallback = () => retry(() => new TextureLoader(this.manager).loadAsync(url, progress), [900])
            .then(loaded, error);
        if (typeof createImageBitmap === 'undefined') {
            fallback();
            return;
        }
        new ImageBitmapLoader(this.manager)
            .setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none' })
            .load(url, bitmap => {
                const texture = new Texture(bitmap);
                texture.flipY = false;
                texture.needsUpdate = true;
                loaded(texture);
            }, progress, fallback);
    }
}

function Prints() {
    const { geometry, texture } = useMemo(studioPrints, []);
    useEffect(() => () => texture.dispose(), [texture]);
    return <mesh geometry={geometry}>
        <meshStandardMaterial map={texture} emissiveMap={texture} emissive="#796d5d" roughness={.86} />
    </mesh>;
}

// Sibling of GrandClock inside Studio's floor-corrected group.
export function MapWall({ withCompanion = false }: { withCompanion?: boolean }) {
    const [chart, atlas] = useLoader(WallPrint, [
        process.env.PUBLIC_URL + '/models/cabin-mapwall-chart.webp',
        process.env.PUBLIC_URL + '/models/cabin-mapwall-shelf.webp',
    ]);
    for (const texture of [chart, atlas]) {
        texture.colorSpace = SRGBColorSpace;
        texture.anisotropy = 4;
    }
    const build = useCallback(() => mapWallSteps(withCompanion), [withCompanion]);
    const parts = useRoomBuild(build);
    useEffect(() => () => {
        if (parts) Object.values(parts).forEach(geometry => geometry.dispose());
    }, [parts]);
    if (!parts) return null;

    return (
        <RoomPart>
            <group name="CabinMapWall">
                {withCompanion && <Prints />}
                <mesh position={[articleShelf.x, articleShelf.y, articleShelf.z]} userData={{ bayHit: 'articles' }}>
                    <boxGeometry args={[...articleShelf.hitSize]} />
                    <meshBasicMaterial visible={false} />
                </mesh>
                <mesh geometry={parts.joinery} castShadow receiveShadow>
                    <meshLambertMaterial vertexColors map={atlas} onBeforeCompile={oakFinish} />
                </mesh>
                <mesh geometry={parts.brass} receiveShadow>
                    <meshPhongMaterial vertexColors specular="#eacb92" shininess={59} onBeforeCompile={metalFinish} />
                </mesh>
                <mesh geometry={parts.light}>
                    <meshLambertMaterial vertexColors onBeforeCompile={opalFinish} />
                </mesh>
                <mesh name="DawnBayChart" position={[frame.x, frame.y, paper.z]}>
                    <planeGeometry args={[paper.width, paper.height]} />
                    <meshBasicMaterial map={chart} onBeforeCompile={chartFinish} />
                </mesh>
            </group>
        </RoomPart>
    );
}
