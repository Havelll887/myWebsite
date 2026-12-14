# 曦光海湾 · 主厅地图墙

![17:52 从主厅正面看向地图墙](./front.jpg)

[18:00 搪瓷壁灯近景](./lamp.jpg) · [10:08 新钟壳与右侧陈设近景](./regulator.jpg)

[文章七册](./books.jpg) · [左柜、星图浑仪与竹芋](./library.jpg) · [右柜、绿萝与帆船](./vine.jpg)

以上均在独立的 Three.js 场景中渲染，使用现有 `bay-cabin.glb`、`Cabin`、`GrandClock`、`clockShelf` 及昼夜光照。独立预览在内存中装入替换件，未改动共享页面。只展示后墙一排，未载入旧沙发区或新沙盘。

三盏[搪瓷壁灯](../../../../src/experience/world/mapwall/lights.ts)的灯罩直径为 0.524 米，下沿高度为 3.749 米。灯罩中心位于 u 2.125、4.955、7.255，v −9.935。黄铜弯臂、海青色灯罩和乳白玻璃共用原来的五金和发光批次。画面与亚麻衬板使用同一组灯位计算光斑。柜体按板材长边区分木纹方向，书脊、陶器和衬板单独着色。

## 位置与交接

小屋局部坐标以米计，顺序为 (u, y, v)。+u 向右，+v 朝正门，地面 y = 0.33。所有高度均已包含地面偏移。

| 部位 | 位置或外包围 |
| --- | --- |
| [MapWall](../../../../src/experience/world/mapwall/index.tsx) 含五金、画灯 | u 0.91 至 8.88，y 0.33 至 4.12，v −10.30 至 −9.64 |
| 左柜 | 中线 u 2.125，顶面 y 3.1185。底座和柜肩横线沿用右柜的 y 0.415、0.849 |
| 图框 | 宽 4.80，高 2.13，中心 (6.105, 2.435, −10.237)，与沙盘同轴 |
| 地图画面 | 宽 4.61，高 1.95，正面朝 +v。物件名为 `DawnBayChart` |
| 原右窄书架 | 柜体和抽屉保留。顶线挑出至 u 8.8695，新衬板收至 8.864。加入可选陈设后整个 MapWall 最右到 u 9.963，垂叶到 v −9.555，仍在原右柜范围内 |
| 平顶钟 | 高 3.50，最宽 1.02，u 10.15 至 11.17，y 0.33 至 3.83，v 约 −10.146 至 −9.578。原花园门和钟柜碰撞不变 |
| 通行 | 地柜至沙盘预留边 v −7.00 的净距为 2.64 |

主窗口验收后可按下列顺序挂接。

1. 在 `Studio.tsx` 从 `./mapwall` 引入 `MapWall`，把 `<MapWall withCompanion />` 放入已有 `position-y={-0.33}` 的组，与 `GrandClock` 同级。若独立挂载，父组世界位置用 `[studio.x, studio.floor, studio.z]`。移除旧方图平面、`survey` 纹理及其生成和释放逻辑。
2. 在 `furnish.ts` 移除 `bookshelf` 的两次摆放、柜顶、方图框及旧三盏画灯，保留原 `clockShelf(b)`。要启用新版书、垂藤、帆船和拉手饰圈，保留 `clockShelf` 到顶部橡木板为止，移除从 `const colors` 开始到函数末尾的旧陈设。若保留旧陈设则省略 `withCompanion`。沙发区由主窗口随沙盘协调。
3. 在 `land.ts` 仅将旧两书柜的碰撞替换为 `obstacle(4.895, -9.97, 3.985, 0.33)`。后墙地面接触阴影相应对齐这段连续地柜。衬板已包含图框阴影和两盏图灯的光斑，共享墙面可保留左架上方的洗墙光，清理旧方图阴影和旧中间两束光。原花园门和右侧碰撞不用调整。

## 钟壳替换

只挂一个 `GrandClock`。保留现有 `BayTime`、表盘基座、八角罗盘摆锤、指针动画、选时界面及 `bayHit: 'clock'`。平顶钟使用静态日出横楣，原日月轮槽为空。独立预览对在用代码做了以下内存适配，主窗口挂接时需一起应用。

