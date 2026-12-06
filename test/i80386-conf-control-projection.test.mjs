// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {hddBeforeConfControl} from './helpers/reviewed-i80386-conf-control.mjs';
import {hddBeforeDrawerControl} from './helpers/reviewed-i80386-drawer-control.mjs';
import {hddBeforeConcurrencyControl} from './helpers/reviewed-concurrency-projections.mjs';

const review = JSON.parse(readFileSync(new URL('./fixtures/i80386-conf-control-review.json', import.meta.url)));
const source = readFileSync(new URL('../' + review.file, import.meta.url), 'utf8');
const sha = value => createHash('sha256').update(value).digest('hex');

test('the 386 DOSBox configuration control preserves the preceding source and historical seal', () => {
    const restored = hddBeforeConfControl(review.file, source);
    assert.equal(Buffer.byteLength(restored), review.previousBytes);
    assert.equal(sha(restored), review.previousSha256);
    const original = hddBeforeConcurrencyControl(review.file, source);
    assert.equal(sha(original), '45ef06f71b0bec8064d4f2bee31e1a78dcaa50cd9e6a4fd10fa8ad39cdd857ae');
    const suffix = '// unrelated source change\n';
    assert.equal(hddBeforeConcurrencyControl(review.file, source + suffix), original + suffix);
});

test('the 386 DOSBox configuration inverse refuses missing, edited and duplicate setup', () => {
    for (const mutation of [
        source.replace(review.after, ''),
        source.replace(review.after, review.after.replace('AbortController', 'AbortSignal')),
        source + review.after,
        source + review.before
    ]) assert.throws(() => hddBeforeConfControl(review.file, mutation), /DOSBox configuration setup/);
    assert.equal(hddBeforeConfControl('test/other.test.mjs', source), source);
});

test('the drawer projection reverses only the reviewed toggle extraction', () => {
    const marker = "    assert.ok(toggle,'the drawer toggle method exists');";
    assert.throws(() => hddBeforeDrawerControl(source.replace(marker, '')), /drawer toggle extraction/);
    const unrelated = '// unrelated source change\n';
    assert.equal(hddBeforeDrawerControl(source + unrelated), hddBeforeDrawerControl(source) + unrelated);
});
