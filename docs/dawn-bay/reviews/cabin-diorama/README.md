# 曦光海湾 · 主厅沙盘

![第 10 秒，巡逻警车从西山警务室驶向滨海站西广场，扫光越过车站](./dusk.png)

在项目根目录运行 `node docs/dawn-bay/reviews/cabin-diorama/preview.cjs`，再用浏览器打开同目录的 [diorama.html](./diorama.html)。生成器复用已安装的 Three.js 和 TypeScript，把独立预览写入本地 HTML。该文件含依赖代码，不入库。无需 Web 服务。

拖动旋转，滚轮缩放，空格暂停或继续，L 切换白天、夜晚和黄昏。颜色随事件自动切换。追加 `?t=10&day=0.19` 可复现上图。预览默认从第 3 秒播放，系统设置减少动态效果时停在第 10.5 秒，可按空格播放。

## 模拟过程

每轮 28 秒，演示滨海站西广场一次虚构的接处警过程。桥上车数按模型车辆位置统计。警务室、站前广场和巡逻警车的标签均随场景投影。没有接入真实警情或人员数据。

| 时刻 | 场景 |
| --- | --- |
| 0 至 4 秒 | 巡逻警车返回西山警务室，两名行人走近广场中心。 |
| 4 至 6 秒 | 两人发生口角，橙色提示标出位置。 |
| 6 至 8 秒 | 出现短暂推搡，警务室接警。扫光开始从西侧山地向河口行进。 |
| 8 至 16 秒 | 巡逻警车沿海青色路线前往广场。第 13 秒全域进入孪生色。 |
| 16 至 21 秒 | 警车到场，民警走向广场劝阻，双方分开。 |
| 21 至 28 秒 | 进度显示办结，民警走回警车。第 23 秒反向扫光，警车沿另一条路返回。 |

场景标签采用[ArcGIS 三维标注示例](https://developers.arcgis.com/web-scene-specification/objects/labelSymbol3D/)的偏移和引线思路。

## 挂接

[Three.js 工厂](../../../../src/experience/world/diorama/index.ts) 生成独立对象。下例中的 `cabin` 为小屋局部坐标组，已有平移。沙盘已设好相对于小屋的位置，无需另加地坪高度、旋转或缩放。

```ts
import { createDiorama } from './diorama';
import { createDioramaLabels } from './diorama/labels';

const table = createDiorama();
cabin.add(table.root);
// 进入沙盘特写时挂载，overlay 与画布等大且有定位上下文
const labels = createDioramaLabels(overlay, table);

// 由宿主在可见时传入经过秒数和 0 至 1 的日光比例
table.update(elapsedSeconds, daylight);
// 相机和模型世界矩阵更新后投影
labels.update(camera);

// 卸载时移除节点并释放材质、几何与纹理
labels.dispose();
table.dispose();
```

以下为小屋局部坐标，单位为米。x 对应 u，z 对应 v，正门方向为 +z。

| 部位 | 坐标或尺寸 |
| --- | --- |
| 地面中心 | (6.105, 0.33, −4.60) |
| 底座占地与建议碰撞范围 | x 1.605 至 10.605，z −7 至 −2.2，半宽 4.5，半深 2.4 |
| 高度 | 台面距地面 0.80，水面 y 1.13，含山林的最高点约 y 2.45 |
| Ray 正面停靠点 | `dioramaPlan.approach` 在 (6.105, 0.33, −1.25)，面向 −z |
| 总览目标 | `dioramaPlan.focus` 在 (6.105, 1.27, −4.60) |
| 互动锚点 | `table.anchors.surface` 在水面中心，`table.anchors.plaza` 在滨海站西广场 (6.437, 1.194, −3.463) |
| 车辆和警情 | `table.anchors.patrol` 为巡逻警车。`table.telemetry` 提供当前阶段、行程进度、扫光位置和在桥车数。 |

交互锚点可用 `getWorldPosition` 读取世界位置。碰撞、Ray 导航和入口交互留给主窗口统一接入，接入前需核对原沙发茶几及其局部投影。模块本身不创建灯光、相机、计时器或常驻界面。

## 独立核对

- 执行 `npm test -- --watchAll=false --runTestsByPath src/experience/world/diorama/diorama.test.js`，检查人物动作、事件时序、警情标签、双向扫光、两处下穿净空、外形和锚点。
- 上图为 2048 × 1152 独立 Chrome WebGL 渲染。第 10 秒剔除预览接影地面，沙盘主画面 17 次绘制、63,486 个三角形和 100 个灯光点，不含阴影通道和 SVG 标签。未测整屋帧率。
