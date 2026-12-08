// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors
//
// Parts from the whole LDraw catalogue (the Robot Lab palette's "+"):
//
//   - ldraw/ldraw-catalog.js reads single files out of the ldraw-stl mirror (one zip
//     cut into chunks, an index of each file's compressed bytes): by HTTP range
//     requests, across chunk borders, and with whole chunks where a server ignores Range;
//   - fetchLDrawClosure takes what is vendored from static/ldraw/ and only the rest from
//     the catalogue, without asking static/ldraw/ for files ldraw-lock.json does not list;
//   - part-meta/catalog-parts.js turns a part into metadata the session accepts: a part
//     the deriver admits is a normal part, one with nothing to connect to a decoration
//     (no connectors, body colliders, mass from its volume), an alias nothing;
//   - added parts are kept in storage and survive a broken entry;
//   - the catalogue search (editor/palette.js searchCatalogue) ranks the part number first.
//
// The mirror here is built from the vendored files themselves (scripts/lib/ldraw-catalogue-fixture.mjs), so the test needs no network.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, existsSync} from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {openLDrawCatalog} from '../overlay/scratch-gui/src/lib/bw-sim/ldraw/ldraw-catalog.js';
import {fetchLDrawClosure, fetchModelDrawing, vendoredFiles} from '../overlay/scratch-gui/src/lib/bw-sim/ldraw/ldraw-fetch.js';
import {catalogPartMeta, DECORATION} from '../overlay/scratch-gui/src/lib/bw-sim/part-meta/catalog-parts.js';
import {createCatalogPartStore, creditOf, CATALOG_PARTS_KEY} from '../overlay/scratch-gui/src/lib/bw-sim/part-meta/catalog-store.js';
import {validatePartMeta} from '../overlay/scratch-gui/src/lib/bw-sim/contracts.js';
import {BUILTIN_KINDS} from '../overlay/scratch-gui/src/lib/bw-sim/kinds/index.js';
import {MIN_ENGAGE_LDU} from '../overlay/scratch-gui/src/lib/bw-sim/kinds/pin-axle.js';
import {searchCatalogue} from '../overlay/scratch-gui/src/lib/bw-sim/editor/palette.js';
import {CATALOGUE_ONLY, vendoredLDraw, buildCatalogueFixture} from '../scripts/lib/ldraw-catalogue-fixture.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LDRAW = path.join(ROOT, 'overlay/scratch-gui/static/ldraw');
const CHECK = {validate: validatePartMeta, kinds: BUILTIN_KINDS.connectors, minEngage: MIN_ENGAGE_LDU};
const BASE = 'https://mirror.test/library/';

