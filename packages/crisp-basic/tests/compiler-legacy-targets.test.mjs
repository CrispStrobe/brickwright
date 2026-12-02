// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {existsSync} from 'node:fs';
import {link, mkdtemp, readFile, rm, symlink, writeFile} from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {buildCompactC} from '../src/compiler-compact-targets.mjs';
import {buildLegacyC, packAtariTosElf, packBkAckOut, packCpm68kElf} from '../src/compiler-legacy-targets.mjs';
import {createNativeSession} from '../src/native-session.mjs';

const m68k = process.env.M68K_CC || 'm68k-linux-gnu-gcc', ack = process.env.ACK || 'ack';
const available = command => spawnSync(command, ['--version'], {timeout: 5000}).error?.code !== 'ENOENT';
const hasM68k = available(m68k), hasAck = available(ack);
const m68kOracle = process.env.CRISP_BASIC_M68000_ORACLE, bkOracle = process.env.CRISP_BASIC_BK_ORACLE;
const v7Oracle = process.env.CRISP_BASIC_V7_ORACLE;
const extensions = {amigacpm: '.68k', ataritos: '.tos', bk10dx: '.bin', unixv7: '.exe'};
const targets = Object.keys(extensions);

async function directory(t) {
    const value = await mkdtemp(path.join(os.tmpdir(), 'crispbasic-legacy-test-'));
    t.after(() => rm(value, {recursive: true, force: true})); return value;
}
function targetReady(t, target, cpu = true) {
    const ready = (['bk10dx', 'unixv7'].includes(target) ? hasAck : hasM68k) &&
        (!cpu || (target === 'bk10dx' ? bkOracle : target === 'unixv7' ? v7Oracle : m68kOracle));
    if (!ready) {
        if (process.env.CRISP_BASIC_REQUIRE_LEGACY_TOOLCHAINS === '1') assert.fail(`${target} compiler/CPU oracle unavailable`);
        t.skip(`${target} compiler/CPU oracle unavailable`); return false;
    }
    return true;
}
async function build(directory, source, target, stem = target) {
    const sourcePath = path.join(directory, stem + '.c'), output = path.join(directory, stem + extensions[target]);
    await writeFile(sourcePath, compileSource(source, {target}).c);
    const result = await buildCompactC({sourcePath, target, output, cc: ['bk10dx', 'unixv7'].includes(target) ? ack : m68k});
    assert.equal(result.status, 'built'); assert.equal(result.backend, 'crispbasic-c89');
    assert.equal(result.validation.status, 'build-only'); // Running here does not alter compiler receipts.
    assert.equal(result.artifacts.length, target === 'unixv7' ? 1 : 2);
    return {result, output, sourcePath};
}
function execute(target, file, base) {
    const command = target === 'bk10dx' ? bkOracle : target === 'unixv7' ? v7Oracle : m68kOracle;
    const args = ['unixv7', 'bk10dx'].includes(target) ? [file] :
        [target === 'amigacpm' ? 'cpm' : 'tos', file, ...(base ? [base] : [])];
    const result = spawnSync(command, args, {timeout: 20000, encoding: 'latin1', maxBuffer: 1024 * 1024,
        env: {...process.env, ...(target === 'unixv7' ? {APOUT_UNIX_VERSION: 'V7'} : {})}});
    assert.ifError(result.error); assert.equal(result.signal, null); assert.equal(result.stderr, '');
    return result;
}

// Original public-domain-sized algorithm, not copied from the private GFDL corpus.
const doors = `DIM state%(100)
state%()=0
state%()=0,state%(0),state%(1)
FOR stride%=1 TO DIM(state%(),1)
FOR index%=stride% TO DIM(state%(),1) STEP stride%
state%(index%)=NOT\\
\\state%(index%)
NEXT
NEXT
FOR index%=1 TO 100
IF state%(index%) PRINT ;index%;",";
NEXT
PRINT
PRINT ;DIM(state%());",";DIM(state%(),1);",";SUM state%()
PRINT "FMT";SPC2;TAB(8);"x";TAB(2);"y";TAB(65,66);COUNT
END
`;

