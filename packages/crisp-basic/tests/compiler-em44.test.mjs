// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {compactPlatform, isCompactTarget} from '../src/compiler/compact-platforms.mjs';
import {resolveCompactCompilerTarget, validateCompactArtifact, validateExportedEm} from '../src/compiler-compact-targets.mjs';
import {registerEmCorpus} from './fixtures/em-corpus-runner.mjs';

function emHeader({magic = 0x0ead, word = 4, pointer = 4} = {}) {
    // Complete structural fixture: one text word, two BSS words and one procedure.
    // Live tests below separately establish executable instruction semantics.
    const bytes = Buffer.alloc(62);
    bytes.writeUInt16LE(magic, 0); bytes.writeUInt16LE(3, 6);
    bytes.writeUInt16LE(word, 8); bytes.writeUInt16LE(pointer, 10);
    for (const [offset, value] of [[16, 4], [20, 1], [24, 1], [32, 1], [36, 8]]) bytes.writeUInt32LE(value, offset);
    bytes.set([1, 2], 52);
    return bytes;
}

test('em44 is a compact portable-integer target with an exported-EM companion', async () => {
    const target = resolveCompactCompilerTarget('em44');
    assert.equal(target.format, 'em-load');
    assert.equal(target.extension, '.em');
    assert.deepEqual(target.artifactExtensions, ['.e']);
    assert.equal(target.numericProfile, 'portable-integer');
    assert.equal(target.backend, 'crispbasic-c89');
    assert.ok(isCompactTarget('em44'));
    const adapter = await readFile(new URL('../compiler-platforms/retro/em44.c', import.meta.url), 'utf8');
    assert.equal(compactPlatform('em44'), adapter, 'embedded adapter and compiler-platforms/retro/em44.c differ');
});

test('EM44 load images and exported EM are validated before publication', () => {
    const info = validateCompactArtifact('em44', emHeader());
    assert.equal(info.emModel, 'em44');
    assert.throws(() => validateCompactArtifact('em44', emHeader({magic: 0x0107})), /magic/);
    assert.throws(() => validateCompactArtifact('em44', emHeader({word: 2, pointer: 2})), /4-byte words/);
    assert.throws(() => validateCompactArtifact('em44', emHeader({pointer: 2})), /4-byte pointers/);
    assert.throws(() => validateCompactArtifact('em44', Buffer.from('\x7fELF')), /ELF|magic/);
    const text = Buffer.from(' mes 2,4,4\n exp $main\n pro $main,0\n loc 0\n ret 4\n end 0\n');
    assert.equal(validateExportedEm(text).emModel, 'em44');
    assert.throws(() => validateExportedEm(Buffer.from(' mes 2,2,2\n exp $main\n')), /word\/pointer/);
    assert.throws(() => validateExportedEm(Buffer.from(' exp $main\n mes 2,4,4\n')), /mes 2/);
    assert.throws(() => validateExportedEm(Buffer.from(' mes 2,4,4\n exp $other\n')), /\$main/);
});

registerEmCorpus('em44');
