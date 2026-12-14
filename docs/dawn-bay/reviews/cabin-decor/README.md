# 曦光海湾 · 露台与公共区软装 06

![两把柚木摇椅面向海，米白长垫从靠背铺到脚端](./preview.jpg)

[独立模型](../../../../public/models/cabin-decor.glb) · [后台建模](../../../../assets/blender/cabin_decor.py) · [预览脚本](../../../../assets/blender/cabin_decor_preview.py) · [Three.js 检查](./check.mjs)

预览用 Blender Cycles 读回网页 GLB，与现有 bay-cabin.glb 在临时场景中同框。主相机从海面方向越过栏杆看向屋内。仅预览使用斜阳和柔光。灯罩用自发光材质。模型无灯、相机、动画及外部贴图，未接入网页或角色逻辑。

### 柚木摇椅

[摇脚侧面](./rocker.jpg) · [上一版摆位试排](./layout-study.jpg)

本版独立 GLB 采用上轮试排的朝海摆位。两把椅子分别向内转约 8° 和 9.5°，茶桌在两侧扶手之间。每把椅子有两条柚木弧形摇脚，接触弧半径为 1.39 米。静止时两侧都在局部 Z = 0 处触地。木地板上的椭圆编织毯避开四条摇脚。侧面图仅展示 B 椅，临时隐藏 A 椅、茶桌和花盆。

