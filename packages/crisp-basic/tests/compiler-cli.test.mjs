import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdtemp, readFile, readdir, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import test from 'node:test';
const cli = fileURLToPath(new URL('../bin/crispbasic.mjs', import.meta.url));
function run(args, cwd) {
    return spawnSync(process.execPath, [cli, 'compile', ...args], {cwd, encoding: 'utf8', timeout: 30000});
}
async function workspace(t, source = 'PRINT "compiled"\nEND\n') {
    const dir = await mkdtemp(join(tmpdir(), 'crisp-compile-cli-'));
    t.after(() => rm(dir, {recursive: true, force: true}));
    await writeFile(join(dir, 'program.bas'), source);
    return dir;
}

test('compile CLI emits self-contained C99 and gcc executable with a truthful build receipt', async (t) => {
    const dir = await workspace(t);
    const result = run(['program.bas', '--json'], dir);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const receipt = JSON.parse(result.stdout);
    assert.equal(receipt.status, 'built');
    assert.equal(receipt.target, 'native');
    assert.equal(receipt.metadata.interpreterEmbedded, false);
    assert.equal(receipt.validation.status, 'build-only');
    assert.equal(receipt.validation.simulator, 'not-run');
    const executable = spawnSync(join(dir, 'program'), [], {encoding: 'buffer', timeout: 5000});
    assert.ifError(executable.error);
    assert.equal(executable.status, 0);
    assert.equal(executable.stdout.toString('latin1'), 'compiled\r\n');
    assert.equal(receipt.artifacts[0].sha256.length, 64);
    assert.match(await readFile(join(dir, 'program.c'), 'utf8'), /int main\(/);
});

test('emit-c needs no toolchain and retains the requested target platform', async (t) => {
    const dir = await workspace(t, 'PROCpinMode(13,"output")\nPROCdigitalWrite(13,1)\nEND\n');
    const result = run(
        ['program.bas', '--target', 'uno', '--emit-c', '--cc', '/missing/compiler', '--json'],
        dir
    );
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const receipt = JSON.parse(result.stdout);
    assert.equal(receipt.status, 'emitted');
    assert.equal(receipt.target, 'arduino-uno');
    assert.equal(receipt.validation.status, 'not-run');
    assert.match(await readFile(join(dir, 'program.c'), 'utf8'), /avr\/io.h/);
    assert.deepEqual((await readdir(dir)).sort(), ['program.bas', 'program.c']);
});

test('compile --debug records the protocol only for opted-in compilations', async t => {
    const dir = await workspace(t);
    for (const flags of [[], ['--debug']]) {
        const result = run(['program.bas', '--emit-c', '--json', ...flags], dir);
        assert.equal(result.status, 0, result.stderr || result.stdout);
        assert.equal(JSON.parse(result.stdout).metadata.debugProtocol, flags.length ? 1 : undefined);
    }
    assert.notEqual(run(['--list-targets', '--debug'], dir).status, 0);
});

const fileByteSource = 'f%=OPENOUT("data.bin")\n' +
    'BPUT#f%,0:BPUT#f%,255:BPUT#f%,"line";\nCLOSE#f%\n' +
    'f%=OPENIN("data.bin")\n' +
    'PRINT ;BGET#f%;":";BGET#f%;":";GET$#f%;":";PTR#f%;":";EXT#f%;":";EOF#f%\n' +
    'CLOSE#f%\nEND\n';

for (const numericProfile of ['native-bbcsdl', 'binary64']) {
    test(`compile CLI opts into native file byte streams with ${numericProfile}`, async t => {
        const dir = await workspace(t, fileByteSource);
        const executableName = process.platform === 'win32' ? 'program.exe' : 'program';
        const result = run(['program.bas', '--allow-file-io', '--numeric-profile', numericProfile, '--json'], dir);
        assert.equal(result.status, 0, result.stderr || result.stdout);
        const receipt = JSON.parse(result.stdout);
        assert.equal(receipt.status, 'built');
        assert.equal(receipt.target, 'native');
        assert.equal(receipt.metadata.numericProfile, numericProfile);
        assert.equal(receipt.metadata.interpreterEmbedded, false);
        assert.equal(receipt.validation.status, 'build-only');
        assert.deepEqual((await readdir(dir)).sort(), [executableName, 'program.bas', 'program.c'].sort(),
            'compilation must not execute the BASIC file writes');
        const output = spawnSync(join(dir, executableName), [], {cwd: dir, encoding: 'buffer', timeout: 5000});
        assert.ifError(output.error);
        assert.equal(output.status, 0, output.stderr.toString());
        assert.deepEqual(output.stdout, Buffer.from('0:255:line:6:6:-1\r\n'));
        assert.equal(output.stderr.length, 0);
        assert.deepEqual(await readFile(join(dir, 'data.bin')), Buffer.from([0, 255, 108, 105, 110, 101]));
    });
}

test('native file-I/O emit-c accepts the host alias without invoking a toolchain', async t => {
    const dir = await workspace(t, fileByteSource);
    const result = run(['program.bas', '--target', 'host', '--allow-file-io', '--emit-c',
        '--cc', join(dir, 'missing-compiler'), '--json'], dir);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const receipt = JSON.parse(result.stdout);
    assert.equal(receipt.status, 'emitted');
    assert.equal(receipt.target, 'native');
    assert.equal(receipt.metadata.numericProfile, 'native-bbcsdl');
    assert.equal(receipt.validation.status, 'not-run');
    assert.match(await readFile(receipt.c, 'utf8'), /#define CB_HAS_FILE_IO 1/);
    assert.deepEqual((await readdir(dir)).sort(), ['program.bas', 'program.c']);
});

test('file I/O stays refused by default with a source-mapped diagnostic and no output files', async t => {
    const dir = await workspace(t, '10 REM file access requires opt-in\n20 f%=OPENOUT("data.bin")\n30 END\n');
    for (const mode of [[], ['--emit-c']]) {
        const result = run(['program.bas', ...mode, '--json'], dir);
        assert.equal(result.status, 1, result.stderr || result.stdout);
        const receipt = JSON.parse(result.stdout);
        assert.equal(receipt.error.code, 'unsupported-file-io');
        assert.equal(receipt.error.line, 2);
        assert.equal(receipt.error.basicLine, 20);
        assert.deepEqual(await readdir(dir), ['program.bas']);
    }
});

test('CLI file records require opt-in and emit without executing source or invoking a compiler', async t => {
    for (const statement of ['PRINT#5,42', 'INPUT#5,value%']) {
        const dir = await workspace(t, `10 REM explicit file access\n20 ${statement}\n30 END\n`);
        const result = run(['program.bas', '--emit-c', '--json'], dir);
        assert.equal(result.status, 1, result.stderr || result.stdout);
        const receipt = JSON.parse(result.stdout);
        assert.equal(receipt.error.code, 'unsupported-file-io');
        assert.equal(receipt.error.line, 2);
        assert.equal(receipt.error.basicLine, 20);
        assert.deepEqual(await readdir(dir), ['program.bas']);
        const admitted = run(['program.bas', '--allow-file-io', '--emit-c',
            '--cc', join(dir, 'missing-compiler'), '--json'], dir);
        assert.equal(admitted.status, 0, admitted.stderr || admitted.stdout);
        const emitted = JSON.parse(admitted.stdout);
        assert.equal(emitted.status, 'emitted');
        assert.match(await readFile(emitted.c, 'utf8'), /#define CB_HAS_FILE_IO 1/);
        assert.deepEqual((await readdir(dir)).sort(), ['program.bas', 'program.c']);
    }
});

test('CLI file-I/O opt-in rejects cross targets and compact profiles before source access', async t => {
    const dir = await workspace(t);
    const options = ['pico', 'uno', 'esp32', 'lx386']
        .map(target => ['--target', target]);
    options.push(['--numeric-profile', 'portable-integer']);
    for (const target of options) {
        const result = run(['missing.bas', '--allow-file-io', '--emit-c', ...target, '--json'], dir);
        assert.equal(result.status, 1, result.stderr || result.stdout);
        const receipt = JSON.parse(result.stdout);
        assert.match(receipt.error.message, /--allow-file-io requires native, wasm32-wasi or wasm32-brickwright with a C99 numeric profile/);
        assert.doesNotMatch(receipt.error.message, /ENOENT|toolchain/);
        assert.deepEqual(await readdir(dir), ['program.bas']);
    }
});

test('CLI file-I/O flag is a bare boolean for compilation, not a discovery option', async t => {
    const dir = await workspace(t);
    for (const args of [
        ['missing.bas', '--allow-file-io=true'],
        ['missing.bas', '--allow-file-io=false'],
        ['missing.bas', '--allow-file-io', 'false'],
        ['--list-targets', '--allow-file-io']
    ]) {
        const result = run([...args, '--json'], dir);
        assert.equal(result.status, 1, result.stderr || result.stdout);
        assert.equal(JSON.parse(result.stdout).status, 'error');
        assert.doesNotMatch(result.stdout, /ENOENT/);
        assert.deepEqual(await readdir(dir), ['program.bas']);
    }
    const help = run(['--help'], dir);
    assert.equal(help.status, 0, help.stderr);
    assert.match(help.stdout, /--allow-file-io/);
    assert.match(help.stdout, /File I\/O is refused by default/);
    assert.match(help.stdout, /PRINT#\/INPUT# records on native C99/);
});

test('CrispLib CLI flags require source emission and compose in native and compact C', async t => {
    const dir = await workspace(t, 'PRINT FNclcrc16(65535,49),FNclsearchmid(0,7),FNclsortafter(32767,-32768)\n');
    const flags = ['--allow-crisplib-crc16', '--allow-crisplib-search', '--allow-crisplib-sort'];
    for (const flag of flags) {
        const list = run(['--list-targets', flag, '--json'], dir);
        assert.equal(list.status, 1);
        assert.equal(JSON.parse(list.stdout).error.message, `${flag} requires compilation of a source file`);
        const build = run(['missing.bas', flag, '--json'], dir);
        assert.equal(build.status, 1);
        assert.ok(JSON.parse(build.stdout).error.message.includes(`${flag} requires --emit-c`));
    }
    assert.deepEqual(await readdir(dir), ['program.bas']);
    for (const [target, crc, search, sort] of [['native', 'rich', 'search-rich', 'sort-rich'],
        ['zx-spectrum-rom', 'arguments', 'search-arguments', 'sort-arguments']]) {
        const result = run(['program.bas', '--target', target, ...flags, '--emit-c', '--json'], dir);
        assert.equal(result.status, 0, result.stderr || result.stdout);
        const output = await readFile(JSON.parse(result.stdout).c, 'utf8');
        for (const header of [crc, search, sort]) assert.ok(output.includes(`#include "bindings/basic/${header}.h"`));
    }
});

test('compiler refusal reports physical and BASIC source lines before writing outputs', async (t) => {
    const source = '10 REM USR in a comment is harmless\n100 PRINT USR(1+1)\n';
    const dir = await workspace(t, source);
    const result = run(['program.bas', '--json'], dir);
    assert.equal(result.status, 1);
    const receipt = JSON.parse(result.stdout);
    assert.equal(receipt.status, 'error');
    assert.equal(receipt.error.line, 2);
    assert.equal(receipt.error.basicLine, 100);
    assert.match(receipt.error.message, /native calls/);
    assert.deepEqual(await readdir(dir), ['program.bas']);
    assert.equal(await readFile(join(dir, 'program.bas'), 'utf8'), source);
});

test('toolchain failure cannot produce a successful receipt', async (t) => {
    const dir = await workspace(t);
    const result = run(['program.bas', '--cc', join(dir, 'no-such-gcc'), '--json'], dir);
    assert.equal(result.status, 1);
    const receipt = JSON.parse(result.stdout);
    assert.equal(receipt.status, 'error');
    assert.equal(receipt.error.code, 'toolchain-unavailable');
    assert.deepEqual((await readdir(dir)).sort(), ['program.bas', 'program.c']);
});

test('compiler CLI prevents source replacement and rejects unknown target/options', async (t) => {
    const dir = await workspace(t);
    for (const args of [
        ['program.bas', '--output', 'program.bas'],
        ['program.bas', '--emit-c', '--output', 'program.bas'],
        ['program.bas', '--target', 'fictional'],
        ['program.bas', '--timeout', '0'],
        ['program.bas', '--unsafe-eval']
    ]) {
        const result = run(args, dir);
        assert.equal(result.status, 1);
    }
    assert.deepEqual(await readdir(dir), ['program.bas']);
});

test('binary interpreter input is refused before compiler outputs are written', async t => {
    const binary = Buffer.from([6, 10, 0, 0xF1, 49, 13, 0, 255, 255]);
    const dir = await workspace(t, binary);
    const result = run(['program.bas', '--emit-c', '--json'], dir);
    assert.equal(result.status, 1);
    const receipt = JSON.parse(result.stdout);
    assert.equal(receipt.error.code, 'invalid-source-type');
    assert.match(receipt.error.message, /tokenized.*plain-text/i);
    assert.deepEqual(await readdir(dir), ['program.bas']);
    assert.deepEqual(await readFile(join(dir, 'program.bas')), binary);
});

test('compiler CLI accepts framed BBC files on both WASM routes', async t => {
    const dir = await workspace(t);
    const binary = Buffer.from([6, 10, 0, 0xF1, 49, 13, 0, 255, 255]);
    await writeFile(join(dir, 'program.bbc'), binary);
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const result = run(['program.bbc', '--target', target, '--emit-c', '--json'], dir);
        assert.equal(result.status, 0, result.stderr || result.stdout);
        assert.equal(JSON.parse(result.stdout).metadata.target, target);
        assert.match(await readFile(join(dir, 'program.c'), 'utf8'), /cb_program\(/);
    }
    assert.deepEqual(await readFile(join(dir, 'program.bbc')), binary);
});

test('CLI validates an explicit WASM memory size before creating output', async t => {
    const dir = await workspace(t);
    for (const [options, message] of [
        [['--target', 'native', '--wasm-memory', '67108864'], /requires building a standalone WASM executable/],
        [['--target', 'wasm32-wasi', '--emit-c', '--wasm-memory', '67108864'], /requires building a standalone WASM executable/],
        [['--target', 'wasm32-brickwright', '--wasm-memory', '67108865'], /must be 256 KiB\.\.2 GiB in 64 KiB pages/]
    ]) {
        const result = run(['program.bas', '--json', ...options], dir);
        assert.equal(result.status, 1, result.stderr || result.stdout);
        assert.match(JSON.parse(result.stdout).error.message, message);
    }
    assert.deepEqual(await readdir(dir), ['program.bas']);
});

test('CLI readable menus require the locked SDLIDE input and a WASM file host', async t => {
    const dir = await workspace(t);
    const compile = (...options) => run(['program.bas', '--readable-menus', '--emit-c', '--json', ...options], dir);
    const missingHost = compile('--target', 'wasm32-wasi');
    assert.equal(missingHost.status, 1, missingHost.stderr || missingHost.stdout);
    assert.match(JSON.parse(missingHost.stdout).error.message, /requires a WASM target, --allow-file-io and --library-dir/);
    const otherSource = compile('--target', 'wasm32-wasi', '--allow-file-io', '--library-dir', dir);
    assert.equal(otherSource.status, 1, otherSource.stderr || otherSource.stdout);
    assert.match(JSON.parse(otherSource.stdout).error.message, /requires the locked SDLIDE\.bbc file/);
    assert.deepEqual(await readdir(dir), ['program.bas']);
});

test('no-space numbered E-prefixed variables compile with BBCSDL line semantics', async t => {
    const dir = await workspace(t, '10E1=7\n20PRINT ;E1\n30END\n');
    const result = run(['program.bas', '--json'], dir);
    assert.equal(result.status, 0, result.stderr || result.stdout);
    const output = spawnSync(join(dir, 'program'), [], {encoding: 'buffer', timeout: 5000});
    assert.ifError(output.error);
    assert.equal(output.status, 0, output.stderr.toString());
    assert.deepEqual(output.stdout, Buffer.from('7\r\n'));
});

test('CLI native graphics opt-in emits an independent program and preserves default refusal', async t => {
    const dir = await workspace(t, '10 REM explicit renderer connection\n20 PRINT POINT(0,0)\n30 END\n');
    const refused = run(['program.bas', '--emit-c', '--json'], dir);
    assert.equal(refused.status, 1, refused.stderr);
    assert.equal(JSON.parse(refused.stdout).error.code, 'unsupported-graphics-target');
    assert.deepEqual(await readdir(dir), ['program.bas']);
    const emitted = run(['program.bas', '--target', 'host', '--allow-native-graphics', '--emit-c',
        '--cc', join(dir, 'missing-toolchain'), '--json'], dir);
    assert.equal(emitted.status, 0, emitted.stderr || emitted.stdout);
    const receipt = JSON.parse(emitted.stdout);
    assert.equal(receipt.target, 'native');
    assert.equal(receipt.metadata.graphicsTransport, 'native-pipe');
    assert.equal(receipt.metadata.interpreterEmbedded, false);
    assert.equal(receipt.validation.status, 'not-run');
    assert.match(await readFile(receipt.c, 'utf8'), /#define CB_GRAPHICS_HOST 1/);
});

test('CLI graphics opt-in rejects incompatible targets and discovery before reading source', async t => {
    const dir = await workspace(t);
    const incompatible = ['pico', 'uno', 'esp32', 'lx386']
        .map(target => ['--target', target]);
    incompatible.push(['--numeric-profile', 'portable-integer']);
    for (const options of incompatible) {
        const result = run(['missing.bas', '--allow-native-graphics', '--emit-c', ...options, '--json'], dir);
        assert.equal(result.status, 1, result.stderr || result.stdout);
        assert.match(JSON.parse(result.stdout).error.message,
            /--allow-native-graphics requires --target native with a C99 numeric profile/);
        assert.doesNotMatch(result.stdout, /ENOENT|toolchain/);
    }
    for (const options of [
        ['missing.bas', '--allow-native-graphics=true'],
        ['missing.bas', '--allow-native-graphics=false'],
        ['--list-targets', '--allow-native-graphics']
    ]) {
        const result = run([...options, '--json'], dir);
        assert.equal(result.status, 1);
        assert.doesNotMatch(result.stdout, /ENOENT/);
    }
    assert.deepEqual(await readdir(dir), ['program.bas']);
});

test('compile --assembler is explicit and limited to the compiled WASM profiles', async t => {
    const dir = await workspace(t, 'DIM c% 3\nP%=c%\n[OPT 2:LDA #42:RTS]\nPRINT USR(c%) AND 255\nEND\n');
    const compile = (...options) => run(['program.bas', '--emit-c', '--json', ...options], dir);
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        assert.notEqual(compile('--target', target).status, 0);
        const r = compile('--assembler', 'nmos6502', '--target', target);
        assert.equal(r.status, 0, r.stderr || r.stdout);
        assert.equal(JSON.parse(r.stdout).metadata.assembler, 'nmos6502');
        assert.match(await readFile(join(dir, 'program.c'), 'utf8'), /crispbasic_6502/);
        const cmos = compile('--assembler', 'w65c02', '--target', target);
        assert.equal(cmos.status, 0, cmos.stderr || cmos.stdout);
        assert.equal(JSON.parse(cmos.stdout).metadata.assemblerABI, 2);
        assert.match(await readFile(join(dir, 'program.c'), 'utf8'), /crispbasic_w65c02_v2/);
    }
    assert.notEqual(compile('--assembler', 'nmos6502').status, 0);
    assert.notEqual(compile('--assembler', 'w65c02').status, 0);
    assert.notEqual(compile('--assembler', 'unknown', '--target', 'wasm32-wasi').status, 0);
    assert.notEqual(run(['--list-targets', '--assembler', 'nmos6502'], dir).status, 0);
});

test('compile --assembler z80 emits only the versioned Z80 import namespace on WASM', async t => {
    const dir = await workspace(t, 'DIM c% 7\nP%=c%\n[OPT 2:LD HL,42:EXX:RET]\nPRINT USR(c%)\nEND\n');
    const compile = target => run(['program.bas', '--assembler', 'z80', '--emit-c', '--json', '--target', target], dir);
    assert.notEqual(compile('native').status, 0);
    for (const target of ['wasm32-wasi', 'wasm32-brickwright']) {
        const result = compile(target);
        assert.equal(result.status, 0, result.stderr || result.stdout);
        assert.equal(JSON.parse(result.stdout).metadata.assemblerABI, 3);
        const c = await readFile(join(dir, 'program.c'), 'utf8');
        assert.match(c, /crispbasic_z80_v3/);
        assert.doesNotMatch(c, /crispbasic_(6502|w65c02)/);
    }
});
