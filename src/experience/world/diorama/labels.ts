import { type Camera, Vector3 } from 'three';
import type { createDiorama } from './index';
import { depthAt } from './plan';

type Diorama = ReturnType<typeof createDiorama>;
type Rect = { x: number; y: number; w: number; h: number };
const colors = {
    watch: '#6dd9ff', warning: '#ffba45', closed: '#ff604e', draining: '#ff9853', clear: '#4bf6c5',
};
const stages = {
    watch: '水深监测', warning: '积水预警', closed: '积水警情', draining: '积水回落', clear: '警情解除',
};
const actions = {
    watch: '正常通行', warning: '准备绕行', closed: '封路绕行', draining: '维持封路', clear: '恢复通行',
};

const symbols = {
    rain: '<path d="M5 14a4 4 0 0 1-.1-8 6 6 0 0 1 11.5 1A3.6 3.6 0 1 1 18 14M8 14l-2 5m7-5-2 5m7-5-2 5"/>',
    bridge: '<path d="M1 16h22M2 15Q12-5 22 15M6 10v9m12-9v9M12 6v9"/>',
    van: '<path d="M2 16V6h12v10m0-7h4l4 4v3h-2M8 16h8m-14 0h2M6 10h4M8 8v4M6 3h4"/><circle cx="6" cy="17" r="2"/><circle cx="18" cy="17" r="2"/>',
};
const icon = (paths: string) => `<g transform="translate(12 8)" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${paths}</g>`;