1. 在 `clockPlan.ts` 重新导出 [regulatorPlan.ts](../../../../src/experience/world/mapwall/regulatorPlan.ts) 的 `regulatorFace as clockFace`。新表盘中心 (10.66, 3.065, −9.61)，半径 0.35112。这样点击、站位和提示共用一个坐标。
2. 在 `clockCase.ts` 保留原 `dial` 绘制使用的设计半径 0.456 和原设计轴高 2.05。把原先从 `clockFace.radius` 取的基座半径固定为 0.456，避免缩放两遍。`clockCase()` 直接返回 [regulator.ts](../../../../src/experience/world/mapwall/regulator.ts) 的 `fitRegulator(dial, pendulum(), pivot.y)`。函数接管传入的摆锤几何，按新轴长接入多杆，复用原圆盘与浮雕。
3. 在 `GrandClock.tsx` 从新配置 `regulator` 取 `pivot` 和 `suspension`。钟摆角度用 `regulator.amplitude * Math.sin(clock.elapsedTime * Math.sqrt(9.81 / regulator.length))`。材质中将减去轴心后的 `face` 除以 `regulator.dialScale`，摆锤反光原点改成 `-regulator.length`。预览中竖纹区为 |x| > 0.33、y 0.53 至 3.14，横楣阴影高度 3.13。
4. 在 `player/clockView.ts` 使用 `regulator.view.centerY` 和 `regulator.view.halfHeight` 替代原 1.83、1.79，保留手机面板避让及透视投影。

## 画面与互动锚点

[plan.ts](../../../../src/experience/world/mapwall/plan.ts) 导出的小屋局部坐标可直接加上 `studio` 原点。仅留坐标，未注册点击、导航或菜单。

| 导出值 | (u, y, v) |
| --- | --- |
| `mapWall.stand` 建议驻足点 | (6.105, 0.330, −8.32) |
| `mapAnchors.chart` 画面中心 | (6.105, 2.435, −10.18) |
| `mapAnchors.lighthouse` 灯塔 | (5.056, 2.093, −10.18) |
| `mapAnchors.workshop` 工坊 | (5.415, 3.022, −10.18) |
| `mapAnchors.cabin` 小屋 | (6.567, 2.812, −10.18) |
| `mapAnchors.pier` 码头 | (6.766, 2.302, −10.18) |

地图自海上向东望，北在左，上方为东。岸线、沙滩宽度、道路、村落和地标取自 `land.ts`，建筑按插画需要放大。现有数据没有单列离岸岛屿，图中保留灯塔岬和岸礁，鲸与帆船是装饰。

## 作者藏书与预览挂接

[左书柜第二层右格](./books.jpg)放置七册作者藏书。按提供的文章截图从新到旧排列。七册统一高 0.416 米，象牙白书脊配海青题签和包铜书挡，海湾日出从左至右贯穿全套。书脊正中保留中文短题，上下分别印技术名和卷号。每册的完整标题由 [articles.ts](../../../../src/experience/world/mapwall/articles.ts) 保存。书与其他陈设共用一个网格，没有额外的点击层。

从 `./mapwall` 导入 `articleBooks`。每册的 `anchor` 是凸面书脊中心，`hitSize` 是以该点为中心的宽、高、深，单位为米，坐标空间与地图一致。后续如接入阅读器，可用局部射线与七个包围盒相交，按 `title` 关联原文。当前仅有模型与元数据，未设文章地址、点击事件或弹窗。

## 资源与验证

- MapWall 共 55,568 个三角面，含右柜替换陈设为 79,034 面，主画面仍为 4 批绘制。整钟约 13,795 面。复用房间木纹、原钟机芯和昼夜参数，无新增实时光源或逐帧回调。
- [海图贴图](../../../../public/models/cabin-mapwall-chart.webp) 为 2048 × 864 的 WebP，约 593 KiB。罗盘缩至首版的 60%。页面直接加载成品。地标位置变化时，用 [chart.cjs](./chart.cjs) 重新烘图，保持插画和锚点使用同一投影。生成环境需要 `ts-node`、`@napi-rs/canvas`、Georgia 与 Noto Serif SC。在项目根目录执行 `node docs/dawn-bay/reviews/cabin-mapwall/chart.cjs` 即可。
- [书柜贴图](../../../../public/models/cabin-mapwall-shelf.webp) 为 2048 × 1024 的 WebP，约 621 KiB。书脊、纸页、两种植物的叶脉、星图球和标本盒纸签共用这张图。修改短题或排序后，在与海图相同的环境执行 `node docs/dawn-bay/reviews/cabin-mapwall/shelf.cjs` 重新生成。
- 已逐册验证七个书脊中心的射线命中、图集槽位和选取区域间距。已通过模块 TypeScript、ESLint、几何外包围、锚点和摆锤全行程检查。离屏 WebGL 渲染覆盖正午、傍晚和夜间，检查了时分针角度和钟面射线命中。桌面及竖屏分别用 `ClockView` 回算 12 个整点的指向与半径。共享页面联调与行走测试留待合并阶段。
