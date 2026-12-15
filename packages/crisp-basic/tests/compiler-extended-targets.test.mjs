// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {setTimeout as delay} from 'node:timers/promises';
import {compileSource} from '../src/compiler/index.mjs';
import {compilerPlatform} from '../src/compiler/platform.mjs';
import {isEmscriptenCommand, resolveToolCommand} from '../src/toolchain-command.mjs';
import {extendedCompilerPlatform} from '../src/compiler/extended-platforms.mjs';
import {buildExtendedCompiledC, listExtendedCompilerTargets, resolveExtendedCompilerTarget, verifyCompiledWasm} from '../src/compiler-extended-targets.mjs';
import {runCompiledWasm} from '../src/compiled-wasm.mjs';
import {copyWorkspace, workspaceTransport} from '../src/compiled-wasm-workspace.mjs';
import {createCompiledWasmSession} from '../src/compiled-wasm-session.mjs';

test('cancelling an extended build stops the compiler driver and its subprocesses',
    {skip: process.platform === 'win32', timeout: 8000}, async t => {
        const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-build-cancel-'));
        t.after(() => rm(directory, {recursive: true, force: true}));
        const marker = path.join(directory, 'started'), output = path.join(directory, 'escaped');
        const compiler = path.join(directory, 'fake-compiler'), sourcePath = path.join(directory, 'program.c');
        const worker = `const fs = require('node:fs');
            fs.writeFileSync(${JSON.stringify(marker)}, 'started');
            setTimeout(() => fs.writeFileSync(${JSON.stringify(output)}, 'escaped'), 1100);`;
        await writeFile(compiler, `#!${process.execPath}
const {spawn} = require('node:child_process');
spawn(process.execPath, ['-e', ${JSON.stringify(worker)}], {stdio: 'ignore'});
setInterval(() => {}, 1000);
`, {mode: 0o755});
        await writeFile(sourcePath, 'int main(void) { return 0; }\n');
        const controller = new AbortController();
        const build = buildExtendedCompiledC({target: 'wasm32-wasi', sourcePath, cc: compiler,
            output: path.join(directory, 'program.wasm'), timeoutMs: 5000, signal: controller.signal});
        const cancelled = assert.rejects(build, {code: 'build-cancelled'});
        for (let i = 0; i < 80; ++i) {
            if (await readFile(marker, 'utf8').catch(() => null)) break;
            await delay(25);
        }
        try { assert.equal(await readFile(marker, 'utf8'), 'started'); }
        finally { controller.abort(); }
        await cancelled;
        await delay(1200);
        await assert.rejects(readFile(output), {code: 'ENOENT'});
    });

const wasmCompiler = process.env.WASI_CC || (process.env.WASI_SDK_PATH && path.join(process.env.WASI_SDK_PATH, 'bin', 'clang')) || process.env.EMCC || 'emcc';
const avrCompiler = process.env.AVR_CC || 'avr-gcc';
const wasmAvailable = (() => {
    try {
        const command = resolveToolCommand(wasmCompiler, ['--version']);
        return spawnSync(command.executable, command.args, {timeout: 10000}).status === 0;
    } catch { return false; }
})();
const avrAvailable = spawnSync(avrCompiler, ['-mdouble=64', '-mlong-double=64', '-x', 'c', '-fsyntax-only', '-'],
    {input: '#include <avr/io.h>\n', timeout: 10000}).status === 0;
const wasmOptions = {skip: !wasmAvailable && process.env.CRISPBASIC_REQUIRE_WASM_TOOLCHAIN !== '1' && 'WASI compiler unavailable'};
const avrOptions = {skip: !avrAvailable && process.env.CRISPBASIC_REQUIRE_AVR_TOOLCHAIN !== '1' && 'AVR binary64 compiler unavailable'};

async function workspace(t) {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-extended-'));
    t.after(() => rm(directory, {recursive: true, force: true}));
    return directory;
}

function generated(source, target) {
    return compileSource(source, {target, numericProfile: 'binary64'}).c;
}

