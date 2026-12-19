// Webpack loader for the bay manifest. Keep the original Blender outputs intact
// and emit content-addressed assets both in the dev server and in production.
const { readFile } = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { gzip } = require('node:zlib');
const { promisify } = require('node:util');
const sharp = require('sharp');
const { pack } = require('./pack.cjs');
const compress = promisify(gzip);

module.exports = async function webAssets(source) {
    this.addDependency(require.resolve('./pack.cjs'));
    const files = JSON.parse(source);
    const previews = Object.fromEntries(Object.keys(files).filter(key => !files[key].endsWith('.glb'))
        .map(key => [key, null]));
    await Promise.all(Object.entries(files).map(async ([name, file]) => {
        const input = path.join(this.rootContext, 'public', file);
        this.addDependency(input);
        let data = await readFile(input);
        const model = file.endsWith('.glb');
        if (model) {
            // Maximum position error per axis: 0.031 mm on Ray, 0.123 mm on buildings.
            if (name === 'ray') data = await pack(data, 16384);
            if (name.startsWith('bay-')) data = await pack(data, 4096);
            data = await compress(data, { level: 9 });
        } else {
            // The first frame must also work if the high resolution image never arrives.
            const preview = await sharp(data).resize(name === 'sky' ? 480 : 256)
                .webp({ quality: 80, alphaQuality: 65 }).toBuffer();
            previews[name] = 'data:image/webp;base64,' + preview.toString('base64');
            if (file.endsWith('.webp')) return;
            const options = name === 'paint' ? { quality: 90, smartSubsample: true } : { lossless: true };
            data = await sharp(data).webp(options).toBuffer();
        }
        const hash = createHash('sha256').update(data).digest('hex').slice(0, 12);
        const output = 'static/bay/' + name + '.' + hash + (model ? '.glb.gz' : '.webp');
        this.emitFile(output, data);
        files[name] = output;
    }));
    return JSON.stringify({ ...files, previews });
};
