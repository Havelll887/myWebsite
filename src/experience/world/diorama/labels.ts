import { type Camera, MathUtils, Vector3 } from 'three';
import type { createDiorama } from './index';

type Diorama = ReturnType<typeof createDiorama>;
type Rect = { x: number; y: number; w: number; h: number };
const stages = {
    patrol:     { color: '#6dd9ff', event: ['日常巡逻', 'Patrol'], car: ['巡逻中', 'Patrol'], step: -1 },
    argument:   { color: '#ffba45', event: ['发生口角', 'Dispute'], car: ['待命', 'Idle'], step: -1 },
    reported:   { color: '#ff6754', event: ['双方推搡', 'Alert'], car: ['待命', 'Ready'], step: 0 },
    responding: { color: '#ff6754', event: ['肢体冲突', 'Conflict'], car: ['出警中', 'En route'], step: 1 },
    onsite:     { color: '#6dd9ff', event: ['现场劝阻', 'On site'], car: ['已到场', 'On site'], step: 2 },
    resolved:   { color: '#4bf6c5', event: ['双方分开', 'Resolved'], car: ['已处置', 'Done'], step: 3 },
};

const symbols = {
    office: '<path d="M2 20h20M5 20V7h14v13M3 7l9-5 9 5M10 20v-5h4v5M8 11h2m4 0h2"/>',
    bridge: '<path d="M1 16h22M2 15Q12-5 22 15M6 10v9m12-9v9M12 6v9"/>',
    car: '<path d="M3 17V11l3-5h12l3 5v6Zm0-6h18M6 14h2m8 0h2M5 17v3m14-3v3M9 3h6"/>',
};
const icon = (paths: string) => `<g transform="translate(12 8)" fill="none" stroke="currentColor"
    stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round">${paths}</g>`;

