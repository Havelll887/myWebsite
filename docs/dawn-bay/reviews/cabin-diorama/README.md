# 曦光海湾 · 主厅沙盘

![黄昏，第 16 秒，低洼道路积水，救援车沿海青色箭头返回](./dusk.png)

在项目根目录运行 `node docs/dawn-bay/reviews/cabin-diorama/preview.cjs`，再用浏览器打开同目录的 [diorama.html](./diorama.html)。生成器复用已安装的 Three.js 和 TypeScript，把独立预览写入本地 HTML。该文件含依赖代码，不入库。无需 Web 服务。

拖动旋转，滚轮缩放，空格暂停或继续，L 切换白天、夜晚和黄昏。追加 `?t=16&day=0.19` 可复现上图的固定时刻。灯光和相机仅用于独立验收。

## 模拟过程

每轮 28 秒。前 6 秒橙色救援车经低路抵达东端。第 6 秒红色断线和警示环亮起，随后出现积水。第 10 秒海青色箭头引导车辆绕行，约第 21 秒返回西端。水位回落，第 24 秒取消警示，下一轮恢复走低路。桥面车流和双站列车独立运行。全部为虚构演示，未连接真实路况或水位数据。

## 挂接

[Three.js 工厂](../../../../src/experience/world/diorama/index.ts) 生成独立对象。下例中的 `cabin` 为小屋局部坐标组，已有平移。沙盘已设好相对于小屋的位置，无需另加地坪高度、旋转或缩放。

```ts
import { createDiorama } from './diorama';

const table = createDiorama();
cabin.add(table.root);

// 由宿主在可见时传入经过秒数和 0 至 1 的日光比例
table.update(elapsedSeconds, daylight);

// 卸载时移除节点并释放材质、几何与纹理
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

交互锚点可用 `getWorldPosition` 读取世界位置。碰撞、Ray 导航和入口交互留给主窗口统一接入，接入前需核对原沙发茶几及其局部投影。模块本身不创建灯光、相机、计时器或常驻界面。

## 独立核对

- 执行 `npm test -- --watchAll=false --runTestsByPath src/experience/world/diorama/diorama.test.js`，检查事件时序、两处下穿净空、外形和锚点。
- 2048 × 1152 独立 Chrome WebGL 渲染，日间预警、黄昏绕行和夜间恢复均能绘制。剔除预览接影地面，沙盘主画面约 10 至 14 次绘制，峰值 63,936 个三角形和 100 个灯光点，不含阴影通道。未测整屋帧率。
