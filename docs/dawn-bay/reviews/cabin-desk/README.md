# 曦光海湾 · 西窗工位

![西窗工位。台灯旁挂有包耳式耳机，右侧副桌下是双风扇主机](./desk.png)

[网页模型](../../../../public/models/cabin-desk.glb) · [建模与校验脚本](../../../../assets/blender/cabin_desk.py) · [网格批处理](../../../../assets/blender/cabin_desk_mesh.py) · [程序绘制的材质与画面](../../../../assets/blender/cabin_desk_art.py)

预览由 Blender 4.2 回读导出的 GLB 后用 Cycles 渲染。地面、斜阳、叶影、补光和渲染相机只用于独立预览。网页里需要由小屋环境提供实际光照。主屏和速写本以海湾灯塔为主题，竖屏为抽象色条。未加入个人照片、项目履历或真实作品视频。

双屏外侧各有一只高 24.5 厘米的木质音箱。复古胶片相机放在右侧海青收纳盒上，留出相册封面。音箱和相机均为固定摆件，合入木件、五金和配件网格。原占地、双屏与相片的互动节点均保持不变。

## 挂接

- 在与建筑共用的小屋根组 `[studio.x, studio.floor, studio.z]` 下原样挂载 `/models/cabin-desk.glb` 的整棵 scene。单位米，Three 局部 `(x, y, z) = (u, 高度, v)`。模型已包含地面高度 0.33。若沿用 `Studio.tsx` 内抬高的父组，子组须抵消 0.33 米。
- 对接时只替换原 `Computer`、其屏幕平面以及 `furnish.ts` 的 `swivel`，保留原 `work` 入口与接近点。同步替换 `land.ts` 中 work 与旧椅子的碰撞，更新 `Workshop.tsx` 里的桌灯、屏幕补光和落地阴影。此版本尚未修改这些共享文件。
- 模型含 12 个单图元网格、37,976 个三角形、11 张内嵌贴图，2,609,492 字节。保留原 PBR 材质、带环境遮蔽的顶点色与各节点变换。木件使用颜色、法线和粗糙度贴图，椅子使用颜色和法线贴图，抽屉和桌垫共用带边缘磨损的颜色贴图。
- 整组包围盒为 `(-3.340, 0.330, -10.000)` 至 `(0.1425, 2.381, -6.5925)`。桌面高 1.115，离成品地面 0.785。西窗主桌宽 0.98，向后延至 v = −10。副桌深 0.85，最右端连端木装饰为 u = 0.1425。按建筑占位书柜左缘 u = 0.91，仍有约 0.77 米间隔。桌前沿至露台门近侧 v = −3.70 相隔约 2.89 米。

### 建议碰撞矩形

按现有 `obstacle(u, v, rx, rz)` 给出中心与半尺寸。保留 L 形凹口，斜切段采用保守外框。Ray 的半径由移动逻辑另计。

| 部分 | u | v | rx | rz |
| --- | ---: | ---: | ---: | ---: |
| 西窗主桌 | −2.85 | −8.295 | 0.49 | 1.705 |
| 转角斜切 | −1.96 | −8.75 | 0.40 | 0.40 |
| 后侧副桌 | −1.1075 | −9.575 | 1.2525 | 0.425 |
| 工作椅 | −1.63 | −7.91 | 0.46 | 0.46 |

### 节点与互动

| 节点 | 小屋局部坐标 (x, y, z) | 用途 |
| --- | --- | --- |
| `DeskMain` | (−2.722, 1.695, −9.017) | 横屏中心，1.600 × 0.900，绕 Y 正转 50° |
| `DeskPortrait` | (−1.789, 1.801, −9.644) | 竖屏中心，0.612 × 1.088，绕 Y 正转 7° |
| `DeskFrame` | (−3.045, 1.229, −6.780) | 立式相框画芯，0.208 × 0.156 |
| `DeskAlbum` | (−0.537, 1.261, −9.464) | 平放相册封面画芯，0.188 × 0.141 |
| `DeskChair` | (−1.63, 0.33, −7.91) | 脚轮中心地面投影，坐面 y = 0.855，坐姿视点 y = 1.58 |
| `DeskLamp` | (−2.802, 1.707, −7.380) | 发光面包围盒中心。夜间补光可放在灯下 (−2.759, 1.599, −7.389) |
| `DeskTowerLight` | (−1.214, 0.669, −9.222) | 主机双风扇灯环和电源指示灯的包围盒中心，独立于台灯 |

