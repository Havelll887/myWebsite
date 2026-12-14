// In shelf order. Use the full title in a future reader and the shorter
// two-line imprint on the spine. The model owns neither URLs nor events.
const catalogue = [
    ['3DGS', '点云配准', '就两步，实现3DGS点云的自动配准', '#155358'],
    ['Cesium', '模型调色', 'Cesium模型又暗又蓝？调完这几个参数我舒服了', '#893c28'],
    ['Draco', '压缩与外链', '续篇：Draco压缩+贴图外链！模型34MB→4MB的终极优化', '#344352'],
    ['Draw Call', '瘦身四部曲', 'Draw Call从1388降到26：模型的"瘦身四部曲"', '#85532c'],
    ['Cesium', '移动与旋转', '如何实现精准操控？Cesium模型移动旋转控件实现', '#274f44'],
    ['WebGL', '点到多边形', 'WebGL入门1：从绘制一个点到多边形', '#763329'],
    ['Cesium', '框选工具', 'Cesium框选工具的3次进化：从卡顿到精准，我踩过这些坑', '#214352'],
];

// Local metres. The face centre and the pick size both come from the
// binding dimensions, including the convex leather and raised bands.
export const articleBooks = catalogue.map(([topic, imprint, title, leather], i) => {
    const height = [0.416, 0.409, 0.423, 0.42, 0.395, 0.412, 0.415][i];
    const x = 2.285 + 0.141 * i, y = 1.993, z = -9.721 + 0.008 * Math.cos(2 * i);
    return {
        topic, imprint, title, leather, x, y, z, height, width: 0.136,
        anchor: [x, y + height / 2, z + 0.026] as const,
        hitSize: [0.136, height, 0.064] as const,
    };
});