/** A fetch over the mirror (and static/ldraw/ for the app's own files); counts what it is asked. */
const fakeFetch = (served, {ranges = true} = {}) => {
    const asked = [];
    const fetchImpl = async (url, init = {}) => {
        asked.push(url);
        const respond = (status, body) => ({ok: status >= 200 && status < 300, status,
            json: async () => JSON.parse(body.toString()), text: async () => body.toString('utf8'),
            arrayBuffer: async () => body.buffer.slice(body.byteOffset, body.byteOffset + body.length)});
        if (url.startsWith(BASE)) {
            const body = served.get(url.slice(BASE.length));
            if (!body) return respond(404, Buffer.alloc(0));
            const range = ranges && /bytes=(\d+)-(\d+)/.exec(init.headers?.Range || '');
            return range ? respond(206, body.subarray(Number(range[1]), Number(range[2]) + 1)) : respond(200, body);
        }
        const file = path.join(LDRAW, url.replace(/^static\/ldraw\//, ''));
        return existsSync(file) ? respond(200, readFileSync(file)) : respond(404, Buffer.alloc(0));
    };
    return {fetchImpl, asked};
};

const all = new Map([...vendoredLDraw(LDRAW), ...Object.entries(CATALOGUE_ONLY)]);
const mirror = buildCatalogueFixture(all);

test('the catalogue reads single files by range requests, across chunk borders', async () => {
    const {fetchImpl, asked} = fakeFetch(mirror.served);
    const lib = await openLDrawCatalog({base: BASE, fetchImpl, inflateRaw: d => zlib.inflateRawSync(d)});
    assert.ok(mirror.chunks.length > 10, 'small chunks, so files straddle borders');
    assert.equal(lib.tag, '2026-09-30/aaaaaaaaaaaa');
    let straddling = 0;
    for (const [rel, text] of all) {
        const [start, csize] = JSON.parse(mirror.served.get('files.json'))[rel];
        if (Math.floor(start / (16 * 1024)) !== Math.floor((start + csize - 1) / (16 * 1024))) straddling++;
        assert.equal(await lib.read(rel), text, rel);
    }
    assert.ok(straddling > 0, 'some file spans two chunks');
    assert.ok(asked.filter(u => /\.zip\.\d+$/.test(u)).length >= all.size, 'one range request per file (or two at a border)');
    const catalog = await lib.catalog();
    assert.ok(catalog.some(p => p.part === 'zz-sticker.dat' && p.title === 'Sticker  1 x  2 Test'));
});

test('a server that ignores Range gets each chunk fetched once', async () => {
    const {fetchImpl, asked} = fakeFetch(mirror.served, {ranges: false});
    const lib = await openLDrawCatalog({base: BASE, fetchImpl, inflateRaw: d => zlib.inflateRawSync(d)});
    for (const rel of ['parts/3001.dat', 'p/stud.dat', 'parts/zz-sticker.dat', 'parts/3001.dat']) assert.equal(await lib.read(rel), all.get(rel));
    const chunkFetches = asked.filter(u => /\.zip\.\d+$/.test(u));
    assert.equal(chunkFetches.length, new Set(chunkFetches).size, 'no chunk twice');
});

test('a closure takes vendored files from static/ldraw and only the rest from the catalogue', async () => {
    const {fetchImpl, asked} = fakeFetch(mirror.served);
    const lib = openLDrawCatalog({base: BASE, fetchImpl, inflateRaw: d => zlib.inflateRawSync(d)});
    const lock = JSON.parse(readFileSync(path.join(LDRAW, 'ldraw-lock.json'), 'utf8'));
    const local = Promise.resolve(new Set(Object.keys(lock.files).map(f => f.toLowerCase())));
    const closure = await fetchLDrawClosure(['zz-brick.dat'], {fetchImpl, base: 'static/ldraw/', fallback: {library: lib, local}});
    assert.deepEqual(closure.missing, []);
    assert.deepEqual(closure.fromCatalogue, ['parts/zz-brick.dat'], 'only the part itself is not vendored');
    assert.ok(closure.files.has('parts/3001.dat') && closure.files.has('p/stud.dat'));
    const local404 = asked.filter(u => u.startsWith('static/ldraw/') && !existsSync(path.join(LDRAW, u.slice('static/ldraw/'.length))));
    assert.deepEqual(local404, [], 'no request to static/ldraw for a file ldraw-lock.json does not list');
    // Without a fallback nothing changes: the catalogue part is missing.
    const without = await fetchLDrawClosure(['zz-brick.dat'], {fetchImpl, base: 'static/ldraw/', fallback: null});
    assert.deepEqual(without.missing, ['zz-brick.dat']);
});

test('a catalogue part is a normal part, a decoration, or nothing', async () => {
    const read = p => all.get(p.toLowerCase());
    const brick = catalogPartMeta('zz-brick.dat', read, CHECK);
    assert.equal(brick.decoration, false, brick.why.join('; '));
    assert.deepEqual(validatePartMeta(brick.meta, {connectorKinds: CHECK.kinds}), []);
    assert.ok(brick.meta.connectors.some(c => c.type === 'stud') && brick.meta.catalogue);

    const sticker = catalogPartMeta('zz-sticker.dat', read, CHECK);
    assert.equal(sticker.decoration, true);
    assert.equal(sticker.meta.category, DECORATION);
    assert.deepEqual(sticker.meta.connectors, []);
    assert.ok(sticker.meta.colliders.length > 0 && sticker.meta.massGrams > 0);
    assert.ok(sticker.meta.colliders.every(c => c.shape !== 'box' || c.halfExtents.every(h => h >= 0.5)), 'a flat part keeps some thickness');
    assert.deepEqual(validatePartMeta(sticker.meta, {connectorKinds: CHECK.kinds}), [], 'the session accepts a decoration');
    assert.ok(sticker.why.length > 0, 'it says why it joins nothing');

    // An alias ('~Moved to 3001': one part, placed unturned at the origin) is its target under its own name, so
    // a model naming the old number works (3023.dat → 3023b.dat in today's library). The catalogue's "+" still
    // does not offer it (scripts/lib/sim-lab-catalogue-gate.mjs).
    const alias = catalogPartMeta('zz-alias.dat', read, CHECK);
    const target = catalogPartMeta('3001.dat', read, CHECK);
    assert.equal(alias.meta.part, 'zz-alias.dat');
    assert.deepEqual(alias.meta.connectors, target.meta.connectors);
    // An obsolete file that is anything else (two parts, or one turned) is still nothing.
    const obsolete = p => (p === 'parts/zz-obsolete.dat'
        ? '0 ~Obsolete pair\n1 16 0 0 0 1 0 0 0 1 0 0 0 1 3001.dat\n1 16 0 -24 0 1 0 0 0 1 0 0 0 1 3001.dat\n' : read(p));
    const old = catalogPartMeta('zz-obsolete.dat', obsolete, CHECK);
    assert.equal(old.meta, null);
    assert.match(old.why[0], /alias or obsolete/);
    assert.equal(catalogPartMeta('nothing.dat', read, CHECK).meta, null);
});

test('added parts are kept in storage; a broken entry reads as none', () => {
    const backing = new Map();
    const storage = {getItem: k => backing.get(k) ?? null, setItem: (k, v) => backing.set(k, v)};
    const store = createCatalogPartStore(storage);
    assert.deepEqual(store.all(), []);
    const credit = creditOf('parts/zz-sticker.dat', CATALOGUE_ONLY['parts/zz-sticker.dat']);
    assert.deepEqual(credit, {path: 'parts/zz-sticker.dat', title: 'Sticker  1 x  2 Test', author: 'Test Author [tester]',
        license: 'Licensed under CC BY 4.0 : see CAreadme.txt', url: 'https://library.ldraw.org/library/official/parts/zz-sticker.dat'});
    store.put('zz-sticker.dat', {meta: {part: 'zz-sticker.dat'}, decoration: true, library: 'x', credits: [credit]});
    assert.equal(createCatalogPartStore(storage).get('zz-sticker.dat').credits[0].author, 'Test Author [tester]');
    store.remove('zz-sticker.dat');
    assert.deepEqual(store.all(), []);
    backing.set(CATALOG_PARTS_KEY, '{not json');
    assert.deepEqual(createCatalogPartStore(storage).all(), []);
    const full = createCatalogPartStore({getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); }});
    assert.equal(full.put('a.dat', {}), false, 'full storage does not throw');
});

