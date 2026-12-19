import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import files from './bay-assets.json';
import { retry } from './retry';

const base = process.env.PUBLIC_URL + '/';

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
        // A dropped connection should retry the small transfer before resorting
        // to the much larger compatibility GLB.
        retry(async () => {
            const controller = new AbortController();
            const timeout = setTimeout(() => controller.abort(), 45000);
            try {
                const response = await fetch(base + file, { signal: controller.signal });
                if (!response.ok) throw Error(response.statusText);
                const data = await response.arrayBuffer();
                const bytes = new Uint8Array(data);
                if (bytes[0] !== 31 || bytes[1] !== 139) return data;
                const stream = new Blob([data]).stream().pipeThrough(new Gunzip('gzip'));
                return await new Response(stream).arrayBuffer();
            } finally {
                clearTimeout(timeout);
            }
        }, [700])
            .then(data => this.parseAsync(data, base + 'models/'))
            .then(loaded, original);
    }
}
