# 曦光海湾 · 露台与公共区软装 01

![从海侧看藤椅与茶桌，右上为前窗唱片茶柜，右下为入户织毯](./preview.jpg)

[独立模型](../../../../public/models/cabin-decor.glb) · [后台建模](../../../../assets/blender/cabin_decor.py) · [预览脚本](../../../../assets/blender/cabin_decor_preview.py) · [Three.js 检查](./check.mjs)

预览用 Blender Cycles 读回网页 GLB，与现有 bay-cabin.glb 在临时场景中同框。主相机从海面方向越过栏杆看向屋内。仅预览使用斜阳和柔光。灯罩用自发光材质。模型无灯、相机、动画及外部贴图，未接入网页或角色逻辑。

## 挂接与占地

将 `/models/cabin-decor.glb` 的 scene 与建筑 GLB 挂在同一小屋局部父节点下，保持单位变换。下面均为 Three.js 米制小屋坐标，X 为 u，Z 为 v，向正门为 +Z。各根节点原点在成品地面 Y = 0.33，已含地面高度。接入时停用 furnish.ts 中原有 lounge 双椅、茶几和桌上书本，保留其他区域的内容。避免重复创建已有碰撞体。

| 根节点 | 中心 X，Z | X 范围 | Z 范围 | 最高 Y | 建议碰撞半宽、半深 |
| --- | --- | --- | --- | --- | --- |
| TerraceChairA | −5.92，−6.95 | −6.427 ～ −5.413 | −7.465 ～ −6.423 | 1.361 | 沿用 0.53，0.53 |
| TerraceChairB | −5.96，−8.80 | −6.472 ～ −5.442 | −9.320 ～ −8.282 | 1.361 | 沿用 0.53，0.53 |
| TerraceTable | −6.96，−7.91 | −7.762 ～ −6.158 | −8.712 ～ −7.108 | 1.062 | 沿用 0.45，0.45，圆毯可踩 |
| TerraceDaisies | −6.38，−6.25 | −6.599 ～ −6.192 | −6.430 ～ −6.032 | 0.923 | 新增 0.22，0.22 |
| FrontWindowConsole | 9.40，4.855 | 8.25 ～ 10.55 | 4.62 ～ 5.09 | 1.663 | 新增 1.15，0.235 |
| EntryRunner | 4.00，4.275 | 2.571 ～ 5.429 | 3.54 ～ 5.01 | 0.354 | 可踩，无阻挡 |

表中包围包含纺织物、茶具、摆件及灯罩。茶柜木台面距地 0.76 米，柜子朝 −Z，台面宽 2.30 米，深 0.47 米。入户毯靠门侧距正门中心线 0.49 米，图案朝来客。新碰撞仅为接入建议，尚未写入 land.ts。

## 第一把椅子与交互锚点

`TerraceChairA` 可单独用于 3DGS 手持和视频采集模拟。藤架、座垫、太阳靠枕、条纹毯与落座参考点全部在同一根节点下。原点为椅心地面，本地 +Y 朝上，+Z 为坐向。归零后本地包围约为 X −0.487 ～ 0.533，Y 0 ～ 1.031，Z −0.474 ～ 0.451。复用时克隆整棵子树，保留 GLB 中的材质与顶点色。

```js
const chair = decor.scene.getObjectByName('TerraceChairA').clone(true);
chair.position.set(0, 0, 0);
chair.quaternion.identity();
chair.updateMatrixWorld(true);
```

- `TerraceChairASeat` 和 `TerraceChairBSeat` 都在各自椅内 (0, 0.48, 0.09)，表示座垫上表面，坐高 0.48 米。A、B 的小屋局部 Y 轴转角分别为 −2.05 和 −0.895 弧度，坐向分别为 (−0.8874, 0, −0.4611) 与 (−0.7802, 0, 0.6255)。可用锚点的 getWorldPosition 和 getWorldDirection 取父节点变换后的坐点与朝向。骨盆偏移由 Ray 的后续坐姿决定。
- `TeaService` 在茶盘中心 (−6.96, 0.782, −7.91)。茶饮与玻璃分开批绘，保留透明材质。
- `FrontWindowVinyl` 位于唱片轴心 (10.173, 1.20, 4.85)，后续可绕该节点本地 Y 轴旋转黑胶。`FrontWindowTea` 在茶柜托盘内 (9.129, 1.12, 4.855)。

## 复现与独立验证

仓库根目录使用 Blender 4.2 的全新后台进程。第一行重建专属 GLB，第二行只检查导出物，第三行生成本页合图。

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python assets/blender/cabin_decor.py -- --export
node docs/dawn-bay/reviews/cabin-decor/check.mjs
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python assets/blender/cabin_decor_preview.py
```

GLB 共 1,987,812 字节、56,509 个三角形、14 个单材质网格。已用项目 Three.js GLTFLoader 校验坐向、坐点向下射线、椅子独立克隆、柜体边界与各个锚点。对西门接近、窗侧通行、前廊返回、正门和影院五条路线按至多 5 厘米步长抽查，最近处距本模块实物包围 0.679 米，超过 Ray 的 0.63 米避让半径。结果仅覆盖本模块。网页实时日夜观感和实际行走留待整合后核对。