test('the catalogue search ranks the part number first and needs every word', () => {
    const list = [
        {part: '3001.dat', title: 'Brick  2 x  4', keywords: ''},
        {part: '30010.dat', title: 'Panel  1 x  2 x  3 with Window', keywords: ''},
        {part: '3039.dat', title: 'Slope Brick 45  2 x  2', keywords: 'roof'},
        {part: '3001old.dat', title: '~Brick  2 x  4 (Obsolete)', keywords: ''}
    ];
    assert.deepEqual(searchCatalogue(list, '3001').results.map(p => p.part), ['3001.dat', '30010.dat']);
    assert.deepEqual(searchCatalogue(list, 'slope 45').results.map(p => p.part), ['3039.dat']);
    assert.deepEqual(searchCatalogue(list, 'ROOF').results.map(p => p.part), ['3039.dat'], 'keywords, any case');
    assert.equal(searchCatalogue(list, 'brick obsolete').total, 0, 'obsolete and subparts are not offered');
    assert.equal(searchCatalogue(list, '').total, 0);
});

const smallMirror = () => buildCatalogueFixture(new Map([
    ['parts/a.dat', '0 First part\n'],
    ['parts/b.dat', '0 Second part\n']
]));
const responseFor = (served, url, init) => {
    const body = served.get(url.slice(BASE.length));
    if (!body) return new Response(null, {status: 404});
    const range = /^bytes=(\d+)-(\d+)$/.exec(init?.headers?.Range || '');
    if (!range) return new Response(body);
    const [, start, end] = range;
    return new Response(body.subarray(Number(start), Number(end) + 1), {status: 206,
        headers: {'Content-Range': `bytes ${start}-${end}/${body.length}`}});
};
const makeLibrary = (fetchImpl, options = {}) => openLDrawCatalog({base: BASE, fetchImpl,
    inflateRaw: bytes => zlib.inflateRawSync(bytes), ...options});
