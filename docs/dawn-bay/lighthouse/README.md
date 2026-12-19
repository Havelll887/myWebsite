# 曦光海湾 · 灯塔与西侧海崖

**白塔红顶与斜岩海岸**　从主菜单选择「去灯塔」，或双击远处的灯塔。抵达蓝色双扇门后按 E 或点「进入灯塔并登顶」。也可以沿海滩步行，或从小屋后院横穿草坡。

![从海上低机位看到的崖壁和灯塔实景](sea.jpg)

## 海岸与通行

从栈桥驶向岬角，连续岩层沿西侧斜入海中，向南逐渐过渡到碎石滩。崖顶草皮、湿岩线与灯塔平台使用同一片[细分地形](../../../src/experience/world/land.ts)，[岩层与潮沟](../../../src/experience/world/cliff.ts)参与地面高度和水深计算。

整个场景取消了施工分区和区域提醒。可以绕过灯塔走向北部山坡，前往工坊和小镇外侧，也可以从海上绕过岬角。双击水面自动跨岸时会选择沙滩，避开潮沟。保留实体碰撞、水深与实际网格外沿。

## 登楼

进入后视角切换为第一人称，沿 66 级旋梯自动上行。在楼梯上按 E 可以折返，按 Esc 停下，再按 E 继续。抵达外廊后拖动环视，用 A/D、左右方向键或横推摇杆绕行。按 E 或点「下塔」沿原楼梯返回。在菜单选择另一个地点时会先下塔。R 可以随时复位。系统开启减弱动态效果时直接切换塔门与外廊，避免连续旋转。

![塔内镂空铁梯、木扶手与粉刷砖墙](stair.jpg)

塔心 (−26, −65)，塔坪海拔 5.80 米，塔尖距塔坪 15.66 米。外廊直径约 4.28 米，廊面比塔坪高 11.88 米。旋梯沿中柱绕 2.75 圈，每级高 0.18 米。镂空格栅、边肋、立柱、木扶手和拱窗均为三维网格。六盏带铜护网的壁灯在室内材质中计算暖光。海上与塔内图片使用游戏渲染器和测试机位，海上取午后光照，塔内取黄昏光照。

