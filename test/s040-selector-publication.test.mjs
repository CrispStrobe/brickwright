// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scopeAfter} from './helpers/js-scope.mjs';
import {s040PartIds, sameS040PartIds} from '../overlay/scratch-gui/src/lib/bw-debug/s040-part-ids.js';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const host = read('overlay/scratch-gui/src/components/tw-pseudocode/circuit-tab.jsx');
const panel = read('overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx');
const board = ids => {
    const parts = [{id: 'other', kind: 'resistor'}, ...ids.map(id => ({id, kind: 'esp32_4848s040'}))];
    return {parts, getParts: () => parts};
};

test('published boards update the actual S040 selector only when choices change', t => {
    const match = host.match(/vm\.runtime\.circuitBoard = board;([\s\S]*?)\/\/ Producer-asserts-the-consumer/);
    assert.ok(match, 'actual board-ready callback publishes the selection');
    const publish = new Function('board', 's040PartIds', 'sameS040PartIds', match[1]);
    const previousWindow = globalThis.window;
    const events = [];
    globalThis.window = {dispatchEvent: event => events.push(event)};
    t.after(() => {
        if (previousWindow === undefined) delete globalThis.window;
        else globalThis.window = previousWindow;
    });
    const selectKim1 = new Function('part', 'rebind = false', scopeAfter(host, '    selectKim1 (part, rebind = false)'));
    const state = {s040PartIds: []};
    let updates = 0;
    const owner = {state, selectKim1, setState(next) { updates++; Object.assign(state, next); }};
    const invoke = value => publish.call(owner, value, s040PartIds, sameS040PartIds);
    invoke(board([])); assert.equal(updates, 0);
    invoke(board(['panel-a'])); assert.deepEqual(state.s040PartIds, ['panel-a']);
    invoke(board(['panel-a'])); assert.equal(updates, 1, 'unchanged publication must not loop');
    invoke(board(['panel-b'])); assert.deepEqual(state.s040PartIds, ['panel-b']);
    invoke(board(['panel-b', 'panel-c'])); assert.deepEqual(state.s040PartIds, ['panel-b', 'panel-c']);
    invoke(board([])); assert.deepEqual(state.s040PartIds, []);
    assert.equal(updates, 4, 'add, same-count replacement, second add and removal publish');
    assert.deepEqual(events, [], 'S040-only boards do not dispatch unrelated KIM-1 or CARDIAC selections');
    assert.match(host, /s040PartIds=\{this\.state\.s040PartIds\}/);
    assert.match(panel, /this\.props\.s040PartIds \|\| s040PartIds\(this\.props\.vm\?\.runtime\?\.circuitBoard\)/);
    assert.match(panel, /s040Parts\.map\(id => <option key=\{id\} value=\{id\}>\{id\}<\/option>\)/);
});