// An opt-in screen layer. Reuse its DOM, project actual model points after camera
// updates and reserve space for the emergency first. The Three asset stays DOM-free.
export function createDioramaLabels(container: HTMLElement, model: Diorama) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;' +
        'font:600 15px "Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums;overflow:hidden';
    svg.setAttribute('fill', '#effaff');
    svg.setAttribute('aria-label', '曦光海湾防汛模拟监测');
    container.appendChild(svg);
    const clock = document.createElementNS(svg.namespaceURI!, 'g');
    clock.innerHTML = `<g transform="translate(26 27)">
        <circle r="10" fill="none" stroke="#61e1ed" stroke-width="1.5"/>
        <path d="M0 0L8 -7A10 10 0 0 1 10 1Z" fill="#6bf2ef"/><circle r="3" fill="#6bf2ef"/>
        <text x="19" y="5" fill="#c9effd">防汛模拟</text>
        <text x="93" y="5" font-family="Consolas,monospace" fill="#80ebfa">00:00</text>
    </g>`;
    svg.appendChild(clock);
    const time = clock.querySelectorAll('text')[1];
    const labels: Rect[] = [];
    const v = new Vector3();
    let width = 0, height = 0, lastStamp = '';
    function tag(w: number, h: number, content: string) {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.innerHTML = `<path fill="none" stroke="#04131f" stroke-opacity=".75" stroke-width="4"/>
            <path fill="none" stroke="currentColor" stroke-width="1.55"/>
            <g><circle r="8" fill="currentColor" fill-opacity=".23" stroke="currentColor"/>
            <circle r="3.8" fill="currentColor" stroke="#fff" stroke-width="1.4"/></g>
            <g><path d="M0 0H${w}V${h - 9}L${w - 9} ${h}H0Z" fill="#041b2d" fill-opacity=".96"
                stroke="currentColor" stroke-opacity=".72"/>
            <path d="M0 0V${h}" stroke="currentColor" stroke-width="3"/>
            ${content}</g>`;
        svg.appendChild(g);
        const [shadow, line, point, panel] = Array.from(g.children);
        const fields = panel.querySelectorAll('text');
        return {
            g, panel,
            field(index: number, value: string) {
                if (fields[index].textContent !== value) fields[index].textContent = value;
            },
            place(camera: Camera, color: string, offset: number, vertical: number, enabled = true) {
                v.project(camera);
                const x = (v.x + 1) * width * 0.5, y = (1 - v.y) * height * 0.5;
                if (!enabled || Math.abs(v.z) > 1 || x < 0 || x > width || y < 0 || y > height) {
                    g.style.display = 'none';
                    return;
                }
                const left = Math.round(Math.max(10, Math.min(width - w - 10, x - w / 2 + offset)));
                // Prefer a short leader. Flip to the opposite side if the top is crowded.
                for (const dy of [vertical, -vertical, vertical * 0.56, -vertical * 0.56]) {
                    const top = Math.round(y + dy - (dy < 0 ? h : 0));
                    if (top < 8 || top + h > height - 8) continue;
                    if (labels.some(r => r.x < left + w + 8 && r.x + r.w + 8 > left &&
                        r.y < top + h + 8 && r.y + r.h + 8 > top)) continue;
                    labels.push({ x: left, y: top, w, h });
                    g.style.display = '';
                    g.style.color = color;
                    const end = dy < 0 ? top + h : top;
                    const tip = Math.max(left + 20, Math.min(left + w - 20, x + offset * 0.64));
                    const d = `M${x} ${y} V${end - dy * 0.34} L${tip} ${end}`;
                    line.setAttribute('d', d);
                    shadow.setAttribute('d', d);
                    point.setAttribute('transform', `translate(${x} ${y})`);
                    panel.setAttribute('transform', `translate(${left} ${top})`);
                    return;
                }
                g.style.display = 'none';
            },
        };
    }
    function small(key: keyof typeof symbols, name: string, w: number) {
        return tag(w, 40, `${icon(symbols[key])}
            <text x="44" y="26">${name}</text>
            <text x="${w - 12}" y="26" text-anchor="end" fill="currentColor"></text>`);
    }
    const bridge = small('bridge', '河口大桥', 191);
    const rain = small('rain', '西山雨强', 195);
    const van = small('van', '抢险车 01', 179);
    const flood = tag(253, 96, `
        <path data-mark="" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="2"/>
        <path data-symbol="" stroke="#071729" stroke-linecap="round" stroke-width="2.6"/>
        <text x="45" y="28" font-size="17">滨海下穿道</text>
        <rect x="161" y="9" width="80" height="25" rx="3" fill="currentColor"/>
        <text x="201" y="27" text-anchor="middle" fill="#051b27"></text>
        <path d="M13 42H240" stroke="currentColor" opacity=".32"/>
        <text x="12" y="81" font-family="Consolas,monospace" font-weight="bold" font-size="35"></text>
        <text x="56" y="79" fill="#a8c1cf">cm</text>
        <text x="93" y="78" fill="currentColor"></text>
        <path d="M166 81H239" stroke="#436077"/>
        <path class="series" stroke="currentColor" stroke-width="2" stroke-linejoin="round" fill="none"/>
        <circle class="sample" cx="238" r="3.3" fill="currentColor"/>`);
    const plot = flood.panel.querySelector('.series')!, dot = flood.panel.querySelector('.sample')!;
    const mark = flood.panel.querySelector('[data-mark]')!, symbol = flood.panel.querySelector('[data-symbol]')!;

    function update(camera: Camera) {
        const { anchors, telemetry: data } = model;
        const scale = Math.max(0.8, Math.min(1.45, svg.clientWidth / 1560));
        const w = svg.clientWidth / scale, h = svg.clientHeight / scale;
        if (w <= 0 || h <= 0) return;
        if (width !== w || height !== h) {
            width = w;
            height = h;
            svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
        }
        labels.length = 0;
        labels.push({ x: 0, y: 0, w: 176, h: 50 });
        const stamp = [Math.floor(data.time * 5), data.stage, data.bridgeCars, data.rain].join('/');
        if (stamp !== lastStamp) {
            lastStamp = stamp;
            time.textContent = '00:' + String(Math.floor(data.time)).padStart(2, '0');
            const warning = data.stage !== 'watch' && data.stage !== 'clear';
            mark.setAttribute('d', warning ? 'M24 10L36 31H12Z' : 'M24 9Q3 32 24 33Q45 32 24 9Z');
            symbol.setAttribute('d', warning ? 'M24 17v6m0 4v1' : 'M19 24l4 4 6-7');
            flood.field(1, stages[data.stage]);
            flood.field(2, String(Math.round(data.depth)));
            flood.field(4, data.stage === 'closed' && data.divert === 0 ? '道路封闭' : actions[data.stage]);
            let path = '';
            for (let i = 0; i <= 36; i++) {
                const level = depthAt(data.time - (36 - i) / 3);
                path += (i ? ' L' : 'M') + (166 + i * 2) + ' ' + (81 - level * 0.78).toFixed(1);
            }
            plot.setAttribute('d', path);
            dot.setAttribute('cy', String(81 - data.depth * 0.78));
            van.field(1, data.time >= 21 ? '已归队' : data.time > 11.1 ? '绕行中' :
                data.time >= 10 ? '已调度' : data.time >= 6 ? '待命' : '通行中');
            bridge.field(1, data.bridgeCars + ' 辆在桥');
            rain.field(1, data.rain + ' mm/h');
        }
        const compact = width < 790 || height < 420;
        anchors.flood.localToWorld(v.set(0, 0.05, 0));
        flood.place(camera, colors[data.stage], compact ? 0 : 32, compact ? -64 : -141);
        anchors.van.localToWorld(v.set(0, 0.126, 0));
        van.place(camera, '#4bf6c5', -65, compact ? 54 : 88);
        anchors.surface.localToWorld(v.set(1.91, 0.86, -0.66));
        bridge.place(camera, colors.watch, 56, -74, !compact);
        anchors.surface.localToWorld(v.set(-3.56, 1.17, -1.39));
        rain.place(camera, colors.watch, 47, -54, !compact);
    }
    return { update, dispose: () => svg.remove() };
}