for (const target of targets) test(`${target} directly compiles and executes array/control flow on its CPU`, async t => {
    if (!targetReady(t, target)) return;
    const dir = await directory(t), built = await build(dir, doors, target);
    const run = execute(target, built.output);
    assert.equal(run.status, 0); assert.equal(run.stdout, '1,4,9,16,25,36,49,64,81,100,\r\n1,100,-10\r\nFMT     x\r\n  y\x1fAB3\r\n');
    if (target === 'ataritos') {
        assert.ok(built.result.resources.relocationCount > 0);
        assert.equal(execute(target, built.output, '0x25100').stdout, run.stdout);
        assert.equal(execute(target, built.output, '0xbfe00').stdout, run.stdout);
    }
});

const arithmetic = `DIM values%(7)
values%(0)=-2147483648:values%(1)=-2147483647:values%(2)=-65537:values%(3)=-1
values%(4)=0:values%(5)=1:values%(6)=65537:values%(7)=2147483647
FOR i%=0 TO 7
a%=values%(i%)
FOR j%=0 TO 7
b%=values%(j%)
IF b%<>0 AND NOT(a%=-2147483648 AND b%=-1) THEN
PRINT ;a% DIV b%;",";a% MOD b%
ENDIF
NEXT
PRINT ;~(a% << 1);",";~(a% >> 17);",";~(a% >>> 31)
NEXT
FOR i%=1 TO 31
a%=46337-i%:b%=46300+i%
IF i% AND 1 a%=-a%
PRINT ;a%*b%;",";a% DIV b%;",";a% MOD b%
NEXT
END
`;

for (const target of targets) test(`${target} signed32 arithmetic agrees with the real BBC interpreter`, async t => {
    if (!targetReady(t, target)) return;
    if (!existsSync('.build/crispbasic-native')) {
        if (process.env.CRISP_BASIC_REQUIRE_LEGACY_TOOLCHAINS === '1') assert.fail('Native BBC interpreter unavailable');
        t.skip('Native BBC interpreter unavailable'); return;
    }
    const dir = await directory(t), built = await build(dir, arithmetic, target);
    const session = createNativeSession({timeoutMs: 20000}); t.after(() => session.dispose());
    const reference = await session.run(arithmetic);
    assert.equal(reference.status, 'completed', JSON.stringify(reference));
    const run = execute(target, built.output); assert.equal(run.status, 0);
    assert.deepEqual(Buffer.from(run.stdout, 'latin1'), Buffer.from(reference.output));
});

for (const target of targets) test(`${target} rejects arithmetic failures explicitly at runtime`, async t => {
    if (!targetReady(t, target)) return;
    const dir = await directory(t);
    for (const [index, source, message] of [
        [0, 'a%=50000\nPRINT ;a%*a%\nEND', 'portable-integer overflow'],
        [1, 'a%=0\nPRINT ;10 DIV a%\nEND', 'division by zero']
    ]) {
        const built = await build(dir, source, target, `${target}-${index}`), run = execute(target, built.output);
        // CP/M/DX terminate via OS reset, which has no process exit status.
        assert.equal(run.status, ['ataritos', 'unixv7'].includes(target) ? 1 : 0);
        assert.equal(run.stdout, `BASIC line 2: ${message}\r\n`);
    }
});

test('TOS packer requires retained relocations and rejects misaligned fixups', async t => {
    if (!targetReady(t, 'ataritos', false)) return;
    const dir = await directory(t), built = await build(dir, doors, 'ataritos');
    const original = await readFile(built.result.artifacts[1].path);
    const noRelocs = Buffer.from(original), badReloc = Buffer.from(original);
    const start = original.readUInt32BE(32), stride = original.readUInt16BE(46), count = original.readUInt16BE(48);
    let changed = false;
    for (let index = 0; index < count; index++) {
        const at = start + stride * index;
        if (![4, 9].includes(original.readUInt32BE(at + 4))) continue;
        noRelocs.writeUInt32BE(1, at + 4);
        if (!changed && original.readUInt32BE(at + 20)) {
            const offset = original.readUInt32BE(at + 16);
            badReloc.writeUInt32BE(3, offset); changed = true;
        }
    }
    assert.ok(changed);
    assert.throws(() => packAtariTosElf(noRelocs), /emit-relocs/);
    assert.throws(() => packAtariTosElf(badReloc), /unaligned/);
    assert.throws(() => packCpm68kElf(original), /entry \$500/);
});