test('extended compiler targets expose actual toolchain formats and separate AVR capacity limits', () => {
    assert.deepEqual(listExtendedCompilerTargets().map(entry => entry.id), ['arduino-nano', 'arduino-mega', 'atmega168p', 'wasm32-wasi', 'wasm32-brickwright']);
    assert.equal(resolveExtendedCompilerTarget('nano').mcu, 'atmega328p');
    assert.equal(resolveExtendedCompilerTarget('mega2560').mcu, 'atmega2560');
    assert.equal(resolveExtendedCompilerTarget('WASI').id, 'wasm32-wasi');
    assert.equal(resolveExtendedCompilerTarget('wasm-tools'), null);
    assert.equal(resolveExtendedCompilerTarget('atmega168p').staticRamLimitBytes, 512);
    assert.equal(resolveExtendedCompilerTarget('nano').flashLimitBytes, 30720);
    assert.equal(resolveExtendedCompilerTarget('mega').flashLimitBytes, 253952);
    assert.throws(() => resolveExtendedCompilerTarget('nano').aliases.push('other'), TypeError);
});

test('every extended platform emits its independent binary64 runtime and a specific ABI', () => {
    for (const target of listExtendedCompilerTargets()) {
        const source = generated('PRINT "hello"\nEND\n', target.id);
        assert.match(source, /CB_REAL_BINARY64/);
        assert.doesNotMatch(source, /#include <sys\/time.h>/);
        if (target.mcu) assert.match(source, new RegExp(`__AVR_${target.mcu.replace(/^atmega/, 'ATmega').replace(/p$/, 'P')}__`));
        else assert.match(source, /wasi_snapshot_preview1/);
    }
});

test('Mega maps every admitted header pin to the correct hardware port, bit and register', async t => {
    const directory = await workspace(t), sourcePath = path.join(directory, 'mapping.c'), output = path.join(directory, 'mapping');
    const native = compilerPlatform('native'), shared = native.slice(0, native.indexOf('#include <sys/time.h>'));
    const platform = extendedCompilerPlatform('arduino-mega', {avr: compilerPlatform('arduino-uno').slice(shared.length)});
    const mapping = platform.slice(platform.indexOf('static void cb_platform_pin('), platform.indexOf('static void cb_platform_putchar('));
    const ports = [...'ABCDEFGHJKL'];
    const prelude = '#include <stdint.h>\n#include <stdio.h>\n#include <stdlib.h>\n#include <assert.h>\n' +
        'static void cb_fail_literal(const char *message) { fputs(message,stderr); exit(1); }\n' +
        ports.map(letter => `static volatile uint8_t registers_${letter}[3];\n#define PORT${letter} registers_${letter}[2]\n`).join('');
    await writeFile(sourcePath, prelude + mapping + '\nint main(int argc, char **argv) {\n' +
        'if(argc>1) {cb_platform_pin(atoi(argv[1])); return 0;}\n' +
        'for(int32_t pin=2;pin<=69;++pin) {volatile uint8_t *port=cb_avr_port(pin); char letter=0;\n' +
        'assert(cb_avr_ddr(pin)==port-1);assert(cb_avr_input(pin)==port-2);\n' +
        ports.map(letter => `if(port==&PORT${letter})letter='${letter}';`).join('') +
        'printf("%c:%u\\n",letter,(unsigned)cb_avr_mask(pin));} return 0;}\n');
    const built = spawnSync(process.env.CC || 'gcc', ['-std=c99', sourcePath, '-o', output], {encoding: 'utf8', timeout: 10000});
    assert.equal(built.status, 0, built.stderr);
    const run = spawnSync(output, [], {encoding: 'utf8', timeout: 10000});
    assert.equal(run.status, 0, run.stderr);
    const expectedBits = 'E4 E5 G5 E3 H3 H4 H5 H6 B4 B5 B6 B7 J1 J0 H1 H0 D3 D2 D1 D0 ' +
        'A0 A1 A2 A3 A4 A5 A6 A7 C7 C6 C5 C4 C3 C2 C1 C0 D7 G2 G1 G0 ' +
        'L7 L6 L5 L4 L3 L2 L1 L0 B3 B2 B1 B0 F0 F1 F2 F3 F4 F5 F6 F7 K0 K1 K2 K3 K4 K5 K6 K7';
    assert.deepEqual(run.stdout.trim().split('\n'), expectedBits.split(' ').map(pin => `${pin[0]}:${2 ** Number(pin[1])}`));
    for (const pin of [-1, 0, 1, 70]) assert.equal(spawnSync(output, [String(pin)], {timeout: 10000}).status, 1);
});

test('AVR power support follows the operations emitted for BASIC expressions, arrays and DATA', () => {
    for (const source of ['PRINT 9^0.5', 'n=3:n^=2', 'DIM a%(1):a%()=2:a%()^=3',
        'DATA 2^3\nREAD n\nPRINT n', 'PRINT FNp(2)\nEND\nDEF FNp(n)=n^2']) {
        assert.match(generated(source + '\n', 'arduino-nano'), /^#define CB_PROGRAM_USES_POWER 1$/m, source);
    }
    assert.doesNotMatch(generated('REM ^ is text\nPRINT "^"\nEND\n', 'arduino-nano'),
        /^#define CB_PROGRAM_USES_POWER 1$/m);
});

test('the array-assignment firmware fits the Nano application flash region', avrOptions, async t => {
    assert.equal(avrAvailable, true, 'An AVR GCC and avr-libc binary64 toolchain is required');
    const directory = await workspace(t), sourcePath = path.join(directory, 'arrays.c');
    const source = await readFile(new URL('../examples/compiler/arrays.bas', import.meta.url), 'utf8');
    await writeFile(sourcePath, generated(source, 'arduino-nano'));
    const result = await buildExtendedCompiledC({sourcePath, target: 'arduino-nano',
        output: path.join(directory, 'arrays.hex'), cc: avrCompiler});
    assert.equal(result.resources.flashLimitBytes, 30720);
    assert.ok(result.resources.flashBytes <= result.resources.flashLimitBytes);
});

for (const target of ['arduino-nano', 'arduino-mega', 'atmega168p']) {
    test(`real binary64 firmware builds for ${target} with bounded resources`, avrOptions, async t => {
        assert.equal(avrAvailable, true, 'An AVR GCC and avr-libc binary64 toolchain is required');
        const directory = await workspace(t), sourcePath = path.join(directory, 'program.c');
        await writeFile(sourcePath, generated('PRINT "CrispBASIC"\nPRINT ;1.25\nEND\n', target));
        const result = await buildExtendedCompiledC({sourcePath, target, output: path.join(directory, 'program.hex'), cc: avrCompiler});
        assert.equal(result.validation.status, 'build-only');
        assert.equal(result.validation.hardware, 'not-run');
        assert.deepEqual(result.artifacts.map(item => item.format), ['ihex', 'elf']);
        assert.ok(result.resources.flashBytes <= result.resources.flashLimitBytes);
        assert.ok(result.resources.staticRamBytes <= result.resources.staticRamLimitBytes);
        assert.ok((await readFile(result.artifacts[1].path)).readUInt16LE(18) === 83);
    });
}

test('debugLines adds a DWARF line table to the Nano ELF and leaves the HEX unchanged', avrOptions, async t => {
    const directory = await workspace(t), sourcePath = path.join(directory, 'program.c');
    await writeFile(sourcePath, generated('PRINT "CrispBASIC"\nEND\n', 'arduino-nano'));
    const plain = await buildExtendedCompiledC({sourcePath, target: 'arduino-nano', cc: avrCompiler,
        output: path.join(directory, 'plain', 'program.hex')});
    const lined = await buildExtendedCompiledC({sourcePath, target: 'arduino-nano', cc: avrCompiler, debugLines: true,
        output: path.join(directory, 'lined', 'program.hex')});
    assert.deepEqual(await readFile(lined.artifacts[0].path), await readFile(plain.artifacts[0].path));
    // avr-libc's own objects bring line rows; only debugLines brings rows for program.c.
    const objdump = process.env.AVR_OBJDUMP || 'avr-objdump';
    const programRows = elf => {
        const run = spawnSync(objdump, ['--dwarf=decodedline', elf], {encoding: 'utf8', maxBuffer: 64 * 1024 * 1024});
        assert.equal(run.status, 0, run.stderr);
        return run.stdout.split('\n').filter(line => /^program\.c\s+\d+\s+0x/.test(line)).length;
    };
    assert.ok(programRows(lined.artifacts[1].path) > 0);
    assert.equal(programRows(plain.artifacts[1].path), 0);
});

test('ATmega168P rejects an oversized real ELF before replacing an existing HEX', avrOptions, async t => {
    assert.equal(avrAvailable, true, 'An AVR binary64 toolchain is required');
    const directory = await workspace(t), sourcePath = path.join(directory, 'program.c'), output = path.join(directory, 'program.hex');
    await writeFile(sourcePath, 'volatile unsigned char retained[700]; int main(void) { retained[0] = 42; return retained[699]; }\n');
    await writeFile(output, 'previous firmware');
    await assert.rejects(buildExtendedCompiledC({sourcePath, target: 'atmega168p', output, cc: avrCompiler}), error => error.code === 'board-capacity');
    assert.equal(await readFile(output, 'utf8'), 'previous firmware');
});

test('interactive WASM reserves room for nested BASIC calls and respects a supplied stack', wasmOptions, async t => {
    const directory = await workspace(t), sourcePath = path.join(directory, 'program.c');
    const target = 'wasm32-brickwright';
    await writeFile(sourcePath, generated('PRINT GET\nEND\n', target));
    for (const [stackBytes, expected] of [[undefined, 1048576], [131072, 131072]]) {
        const output = path.join(directory, expected + '.wasm');
        const built = await buildExtendedCompiledC({sourcePath, target, output, cc: wasmCompiler, stackBytes});
        assert.equal(built.resources.stackBytes, expected);
        assert.equal(built.resources.linearMemoryBytes, 16 * 1024 * 1024);
        assert.ok(built.commands[0].args.some(arg => arg.endsWith('STACK_SIZE=' + expected) ||
            arg.endsWith('stack-size=' + expected)));
    }
});

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    test(`real ${target} command executes independent BASIC string, number and control flow`, wasmOptions, async t => {
        assert.equal(wasmAvailable, true, 'A WASI compiler is required');
        const directory = await workspace(t), sourcePath = path.join(directory, 'program.c'), output = path.join(directory, 'program.wasm');
        await writeFile(sourcePath, generated('FOR i%=1 TO 3\nPRINT ;i%;\nNEXT\nPRINT " done"\nPRINT ;1.25\nPRINT LEFT$("abcdef",3)\nEND\n', target));
        const result = await buildExtendedCompiledC({sourcePath, target, output, cc: wasmCompiler});
        assert.equal(result.validation.status, 'build-only');
        assert.equal(result.artifacts[0].format, 'wasm');
        assert.equal(result.resources.memoryGrowth, false);
        assert.equal(result.resources.stackBytes, 65536);
        assert.ok(!result.commands[0].args.includes('-fwasm-exceptions'));
        assert.ok(!result.commands[0].args.includes('-sSUPPORT_LONGJMP=wasm'));
        assert.ok(!result.commands[0].args.includes('-lsetjmp'));
        const run = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'tests/fixtures/compiler-wasm-runner.mjs', output],
            {encoding: 'utf8', timeout: 10000});
        assert.equal(run.status, 0, run.stderr);
        assert.equal(run.stdout, '123 done\r\n1.25\r\nabc\r\n');
        const report = JSON.parse(run.stderr.trim());
        assert.equal(report.status, 0);
        assert.equal(report.memoryBytes, 16 * 1024 * 1024);
        assert.deepEqual(report.events, []);
    });

    test(`real ${target} command handles BASIC ON ERROR with standalone Wasm`, wasmOptions, async t => {
        assert.equal(wasmAvailable, true, 'A WASI compiler is required');
        const directory = await workspace(t), sourcePath = path.join(directory, 'program.c'), output = path.join(directory, 'program.wasm');
        const source = [
            '10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END',
            '15 PROCcheck',
            '20 DIM a%("bad")',
            '100 END',
            '110 DEF PROCcheck',
            '120 ON ERROR LOCAL PRINT ;ERR;":";ERL;":";REPORT$:ENDPROC',
            '130 DIM b%("bad")',
            '140 ENDPROC'
        ].join('\n') + '\n';
        await writeFile(sourcePath, generated(source, target));
        const result = await buildExtendedCompiledC({sourcePath, target, output, cc: wasmCompiler});
        const required = isEmscriptenCommand(wasmCompiler)
            ? ['-fwasm-exceptions', '-sSUPPORT_LONGJMP=wasm']
            : ['-mllvm', '-wasm-enable-sjlj', '-mexception-handling', '-lsetjmp'];
        for (const flag of required) assert.ok(result.commands[0].args.includes(flag), flag);
        assert.deepEqual([...new Set(result.abi.imports.map(item => item.module))], ['wasi_snapshot_preview1']);
        const run = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'tests/fixtures/compiler-wasm-runner.mjs', output],
            {encoding: 'utf8', timeout: 10000});
        assert.equal(run.status, 0, run.stderr);
        assert.equal(JSON.parse(run.stderr).status, 0);
        assert.equal(run.stdout, '6:130:Type mismatch\r\n6:20:Type mismatch\r\n');
        const application = await readFile(output);
        const session = createCompiledWasmSession({timeoutMs: 10000});
        t.after(() => session.dispose());
        for (let boot = 0; boot < 2; ++boot) {
            for (const result of [await runCompiledWasm(application), await session.run(application)]) {
                assert.equal(result.exitCode, 0);
                assert.equal(result.text, '6:130:Type mismatch\r\n6:20:Type mismatch\r\n');
                assert.deepEqual([...result.stderr], []);
                assert.equal(result.memoryBytes, 16 * 1024 * 1024);
            }
            assert.equal(session.state, 'idle');
        }
    });
}

