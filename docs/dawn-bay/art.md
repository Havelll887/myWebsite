# 海湾美术资源

本页记录内置图像生成工具 image_gen 制作的原创绘景，供场景美术迭代时核对。几何体由代码构建。地图不使用整幅绘景作为驾驶平面。

## [天空贴图](../../public/environments/bay-sky.webp)

运行时从球面方向取样，远处山脉随天空显示，水面和可达陆地另行绘制。最终提示词如下。

> Use case: stylized-concept. A game-ready 360-degree skybox texture for an original coastal exploration game, 3:1 extra-wide cylindrical panorama. A seamless panorama of JUST luminous SUNSET SKY and a very distant sea horizon, in the gorgeous painterly art direction of a high-end anime RPG. Full bleed landscape. The top 75 percent is expansive, clean, enchanting summery blue sky, grading from rich cornflower blue at the top through pale lavender to apricot yellow at the horizon. Several towering sculpted cumulus clouds in soft volumetric shapes, with cool periwinkle and lilac purple shadow masses, rim-lit in glowing golden ivory, edges picked out by the low sun, floating tiny blush pink cirrus strokes. Lyrical, dreamy premium hand-painted animated film background quality with beautiful large cloud masses and quieter areas of empty blue in between. Not photographic. A single luminous warm sun very close to the horizon at exactly one third of the width from the left. The most beautiful towering clouds should be in the center of the image slightly to the RIGHT of the sun. Lower edge of the sky has a few extremely distant hazy layers of blue lavender mountain ridges LOW along the horizon only, especially right of center. The horizon must be perfectly level at 75% from the top and the lower quarter is a calm sea stretching to infinity. Left and right edges must match in color. NO middle ground, NO foreground, no land in front, no nearby islands, NO structures, no buildings, trees, birds, people, vehicles, boats, signs, text or watermark. Just a painting for a seamless sky panorama. Do not frame it as a poster or include any interface.

## [加载图](../../src/views/bay/arrival.webp)

取自之前确认的岔路口概念图，压缩后用于场景尚未就绪时的封面和静态回退。

> Use case: stylized-concept. A single beautiful 16:9 cinematic game frame, showing the first seconds of exploring an original seaside world as a small four-wheel rover. Input 1 establishes EXACT world geography. Input 2 is the precise vehicle design close-up, use its vehicle, do NOT reuse its dock camera. Input 3 is the art direction, lighting and eye-level scale reference.

Move the camera all the way down from the bird's-eye view in image 1 to a third-person tracking camera JUST BEHIND the same little RAY rover at the base of that Y fork, 1.1 metres above the dirt path, looking slightly downhill from the brow of the meadow. It is a lively, immersive player's view. Use a natural 26mm wide angle, horizon at 44% from the top, layered composition and soaring luminous rose-edged cumulus clouds. The camera must feel close to the grass and rover. The path forks 2 metres IN FRONT of the vehicle and BOTH dirt tracks are important, starting from the SAME clear fork in the lower middle. Both destinations easy to spot.
Foreground framing: Individual wind-swept blades of bright grass, fine little daisies, golden poppies and occasional lavender flowers on either side of the warm dusty gravel path. One small Ray at the lower center, fully on-screen seen closely from slightly above the REAR, its width about 14-16% of the whole frame, in the lower fifth of the image, matching the exact low sculpted tapered pearl-ivory body, four rubber knobby wheels on dark articulated suspension, tiny compact cylindrical glass lidar on the roof and iconic glowing amber HALF SUN over a long thin horizontal horizon line tail light on the black smoked rear panel of the reference. Soft tire tracks behind it. No driver. NO flag, mast or antenna, no hovering marker.

From the fork a sandy trail runs gently down LEFT to a broad beach with the weathered wooden pier and its SINGLE small tethered rowboat against clear turquoise glinting water, perfectly visible at middle-left, separated from the vehicle, distinct inviting silhouette. A second track curves up RIGHT to the dreamy glass-fronted private timber studio with warm lit desk, deep blue gabled roof and broad windswept umbrella pine on the grassy slope at middle-right, easy to enter with a low subtle wooden ramp leading onto the deck. On the distant headland to the left of center, a small ivory lighthouse with vermilion lantern roof stands distinctly against open pale peach sky. Foreshortening lets grassy slopes and trees mostly conceal the garage and the hillside village in this view, just a few distant ochre rooftops breaking the skyline. Let the land feel deep. The view beyond the fork opens to the luminous big sky and green rolling headlands, not blocked by bushes or signposts.

