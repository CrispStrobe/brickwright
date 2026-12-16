// SPDX-License-Identifier: BSD-3-Clause
// P20-C5: CHAIN/RUN name$ (graphics ABI revision 5, operation 80), *RUN and
// PTR()/^ of the host strings. Route refusals, the operation shape and real
// C programs against an independent fake renderer that decodes operation 80
// itself. The real renderer is exercised by
// tests/compiled-native-sdl-chain.test.mjs.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtemp, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {runCompiledNativeGraphics} from '../src/compiled-native-graphics-host.mjs';
import {graphicsOperation, graphicsOperationRevision, GRAPHICS_OPERATIONS} from '../src/graphics-protocol.mjs';

const graphics = {target: 'native', allowNativeGraphics: true, allowFileIO: true};
const refusal = (source, options, code, line, column, message) => assert.throws(
    () => compileSource(source, {filename: 'c.bas', ...options}),
    error => {
        assert.ok(error instanceof CompileError, String(error));
        assert.equal(error.code, code, error.message);
        assert.equal(error.line, line, error.message);
        assert.equal(error.column, column, error.message);
        if (message) assert.match(error.message, message);
        return true;
    });

test('operation 80 is a revision-5 byte operation with one result', () => {
    assert.equal(GRAPHICS_OPERATIONS.CHAIN, 80);
    assert.deepEqual(graphicsOperation(80), {argumentsCount: null, resultsCount: 1, argumentType: 'bytes', maxArguments: 65536});
    assert.equal(graphicsOperationRevision(80), 5);
});

test('the operation after CHAIN is a revision-19 web metric scope', () => {
    assert.equal(GRAPHICS_OPERATIONS.VDU_METRIC_SCOPE, 81);
    assert.deepEqual(graphicsOperation(81), {argumentsCount: 2, resultsCount: 1});
    assert.equal(graphicsOperationRevision(81), 19);
    const beyondLastOperation = Math.max(...Object.values(GRAPHICS_OPERATIONS)) + 1;
    assert.throws(() => graphicsOperation(beyondLastOperation), RangeError);
});

