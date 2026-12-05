// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {ackWasmBundle, loadAckCompiler} from './helpers/ack-wasm-package.mjs';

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

for (const [model, word] of [['em22', 2], ['em44', 4]]) {
    test(`the packaged ACK compiler links C with external ${model.toUpperCase()} and runs the result`, async () => {
        const {createCompiler} = await loadAckCompiler();
        const {createEmRunner} = await import(new URL('em.mjs', ackWasmBundle));
        const files = {
            'main.c': '#include <stdio.h>\nint increment(int value);\n' +
                'int main(void) { printf("%d\\n", increment(41)); return 0; }\n',
            'increment.e': ` mes 2,${word},${word}\n exp $increment\n pro $increment,0\n` +
                ` lol 0\n loc 1\n adi ${word}\n ret ${word}\n end 0\n`
        };
        const {artifact} = await createCompiler().compile({
            language: 'em', model, target: model, runtime: 'c', files, entrypoints: ['main.c', 'increment.e']
        });
        const result = await createEmRunner().run({artifact});
        assert.equal(result.exitCode, 0);
        assert.equal(Buffer.from(result.stdout).toString(), '42\n');
        assert.equal(result.stderr.length, 0);
    });
}