Art direction: match these references with exquisite high-budget hand-painted Japanese animated feature-quality stylized 3D art. Beautifully composed cinematic lighting, sea breeze, soft color gradients and atmospheric perspective, clean cel-shaded detail. Warm late summer low sun from the far left with long cool blue shadows and luminous golden rim lighting touching the ivory shell of Ray, wildflowers in dappled light, prismatic glints of the turquoise cove. Rich but restrained hues. Visual serenity, curiosity and hope. Completely text-free finished landscape frame. No interface, logo, lettering, prompts, arrow icons, signs, panels, map graphics or overlays. No diorama, no isometric aerial camera, no low poly, no people, no extra vehicles, no science fiction effects.

## [海岸植被图集](../../public/textures/coast-foliage.webp)

使用内置 image_gen 生成透明底植物图集，压缩为 WebP。松枝、阔叶树冠、雏菊和薰衣草分别占据一个象限。树干、分枝与近景草叶使用几何体，枝叶与花簇使用朝向相机的透明裁切面片。最终提示词如下。

> Use case: stylized-concept. Generate a transparent PNG texture atlas for a lush sunlit 3D open world in the style of exquisite Japanese hand painted anime background art. Square format 1:1, EXACT 2 by 2 grid of four isolated game foliage sprites. Completely transparent negative space between and around all four objects, no ground, no grid lines or labels. Keep each bush completely INSIDE its own quadrant with a minimum 7 percent margin on all sides around each sprite. Four cutouts. Top LEFT one horizontal branching tuft of Japanese windswept coastal pine canopy foliage seen side-on, dense and irregular natural lively silhouette, rich deep evergreen, blue-green underside and golden chartreuse top, visible dark thin branches below, NO TRUNK. Top RIGHT one beautifully layered rounded group of smaller leafy green tree canopy clusters (part of a tree crown, no trunk) with fine outer leaf shapes, spring yellow highlights on the upper left and cooler shadows on the right, dark teal underside. Bottom LEFT one small low natural tuft of fresh yellow-green fine meadow grass leaves with little white and golden daisies peeking up from it, a few tall elegant tips, no soil, no roots. Bottom RIGHT one tuft of slightly taller green grasses and a few lavender-colored wildflower spires, no soil. Natural grassy tufts spreading from the base. Keep shapes organic and varied with painterly sunstruck facets of color, moderate contrast, restrained palette, side view facing the camera. All four sprites intended for 3D foliage art. Every background pixel must be transparent, no ambient occlusion shadows on the floor. No contact among the elements, no floor, no scenery, no text or graphics.

## Blender 交互道具

[可编辑场景](../../assets/blender/bay_props.blend) · [生成脚本](../../assets/blender/bay_props.py) · [网页模型](../../public/models/bay-props.glb)

- 使用 Blender 4.2 构建，单位为米。铭牌沿用站点 AY 字标，海蓝搪瓷信箱有黄铜搭边和信封封蜡，码头档案箱放入路线图、图纸和卷轴。场景中保留独立构件和倒角修改器。
- 导出时将三组道具分别合并为 Nameplate、Postbox、Archive，统一原点、烘焙顶点色。GLB 共 585,100 字节。网页按 [位置表](../../src/experience/world/fixtures.ts) 放置。现在仅放置 Nameplate 与 Postbox。Archive 作为早期素材保留。
- 如需从脚本重新生成，在项目根目录另起后台进程运行 `blender --background --factory-startup --python-exit-code 1 --python assets/blender/bay_props.py`。脚本会重建并覆盖上述两个资产，先另存手工改动。不要将此脚本直接在已有工程的前台窗口中运行。

## P4 探险机器人与场景字样

保留 AY 铭牌下的蓝色字牌，码头移除交互标识。下方木匾和燕尾旗为历史方案。

[Ray 近景](./reviews/ray/front.jpg) · [背面](./reviews/ray/back.jpg) · [侧面奔跑](./reviews/ray/run.jpg) · [回落](./reviews/ray/rest.jpg)

### Ray 的 Blender 工程

