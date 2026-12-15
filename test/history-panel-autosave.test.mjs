// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import test from 'node:test';
import {makeT} from '../overlay/scratch-gui/src/lib/bw-i18n.js';

const require = createRequire(new URL('../packages/scratch-gui/package.json', import.meta.url));
const {JSDOM} = createRequire(require.resolve('isomorphic-dompurify'))('jsdom');
const ReactDOM = require('react-dom');
const {act} = require('react-dom/test-utils');
const {code} = require('@babel/core').transformSync(readFileSync(new URL(
    '../overlay/scratch-gui/src/components/bw-history-panel/history-panel.jsx', import.meta.url), 'utf8'), {
    filename: 'history-panel.jsx', babelrc: false, configFile: false,
    presets: [[require.resolve('@babel/preset-react'), {runtime: 'classic'}]],
    plugins: [require.resolve('@babel/plugin-transform-modules-commonjs')]
});
const bind = new Function('require', 'exports', code);
const flush = callback => act(async () => { await callback?.(); await Promise.resolve(); });
const version = {id: 4, title: 'Recovered story', at: 1_800_000_000_000, size: 1024, reason: 'manual'};

function deferred () {
    let resolve;
    const promise = new Promise(settle => { resolve = settle; });
    return {promise, resolve};
}

function fixture (t, {listVersions = async () => [version], regrantFolder, restoreVersion,
    timeline = () => ({past: [], future: []})} = {}) {
    const {window} = new JSDOM('<button data-testid="bw-global-history">History</button><main></main>',
        {pretendToBeVisual: true});
    const {document, HTMLElement} = window;
    const host = document.querySelector('main');
    const before = new Map();
    for (const [name, value] of Object.entries({window, document})) {
        before.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
        Object.defineProperty(globalThis, name, {configurable: true, value});
    }
    HTMLElement.prototype.getClientRects = () => [{}];
    HTMLElement.prototype.attachEvent = () => {};
    HTMLElement.prototype.detachEvent = () => {};
    let notify;
    let state = {versionsRevision: 0, lastSavedId: 0, lastSavedAt: 0,
        settings: {enabled: true, intervalSec: 60, keep: 30}};
    const modules = {
        '../../lib/bw-i18n.js': {makeT},
        '../../lib/global-undo.js': {subscribeUndoState: listener => { listener({}); return () => {}; }},
        '../../lib/bw-undo-coordinator.js': {timeline, moveHistory: async n => Math.abs(n)},
        '../../lib/bw-autosave.js': {
            subscribeAutosave: callback => { notify = callback; callback(state); return () => {}; },
            listVersions, folderPickerAvailable: () => true, fixedFolder: () => false,
            regrantFolder, restoreVersion, saveNow: async () => true
        },
        '../../lib/download-blob': () => {}
    };
    const exports = {};
    bind(name => modules[name] || require(name), exports);
    const by = id => document.querySelector(`[data-testid="${id}"]`);
    by('bw-global-history').focus();
    t.after(() => {
        try {
            act(() => { ReactDOM.unmountComponentAtNode(host); });
            window.close();
        } finally {
            for (const [name, descriptor] of before) {
                if (descriptor) Object.defineProperty(globalThis, name, descriptor);
                else delete globalThis[name];
            }
        }
    });
    return {host, document, by,
        show (view) { return flush(() => { exports.renderHistoryPanel(host, view); }); },
        click (node) { return flush(() => { node.click(); }); },
        update (options) { return flush(() => { state = {...state, ...options}; notify(state); }); },
        text () { return by('bw-history-panel')?.textContent || ''; },
        key (target, key, options = {}) {
            const event = new window.KeyboardEvent('keydown', {key, bubbles: true, cancelable: true, ...options});
            act(() => { target.dispatchEvent(event); });
            return event;
        }};
}

test('repeated Settings requests keep the saved-version view open', async t => {
    const f = fixture(t);
    await f.show('autosave');
    await f.show('autosave');
    assert.ok(f.by('bw-autosave-versions'));
});