test('Brickwright WASM uses independent typed host callbacks and refuses missing hosts', wasmOptions, async t => {
    assert.equal(wasmAvailable, true, 'A WASI compiler is required');
    const directory = await workspace(t), sourcePath = path.join(directory, 'program.c'), output = path.join(directory, 'program.wasm');
    await writeFile(sourcePath, generated('PROCpinMode(13,"output")\nPROCdigitalWrite(13,1)\nPROCdelay(25)\nPROCdigitalToggle(13)\nPRINT ;FNdigitalRead(13);":";FNmillis\nEND\n', 'wasm32-brickwright'));
    const built = await buildExtendedCompiledC({sourcePath, target: 'wasm32-brickwright', output, cc: wasmCompiler});
    assert.deepEqual(built.abi.imports.filter(item => item.module === 'crispbasic').map(item => item.name).sort(),
        ['pin_mode', 'digital_write', 'delay', 'digital_toggle', 'digital_read', 'millis'].sort());
    const run = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'tests/fixtures/compiler-wasm-runner.mjs', output], {encoding: 'utf8', timeout: 10000});
    assert.equal(run.status, 0, run.stderr);
    assert.equal(run.stdout, '0:25\r\n');
    assert.deepEqual(JSON.parse(run.stderr).events, [['pin_mode', 13, 1], ['digital_write', 13, 1], ['delay', 25], ['digital_toggle', 13], ['digital_read', 13], ['millis']]);
    const missing = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'tests/fixtures/compiler-wasm-runner.mjs', output, 'missing'], {encoding: 'utf8', timeout: 10000});
    assert.notEqual(missing.status, 0);
    assert.match(missing.stderr, /Import|LinkError/);
});

