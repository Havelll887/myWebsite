// Optional lossless packing pass after studio.py or ray.py. The Blender meshes
// each have one accessor per view. The WebGL loader accepts either export.
const fs = require('node:fs');
const path = require('node:path');
const { MeshoptEncoder } = require('meshoptimizer');
const file = process.argv[2] === 'ray' ? 'ray.glb' : 'bay-studio.glb';
const output = path.resolve(__dirname, '../../public/models', file);
const extension = 'EXT_meshopt_compression';

MeshoptEncoder.ready.then(() => {
    const glb = fs.readFileSync(output);
    const end = 20 + glb.readUInt32LE(12);
    const doc = JSON.parse(glb.toString('utf8', 20, end));
    if (doc.extensionsUsed?.includes(extension)) return;
    if (doc.buffers.length !== 1 || doc.bufferViews.length !== doc.accessors.length)
        throw Error('Expected separate accessors in a single buffer');
    const chunks = [];
    let length = 0;
    for (const [index, view] of doc.bufferViews.entries()) {
        const accessor = doc.accessors.find((a) => a.bufferView === index);
        const count = accessor.count;
        const byteStride = view.byteLength / count;
        const mode = view.target === 34963 ? 'TRIANGLES' : 'ATTRIBUTES';
        const start = end + 8 + view.byteOffset;
        const bytes = glb.subarray(start, start + view.byteLength);
        const packed = MeshoptEncoder.encodeGltfBuffer(bytes, count, byteStride, mode);
        view.buffer = 1;
        view.extensions = {
            [extension]: {
                buffer: 0,
                byteOffset: length,
                byteLength: packed.length,
                byteStride,
                count,
                mode,
            },
        };
        const pad = Buffer.alloc((4 - (packed.length % 4)) % 4);
        chunks.push(packed, pad);
        length += packed.length + pad.length;
    }
    doc.extensionsUsed = [extension];
    doc.extensionsRequired = [extension];
    doc.buffers = [
        { byteLength: length },
        { ...doc.buffers[0], extensions: { [extension]: { fallback: true } } },
    ];
    const json = Buffer.from(JSON.stringify(doc));
    const padding = Buffer.alloc((4 - (json.length % 4)) % 4, 32);
    const header = Buffer.from(glb.subarray(0, 20)),
        bin = Buffer.from(glb.subarray(end, end + 8));
    header.writeUInt32LE(28 + json.length + padding.length + length, 8);
    header.writeUInt32LE(json.length + padding.length, 12);
    bin.writeUInt32LE(length);
    const result = Buffer.concat([header, json, padding, bin, ...chunks]);
    fs.writeFileSync(output, result);
    console.log(file, glb.length, '->', result.length);
});
