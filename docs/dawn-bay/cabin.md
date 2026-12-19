# 曦光海湾 · 私人工作室

## 小屋休息与放映 · 2026-12-19

进入 `#/bay` 后，可以从菜单直接步行前往书房、露台、唱片机和影视厅。也可以双击远处的家具，走近后点击提示或按 E 操作。坐下后拖动视角，按 Esc 或 E 起身。放映和游戏中先按 Esc 回到沙发。

- **陈设**　[书房隔墙](../../src/experience/world/mapwall/study.ts)朝向窗边坐榻。橡木搁板和包铜相框与地图墙共用木纹、书脊和叶片图集。抽屉柜沿影视厅沙发后墙摆放，位置、碰撞体和地面阴影共用 [archivePlan](../../src/experience/world/studioPlan.ts)。
- **休息**　[座位与落脚点](../../src/experience/world/cabinPlaces.ts)区分工位椅、前廊长凳、两把露台椅、两段窗边坐榻和影视厅沙发。所有座位均可坐下和起身，书房能坐着翻书。Ray 的走路位置保留在通道，入座时由[座位视角](../../src/experience/player/cabinView.ts)驱动骨骼、两侧手脚姿势和镜头。
- **唱片**　可切换原有海湾配乐和两段[公版曲谱的浏览器演奏](../../src/experience/records.ts)，包括巴赫《C 大调前奏曲》开头四小节（[1866 年巴赫全集第十四卷](https://imslp.org/wiki/Bach-Gesellschaft_Ausgabe)）和贝多芬《第九交响曲》末乐章欢乐主题的单声部节选（[约 1826 年 Schott 初版](https://katalog.beethoven.de/cgi-bin/biblio/kat_en.pl?reccheck=69201&t_show=x)）。选曲、播放状态和音乐音量保存在本机。放映期间暂时停播，退出恢复原设置。
- **电影**　选择浏览器支持的本地视频。[幕布](../../src/experience/world/east/Projector.tsx)按原比例放映，放映期间调暗影院灯光。视频使用临时对象地址，换片或退出后释放。全窗模式按 Esc 返回幕布。
- **游戏**　《灯塔邮航》用方向键、A / D 或屏幕左右键驾驶。避开红色浮标，收齐 12 封信获胜。空格开始或暂停，离开窗口自动暂停。

## 正门与海景门廊 · 2026-12-15

- [半圆窗](../../assets/blender/cabin_fanlight.py)保留原拱洞和门楣。双面鲸鱼、太阳和海浪由铜条分隔，网页用室内时钟的昼夜权重调节乳色玻璃的背光。
- [前廊陈设](../../assets/blender/cabin_porch.py)包含西端转角花箱、蕨类吊篮、青釉陶盆、带坐垫的长凳和嵌入式信箱。长凳是静态陈设。右侧两盏灯对齐长凳，灯位与光晕需同步更新。
- 信箱位于入口右侧格栅，局部坐标为 (10.845, 1.61, 5.70)。远处双击会引导 Ray 到前廊，靠近后点击或按 E 打开联系面板。网页直接拾取小屋的信箱网格，已停止单独加载旧的立柱信箱。

## 六区接入正式海湾 · 2026-12-15

打开 `#/bay`，从正门进入。下图来自生产构建，验收时设置了 Ray 的站位、自由相机角度和傍晚时间。

[沙盘悬浮标注](./reviews/cabin-live/city.jpg) · [唱片柜](./reviews/cabin-live/music.jpg) · [主厅与影音区](./reviews/cabin-live/hall.jpg)

- 主厅中央是 9 × 4.8 米的城市沙盘。走近桌边时，桥上车数、警务室、巡逻车和事件进度跟随模型投影。演示为 28 秒循环的虚构情景。远离沙盘、操作其他展项或打开菜单时收起标注。手机优先显示事件和巡逻车。
- 后墙地图右侧的落地钟沿用系统时间与拨针调时。右侧书房靠近茶几自动开书，点击左右页翻阅。西窗转角工位、采集台和小车保留作品入口。露台和屋内的采集演示使用同一款摇椅。
- 进门右转，前窗下是唱片柜。柜门、唱片封套、唱臂、茶具和台灯均在 [Blender 脚本](../../assets/blender/cabin_decor.py) 中。唱片机为静态陈设。
- 首屏并行加载角色和建筑。海湾可操作后再请求四个陈设模型和两张地图墙贴图，接近小屋时创建沙盘。旧工位、扫描仪和小车仅保留在原可编辑工程。若重新导出首屏道具，运行 `blender -b --factory-startup --disable-autoexec --python-exit-code 1 -P assets/blender/studio.py -- --export`，再运行 `node assets/blender/pack.cjs`。

## 海湾时光 · 右书柜落地钟与昼夜 · 待验收

2026-12-14　[落地钟近景](./reviews/cabin-clock/clock.jpg) · [手机竖屏](./reviews/cabin-clock/portrait.jpg) · [清晨](./reviews/cabin-clock/bay-dawn.jpg) · [正午](./reviews/cabin-clock/bay-noon.jpg) · [黄昏](./reviews/cabin-clock/bay-dusk.jpg) · [夜晚](./reviews/cabin-clock/bay-night.jpg)

进入 `#/bay` 后从菜单选「前往落地钟」，也可以走到花园门左侧点击钟身或按 E。近景中可以拨动指针、拖时间轴或选时段。预览固定在选择的分钟，确定后接着走时。取消或 Esc 恢复预览前的模式，原来的时间在后台照常推进。「跟随系统时间」可随时恢复本机时间。手动调整只对本次游览有效，不写入设备或账号。

- [落地钟](../../src/experience/world/GrandClock.tsx)和右侧窄书架由 Three.js 在网页内生成，表盘中心 (10.66, 2.38, −9.61)，半径 0.456 米。右柜与钟保留 u 8.88 至 11.28，花园门口不设家具。金鲸、日月轮、双锤和罗盘钟摆与手动调时共用一个表盘。
- [海湾时间](../../src/experience/world/bayTime.ts)驱动[昼夜光照](../../src/experience/world/daylight.ts)，天空、海面反光、草木、玻璃和室内外照明随之变化。四张外景来自同一入口机位。日出日落按固定的美术时段过渡，不使用定位或当地天文数据。
- [影院隔墙](../../assets/blender/cabin_wing.py)端部墙芯和收边退入木包边，消除重合表面的闪烁。已同步独立 Blender 工程和网页 GLB，原有门洞和通道不变。

## 第二阶段 · 网页光影和材质 · 留档

2026-12-14　[网页模型](../../public/models/bay-cabin.glb) · [遮蔽烘焙](../../assets/blender/cabin_export.py) · [墙面和金属](../../src/experience/world/cabinLight.ts) · [梁柱、地板和陈设](../../src/experience/world/Workshop.tsx)

保留第一阶段的建筑外形、三组门和室内通道。以下是网页实际画面，沿用目前的桌椅、挂画和书柜。沙盘、转角工位和新软装尚未接入。

| 机位 | 原画面 | 调整后 | 短时帧率，前 → 后 |
| --- | --- | --- | --- |
| 右翼外墙 | [原图](./reviews/cabin-light/wing-before.jpg) | [杉木、壁灯、檐下高窗](./reviews/cabin-light/wing-after.jpg) | 85.3 → 96.2 |
| 从正门看主厅 | [原图](./reviews/cabin-light/hall-before.jpg) | [檐梁、画灯与柜体投影](./reviews/cabin-light/hall-after.jpg) | 88.6 → 92.7 |
| 书房 | [原图](./reviews/cabin-light/study-before.jpg) | [天窗、坐榻、书本与茶几](./reviews/cabin-light/study-after.jpg) | 96.8 → 105.8 |

在同一台 Intel Iris Xe 设备上用独立 Chrome 无头窗口打开开发版 `#/bay`，1280 × 720、设备像素比 1。仅在测试窗口固定相机。每次切换后预热 6 帧，取 16 个动画帧间隔计算平均帧率。样本较短，用于排查显著掉帧，不代表持续帧率或性能提升。下列数值依次为世界坐标相机位置和目标点。

- 右翼 (34.40, 5.23, −9.12) → (22.35, 5.41, −20.79)
- 主厅 (16.25, 4.96, −17.35) → (16.93, 5.36, −29.76)
- 书房 (24.08, 4.96, −26.09) → (28.16, 4.66, −30.23)

### 光照与后续调整

- 独立后台执行 `blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python assets/blender/cabin.py -- --export` 即可重导。大型静态木构件与墙面在接缝附近增加采样点，用半球 32 条射线计算 0.78 米内的环境遮蔽，存入线性顶点色。门扇、玻璃、发光面不参与遮挡。GLB 共 28 个网格、63,726 个三角形、3,905,424 字节。可编辑工程保持原样。
- 网页沿用原有日照和动态阴影，局部用材质模拟画灯和壁灯的暖色反光、窗格投影及接触阴影。18 处灯晕共用一次绘制。影院实墙下半部不再透入整片窗光，玻璃在斜视时加强天空反射。
- 后续布置沙盘和工位时，同步调整 `pictureWash`、后墙书架、现有沙发及茶几的阴影范围。书房桌面和桌脚参考 `studioPlan.ts` 中的 `reading.table`。灯具若移动，需一并调整相应照明位置与 `glowGeometry`。这些局部投影不会自动追踪改动后的家具。

## 第一阶段 · 书房花园门与影院围护 · 留档

2026-12-14　[独立工程](../../assets/blender/cabin.blend) · [网页模型](../../public/models/bay-cabin.glb) · [右翼立面](./reviews/cabin-structure/wing.png) · [影院内墙](./reviews/cabin-structure/cinema.png) · [花园入口](./reviews/cabin-structure/garden.png)

![去顶核对通道，图中沙盘、桌椅及柜体仅用于核对占地](./reviews/cabin-structure/cutaway.png)

原室内轮廓保持 22.4 × 16 米。站在入口看向后墙时，左侧临海，右后为书房，右前为影音区。局部 u 向右、v 向前，单位为米。Blender 用 (u, −v, 高度)，Three.js 用 (u, 高度, v)，网页原点仍为 (11.9, 2.78, −21.7)。

| 部位 | 本轮定稿坐标与做法 |
| --- | --- |
| 主厅与书房 | 移除 (11.6, −1.2) 的独立柱及对应斜撑。上部木梁连到前后端柱，保留原有主屋脊和檐口。 |
| 书房花园门 | 后墙开口 u 11.85 至 13.65，门中线 12.75，门头相对地坪 2.83。两扇向北开，转轴 v −10.512，左、右轴 u 分别为 11.81、13.69。 |
| 后平台与踏步 | u 11.49 至 14.01。平台自 v −10.50 延伸至 −11.54，三级台阶落到 v −12.74，每级高 0.11、深 0.40。楼板与平台相对地坪高 0.33。 |
| 隔墙 | u 12.95 至 18.60，v −3.29 至 −3.08。墙顶随屋面收口，书房天窗留在隔墙以北。两区分别从隔墙西侧进入。 |
| 影院外立面 | 前墙和东墙下部为暖杉木实墙，上部为窄高窗，窗洞标高 2.59 至 3.164。保留转角柱、深窗台及遮光帘槽。遮光帘开合暂未实现。 |
| 影院内墙 | 海青布面、木护墙与嵌铜幕框。投影面宽 3.2、高 1.8，中心 u 15.81、相对地坪高 2.00，幕面朝 +v。后续媒体层可置于 v −2.982。 |

### 家具与后续模块的边界

Blender 集合 05 只用于核对家具占地，未导入建筑 GLB。网页本阶段沿用现有陈设，书房转角坐榻和手记桌避开后门。幕布、隔墙和高窗属于建筑。音乐剧播放、游戏、互动沙盘、入座及家具精修留待后续阶段。

- 横向沙盘预留 u 1.605 至 10.605、v −7.00 至 −2.20。与后墙地图同一中线 u 6.105，距后墙地柜 2.64 米，距隔墙端头 2.345 米。
- 书房背窗坐榻 u 13.95 至 18.35，侧窗坐榻 v −9.15 至 −5.55，手记桌中心 (15.445, −6.875)。
- 影音座位中心 (14.99, 1.27)、(16.59, 1.27)。音乐和茶柜沿主厅前窗布置，左前实验台在两面窗之间转角，左后保留海景工位。

### 模型生成与核对

使用单独的 Blender 4.2 后台进程。第一条命令会重建工程、网页模型和本轮四张预览，第二条只核对场地。日常打开工程可隐藏 04 看平面，再隐藏 05 看空房。R、S、T、U 分别为后院、右翼外墙、去顶俯视和影院。预览中的局部辅助照明和简化地面不会导入网页。

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python assets/blender/cabin.py -- --save --export --render --views wing cinema cutaway garden
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python assets/blender/terrain_study.py -- --check
```

[东翼脚本](../../assets/blender/cabin_wing.py)为杉木挂板写入窗台下和勒脚处的明暗渐变。[导出脚本](../../assets/blender/cabin_export.py)保留这组顶点色。GLB 共 28 个网格、56,870 个三角形、3,687,548 字节。新增的 CabinGardenLeft、CabinGardenRight 与临海门共用铰轴开合方式。工程和 GLB 默认三组门均关闭，去顶和花园预览开启门扇以便检查净空。

## T1 门窗和靠近开门 · 前一轮留档

2026-12-13　[正门行走预览](./reviews/cabin-t1/openings/main-walk.webp) · [露台门行走预览](./reviews/cabin-t1/openings/terrace-walk.webp) · [Blender 工程](../../assets/blender/cabin.blend) · [网页模型](../../public/models/bay-cabin.glb)

![主厅看向关闭的正门、临海落地窗与露台门](./reviews/cabin-t1/openings/hall-closed.png)

两处门默认关闭。只有 Ray 靠近才打开对应的门，从屋里和屋外走近都有效。停在门槛上时门保持打开。移动镜头或选中远处的目的地不会提前开门。两段 WebP 由网页内实际行走帧组成，使用固定取景，首尾稍作停留以方便对照。

| 位置 | 构造与通行 | 触发及行程 |
| --- | --- | --- |
| 正门 | 柚木双扇、黄铜长执手、浮板和日出嵌饰。上方暗槽藏入木梁，地面无滑杆。净宽 3.60 米 | Ray 距门扇约 3.2 米时开始平移，约 0.53 秒内向左右各收开 1.822 米 |
| 海侧露台门 | 深青铜窄框、通透玻璃、短执手。净宽 2.40 米 | Ray 距门扇扫过的区域约 2.7 米时开始开启，约 0.44 秒内向露台外转 90° |

两处入口梁底距成品地面 3.14 米。落地窗减少了竖向分格，侧门上方原有的两层亮窗合为一层。网页玻璃与海湾天空共用同一张全景贴图，反光随视角变化，不做实时室内镜面反射。

| 实景 | 调整前 | 关闭 | 靠近后 |
| --- | --- | --- | --- |
| 正门 | [原入口](./reviews/cabin-t1/openings/front-in-before.png) | [室内看正门](./reviews/cabin-t1/openings/front-in.png) · [从前廊看](./reviews/cabin-t1/openings/front-out.png) · [拉手与门芯](./reviews/cabin-t1/openings/front-detail.png) | [Ray 走近正门](./reviews/cabin-t1/openings/entry-open.png) |
| 露台门 | [原侧门](./reviews/cabin-t1/openings/terrace-in-before.png) | [室内看露台](./reviews/cabin-t1/openings/terrace-in.png) | [从主厅出去](./reviews/cabin-t1/openings/side-open.png) · [从露台进屋](./reviews/cabin-t1/openings/coast-out.png) · [檐下通道](./reviews/cabin-t1/openings/passage.png) |
| 同机位看两处开口 | [调整前](./reviews/cabin-t1/openings/inside-before.png) | [调整后](./reviews/cabin-t1/openings/inside.png) | [独立模型](./reviews/cabin-t1/openings/inside_model.png) |

### 门控与验收

[门控逻辑](../../src/experience/world/doorMotion.ts) 分别测量两处入口到 Ray 的距离。离开触发区后多留 0.45 米缓冲，在区外停留 0.65 秒后开始合门，约 0.83 秒关完。途中折返会重新打开。近距离优先保证通过，低帧率下也要在 Ray 的行走范围接触门扇之前让出通道。

[网页场景](../../src/experience/world/Cabin.tsx) 在角色移动后逐帧更新四个门扇。打开独立 GLB 时门处于关闭状态，自动开合由网页驱动。Blender 中的四个父对象保留各自的转轴或平移参数。工程默认显示关闭状态，场地脚本导入模型时使用全开状态核对通道。

在仓库根目录运行 `npm test -- --watchAll=false --runInBand src/experience/world/doorMotion.test.js src/experience/player/motion.test.js`。测试覆盖默认关闭、两扇门独立响应、门口停留、关门中折返、不同帧率下快速接近及两处入口往返。网页实景、Blender 与 GLB 另行核对，家具与软装保持上一版。

## T1 临海立面与露台 · 前一轮留档

2026-12-13　[独立 Blender 工程](../../assets/blender/cabin.blend) · [网页建筑 GLB](../../public/models/bay-cabin.glb) · [网页海侧](./reviews/cabin-t1/coastal/west-web.png) · [步道正面](./reviews/cabin-t1/coastal/entry-web.png) · [檐下休息区](./reviews/cabin-t1/coastal/lounge-web.png)

![海侧望向露台，屋脊通长平接，天窗分为三组，休息区位于画面左端](./reviews/cabin-t1/coastal/west-web.png)

### 从前廊走到海边

沿西侧露台经过双扇玻璃门，再向后走到工位窗外，两把椅子和茶桌都在屋檐下。靠窗一侧留作通道。座椅 A、B 和茶桌中心的局部 (u, v) 分别为 (−5.92, −6.95)、(−5.96, −8.80)、(−6.96, −7.91)。整组较上一版向后移动 11.85 米。

[网页座位及碰撞坐标](../../src/experience/world/studioPlan.ts)、[场地示意](./terrain/site.js)与 Blender 集合 05 的占位同步。建筑 GLB 中不重复放置桌椅。网页沿用现有家具，座椅向茶桌内转，靠垫收在弧形椅背内。[从前廊看向露台里端](./reviews/cabin-t1/coastal/porch-web.png)可检查通道。项目中的早期场地截图仍记录旧位置。

![从侧门看向露台里端，靠后短边以木格栅遮蔽，临海一侧敞开](./reviews/cabin-t1/coastal/lounge-web.png)

### 屋面、光线和视野

取消了门廊上方高出主脊约 0.78 米的短屋顶。主脊等高延伸到前檐，保留鲸鱼、放射日出窗和整木门楣。主厅西坡到玻璃墙线处从约 24.4° 放缓至 15.0°，檐口下缘升至楼板上方约 4.34 米，通长檐梁下净高约 4.24 米。浅色遮阳布在木梁下，天窗、立缝、木檐板与钢板沿用同一坡面。

空间处理参考 [AW² 的昆岛六善度假村](https://www.aw2.com/en/projects/hospitality/six-senses-con-dao-vietnam/) 兼顾开阔海景和私密性的做法，以及 [迪沙鲁海岸 One&Only 的木屏风与格栅](https://next.archnet.org/sites/21737)。这里把格栅放在短边和转角，海侧长边改用细横索和木扶手。栏外花槽避开座位正前方。

| 座位 A 正西视线 | 上版外檐 | 本版外檐 |
| --- | --- | --- |
| 坐姿，眼高 1.21 米 | 34.9° | 45.4° |
| 站姿，眼高 1.60 米 | 29.7° | 41.6° |

仰角指水平线至上方第一处屋檐遮挡，以 Three.js 射线检测建筑 GLB。网页实景使用临时取景机位，未改变游戏相机控制。[坐姿海景](./reviews/cabin-t1/coastal/seated-web.png)与[独立模型同机位对照](./reviews/cabin-t1/coastal/seated.png)分开留档，后者使用简化的海平线。

![入口保留 AY 整木门楣与日出窗，左侧屋檐在玻璃墙上方放缓](./reviews/cabin-t1/coastal/entry-web.png)

Blender 成片可分别查看[步道正面](./reviews/cabin-t1/coastal/front.png)、[西侧正视](./reviews/cabin-t1/coastal/broadside.png)、[左前方鸟瞰](./reviews/cabin-t1/coastal/porch.png)与[座位近景](./reviews/cabin-t1/coastal/veranda.png)。

### 已保留的入口尺度

室内仍为 22.40 × 16.00 米。两侧木柱和铁件沿落地窗墙线布置，原门洞、过道和柱脚位置保持不变。木门楣为 9.52 × 1.27 米的整木构件，横跨两根木柱。AY 沿用网页页眉标志的 56 × 36 坐标，Y 的末笔竖直，金点与字脚对齐。日出窗净宽 6.04 米，弧顶高 2.04 米。

历史对照保留[初版](./reviews/cabin-t1/front.png)、[第一轮返修](./reviews/cabin-t1/facade/front.png)、[门楣近景](./reviews/cabin-t1/facade/entry.png)、[第一轮坐姿视野](./reviews/cabin-t1/facade/seated.png)及[最初坐姿视野](./reviews/cabin-t1/facade/seated-before.png)。

## 网页联调

[bay-cabin.glb](../../public/models/bay-cabin.glb) 使用米和 Y 向上坐标，(x, y, z) = (u, 相对场地地坪的高度, v)。所有网格变换均已烘焙。网页只需将根节点平移至 (11.9, 2.78, -21.7)，无需缩放或旋转。楼面局部 y = 0.33。

- 固定节点按 `CabinBase*`（平台、基础、台阶、栏杆和檐柱）、`CabinLower*`（墙、门套和低窗）、`CabinUpper*`（屋顶、梁、山墙、高窗和天窗）分组。正门和露台门分别用 `CabinEntry*` 和 `CabinTerrace*`，每个活动网格在 glTF 的 extras 中记录 `leaf`、`pivot`、`slide` 和 `swing`。平移量用米，转角用弧度。
- 材质包括 `Wood`、`Stone`、`Metal`、`Roof`、`Glass`、`Glow`、`Opal`、`Ceramic` 和 `Leaves`。保留线性顶点色 `COLOR_0` 和平滑法线。普通玻璃为 `CabinLowerGlass` 和 `CabinUpperGlass`，半圆窗为 `CabinUpperOpal`，门灯为 `CabinLowerGlow`。信箱单独合并为 `CabinMailMetal`。
- 模型有 17 个固定网格、14 个随门扇运动的网格，每个网格一个图元，共 117,938 个三角形，4,982,972 字节。GLB 省略渲染倒角、家具占位、坡地、光源、相机和标注。
- 花箱垂藤、吊篮蕨叶和门前盆栽共用 `CabinLowerLeaves`。脚本用 `Blade` 顶点属性记录叶片的横向位置和生长方向，导出为 `TEXCOORD_0` 供网页绘制叶脉。花瓣坐标固定为零。该网格通过 `KHR_mesh_quantization` 压缩法线，顶点位置仍保留单精度。
- 已通过 Three.js 加载测试。用射线穿过正门、海侧门，抽查楼面和三级踏面高度，并检查主屋脊是否等高、西坡天窗以外的屋面是否连续。场地脚本的 `--check` 核对了四处边界、两个门中心和前廊衔接。

## T0 扩建与通长屋檐 · 已确认的尺度

T0 固定西侧海景窗和前门所在的外墙线，向右、向后扩建。室内外墙围合尺寸为 **22.40 × 16.00 米**，面积 358.40 平方米，露台与前廊另计。家具保持原尺寸，主厅从入口到后墙依次留出通行区、会客区，右边增加单人阅读位，书房保留独立的窗边坐榻和手记桌。以下为 T0 留档。

从步道看，主屋左坡从屋脊连续落到临海篱笆上方，露台休息区由主屋檐遮蔽。屋脊结构线相对地坪约 9.80 米，主厅中间横梁下的净高从初版约 3.45 米增加至 4.23 米。入口和海侧高窗与屋面天窗共同采光。

![从步道看主屋左坡延伸到露台，前门位于山墙下，台阶靠右](./reviews/cabin-t0/front.png)

### 平面与行走路线

![正交平面，单位米。左侧整条为露台，右上是室内，下方是前廊和台阶](./reviews/cabin-t0/plan.png)

右前方三级台阶接入前廊。从前门进屋后，左转穿过双扇玻璃门就能到露台，再沿屋檐走回前廊。两扇门向外开启 90°，门洞净宽 2.40 米，地面齐平，门扇可在工程中绕各自的铰轴旋转。侧窗与靠后墙的转角窗保留工位看向室外的视线。

![从前左方看露台、开着的侧门和前廊交会处](./reviews/cabin-t0/porch.png)

![从主厅看向露台，侧门中间整段可以通行](./reviews/cabin-t0/passage.png)

### 露台与坡地

西侧露台保持水平。坡地从室内西墙向海侧下降 0.96 米，露台西沿离地 1.29 米。两排共 20 个石柱脚嵌入坡面，柱子托住纵梁与横向搁栅，外排增加纵横斜撑。五根高檐柱在外排柱脚上方支承通长檐梁。该木架用于游戏场景比例评审。

![临海低机位，可看到坡地、石柱脚、架空木柱、斜撑和屋檐](./reviews/cabin-t0/coast.png)

### 室内与视线

主厅和工位共用 15.20 米宽的挑高空间，右侧为 7.20 米宽的阳光书房。后墙绿色矩形标出海湾地图的位置，西窗外橙色椅背标出预留的扫描演示对象。家具只用于判断尺度，手记、扫描演示和网页交互尚未接入。

![从前门看西侧工位、主厅木梁与书房](./reviews/cabin-t0/hall.png)

![从工位旁看西侧休息区。两把椅子和茶桌都在玻璃外的檐下](./reviews/cabin-t0/window.png)

## 地形对接

Blender 以米为单位，局部坐标为 (x, y, z) = (u, −v, 相对地坪高度)，向右为 +u，向前为 +v。网页世界坐标为 (11.90 + u, 2.78 + z, −21.70 + v)。下表按外墙面及板边列出，屋檐另有出挑。

| 部位 | 横向 u（米） | 前后 v（米） | 尺寸或位置 |
| --- | --- | --- | --- |
| 整板 | −8.40 至 18.80 | −10.50 至 7.90 | 27.20 × 18.40，世界 Y = 3.11 |
| 室内 | −3.60 至 18.80 | −10.50 至 5.50 | 22.40 × 16.00 |
| 主厅含海景工位 | −3.60 至 11.60 | −10.50 至 5.50 | 跨宽 15.20 |
| 阳光书房 | 11.60 至 18.80 | −10.50 至 5.50 | 跨宽 7.20 |
| 西侧户外露台 | −8.40 至 −3.60 | −10.50 至 7.90 | 4.80 × 18.40 |
| 右侧前廊 | −3.60 至 18.80 | 5.50 至 7.90 | 22.40 × 2.40 |
| 正门 | 2.20 至 5.80 | 5.50 | 中心 (4.00, 5.50)，世界 XZ (15.90, −16.20) |
| 玻璃侧门 | −3.60 | −3.70 至 −1.30 | 中心 (−3.60, −2.50)，世界 XZ (8.30, −24.20) |
| 右前台阶 | −0.40 至 18.80 | 7.90 至 9.10 | 宽 19.20，外沿落地中点世界 XYZ (21.10, 2.78, −12.60) |

台阶每级深 0.40 米、高 0.11 米，由外到内踏面世界 Y 分别为 2.89、3.00、3.11。坡地相对高度为 `clamp(-0.96 + 0.2 × (u + 8.4), -0.96, 0)`。T0 露台椅 A 的中心在 (−5.92, −6.95)，面向西偏后，书桌旁向西可见椅背。

## 查看与核查

- 在 Blender 4.2 中隐藏集合 04 可俯看平面，隐藏 05 可单独检查建筑，集合 08 为局部预览坡地。相机 A 至 I 依次为鸟瞰、主厅、平面、工位、海侧木架、侧门、步道正面、入口和檐下。J 和 K 位于座位 A 的坐姿、站姿视点，L 为前廊斜视，M 正对西立面，N 从侧门望向座椅。渲染平面时隐藏 04，显示 07。
- 建模脚本核对外墙及板边、台阶、柱脚与坡面的关系、侧门净宽。沿前门、工位、书房、侧门、露台回前廊和会客区六段路线，以最多 5 厘米的间距按 Ray 的 0.63 米避让半径检查占位体。在工位与座椅之间检查直视路径，并从当前两把椅子及上一版的两个座位中心分别检查坐姿及站姿的水平、向上视线。
- 网页移动测试核对新位置避让、旧位置通行和窗边通道。场地脚本从地形规划读取茶桌与座椅坐标，并对照 Blender 工程。
- 相机 O、P、Q 分别用于[主厅](./reviews/cabin-t1/openings/inside_model.png)、[正门](./reviews/cabin-t1/openings/entrance.png)、[露台门](./reviews/cabin-t1/openings/sea_door.png)的独立模型预览。
- [建模入口](../../assets/blender/cabin.py) 调用[门窗与活动门扇](../../assets/blender/cabin_openings.py)、[外壳细化](../../assets/blender/cabin_detail.py)、[前廊和字标](../../assets/blender/cabin_front.py)、[临海露台与遮阳](../../assets/blender/cabin_veranda.py)、[同机位视野对照](../../assets/blender/cabin_review.py)和[分组网格导出](../../assets/blender/cabin_export.py)。在仓库根目录用独立后台进程运行下方命令。默认只在内存中生成并检查模型。追加 `--save` 会覆盖工程，`--export` 会从脚本生成的模型覆盖 GLB，`--render --views inside_model entrance sea_door` 会更新 openings 目录的三张独立模型预览。手工编辑后请先保留副本。

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python assets/blender/cabin.py --
```