[ray.blend](../../assets/blender/ray.blend) 和 [studio.blend](../../assets/blender/studio.blend)、[bay_props.blend](../../assets/blender/bay_props.blend) 在同一目录。沿用参考图 A 的宽檐帽、内嵌面罩、双片无口袋雨披、厚靴与日出纹圆筒包。用 [Blender 脚本](../../assets/blender/ray.py) 编排四边形截面、折边与五金件。可在工程里直接编辑网格、UV、材质与骨骼。贴图和折痕由脚本生成，尚未逐件手绘或手工雕刻。

- [烘焙与绑定](../../assets/blender/ray_bake.py) 为 405 块曲面分配 UV。帽檐、衣领、雨披、袖口、靴面等主要曲面另存 14 个四倍采样的细节网格，在同一 UV 下把位移差转成切线空间法线。场景中的高密度网格默认隐藏。每个游戏顶点向半球发出 12 条短射线估算局部遮蔽。
- 三张 1536 × 1536 图集已打包进工程。网页加载 [底色](../../public/models/ray-paint.png)、[法线](../../public/models/ray-normal.png) 和 [光照参数](../../public/models/ray-light.png)，后者 RGB 依次存放遮蔽、粗糙度及阴影分界扰动。网页使用的 [GLB](../../public/models/ray.glb) 为 1,642,148 字节，连同贴图共 3,760,131 字节。
- 主体有 12 个可单独选面的材质槽，灯罩玻璃独立。网页用顶点属性 `_FINISH` 区分眼灯、帽灯、面罩、蜡布、鞋面、旧漆、橡胶、皮带和里衬、黄铜、紫铜、亮钢、发黑钢。主体共享一个着色器，避免微小铆钉和扣件的材质类型受贴图缩小过滤影响。
- 工程保留 11 根骨骼和 Idle、Walk、Run、Turn 四组预览动作。网页导出静止骨骼和权重，[运行时](../../src/experience/player/model.ts) 按实际行程驱动关节与脚步。手臂和袖口共用骨骼。烘焙前检查两个方向、27 个摆臂角、3 个衣摆角的前臂、手腕及手指与内外衣片相交情况。
- 两条[飘带](../../src/experience/player/streamers.ts) 长约 0.71 和 0.74 米，每条 20 段。按世界坐标计算重力、空气阻力与惯性，以不超过 1/120 秒的子步求解段长与避让。移动时的风压和扭转随速度变化。停止后向挂点下方收敛，停稳时休眠，呼吸不会反复唤醒模拟。织带图案按 UV 在片元阶段绘制。身体、墙、家具和地面使用简化约束，草叶等细物不做逐面布料碰撞。

以下命令只适合在后台重建，运行后会覆盖脚本对应的工程、GLB 与贴图。手工改动需另存。压缩步骤使用项目已有的 meshoptimizer。

```sh
blender --background --factory-startup --python-exit-code 1 --python assets/blender/ray.py
node assets/blender/pack.cjs ray
```

### 早期版本

[Three.js 几何版 Ray](./reviews/explorer/ray.jpg) · [工作室旧匾](./reviews/explorer/studio.jpg) · [码头旧旗](./reviews/explorer/dock.jpg)

- 早期方案的[入口实物](../../src/experience/world/BayFixtures.tsx) 共享日出纹。工作室使用沿横梁展开的木匾，码头使用红边米色双面燕尾旗。两面分别映射字样以保证背面正读。中文优先楷体，缺字时回退到宋体或系统衬线字体。英文优先 Georgia。字样由本地 Canvas 生成，跟随场景透视与深度，不随镜头旋转。

## P4 走进工作室

[室内全景](./reviews/studio/atelier.jpg) · [玻璃内侧](./reviews/studio/outward.jpg) · [码头与木船](./reviews/studio/bayboat.jpg) · [Ray 近景](./reviews/studio/viewpoint.jpg)

三个区域使用不同的轮廓、颜色和背景。左边用三脚架、测杆和深蓝测绘图构成野外测绘设备组。中间用显示器、键盘、音箱、工作灯和照片板组成个人工位。右边用红色工具柜、橙色履带车、取样臂和书架表达机器人方向。等高线、扫描仪和机器人均为网站创作，模型不对应具体在售设备。

### 测绘工作室的陈设

[临海立面](./reviews/cabin/sunset.jpg) · [三个工位](./reviews/cabin/roomview.jpg) · [西墙](./reviews/cabin/port.jpg) · [休息区](./reviews/cabin/sidepanel.jpg)

