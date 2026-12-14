# 曦光海湾 · 主厅沙盘

![第 9.6 秒，扫光越过滨海下穿道，西侧切入孪生色，河口仍保持自然色](./dusk.png)

在项目根目录运行 `node docs/dawn-bay/reviews/cabin-diorama/preview.cjs`，再用浏览器打开同目录的 [diorama.html](./diorama.html)。生成器复用已安装的 Three.js 和 TypeScript，把独立预览写入本地 HTML。该文件含依赖代码，不入库。无需 Web 服务。

拖动旋转，滚轮缩放，空格暂停或继续，L 切换白天、夜晚和黄昏。颜色随事件自动切换。追加 `?t=9.6&day=0.19` 可复现上图。预览默认从第 3 秒播放，系统设置减少动态效果时停在第 10.5 秒，可按空格播放。

## 模拟过程

每轮 28 秒。下穿道的水深、近 12 秒曲线、警戒圈和道路状态共用同一组模拟数据。西山雨强也是模拟值。桥上车数按当前模型车辆位置统计，抢险车标签跟随车辆。所有读数和警情仅用于演示，没有接入真实数据。

| 时刻 | 场景 |
| --- | --- |
| 0 至 6 秒 | 自然色。抢险车从低路抵达东端，雨势增强。 |
| 6 至 9 秒 | 橙色积水预警。扫光从西侧山地向河口行进。 |
| 9 至 21 秒 | 红色积水警情，低路封闭。第 10 秒点亮海青色绕行路线。第 13 秒全域进入孪生色。 |
| 21 至 28 秒 | 抢险车归队，水位回落。第 23 秒开始反向扫光，第 24 秒解除警情，恢复自然色后进入下一轮。 |

监测和调度联动参考[福州市住建局的全息治水沙盘介绍](https://zjj.fuzhou.gov.cn/zwgk/dtxx/202604/t20260429_5315839.htm)。场景标签采用[ArcGIS 三维标注示例](https://developers.arcgis.com/web-scene-specification/objects/labelSymbol3D/)的偏移和引线思路。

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
| 高度 | 台面距地面 0.80，水面 y 1.13，含山林的最高点约 y 2.467 |
| Ray 正面停靠点 | `dioramaPlan.approach` 在 (6.105, 0.33, −1.25)，面向 −z |
| 总览目标 | `dioramaPlan.focus` 在 (6.105, 1.27, −4.60) |
| 互动锚点 | `table.anchors.surface` 在水面中心，`table.anchors.flood` 在低路 (4.745, 1.194, −4.19) |
| 车辆和警情 | `table.anchors.van` 为移动抢险车。可从 `table.telemetry` 读取当前水深、雨强、阶段及在桥车数。 |

交互锚点可用 `getWorldPosition` 读取世界位置。碰撞、Ray 导航和入口交互留给主窗口统一接入，接入前需核对原沙发茶几及其局部投影。模块本身不创建灯光、相机、计时器或常驻界面。

## 独立核对

- 执行 `npm test -- --watchAll=false --runTestsByPath src/experience/world/diorama/diorama.test.js`，检查事件时序、警情标签、双向扫光、两处下穿净空、外形和锚点。
- 上图为 2048 × 1152 独立 Chrome WebGL 渲染。第 9.6 秒剔除预览接影地面，沙盘主画面 16 次绘制、63,914 个三角形和 100 个灯光点，不含阴影通道和 SVG 标签。未测整屋帧率。
