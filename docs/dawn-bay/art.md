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
- 导出时将三组道具分别合并为 Nameplate、Postbox、Archive，统一原点、烘焙顶点色。GLB 共 585,100 字节。网页按 [位置表](../../src/experience/world/fixtures.ts) 放置。当前使用 Nameplate、Postbox 和 Archive。
- 如需从脚本重新生成，在项目根目录另起后台进程运行 `blender --background --factory-startup --python-exit-code 1 --python assets/blender/bay_props.py`。脚本会重建并覆盖上述两个资产，先另存手工改动。不要将此脚本直接在已有工程的前台窗口中运行。

## P4 探险机器人与场景字样

入口标识已恢复为 AY 铭牌下的蓝色字牌与档案箱上方的书本气泡。下方木匾和燕尾旗为历史方案。

[Ray 正面](./reviews/explorer/ray.jpg) · [背面奔跑](./reviews/explorer/run.jpg) · [工作室](./reviews/explorer/studio.jpg) · [码头](./reviews/explorer/dock.jpg)

- 造型依据用户提供的三列正背面对照和场景背影图，均采用左列 A。用 [Three.js 几何](../../src/experience/player/explorer.ts) 构建宽檐、黄铜包边和铆钉、半球灯罩与三道弧肋、双片雨披、金属领环、机械手指、厚靴和带皮扣的横筒包。头部、肩、腿、靴分别按关节合批。铜绿漆磨损取样使用关节局部坐标。透光灯罩与眼灯用着色器模拟。
- [动作](../../src/experience/player/model.ts) 由实走距离驱动。两条[红金飘带](../../src/experience/player/streamers.ts) 分别从圆筒包两端引出，长度约 1.11 和 1.26 米。每条沿长度分 32 段，用阻尼弹簧传递抬升和回落，转向时带尾保留上一段航向。按地形高度和工作室墙体轮廓限制带尾。细枝、草叶和缆绳暂未做逐三角形布料碰撞。
- [入口实物](../../src/experience/world/BayFixtures.tsx) 共享日出纹。工作室使用沿横梁展开的木匾，码头使用红边米色双面燕尾旗。两面分别映射字样以保证背面正读。中文优先楷体，缺字时回退到宋体或系统衬线字体。英文优先 Georgia。字样由本地 Canvas 生成，跟随场景透视与深度，不随镜头旋转。
