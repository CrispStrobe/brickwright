// SPDX-License-Identifier: BSD-3-Clause
// Revision 4 Escape reporting: generated applications against the direct and
// worker hosts. While an error handler is active the program turns the host's
// report mode on (operation 21) and raises a host-reported Escape (status 17)
// as BASIC error 17; without a handler it never sends operation 21.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {buildExtendedCompiledC} from '../src/compiler-extended-targets.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {createCompiledWasmSession} from '../src/compiled-wasm-session.mjs';
import {GRAPHICS_STATUS_ESCAPE, graphicsOperation, graphicsOperationRevision, graphicsReply} from '../src/graphics-protocol.mjs';

const compiler = process.env.WASI_CC || (process.env.WASI_SDK_PATH && path.join(process.env.WASI_SDK_PATH, 'bin', 'clang')) || process.env.EMCC || 'emcc';
const available = (() => {
    try {
        const command = resolveToolCommand(compiler, ['--version']);
        return spawnSync(command.executable, command.args, {timeout: 10000}).status === 0;
    } catch { return false; }
})();
const options = {skip: !available && process.env.CRISPBASIC_REQUIRE_WASM_TOOLCHAIN !== '1' && 'WASI compiler unavailable'};
const text = bytes => Buffer.from(bytes).toString('latin1').replace(/\r\n/g, '\n');

async function compile(t, source, target) {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-escape-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const sourcePath = path.join(directory, 'program.c'), output = path.join(directory, 'program.wasm');
    const c = compileSource(source, {target, filename: 'escape.bas'}).c;
    await writeFile(sourcePath, c);
    await buildExtendedCompiledC({sourcePath, target, output, cc: compiler});
    return {c, bytes: await readFile(output)};
}

/** Reply with Escape to the listed request indices (1-based), else answer. */
function host(escapeAt, answer = () => [65]) {
    const requests = [];
    return {requests, request(operation, args) {
        requests.push([operation, Array.from(args)]);
        if (escapeAt.includes(requests.length)) return {status: GRAPHICS_STATUS_ESCAPE};
        const {resultsCount} = graphicsOperation(operation);
        return resultsCount ? answer(operation).slice(0, resultsCount) : [];
    }};
}

async function both(bytes, escapeAt) {
    const direct = host(escapeAt), directResult = await runCompiledWasm(bytes, {onGraphics: direct.request});
    const session = createCompiledWasmSession({timeoutMs: 20000});
    try {
        const worker = host(escapeAt);
        const workerResult = await session.run(bytes, {onGraphics: async (operation, args) => worker.request(operation, args)});
        assert.deepEqual(worker.requests, direct.requests);
        assert.deepEqual(workerResult.stdout, directResult.stdout);
        assert.equal(workerResult.exitCode, directResult.exitCode);
    } finally { await session.dispose(); }
    return {requests: direct.requests, result: directResult};
}

test('operation 21 is revision 4 and Escape replies carry no results', () => {
    assert.deepEqual(graphicsOperation(21), {argumentsCount: 1, resultsCount: 0});
    assert.equal(graphicsOperationRevision(21), 4);
    assert.deepEqual(graphicsReply({status: 17}, 1), {status: 17, results: [0]});
    assert.deepEqual(graphicsReply([5], 1), {status: 0, results: [5]});
    assert.deepEqual(graphicsReply({status: 0, results: [5]}, 1), {status: 0, results: [5]});
    assert.throws(() => graphicsReply({status: 3}, 0), /unsupported graphics reply status/);
});

const trapped = `PRINT "start"
PROCtry
PRINT "after"
a%=GET
PRINT ;a%
END
DEF PROCtry
ON ERROR LOCAL PRINT "E";ERR;":";REPORT$:ENDPROC
k%=GET
PRINT "unreached"
ENDPROC
`;

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    test(`${target}: a reported Escape is ON ERROR's error 17 and report mode follows the handler`, options, async t => {
        const {bytes} = await compile(t, trapped, target);
        const {requests, result} = await both(bytes, [2]);
        assert.equal(result.exitCode, 0);
        assert.equal(text(result.stdout), 'start\nE17:Escape\nafter\n65\n');
        assert.deepEqual(requests, [[21, [1]], [4, []], [21, [0]], [4, []]]);
    });

    test(`${target}: without a handler no operation 21 is sent`, options, async t => {
        const {c, bytes} = await compile(t, 'PRINT "x"\na%=GET\nPRINT ;a%\n', target);
        assert.ok(!c.includes('#define CB_HAS_ERROR_TRAPPING'));
        const {requests, result} = await both(bytes, []);
        assert.equal(text(result.stdout), 'x\n65\n');
        assert.deepEqual(requests, [[4, []]]);
    });

    test(`${target}: a global handler sees Escape during WAIT, INKEY and output requests`, options, async t => {
        const source = `ON ERROR PRINT "E";ERR:n%+=1:IF n%=1 THEN PROCinkey ELSE IF n%=2 THEN PROCmouse ELSE PRINT "done":END
WAIT 5
PRINT "no"
END
DEF PROCinkey:x%=INKEY(100):PRINT "no":ENDPROC
DEF PROCmouse:MOUSE ON 0:PRINT "no":ENDPROC
`;
        const {bytes} = await compile(t, source, target);
        const {requests, result} = await both(bytes, [2, 3, 4]);
        assert.equal(result.exitCode, 0);
        assert.equal(text(result.stdout), 'E17\nE17\nE17\ndone\n');
        assert.deepEqual(requests.map(([operation]) => operation), [21, 6, 3, 10]);
    });
}