穿孔踏步参考[博迪岛灯塔修缮报告图 43](https://irma.nps.gov/DataStore/FileSource/Get/2191241?filename=2004_HSRLighthouseOilHouse.pdf#page=121)，铁梯与浅色砖墙参考[哈特拉斯角灯塔历史建筑报告图 254](https://irma.nps.gov/DataStore/FileSource/Get/2233841?filename=CAHA+LH+FINAL+HSR+Text.pdf#page=198)。[老洛马角灯塔](https://www.nps.gov/places/old-point-loma-lighthouse-watch-room-and-lantern-room.htm)提供了从灯室走上环形外廊的空间参考。

## 建模与验证

[Blender 工程](../../../assets/blender/lighthouse.blend) · [建模脚本](../../../assets/blender/lighthouse.py) · [网页模型](../../../public/models/bay-lighthouse.glb) · [共享尺寸](../../../src/experience/world/beacon.json) · [登塔控制](../../../src/experience/player/towerVisit.ts) · [实模测试](../../../src/experience/player/towerVisit.test.js)

使用 Blender 4.2 在项目根目录运行 `blender --background --factory-startup --python-exit-code 1 --python assets/blender/lighthouse.py`。重建会覆盖上述工程与 GLB，先另存手改版本。源文件保留分件与门窗布尔修改器，导出时合并为 10 个批次，门扇保留铰链原点。网页首帧用简模，精模加载后替换。楼梯与窗内装饰只在近处绘制。

测试读取网页模型，逐级检查落脚面与头顶净空，检查门洞与灯廊出口。桌面浏览器验证了从菜单步行到塔门、登楼、暂停与继续、外廊移动和下塔。移动端真机性能待体验。

## 原始概念与场地方案

![从西南侧海面望向灯塔，南侧沙滩沿斜岩过渡到西崖](cape.png)

*下图保留设计阶段的标注。实施时已连通东侧路线，并根据海上实景反馈加高塔身、收窄灯廊。当前尺寸见上文。*

## 从灯塔走回小屋

![灯塔、东侧草坡、小屋后院和海滩组成一条环线](walk-plan.svg)

[查看步行总图](walk-plan.svg) · [查看岬角局部](site-plan.svg)

- **从岔路往东**　沿海松下的土路绕过石块和树干，在后院花境处留出入口。由岔路到工作室后门台阶约 51 米。土路到草坪边缘收住，后院保持原有的开阔感。
- **整片草坡自由走**　总图青绿色区域覆盖岔路北侧的海松、东侧土路和通向小屋的草地。手动行走和双击导航都已开放。可以横穿草坡，也可以从后院西侧下到沙滩。沿水边北行到坡口，再回到灯塔。树干、岩石、崖边及建筑外墙继续保留阻挡。
- **范围**　工坊和北侧小镇的室外区域也可自由探索。图中青色短虚线表示东侧土路，点线只示意草坪上的走法。

## 岬角局部与剖面

![按当前地形取样绘制的岬角平面与东西剖面](site-plan.svg)

[放大查看矢量图](site-plan.svg) · [现有黄昏场景](../reviews/cabin-clock/bay-dusk.jpg) · [回到海湾总览](../README.md)

## 三个看灯塔的位置

| 位置 | 画面与动作 | 设计取舍 |
| --- | --- | --- |
| 岔路、工作室露台 | 暖白塔身从草坡上露出，红顶和一道红环对着天空 | 沿用室内沙盘上的塔形与配色。塔旁留空，树冠压在右侧山坡上，不加附楼 |
| 沙滩向北，步行上坡 | 沙面渐窄，石块先稀后密。到第二个弯能看清门楣，抵达后向左绕塔，经过两截低石墙之间的观海口 | 保留连续土路和现有双击落点。用路沿的碎白花引路，门前不放任务牌。缺口是看海的位置，脚下仍有草边 |
| 从码头驾艇绕到西侧 | 沙滩尽头是斜向入水的石板，接着是最陡的一段紫灰岩壁，再往北逐渐压低。波峰进石缝时短暂泛白 | 岩面用三层大形，水边只露两块低礁。船从外侧通过，不设新码头或上岸点 |

## 建筑与材料

- **轮廓**　保留约 12 米总高、约 3.86 米直径石基与向上收分的白塔。红环只留一圈，放在挑出的深青色灯廊下。细支架、细栏杆勾出灯室，朱红折面顶上收一枚黄铜尖饰。
- **近看**　木门面向东南来路，门上半圆气窗借用工作室的日出纹。三扇窄窗沿朝海湾的一面向上排。石基留一点盐迹，门把手和窗框做局部磨损，白墙上部保持干净。
- **灯光**　沿用海湾落地钟。白天看得见透镜的同心纹，黄昏先亮灯芯，入夜后让暖光缓慢扫过外海。室内和沙滩只见灯室的明暗变化。减弱动态时保持稳定暖光。
- **配色**　暖象牙白 `#F5EAD1`、朱红 `#B54932`、深海青 `#234D55`、灯芯金 `#FFCC75`、背光岩灰紫 `#706C80`、湿岩蓝 `#394D60`。草、沙、水和天空沿用海湾已有材质。

## 场地落位

单位为米。平面坐标记作 (X, Z)，北为 −Z，海在西侧。地面标高按现有 `ground(x,z)` 取样，静水面为 0。等高线间距 1 米。图中植被、矮墙、岩面轮廓和泡沫为设计示意。

| 路线节点 | 现状坐标 | 现状标高 | 拟处理方式 |
| --- | --- | ---: | --- |
| 沙滩接坡 | (−13, −47) | +1.15 | 沙地向土路过渡，保留上坡口 |
| 草坡岔路 | (−17, −54) | +3.19 | 保留主路约 2.06 米宽，往东接小屋后院，岔路两侧草坡一并开放 |
| 后院草坪入口 | (12.5, −46.6) | +2.78 | 土路在花境缺口结束，可踏草去后门或向西下到海滩 |
| 小屋后门台阶下 | (24.65, −34.44) | +2.78 | 沿用现有工作室后门和台阶 |
| 最后一道弯 | (−23, −59) | +5.27 | 右侧原树位 (−15, −59) 拟换偏冠海松，保留看向塔门的视线 |
| 塔门前 | (−24.5, −62.45) | +5.80 | 沿用双击落点，门槛收在石基内 |
| 塔心 | (−26, −65) | +5.80 | 保留基座与绕行范围 |
| 西侧观海口 | (−28.95, −65) | +5.80 | 取现有绕塔路线上的点。路外布置两截约 0.45 米高的矮墙，中间留约 1.5 米看海。站在缺口向西北看日落，向南回望码头 |

### 岩壁怎么接到海里

1. **南侧沙滩**　Z 约 −51 至 −56，湿沙、卵石、薄石板逐渐替换。石头聚在水边，保留主路，游泳范围已向外海扩展。
2. **西南坡脚**　Z 约 −56 至 −61，岩层向沙滩方向倾斜，露出长短不一的斜边。靠近 (−33.3, −61) 留一条向东北收窄的潮沟，缝底露出深色湿岩，浪尖沿缝向内消散。站在上方看到的是草沿与石顶。
3. **正西岩壁**　过塔心的剖面上，`shore(-65)` 约为 −32.13，受塔坪整平影响，地表与静水面实际交在 X 约 −33.23。塔心到静水线约 7.23 米，最西侧约 3.4 米内落差接近 5.8 米。上缘用薄草皮盖住石缝，中部保留大块受光面，下段用蓝黑湿岩和断续白沫压住水线。
4. **近岸礁石**　建议中心 (−35.05, −63.37) 与 (−34.28, −59.61)，一大一小，部分没水。第一版收在现有浅水避让区内。北侧岩层逐步变低，和远岸衔接。

## 设计核对与边界

按现有 [地形](../../../src/experience/world/land.ts) 和 [通行判定](../../../src/experience/player/motion.ts) 复核，沙滩接坡到塔门前的三段折线平面长约 19.6 米，标高增加约 4.65 米。逐段采样及半径 2.95 米处每度一次的绕塔检查均可通行。该圆位于现有半径 2.51 至 3.45 米的可行区内。两处低礁按图示范围与[船舶避让线](../../../src/experience/player/navigation.ts)核对，外侧仍留约 0.9 米以上余量。

东侧路线在 (−15, −53.52) 和 (1, −51.28) 附近绕开原石块与树干，沿 (4.8, −52.43) 转向后院。后院入口以北顺着约 1.3 米的高差放缓坡面。未增设靠泊点或远海鲸鱼互动。

<details>
<summary>概念图来源与最终提示词</summary>

由内置 image_gen 以[项目黄昏实景](../reviews/cabin-clock/bay-dusk.jpg)为参考生成。平面与剖面为独立绘制的矢量图。

```text
Use case: stylized-concept
Asset type: Single wide 16:9 environment keyframe for Dawn Bay, an original, intimate third-person 3D coastal adventure.
Input image 1: edit target, existing game screenshot. Redesign the tiny distant lighthouse headland on the LEFT in this same world. Move the camera much closer to the cape, out over the bay just southwest of it looking slightly down from about 8 metres above the sea, looking north-northeast. Keep the game's proportions, warm hand-painted cel shaded dimensional style, luminous apricot and periwinkle cumulus and turquoise ocean. Remove ALL screen UI. The pier, house, character and foreground fork are now behind the camera, omit them.
Create one cohesive close establishing view of the entire little cape, in which the LANDSCAPE DESIGN is as important as the lighthouse. Open sea on the LEFT third with a low sun and long reflection, a single lighthouse near 44 percent of the picture width fully silhouetted against clear sky, land connects continuously into softly rolling meadow hills at RIGHT. Show the whole tower and its base, the entire rock face and the beach it transitions into. In lower right a small crescent of warm sand tapers into round stones and then shelves of slate. A clear narrow honey-coloured well-worn path from that sand curves uphill in two bends across the grassy right shoulder up to the door. One wind-combed umbrella pine on the far right hillside. In the foreground gentle clear sea with patches of submerged stone, ribbons of surf, no boats.
The HERO is a small, elegant tapered ivory plaster LIGHTHOUSE, about 12 m high incl. roof, base 3.8 m diameter, one single muted vermilion band just below the gallery, three vertically spaced narrow inset windows, blue-green arched timber door with a small brass half-sun fanlight facing the path, circular weathered stone plinth. Dark petrol metal cantilever brackets and delicate gallery rail. Faceted glass lantern with a warm amber Fresnel lens glowing softly, vermilion conical metal cap and fine brass spire. Lightly weathered crafted detail. No attached house. A low broken arc of knee-high local stone wall at the seaward overlook with an open sightline to water. Low windblown grasses, scattered little white daisies.
Sculpt a distinctive compact cliff directly beneath the tower, about HALF the height of the tower. Thin grassy lip, three broad offset, gently tilted strata of warm grey and blue-violet split rock, slanting together down towards the sand on the right. Deep vertical fissure cuts between two of the rock ribs, revealing a sliver of foamy turquoise water at its foot like a white tide mark. Dark wet indigo basal ledges extend into crystal water, just two near-shore outcrops. Keep a readable big shape, avoid a pile of boulders, tiled bricks or uniform pillars. Long late afternoon light grazing the left edges. Lyrical summer air, serene and inviting, tactile and buildable as game geometry. No other buildings, no dock, no stairs, no extra towers, no figure, no text, logos, labels, border, charts or interface.
```

</details>
