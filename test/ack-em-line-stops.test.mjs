// SPDX-License-Identifier: BSD-3-Clause
// Which em_int line stops belong to the editor's text for each ACK source
// language. Measured with ack -NL on EM44 (2026-12-05): C, Pascal, Modula-2
// and Occam name their file; ACK BASIC and Algol 68S report "<unknown>" with
// the program's own line numbers; Fortran reports lines of f2c's temporary C.
import assert from 'node:assert/strict';
import test from 'node:test';
import {ackEmSourceDebuggable, ackLineStopAuthored} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {createEmSourceSession} from '../overlay/scratch-gui/src/lib/bw-lang/em-source-session.js';

const stop = (file, line) => ({file, line, frame: 100, events: 1, nextPC: 1});

test('languages that record their file only match the entry file', () => {
    for (const [lang, entry] of [['c', 'main.c'], ['pascal', 'main.pas'], ['modula2', 'main.mod'],
        ['occam', 'main.ocm']]) {
        const authored = ackLineStopAuthored(lang);
        assert.equal(authored(stop(entry, 3)), true, lang);
        assert.equal(authored(stop('<unknown>', 3)), false, lang);
        assert.equal(authored(stop('lang/m2/libm2/Storage.mod', 352)), false, lang);
    }
});

test('ACK BASIC and Algol 68S stops without a file are on the program', () => {
    for (const lang of ['ack-basic', 'algol68']) {
        const authored = ackLineStopAuthored(lang);
        assert.equal(authored(stop('<unknown>', 10)), true, lang);
        assert.equal(authored(stop('lib/other.c', 10)), false, lang);
    }
});

test('Fortran and EM assembly are not offered source line stops', () => {
    assert.equal(ackEmSourceDebuggable({platform: 'em44', lang: 'fortran'}), false);
    assert.equal(ackEmSourceDebuggable({platform: 'em44', lang: 'ack-em44'}), false);
    for (const lang of ['c', 'pascal', 'modula2', 'ack-basic', 'occam', 'algol68']) {
        assert.equal(ackEmSourceDebuggable({platform: 'em44', lang}), true, lang);
    }
    assert.equal(ackEmSourceDebuggable({platform: 'cpm', lang: 'ack-basic'}), false);
});

test('an ACK BASIC FOR loop steps through its own lines', async () => {
    // The em_int trace of "10 FOR I%=1 TO 3 / 20 PRINT I% / 30 NEXT I% / 40 END".
    const trace = [10, 20, 30, 20, 30, 20, 30, 40];
    const run = async ({lineStop}) => {
        const index = lineStop?.after ?? 0;
        if (index >= trace.length) return {exitCode: 0, stdout: new Uint8Array(), stderr: new Uint8Array()};
        return {lineStop: {...stop('<unknown>', trace[index]), events: index + 1, nextPC: index + 1},
            stdout: new Uint8Array(), stderr: new Uint8Array()};
    };
    const session = createEmSourceSession({run, artifact: new Uint8Array(1), file: 'main.bas',
        isAuthored: ackLineStopAuthored('ack-basic')});
    const lines = [];
    for (let result = await session.step('statement'); result.location; result = await session.step('statement')) {
        assert.equal(result.location.exact, true);
        lines.push(result.location.line);
    }
    assert.deepEqual(lines, trace);
    assert.deepEqual(session.finished, {exitCode: 0});
});

test('named reads resolve against the active replay stop and expire when it changes', async () => {
    const first = {...stop('main.pas', 3), events: 1};
    const second = {...stop('main.pas', 4), events: 2};
    const lineStops = [first, second];
    const value = {name: 'amount', type: 'int32', value: -7};
    const reads = [];
    const read = async (replayStop, name) => {
        reads.push([replayStop, name]);
        return value;
    };
    const session = createEmSourceSession({
        run: async ({lineStop}) => ({lineStop: lineStops[lineStop.after],
            stdout: new Uint8Array(), stderr: new Uint8Array()}),
        artifact: new Uint8Array(1),
        file: 'main.pas',
        values: {readLocal: read, readParameter: read}
    });
    const initial = await session.step('line');
    assert.deepEqual(await session.readParameter(initial, 'amount'), value);
    await assert.rejects(session.readParameter({...initial}, 'amount'), {code: 'INVALID_DEBUG_STOP'});
    const next = await session.step('line');
    await assert.rejects(session.readLocal(initial, 'amount'), {code: 'INVALID_DEBUG_STOP'});
    assert.deepEqual(await session.readLocal(next, 'amount'), value);
    assert.deepEqual(reads, [[first, 'amount'], [second, 'amount']]);
    session.dispose();
    await assert.rejects(session.readLocal(next, 'amount'), {code: 'INVALID_DEBUG_STOP'});
});
