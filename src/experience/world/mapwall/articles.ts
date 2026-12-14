// In shelf order. Use the full title in a future reader and the shorter
// two-line imprint on the spine. The model owns neither URLs nor events.
const catalogue = [
    ['3DGS', '点云配准', '就两步，实现3DGS点云的自动配准'],
    ['Cesium', '模型调色', 'Cesium模型又暗又蓝？调完这几个参数我舒服了'],
    ['Draco', '压缩与外链', '续篇：Draco压缩+贴图外链！模型34MB→4MB的终极优化'],
    ['Draw Call', '瘦身四部曲', 'Draw Call从1388降到26：模型的"瘦身四部曲"'],
    ['Cesium', '移动与旋转', '如何实现精准操控？Cesium模型移动旋转控件实现'],
    ['WebGL', '点到多边形', 'WebGL入门1：从绘制一个点到多边形'],
    ['Cesium', '框选工具', 'Cesium框选工具的3次进化：从卡顿到精准，我踩过这些坑'],
];

// Local metres. The face centre and the pick size both come from the
// binding dimensions, including the convex leather and raised bands.
export const articleBooks = catalogue.map(([topic, imprint, title], i) => {
    // Register the seven spines on a common baseline for the continuous seascape.
    const height = 0.416, width = 0.136, leather = '#ecdfbf';
    const x = 2.285 + 0.141 * i, y = 1.993, z = -9.703;
    return {
        topic, imprint, title, leather, x, y, z, height, width,
        anchor: [x, y + height / 2, z + 0.026] as const,
        hitSize: [width, height, 0.064] as const,
    };
});
