const fs = require('node:fs');
const path = require('node:path');
const { gzipSync } = require('node:zlib');

const root = path.resolve(process.env.BUILD_PATH || 'build');
const { entrypoints } = JSON.parse(fs.readFileSync(path.join(root, 'asset-manifest.json'), 'utf8'));
const index = path.join(root, 'index.html');
let html = fs.readFileSync(index, 'utf8');

// Keep the small application shell self-contained, even if the CSS request
// would fail. Do not inline stylesheets whose URLs rely on a different base.
for (const file of entrypoints.filter(name => name.endsWith('.css'))) {
    const css = fs.readFileSync(path.join(root, file), 'utf8').replace(/\/\*# sourceMappingURL=.*?\*\//g, '');
    if (css.length > 24000 || /url\(|@import|<\/style/i.test(css)) continue;
    html = html.replace(/<link\b[^>]*>/gi, tag =>
        tag.includes(file) && tag.includes('stylesheet') ? '<style>' + css + '</style>' : tag);
}
fs.writeFileSync(index, html);

// Nginx gzip_static serves these only when supported by the browser.
// Preserve regular files for other static hosts and the app's own GLB streams.
for (const folder of ['static/css', 'static/js']) {
    for (const name of fs.readdirSync(path.join(root, folder))) {
        if (!/\.(css|js)$/.test(name)) continue;
        const file = path.join(root, folder, name);
        fs.writeFileSync(file + '.gz', gzipSync(fs.readFileSync(file), { level: 9 }));
    }
}
