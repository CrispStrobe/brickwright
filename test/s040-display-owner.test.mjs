// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {scopeAfter} from './helpers/js-scope.mjs';
import {PYBADGE_UART_SIM} from '../overlay/scratch-gui/src/lib/bw-debug/pybadge-compile.js';

const read = name => readFileSync(new URL(`../${name}`, import.meta.url), 'utf8');
const source = read('overlay/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx');

test('placed S040 retains its circuit face while standalone boards retain the generic mirror', () => {
    assert.equal(read('packages/scratch-gui/src/components/tw-pseudocode/debug-panel.jsx'), source);
    const body = scopeAfter(source, 'mirrorRunnerDisplay (runner, keyboardSet) {');
    const calls = [];
    const Panel = new Function('window', 'PYBADGE_UART_SIM',
        `return class { mirrorRunnerDisplay (runner, keyboardSet) ${body} };`)({
        bwMirrorMachineVideo: payload => calls.push(payload)
    }, PYBADGE_UART_SIM);
    const panel = new Panel();
    panel.state = {kind: 'labwired', labwiredChip: 'firmware:esp32-4848s040-merged-flash'};
    let reads = 0;
    const video = () => { reads++; return {width: 480, height: 480}; };
    panel.mirrorRunnerDisplay({esp32S040PartId: 'panel-a', video});
    assert.equal(calls.length, 0, 'the placed part owns the display');
    assert.equal(reads, 0, 'no generic mirror is started');
    panel.mirrorRunnerDisplay({video});
    assert.equal(calls.length, 1, 'standalone S040 retains its display');
    panel.state.labwiredChip = 'board:microbit-v2';
    panel.mirrorRunnerDisplay({video});
    assert.equal(calls.length, 2, 'other LabWired boards retain their display');
});
