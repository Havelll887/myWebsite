import { useEffect } from 'react';
import { useLoader } from '@react-three/fiber';
import { ImageLoader, Loader, Texture, TextureLoader } from 'three';
import files from './bay-assets.json';
import { retry } from './retry';

type MapName = 'sky' | 'foliage' | 'paint' | 'normal' | 'light';
const { previews } = files as typeof files & { previews: Record<MapName, string> };

// Only the embedded preview suspends. Even a browser that blocks data URLs
// can draw the world with a neutral pixel until the regular URL succeeds.
class Preview extends Loader<Texture> {
    load(name: MapName, loaded: (map: Texture) => void) {
        new TextureLoader().load(previews[name], loaded, undefined, () => {
            const pixel = document.createElement('canvas');
            pixel.width = pixel.height = 1;
            const ctx = pixel.getContext('2d')!;
            ctx.fillStyle = { normal: '#8080ff', light: '#ff99b3', paint: '#d79654',
                sky: '#123870', foliage: 'transparent' }[name];
            ctx.fillRect(0, 0, 1, 1);
            const texture = new Texture(pixel);
            texture.needsUpdate = true;
            loaded(texture);
        });
    }
}

const upgrading = new WeakSet<Texture>();
export function useBayMap(name: MapName) {
    const map = useLoader(Preview, name);
    // The first commit waits for the essential models. Start the larger images
    // afterwards, sharing a single upgrade across the sky and all window panes.
    useEffect(() => {
        if (upgrading.has(map)) return;
        upgrading.add(map);
        const url = process.env.PUBLIC_URL + '/' + files[name];
        retry(() => new ImageLoader().loadAsync(url)).then(image => {
            // Release the small GPU allocation before changing dimensions. The
            // same texture stays bound to the shaders and the animated rig.
            map.dispose();
            map.image = image;
            map.needsUpdate = true;
        }, () => {
            upgrading.delete(map);
            console.warn('Keeping preview for', url);
        });
    }, [map, name]);
    return map;
}
