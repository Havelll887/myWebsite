# 曦光海湾 · 右翼软装 05

[实渲预览](./east.jpg) · [中文手记](./east-portfolio.jpg) · [英文手记](./east-portfolio-en.jpg) · [翻页视频](./east-book.mp4) · [独立模型](../../../../public/models/cabin-east.glb) · [生成脚本](../../../../assets/blender/cabin_east.py)

![日光窗榻、展开的空间手记、双人深坐沙发和影音柜](./east.jpg)

影院两席共用一张深坐沙发。海青色软包沿三面围合，中间保留整块座面，九只靠枕分层摆放。影音柜两端放置风格化的 PS5、Switch 和手柄，屏幕上的山景与《Tideline》节目单为原创装饰。设备不含游戏或播放功能。

窗榻和影院使用同一组海青色织物。赤陶色靠枕上的刺绣呼应手记的日出图案，搭毯的人字纹沿折面延伸到流苏。茶几有胡桃木和黄铜嵌饰，杯碟、屏幕和摇杆的反光各有区别。手记保留原来的四个跨页，补了纸纤维、书槽阴影、包角铆钉和织带收边。

图片与视频从导出的 GLB 重新载入后用 Cycles 渲染。建筑来自现有 `bay-cabin.glb`。预览中隐藏玻璃，使用简化草坡、树冠和辅助光。这些布景不会进入网页模型。视频按顺序播放中文介绍页与三个项目，额外留出阅读时间。组件只在 Ray 靠近时自动打开第 0 页。共享网页尚未接入。

## 接入小屋

1. 在与建筑同级的位置使用 [EastWing](../../../../src/experience/world/east/EastWing.tsx) 的 `<EastWing session={session} />`。组件内部已挂到 `[studio.x, studio.floor, studio.z]`，按小屋局部坐标读取 Ray。模型已含 0.33 米地坪高差。
2. 接入时停用 [furnish.ts](../../../../src/experience/world/furnish.ts) 从 `const { east, north, table } = reading` 开始到露台双椅循环前的旧窗榻、桌和合书占位。保留原吊灯、露台家具、侧墙档案柜，以及建筑的隔墙、幕框、壁灯。原有手记桌阴影需要按新桌面 y = 0.810 和书本开合范围调整。
3. 书房沿用 [studioPlan.ts](../../../../src/experience/world/studioPlan.ts) 中的 `reading`。影院需要按下表新增沙发和影音柜两块碰撞区域。现阶段只提供座位锚点，未接入角色入座。
4. 使用 GLB 自带材质、顶点色和纹理。文件共 4,561,000 字节，98,001 个三角形，33 个网格，7 种材质，7 张内嵌纹理。静态陈设按房间和材质合批，折叠状态下的项目模型由组件隐藏。英文贴图另计 337,708 字节。
5. [材质脚本](../../../../assets/blender/cabin_east_materials.py)将木材、布料和搭毯分别烘焙为可平铺的颜色与切线空间法线贴图。两间房共用同一套贴图。保留 glTF 加载器对颜色空间和法线方向的处理，切换语言时只替换 `EastFolio` 的颜色贴图。

## 敖越的空间手记

![第 0 页与三个项目](./east-portfolio.jpg)

[排版脚本](../../../../assets/blender/cabin_east_print.py)为中英文各生成一份印刷图样。项目使用代称，右页场景均为原创示意。中文内嵌在 GLB 中。[语言切换](../../../../src/experience/world/east/bookLanguage.ts)读取海湾已有的 `<html lang>` 属性。首次切到英文时加载 [cabin-east-en.png](../../../../public/models/cabin-east-en.png)，只替换封面和内页共用的材质贴图，保留当前页和动画进度。加载期间或失败时保留中文，下一次切到英文会重试。

| 页码 | 中文 | English | 右页演示 | 停留帧 |
| --- | --- | --- | --- | --- |
| 00 | 敖越 · 全栈 | Ao Yue · Full Stack | 长发小人抱着手记站起来挥手 | 80 |
| 01 | 街区云图 | City Atlas | 沿河街区展开，电车驶过拱桥 | 188 |
| 02 | 筑航云 | BuildPilot | 三层建筑组装，一扇窗高亮移出并标注 B-203 | 290 |
| 03 | 拾境 3D | SceneLift 3D | 手持扫描仪扫过小屋，墙面升起，红屋顶合拢 | 404 |

