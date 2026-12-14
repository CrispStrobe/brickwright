// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {projectFrameBudget} from '../scripts/lib/electron-project-budget.mjs';

test('Only an exact full-capacity SKETCH file gets the measured finite redraw allowance', () => {
    assert.equal(projectFrameBudget('sketch', new Uint8Array(3079)), 5000);
    for (const length of [0, 1, 3078, 3080]) {
        assert.equal(projectFrameBudget('sketch', new Uint8Array(length)), 2500, `length ${length}`);
    }
    assert.equal(projectFrameBudget('sketch'), 2500);
});

test('The existing large-TURTLE boundary and finite allowance stay unchanged', () => {
    for (const length of [0, 1023, 1024]) {
        assert.equal(projectFrameBudget('turtle', new Uint8Array(length)), 2500, `length ${length}`);
    }
    for (const length of [1025, 2090, 3079]) {
        assert.equal(projectFrameBudget('turtle', new Uint8Array(length)), 8000, `length ${length}`);
    }
    assert.equal(projectFrameBudget('turtle'), 2500);
});

test('Other projects keep the default allowance at and around the SKETCH capacity', () => {
    for (const id of ['piano', 'solver', 'patterns', 'keyboard', 'dodgems']) {
        for (const length of [3078, 3079, 3080]) {
            assert.equal(projectFrameBudget(id, new Uint8Array(length)), 2500, `${id} length ${length}`);
        }
        assert.equal(projectFrameBudget(id), 2500, id);
    }
});
