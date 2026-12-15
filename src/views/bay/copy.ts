export type Language = 'zh' | 'en';
export type Panel = 'menu' | 'studio' | 'work' | 'scan' | 'robot' | 'mail';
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
    work: '作品集',
    scan: '从采集到重建',
    robot: '移动机器人感知',
    prompts: {
        book: '翻阅立体书',
        clock: '调整海湾时间',
        studio: '走进工作室',
        work: '查看作品',
        scan: '扫描与重建',
        robot: '机器人感知',
        mail: '打开信箱',
    },
    book: {
        title: '关于我，和我创造的世界', back: '合上书本', previous: '上一页', next: '下一页',
        chapters: ['你好，我是敖越', '浏览器里的城市', '从地图到一扇窗', '把现实带进屏幕'],
    },
    exhibit: '工作室里的扫描仪是示意模型。实际开发中，我做过雷达数据接入、设备联调和桌面端的点云处理工具。',
    concept:
        '桌上的小车是概念模型。我希望让机器人一边移动，一边感知周围的空间。这里展示的是我接下来想研究的方向。',
    toWork: '到工作室看作品',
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
    go: { studio: '前往工作室', dock: '前往码头', clock: '前往落地钟' },
    time: {
        name: '海湾时光', auto: '跟随系统时间', manual: '自定时间', time: '时间',
        hint: '拨动表针或拖动时间轴', cancel: '取消', apply: '确定',
        scenes: ['清晨', '正午', '黄昏', '夜晚'],
    },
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
    failed: '海湾加载失败，仍可查看作品。',
    retry: '重新加载',
    help: '双击地面前往，双击工作室可以走进屋内。在电脑上看作品，扫描仪和机器人模型也可以互动。近处单击或按 E，远处双击让 Ray 走过去。点 Ray 或按 Esc 停下。',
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
    scan: 'From capture to reconstruction',
    robot: 'Mobile robot perception',
    book: {
        title: 'About Me and the World I Build', back: 'Close book', previous: 'Previous', next: 'Next',
        chapters: ['Hi, I’m Ao Yue', 'A City in the Browser', 'From a Map to a Window', 'The World on Screen'],
    },
    prompts: {
        book: 'Open pop-up book',
        clock: 'Set bay time',
        studio: 'Enter studio',
        work: 'Portfolio',
        scan: '3D scanning',
        robot: 'Robot perception',
        mail: 'Open mailbox',
    },
    exhibit:
        'This is an illustrative scanner model. My work has included LiDAR integration, device testing and desktop tools for processing point clouds.',
    concept:
        'The rover on the table is a concept model. I want to explore how robots can sense their surroundings as they move. This is a future research direction.',
    toWork: 'Visit the studio for my work',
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
    go: { studio: 'Walk to the studio', dock: 'Walk to the pier', clock: 'Walk to the clock' },
    time: {
        name: 'Bay time', auto: 'Use device time', manual: 'Custom time', time: 'Time',
        hint: 'Drag the hands or the timeline', cancel: 'Cancel', apply: 'Apply',
        scenes: ['Dawn', 'Noon', 'Dusk', 'Night'],
    },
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
    failed: 'Couldn’t load the bay. You can still view my work.',
    retry: 'Try again',
    help: 'Double-click or double-tap the ground to walk, or the studio to go inside. Explore my work at the computer, scanner and robot model. Tap nearby objects or press E. Double-tap distant ones to approach. Tap Ray or press Esc to stop.',
    water: 'The water is too deep. Try the beach or the pier.',
    edge: 'Let’s save the path ahead for another day.',
    blocked: 'No clear path here. Use the menu to return to the fork.',
    fallback: 'WebGL 2 is unavailable. You can still explore my work and profile.',
};
export const copy = { zh, en };
export type Copy = typeof zh;
