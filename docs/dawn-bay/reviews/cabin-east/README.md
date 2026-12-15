# 曦光海湾 · 右翼软装 05

[实渲预览](./east.jpg) · [中文手记](./east-portfolio.jpg) · [英文手记](./east-portfolio-en.jpg) · [翻页视频](./east-book.mp4) · [独立模型](../../../../public/models/cabin-east.glb) · [生成脚本](../../../../assets/blender/cabin_east.py)

![日光窗榻、展开的空间手记、双人深坐沙发和影音柜](./east.jpg)

影院两席共用一张深坐沙发。海青色软包沿三面围合，中间保留整块座面，九只靠枕分层摆放。影音柜两端放置风格化的 PS5、Switch 和手柄，屏幕上的山景与《Tideline》节目单为原创装饰。设备不含游戏或播放功能。

窗榻和影院使用同一组海青色织物。赤陶色靠枕上的刺绣呼应手记的日出图案，搭毯的人字纹沿折面延伸到流苏。茶几有胡桃木和黄铜嵌饰，杯碟、屏幕和摇杆的反光各有区别。手记保留原来的四个跨页，补了纸纤维、书槽阴影、包角铆钉和织带收边。

本目录的图片与视频保留第 05 版 Cycles 预览。网页 `#/bay` 现已接入《关于我，和我创造的世界》，封面、纸雕和排版以当前 GLB 为准。

## 接入小屋

1. 在与建筑同级的位置使用 [EastWing](../../../../src/experience/world/east/EastWing.tsx) 的 `<EastWing session={session} />`。组件内部已挂到 `[studio.x, studio.floor, studio.z]`，按小屋局部坐标读取 Ray。模型已含 0.33 米地坪高差。
2. 接入时停用 [furnish.ts](../../../../src/experience/world/furnish.ts) 从 `const { east, north, table } = reading` 开始到露台双椅循环前的旧窗榻、桌和合书占位。保留原吊灯、露台家具、侧墙档案柜，以及建筑的隔墙、幕框、壁灯。原有手记桌阴影需要按新桌面 y = 0.810 和书本开合范围调整。
3. 书房沿用 [studioPlan.ts](../../../../src/experience/world/studioPlan.ts) 中的 `reading`。影院需要按下表新增沙发和影音柜两块碰撞区域。现阶段只提供座位锚点，未接入角色入座。
4. 使用 GLB 自带材质、顶点色和纹理。文件共 5,650,324 字节，116,873 个三角形，38 个网格，7 种材质，7 张内嵌纹理。静态陈设按房间和材质合批，折叠状态下的项目模型由组件隐藏。英文贴图另计 473,400 字节。
5. [材质脚本](../../../../assets/blender/cabin_east_materials.py)将木材、布料和搭毯分别烘焙为可平铺的颜色与切线空间法线贴图。两间房共用同一套贴图。保留 glTF 加载器对颜色空间和法线方向的处理，切换语言时只替换 `EastFolio` 的颜色贴图。

## 关于我，和我创造的世界 · About Me and the World I Build

书本与四组纸雕等比放大 30%，打开约宽 1.04 米。日出纹书垫、包角、浮雕书脊与书签跟随茶几。印刷正文同步导出到 `EastBook.userData.notesZh` 和 `notesEn` 两个 JSON 字符串，供手机竖屏和屏幕阅读器读取。

[排版脚本](../../../../assets/blender/cabin_east_print.py)为中英文各生成一份印刷图样。封面只印两行书名与作者名，内页保留技术题签和第一人称正文。中文内嵌在 GLB 中。[语言切换](../../../../src/experience/world/east/bookLanguage.ts)读取海湾已有的 `<html lang>` 属性。首次切到英文时加载 [cabin-east-en.png](../../../../public/models/cabin-east-en.png)，只替换封面和内页共用的材质贴图，保留当前页和动画进度。加载期间或失败时保留中文，下一次切到英文会重试。

