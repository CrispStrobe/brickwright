// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {balancedFrom, scopeAfter} from './helpers/js-scope.mjs';

const gui = readFileSync(new URL('../overlay/scratch-gui/src/components/gui/gui.jsx', import.meta.url), 'utf8');
const activation = scopeAfter(gui, 'const onActivate = e => {');
const marker = 'onOpenExample={(exampleId, codeOnly, options) => new Promise';
const at = gui.indexOf(marker);
assert.ok(at >= 0);
const journey = balancedFrom(gui, at + marker.length, '(', ')');

function tabs (codeFirst) {
    const selected = [];
    const props = {paneLayout: {middle: {upper: codeFirst ? 'code' : 'blocks-canvas'}},
        onActivateTab: index => selected.push(index)};
    const layout = gui.match(/^    const codeFirst = .*;\n    const codeTabIndex = .*;/m)?.[0];
    const requestCode = gui.match(/^const activateCodeTab = (.*);$/m)?.[1];
    assert.ok(layout && requestCode, 'the GUI owns the Code position and navigation request');
    const handler = new Function('props', 'CODE_TAB_INDEX', `${layout}\nreturn e => ${activation};`)(props, 3);
    const window = new EventTarget();
    window.addEventListener('bw-activate-tab', handler);
    const activateCodeTab = new Function('window', `return ${requestCode};`)(window);
    const openExample = new Function('props', 'window', 'CIRCUIT_TAB_INDEX', 'activateCodeTab',
        `return (exampleId, codeOnly, options) => new Promise${journey}`)(props, window, 4, activateCodeTab);
    return {selected, window, openExample};
}

for (const codeTabIndex of [0, 3]) {
    test(`opening a machine source example selects Code in slot ${codeTabIndex}`, async () => {
        const {selected, window, openExample} = tabs(codeTabIndex === 0);
        window.addEventListener('bw-start-journey', ({detail}) => detail.onResult({ok: true}));
        await openExample('listing', true);
        assert.deepEqual(selected, [codeTabIndex]);
    });
}

test('a wired KIM-1 tape opens Circuit before switching to the Code-first editor', async () => {
    const {selected, window, openExample} = tabs(true);
    const tape = {id: 'hello'};
    let complete;
    window.addEventListener('bw-start-journey', ({detail}) => {
        assert.equal(detail.kim1Tape, tape);
        complete = detail.onResult;
    });
    const opening = openExample('kim1', false, {kim1Tape: tape});
    assert.deepEqual(selected, [4]);
    complete({ok: true});
    await opening;
    assert.deepEqual(selected, [4, 0]);
});

test('a refused KIM-1 tape leaves Circuit selected', async () => {
    const {selected, window, openExample} = tabs(true);
    window.addEventListener('bw-start-journey', ({detail}) => detail.onResult({ok: false, error: 'invalid tape'}));
    await assert.rejects(openExample('kim1', false, {kim1Tape: {id: 'invalid'}}), /invalid tape/);
    assert.deepEqual(selected, [4]);
});

test('semantic Code requests and fixed Circuit indexes can share the tab event', () => {
    const {selected, window} = tabs(true);
    window.dispatchEvent(new CustomEvent('bw-activate-tab', {detail: {tab: 'code'}}));
    window.dispatchEvent(new CustomEvent('bw-activate-tab', {detail: {index: 4}}));
    window.dispatchEvent(new CustomEvent('bw-activate-tab'));
    assert.deepEqual(selected, [0, 4]);
});

test('the green flag identifies the Blocks tab after either layout orders the editors', () => {
    const source = readFileSync(new URL('../overlay/scratch-gui/src/containers/controls.jsx', import.meta.url), 'utf8');
    const window = new EventTarget();
    const seen = [];
    window.addEventListener('bw-run-active-code', event => {
        seen.push(event.detail.editor);
        event.preventDefault();
    });
    const handle = new Function('window', 'recordDiagnostic',
        `return function (e) ${scopeAfter(source, 'handleGreenFlagClick (e) {')}`)(window, () => {});
    for (const [codeInFirstTab, codeTabIndex, blocksTabIndex] of [[false, 3, 0], [true, 0, 3]]) {
        for (const activeTabIndex of [codeTabIndex, blocksTabIndex]) {
            handle.call({props: {codeInFirstTab, activeTabIndex}}, {preventDefault() {}});
        }
    }
    assert.deepEqual(seen, [null, 'blocks', null, 'blocks']);
});
