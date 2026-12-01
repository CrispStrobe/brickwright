// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {checkCowgolEditorSource} from '../services/cowgol-wasm/server.mjs';

test('Cowgol hosted Wasm accepts standard bundled headers and ordinary literals', () => {
    assert.doesNotThrow(() => checkCowgolEditorSource([
        'include # the parser skips inline comments only outside include directives',
        '"cowgol.coh";',
        'include "brickwright.coh"; # use the same source with both Wasm targets',
        'bw_print_text("the words include and @asm here are data");',
        "var quote: uint8 := 'q';"
    ].join('\n')));
});

test('Cowgol hosted Wasm restricts includes to fixed runtime headers', () => {
    for (const source of [
        'include "../host.coh";',
        'include "/var/tmp/host.coh";',
        'include "cowgol.coh\\0";',
        'include "c\\owgol.coh";'
    ]) assert.throws(() => checkCowgolEditorSource(source), /bundled Cowgol header/);
    for (const source of ['@asm "raw code";', '@extern "foreign"', '#line 1 "private"']) {
        assert.throws(() => checkCowgolEditorSource(source), /unavailable in this compiler/);
    }
});
