import {
    DoubleSide,
    EqualStencilFunc,
    GreaterDepth,
    IncrementStencilOp,
    Mesh,
    SkinnedMesh,
    MeshBasicMaterial,
    ReplaceStencilOp,
} from 'three';

// Keep the scene's full depth buffer. Visible parts of Ray reserve their pixels
// after opaque scenery. Only draw a silhouette where scenery actually wins the
// depth test. Increment once so nested joints never accumulate opacity.
export function createSilhouette() {
    const amber = new MeshBasicMaterial({
        color: '#ffdf89',
        fog: false,
        side: DoubleSide,
        forceSinglePass: true,
        transparent: true,
        opacity: 0.58,
        depthWrite: false,
        depthFunc: GreaterDepth,
        stencilWrite: true,
        stencilFunc: EqualStencilFunc,
        stencilRef: 0,
        stencilZPass: IncrementStencilOp,
    });
    function outline(mesh: Mesh) {
        mesh.renderOrder = 5;
        Object.assign(mesh.material, {
            stencilWrite: true,
            stencilRef: 1,
            stencilZPass: ReplaceStencilOp,
        });
        const hidden =
            mesh instanceof SkinnedMesh
                ? new SkinnedMesh(mesh.geometry, amber)
                : new Mesh(mesh.geometry, amber);
        if (hidden instanceof SkinnedMesh && mesh instanceof SkinnedMesh) {
            hidden.bind(mesh.skeleton, mesh.bindMatrix);
            hidden.frustumCulled = false;
        }
        hidden.renderOrder = 6;
        mesh.add(hidden);
    }
    return { outline, setVisible(visible: boolean) { amber.visible = visible; }, dispose: () => amber.dispose() };
}