test('BK packer rejects unresolved ACK objects and a stack-overlapping image', async t => {
    if (!targetReady(t, 'bk10dx', false)) return;
    const dir = await directory(t), built = await build(dir, doors, 'bk10dx');
    const original = await readFile(built.result.artifacts[1].path);
    const reloc = Buffer.from(original), large = Buffer.from(original);
    reloc.writeUInt16LE(4, 4); large.writeUInt32LE(0x4000, 24);
    assert.throws(() => packBkAckOut(reloc), /unresolved/);
    assert.throws(() => packBkAckOut(large), /stack/);
});

test('legacy builds protect C input through primary and debug-artifact aliases', async t => {
    const dir = await directory(t), input = path.join(dir, 'input.c');
    await writeFile(input, 'keep source\n');
    for (const [target, companion] of [['amigacpm', '.elf'], ['ataritos', '.elf'], ['bk10dx', '.ack']]) {
        const file = path.join(dir, target);
        await symlink(input, file + companion);
        await assert.rejects(buildLegacyC({sourcePath: input, target, output: file + extensions[target]}), /overwrite|aliases/);
        await rm(file + companion); await link(input, file + companion);
        await assert.rejects(buildLegacyC({sourcePath: input, target, output: file + extensions[target]}), /overwrite|aliases/);
        await rm(file + companion); await link(input, file + extensions[target]);
        await assert.rejects(buildLegacyC({sourcePath: input, target, output: file + extensions[target]}), /overwrite|aliases/);
    }
    assert.equal(await readFile(input, 'utf8'), 'keep source\n');
});

test('a failed legacy compiler leaves existing outputs unchanged', async t => {
    const dir = await directory(t), input = path.join(dir, 'input.c'), output = path.join(dir, 'saved.tos'), debug = path.join(dir, 'saved.elf');
    await writeFile(input, 'not valid C\n'); await writeFile(output, 'saved executable'); await writeFile(debug, 'saved debug');
    await assert.rejects(buildLegacyC({sourcePath: input, target: 'ataritos', output, cc: path.join(dir, 'no-compiler')}), error => error.code === 'toolchain-unavailable');
    assert.equal(await readFile(output, 'utf8'), 'saved executable'); assert.equal(await readFile(debug, 'utf8'), 'saved debug');
});

test('the UnixV7 CPU oracle aligns its initial stack for both filename lengths', async t => {
    if (!targetReady(t, 'unixv7')) return;
    const dir = await directory(t), built = await build(dir, 'PRINT "stack alignment"\nEND', 'unixv7');
    const bytes = await readFile(built.output);
    for (const name of ['odd.exe', 'even.exe']) {
        const file = path.join(dir, name); await writeFile(file, bytes);
        const run = execute('unixv7', file);
        assert.equal(run.status, 0); assert.equal(run.stdout, 'stack alignment\r\n');
    }
});

test('BK startup reports its EIS ROM prerequisite before running on an unsupported machine', async t => {
    if (!targetReady(t, 'bk10dx')) return;
    const dir = await directory(t), built = await build(dir, 'PRINT "must not run"\nEND', 'bk10dx');
    assert.match(built.result.resources.prerequisite, /EIS emulator ROM/);
    const run = spawnSync(bkOracle, [built.output, '--no-eis-rom'], {encoding: 'latin1', timeout: 10000});
    assert.ifError(run.error); assert.equal(run.status, 0); assert.equal(run.stderr, '');
    assert.equal(run.stdout, 'CrispBASIC BK requires EIS ROM\r\n');
});