test('WASI console GPIO reports an execution failure instead of simulated hardware', wasmOptions, async t => {
    assert.equal(wasmAvailable, true, 'A WASI compiler is required');
    const directory = await workspace(t), sourcePath = path.join(directory, 'program.c'), output = path.join(directory, 'program.wasm');
    await writeFile(sourcePath, generated('PROCpinMode(13,"output")\nEND\n', 'wasm32-wasi'));
    await buildExtendedCompiledC({sourcePath, target: 'wasm32-wasi', output, cc: wasmCompiler});
    const run = spawnSync(process.execPath, ['--disable-warning=ExperimentalWarning', 'tests/fixtures/compiler-wasm-runner.mjs', output], {encoding: 'utf8', timeout: 10000});
    assert.equal(run.status, 1);
    assert.match(run.stderr, /GPIO requires the wasm32-brickwright target/);
});

test('unexpected WASM imports and invalid memory bounds cannot replace an existing artifact', wasmOptions, async t => {
    assert.equal(wasmAvailable, true, 'A WASI compiler is required');
    const directory = await workspace(t), sourcePath = path.join(directory, 'program.c'), output = path.join(directory, 'program.wasm');
    await writeFile(sourcePath, 'extern int surprise(void); int main(void) { return surprise(); }\n');
    await writeFile(output, 'previous wasm');
    await assert.rejects(buildExtendedCompiledC({sourcePath, target: 'wasm32-wasi', output, cc: wasmCompiler}),
        error => error.code === 'invalid-artifact' && /surprise/.test(error.message));
    assert.equal(await readFile(output, 'utf8'), 'previous wasm');
    await assert.rejects(buildExtendedCompiledC({sourcePath, target: 'wasm32-wasi', output, cc: wasmCompiler, memoryBytes: 123}), /memory must/);
    assert.throws(() => verifyCompiledWasm(Buffer.from('not wasm'), 'wasm32-wasi'), WebAssembly.CompileError);
});

