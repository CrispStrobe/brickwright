// SPDX-License-Identifier: BSD-3-Clause
// After a deployment with a new CAD SDK, the first visit must run that SDK. The service worker answers sdk.js from its
// cache and refreshes it behind the page (the name has no hash), so without the commit in the address a returning user got
// the old entry, whose lazily loaded files (the model library, the exact kernel) were gone from the server.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const root = path.resolve(import.meta.dirname, '..');
const read = file => readFileSync(path.join(root, file), 'utf8');
const origin = 'https://app.example.invalid', scope = `${origin}/brickwright/`;

/** bw-cad-sdk.js as a build with `commit` runs it (DefinePlugin puts the value in place of the expression). */
const loader = commit => {
    const source = read('overlay/scratch-gui/src/lib/bw-cad-sdk.js')
        .replaceAll('process.env.BW_CAD_SDK_COMMIT', JSON.stringify(commit))
        .replace(/\bimport\(\/\*.*?\*\/ /, 'load(').replace(/^export /gm, '');
    return load => vm.runInNewContext(`${source};({loadCadSDK, cadAssetURL})`, {URL, load, document: {baseURI: scope}});
};

/** The shipped worker in front of a server that can be redeployed. The cache compares whole addresses, as browsers do. */
const visitor = () => {
    const handlers = new Map(), stores = new Map();
    let files = {}, online = true;
    const response = body => Object.defineProperty(new Response(body, {status: 200}), 'type', {value: 'basic'});
    const caches = {keys: async () => [...stores.keys()], delete: async name => stores.delete(name), open: async name => {
        if (!stores.has(name)) stores.set(name, new Map());
        const entries = stores.get(name);
        return {match: async request => entries.has(request.url) ? response(entries.get(request.url)) : undefined,
            put: async (request, value) => { entries.set(request.url, await value.text()); }};
    }};
    const fetch = async request => {
        if (!online) throw new TypeError('Failed to fetch');
        const body = files[new URL(request.url).pathname.slice('/brickwright/'.length)];
        return body === undefined ? new Response('', {status: 404}) : response(body);
    };
    vm.runInNewContext(read('overlay/scratch-gui/sw.js'), {caches, fetch, URL, Response, setTimeout, clearTimeout,
        self: {addEventListener: (name, handler) => handlers.set(name, handler), skipWaiting () {},
            clients: {claim: async () => {}}, location: {origin}}});
    return {
        deploy: next => { files = next; }, disconnect: () => { online = false; },
        async get (url) {
            let answer;
            const later = [];
            handlers.get('fetch')({request: {method: 'GET', url, mode: 'cors', destination: 'script'},
                respondWith: promise => { answer = promise; }, waitUntil: promise => later.push(promise)});
            const result = await answer;
            await Promise.all(later);
            await new Promise(resolve => setImmediate(resolve));
            return result.ok ? result.text() : null;
        }
    };
};
const release = name => ({commit: name.repeat(40), files: {
    'static/cad-sdk/sdk.js': `entry ${name}`,
    'static/cad-sdk/cad-assets/manifold.wasm': `kernel ${name}`,
    [`static/cad-sdk/model-library-panel-${name}.js`]: `library ${name}`
}});

test('the first visit after an SDK update runs the new SDK and reaches its lazily loaded files', async () => {
    const user = visitor(), before = release('a'), after = release('b');
    const open = async ({commit}) => {
        const sdk = loader(commit)(url => user.get(url));
        const entry = await sdk.loadCadSDK();
        return {entry, kernel: await user.get(sdk.cadAssetURL('cad-assets/manifold.wasm')),
            // The entry names its own files; the user opens the library for the first time.
            library: await user.get(`${scope}static/cad-sdk/model-library-panel-${entry.slice(-1)}.js`)};
    };
    user.deploy(before.files);
    const sdk = loader(before.commit)(url => user.get(url));
    assert.equal(await sdk.loadCadSDK(), 'entry a');
    assert.equal(await user.get(sdk.cadAssetURL('cad-assets/manifold.wasm')), 'kernel a');
    user.deploy(after.files);
    assert.deepEqual(await open(after), {entry: 'entry b', kernel: 'kernel b', library: 'library b'});
    // The PWA still opens the CAD tab offline with what it has.
    user.disconnect();
    assert.deepEqual(await open(after), {entry: 'entry b', kernel: 'kernel b', library: 'library b'});
});

test('an SDK that did not change keeps its address, and the commit is part of it', () => {
    const address = commit => loader(commit)(url => url).cadAssetURL('sdk.js');
    assert.equal(address('a'.repeat(40)), address('a'.repeat(40)));
    assert.notEqual(address('a'.repeat(40)), address('b'.repeat(40)));
    assert.equal(new URL(address('a'.repeat(40))).pathname, '/brickwright/static/cad-sdk/sdk.js');
    // A build without the CAD editor has no commit to name.
    assert.equal(address(''), `${scope}static/cad-sdk/sdk.js`);
});

test('the build hands the app the commit of exactly the SDK it ships', () => {
    for (const tree of ['overlay', 'packages']) {
        const config = read(`${tree}/scratch-gui/webpack.config.js`), start = config.indexOf('class PinnedCadSdkPlugin'), end = config.indexOf('\n}\n', start) + 3;
        assert.ok(start > 0 && end > start);
        const commitFor = enabled => {
            const defined = {};
            const webpack = {Compilation: {}, sources: {}, DefinePlugin: class {
                constructor (values) { this.values = values; }
                apply () { Object.assign(defined, this.values); }
            }};
            vm.runInNewContext(`${config.slice(start, end)};new PinnedCadSdkPlugin().apply({hooks: {thisCompilation: {tap () {}}}});`,
                {webpack, path, __dirname: path.join(root, 'overlay/scratch-gui'), process: {env: {BW_ENABLE_CAD: enabled}},
                    require: name => ({fs: {readFileSync}})[name]});
            return JSON.parse(defined['process.env.BW_CAD_SDK_COMMIT'] ?? 'null');
        };
        assert.equal(commitFor('1'), JSON.parse(read('overlay/scratch-gui/static/cad-sdk/manifest.json')).commit, tree);
        assert.equal(commitFor(undefined), '', tree);
    }
});