const chunkRequest = url => /\.zip\.\d+$/.test(url);

test('concurrent catalogue reads share the first Range probe and its whole-chunk response body', async () => {
    const {served} = smallMirror();
    const requested = [];
    let release;
    const bodyReady = new Promise(resolve => { release = resolve; });
    const lib = await makeLibrary(async (url, init) => {
        if (!chunkRequest(url)) return responseFor(served, url, init);
        requested.push(init?.headers?.Range);
        await bodyReady;
        return responseFor(served, url);
    });
    const reads = [lib.read('parts/a.dat'), lib.read('parts/b.dat'), lib.read('parts/a.dat')];
    await new Promise(resolve => setImmediate(resolve));
    const inFlight = requested.length;
    release();
    assert.deepEqual(await Promise.all(reads), ['0 First part\n', '0 Second part\n', '0 First part\n']);
    assert.equal(inFlight, 1);
    assert.equal(requested.length, 1);
});

test('one failed Range probe neither poisons its part nor fails a concurrent request for another part', async () => {
    const {served} = smallMirror();
    let fail = true;
    const lib = await makeLibrary(async (url, init) => {
        if (chunkRequest(url) && fail) {
            fail = false;
            return new Response(null, {status: 503});
        }
        return responseFor(served, url, init);
    });
    const [a, b] = await Promise.allSettled([lib.read('parts/a.dat'), lib.read('parts/b.dat')]);
    assert.match(a.reason.message, /HTTP 503/);
    assert.equal(b.value, '0 Second part\n');
    assert.equal(await lib.read('parts/a.dat'), '0 First part\n');
});

test('a short whole chunk is reported and the next request can reload it without Range', async () => {
    const {served} = smallMirror();
    const requests = [];
    const lib = await makeLibrary(async (url, init) => {
        if (chunkRequest(url)) {
            requests.push(init?.headers?.Range);
            if (requests.length === 1) return new Response(new Uint8Array(1));
        }
        return responseFor(served, url, init);
    });
    await assert.rejects(lib.read('parts/a.dat'), /expected \d+ chunk bytes, got 1/);
    assert.equal(await lib.read('parts/a.dat'), '0 First part\n');
    assert.match(requests[0], /^bytes=/);
    assert.equal(requests[1], undefined);
});

test('short ranges and same-length ranges for the wrong byte offsets fail before decoding', async () => {
    for (const defect of ['short', 'wrong offset']) {
        const {served} = smallMirror();
        let inflateCalls = 0;
        const lib = await makeLibrary(async (url, init) => {
            const response = responseFor(served, url, init);
            if (!chunkRequest(url)) return response;
            const data = await response.arrayBuffer();
            return defect === 'short' ? new Response(data.slice(1), {status: 206, headers: response.headers}) :
                new Response(data, {status: 206, headers: {'Content-Range': 'bytes 1-2/999'}});
        }, {inflateRaw: () => { inflateCalls++; return new Uint8Array(); }});
        await assert.rejects(lib.read('parts/a.dat'), /invalid range response/);
        assert.equal(inflateCalls, 0);
    }
});

test('a failed or size-mismatched inflation does not become a permanently cached part', async () => {
    const {served} = smallMirror();
    let inflations = 0;
    const lib = await makeLibrary(async (url, init) => responseFor(served, url, init), {
        inflateRaw: data => {
            inflations++;
            if (inflations === 1) throw new Error('decoder interrupted');
            if (inflations === 2) return new Uint8Array();
            return zlib.inflateRawSync(data);
        }
    });
    await assert.rejects(lib.read('parts/a.dat'), /decoder interrupted/);
    await assert.rejects(lib.read('parts/a.dat'), /expected \d+ decoded bytes, got 0/);
    assert.deepEqual(lib.fetched(), []);
    assert.equal(await lib.read('parts/a.dat'), '0 First part\n');
    assert.equal(await lib.read('parts/a.dat'), '0 First part\n');
    assert.deepEqual(lib.fetched(), ['parts/a.dat']);
    assert.equal(inflations, 3);
});

