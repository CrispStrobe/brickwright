// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const media = new URL('../overlay/scratch-gui/src/lib/bw-machines/cpm65-media/', import.meta.url);

test('the Code source-disk implementation matches the pinned Media Lab files', () => {
    const provenance = JSON.parse(readFileSync(new URL('provenance.json', media), 'utf8'));
    assert.match(provenance.revision, /^[0-9a-f]{40}$/);
    assert.deepEqual(Object.keys(provenance.files), ['profiles.mjs', 'stage-source.mjs']);
    for (const [file, hash] of Object.entries(provenance.files)) {
        assert.equal(createHash('sha256').update(readFileSync(new URL(file, media))).digest('hex'), hash, file);
    }
});
