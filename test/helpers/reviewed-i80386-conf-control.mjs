// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {hddBeforeDrawerControl} from './reviewed-i80386-drawer-control.mjs';

const raw = readFileSync(new URL('../fixtures/i80386-conf-control-review.json', import.meta.url));
assert.equal(createHash('sha256').update(raw).digest('hex'), 'bd54e547801ef198b5a1d6374e27e27da7b763f2de9036f783db1e57819dce69');
const review = JSON.parse(raw);
assert.equal(review.file, 'test/i80386-hdd-gui-actual.test.mjs');

// Reverse the exact live-test setup edit before the older projections run.
export const hddBeforeConfControl = (file, source) => {
    if (file !== review.file) return source;
    source = hddBeforeDrawerControl(source);
    assert.equal(source.split(review.after).length, 2, 'one exact reviewed DOSBox configuration setup');
    assert.equal(source.includes(review.before), false, 'no duplicate historical DOSBox configuration setup');
    return source.replace(review.after, review.before);
};
