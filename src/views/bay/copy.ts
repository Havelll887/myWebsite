export type Language = 'zh' | 'en';
export type Panel = 'menu' | 'studio' | 'dock' | 'mail';
export const languageKey = 'dawn-bay.language';
export function initialLanguage(): Language {
    try {
        const saved = localStorage.getItem(languageKey);
        if (saved === 'zh' || saved === 'en') return saved;
    } catch {
        /* Storage may be disabled in private mode. */
    }
    return navigator.language.toLowerCase().startsWith('en') ? 'en' : 'zh';
}

const zh = {
    title: '曦光海湾',
    lang: '切换至英文',
    menu: '海湾菜单',
    mute: '关闭音乐和音效',
    unmute: '开启音乐和音效',
    back: '回到海湾',
    close: '关闭',
    identity: '敖越的工作室',
    name: '你好，我是敖越。',
    role: '软件开发者',
    bio: '从 Web 3D 前端走到全栈开发，现在做手持扫描设备软件和 3DGS 三维重建。',
    future: '下一步，机器人感知',
    ambition: '我想把手持扫描设备上的经验用到移动机器人上。Ray 是我为海湾设计的虚拟向导。',
    work: '作品索引',
    profile: '认识敖越',
    mail: '工作室信箱',
    write: '写封邮件',
    studio: '工作室',
    dock: '码头',
    contact: '想聊聊 Web 3D、空间重建或机器人？可以写信给我。',
    projects: [
        {
            title: 'R3D Core',
            meta: '2026 至今　·　扫描设备与桌面工具',
            body: '我在 Jetson 上接入 ROS 2 雷达数据，参与设备联调、相机与雷达标定，负责桌面工具的交互、架构和开发，让分次采集的模型能在同一空间里对齐、编辑。',
        },
        {
            title: '慧航云',
            meta: '2025 至今　·　BIM / GIS',
            body: '我开发 Web 3D SDK 和服务端接口。模型合并绘制后，用户仍能选中一扇窗，在模型树中找到对应的构件和属性。',
        },
        {
            title: '江西省社区警务平台',
            meta: '2022 — 2025　·　三维地图',
            body: '用 Cesium 展示城市三维数据，主导微前端架构改造，提取团队可以复用的地图交互和组件。',
        },
    ],
    explore: '让 Ray 带路',
    go: { studio: '前往工作室', dock: '前往码头' },
    stop: '停止导航',
    reset: '回到岔路口',
    controls: '探索指南',
    drive: '向前或向后走',
    turn: '向左或向右走',
    brake: '立即停下',
    view: '拖动环视，滚轮缩放',
    use: '与附近的物件互动',
    touch: '左下角摇杆控制移动，拖动画面环视，双指捏合缩放。',
    loading: '正在加载海湾',
    tap: '双击地面前往，拖动画面环视',
    failed: '海湾加载失败，仍可从菜单查看作品。',
    retry: '重新加载',
    help: '双击地面让 Ray 前往，再双击别处可改道。双击工作室、档案箱或信箱，到达后会自动打开。走到近处也可以单击打开。点 Ray 或按 Esc 停下。',
    water: '这里水太深，沿着沙滩或栈桥走吧。',
    edge: '前面的区域，留到下次再探索吧。',
    blocked: '这里暂时过不去。可以从菜单回到岔路口。',
    fallback: '浏览器未启用 WebGL 2，仍可直接查看作品和个人介绍。',
};
const en: typeof zh = {
    title: 'Dawn Bay',
    lang: 'Switch to Chinese',
    menu: 'Bay menu',
    mute: 'Mute music and effects',
    unmute: 'Enable music and effects',
    back: 'Back to the bay',
    close: 'Close',
    identity: 'Ao Yue’s studio',
    name: 'Hi, I’m Ao Yue.',
    role: 'Software developer',
    bio: 'I started in Web 3D front-end development, then moved into full-stack engineering. I now build software for handheld scanners and work on 3D Gaussian Splatting (3DGS) reconstruction.',
    future: 'Next up, robot perception',
    ambition:
        'I want to apply what I’ve learned from handheld scanners to mobile robots. Ray is the virtual guide I designed for this bay.',
    work: 'Selected work',
    profile: 'Meet Ao Yue',
    mail: 'Studio mailbox',
    write: 'Send an email',
    studio: 'Studio',
    dock: 'Pier',
    contact: 'Interested in Web 3D, spatial reconstruction or robotics? I’d love to hear from you.',
    projects: [
        {
            title: 'R3D Core',
            meta: '2026 – present · Scanning devices and desktop tools',
            body: 'I integrated ROS 2 LiDAR data on Jetson and helped test the device and calibrate the camera and LiDAR. I designed and built the desktop tools that let users align and edit models from separate scans in one space.',
        },
        {
            title: 'Huihang Cloud',
            meta: '2025 – present · BIM / GIS',
            body: 'I develop the Web 3D SDK and server APIs. Even after meshes are merged for rendering, users can pick a window and find that component and its properties in the model tree.',
        },
        {
            title: 'Jiangxi Community Policing Platform',
            meta: '2022 – 2025 · 3D maps',
            body: 'I visualized city data in Cesium, led the transition to a micro-frontend architecture and built reusable map interactions and components for the team.',
        },
    ],
    explore: 'Follow Ray',
    go: { studio: 'Walk to the studio', dock: 'Walk to the pier' },
    stop: 'Stop navigation',
    reset: 'Back to the fork',
    controls: 'Exploration guide',
    drive: 'Move forward or back',
    turn: 'Move left or right',
    brake: 'Stop',
    view: 'Drag to look around. Scroll to zoom.',
    use: 'Interact with a nearby object',
    touch: 'Use the joystick to move. Drag to look around and pinch to zoom.',
    loading: 'Loading the bay',
    tap: 'Double-tap or double-click to move. Drag to look around.',
    failed: 'Couldn’t load the bay. My work is still available in the menu.',
    retry: 'Try again',
    help: 'Double-click or double-tap the ground to move or change course. Do the same on the studio, archive or mailbox to open it on arrival. A single tap opens nearby objects. Tap Ray or press Esc to stop.',
    water: 'The water is too deep. Try the beach or the pier.',
    edge: 'Let’s save the path ahead for another day.',
    blocked: 'No clear path here. Use the menu to return to the fork.',
    fallback: 'WebGL 2 is unavailable. You can still explore my work and profile.',
};
export const copy = { zh, en };
export type Copy = typeof zh;
