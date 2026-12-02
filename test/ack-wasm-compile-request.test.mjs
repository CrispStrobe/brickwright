// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {loadAckCompiler} from './helpers/ack-wasm-package.mjs';

const program = 'int main(void) { return 0; }';
const compile = async files => {
    const {createCompiler} = await loadAckCompiler();
    return createCompiler().compile({language: 'c', target: 'cpm', files});
};

test('the packaged ACK compiler checks the UTF-8 byte budget across source files', async () => {
    await assert.rejects(compile({'main.c': program, 'notes.h': 'é'.repeat(512 * 1024)}), {code: 'INPUT_LIMIT'});
});

test('the packaged ACK compiler diagnoses a leading hyphen in an entrypoint basename', async () => {
    await assert.rejects(compile({'source/-main.c': program}), {
        code: 'INVALID_REQUEST',
        message: 'Entrypoint paths and basenames must not begin with a hyphen'
    });
});

test('the packaged ACK compiler accepts nested entrypoints with internal hyphens', async () => {
    const {artifact, target} = await compile({'source/demo-main.c': program});
    assert.equal(target, 'cpm');
    assert.ok(artifact.length > 0);
});
