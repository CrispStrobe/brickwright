// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {readPartThumbnail, writePartThumbnail} from '../overlay/scratch-gui/src/lib/bw-sim/view/part-thumbnail-cache.js';

test('generated thumbnails survive reinstantiation, keep build keys separate and evict old entries', async () => {
    const values = new Map();
    const cache = {
        put: async (key, value) => { values.set(key, value); },
        match: async key => values.get(key)?.clone(),
        keys: async () => [...values.keys()],
        delete: async key => values.delete(key)
    };
    const previous = globalThis.caches;
    const previousLocation = globalThis.location;
    globalThis.caches = {open: async () => cache};
    globalThis.location = {href: 'https://example.test/'};
    try {
        const image = 'data:image/png;base64,AA==';
        await writePartThumbnail('release-a:128:beam', image);
        assert.equal(await readPartThumbnail('release-a:128:beam'), image);
        assert.equal(await readPartThumbnail('release-b:128:beam'), null);
        for (let n = 0; n < 384; n++) await writePartThumbnail(`release-b:128:${n}`, image);
        assert.equal(values.size, 384);
        assert.equal(await readPartThumbnail('release-a:128:beam'), null);
        assert.equal(await readPartThumbnail('release-b:128:383'), image);
        await writePartThumbnail('invalid', 'not a thumbnail');
        assert.equal(await readPartThumbnail('invalid'), null);
        globalThis.caches = {open: async () => { throw new Error('disabled'); }};
        assert.equal(await readPartThumbnail('release-b:128:383'), null);
        await writePartThumbnail('unavailable', image);
    } finally {
        globalThis.caches = previous;
        globalThis.location = previousLocation;
    }
});

test('a failed Robot Lab thumbnail draw leaves no mesh in the shared scene', () => {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-sim/view/part-thumbnails.js', import.meta.url), 'utf8');
    const start = source.indexOf('    const render =');
    const body = source.slice(start, source.indexOf('\n    return {', start));
    const meshes = new Set();
    let ringsDisposed = 0;
    const bounds = {toArray: () => [0, 0, 0]};
    const fixtures = {
        color: 16, drawn: new Map(), key: part => part, remember() {}, colors: new Map(),
        faces: [{color: {set() {}}}], linesFor() {},
        bandThumbnailGeometry: () => ({
            attributes: {position: {}}, boundingBox: {min: bounds, max: bounds},
            dispose() { ringsDisposed++; }
        }),
        Mesh: class {}, scene: {add: mesh => meshes.add(mesh), remove: mesh => meshes.delete(mesh)},
        thumbnailCamera: () => ({position: [], up: [], target: []}),
        camera: {position: {fromArray() {}}, up: {fromArray() {}}, lookAt() {}, updateProjectionMatrix() {}},
        renderer: {render() { throw new Error('WebGL context lost'); }},
        // A palette unit (editor/units.js) is drawn as one group of its parts.
        unitOf: part => (part.startsWith('unit:') ? {} : null),
        unitGroup: () => ({group: {unit: true}, box: {min: bounds, max: bounds}})
    };
    const render = new Function(...Object.keys(fixtures), `${body}\nreturn render;`)(...Object.values(fixtures));
    assert.equal(render('belt'), null);
    assert.equal(meshes.size, 0);
    assert.equal(ringsDisposed, 1);
    // A unit whose draw fails leaves its group in the scene no more than a part does.
    let added = 0;
    const scene = fixtures.scene;
    const add = scene.add;
    scene.add = m => { added++; add(m); };
    assert.equal(render('unit:pneumatic-pump'), null);
    assert.equal(added, 1, 'the unit\'s group was put in the scene');
    assert.equal(meshes.size, 0, 'and taken out again');
    assert.equal(ringsDisposed, 1, 'a unit has no ring of its own to dispose');
});
