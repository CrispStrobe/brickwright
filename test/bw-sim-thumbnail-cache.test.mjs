// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {Box3, BoxGeometry, Group, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, TorusGeometry} from 'three';
import {thumbnailCamera} from '../overlay/scratch-gui/src/lib/bw-sim/editor/palette.js';
import {partVisual} from '../overlay/scratch-gui/src/lib/bw-sim/view/part-geometry.js';
import {isPartThumbnail, readPartThumbnail, writePartThumbnail} from '../overlay/scratch-gui/src/lib/bw-sim/view/part-thumbnail-cache.js';

const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0voAAAAASUVORK5CYII=';
const newerPng = png.replace('CAQ', 'CAR');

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
        const image = png;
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

const source = readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-sim/view/part-thumbnails.js', import.meta.url), 'utf8');
const thumbSource = source.slice(source.indexOf('const poseMatrix')).replace(/^export /gm, '');
const deferred = () => {
    let resolve;
    const promise = new Promise(done => { resolve = done; });
    return {resolve, promise};
};
const fixture = (options = {}) => {
    const calls = {renders: 0, disposed: 0, lost: 0, writes: [], reads: [], meshes: []};
    const scope = {
        Box3, Group, Matrix4, Mesh, MeshStandardMaterial, PerspectiveCamera, Scene, TorusGeometry, thumbnailCamera, isPartThumbnail,
        LDU_M: 0.0004, BAND_RADIUS_LDU: 2, BANDS: [{part: 'belt', mm: 24}], PART_SURFACE: {},
        webglAvailable: () => true, addEdgeLines () {}, addPartLights () {}, edgeMaterials: () => ({edges: [], conditional: []}),
        partGeometry: () => new BoxGeometry(),
        partVisual: () => ({faces: new BoxGeometry(), complete: true}),
        unitOf: part => part.startsWith('unit:') ? {} : null,
        unitPoses: () => [{part: 'beam', position: [0, 0, 0], rotation: [1, 0, 0, 0, 1, 0, 0, 0, 1]}],
        WebGLRenderer: class {
            domElement = {dataset: {}, toDataURL: () => options.image?.() ?? png};
            setPixelRatio () {}
            setSize () { if (options.setupFails) throw new Error('viewport denied'); }
            setClearColor () {}
            render (scene) {
                calls.renders++;
                calls.scene = scene;
                calls.meshes.push(scene.children.length);
                if (options.drawFails?.()) throw new Error('WebGL context lost');
            }
            dispose () { calls.disposed++; }
            forceContextLoss () { calls.lost++; }
        },
        readPartThumbnail: id => {
            calls.reads.push(id);
            return options.restore?.(id) ?? Promise.resolve(null);
        },
        writePartThumbnail: (...args) => calls.writes.push(args),
        ...options.scope
    };
    const create = new Function(...Object.keys(scope), `${thumbSource}\nreturn createPartThumbnails;`)(...Object.values(scope));
    return {calls, create: (extra = {}) => create({colors: new Map(), color: 16, read: () => undefined, ...extra})};
};

test('stored invalid or oversized images are ignored just like invalid canvas captures', async () => {
    for (const bad of [12, 'data:,', 'data:image/png;base64,AA==', png.replace('AAAA', '???A'), png + 'A'.repeat(256 * 1024)]) {
        const previous = globalThis.caches;
        const previousLocation = globalThis.location;
        globalThis.location = {href: 'https://example.test/'};
        globalThis.caches = {open: async () => ({match: async () => new Response(String(bad)),
            put () { assert.fail('invalid image was written'); }})};
        try {
            assert.equal(isPartThumbnail(bad), false);
            assert.equal(await readPartThumbnail('invalid'), null);
            await writePartThumbnail('invalid', bad);
        } finally {
            globalThis.caches = previous;
            globalThis.location = previousLocation;
        }
    }
});

test('failed part, band and unit draws leave the scene empty and a successful renderer can retry them', () => {
    let fail = true;
    const {create, calls} = fixture({drawFails: () => fail});
    const thumbnails = create();
    try {
        for (const part of ['beam', 'belt', 'unit:pump']) {
            assert.equal(thumbnails.render(part), null);
            assert.equal(thumbnails.has(part), false);
            assert.equal(calls.scene.children.length, 0);
        }
        fail = false;
        for (const part of ['beam', 'belt', 'unit:pump']) {
            assert.equal(thumbnails.render(part), png);
            assert.equal(thumbnails.has(part), true);
            assert.equal(calls.scene.children.length, 0);
        }
        assert.deepEqual(calls.meshes, [1, 1, 1, 1, 1, 1]);
    } finally { thumbnails.dispose(); }
});

test('capture failures including the empty browser data URL do not poison the cache', () => {
    let image = 'data:,';
    const {create, calls} = fixture({image: () => image});
    const thumbnails = create({persistent: true});
    try {
        assert.equal(thumbnails.render('beam'), null);
        assert.equal(thumbnails.get('beam'), null);
        assert.equal(calls.writes.length, 0);
        image = png;
        assert.equal(thumbnails.render('beam'), png);
        assert.equal(calls.writes.length, 1);
    } finally { thumbnails.dispose(); }
});

