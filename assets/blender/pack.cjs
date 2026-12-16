// CLI packing is lossless. Only derived web assets use the precision pass.
const fs = require('node:fs');
const path = require('node:path');
const { MeshoptEncoder, MeshoptDecoder } = require('meshoptimizer');
const extension = 'EXT_meshopt_compression';

// Snap floating point noise before delta coding. Keep UVs, skin weights,
// rigging, instance transforms and the cabin's door pivots unchanged.
function roundGeometry(doc, viewIndex, bytes, stride, precision) {
    for (const mesh of doc.meshes) {
        for (const { attributes } of mesh.primitives) {
            for (const semantic of ['POSITION', 'NORMAL']) {
                const a = doc.accessors[attributes[semantic]];
                if (a?.bufferView !== viewIndex || a.componentType !== 5126) continue;
                const scale = semantic === 'POSITION' ? precision : 2048;
                const round = value => Math.round(value * scale) / scale || 0;
                for (let offset = a.byteOffset || 0; offset < bytes.length; offset += stride) {
                    for (let i = offset; i < offset + 12; i += 4) bytes.writeFloatLE(round(bytes.readFloatLE(i)), i);
                }
                if (a.min) a.min = a.min.map(round);
                if (a.max) a.max = a.max.map(round);
            }
        }
    }
}

async function pack(glb, precision) {
    await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
    const end = 20 + glb.readUInt32LE(12);
    const doc = JSON.parse(glb.toString('utf8', 20, end));
    const compressed = doc.extensionsUsed?.includes(extension);
    if (compressed && !precision) return glb;
    if (doc.buffers.length !== (compressed ? 2 : 1)) throw Error('Unexpected GLB buffer layout');
    const decodedLength = doc.buffers[compressed ? 1 : 0].byteLength;
    const chunks = [];
    let length = 0;
    for (let index = 0; index < doc.bufferViews.length; index++) {
        const view = doc.bufferViews[index];
        const accessors = doc.accessors.filter((a) => a.bufferView === index);
        const count = accessors[0]?.count;
        const byteStride = view.byteStride || view.byteLength / count;
        if (!count || accessors.some(a => a.count !== count) || byteStride * count !== view.byteLength)
            throw Error('Unexpected layout in buffer view ' + index);
        const mode = view.target === 34963 ? 'TRIANGLES' : 'ATTRIBUTES';
        const source = view.extensions?.[extension] || view;
        const start = end + 8 + (source.byteOffset || 0);
        const input = glb.subarray(start, start + source.byteLength);
        const bytes = compressed ? Buffer.alloc(view.byteLength) : Buffer.from(input);
        if (compressed) MeshoptDecoder.decodeGltfBuffer(bytes, count, byteStride, input, source.mode, source.filter);
        if (precision) roundGeometry(doc, index, bytes, byteStride, precision);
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
    if (!length) throw Error('Cannot pack an empty model');
    if (!compressed) {
        doc.extensionsUsed = [...(doc.extensionsUsed || []), extension];
        doc.extensionsRequired = [...(doc.extensionsRequired || []), extension];
    }
    doc.buffers = [
        { byteLength: length },
        { byteLength: decodedLength, extensions: { [extension]: { fallback: true } } },
    ];
    const json = Buffer.from(JSON.stringify(doc));
    const padding = Buffer.alloc((4 - (json.length % 4)) % 4, 32);
    const header = Buffer.from(glb.subarray(0, 20)),
        bin = Buffer.from(glb.subarray(end, end + 8));
    header.writeUInt32LE(28 + json.length + padding.length + length, 8);
    header.writeUInt32LE(json.length + padding.length, 12);
    bin.writeUInt32LE(length);
    return Buffer.concat([header, json, padding, bin, ...chunks]);
}

module.exports = { pack };

if (require.main === module) {
    const file = process.argv[2] === 'ray' ? 'ray.glb' : 'bay-studio.glb';
    const output = path.resolve(__dirname, '../../public/models', file);
    const glb = fs.readFileSync(output);
    pack(glb).then(result => {
        if (result !== glb) fs.writeFileSync(output, result);
        console.log(file, glb.length, '->', result.length);
    });
}
