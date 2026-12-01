// SPDX-License-Identifier: BSD-3-Clause
// Real packaged ACK and its CP/M runner. Exact output is mandatory: a guest
// that prints TRAP! with exitCode 0 must never count as a successful execution.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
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

test('legal ACK PROC-prefixed arrays and ON selectors execute after profile admission', {timeout: 120000}, async t => {
    for (const [name, source, expected] of [
        ['array assignment', '10 DIM PROCvalue$(1)\n20 PROCvalue$(1)="ARRAY"\n30 PRINT PROCvalue$(1)\n40 END\n',
            'ARRAY\r\n'],
        ['THEN matrix assignment', '10 DIM PROCvalue$(1,2)\n20 IF 1 THEN PROCvalue$(1,2)="MATRIX"\n30 PRINT PROCvalue$(1,2)\n40 END\n',
            'MATRIX\r\n'],
        ['ON selector', '10 PROCvalue%=1\n20 ON PROCvalue% GOTO 50,60\n30 PRINT "FAIL"\n40 END\n50 PRINT "ON ARRAY NAME":END\n60 PRINT "FAIL":END\n',
            'ON ARRAY NAME\r\n'],
        ['compact ON selector', '10 PROCvalue%=0\n20 ON 1+PROCvalue% GOTO50,60\n30 PRINT "FAIL"\n40 END\n50 PRINT "COMPACT ON":END\n60 PRINT "FAIL":END\n',
            'COMPACT ON\r\n']
    ]) {
        const artifact = await compileAck(source, ackRouteFor('ack-basic', 'z80', 'cpm'), {
            loadCompiler: () => import('../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs'),
            fetcher: () => assert.fail('the packaged route must not send source to a service')
        });
        const runner = createCpmRunner();
        try {
            const result = await runner.run({artifact});
            assert.equal(result.exitCode, 0, name);
            assert.equal(new TextDecoder().decode(result.stdout), expected, name);
            assert.equal(new TextDecoder().decode(result.stderr || new Uint8Array()), '', name);
            t.diagnostic(`${name}: ${artifact.length} bytes; SHA-256 ${createHash('sha256').update(artifact).digest('hex')}; stdout ${JSON.stringify(expected)}`);
        } finally { runner.dispose(); }
    }
});