test('invalid file bounds, unknown compression and inconsistent stored sizes cannot request mirror chunks', async () => {
    const {served, files} = smallMirror();
    const [start, compressed, size] = files['parts/a.dat'];
    served.set('files.json', Buffer.from(JSON.stringify({
        'parts/bounds.dat': [start, Number.MAX_SAFE_INTEGER, size, 8],
        'parts/method.dat': [start, compressed, size, 5],
        'parts/stored.dat': [start, compressed, compressed + 1, 0],
        'parts/empty.dat': [start, 0, 0, 0]
    })));
    const chunks = [];
    const lib = await makeLibrary(async (url, init) => {
        if (chunkRequest(url)) chunks.push(url);
        return responseFor(served, url, init);
    });
    await assert.rejects(lib.read('parts/bounds.dat'), /invalid file bounds/);
    await assert.rejects(lib.read('parts/method.dat'), /unsupported compression/);
    await assert.rejects(lib.read('parts/stored.dat'), /invalid stored file size/);
    assert.equal(await lib.read('parts/empty.dat'), '');
    assert.deepEqual(chunks, []);
});

test('a corrupt chunk layout is rejected while opening the catalogue', async () => {
    const {served} = smallMirror();
    const manifest = JSON.parse(served.get('manifest.json'));
    manifest.chunks.push({...manifest.chunks[0], file: 'second'});
    served.set('manifest.json', Buffer.from(JSON.stringify(manifest)));
    await assert.rejects(makeLibrary(async (url, init) => responseFor(served, url, init)), /invalid chunk layout/);
});

test('the parts list can be retried after an HTTP outage or a malformed payload', async () => {
    const {served} = smallMirror();
    let requests = 0;
    const lib = await makeLibrary(async (url, init) => {
        if (url.endsWith('catalog.json')) {
            if (++requests === 1) return new Response(null, {status: 503});
            if (requests === 2) return Response.json({parts: [null]});
        }
        return responseFor(served, url, init);
    });
    await assert.rejects(lib.catalog(), /HTTP 503/);
    await assert.rejects(lib.catalog(), /invalid part list/);
    const [a, b] = await Promise.all([lib.catalog(), lib.catalog()]);
    assert.deepEqual(a.map(part => part.part), ['a.dat', 'b.dat']);
    assert.equal(a, b);
    assert.equal(requests, 3);
});