test('CHAIN and RUN name$ need an SDL host; bare RUN stays refused', () => {
    refusal('PRINT 1\nCHAIN "x"\n', {target: 'native'}, 'unsupported-chain', 2, 1, /needs the native graphics pipe/);
    refusal('CHAIN "x"\n', {target: 'native', allowFileIO: true}, 'unsupported-chain', 1, 1, /needs the native graphics pipe/);
    refusal('CHAIN "x"\n', {target: 'wasm32-wasi', assembler: 'nmos6502'}, 'unsupported-chain', 1, 1, /does not carry guest assembly state/);
    refusal('RUN\n', graphics, 'forbidden-feature', 1, 1, /RUN restarts the program/);
    refusal('IF X% RUN ELSE PRINT\n', graphics, 'forbidden-feature', 1, 7, /RUN restarts/);
    assert.deepEqual(graphicsOperation(66), graphicsOperation(80));
    assert.equal(graphicsOperationRevision(66), 11);
    for (const source of ['CHAIN "x"\n', 'RUN "x"+".bbc"\n', 'a$="x":CHAIN a$\n']) {
        assert.match(compileSource(source, graphics).c, /cb_chain\(/);
        for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
            const {c, metadata} = compileSource(source, {target});
            assert.equal(metadata.graphicsRevision, 11);
            assert.match(c, /cb_platform_graphics_request\(66,/);
        }
    }
});

test('native models all host string slots and WASM models the directory slot', () => {
    const c = compileSource('$PTR(@dir$) = "x" : !(^@dir$+4) = 1\nPRINT @dir$\n', graphics).c;
    assert.match(c, /#define CB_HAS_SYSSTR 1/);
    assert.match(c, /cb_sysstr_ptr\(2\)/);
    assert.match(c, /cb_sysstr_address\(2\)/);
    refusal('PRINT PTR(@dir$)\n', {target: 'native', numericProfile: 'binary64'}, 'unsupported-memory-profile', 1, 7, /PTR\(\) needs hosted memory profile 1/);
    refusal('PRINT ^@lib$\n', {target: 'wasm32-wasi'}, 'unsupported-memory-profile', 1, 7, /address-of \^ needs/);
    refusal('PRINT PTR(@vdu%)\n', graphics, 'unsupported-system-variable', 1, 11, /PTR of system variable @vdu%/);
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const {metadata, c} = compileSource('$PTR(@dir$)="x" : !(^@dir$+4)=1 : PRINT @dir$\n', {target});
        assert.equal(metadata.memoryProfile, 2);
        assert.equal(metadata.graphicsRevision, 5);
        assert.match(c, /cb_wasm_directory_address\(1\)/);
        assert.match(c, /cb_wasm_directory_address\(0\)/);
        assert.match(c, /cb_wasm_directory_ready\) return cb_wasm_directory_value\(\)/);
        assert.doesNotMatch(c, /#define CB_HAS_SYSSTR|#define CB_HAS_RAW_MEMORY/);
    }
});

// ---------------------------------------------------------------------------
// Execution against an independent fake renderer.

const posix = {skip: process.platform === 'win32' && 'Native graphics pipes require POSIX'};
const cc = process.env.CC || (process.platform === 'darwin' ? 'cc' : 'gcc');
const sanitize = process.env.CRISP_BASIC_SANITIZE === '1' ? ['-fsanitize=address,undefined', '-fno-sanitize-recover=all', '-g'] : [];
const libraries = {'@lib$/liba.bbc': {filename: 'lib/liba.bbc', source: 'DEF FNa(x) = x * 2\n', sha256: 'a'.repeat(64)}};
async function build(t, source) {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-chain-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    const cPath = path.join(dir, 'program.c'), exe = path.join(dir, 'program');
    await writeFile(cPath, compileSource(source, {filename: 'chain.bas', libraries, ...graphics}).c);
    execFileSync(cc, ['-std=c99', '-pedantic-errors', '-O1', ...sanitize, cPath, '-lm', '-o', exe], {stdio: 'pipe'});
    return {exe, dir};
}
// Decoding written separately from the runtime that encodes it.
function decodeChain(bytes) {
    const b = Buffer.from(bytes);
    let at = 0;
    const u32 = () => { const v = b.readUInt32LE(at); at += 4; return v; };
    const i32 = () => { const v = b.readInt32LE(at); at += 4; return v; };
    const flags = u32(), himem = u32(), statics = Array.from({length: 27}, i32), err = i32();
    const reportLength = u32(), report = b.subarray(at, at + reportLength).toString('latin1');
    at += reportLength;
    const mask = b[at++], slots = {};
    for (let s = 1; s <= 5; s++) if (mask & (1 << (s - 1))) {
        const length = i32();
        slots[s] = {length, bytes: Buffer.from(b.subarray(at, at + 256))};
        at += 256;
    }
    return {flags, himem, statics, err, report, slots, name: b.subarray(at).toString('latin1')};
}
const hostTexts = {0: '', 1: '/lib/', 3: '/usr/', 4: '/tmp/', 6: Buffer.from([2, 0x40, 0, 0]).toString('latin1')};
function renderer({chainReply = () => 0, errorText = ''} = {}) {
    const trace = [];
    return {trace, provider: {request(operation, args) {
        trace.push(operation === 80 ? {operation, chain: decodeChain(args)} : {operation});
        if (operation === 21) return [];
        if (operation === 41) {
            const text = Buffer.from(args[0] === 0 ? errorText : hostTexts[args[0]] ?? '', 'latin1'), out = [text.length, 0, 0];
            for (let j = 0; j < 8 && args[1] + j < text.length; j++) out[1 + (j >> 2)] |= text[args[1] + j] << (8 * (j & 3));
            return out;
        }
        if (operation === 80) return [chainReply(trace.at(-1).chain)];
        return [0];
    }}};
}
async function run(t, source, fake) {
    const {exe, dir} = await build(t, source);
    const result = await runCompiledNativeGraphics(exe, {provider: fake.provider, timeoutMs: 20000, cwd: dir});
    return {...result, dir, text: result.stdout.toString('latin1'), error: result.stderr.toString('latin1')};
}

test('CHAIN sends the state the reference keeps and ends the program', posix, async t => {
    const fake = renderer();
    const result = await run(t, [
        'A%=5:Z%=-7:@%=&20209:B%=1',
        'HIMEM = PAGE + &1000000',
        'd$="/some/where/":$PTR(@dir$)=d$:!(^@dir$+4)=LEN(d$)',
        'ON ERROR LOCAL IF FALSE THEN', 'ERROR 206, "Bad directory"', 'ELSE', 'RESTORE ERROR',
        'CHAIN "next"+CHR$13+"tail"', 'ENDIF', 'PRINT "not reached"', ''].join('\n'), fake);
    assert.equal(result.exitCode, 0, result.error);
    assert.equal(result.text, '');
    const chains = fake.trace.filter(r => r.operation === 80);
    assert.equal(chains.length, 1);
    // Nothing follows an accepted CHAIN; the directory hand-over precedes it.
    assert.equal(fake.trace.at(-1).operation, 80);
    assert.equal(fake.trace.at(-2).operation, 42);
    const chain = chains[0].chain;
    assert.equal(chain.flags, 1);
    assert.equal(chain.himem, 0x1000000);
    assert.equal(chain.statics[0], 0x20209);
    assert.equal(chain.statics[1], 5);
    assert.equal(chain.statics[2], 1);
    assert.equal(chain.statics[26], -7);
    assert.equal(chain.statics.slice(3, 26).every(v => v === 0), true);
    assert.equal(chain.err, 206);
    assert.equal(chain.report, 'Bad directory');
    // The model is active: all five slots, with $'s CR after the new bytes.
    assert.deepEqual(Object.keys(chain.slots), ['1', '2', '3', '4', '5']);
    assert.equal(chain.slots[2].length, 12);
    assert.equal(chain.slots[2].bytes.subarray(0, 13).toString('latin1'), '/some/where/\r');
    assert.equal(chain.slots[1].bytes.subarray(0, 6).toString('latin1'), '/lib/\0');
    assert.equal(chain.slots[5].length, 0);
    assert.equal(chain.name, 'next\rtail');
});

test('without the string model only @dir$ and @cmd$ cross; defaults send no HIMEM', posix, async t => {
    const fake = renderer();
    const result = await run(t, 'CHAIN "x"\n', fake);
    assert.equal(result.exitCode, 0, result.error);
    const chain = fake.trace.find(r => r.operation === 80).chain;
    assert.equal(chain.flags, 0);
    assert.equal(chain.statics[0], 0x90A);
    assert.equal(chain.err, 0);
    assert.deepEqual(Object.keys(chain.slots), ['2', '5']);
    // @dir$ is the executable's directory (bbccon.c start-up), NUL after it.
    const dir = chain.slots[2].bytes.toString('latin1', 0, chain.slots[2].length);
    assert.ok(dir.endsWith(path.basename(result.dir) + '/'), dir);
    assert.equal(chain.slots[2].bytes[chain.slots[2].length], 0);
    assert.equal(chain.slots[5].length, 0);
});

test('a CHAIN error from the renderer is a trappable BASIC error', posix, async t => {
    const fake = renderer({chainReply: () => 214, errorText: 'File or path not found'});
    const result = await run(t, 'ON ERROR PRINT ERR;" ";REPORT$:END\nCHAIN "nosuch"\nPRINT "no"\n', fake);
    assert.equal(result.exitCode, 0, result.error);
    assert.equal(result.text, '       214 File or path not found\r\n');
    const numeric = await run(t, 'ON ERROR PRINT ERR:END\nCHAIN 5\n', renderer());
    assert.equal(numeric.text, '         6\r\n');
});

test('state that cannot cross into the renderer is refused at run time', posix, async t => {
    const open = await run(t, 'F%=OPENOUT "f"\nCHAIN "x"\n', renderer());
    assert.equal(open.exitCode, 1);
    assert.match(open.error, /^BASIC line 2: CHAIN with a file open/);
    const moved = await run(t, '!^@dir$ = !^@lib$\nCHAIN "x"\n', renderer());
    assert.equal(moved.exitCode, 1);
    assert.match(moved.error, /CHAIN after a host string descriptor was pointed outside its reference slot/);
    const spill = await run(t, '$PTR(@dir$) = STRING$(300, "x")\n', renderer());
    assert.equal(spill.exitCode, 0, spill.error);
    const past = await run(t, '$(PTR(@cmd$)+200) = STRING$(60, "x")\n', renderer());
    assert.equal(past.exitCode, 1);
    assert.match(past.error, /unsupported-memory-access: the access crosses the end of its memory region/);
    // Libraries survive CHAIN in the reference while HIMEM stays at or below
    // their base; TouchIDE raises HIMEM first to discard them.
    const kept = await run(t, 'INSTALL @lib$+"liba"\nPRINT FNa(1)\nCHAIN "x"\n', renderer());
    assert.equal(kept.exitCode, 1);
    assert.match(kept.error, /^BASIC line 3: CHAIN with libraries still INSTALLed/);
    const fake = renderer();
    const discarded = await run(t, 'INSTALL @lib$+"liba"\nPRINT FNa(1)\nHIMEM = HIMEM + 4\nCHAIN "x"\n', fake);
    assert.equal(discarded.exitCode, 0, discarded.error);
    assert.equal(discarded.text, '         2\r\n');
    assert.equal(fake.trace.filter(r => r.operation === 80).length, 1);
});
