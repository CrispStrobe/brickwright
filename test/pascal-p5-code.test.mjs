// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import checksum from '../overlay/scratch-gui/src/lib/code-example-pascal-p5.js';
import {PASCAL_P5_ACTION, createCodeDocument, editCodeDocument, pascalRouteRefusal,
    pascalRunProfile, readCodeDocument, retainPascalExampleDrafts, selectPascalEngine,
    selectPascalRunProfile, serializeCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';

test('the Stage checksum has the supplier-qualified original and edited source digests', () => {
    const sha = source => createHash('sha256').update(source).digest('hex');
    assert.equal(sha(checksum.source), 'e51b70df6bf9714d422d73a8e8dc64348e8052118cdd1efc7348e02a61c9761a');
    assert.equal(sha(checksum.source.replace('123456789', '123456788')),
        'd6a10be5e9c55b4fac01c25d836965480f3a170b3eaa6c12a6ac8c50c9db8ab7');
    assert.equal(checksum.runProfile, PASCAL_P5_ACTION);
});

test('P5 drafts, checksum selection and Stage profile survive alongside G-Pascal and ACK', () => {
    const ack = createCodeDocument({lang: 'pascal', code: 'ACK draft\r\n',
        pascal: {engine: 'ack', provider: 'standalone-pascal', profiles: {'scratch-stage': 'bw-ack-in-app-em44-run'}}});
    const board = editCodeDocument(selectPascalEngine(ack, 'gpascal'), {lang: 'pascal', code: '6502 draft\r'});
    const p5 = selectPascalEngine(board, 'pascal-p5');
    assert.match(p5.code, /6 \* 7/);
    assert.equal(pascalRunProfile(p5, null), PASCAL_P5_ACTION);
    const example = retainPascalExampleDrafts(createCodeDocument({lang: checksum.language, code: checksum.source,
        pascal: {engine: checksum.pascalEngine, provider: checksum.pascalProvider,
            profiles: {'scratch-stage': checksum.runProfile}}}), p5);
    const source = example.code.replace('123456789', '123456788').replaceAll('\n', '\r\n');
    const saved = readCodeDocument(JSON.parse(serializeCodeDocument(editCodeDocument(example, {lang: 'pascal', code: source}))));
    assert.equal(saved.pascal.provider, 'standalone-pascal');
    assert.equal(pascalRouteRefusal(saved, null), null);
    assert.match(pascalRouteRefusal(saved, 'eater6502'), /Stage/);
    assert.match(pascalRouteRefusal(saved, null, 'em44'), /Stage/);
    assert.match(pascalRouteRefusal({...saved, pascal: {...saved.pascal, provider: 'crisplib.crc16.c89'}}, null), /unavailable/);
    assert.match(pascalRouteRefusal(selectPascalRunProfile(saved, null, 'unknown'), null), /unavailable/);
    const old = selectPascalEngine(saved, 'ack');
    assert.equal(old.code, ack.code);
    assert.equal(selectPascalEngine(old, 'gpascal').code, board.code);
    assert.equal(selectPascalEngine(old, 'pascal-p5').code, source);
});