垫套参考 [Ottena 的分段长垫](https://www.ottena.co.uk/steamer-chair-cushion) 和 [Fritz Hansen 的绑带式椅垫](https://fritzhansen.com/products/barriere-cushion-for-steamer-deck-chair-barchacus)。依现有椅架重新建模，靠背、坐面与腿托以布带相连，常规厚度约 5.2 厘米。长垫靠近滚边处增加一道压缝。

模型内嵌五张 256 × 256 的 PNG。细帆布、斜纹黄麻和柚木各有一张颜色贴图，帆布和黄麻另有各自的法线贴图。两把椅子的铰钉、垫圈和摇脚铜件分别合并到 `TerraceChairABrass` 和 `TerraceChairBBrass`。茶盘与茶饮共用 `CitrusTea` 网格，玻璃单独透明绘制。接入时保留 GLB 材质、顶点色和法线贴图。

## 挂接与占地

将 `/models/cabin-decor.glb` 的 scene 与建筑 GLB 挂在同一小屋局部父节点下，保持单位变换。下面均为 Three.js 米制小屋坐标，X 为 u，Z 为 v，向正门为 +Z。各根节点原点在成品地面 Y = 0.33，已含地面高度。接入时停用 furnish.ts 中原有 lounge 双椅、茶几和桌上书本，保留其他区域的内容。避免重复创建已有碰撞体。

| 根节点 | 中心 X，Z | X 范围 | Z 范围 | 最高 Y | 建议碰撞半宽、半深 |
| --- | --- | --- | --- | --- | --- |
| TerraceChairA | −5.98，−6.90 | −6.832 ～ −5.248 | −7.422 ～ −6.360 | 1.405 | 0.793，0.532，见下方偏移 |
| TerraceChairB | −6.13，−9.01 | −6.989 ～ −5.391 | −9.544 ～ −8.479 | 1.405 | 0.800，0.533，见下方偏移 |
| TerraceTable | −6.36，−7.94 | −6.977 ～ −5.742 | −8.511 ～ −7.369 | 1.063 | 0.45，0.45，椭圆毯可踩 |
| TerraceDaisies | −6.66，−6.24 | −6.879 ～ −6.472 | −6.420 ～ −6.022 | 0.923 | 0.22，0.22 |
| FrontWindowConsole | 9.40，4.855 | 8.25 ～ 10.55 | 4.62 ～ 5.09 | 1.953 | 新增 1.15，0.235 |
| EntryRunner | 4.00，4.275 | 2.571 ～ 5.429 | 3.54 ～ 5.01 | 0.354 | 可踩，无阻挡 |

共享网页与建筑占位仍保留原摆位。整合时需将 studioPlan.ts 中的 lounge 和建筑占位同步到表中第二列，避免再次平移 GLB。建议在 land.ts 使用 `obstacle(-6.04, -6.891, 0.793, 0.532)` 与 `obstacle(-6.19, -9.012, 0.8, 0.533)` 覆盖两把静止的摇椅。侧向包围到桌沿约有 7.8 和 10.0 厘米余量。若后续加摇动交互，需重新核对运动范围与碰撞。

茶柜木台面距地 0.76 米，柜子朝 −Z，台面宽 2.30 米，深 0.47 米。十瓣黄铜喇叭、曲管和手摇柄均在台面水平投影内。中间开放格为月下鲸鱼唱片封套和部分露出的黑胶。入户毯沿用第一版，靠门侧距正门中心线 0.49 米，图案朝来客。

## 第一把椅子与交互锚点

`TerraceChairA` 可单独用于 3DGS 手持和视频采集模拟。摇脚、木框、23 块横向排板、坐垫、头枕、太阳靠枕、条纹毯与姿态参考点都在同一根节点下。原点保留在椅座中心正下方的地面，本地 +Y 朝上，+Z 为坐向。归零后本地包围约为 X −0.483 ～ 0.556，Y 0 ～ 1.075，Z −0.685 ～ 0.806。复用时克隆整棵子树，保留 GLB 中的贴图、材质与顶点色。

```js
const chair = decor.scene.getObjectByName('TerraceChairA').clone(true);
chair.position.set(0, 0, 0);
chair.quaternion.identity();
chair.updateMatrixWorld(true);
```

- `TerraceChairASeat` 和 `TerraceChairBSeat` 都在各自椅内 (0, 0.4336, 0.09)，坐高约 43.4 厘米。A、B 的小屋局部 Y 轴转角分别为 −1.71 和 −1.405 弧度，坐向分别为 (−0.9903, 0, −0.1388) 与 (−0.9863, 0, 0.1650)。可用锚点的 getWorldPosition 和 getWorldDirection 取父节点变换后的坐点与朝向。骨盆偏移由 Ray 的后续坐姿决定。
- 靠背相对竖直方向后倾 40°。`TerraceChairAHead`、`TerraceChairBHead` 位于各自椅内 (0, 1.0271, −0.3225)。`TerraceChairAHeel`、`TerraceChairBHeel` 位于 (0, 0.3534, 0.7783)。这些点用于对齐姿态，未包含角色动画或摇动逻辑。
- `TeaService` 在茶盘中心 (−6.36, 0.782, −7.94)。茶饮与玻璃分开批绘，保留透明材质。
- `FrontWindowVinyl` 位于唱片轴心 (10.173, 1.20, 4.85)，后续可绕该节点本地 Y 轴旋转黑胶。`FrontWindowTea` 在茶柜托盘内 (9.129, 1.12, 4.855)。

## 复现与独立验证

仓库根目录使用 Blender 4.2 的全新后台进程。第一行重建专属 GLB，第二行只检查导出物，第三行生成露台图和摇椅侧视图。去掉 `--terrace` 可同框预览前窗柜、留声机和唱片封套。

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python assets/blender/cabin_decor.py -- --export
node docs/dawn-bay/reviews/cabin-decor/check.mjs
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python assets/blender/cabin_decor_preview.py -- --terrace --rocker
```

GLB 共 3,511,000 字节、70,741 个三角形、17 个单材质网格。Three.js 独立检查覆盖坐向、三处姿态锚点、每椅 30 处衬垫、椅子克隆、摇脚弧面与地毯净空、桌沿间距、柜体边界及碰撞范围。Node 检查内嵌 PNG 文件头、UV 及材质分配，Blender 读回并渲染纹理。西门接近、窗侧通行、前廊返回、正门和影院五条路线按至多 5 厘米步长抽查，最近处距本模块实物包围 0.760 米，超过 Ray 的 0.63 米避让半径。结果仅覆盖本模块静态几何，网页实时日夜观感和实际行走留待整合后核对。
