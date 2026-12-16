import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import files from './bay-assets.json';

const base = process.env.PUBLIC_URL + '/';
export const rayMaps = [files.paint, files.normal, files.light].map(file => base + file);

// Static hosts need no Content-Encoding configuration. Servers that already
// unwrap .gz responses return a GLB directly. Older browsers use the originals.
const Gunzip = (window as Window & {
    DecompressionStream?: new (format: 'gzip') => TransformStream<Uint8Array, Uint8Array>;
}).DecompressionStream;

export class BayModel extends GLTFLoader {
    load(name: string, loaded: (data: GLTF) => void, progress?: (e: ProgressEvent) => void, error?: (e: unknown) => void) {
        this.setMeshoptDecoder(MeshoptDecoder);
        const file = files[name as keyof typeof files];
        const original = () => super.load(base + 'models/' + name + '.glb', loaded, progress, error);
        if (!Gunzip || !file?.endsWith('.gz')) return original();
        fetch(base + file)
            .then(async response => {
                if (!response.ok) throw Error(response.statusText);
                const data = await response.arrayBuffer();
                const bytes = new Uint8Array(data);
                if (bytes[0] !== 31 || bytes[1] !== 139) return data;
                const stream = new Blob([data]).stream().pipeThrough(new Gunzip('gzip'));
                return new Response(stream).arrayBuffer();
            })
            .then(data => this.parseAsync(data, base + 'models/'))
            .then(loaded, original);
    }
}
