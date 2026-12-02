// SPDX-License-Identifier: BSD-3-Clause
// Actual generated applications against Node's independent WASI and the public
// direct/worker hosts. Fixed bytes and request traces are independent anchors.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {openSync, closeSync, readFileSync} from 'node:fs';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {WASI} from 'node:wasi';
import {compileSource} from '../src/compiler/index.mjs';
import {buildExtendedCompiledC} from '../src/compiler-extended-targets.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {createCompiledWasmSession} from '../src/compiled-wasm-session.mjs';

const compiler = process.env.WASI_CC || (process.env.WASI_SDK_PATH && path.join(process.env.WASI_SDK_PATH, 'bin', 'clang')) || process.env.EMCC || 'emcc';
const available = (() => {
    try {
        const command = resolveToolCommand(compiler, ['--version']);
        return spawnSync(command.executable, command.args, {timeout: 10000}).status === 0;
    } catch { return false; }
})();
const options = {skip: !available && process.env.CRISPBASIC_REQUIRE_WASM_TOOLCHAIN !== '1' && 'WASI compiler unavailable'};
const latin1 = text => Uint8Array.from(Buffer.from(text, 'latin1'));

async function compile(t, source, target) {
    assert.equal(available, true, 'A real WASI C compiler is required');
    const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-graphics-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    const sourcePath = path.join(directory, 'program.c'), output = path.join(directory, 'program.wasm');
    await writeFile(sourcePath, compileSource(source, {target, filename: 'graphics.bas'}).c);
    const receipt = await buildExtendedCompiledC({sourcePath, target, output, cc: compiler});
    const bytes = await readFile(output);
    return {directory, receipt, bytes};
}

function fixedHost(answers, expected) {
    const requests = [];
    return {
        requests,
        request(operation, args) {
            requests.push([operation, Array.from(args)]);
            assert.deepEqual(requests.at(-1), expected[requests.length - 1]);
            // Providers own a byte snapshot, never the application's string.
            // Mutating it must not affect a later request or printed value.
            if (operation === 16) {
                assert.ok(args instanceof Uint8Array);
                args.fill(33);
            }
            return answers[requests.length - 1].slice();
        }
    };
}

function independentRun(built, answers, expected, rejectRequest = false) {
    const stdoutPath = path.join(built.directory, 'oracle.stdout');
    const stderrPath = path.join(built.directory, 'oracle.stderr');
    const stdout = openSync(stdoutPath, 'w'), stderr = openSync(stderrPath, 'w');
    const host = fixedHost(answers, expected), prefixes = [];
    let instance;
    const wasi = new WASI({version: 'preview1', args: [], env: {}, preopens: {}, stdout, stderr, returnOnExit: true});
    try {
        instance = new WebAssembly.Instance(new WebAssembly.Module(built.bytes), {
            wasi_snapshot_preview1: wasi.wasiImport,
            crispbasic_graphics: {request(operation, argsPointer, argCount, resultsPointer, resultCount) {
                // Reading the actual output file at the synchronous call
                // observes C stdio flushes independently of our own host.
                prefixes.push(Uint8Array.from(readFileSync(stdoutPath)));
                const view = new DataView(instance.exports.memory.buffer);
                const args = operation === 16
                    ? new Uint8Array(instance.exports.memory.buffer, argsPointer, argCount).slice()
                    : Array.from({length: argCount}, (_, index) => view.getInt32(argsPointer + 4 * index, true));
                const results = host.request(operation, args);
                assert.equal(resultCount, results.length);
                results.forEach((value, index) => view.setInt32(resultsPointer + 4 * index, value, true));
                return rejectRequest ? 7 : 0;
            }}
        });
        const exitCode = wasi.start(instance);
        assert.deepEqual(host.requests, expected);
        return {exitCode, stdout: Uint8Array.from(readFileSync(stdoutPath)), stderr: Uint8Array.from(readFileSync(stderrPath)), prefixes};
    } finally { closeSync(stdout); closeSync(stderr); }
}

async function compareHosts(built, answers, expected, oracle) {
    const host = fixedHost(answers, expected), directPrefixes = [], chunks = [];
    const direct = await runCompiledWasm(built.bytes, {
        onStdout(bytes) { chunks.push(bytes); },
        onGraphics(operation, args) {
            directPrefixes.push(Uint8Array.from(Buffer.concat(chunks)));
            return host.request(operation, args);
        }
    });
    assert.equal(direct.exitCode, oracle.exitCode);
    assert.deepEqual(direct.stdout, oracle.stdout);
    assert.deepEqual(direct.stderr, oracle.stderr);
    assert.deepEqual(host.requests, expected);
    assert.deepEqual(directPrefixes, oracle.prefixes);
    const session = createCompiledWasmSession({timeoutMs: 10000});
    try {
        const workerHost = fixedHost(answers, expected), workerPrefixes = [], workerChunks = [];
        const result = await session.run(built.bytes, {
            onStdout: async bytes => { await Promise.resolve(); workerChunks.push(bytes); },
            onGraphics: async (operation, args) => {
                await Promise.resolve();
                workerPrefixes.push(Uint8Array.from(Buffer.concat(workerChunks)));
                return workerHost.request(operation, args);
            }
        });
        assert.equal(result.exitCode, oracle.exitCode);
        assert.deepEqual(result.stdout, oracle.stdout);
        assert.deepEqual(result.stderr, oracle.stderr);
        assert.deepEqual(workerHost.requests, expected);
        assert.deepEqual(workerPrefixes, oracle.prefixes);
    } finally { await session.dispose(); }
}