[BookMotion](../../../../src/experience/world/east/bookMotion.ts) 控制 24 fps 的 `EastPortfolio` 动画。默认合书，Ray 到茶几矩形边缘不超过 0.80 米时翻开介绍页。演示结束后点右页前进，点左页返回。翻动时忽略重复点击，首尾两页不循环。

封面在第 0 至 32 帧打开，三张内页分别在第 96 至 124、204 至 232 和 308 至 336 帧翻转并弯曲。[右页模型](../../../../assets/blender/cabin_east_projects.py)从第 6、103、211 和 314 帧开始展开，纸页竖起时已经可见。

距离达到 1.15 米时，当前场景收起，书页以 3 倍速合上，跳过之前项目的演示。两条距离线之间保持上次方向。完全合上后再次靠近会从头开始。暂停时进度不变。镜头和导航目标不触发展开。组件本身不修改共享相机和导航，接入时还需检查实际镜头下的可读性与点击距离。

## 包围和锚点

单位为米。小屋局部 x 向右，z 向正门，y 向上。书房取规划矩形，影院取包含搭毯、靠枕及设备的实测外包围，向外取整至毫米。手记桌包含翻页时的最高点。

| 部位 | x | z | y |
| --- | --- | --- | --- |
| 北窗榻 | 13.950 ～ 18.350 | −10.150 ～ −9.150 | 0.330 ～ 1.560 |
| 东窗榻 | 17.350 ～ 18.350 | −9.150 ～ −5.550 | 0.330 ～ 1.550 |
| 手记桌与陈设 | 14.520 ～ 16.370 | −7.500 ～ −6.250 | 0.330 ～ 1.285 |
| 双人深坐沙发 | 14.138 ～ 17.442 | −0.146 ～ 2.278 | 0.330 ～ 1.645 |
| 影音柜与设备 | 13.344 ～ 18.276 | −2.895 ～ −2.283 | 0.330 ～ 1.347 |

花园门 1.80 米开口及外开范围保持畅通。按规划矩形计算，手记桌与东窗榻之间留 0.98 米，与北窗榻之间留 1.65 米，东窗榻至隔墙留 2.26 米。影音柜与沙发之间净距约 2.14 米。柜面 y = 0.874，两台主机在投影范围外。

通过 `root.getObjectByName(name)` 查找空节点，用 `getWorldPosition` 和 `getWorldDirection` 读取位置及朝向。局部 +Z 为就坐朝向，书本 +Z 指向读者。座位点落在软垫表面，骨盆偏移由后续坐姿决定。

| 节点 | 小屋局部 [x, y, z] | 绕 y 轴旋转（弧度） |
| --- | --- | --- |
| `EastSeatGarden` | [15.600, 0.8995, −9.542] | 0 |
| `EastSeatWindow` | [17.730, 0.903, −8.208] | −π/2 |
| `EastSeatLeft` | [14.990, 0.739, 1.270] | π |
| `EastSeatRight` | [16.590, 0.739, 1.270] | π |
| `EastBook` | [15.445, 0.873, −6.875] | 0.10 |

## 独立重建和验证

在项目根目录使用 Blender 4.2。排版脚本通过系统 `python` 调用 Pillow，使用 Windows 自带黑体、宋体、楷体和 Georgia。导出时仅把印刷图样嵌入 GLB，不发布字体文件。

省略 `--motion` 只生成静帧和模型资产，省略整个 `-- --review --motion` 只生成 GLB 和英文贴图。视频使用 FFmpeg 在每页演示完成后插入停顿。如果 FFmpeg 未加入 PATH，在 `--motion` 后通过 `--ffmpeg` 指定可执行文件路径。

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python assets/blender/cabin_east.py -- --review --motion
npm test -- --watchAll=false --runTestsByPath src/experience/world/east/bookMotion.test.js src/experience/world/east/bookLanguage.test.js
```
