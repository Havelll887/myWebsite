/* Run with Node from an installed checkout. Inline the existing Three build
   and transpile the small set of local modules for a portable file:// review. */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const world = path.resolve(__dirname, '../../../../src/experience/world');
const three = path.dirname(require.resolve('three'));
const modules = {
    three: require.resolve('three'),
    'three/examples/jsm/geometries/RoundedBoxGeometry.js': path.join(three, '../examples/jsm/geometries/RoundedBoxGeometry.js'),
    controls: path.join(three, '../examples/jsm/controls/OrbitControls.js'),
};
for (const file of ['batch', 'surfaceMap', 'studioPlan']) modules['../' + file] = path.join(world, file + '.ts');
for (const file of ['plan', 'kit', 'coast', 'town', 'square', 'transport', 'index', 'labels'])
    modules['./' + file] = path.join(world, 'diorama', file + '.ts');

const sources = Object.entries(modules).map(([key, file]) => {
    const source = fs.readFileSync(file, 'utf8');
    const js = key === 'three' ? source : ts.transpileModule(source, {
        compilerOptions: { target: ts.ScriptTarget.ES2020, module: ts.ModuleKind.CommonJS },
    }).outputText;
    return `modules['${key}'] = {}; (function(exports){\n${js}\n})(modules['${key}']);`;
});

function preview() {
    const T = require('three');
    const { OrbitControls } = require('controls');
    const { createDiorama } = require('./index');
    const { createDioramaLabels } = require('./labels');
    const params = new URLSearchParams(location.search);
    const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    document.body.appendChild(renderer.domElement);
    const scene = new T.Scene(), camera = new T.PerspectiveCamera(30, 1, 0.05, 80);
    const model = createDiorama();
    const labels = createDioramaLabels(document.body, model);
    const pivot = new T.Group();
    pivot.position.copy(model.root.position).negate();
    pivot.add(model.root);
    scene.add(pivot);
    const light = new T.DirectionalLight(0xffd6a3, 2.56);
    light.position.set(-4, 7, 3);
    light.castShadow = true;
    light.shadow.mapSize.set(2048, 2048);
    Object.assign(light.shadow.camera, { left: -5.6, right: 5.6, bottom: -5.6, top: 5.6, near: 0.5, far: 23 });
    light.shadow.normalBias = 0.004;
    light.shadow.bias = -0.00025;
    const sky = new T.HemisphereLight(0xc1ddff, 0xcf966d, 1.44);
    const rim = new T.DirectionalLight(0xffb878, 1.2);
    rim.position.set(2, 3, -6);
    scene.add(light, sky, rim);
    const floor = new T.Mesh(new T.PlaneGeometry(80, 80), new T.ShadowMaterial({ opacity: 0.49 }));
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    scene.add(floor);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(-0.07, 0.63, 0);
    controls.minDistance = 2.4;
    controls.maxDistance = 30;
    controls.maxPolarAngle = 1.52;
    camera.position.set(1.82, 8.96, 10.28);
    function resize() {
        renderer.setSize(innerWidth, innerHeight);
        camera.aspect = innerWidth / innerHeight;
        camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.max(0.23, 0.431 / camera.aspect)));
        camera.updateProjectionMatrix();
    }
    addEventListener('resize', resize);
    resize();
    const dusk = 0.19;
    let day = Number(params.get('day') ?? dusk);
    let running = !params.has('t') && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    let seconds = Number(params.get('t') ?? (running ? 3 : 10.5));
    let time = performance.now(), pending = false;
    function setLight() {
        light.intensity = 0.62 + 3.25 * Math.sqrt(day);
        light.color.set(0x95b7ff).lerp(new T.Color(0xffd099), Math.min(1, day * 5))
            .lerp(new T.Color(0xfff4db), day * day);
        sky.intensity = 0.8 + day * 1.3;
        rim.intensity = 0.38 + day * 0.77;
    }
    setLight();
    addEventListener('keydown', e => {
        if (e.repeat) return;
        if (e.code === 'Space') { running = !running; time = performance.now(); }
        if (e.code === 'KeyL') { day = day > 0.8 ? 0 : day === 0 ? dusk : 1; setLight(); }
        requestDraw();
    });
    function requestDraw() {
        if (!pending) requestAnimationFrame(draw);
        pending = true;
    }
    function draw(now) {
        pending = false;
        if (running) seconds += Math.max(0, now - time) / 1000;
        time = now;
        model.update(seconds, day);
        controls.update();
        renderer.render(scene, camera);
        labels.update(camera);
        if (running) requestDraw();
    }
    controls.addEventListener('change', requestDraw);
    addEventListener('resize', requestDraw);
    draw(time);
    const { calls, triangles, points } = renderer.info.render;
    document.body.dataset.stats = JSON.stringify({ calls, triangles, points, programs: renderer.info.programs.length });
}

const html = `<!doctype html><html lang="zh"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>曦光海湾 · 主厅沙盘</title><style>
body{margin:0;overflow:hidden;background:radial-gradient(ellipse at 48% 44%,#114d67,#07243a 56%,#020d1b 95%)}
body::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:-1;
background:linear-gradient(#4fb0da0e 1px,transparent 1px),linear-gradient(90deg,#4fb0da0e 1px,transparent 1px);
background-size:44px 44px;mask-image:radial-gradient(ellipse,#000 41%,#0005)}
canvas{display:block}</style><body><script>
const modules = {}, require = name => modules[name];
${sources.join('\n')}
(${preview.toString()})();
</script></body></html>`;
const target = path.join(__dirname, 'diorama.html');
fs.writeFileSync(target, html);
console.log(target);