- [平面布置](../../src/experience/world/studioPlan.ts)采用小屋中心为原点，正 Z 朝向门廊。测绘仪在左侧临窗区，向内转约 48°。电脑在后墙稍偏左。右侧工具车转约 39° 面向地毯。位置、朝向、提示高度、碰撞范围与导航落点集中维护，留出通向桌前和两侧的空间。
- [室内家具](../../src/experience/world/furnish.ts)沿西墙设置图纸柜、帆船模型、挂钟和挎包。东墙从工具架过渡到海景画和带储物抽屉的沙发。[室内绘图](../../src/experience/world/prints.ts)生成罗盘地毯和五幅海景插画。挂钟每秒读取一次设备本地时间。地毯上的斜阳与窗框投影由地面着色器根据窗格位置绘制，光线方向固定。
- 旧版[外立面](../../src/experience/world/exterior.ts)在入口上方增加带放射窗格的暖光圆窗。屋脊的鲸鱼风向标是固定剪影，配合蓝绿色檐口、铜雨槽、百叶、廊下花箱与垂藤。外墙和小构件合并到现有静态建筑网格，保留 AY、玻璃门洞和信箱。
- 三个设备集合在合并后保留独立的顶点颜色与 `_STOCK` 属性。0 至 6 分别对应普通涂层、木材、黄铜、钢材、镜片及显示面、发光元件、哑光橡胶。网页端按编号调整木纹、暖边光、冷色高光与发光强度。每个集合仍以单个网格绘制，双语电脑屏幕独立。更新属性布局时须同步调整 [Blender 导出](../../assets/blender/studio.py)与[着色器](../../src/experience/world/Workshop.tsx)。

### 资产制作和复建

[Blender 工程](../../assets/blender/studio.blend) · [后台生成脚本](../../assets/blender/studio.py) · [打包脚本](../../assets/blender/pack.cjs) · [网页文件](../../public/models/bay-studio.glb)

在独立 Blender 4.2 后台进程建立 Computer、Scanner、Rover、Skiff、Pendant、Lilies 与 Marigolds 七个集合。木船用连续截面生成内外舷板，加入肋骨、座板、桨、铜环和缆绳。导出前将倒角和加权法线应用到网格，按顶点向半球采样 16 条短射线，把局部环境光遮蔽（AO）乘入颜色。合并前保存可编辑副本。

下面的命令会从脚本重建上述 .blend 与 .glb。手工调整过的场景应先另存。第二步可选，复用项目依赖中的 meshoptimizer，当前 GLB 从 8,504,028 压到 4,661,024 字节。

```sh
blender --background --factory-startup --python-exit-code 1 --python assets/blender/studio.py
node assets/blender/pack.cjs
```

### 色彩与光照

- [材质纹理](../../src/experience/world/surfaceMap.ts)采用 256 × 256 可平铺纹理。RG 储存木纹的两轴坡度，B 调整木纹颜色，A 表现织物交错。木材法线在着色器内作微小扰动，随模型移动。玻璃在内外两面绘制视角相关的高光、冷色透光和暖灯反射，中间门洞保持敞开。
- [灯光与材质](../../src/experience/world/Workshop.tsx)结合室内暖灯、屏幕冷光、明暗分区与地面接触阴影。窗面使用风格化反光。吊灯使用独立的搪瓷罩、乳白灯泡与铜笼。两种釉陶花盆配以弧形叶片、花瓣与花蕊，[室内近景](./reviews/ray/lamps.jpg)可同时查看室内和门廊摆设。

## P4 · T1 海边工作室与庭院

[场地比例图](./terrain/) · [建筑源工程](../../assets/blender/cabin.blend) · [网页建筑](../../src/experience/world/Cabin.tsx) · [实景](./progress.md#terrain-t1)

- 西侧用同一片坡屋面覆盖露台与主厅。水平板面与下降的临海草坡形成架空区，石柱脚和斜撑露在草坡上。正门从前廊进入，西侧玻璃门通向休息区。
- 建筑按木材、金属、玻璃、屋面、石材和灯光分材质绘制。窗玻璃保留内外视角的斜光和掠射反射。吊灯挂线在载入时向上取最近的梁或顶面，适应坡度变化。
- 旧工位迁至临海窗边，测绘和机器人设备移至入口左侧。窗边用开放式相片绳和工具架，减少从前院看进去的遮挡。起居区使用罗盘纹地毯，书房和露台家具暂供尺度与通行检查。
- 后院向北延伸 9.6 米，花境布置在外缘，中央留出朝海的连续草坪。保留工坊和北部小镇为远景。
