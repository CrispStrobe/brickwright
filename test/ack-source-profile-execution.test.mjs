// SPDX-License-Identifier: BSD-3-Clause
// Real packaged ACK and its CP/M runner. Exact output is mandatory: a guest
// that prints TRAP! with exitCode 0 must never count as a successful execution.
import assert from 'node:assert/strict';
import test from 'node:test';
import {ackRouteFor, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {prepareCompiledBasic} from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {createCpmRunner} from '../overlay/scratch-gui/static/ack-wasm-cpm/cpm.mjs';

test('separate ACK BASIC and CrispBASIC C89 routes execute their declared CP/M anchors', {timeout: 120000}, async () => {
    const bbc = '10 PRINT 42\n20 END\n';
    const compiled = await prepareCompiledBasic({source: bbc, device: 'cpm8080',
        baseURL: 'https://example.invalid/static/crispbasic-compiler/',
        loadCompiler: () => import('../packages/crisp-basic/src/compiler/index.mjs')});
    assert.equal(compiled.target, 'cpm8080');
    assert.equal(compiled.standard, 'C89');
    for (const [language, source, expected] of [
        ['ack-basic', '10 PRINT "ACK PROFILE"\n20 END\n', 'ACK PROFILE\r\n'],
        ['c', compiled.c, '        42\r\n']
    ]) {
        const artifact = await compileAck(source, ackRouteFor(language, 'z80', 'cpm'), {
            loadCompiler: () => import('../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs'),
            fetcher: () => assert.fail('the packaged route must not send source to a service')
        });
        const runner = createCpmRunner();
        try {
            const result = await runner.run({artifact});
            assert.equal(result.exitCode, 0, language);
            assert.equal(new TextDecoder().decode(result.stdout), expected, language);
            assert.equal(new TextDecoder().decode(result.stderr || new Uint8Array()), '', language);
        } finally { runner.dispose(); }
    }
});
