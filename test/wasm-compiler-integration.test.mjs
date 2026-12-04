import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import test from 'node:test';

import {compileWithToolchain, listingFromRst} from '../overlay/scratch-gui/src/lib/sdcc-wasm/compiler.js';
import SB3Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';

const distUrl = new URL('../overlay/scratch-gui/src/lib/sdcc-wasm/dist/', import.meta.url);

// THE TOOLCHAIN IS NO LONGER TRACKED IN THIS REPOSITORY. SDCC is
// GPL-2.0-or-later and this repo is BSD-3-Clause, so as of 2026-09-08 the
// binaries live at github.com/CrispStrobe/sdcc-wasm and CI fetches them into
// `dist/` before this runs. When that fetch is unavailable these tests SKIP BY
// NAME rather than fail: a missing dependency is not a broken compiler, and a
// red build here would blame unrelated work for a network hiccup. A skip is
// loud in the TAP and cannot be mistaken for a pass.
const TOOLCHAIN_PRESENT = existsSync(fileURLToPath(new URL('sdcc.js', distUrl)));
const skipIfAbsent = TOOLCHAIN_PRESENT
    ? false
    : 'the GPL SDCC toolchain is not present (not tracked here; fetched from its own origin)';

const require = createRequire(import.meta.url);
const decodeBase64 = text => Uint8Array.from(Buffer.from(text, 'base64'));

async function importFactory (name) {
    // Exercise the glue's Node branch while retaining the shipped ES-module
    // export for the production browser. Only that final declaration is
    // removed; the Emscripten program executed here is byte-for-byte the same.
    const source = await readFile(new URL(`${name}.js`, distUrl), 'utf8');
    assert.match(source, /export default createSDCC;/, `${name}.js is not browser-importable`);
    const module = {exports: {}};
    const filename = fileURLToPath(new URL(`${name}.js`, distUrl));
    Function('module', 'exports', 'require', '__filename', '__dirname',
        source.replace(/export default createSDCC;\s*$/, ''))(
        module, module.exports, require, filename, dirname(filename));
    return module.exports;
}

async function toolchain () {
    const packed = JSON.parse(await readFile(new URL('runtime.json', distUrl), 'utf8'));
    return {
        factories: await Promise.all(['cc1', 'sdcc', 'sdas8051', 'sdld'].map(importFactory)),
        runtime: new Map(Object.entries(packed.files).map(([name, data]) => [name, decodeBase64(data)])),
        resolve: name => pathToFileURL(fileURLToPath(new URL(name, distUrl))).href
    };
}

test('four isolated WASM stages produce linked Intel HEX', {skip: skipIfAbsent, timeout: 30000}, async () => {
    const result = await compileWithToolchain([
        '#include <stc12.h>',
        'void main(void) {',
        '  P1 = 0x5a;',
        '  for (;;) {}',
        '}'
    ].join('\n'), {target: 'stc12c5a60s2'}, await toolchain());

    assert.equal(result.success, true, result.error);
    assert.match(result.hex, /^:0300000002[0-9A-F]{6}$/m);
    assert.match(result.hex, /^:00000001FF$/m);
    assert.equal(Buffer.from(result.base64, 'base64').toString(), result.hex);
    assert.ok(result.bytes > 100, `unexpectedly small output: ${result.bytes}`);
});

test('listing mode returns SDCC relocated addresses and source mappings', {skip: skipIfAbsent, timeout: 30000}, async () => {
    const result = await compileWithToolchain([
        '#include <stc12.h>',
        'void main(void) {',
        '  P1 = 0x5a;',
        '  for (;;) {}',
        '}'
    ].join('\n'), {target: 'stc12c5a60s2', disassemble: true}, await toolchain());

    assert.equal(result.success, true, result.error);
    assert.equal(result.listing.format, 'sdcc');
    assert.equal(result.listing.v, 1);
    assert.match(result.listing.asm, /main\.c:3:/, 'the C assignment is interleaved into the listing');
    assert.match(result.listing.asm, /^\s*[0-9A-Fa-f]{4,6}\s+[0-9A-Fa-f]{2}/m,
        'the listing contains relocated addresses and emitted bytes');
    assert.ok(result.listing.lineMap.some(entry => entry.file === 'main.c' && entry.line === 3),
        `line 3 is absent from ${JSON.stringify(result.listing.lineMap)}`);
    assert.equal(result.disassembly, result.listing.asm, 'the compatibility field is the same artifact');
});

test('ordinary compilation does not carry the optional listing payload', {skip: skipIfAbsent, timeout: 30000}, async () => {
    const result = await compileWithToolchain('void main(void) { for (;;) {} }',
        {target: 'stc12c5a60s2'}, await toolchain());
    assert.equal(result.success, true, result.error);
    assert.equal(Object.hasOwn(result, 'listing'), false);
    assert.equal(Object.hasOwn(result, 'disassembly'), false);
});