const surfaceSource = `PRINT "before";
PRINT ;POINT(FNarg(10),FNarg(20))
PRINT ;TINT(30,40)
PRINT ;INKEY 0;":";INKEY-1;":";INKEY$(0)
PRINT ;INKEY$(0)
PRINT ;GET;":";GET$
SOUND &10001,255,300,257
ENVELOPE 256,257,128,255,0,1,2,3,4,5,6,7,8,9
SOUND OFF
WAIT
WAIT 2
MOUSE ON
MOUSE ON 2
MOUSE OFF
MOUSE TO -3,4
END
DEF FNarg(n%)
PRINT ;n%;"!";
=n%
`;
const surfaceRequests = [
    [1, [10, 20]], [2, [30, 40]], [3, [0]], [3, [-1]], [3, [0]], [3, [0]], [4, []], [4, []],
    [7, [1, -1, 44, 1]], [8, [0, 1, -128, -1, 0, 1, 2, 3, 4, 5, 6, 7, 8, 9]], [9, []],
    [6, [-1]], [6, [2]], [10, [0]], [10, [2]], [11, []], [12, [-3, 4]]
];
const surfaceAnswers = [[5], [192], [65], [-1], [-1], [255], [128], [0], ...Array.from({length: 9}, () => [])];

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    test(`${target}: generated cursor and screen queries preserve signed results and packed character bytes`, options, async t => {
        const source = `PRINT "before";
PRINT ;POS=-2147483648;":";VPOS=2147483647
PRINT ;GET(FNarg(-2),FNarg(3))
PRINT "[";GET$(1,2);"]";"[";GET$(3,4);"]"
PRINT "[";GET$(5,6);"]";"[";GET$(7,8);"]";"[";GET$(9,10);"]"
PRINT "[";GET$;"]"
END
DEF FNarg(n%)
PRINT ;n%;"!";
=n%
`;
        const expected = [[13, []], [14, []], [15, [-2, 3]], [15, [1, 2]], [15, [3, 4]],
            [15, [5, 6]], [15, [7, 8]], [15, [9, 10]], [4, []]];
        const answers = [[-2147483648], [2147483647], [-1], [65], [0xac82e2], [0], [-1], [0x420041], [0]];
        const built = await compile(t, source, target);
        const oracle = independentRun(built, answers, expected);
        assert.equal(oracle.exitCode, 0);
        assert.deepEqual(oracle.stdout, latin1('before-1:-1\r\n-2!3!-1\r\n[A][\xe2\x82\xac]\r\n[][][A]\r\n[\0]\r\n'));
        assert.deepEqual(oracle.stderr, new Uint8Array());
        assert.deepEqual(oracle.prefixes[0], latin1('before'));
        assert.deepEqual(oracle.prefixes[2], latin1('before-1:-1\r\n-2!3!'));
        await compareHosts(built, answers, expected, oracle);
    });

    test(`${target}: generated WIDTH preserves empty and binary strings across provider mutation`, options, async t => {
        const source = `a$="A"+CHR$0+CHR$128+CHR$255
PRINT "before";
PRINT ;WIDTH(FNtext$);":";WIDTH(a$)=-2147483648;":";WIDTH("")
PRINT a$
PRINT ;WIDTH
END
DEF FNtext$
PRINT "text!";
=a$
`;
        const expected = [[16, [65, 0, 128, 255]], [16, [65, 0, 128, 255]], [16, []]];
        const answers = [[32], [-2147483648], [0]];
        const built = await compile(t, source, target);
        const oracle = independentRun(built, answers, expected);
        assert.equal(oracle.exitCode, 0);
        assert.deepEqual(oracle.stdout, latin1('beforetext!32:-1:0\r\nA\0\x80\xff\r\n0\r\n'));
        assert.deepEqual(oracle.stderr, new Uint8Array());
        assert.deepEqual(oracle.prefixes[0], latin1('beforetext!'));
        await compareHosts(built, answers, expected, oracle);
    });

    test(`${target}: generated WIDTH admits all 65536 payload bytes and rejects excess before the provider`, options, async t => {
        const built = await compile(t, `PRINT ;WIDTH(STRING$(65536,CHR$255))
PRINT "limit";
PRINT ;WIDTH(STRING$(65537,"x"))
END
`, target);
        const expected = [[16, Array(65536).fill(255)]], answers = [[524288]];
        const oracle = independentRun(built, answers, expected);
        assert.equal(oracle.exitCode, 1);
        assert.deepEqual(oracle.stdout, latin1('524288\r\nlimit'));
        assert.deepEqual(oracle.stderr, latin1('BASIC line 3: WIDTH string exceeds 65536-byte graphics host limit\n'));
        await compareHosts(built, answers, expected, oracle);
    });

    test(`${target}: generated text-query type failures stop argument evaluation and host effects`, options, async t => {
        for (const [expression, diagnostic] of [
            ['GET("bad",FNside)', 'number required'],
            ['GET$("bad",FNside)', 'number required'],
            ['WIDTH(42)', 'type mismatch: string required']
        ]) {
            const built = await compile(t, `PRINT "before";
PRINT ;${expression}
END
DEF FNside
PRINT "unexpected";
=1
`, target);
            const oracle = independentRun(built, [], []);
            assert.equal(oracle.exitCode, 1);
            assert.deepEqual(oracle.stdout, latin1('before'));
            assert.deepEqual(oracle.stderr, latin1(`BASIC line 2: ${diagnostic}\n`));
            await compareHosts(built, [], [], oracle);
        }
    });

    test(`${target}: real graphics, keyboard, timing and sound requests preserve bytes and ordering`, options, async t => {
        const built = await compile(t, surfaceSource, target);
        assert.deepEqual(built.receipt.abi.imports.filter(item => item.module === 'crispbasic_graphics'),
            [{module: 'crispbasic_graphics', name: 'request', kind: 'function'}]);
        const oracle = independentRun(built, surfaceAnswers, surfaceRequests);
        assert.equal(oracle.exitCode, 0);
        assert.deepEqual(oracle.stdout, latin1('before10!20!5\r\n192\r\n65:-1:\r\n\xff\r\n128:\0\r\n'));
        assert.deepEqual(oracle.stderr, new Uint8Array());
        assert.deepEqual(oracle.prefixes[0], latin1('before10!20!'));
        assert.deepEqual(oracle.prefixes[1], latin1('before10!20!5\r\n'));
        await compareHosts(built, surfaceAnswers, surfaceRequests, oracle);
    });

    test(`${target}: MOUSE samples once before sequential numeric and indexed assignment`, options, async t => {
        const source = `DIM a%(3)
i%=0
MOUSE i%,a%(i%),i%
PRINT ;i%;":";a%(2)
MOUSE a%(0),a%(a%(0)),b&
PRINT ;a%(0);":";a%(1);":";b&
MOUSE a%(FNindex(0)),a%(FNindex(1)),a%(FNindex(2))
PRINT ;a%(0);":";a%(1);":";a%(2)
END
DEF FNindex(n%)
PRINT ;n%;"!";
=n%
`;
        const built = await compile(t, source, target);
        const answers = [[2, 99, 7], [1, 88, 258], [10, 20, 30]], expected = [[5, []], [5, []], [5, []]];
        const oracle = independentRun(built, answers, expected);
        assert.equal(oracle.exitCode, 0);
        assert.deepEqual(oracle.stdout, latin1('7:99\r\n1:88:2\r\n0!1!2!10:20:30\r\n'));
        assert.deepEqual(oracle.prefixes[2], latin1('7:99\r\n1:88:2\r\n'));
        await compareHosts(built, answers, expected, oracle);
    });

    test(`${target}: a failed early conversion prevents later evaluation and any graphics side effect`, options, async t => {
        const built = await compile(t, `10 PRINT "prefix";
20 SOUND FNarg(1),"bad",FNarg(3),FNarg(4)
30 END
40 DEF FNarg(n%)
50 PRINT ;n%;"!";
60 =n%
`, target);
        const oracle = independentRun(built, [], []);
        assert.equal(oracle.exitCode, 1);
        assert.deepEqual(oracle.stdout, latin1('prefix1!'));
        assert.deepEqual(oracle.stderr, latin1('BASIC line 2: number required\n'));
        await compareHosts(built, [], [], oracle);
    });
}

test('an ordinary actual WASM module imports no graphics facility', options, async t => {
    const built = await compile(t, 'PRINT "console"\nEND\n', 'wasm32-wasi');
    assert.deepEqual(built.receipt.abi.imports.filter(item => item.module === 'crispbasic_graphics'), []);
    const result = await runCompiledWasm(built.bytes);
    assert.equal(result.exitCode, 0);
    assert.deepEqual(result.stdout, latin1('console\r\n'));
});

test('a rejected graphics status becomes a mapped compiled runtime error after prior output', options, async t => {
    const built = await compile(t, '10 PRINT "before";\n20 PRINT ;POINT(1,2)\n30 END\n', 'wasm32-wasi');
    const oracle = independentRun(built, [[0]], [[1, [1, 2]]], true);
    assert.equal(oracle.exitCode, 1);
    assert.deepEqual(oracle.stdout, latin1('before'));
    assert.deepEqual(oracle.stderr, latin1('BASIC line 2: graphics host rejected request\n'));
});
