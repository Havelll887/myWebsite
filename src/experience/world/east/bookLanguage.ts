import { Mesh, SRGBColorSpace, TextureLoader, type MeshStandardMaterial, type Object3D, type Texture } from 'three';

// Bay updates <html lang> even when the language preference cannot be persisted.
// Clone only the printed material. The GLTFLoader cache and the mixer stay intact.
export function followBookLanguage(root: Object3D, loader = new TextureLoader()) {
    const pages: Mesh[] = [];
    root.traverse((node) => {
        if (node instanceof Mesh && node.material.name === 'EastFolio') pages.push(node);
    });
    if (!pages.length) throw new Error('Missing EastFolio in cabin-east.glb');
    const original = pages[0].material as MeshStandardMaterial;
    const paper = original.clone();
    for (const page of pages) page.material = paper;

    const html = document.documentElement;
    let english: Texture | undefined;
    let loading = false;
    let disposed = false;
    function update() {
        const en = /^en(-|$)/i.test(html.lang);
        paper.map = en && english ? english : original.map;
        if (!en || english || loading) return;
        loading = true;
        loader.loadAsync(process.env.PUBLIC_URL + '/models/cabin-east-en.png').then(
            (texture) => {
                if (disposed) {
                    texture.dispose();
                    return;
                }
                texture.colorSpace = SRGBColorSpace;
                texture.flipY = false;
                english = texture;
                update(); // The reader may have switched back while the image was loading.
            },
            () => {
                loading = false; // Keep the embedded print and retry on the next language change.
            }
        );
    }
    const observer = new MutationObserver(update);
    observer.observe(html, { attributeFilter: ['lang'] });
    update();
    return () => {
        disposed = true;
        observer.disconnect();
        for (const page of pages) page.material = original;
        paper.dispose();
        english?.dispose();
    };
}