const subfile = name => `1 16 0 0 0 1 0 0 0 1 0 0 0 1 ${name}\n`;
const localGeometry = (bodies, asked = []) => async url => {
    const file = url.replace(/^static\/ldraw\//, '');
    asked.push(file);
    return Object.hasOwn(bodies, file) ? new Response(bodies[file]) : new Response(null, {status: 404});
};

test('concurrent closures share the local lock, part text and colour table', async () => {
    const asked = [];
    const bodies = {'ldraw-lock.json': JSON.stringify({files: {'parts/one.dat': {}}}),
        'parts/one.dat': '0 One\n', 'LDConfig.ldr': '0 Colours\n'};
    const fetchImpl = localGeometry(bodies, asked);
    const [a, b] = await Promise.all([1, 2].map(() => fetchLDrawClosure(['one.dat'], {fetchImpl, withConfig: true, fallback: null})));
    assert.deepEqual(a.files, b.files);
    assert.equal(a.read('LDConfig.ldr'), '0 Colours\n');
    assert.deepEqual(asked, ['ldraw-lock.json', 'parts/one.dat', 'LDConfig.ldr']);
});

test('a malformed local lock can be refreshed by a later closure', async () => {
    const bodies = {'ldraw-lock.json': '{"files":[]}', 'parts/one.dat': '0 One\n'};
    const asked = [];
    const fetchImpl = localGeometry(bodies, asked);
    const options = {fetchImpl, fallback: null};
    assert.equal((await fetchLDrawClosure(['one.dat'], options)).read('parts/one.dat'), '0 One\n');
    bodies['ldraw-lock.json'] = JSON.stringify({files: {'p/primitive.dat': {}}});
    const files = await vendoredFiles(options);
    assert.deepEqual([...files], ['p/primitive.dat']);
    assert.equal(asked.filter(name => name === 'ldraw-lock.json').length, 2);
});

test('a transient vendored part error is visible and the part can be fetched on retry', async () => {
    let once = true;
    const get = localGeometry({'parts/one.dat': '0 One\n'});
    const fetchImpl = url => {
        if (url.endsWith('/parts/one.dat') && once) {
            once = false;
            return new Response(null, {status: 429});
        }
        return get(url);
    };
    const options = {fetchImpl, fallback: null};
    await assert.rejects(fetchLDrawClosure(['one.dat'], options), /HTTP 429/);
    assert.equal((await fetchLDrawClosure(['one.dat'], options)).read('parts/one.dat'), '0 One\n');
});

test('a part absent on one load becomes visible when an installation is repaired', async () => {
    const bodies = {};
    const fetchImpl = localGeometry(bodies);
    const options = {fetchImpl, fallback: null};
    assert.deepEqual((await fetchLDrawClosure(['one.dat'], options)).missing, ['one.dat']);
    bodies['parts/one.dat'] = '0 Repaired\n';
    const repaired = await fetchLDrawClosure(['one.dat'], options);
    assert.equal(repaired.read('parts/one.dat'), '0 Repaired\n');
    assert.deepEqual(repaired.missing, []);
});

test('qualified part and primitive references use their listed directories without duplicating prefixes', async () => {
    const asked = [];
    const fetchImpl = localGeometry({'parts/a.dat': subfile('P\\48\\disc.dat'), 'p/48/disc.dat': '0 Disc\n'}, asked);
    const closure = await fetchLDrawClosure(['Parts\\A.dat'], {fetchImpl, fallback: null});
    assert.deepEqual(closure.missing, []);
    assert.equal(closure.read(' P\\48\\DISC.dat '), '0 Disc\n');
    assert.deepEqual(asked, ['ldraw-lock.json', 'parts/a.dat', 'p/48/disc.dat']);
});

test('nested MPD references prefer embedded files, resolve cycles once and ignore unused sections', async () => {
    const asked = [];
    const fetchImpl = localGeometry({'parts/shell.dat': subfile('parts\\embedded.dat'), 'parts/tip.dat': '0 Tip\n',
        'parts/embedded.dat': subfile('wrong.dat')}, asked);
    const model = {parts: [{part: 'shell.dat'}], files: {
        'Embedded.dat': subfile('nested.dat') + subfile('tip.dat'),
        'Parts\\Nested.dat': subfile('embedded.dat'),
        'unused.dat': subfile('not-on-disk.dat')
    }};
    const closure = await fetchModelDrawing(model, {fetchImpl, fallback: null});
    assert.deepEqual(closure.missing, []);
    assert.deepEqual(asked, ['ldraw-lock.json', 'parts/shell.dat', 'parts/tip.dat']);
    assert.equal(closure.read('parts/embedded.dat'), model.files['Embedded.dat']);
    assert.equal(closure.read('parts/nested.dat'), model.files['Parts\\Nested.dat']);
    assert.equal(closure.read('parts/tip.dat'), '0 Tip\n');
});

test('visual assembly aliases work with spaces and case around an ordinary library reference', async () => {
    const fetchImpl = localGeometry({'parts/45601.dat': '0 Hub\n', 'parts/45601c01.dat': '0 Assembly\n'});
    const closure = await fetchLDrawClosure(['  45601.DAT  '], {fetchImpl, fallback: null});
    assert.equal(closure.read('parts/45601c01.dat'), '0 Assembly\n');
    assert.deepEqual(closure.missing, []);
});

test('a valid primitive can resolve after a higher-priority directory has a temporary error', async () => {
    const get = localGeometry({'p/shape.dat': '0 Primitive\n'});
    const fetchImpl = url => url.endsWith('/parts/shape.dat') ?
        new Response(null, {status: 503}) : get(url);
    const closure = await fetchLDrawClosure(['shape.dat'], {fetchImpl, fallback: null});
    assert.equal(closure.read('p/shape.dat'), '0 Primitive\n');
    assert.deepEqual(closure.missing, []);
});

test('a complete partial response may omit the total chunk size', async () => {
    const {served} = smallMirror();
    const lib = await makeLibrary(async (url, init) => {
        const response = responseFor(served, url, init);
        if (!chunkRequest(url)) return response;
        return new Response(response.body, {status: 206,
            headers: {'Content-Range': response.headers.get('Content-Range').replace(/\/\d+$/, '/*')}});
    });
    assert.equal(await lib.read('parts/a.dat'), '0 First part\n');
});