test('an incomplete dependency or invalid bounds never submits a permanent thumbnail', () => {
    const faces = new BoxGeometry();
    faces.computeBoundingBox();
    faces.boundingBox.min.x = Infinity;
    let complete = false;
    const {create, calls} = fixture({scope: {partVisual: () => ({faces, complete})}});
    const thumbnails = create();
    try {
        assert.equal(thumbnails.render('beam'), null);
        complete = true;
        assert.equal(thumbnails.render('beam'), null);
        assert.equal(calls.renders, 0);
        faces.computeBoundingBox();
        assert.equal(thumbnails.render('beam'), png);
        assert.equal(calls.renders, 1);
    } finally {
        thumbnails.dispose();
        faces.dispose();
    }
});

test('a renderer that fails during setup is retired and leaves the named palette available', () => {
    const {create, calls} = fixture({setupFails: true});
    assert.equal(create(), null);
    assert.deepEqual([calls.disposed, calls.lost], [1, 1]);
});

test('concurrent disk restores coalesce without overwriting a newer in-memory render', async () => {
    const disk = deferred();
    const {create, calls} = fixture({restore: () => disk.promise, image: () => newerPng});
    const thumbnails = create({persistent: true});
    try {
        const first = thumbnails.restore('beam');
        const second = thumbnails.restore('beam');
        assert.equal(calls.reads.length, 1);
        assert.equal(thumbnails.render('beam'), newerPng);
        disk.resolve(png);
        assert.deepEqual(await Promise.all([first, second]), [newerPng, newerPng]);
        assert.equal(thumbnails.get('beam'), newerPng);
    } finally { thumbnails.dispose(); }
});

test('a late disk result from a disposed renderer is forgotten and disposal releases its context once', async () => {
    const disk = deferred();
    const {create, calls} = fixture({restore: () => disk.promise});
    const thumbnails = create({persistent: true});
    const awaiting = thumbnails.restore('beam');
    thumbnails.dispose();
    thumbnails.dispose();
    disk.resolve(png);
    assert.equal(await awaiting, null);
    assert.equal(thumbnails.render('beam'), null);
    assert.deepEqual([calls.disposed, calls.lost, calls.renders], [1, 1, 0]);
    const replacement = create({persistent: true});
    try { assert.equal(replacement.get('beam'), null); }
    finally { replacement.dispose(); }
});

test('instructions and transient catalogue previews cannot reuse unrelated renderer pictures', async () => {
    let image = png;
    const {create, calls} = fixture({image: () => image});
    const instructions = create();
    const nextInstructions = create();
    const stock = create({persistent: true});
    const catalogue = create({persistent: true});
    try {
        assert.equal(instructions.render('beam'), png);
        image = newerPng;
        assert.equal(nextInstructions.render('beam'), newerPng);
        image = png;
        assert.equal(stock.render('panel'), png);
        image = newerPng;
        assert.equal(await catalogue.restore('panel', undefined, {transient: true}), null);
        assert.equal(catalogue.render('panel', undefined, {transient: true}), newerPng);
        assert.deepEqual(calls.reads, []);
        assert.equal(calls.writes.length, 1);
    } finally { [instructions, nextInstructions, stock, catalogue].forEach(view => view.dispose()); }
});

const sub = file => `1 16 0 0 0 1 0 0 0 1 0 0 0 1 ${file}\n`;
const triangle = (size, colour = 16) => `3 ${colour} 0 0 0 ${size} 0 0 0 ${size} 0\n`;

test('a partial geometry is rebuilt when a missing primitive arrives through the same file reader', () => {
    const files = new Map([['parts/test-partial.dat', triangle(10) + sub('test-primitive.dat')]]);
    const read = path => files.get(path);
    const colors = new Map();
    const pending = partVisual('test-partial.dat', read, colors);
    assert.equal(pending.complete, false);
    assert.equal(pending.faces.attributes.position.count, 3);
    files.set('p/test-primitive.dat', triangle(20));
    const actual = partVisual('test-partial.dat', read, colors);
    assert.equal(actual.complete, true);
    assert.equal(actual.faces.attributes.position.count, 6);
});

test('embedded part text and higher-priority dependencies supersede earlier geometry under the same name', () => {
    const colors = new Map();
    const files = new Map([['parts/test-embedded.dat', sub('test-shadow.dat')], ['p/test-shadow.dat', triangle(10)]]);
    const read = path => files.get(path);
    const first = partVisual('test-embedded.dat', read, colors);
    files.set('parts/test-shadow.dat', triangle(20));
    const next = partVisual('test-embedded.dat', read, colors);
    assert.ok(next.faces.boundingBox.max.x > first.faces.boundingBox.max.x);
    const local = partVisual('test-embedded.dat', path => path === 'parts/test-embedded.dat' ? triangle(30) : undefined, colors);
    assert.ok(local.faces.boundingBox.max.x > next.faces.boundingBox.max.x);
});

test('cached geometry is reused across equivalent readers but follows updated fixed colours', () => {
    const read = path => path === 'parts/test-palette.dat' ? triangle(10, 4) : undefined;
    const red = new Map([[4, {value: '#ff0000', edge: '#330000'}]]);
    const blue = new Map([[4, {value: '#0000ff', edge: '#000033'}]]);
    const original = partVisual('test-palette.dat', read, red);
    assert.equal(partVisual('TEST-PALETTE.DAT', path => read(path), new Map(red)), original);
    const recolored = partVisual('test-palette.dat', read, blue);
    assert.deepEqual([...original.faces.attributes.color.array.slice(0, 3)], [1, 0, 0]);
    assert.deepEqual([...recolored.faces.attributes.color.array.slice(0, 3)], [0, 0, 1]);
});