test('History toolbar toggles the currently visible History view after switching tabs inside it', async t => {
    const f = fixture(t);
    await f.show();
    await f.click(f.by('bw-history-tab-autosave'));
    assert.ok(f.by('bw-autosave-versions'));
    await f.show();
    assert.ok(f.by('bw-history-tab-autosave'), 'the toolbar changed the panel back to History');
    await f.show();
    assert.equal(Boolean(f.by('bw-history-panel')), false);
    assert.equal(f.document.activeElement?.dataset.testid, 'bw-global-history');
});

test('pending version reads say loading and show empty only after the read completes', async t => {
    const pending = deferred();
    const f = fixture(t, {listVersions: () => pending.promise});
    await f.show('autosave');
    assert.match(f.text(), /Loading versions/);
    assert.doesNotMatch(f.text(), /No versions yet|Not saved yet/);
    await flush(() => { pending.resolve([]); });
    assert.match(f.text(), /No versions yet/);
});

test('an unreadable version store reports its error and clears it after a successful refresh', async t => {
    let available = false;
    const f = fixture(t, {listVersions: async () => {
        if (!available) throw new Error('Storage unavailable');
        return [version];
    }});
    await f.show('autosave');
    assert.match(f.host.querySelector('[role="alert"]')?.textContent || '', /Storage unavailable/);
    assert.doesNotMatch(f.text(), /No versions yet/);
    available = true;
    await f.update({versionsRevision: 1});
    assert.match(f.text(), /Recovered story/);
    assert.doesNotMatch(f.text(), /Storage unavailable/);
});

test('History shows the latest stored save time on reopen and refreshes after an external deletion', async t => {
    let versions = [version];
    const f = fixture(t, {listVersions: async () => versions});
    await f.show('autosave');
    assert.match(f.text(), /Last saved/);
    assert.doesNotMatch(f.text(), /Not saved yet/);
    versions = [];
    await f.update({versionsRevision: 1});
    assert.match(f.text(), /Not saved yet/);
    assert.doesNotMatch(f.text(), /Recovered story/);
});

test('an external deletion retires a stale confirmation and recovers its focus', async t => {
    let versions = [version];
    const f = fixture(t, {listVersions: async () => versions});
    await f.show('autosave');
    await f.click(f.by('bw-autosave-restore'));
    assert.equal(f.document.activeElement?.dataset.testid, 'bw-autosave-cancel-confirm');
    versions = [];
    await f.update({versionsRevision: 1});
    assert.equal(f.document.activeElement?.dataset.testid, 'bw-history-close');
    assert.doesNotMatch(f.text(), /Replace current project/);
});

test('History respects IME and modifier Escape and restores the opener on an ordinary Escape', async t => {
    const f = fixture(t);
    await f.show('autosave');
    const close = f.by('bw-history-close');
    assert.equal(f.key(close, 'Escape', {isComposing: true}).defaultPrevented, false);
    assert.equal(f.key(close, 'Escape', {metaKey: true}).defaultPrevented, false);
    assert.ok(f.by('bw-history-panel'));
    assert.equal(f.key(close, 'Escape').defaultPrevented, true);
    assert.equal(Boolean(f.by('bw-history-panel')), false);
    assert.equal(f.document.activeElement?.dataset.testid, 'bw-global-history');
});

test('arrow shortcuts with modifiers stay available while a History step has focus', async t => {
    const f = fixture(t, {timeline: () => ({past: ['Add sprite', 'Move sprite'], future: []})});
    await f.show();
    const first = f.by('bw-history-step--1');
    first.focus();
    assert.equal(f.key(first, 'ArrowDown', {altKey: true}).defaultPrevented, false);
    assert.equal(f.document.activeElement?.dataset.testid, 'bw-history-step--1');
    assert.equal(f.key(first, 'ArrowDown').defaultPrevented, true);
    assert.equal(f.document.activeElement?.dataset.testid, 'bw-history-step--2');
});

test('opening Autosave settings again retries an unavailable version list', async t => {
    let calls = 0;
    const f = fixture(t, {listVersions: async () => {
        if (++calls === 1) throw new Error('Storage unavailable');
        return [version];
    }});
    await f.show('autosave');
    assert.match(f.text(), /Storage unavailable/);
    await f.show('autosave');
    assert.match(f.text(), /Recovered story/);
    assert.doesNotMatch(f.text(), /Storage unavailable/);
});
