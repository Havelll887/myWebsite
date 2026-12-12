import { lazy, Suspense, useEffect, useRef, useState, useCallback } from 'react';
import type { Destination } from '@/experience/player/motion';
import './bay.scss';

const BayWorld = lazy(() => import('./BayWorld'));
const webgl = !!document.createElement('canvas').getContext('webgl2');

function Portfolio({ close, at }: { close: () => void; at: Destination }) {
    const dialog = useRef<HTMLDialogElement>(null);
    useEffect(() => {
        const sheet = dialog.current!;
        sheet.showModal();
        return () => sheet.close();
    }, []);
    return (
        <dialog
            className="bay-sheet"
            ref={dialog}
            onCancel={close}
            onClick={(e) => {
                if (e.target === dialog.current && e.clientX < dialog.current.getBoundingClientRect().left)
                    close();
            }}
            aria-label="敖越的作品索引"
        >
            <button onClick={close} className="bay-close" aria-label="返回海湾">
                ×
            </button>
            <small>AO YUE　/　软件开发者</small>
            {at === 'studio' ? (
                <>
                    <h1>你好，我是敖越。</h1>
                    <p>从 Web 3D 前端走到全栈开发，现在做手持扫描设备软件和 3DGS 三维重建。</p>
                    <h2>R3D Core</h2>
                </>
            ) : (
                <h1>R3D Core</h1>
            )}
            <small>2026 至今　·　扫描设备与桌面工具</small>
            <p>
                我在 Jetson 上接入 ROS 2
                雷达数据，参与设备联调、相机与雷达标定，负责桌面工具的交互、架构和开发，让分次采集的模型能在同一空间里对齐、编辑。
            </p>
            <h2>慧航云</h2>
            <small>2025 至今　·　BIM / GIS</small>
            <p>
                我开发 Web 3D SDK
                和服务端接口。模型合并绘制后，用户仍能选中一扇窗，在模型树中找到对应的构件和属性。
            </p>
            <h2>江西省社区警务平台</h2>
            <small>2022 — 2025　·　三维地图</small>
            <p>用 Cesium 展示城市三维数据，主导微前端架构改造，提取团队可以复用的地图交互和组件。</p>
            <h2>下一步，机器人感知</h2>
            <p>我想把手持扫描设备上的经验用到移动机器人上。Ray 是我为海湾设计的虚拟向导。</p>
            <a href="mailto:aoyue1122@outlook.com">aoyue1122@outlook.com ↗</a>
        </dialog>
    );
}

export default function Bay() {
    const [showWork, setShowWork] = useState(false);
    const [at, setAt] = useState<Destination>('studio');
    const visit = useCallback((place: Destination) => {
        setAt(place);
        setShowWork(true);
    }, []);
    useEffect(() => {
        const title = document.title;
        document.title = '曦光海湾 · 敖越 AO YUE';
        return () => {
            document.title = title;
        };
    }, []);

    return (
        <main className="bay" aria-label="曦光海湾">
            {webgl ? (
                <Suspense fallback={null}>
                    <BayWorld paused={showWork} onVisit={visit} />
                </Suspense>
            ) : (
                <p className="bay-notice">浏览器未启用 WebGL 2，可以直接浏览作品索引。</p>
            )}
            <header className="bay-header">
                <button className="bay-brand" onClick={() => visit('studio')} aria-label="敖越，个人经历">
                    <svg viewBox="0 0 56 36" aria-hidden="true">
                        <path d="M2 31 18 4l15 27M11 31l7-12 6.9 12M27 4l11.5 19L50 4M38.5 23v8" />
                        <circle cx="50" cy="29" r="2.25" stroke="none" fill="#f5c582" />
                    </svg>
                    AO YUE
                </button>
                <span>敖越　软件开发者</span>
                <nav>
                    <button onClick={() => visit('studio')}>作品索引</button>
                    <a href="mailto:aoyue1122@outlook.com">联系我 ↗</a>
                </nav>
            </header>
            {showWork && <Portfolio at={at} close={() => setShowWork(false)} />}
        </main>
    );
}