| 页码 | 中文 | English | 右页演示 | 停留帧 |
| --- | --- | --- | --- | --- |
| 01 | 你好，我是敖越 | Hi, I’m Ao Yue | 日出与花枝间的小人抱着手记站起来挥手 | 80 |
| 02 | 浏览器里的城市 | A City in the Browser | 沿河街区展开，电车驶过拱桥 | 188 |
| 03 | 从地图到一扇窗 | From a Map to a Window | 分层建筑露出房间，一扇窗高亮移出并标注 B-203 | 290 |
| 04 | 把现实带进屏幕 | The World on Screen | 以胶片、手持扫描仪、海湾与小屋表现两种采集方式 | 404 |

[BookMotion](../../../../src/experience/world/east/bookMotion.ts) 控制 24 fps 的 `EastPortfolio` 动画。Ray 到茶几边缘 1 米内显示交互提示。按 E 或点书进入阅读，[BookView](../../../../src/experience/player/bookView.ts) 从书脊取景，镜头到位再开书。点左右页、左右箭头键、滑动或使用底栏按钮翻页。翻动时忽略重复输入，首尾两页不循环。

封面在第 0 至 32 帧打开，三张内页分别在第 96 至 124、204 至 232 和 308 至 336 帧翻转并弯曲。[右页模型](../../../../assets/blender/cabin_east_projects.py)从第 6、103、211 和 314 帧开始展开，纸页竖起时已经可见。

阅读时暂停行走并隐藏 Ray。点「合上书本」、Esc 或 E 可随时退出，恢复原视角。末页收起「下一页」，保留固定位置的退出按钮。合书跳过之前的演示，再次阅读从第一页开始。系统开启减少动态效果时直接切到对应停留帧。

## 包围和锚点

单位为米。小屋局部 x 向右，z 向正门，y 向上。书房取规划矩形，影院取包含搭毯、靠枕及设备的实测外包围，向外取整至毫米。手记桌包含翻页时的最高点。

| 部位 | x | z | y |
| --- | --- | --- | --- |
| 北窗榻 | 13.950 ～ 18.350 | −10.150 ～ −9.150 | 0.330 ～ 1.560 |
| 东窗榻 | 17.350 ～ 18.350 | −9.150 ～ −5.550 | 0.330 ～ 1.550 |
| 手记桌与陈设 | 14.520 ～ 16.370 | −7.500 ～ −6.250 | 0.330 ～ 1.446 |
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
| `EastBook` | [15.445, 0.9079, −6.875] | 0.10 |

## 独立重建和验证

在项目根目录使用 Blender 4.2。排版脚本通过系统 `python` 调用 Pillow。中文书名和章节标题使用霞鹜文楷 Medium，署名、页眉与正文用 Regular，技术标签用思源黑体 Regular。英文保留 Garamond 和 Georgia。

重新排版时，将 [霞鹜文楷](https://github.com/lxgw/LxgwWenKai/tree/main/fonts/TTF) 的 `LXGWWenKai-Medium.ttf`、`LXGWWenKai-Regular.ttf` 和 [思源黑体](https://github.com/adobe-fonts/source-han-sans/tree/release/OTF/SimplifiedChinese) 的 `SourceHanSansSC-Regular.otf` 放在 `assets/blender/cabin_fonts/`。脚本优先使用该目录，再查找 Windows 系统字体。字体文件仅用于本地排版，网页使用已导出的印刷贴图。

省略 `--motion` 只生成静帧和模型资产，省略整个 `-- --review --motion` 只生成 GLB 和英文贴图。视频使用 FFmpeg 在每页演示完成后插入停顿。如果 FFmpeg 未加入 PATH，在 `--motion` 后通过 `--ffmpeg` 指定可执行文件路径。

```sh
blender --background --factory-startup --disable-autoexec --python-exit-code 1 --python assets/blender/cabin_east.py -- --review --motion
npm test -- --watchAll=false --runTestsByPath src/experience/world/east/bookMotion.test.js src/experience/world/east/bookLanguage.test.js
```
