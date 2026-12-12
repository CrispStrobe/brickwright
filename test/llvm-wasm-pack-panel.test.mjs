import {test} from 'node:test';
import assert from 'node:assert/strict';
import {renderLlvmPackSection} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-pack-panel.js';

// The smallest DOM the panel uses: elements with children, text and attributes.
const node = (tag, text = '') => ({
    tag, children: [], attrs: {}, style: {}, _text: text,
    setAttribute (k, v) { this.attrs[k] = v; },
    appendChild (c) { this.children.push(c); return c; },
    addEventListener (type, fn) { this.onclick = fn; },
    set textContent (v) { this._text = v; this.children = []; },
    get textContent () { return this._text + this.children.map(c => c.textContent).join(' '); }
});
const helpers = {
    el: (tag, _style, text) => node(tag, text ?? ''),
    note: text => node('p', text),
    button: (label, onClick, testid) => { const b = node('button', label); b.onclick = onClick; if (testid) b.attrs['data-testid'] = testid; return b; }
};
const find = (root, testid) => root.attrs['data-testid'] === testid ? root :
    root.children.map(c => find(c, testid)).find(Boolean) || null;
const record = {version: '0.1.0', releaseUrl: 'x', cacheName: 'bw-llvm-wasm-v1',
    integrity: {manifest: {sha256: 'a'.repeat(64)}, releaseUrl: 'https://github.com/CrispStrobe/CrispLLVM/releases/tag/v0.1.0'}};

test('no pinned pack, no section', () => {
    assert.equal(renderLlvmPackSection(node('div'), helpers, {record: null}), null);
});

test('missing → download with byte progress; stop keeps the device unchanged; installed → remove', async () => {
    let state = {installed: false, complete: false};
    const calls = [];
    const section = node('div');
    const paint = renderLlvmPackSection(section, helpers, {record, allowDownload: () => true,
        inspect: async () => state,
        install: async ({signal, onProgress}) => {
            calls.push('install');
            onProgress({file: 'clang.wasm', bytes: 50 << 20, totalBytes: 100 << 20});
            await new Promise(resolve => setTimeout(resolve, 0)); // a download takes time
            if (signal.aborted) throw Object.assign(new Error('stopped'), {name: 'AbortError'});
            state = {installed: true, complete: true, record: {files: 49}, bytes: 74 << 20};
        },
        removePack: async () => { calls.push('remove'); state = {installed: false, complete: false}; }});
    await paint.ready;
    assert.match(find(section, 'bw-llvm-pack-status').textContent, /Not on this device/);
    assert.ok(find(section, 'bw-llvm-pack-download'));
    assert.equal(find(section, 'bw-llvm-pack-remove'), null);
    assert.match(section.textContent, /Apache-2\.0 WITH LLVM-exception/, 'the licence is shown where the download is decided');

    // Stop during the download: an AbortError, reported as no change.
    const download = paint.download();
    find(section, 'bw-llvm-pack-stop').onclick();
    await download;
    assert.match(section.textContent, /Stopped\. Nothing was changed/);
    assert.match(find(section, 'bw-llvm-pack-status').textContent, /Not on this device/);

    await paint.download();
    assert.match(find(section, 'bw-llvm-pack-status').textContent, /On this device and verified — 49 files, 74\.0 MB/);
    assert.equal(find(section, 'bw-llvm-pack-download'), null);
    await paint.remove();
    assert.match(find(section, 'bw-llvm-pack-status').textContent, /Not on this device/);
    assert.deepEqual(calls, ['install', 'install', 'remove']);
});

test('a stale or damaged installation is named, and a restricted build offers no download', async () => {
    const section = node('div');
    const paint = renderLlvmPackSection(section, helpers, {record, allowDownload: () => false,
        inspect: async () => ({installed: true, complete: false, missing: ['lld.wasm'], invalid: []})});
    await paint.ready;
    assert.match(find(section, 'bw-llvm-pack-status').textContent, /Damaged \(lld\.wasm/);
    assert.equal(find(section, 'bw-llvm-pack-download'), null);
    assert.ok(find(section, 'bw-llvm-pack-remove'));
    assert.match(section.textContent, /restricted build/);
});

test('Settings notifies Code after MOS install and removal, reports failure and blocks duplicate actions', async t => {
    const previous = globalThis.window;
    const events = [];
    const win = new EventTarget();
    win.addEventListener('bw-llvm-pack-changed', event => events.push(event.detail.id));
    globalThis.window = win;
    t.after(() => {
        if (previous === undefined) delete globalThis.window;
        else globalThis.window = previous;
    });
    let installed = false;
    let fail = true;
    const section = node('div');
    const id = 'crispllvm-mos-eater';
    const paint = renderLlvmPackSection(section, helpers, {
        record: {...record, id}, allowDownload: () => true,
        inspect: async () => ({installed, complete: installed}),
        install: async () => { installed = true; },
        removePack: async () => {
            if (fail) throw new Error('Database busy');
            installed = false;
            return true;
        }
    });
    await paint.ready;
    assert.ok(find(section, 'bw-llvm-mos-pack-download'));
    await Promise.all([paint.download(), paint.download(), paint.remove()]);
    assert.deepEqual(events, [id]);
    await paint.remove();
    assert.match(section.textContent, /Removal failed: Database busy/);
    assert.ok(find(section, 'bw-llvm-mos-pack-remove'));
    assert.deepEqual(events, [id]);
    fail = false;
    await Promise.all([paint.remove(), paint.remove()]);
    assert.deepEqual(events, [id, id]);
    assert.ok(find(section, 'bw-llvm-mos-pack-download'));
});
