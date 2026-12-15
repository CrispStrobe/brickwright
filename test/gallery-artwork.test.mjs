// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {scopeAfter} from './helpers/js-scope.mjs';
import {circuitExamplesWithArtwork, galleryArtworkUrl} from '../overlay/scratch-gui/src/lib/gallery-artwork.js';
import {filterModelExamples, visibleExampleModels} from
    '../overlay/scratch-gui/src/lib/bw-sim/model/example-browser.js';
import {crispLibExampleGallery} from '../overlay/scratch-gui/src/lib/crisplib-example-gallery.js';
import galleryIndexes from '../overlay/scratch-gui/gallery-artwork-index.cjs';

const root = fileURLToPath(new URL('..', import.meta.url));

test('gallery artwork keeps unchanged versions, refreshes a changed model, and repairs a missing image', () => {
    const dir = mkdtempSync(join(tmpdir(), 'bw-gallery-artwork-'));
    const source = join(dir, 'source');
    const out = join(dir, 'covers');
    const file = 'driving-base.ldr';
    const relativeModel = join('static/sim-lab/models', file);
    mkdirSync(join(source, 'static/sim-lab/models'), {recursive: true});
    symlinkSync(join(root, 'overlay/scratch-gui/static/ldraw'), join(source, 'static/ldraw'), 'dir');
    const original = readFileSync(join(root, 'overlay/scratch-gui', relativeModel), 'utf8');
    writeFileSync(join(source, relativeModel), original);
    const run = () => execFileSync(process.execPath,
        ['scripts/generate-gallery-artwork.mjs', '--only', file, '--source-root', source, '--out', out],
        {cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe']});
    const record = () => JSON.parse(readFileSync(join(out, 'manifest.json'))).robots[file];
    try {
        assert.match(run(), /1 generated, 0 current, 0 failed/);
        const before = record();
        assert.match(before.artwork, /^[0-9a-f]{64}\.png$/);
        assert.match(run(), /0 generated, 1 current, 0 failed/);
        assert.deepEqual(record(), before);

        const modified = original.replace(/^1 71 /m, '1 4 ');
        assert.notEqual(modified, original);
        writeFileSync(join(source, relativeModel), modified);
        assert.match(run(), /1 generated, 0 current, 0 failed/);
        const changed = record();
        assert.notEqual(changed.input, before.input);
        assert.notEqual(changed.artwork, before.artwork);
        assert.equal(changed.renderer, before.renderer);
        assert.throws(() => readFileSync(join(out, before.artwork)), {code: 'ENOENT'});

        rmSync(join(out, changed.artwork));
        assert.match(run(), /1 generated, 0 current, 0 failed/);
        assert.deepEqual(record(), changed);

        rmSync(join(source, relativeModel));
        assert.throws(run, /failed driving-base\.ldr/);
        assert.deepEqual(record(), changed, 'a failed rebuild keeps the verified cover');
        assert.equal(readFileSync(join(out, changed.artwork)).length, changed.bytes);
        assert.throws(() => readFileSync(join(out, '.generation-lock')), {code: 'ENOENT'});

        writeFileSync(join(source, relativeModel), modified);
        const manifestPath = join(out, 'manifest.json');
        const manifest = JSON.parse(readFileSync(manifestPath));
        manifest.robots[file].source = 'previous.ldr';
        writeFileSync(manifestPath, JSON.stringify(manifest));
        assert.match(run(), /1 generated, 0 current, 0 failed/);
        assert.deepEqual(record(), changed, 'matching render bytes do not reuse an old source binding');
    } finally {
        rmSync(dir, {recursive: true, force: true});
    }
});

test('circuit card artwork is optional, file-bound and uses content-addressed app assets', () => {
    const source = 'blink/circuit.json';
    const examples = [{id: 'blink', files: {circuit: source}}, {id: 'demo', files: {circuit: 'demo/circuit.json'}}];
    const artwork = `${'a'.repeat(64)}.svg`;
    assert.equal(circuitExamplesWithArtwork(examples, {blink: ['wrong', artwork]}), examples);
    const decorated = circuitExamplesWithArtwork(examples, {blink: [source, artwork]});
    assert.equal(decorated[0].artworkUrl, `static/thumbnails/gallery-artwork/${artwork}`);
    assert.equal(decorated[1], examples[1]);
    assert.equal(galleryArtworkUrl('../thumbnail.png'), undefined);
});

test('runtime indexes contain the shipped covers and retain their cache keys across metadata-only changes', () => {
    const manifest = JSON.parse(readFileSync(join(root, 'overlay/scratch-gui', galleryIndexes.artworkDirectory, 'manifest.json')));
    const {robots, circuits} = galleryIndexes.buildGalleryArtworkIndexes(manifest);
    for (const [editor, {path, bytes}] of Object.entries({robots, circuits})) {
        const digest = createHash('sha256').update(bytes).digest('hex');
        assert.ok(path.endsWith(`/${editor}.${digest}.json`));
        const records = JSON.parse(bytes);
        assert.deepEqual(Object.keys(records).sort(), Object.keys(manifest[editor]).sort());
        for (const [key, cover] of Object.entries(manifest[editor])) {
            assert.deepEqual(records[key], editor === 'robots' ? cover.artwork : [cover.source, cover.artwork]);
        }
    }
    const record = Object.values(manifest.robots)[0];
    record.renderer = 'new metadata';
    assert.equal(galleryIndexes.buildGalleryArtworkIndexes(manifest).robots.path, robots.path);
    record.artwork = `${'a'.repeat(64)}.png`;
    const after = galleryIndexes.buildGalleryArtworkIndexes(manifest);
    assert.notEqual(after.robots.path, robots.path);
    assert.equal(after.circuits.path, circuits.path);
});

const pin = (digit, extension = 'png') => `${digit.repeat(64)}.${extension}`;
const cover = pin('a');
const otherCover = pin('b');
const circuitPath = 'blink/circuit.json';
const indexResponse = index => ({ok: true, json: async () => index});
const artworkSource = readFileSync(join(root, 'overlay/scratch-gui/src/lib/gallery-artwork.js'), 'utf8');
const runtime = (indexes, fetch) => new Function('process', 'fetch',
    artworkSource.replace(/^export /gm, '') + '\nreturn loadGalleryArtwork;')(
    {env: {BW_GALLERY_ARTWORK_INDEXES: indexes}}, fetch
);

test('a gallery with artwork disabled shares a stable empty result', async () => {
    const load = runtime(undefined, assert.fail);
    assert.equal(load('circuits'), load('circuits'));
    assert.equal(load('robots'), load('circuits'));
    assert.deepEqual(await load('circuits'), {});
});

test('a synchronous WebView fetch failure is optional and the next open retries', async () => {
    let calls = 0;
    const load = runtime({robots: 'covers.json'}, () => {
        if (++calls === 1) throw new Error('fetch unavailable');
        return indexResponse({model: cover});
    });
    assert.deepEqual(await load('robots'), {});
    assert.deepEqual(await load('robots'), {model: cover});
    assert.equal(calls, 2);
});

test('a broken artwork index is evicted even when its outer JSON shape is valid', async () => {
    let requests = 0;
    const load = runtime({robots: 'covers.json'}, () => indexResponse({
        model: ++requests === 1 ? pin('a', 'svg') : cover
    }));
    assert.deepEqual(await load('robots'), {});
    assert.deepEqual(await load('robots'), {model: cover});
    assert.equal(requests, 2);
});

test('a partially damaged index keeps its usable covers immutable for other consumers', async () => {
    const load = runtime({circuits: 'covers.json'}, () => indexResponse({
        bad: {0: circuitPath, 1: cover}, blink: [circuitPath, cover], missing: [null, cover]
    }));
    const first = load('circuits');
    const second = load('circuits');
    assert.equal(first, second);
    const records = await first;
    assert.deepEqual(records, {blink: [circuitPath, cover]});
    assert.throws(() => { records.blink[1] = otherCover; }, TypeError);
    assert.throws(() => { records.missing = [circuitPath, cover]; }, TypeError);
    assert.equal((await second).blink[1], cover);
});

test('galleries validate their own record shapes even with a shared URL', async () => {
    const load = runtime({robots: 'covers.json', circuits: 'covers.json'}, () => indexResponse({
        robot: cover, blink: [circuitPath, otherCover]
    }));
    const [robots, circuits] = await Promise.all([load('robots'), load('circuits')]);
    assert.deepEqual(robots, {robot: cover});
    assert.deepEqual(circuits, {blink: [circuitPath, otherCover]});
});

test('circuit decoration ignores inherited and array-like artwork records', () => {
    const list = [{id: 'blink', files: {circuit: circuitPath}}];
    assert.equal(circuitExamplesWithArtwork(list, Object.create({blink: [circuitPath, cover]})), list);
    assert.equal(circuitExamplesWithArtwork(list, {blink: {0: circuitPath, 1: cover}}), list);
});

test('runtime index publication tolerates bad records and is independent of manifest entry order', () => {
    const first = galleryIndexes.buildGalleryArtworkIndexes({schema: 1,
        robots: {z: {artwork: cover}, a: {artwork: otherCover}, broken: null},
        circuits: {blink: {source: circuitPath, artwork: cover}, missing: {artwork: cover}}});
    const second = galleryIndexes.buildGalleryArtworkIndexes({schema: 1,
        robots: {a: {artwork: otherCover}, z: {artwork: cover}},
        circuits: {blink: {source: circuitPath, artwork: cover}}});
    assert.deepEqual(first, second);
    assert.deepEqual(JSON.parse(first.robots.bytes), {a: otherCover, z: cover});
});

test('model search matches German umlaut transliterations and compatibility characters', () => {
    const models = [{file: 'frame.ldr', title: {de: 'Rollenführung', en: 'Frame Ⅳ'}}];
    const details = {'frame.ldr': {pieces: 1, description: {}, hubs: []}};
    for (const query of ['Rollenfuehrung', 'rollenfuhrung', 'Frame IV', 'Frame Ⅳ']) {
        assert.deepEqual(filterModelExamples(models, details, {query}), models, query);
    }
});

test('model search can match program filenames and unlocalized model metadata', () => {
    const models = [{file: 'frame.ldr', title: 'Steering rig', example: 'follow-line.bw'}];
    const details = {'frame.ldr': {description: 'Adjustable track', author: 'Builder', license: 'BSD-3-Clause'}};
    assert.deepEqual(filterModelExamples(models, details, {query: 'steering follow line adjustable BSD'}), models);
});

test('size filters leave models with missing or invalid piece counts out of either bucket', () => {
    const models = ['missing', 'invalid', 'negative', 'small', 'large'].map(file => ({file}));
    const details = {missing: {}, invalid: {pieces: '32'}, negative: {pieces: -5}, small: {pieces: 50}, large: {pieces: 51}};
    assert.deepEqual(filterModelExamples(models, details, {size: 'small'}), [models[3]]);
    assert.deepEqual(filterModelExamples(models, details, {size: 'large'}), [models[4]]);
    assert.deepEqual(filterModelExamples(models, details), models);
});

test('blocked models stay out of default results even when a simulation check was recorded', () => {
    const blocked = {blocked: true, experimental: true, simulationChecked: true};
    const checked = {experimental: true, simulationChecked: true};
    assert.deepEqual(visibleExampleModels([blocked, checked]), [checked]);
    assert.deepEqual(visibleExampleModels([blocked, checked], true), [blocked, checked]);
});

const circuitSource = readFileSync(join(root, 'overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx'), 'utf8');
const circuit = (artwork, catalog, supplemental) => {
    const implementation = new Function('loadGalleryArtwork', 'circuitExamplesWithArtwork', 'circuitGalleryExample', 'crispLibExampleGallery',
        scopeAfter(circuitSource, 'loadExamplesGallery () {').slice(1, -1));
    return {
        loadExamplesGallery () { return implementation.call(this, artwork, circuitExamplesWithArtwork, example => example, crispLibExampleGallery); },
        loadCrispLibCircuitExamples: supplemental,
        loadExamples: catalog,
        state: {},
        setState (update) { Object.assign(this.state, update); }
    };
};
const list = [{id: 'blink', files: {circuit: circuitPath}}];
const metadata = {blink: [circuitPath, cover]};
const flush = () => new Promise(resolve => setImmediate(resolve));

test('Circuit Gallery cards render while optional artwork and supplemental examples are pending', async () => {
    const covers = Promise.withResolvers(), extras = Promise.withResolvers();
    const host = circuit(() => covers.promise, async () => list, () => extras.promise);
    const request = host.loadExamplesGallery();
    await flush();
    assert.deepEqual(host.state.galleryExamples, list);
    extras.resolve([{id: 'extra'}]);
    await request;
    assert.deepEqual(host.state.galleryExamples.map(example => example.id), ['blink', 'extra']);
    covers.resolve(metadata);
    await flush();
    assert.equal(host.state.galleryExamples[0].artworkUrl, galleryArtworkUrl(cover));
});

test('a missing supplemental chunk leaves the main circuit cards available and retryable', async () => {
    const covers = Promise.resolve(metadata);
    let extraAttempts = 0;
    const host = circuit(() => covers, async () => list, async () => {
        if (++extraAttempts === 1) throw new Error('Chunk unavailable');
        return [{id: 'extra'}];
    });
    await host.loadExamplesGallery();
    assert.equal(host.state.galleryExamples[0].id, 'blink');
    await host.loadExamplesGallery();
    assert.deepEqual(host.state.galleryExamples.map(example => example.id), ['blink', 'extra']);
});

test('supplemental circuit cards stay available during a catalog failure', async () => {
    const covers = Promise.resolve({});
    const host = circuit(() => covers, async () => null, async () => [{id: 'extra'}]);
    await host.loadExamplesGallery();
    assert.deepEqual(host.state.galleryExamples.map(example => example.id), ['extra']);
});

test('old circuit artwork cannot replace the cards from a newer opening', async () => {
    const old = Promise.withResolvers();
    const next = Promise.resolve({blink: [circuitPath, otherCover]});
    let loads = 0;
    const host = circuit(() => ++loads === 1 ? old.promise : next, async () => list, async () => []);
    await host.loadExamplesGallery();
    await host.loadExamplesGallery();
    old.resolve(metadata);
    await flush();
    assert.equal(host.state.galleryExamples[0].artworkUrl, galleryArtworkUrl(otherCover));
});
