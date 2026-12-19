// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {hddBeforeCwRepoSlugsControl} from './reviewed-cw-repo-slugs.mjs';

const raw = readFileSync(new URL('../fixtures/i80386-forward-conf-control-review.json', import.meta.url));
assert.equal(createHash('sha256').update(raw).digest('hex'), 'bfeda2c5dca0ad9029b705fb74e13f19ad12fd5d2b1cea416fe3d670b5405484');
const review = JSON.parse(raw);
assert.equal(review.file, 'test/i80386-hdd-gui-actual.test.mjs');

// Restore the earlier control before applying the existing source projections.
export const hddBeforeForwardConfControl = (file, source) => {
    if (file !== review.file) return source;
    source = hddBeforeCwRepoSlugsControl(file, source);
    assert.equal(source.split(review.after).length, 2, 'one exact reviewed forward configuration control');
    assert.equal(source.includes(review.before), false, 'no duplicate historical forward configuration control');
    return source.replace(review.after, review.before);
};