test('AVR companion artifacts cannot overwrite the generated source even with a caller build directory', async t => {
    const directory = await workspace(t), sourcePath = path.join(directory, 'program.elf');
    await writeFile(sourcePath, 'int main(void) { return 0; }\n');
    await assert.rejects(buildExtendedCompiledC({sourcePath, target: 'arduino-mega', output: path.join(directory, 'program.hex'), buildDirectory: directory}), /must not replace/);
    assert.equal(await readFile(sourcePath, 'utf8'), 'int main(void) { return 0; }\n');
});

for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
    test(`managed ${target} files persist between isolated worker runs`, wasmOptions, async t => {
        assert.equal(wasmAvailable, true, 'A WASI compiler is required');
        const directory = await workspace(t), sourcePath = path.join(directory, 'files.c'), output = path.join(directory, 'files.wasm');
        const source = `f%=OPENUP("docs/data.bin")
IF f%=0 THEN f%=OPENOUT("docs/data.bin")
PRINT ;EXT#f%
IF EXT#f%=0 THEN BPUT#f%,65:BPUT#f%,66
PTR#f%=1
PRINT ;BGET#f%
PTR#f%=3
BPUT#f%,67
CLOSE#f%
PRINT ;OPENIN("../data.bin");":";OPENOUT("/absolute.bin")
END
`;
        await writeFile(sourcePath, compileSource(source, {target, allowFileIO: true}).c);
        await buildExtendedCompiledC({sourcePath, target, output, cc: wasmCompiler});
        const application = await readFile(output);
        await assert.rejects(runCompiledWasm(application), {code: 'missing-workspace'});
        await assert.rejects(runCompiledWasm(application, {workspace: {'../data.bin': new Uint8Array()}}),
            {code: 'invalid-workspace'});
        const input = {};
        const first = await runCompiledWasm(application, {workspace: input});
        assert.equal(first.exitCode, 0, first.text);
        assert.equal(first.text, '0\r\n66\r\n0:0\r\n');
        assert.deepEqual(input, {});
        assert.deepEqual(first.workspace, {'docs/data.bin': Uint8Array.of(65, 66, 0, 67)});
        const session = createCompiledWasmSession({timeoutMs: 10000});
        t.after(() => session.dispose());
        const second = await session.run(application, {workspace: first.workspace});
        assert.equal(second.exitCode, 0, second.text);
        assert.equal(second.text, '4\r\n66\r\n0:0\r\n');
        assert.deepEqual(second.workspace, first.workspace);
    });

    test(`managed ${target} directory listings spool their wrapped bytes`, wasmOptions, async t => {
        const directory = await workspace(t), sourcePath = path.join(directory, 'directory.c'), output = path.join(directory, 'directory.wasm');
        const source = `WIDTH 20
*SPOOL "/tmp/list.txt"
cmd$="dir ""/workspace/*.*"""
OSCLI cmd$
*SPOOL
f%=OPENIN("/tmp/list.txt")
g%=OPENOUT("directory.txt")
WHILE NOT EOF#f%
BPUT#g%,BGET#f%
ENDWHILE
CLOSE #0
*SPOOLON "directory.txt"
*DIR "/workspace/docs/*.BBC"
*SPOOL
PRINT ;COUNT
ON ERROR PRINT ;ERR : END
*SPOOL "/tmp/../escape.txt"
END
`;
        const {c, metadata} = compileSource(source, {target, allowFileIO: true});
        assert.equal(metadata.graphicsHostABI, undefined);
        await writeFile(sourcePath, c);
        await buildExtendedCompiledC({sourcePath, target, output, cc: wasmCompiler});
        const input = {
            'demo.bbc': Uint8Array.of(1),
            'docs/hello.bbc': Uint8Array.of(2),
            'docs/help.txt': Uint8Array.of(3)
        };
        const result = await runCompiledWasm(await readFile(output), {workspace: input});
        const listing = [
            'Directory of /worksp', 'ace/*.*',
            '  .                 ', '  ..                ',
            '  demo.bbc          ', '  docs              ', '', ''
        ].join('\r\n');
        const nested = ['Directory of /worksp', 'ace/docs/*.BBC', '  hello.bbc         ', '', ''].join('\r\n');
        assert.equal(result.exitCode, 0, Buffer.from(result.stderr).toString());
        assert.equal(result.text, listing + nested + '0\r\n189\r\n');
        assert.deepEqual(result.workspace, {...input, 'directory.txt': Uint8Array.from(Buffer.from(listing + nested))});
    });
}

test('workspace capacity is available to file data across files', () => {
    const mib = 1024 * 1024;
    const initial = {'first.bin': new Uint8Array(6 * mib)};
    const names = [Buffer.from('first.bin'), Buffer.from('second.bin')];
    const {request, snapshot} = workspaceTransport(copyWorkspace(initial),
        (pointer, length) => pointer < 2 ? names[pointer].subarray(0, length) : Uint8Array.of(42));
    const first = request(0, 2, 0, names[0].length);
    assert.ok(first > 0);
    assert.equal(request(4, first, 7 * mib - 1, 0), 0);
    assert.equal(request(3, first, 2, 1), 1);
    const second = request(0, 1, 1, names[1].length);
    assert.ok(second > 0);
    assert.equal(request(4, second, 9 * mib - 1, 0), 0);
    assert.equal(request(3, second, 2, 1), 1);
    assert.equal(request(3, second, 2, 1), -1);
    const files = snapshot();
    assert.equal(files['first.bin'].length, 7 * mib);
    assert.equal(files['second.bin'].length, 9 * mib);
    assert.equal(files['first.bin'].at(-1), 42);
    assert.equal(files['second.bin'].at(-1), 42);
    assert.equal(initial['first.bin'].length, 6 * mib);
});
