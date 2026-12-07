// SPDX-License-Identifier: BSD-3-Clause
// W1b: the VDU system structures (@vdu%, @vdu{}, @char{}, @size{}), renderer
// memory (graphics ABI revision 5, operations 50-53), SYS structure
// arguments and struct views (structures whose data is raw memory).
// Expected struct-view outputs are the pinned reference's results recorded by
// validation/ide-vdu-20261204/oracles/struct-probe.mjs (CrispBASIC's native
// console host, BBCSDL 6c302988), not values derived from this implementation.
import assert from 'node:assert/strict';
import test from 'node:test';
import {spawnSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {graphicsOperation, GRAPHICS_OPERATIONS} from '../src/graphics-protocol.mjs';
import {createRendererMemoryPolicy, VDU_REGION_BEFORE, VDU_REGION_LENGTH} from '../src/renderer-memory.mjs';
import {resolveVduMember, VDU_STRUCTURES} from '../src/compiler/vdu-variables.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

const native = {target: 'native', allowNativeGraphics: true, filename: 'vdu.bas'};
const crispHost = ['-DCB_MEMORY_PAGE_OFFSET=UINT64_C(0x11300)', '-DCB_MEMORY_MAXIMUM_RAM=UINT64_C(0x2011300)'];
const refuses = (source, options, code, line, pattern) => assert.throws(
    () => compileSource(source, {filename: 'vdu.bas', ...options}), error => {
        assert.ok(error instanceof CompileError, String(error));
        assert.equal(error.code, code, error.message);
        assert.equal(error.line, line, error.message);
        if (pattern) assert.match(error.message, pattern);
        return true;
    });

test('revision-5 operations 50-53 have fixed argument and result counts', () => {
    assert.equal(GRAPHICS_OPERATIONS.MEMORY_OPEN, 50);
    assert.deepEqual(graphicsOperation(50), {argumentsCount: 6, resultsCount: 4});
    assert.deepEqual(graphicsOperation(51), {argumentsCount: 3, resultsCount: 16});
    assert.deepEqual(graphicsOperation(53), {argumentsCount: 3, resultsCount: 1});
    assert.equal(graphicsOperation(52).resultsCount, 0);
});

test('@vdu{} member offsets follow the pinned 64-bit vduvar layout and scanll() lookup', () => {
    const at = path => resolveVduMember('@vdu', path);
    assert.deepEqual(at(['o', 'x%']), {offset: 0, type: 4, name: 'x%'});
    assert.deepEqual(at(['c', 'y%']), {offset: 52, type: 4, name: 'y%'});
    assert.deepEqual(at(['tl%']), {offset: 24, type: 4, name: 'tl%'});
    // hf% finds hf%% (a 64-bit member); hr%% is _hrect, eight bytes below vduvar.
    assert.deepEqual(at(['hf%']), {offset: 56, type: 40, name: 'hf%%'});
    assert.deepEqual(at(['hr%']), {offset: -8, type: 40, name: 'hr%%'});
    assert.deepEqual(at(['m', 'c&']), {offset: 74, type: 1, name: 'c&'});
    assert.match(at(['zz%']).error, /no member zz%/);
    assert.deepEqual(resolveVduMember('@char', ['y%']), {offset: 220, type: 4, name: 'y%'});
    assert.deepEqual(resolveVduMember('@size', ['x%']), {offset: 208, type: 4, name: 'x%'});
    assert.equal(VDU_STRUCTURES['@vdu'].size, 88);
});

test('VDU variables compile to renderer memory only on the native SDL route', () => {
    const c = compileSource('PRINT @char.x%, @vdu%!216\n@vdu.m.c& OR= &80\nDIM s{} = @vdu{}\ns{} = @vdu{}\n@vdu{} = s{}\nPRINT DIM(@vdu{}), ^@vdu.l.x% - @vdu%\n', native).c;
    assert.match(c, /#define CB_HAS_REMOTE_MEMORY 1/);
    assert.match(c, /cb_vdu_struct_load\(0, /);
    assert.match(c, /cb_vdu_struct_store\(0, /);
    assert.match(c, /cb_vdu_pointer\(\) \+ \(8\)/);
    refuses('x% = @vdu%\n', {target: 'native'}, 'unsupported-system-variable', 1);
    refuses('PRINT @vdu.zz%\n', native, 'unsupported-system-variable', 1, /no member zz%/);
});

test('renderer memory is admitted only inside regions the renderer reported or allocated', async () => {
    const fail = message => new Error(message);
    const policy = createRendererMemoryPolicy(fail);
    const split = value => [Number(BigInt.asIntN(32, value & 0xFFFFFFFFn)), Number(BigInt.asIntN(32, value >> 32n))];
    assert.throws(() => policy.admit(51, [...split(0x5000000n), 4]), /before its window was opened/);
    policy.admit(50, [...split(0x100000n), ...split(0x2100000n), ...split(0x3000000n)]);
    const vdu = 0x7000000000n, palette = 0x7100000000n;
    policy.completed(50, [...split(vdu), ...split(palette)]);
    assert.deepEqual(policy.regions.map(r => [r.base, r.length]), [[vdu - VDU_REGION_BEFORE, VDU_REGION_LENGTH], [palette, 1024n]]);
    policy.admit(51, [...split(vdu - 8n), 16]);
    policy.admit(51, [...split(vdu + 248n), 8]);
    assert.throws(() => policy.admit(51, [...split(vdu + 250n), 8]), /outside every region/);
    assert.throws(() => policy.admit(51, [...split(vdu), 65]), /invalid renderer memory read length/);
    const write = Buffer.alloc(12); write.writeBigInt64LE(palette + 1020n); policy.admit(52, [...write]);
    write.writeBigInt64LE(palette + 1021n);
    assert.throws(() => policy.admit(52, [...write]), /outside every region/);
    // SDL_malloc blocks are admitted until SDL_free; clipboard text is read-only.
    await policy.called('SDL_malloc', [{kind: 'int', value: 17n}], 0x7200000000n, async () => null);
    policy.admit(51, [...split(0x7200000000n + 13n), 4]);
    await policy.called('SDL_GetClipboardText', [], 0x7300000000n, async (op, payload, count) => {
        assert.equal(op, 53); assert.equal(count, 1); return [5];
    });
    policy.admit(53, [...split(0x7300000000n), 0]);
    const text = Buffer.alloc(9); text.writeBigInt64LE(0x7300000000n);
    assert.throws(() => policy.admit(52, [...text]), /read-only/);
    await policy.called('SDL_free', [{kind: 'int', value: 0x7200000000n}], 0n, async () => null);
    assert.throws(() => policy.admit(51, [...split(0x7200000000n), 4]), /outside every region/);
    // A renderer block inside the program's own reservation is refused.
    await assert.rejects(policy.called('SDL_malloc', [{kind: 'int', value: 16n}], 0x200000n, async () => null), /overlaps the compiled program's own memory/);
});

test('a whole structure SYS argument is staged through renderer memory', () => {
    const c = compileSource('DIM pal{a%(15)}\nSYS "SDL_memcpy", pal{}, @hpal%, 64\n', native).c;
    assert.match(c, /cb_sys_struct_in\(/);
    assert.match(c, /cb_sys_struct_out\(/);
    refuses('DIM s{a%}\nSYS "SDL_memcpy", s{}+4, 0, 4\n', native, 'unsupported-sys-call', 2, /inside an expression/);
});

test('struct views: forms the compiled contract does not model are refused at their source line', () => {
    refuses('DIM s{a%}\nPRINT ^s{}\n', {target: 'native'}, 'unsupported-raw-memory', 2);
    refuses('DIM s{a%,t{b%}}\nPTR(s.t{}) = 0\n', {target: 'native'}, 'unsupported-raw-memory', 2);
    refuses('DIM s{a%}\nPRINT s{}\n', {target: 'native', numericProfile: 'binary64'}, 'unsupported-memory-profile', 2);
    refuses('a$ = "x"\nPTR(a$) = 0\n', {target: 'native'}, 'unsupported-raw-memory', 2);
});

async function run(t, source, sanitize) {
    const dir = await workspace(t), file = join(dir, 'sv.c'), bin = join(dir, 'sv');
    await writeFile(file, compileSource(source, {target: 'native', filename: 'sv.bas'}).c);
    const built = spawnSync(process.env.CRISP_BASIC_C99_CC || 'gcc', ['-std=c99', '-pedantic-errors', '-O1',
        `-fsanitize=${sanitize}`, '-fno-sanitize-recover=all', ...crispHost, file, '-lm', '-o', bin], {encoding: 'utf8', timeout: 90000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const result = spawnSync(bin, [], {timeout: 20000, env: {...process.env, ASAN_OPTIONS: 'detect_leaks=0'}});
    assert.ifError(result.error);
    return {status: result.status, stdout: result.stdout.toString('latin1').replace(/\r\n/g, '\n'), stderr: result.stderr.toString('latin1')};
}

// Unsuffixed structure fields hold the x87 extended value on Intel and the
// tagged binary64 value on ARM. Keep the byte-for-byte oracle for each layout.
const referenceHost = ['x64', 'ia32'].includes(process.arch) ? 'linux-x64' : 'darwin-arm64';
const record = new URL(`../validation/ide-vdu-20261204/oracles/struct-reference-crisp-${referenceHost}.json`, import.meta.url);
const reference = JSON.parse(readFileSync(record, 'utf8')).results;
for (const r of reference) {
    test(`struct views match the reference: ${r.id}`, async t => {
        for (const sanitize of ['undefined', 'address,undefined']) {
            const c = await run(t, r.source, sanitize);
            assert.equal(c.stdout, r.output, `${sanitize}: ${c.stderr}`);
            assert.equal(c.stderr, '');
            assert.equal(c.status, 0);
        }
    });
}