test('listing parser rejects artifacts that cannot map source to machine addresses', {skip: skipIfAbsent}, () => {
    assert.throws(() => listingFromRst(''), /empty relocated listing/);
    assert.throws(() => listingFromRst('0000 02 00 08 ljmp 0008'), /no source\/address mappings/);
    const listing = listingFromRst([
        '                                    1 ; C:\\work\\main.c:7: value++;',
        '      00000A 05 20            [12]  2 inc _value'
    ].join('\n'));
    assert.deepEqual(listing.lineMap, [{addr: 10, file: 'main.c', path: 'C:\\work\\main.c', line: 7}]);
});

test('listing parser maps only byte-carrying rows inside a source-attributed area', () => {
    const listing = listingFromRst([
        '                                    1 ;\t/work/main.c:4: void tick(void) {',
        '      0000A8                        2 _tick:',
        '                           000007   3 \tar7 = 0x07',
        '                           000006   4 \tar6 = 0x06',
        '                                    5 ;\t/work/main.c:5: count++;',
        '      0000A8 05 08            [12]  6 \tinc\t_count',
        '                                    7 ;\t/work/main.c:15: while (1) {',
        '      0000C0                        8 00106$:',
        '                                    9 \t.area HOME    (CODE)',
        '      000000 02 00 08         [24] 10 \tljmp\t__sdcc_gsinit_startup'
    ].join('\n'));
    // Equates (ar7 = 0x07), the label-only while(1) row and the vector table
    // after the area change describe no executable byte of a C line.
    assert.deepEqual(listing.lineMap, [{addr: 0xa8, file: 'main.c', path: '/work/main.c', line: 5}]);
});

test('debug build transfers ADB data through assembler and linker', {skip: skipIfAbsent, timeout: 30000}, async () => {
    const source = `/* @bw-begin
 * @bw yield bw_task0 0 block%2Fhat hat
 * @bw yield bw_task0 1 block%2Floop loop
 * @bw var count "Count"
 * @bw-end */
volatile unsigned int bw_ms;
volatile unsigned int bw_task0_state;
volatile unsigned int bw_task0_until;
volatile unsigned int count;
static void bw_task0(void)
{
    switch (bw_task0_state) {
    case 0:
        count = 1;
        bw_task0_state = 1;
        return;
    case 1:
        count++;
        return;
    }
}
void main(void) { for (;;) { bw_task0(); } }`;
    const result = await compileWithToolchain(source, {
        target: 'stc12c5a60s2', symbols: true
    }, await toolchain());

    assert.equal(result.success, true, result.error);
    assert.equal(result.symbols_error, null);
    assert.ok(result.symbols, 'expected a parsed local symbol table');
    assert.ok(result.symbols.variables?.some(variable => variable.c === 'count' && !variable.unlocated),
        `count is absent from ${JSON.stringify(result.symbols)}`);
});

const singleTaskDebugSource = () => {
    const creator = new SB3Creator();
    creator.parse(`DEVICE STC12C5A60S2
CLOCK 11059200
PIN led1 = P1.0 OUTPUT ACTIVE LOW

WHEN flag clicked:
  FOREVER:
    toggle led1
    wait 0.15 seconds
`);
    assert.deepEqual(creator.warnings, []);
    return creator.generateC(undefined, {debug: true});
};

test('a parsed single-task 8051 debug build requests stable scheduler storage', () => {
    const source = singleTaskDebugSource();
    assert.match(source, /static volatile unsigned int bw_task0_state;/);
    assert.match(source, /static volatile unsigned int bw_task0_until;/);
});

test('a parsed single-task 8051 debug build keeps scheduler words in the linked symbols',
    {skip: skipIfAbsent, timeout: 30000}, async () => {
        const source = singleTaskDebugSource();
        const result = await compileWithToolchain(source, {
            target: 'stc12c5a60s2', symbols: true
        }, await toolchain());
        assert.equal(result.success, true, result.error);
        assert.equal(result.symbols_error, null);
        const task = result.symbols?.scheduler?.tasks?.find(row => row.name === 'bw_task0');
        assert.ok(task, `bw_task0 is absent from ${JSON.stringify(result.symbols)}`);
        assert.equal(task.state.space, 'iram');
        assert.equal(task.state.size, 2);
        assert.equal(task.until.space, 'iram');
        assert.equal(task.until.size, 2);
        assert.equal(Number.isInteger(task.state.addr), true);
        assert.equal(Number.isInteger(task.until.addr), true);
    });