两块屏幕的局部 +Z 指向观看者，原点在画面中心。`userData.bayHit` 均为 `work`，可按 `userData.slot` 的 `main` 和 `side` 区分。保留接近点 (u, v) = (−0.94, −6.32)。屏幕上方提示可放在 (−2.722, 2.294, −9.017)。

后续在网页实现桌面交互。使用 Three.js 的射线命中结果 `hit.uv` 定位图标。在原始 GLB 的 UV 下，左上角为 (0, 0)，右下角为 (1, 1)。若绘制到宽 W、高 H 的 Canvas，图标命中坐标为 `(hit.uv.x * W, hit.uv.y * H)`。两块屏幕均已用 Three.js 从原接近点验证中心及离各边 2% 的四角。机箱和包耳式耳机作为固定摆件合入原有材质批次。

视频通过用户点击后开始播放。替换对应屏幕的 `emissiveMap`，相框和相册分别替换 `map`。贴图使用 `SRGBColorSpace` 和 `flipY = false`。相片均为 4∶3。原贴图可保留以便恢复，退出时释放新建的视频资源。灯罩内的发光面和屏幕可以自发光，GLB 未携带实时点光源。

## 重建与验证

在仓库根目录运行，使用独立后台 Blender 进程。

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python assets/blender/cabin_desk.py -- --render
```

省略 `--render` 可只生成 GLB，改用 `--preview-only` 可只回读现有模型渲染。支持 OptiX 的机器可追加 `--gpu`。

脚本检查模型边界、所有顶点的碰撞覆盖、原接近点双屏中心射线、坐姿看向两把露台椅及海面的三条视线，并按 0.05 米以内的间距抽查工位、后侧横向通道及露台门路线。测试半径为 0.63 米。独立验证只检查本模块产生的遮挡。网页昼夜效果和作品视频交互留待接入后验收。

## 横屏插画

[海湾夕照贴图](../../../../assets/blender/cabin_desk_sunset.jpg) 使用内置 imagegen 工具生成，按网页材质预算编码为 1280 × 720 JPEG。建模脚本读取该文件并将其嵌入 GLB，运行时无需另行加载。

<details>
<summary>插画生成提示词</summary>

A single beautiful full bleed 16:9 wide landscape illustration to be used directly as a wallpaper texture inside a cozy seaside artist's studio in a 3D world. The image itself shows only a painted view of a bay seen outdoors. No monitor or frame. Painterly gouache and oil, animation background painting, lush vivid irregular brushwork and richly detailed fine strokes but strong readable shapes. Golden hour at a secluded wild coastal bay. The air is full of soft apricot light. A tall elegant tapered IVORY lighthouse with one broad russet red painted band and a red lantern cap, glowing glass lantern room above a dark gallery, stands prominently silhouetted at the upper right third of the painting on a rugged rocky promontory green with windswept maritime pines. Small white keeper's cottage here. A grassy dune path and sunlit tiny wildflowers along the very bottom right. Left and center are open ocean painted in surprisingly luminous dark jewel teal blue and aqua with a few dancing strokes of white surf. A tiny cream-sailed boat glides across. Big bright golden setting sun low at the left quarter, dramatic molten reflection across the water. Wondrous sculptural peach and pink cumulus clouds with golden linings rising up into a blue-lavender sky, a few distant seabirds. Rich cool blue and warm vermilion complements, lost and found edges, vibrant highlights. Depth from distant hazy islands. Charming, evocative, sophisticated brush painting. Horizon at about 55% image height. Keep iconic lighthouse and sun safely in the middle 78% of the height. Absolutely no letters, text, signature, watermark, UI, people, logos, interior, furniture, windows, screens, borders or matte. Horizontal 16:9.

</details>