// An opt-in screen layer. Reuse its DOM, project actual model points after camera
// updates and reserve space for the emergency first. The Three asset stays DOM-free.
export function createDioramaLabels(container: HTMLElement, model: Diorama, { english = false, inRoom = false } = {}) {
    const text = (zh: string, en: string) => english ? en : zh;
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;pointer-events:none;' +
        'font:600 15px "Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums;overflow:hidden';
    svg.style.fill = '#effaff';
    svg.style.stroke = 'none';
    svg.style.strokeWidth = '1';
    svg.setAttribute('aria-label', text('曦光海湾接处警模拟', 'Dawn Bay dispatch simulation'));
    container.appendChild(svg);
    const clock = document.createElementNS(svg.namespaceURI!, 'g');
    clock.innerHTML = `<g transform="translate(26 27)">
        <circle r="10" fill="none" stroke="#61e1ed" stroke-width="1.5"/>
        <path d="M0 0L8 -7A10 10 0 0 1 10 1Z" fill="#6bf2ef"/><circle r="3" fill="#6bf2ef"/>
        <text x="19" y="5" fill="#c9effd">接处警模拟</text>
        <text x="109" y="5" font-family="Consolas,monospace" fill="#80ebfa">00:00</text>
    </g>`;
    if (!inRoom) svg.appendChild(clock);
    else svg.style.visibility = 'hidden';
    const time = clock.querySelectorAll('text')[1];
    const labels: Rect[] = [];
    const v = new Vector3();
    let width = 0, height = 0, lastStamp = '';
    function tag(w: number, h: number, content: string) {
        const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
        g.innerHTML = `<g><path fill="none" stroke="#04131f" stroke-opacity=".75" stroke-width="4"/>
            <path fill="none" stroke="currentColor" stroke-width="1.55"/>
            <g><path d="M0 0H${w}V${h - 9}L${w - 9} ${h}H0Z" fill="#041b2d" fill-opacity=".96"
                stroke="currentColor" stroke-opacity=".72"/>
            <path d="M0 0V${h}" stroke="currentColor" stroke-width="3"/>
            ${content}</g></g>
            <g><circle r="8" fill="currentColor" fill-opacity=".23" stroke="currentColor"/>
            <circle r="3.8" fill="currentColor" stroke="#fff" stroke-width="1.4"/></g>`;
        svg.appendChild(g);
        const [caption, point] = Array.from(g.children) as SVGGElement[];
        const [shadow, line, panel] = Array.from(caption.children);
        caption.style.transition = 'opacity 150ms ease-out';
        let collapsed = false;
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
                // Each caption stays on one side of its anchor. At the viewport
                // edge shorten the leader instead of jumping across the model.
                const above = vertical < 0;
                const left = MathUtils.clamp(x - w / 2 + offset, 10, width - w - 10);
                const top = MathUtils.clamp(y + vertical - (above ? h : 0), 8, height - h - 8);
                const end = above ? top + h : top;
                let gap = (above ? y - end : end - y) - 12;
                for (const r of labels) {
                    gap = Math.min(gap, Math.max(left - r.x - r.w, r.x - left - w, top - r.y - r.h, r.y - top - h));
                }
                // Keep the pin visible. Require extra space on re-entry so tiny
                // changes around the collision boundary don't flicker.
                collapsed = gap < (collapsed ? 22 : 6);
                if (!collapsed) labels.push({ x: left, y: top, w, h });
                caption.style.opacity = collapsed ? '0' : '1';
                g.style.display = '';
                g.style.color = color;
                const tip = MathUtils.clamp(x + offset * .64, left + 20, left + w - 20);
                const d = `M${x} ${y} V${end + (y - end) * .34} L${tip} ${end}`;
                line.setAttribute('d', d);
                shadow.setAttribute('d', d);
                point.setAttribute('transform', `translate(${x} ${y})`);
                panel.setAttribute('transform', `translate(${left} ${top})`);
            },
        };
    }
    function small(key: keyof typeof symbols, name: string, w: number) {
        return tag(w, 40, `${icon(symbols[key])}
            <text x="44" y="26">${name}</text>
            <text x="${w - 12}" y="26" text-anchor="end" fill="currentColor"></text>`);
    }
    const bridge = small('bridge', text('河口大桥', 'Bridge'), 191);
    const office = small('office', text('西山警务室', 'Outpost'), 189);
    const car = small('car', text('巡逻警车 01', 'Patrol 01'), 191);
    const report = tag(253, 96, `
        <path data-mark="" fill="currentColor" stroke="currentColor" stroke-linejoin="round" stroke-width="2"/>
        <path data-symbol="" stroke="#071729" stroke-linecap="round" stroke-width="2.6"/>
        <text x="45" y="28" font-size="17">${text('滨海站西广场', 'West Plaza')}</text>
        <rect x="161" y="9" width="80" height="25" rx="3" fill="currentColor"/>
        <text x="201" y="27" text-anchor="middle" fill="#051b27"></text>
        <path d="M30 52H222" stroke="#466379" stroke-width="2"/>
        <path data-progress="" stroke="currentColor" stroke-width="2"/>
        ${(english ? ['Call','Sent','Here','Done'] : ['接警','出警','到场','办结']).map((title,i) =>
            `<g data-step="" transform="translate(${30 + i * 64} 52)">
                <circle r="5" fill="#041b2d" stroke="currentColor" stroke-width="2"/>
                <text y="29" text-anchor="middle" fill="currentColor">${title}</text>
            </g>`).join('')}`);
    const mark = report.panel.querySelector('[data-mark]')!, symbol = report.panel.querySelector('[data-symbol]')!;
    const progress = report.panel.querySelector('[data-progress]')!;
    const steps = report.panel.querySelectorAll<SVGGElement>('[data-step]');

    function update(camera: Camera, visible = true, ray?: { x: number; z: number }) {
        if (!visible) {
            if (svg.style.visibility !== 'hidden') svg.style.visibility = 'hidden';
            return;
        }
        if (svg.style.visibility) svg.style.visibility = '';
        const { anchors, telemetry: data } = model;
        const scale = inRoom ? MathUtils.clamp(svg.clientWidth / 2180, .7, 1)
            : MathUtils.clamp(svg.clientWidth / 1560, .8, 1.45);
        const w = svg.clientWidth / scale, h = svg.clientHeight / scale;
        if (w <= 0 || h <= 0) return;
        if (width !== w || height !== h) {
            width = w;
            height = h;
            svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
        }
        labels.length = 0;
        labels.push({ x: 0, y: 0, w: 176, h: inRoom ? 116 : 50 });
        if (inRoom) labels.push({ x: width - 320, y: 0, w: 320, h: 115 });
        // Keep the leader attached to the miniature, but move the text clear
        // of Ray's hat even when the follow camera retracts through a doorway.
        if (ray) {
            const floor = model.root.getWorldPosition(v).y;
            v.set(ray.x, floor + 1.68, ray.z).project(camera);
            const top = (1 - v.y) * height / 2;
            const mid = (1 + v.x) * width / 2;
            v.set(ray.x, floor, ray.z).project(camera);
            const size = Math.min(height * .82, (1 - v.y) * height / 2 - top);
            if (size > 0) labels.push({ x: mid - size * .43, y: top - size * .09, w: size * .86, h: size * 1.15 });
        }
        const { color, event, car: status, step } = stages[data.stage];
        const stamp = [Math.floor(data.time), data.stage, data.bridgeCars].join('/');
        if (stamp !== lastStamp) {
            lastStamp = stamp;
            time.textContent = '00:' + String(Math.floor(data.time)).padStart(2, '0');
            const done = data.stage === 'resolved';
            mark.setAttribute('d', done ? 'M24 9a12 12 0 1 0 .1 0' : 'M24 10L36 31H12Z');
            symbol.setAttribute('d', done ? 'M18 21l4 4 7-8' : 'M24 17v6m0 4v1');
            report.field(1, event[english ? 1 : 0]);
            progress.setAttribute('d', 'M30 52H' + (30 + Math.max(0, step) * 64));
            steps.forEach((node, i) => {
                node.style.color = i <= step ? color : '#92aaba';
                node.firstElementChild!.setAttribute('fill', i <= step ? color : '#041b2d');
            });
            car.field(1, status[english ? 1 : 0]);
            bridge.field(1, data.bridgeCars + text(' 辆在桥', data.bridgeCars === 1 ? ' car' : ' cars'));
            office.field(1, step === 0 ? text('已接警', 'Alert') : step === 1 || step === 2 ? text('已派警', 'Sent') : text('值守中', 'On duty'));
        }
        const compact = width < 790 || height < 420;
        anchors.plaza.localToWorld(v.set(0, 0.286, 0));
        report.place(camera, color, compact ? 0 : -40, compact ? -64 : -172, data.stage !== 'patrol');
        anchors.surface.localToWorld(v.set(1.91, 0.86, -0.66));
        bridge.place(camera, stages.patrol.color, 92, -74, !compact);
        anchors.surface.localToWorld(v.set(-3.19, 0.31, -0.53));
        office.place(camera, stages.patrol.color, -34, -110, !compact);
        // A heading change must not move the pin or displace fixed landmarks.
        anchors.patrol.localToWorld(v.set(0, .117, 0));
        car.place(camera, '#4bf6c5', -65, compact ? 54 : 88);
    }
    return { update, dispose: () => svg.remove() };
}
