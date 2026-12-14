/* eslint-env jest */
import { Group, Mesh, MeshStandardMaterial, SRGBColorSpace, Texture } from 'three';
import { followBookLanguage } from './bookLanguage';

const initial = document.documentElement.lang;
afterEach(() => {
    document.documentElement.lang = initial;
});

function setup(lang) {
    document.documentElement.lang = lang;
    const root = new Group();
    const original = new MeshStandardMaterial({ name: 'EastFolio', map: new Texture() });
    const cover = new Mesh(undefined, original);
    const page = new Mesh(undefined, original);
    const figure = new Mesh();
    const paint = figure.material;
    root.add(cover, page, figure);
    const english = new Texture();
    const release = jest.spyOn(english, 'dispose');
    let resolve;
    const pending = new Promise(accept => { resolve = accept; });
    const loader = { loadAsync: jest.fn(() => pending) };
    const detach = followBookLanguage(root, loader);
    return { cover, page, original, figure, paint, loader, resolve, english, release, detach };
}

test('the cover and all pages switch together, without changing the figure or cached GLB', async () => {
    const { cover, page, original, figure, paint, loader, resolve, english, release, detach } = setup('zh-CN');
    expect(loader.loadAsync).not.toHaveBeenCalled();
    const chinese = original.map;
    page.rotation.y = 1.38;
    document.documentElement.lang = 'en';
    await Promise.resolve();
    expect(loader.loadAsync).toHaveBeenCalledTimes(1);
    document.documentElement.lang = 'zh-CN';
    resolve(english);
    await Promise.resolve();
    expect(page.material.map).toBe(chinese);
    document.documentElement.lang = 'en';
    await Promise.resolve();
    expect(loader.loadAsync).toHaveBeenCalledTimes(1);
    expect(cover.material.map).toBe(english);
    expect(page.material.map).toBe(english);
    expect(english.colorSpace).toBe(SRGBColorSpace);
    expect(english.flipY).toBe(false);
    expect(original.map).toBe(chinese);
    expect(figure.material).toBe(paint);
    expect(page.rotation.y).toBe(1.38);
    document.documentElement.lang = 'zh-CN';
    await Promise.resolve();
    expect(page.material.map).toBe(chinese);
    detach();
    expect(cover.material).toBe(original);
    expect(release).toHaveBeenCalledTimes(1);
});

test('an English visit can end before the alternate texture arrives', async () => {
    const { loader, page, original, detach, resolve, english, release } = setup('en');
    expect(loader.loadAsync).toHaveBeenCalledTimes(1);
    detach();
    resolve(english);
    await Promise.resolve();
    expect(release).toHaveBeenCalledTimes(1);
    expect(page.material).toBe(original);
});
