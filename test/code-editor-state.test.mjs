// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {validCodeEditorLine, codeEditorPosition, sameCodeEditorPosition}
    from '../overlay/scratch-gui/src/lib/code-editor-state.js';

test('only existing 1-based source lines may be highlighted', () => {
    assert.equal(validCodeEditorLine(1, 3), 1);
    assert.equal(validCodeEditorLine(3, 3), 3);
    for (const line of [null, undefined, 0, -1, 4, 1.5, '2', NaN, Infinity, Number.MAX_SAFE_INTEGER + 1]) {
        assert.equal(validCodeEditorLine(line, 3), null, `${String(line)} must clear rather than clamp`);
    }
});

test('cursor status reports the main head and the combined size of all selections', () => {
    const state = {
        doc: {lines: 4, lineAt: offset => {
            assert.equal(offset, 13);
            return {number: 3, from: 10};
        }},
        selection: {main: {head: 13}, ranges: [{from: 2, to: 5}, {from: 10, to: 13}]}
    };
    assert.deepEqual(codeEditorPosition(state), {line: 3, column: 4, selectedChars: 6, lines: 4});
});

test('status updates are deduplicated without losing document or selection changes', () => {
    const position = {line: 2, column: 4, selectedChars: 0, lines: 8};
    assert.equal(sameCodeEditorPosition(null, position), false);
    assert.equal(sameCodeEditorPosition(position, {...position}), true);
    for (const field of Object.keys(position)) {
        assert.equal(sameCodeEditorPosition(position, {...position, [field]: position[field] + 1}), false, field);
    }
});
