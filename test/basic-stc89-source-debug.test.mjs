// SPDX-License-Identifier: BSD-3-Clause
// Authored BASIC -> CrispBASIC C89 (STC89C52RC profile) -> #line lowering ->
// SDCC large model in WASM -> the real emu8051 as an STC89C52RC. The same
// listing reader, stepper and controller that serve authored C put stops on
// the BASIC lines the user wrote.
import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {dirname} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

import {compileSource} from '../packages/crisp-basic/src/compiler/index.mjs';
import {compileWithToolchain, mergeRuntimeSupplement} from '../overlay/scratch-gui/src/lib/sdcc-wasm/compiler.js';
import {withBasicLineMarkers, STATEMENT_STRIDE} from '../overlay/scratch-gui/src/lib/basic-source-lines.js';
import {sdccSourceDebugInfo, sourceDigest} from '../overlay/scratch-gui/src/lib/code-debug-info.js';
import {createSourceStep} from '../overlay/scratch-gui/src/lib/code-source-stepper.js';
import {createMcs51SourceMachine} from '../overlay/scratch-gui/src/lib/bw-debug/mcs51-source-machine.js';
import {load8051Hex} from '../overlay/scratch-gui/src/lib/bw-asm/stc-image.js';
import emu from '../overlay/scratch-gui/src/lib/emu8051/emu8051.js';
import {importPackageSource} from './helpers/package-source.mjs';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';

const distUrl = new URL('../overlay/scratch-gui/src/lib/sdcc-wasm/dist/', import.meta.url);
const present = name => existsSync(fileURLToPath(new URL(name, distUrl)));
const skip = !present('sdcc.js') ? 'the GPL SDCC toolchain is not present (fetched from its own origin)'
    : !present('runtime-large.json') ? 'the SDCC large-model supplement is not present (fetched from its own origin)' : false;
const require = createRequire(import.meta.url);

async function toolchain () {
    const factory = async name => {
        const source = await readFile(new URL(`${name}.js`, distUrl), 'utf8');
        const module = {exports: {}};
        const filename = fileURLToPath(new URL(`${name}.js`, distUrl));
        Function('module', 'exports', 'require', '__filename', '__dirname',
            source.replace(/export default createSDCC;\s*$/, ''))(module, module.exports, require, filename, dirname(filename));
        return module.exports;
    };
    const packed = JSON.parse(await readFile(new URL('runtime.json', distUrl), 'utf8'));
    const runtime = new Map(Object.entries(packed.files).map(([name, data]) => [name, Uint8Array.from(Buffer.from(data, 'base64'))]));
    mergeRuntimeSupplement(runtime, JSON.parse(await readFile(new URL('runtime-large.json', distUrl), 'utf8')));
    return {factories: await Promise.all(['cc1', 'sdcc', 'sdas8051', 'sdld'].map(factory)), runtime,
        resolve: name => pathToFileURL(fileURLToPath(new URL(name, distUrl))).href};
}

const BASIC = [
    'T% = 0',              // 1
    'FOR I% = 1 TO 3',     // 2
    '  T% = T% + I%',      // 3
    '  PRINT T%',          // 4
    'NEXT I%',             // 5
    'END'                  // 6
].join('\n') + '\n';

async function program (BASIC_SOURCE = BASIC) {
    const BASIC = BASIC_SOURCE;
    const generated = compileSource(BASIC, {filename: 'editor.bas', target: 'stc89c52rc'});
    const out = await compileWithToolchain(withBasicLineMarkers(generated.c), {target: 'stc89c52rc', disassemble: true,
        model: 'large', xramLoc: 8, sources: {'/work/editor.bas': BASIC}}, await toolchain());
    assert.equal(out.success, true, out.error);
    const info = sdccSourceDebugInfo(out.listing, {source: {id: 'basic', digest: sourceDigest(BASIC)},
        imageText: out.hex, authoredFile: 'editor.bas', statementStride: STATEMENT_STRIDE});
    const {createEmu8051Adapter, createEmu8051DebugTarget, BoardImpl} = await importPackageSource('bw-board/index.js');
    const core = await emu();
    const adapter = createEmu8051Adapter(core, {fosc: 11059200, part: 'stc89c52rc'});
    const board = new BoardImpl();
    board.setNetlist([], []);
    board.setPower(true);
    adapter.attachBoard(board);
    let uart = '';
    adapter.onSerial(byte => { uart += String.fromCharCode(byte); });
    assert.equal(load8051Hex(core, out.hex), 0);
    const target = createEmu8051DebugTarget(core, {clockHz: 11059200});
    target.reset();
    const machine = createMcs51SourceMachine(target);
    return {info, target, machine, output: () => uart.replace(/\s+/g, ' ').trim(),
        close: () => { target.detach(); adapter.destroy(); }};
}

const stepLine = (p, call = 'over') => {
    const engine = createSourceStep({info: p.info, machine: p.machine, unit: 'line', call});
    let result = engine.advance(4000);
    for (let n = 0; n < 20000 && !result.done; n++) result = engine.advance(4000);
    assert.equal(result.done, true, 'the BASIC step did not land');
    return result;
};

test('every BASIC line maps to the code compiled for it, and the program runs', {skip, timeout: 120000}, async () => {
    const p = await program();
    try {
        assert.deepEqual(p.info.lines, [1, 2, 3, 4, 5, 6]);
        assert.ok(p.info.sites.every(site => site.origin !== 'authored' || site.path === '/work/editor.bas'));
        p.target.run();
        for (let n = 0; n < 2000 && !/6/.test(p.output()); n++) p.target.runFor(2_000_000);
        assert.equal(p.output(), '1 3 6');
    } finally { p.close(); }
});

test('a breakpoint on a BASIC PRINT stops before it prints; line steps follow the loop', {skip, timeout: 120000}, async () => {
    const p = await program();
    try {
        const handles = p.info.resolveLine(4).sites.map(site => p.target.setBreakpoint({kind: 'code', addr: site.start}));
        p.target.run();
        for (let n = 0; n < 2000 && p.target.state() === 'running'; n++) p.target.runFor(2_000_000);
        handles.forEach(handle => p.target.clearBreakpoint(handle));
        const at = p.info.locate(p.machine.pc());
        assert.deepEqual([at.line, at.exact, p.output()], [4, true, ''], 'stopped before PRINT T% ran');
        // Each step over a PRINT completes the runtime's UART output natively.
        const stops = [];
        for (let n = 0; n < 8; n++) {
            const {location, reason} = stepLine(p);
            stops.push(`${location.line}:${reason}:${p.output()}`);
        }
        assert.deepEqual(stops, ['5:step:1', '3:step:1', '4:step:1', '5:step:1 3', '3:step:1 3', '4:step:1 3',
            '5:step:1 3 6', '6:step:1 3 6']);
        // After END the runtime idles forever: the step ends by its limit,
        // outside any BASIC line.
        const end = createSourceStep({info: p.info, machine: p.machine, unit: 'line', call: 'over', maxInstructions: 2000});
        let result = end.advance(4000);
        for (let n = 0; n < 100 && !result.done; n++) result = end.advance(4000);
        assert.equal(result.reason, 'step-limit');
        assert.notEqual(result.location?.origin, 'authored');
    } finally { p.close(); }
});

test('two statements on one BASIC line are two statement stops and one line stop', {skip, timeout: 120000}, async () => {
    const source = ['T% = 0', 'FOR I% = 1 TO 2', '  T% = T% + I% : PRINT T%', 'NEXT I%', 'END'].join('\n') + '\n';
    const p = await program(source);
    try {
        const sites = p.info.resolveLine(3).sites;
        assert.equal(sites.length, 2, 'the assignment and the PRINT are separate sites');
        assert.ok(sites.every(site => site.origin === 'authored'));
        const handles = sites.slice(0, 1).map(site => p.target.setBreakpoint({kind: 'code', addr: site.start}));
        p.target.run();
        for (let n = 0; n < 2000 && p.target.state() === 'running'; n++) p.target.runFor(2_000_000);
        handles.forEach(handle => p.target.clearBreakpoint(handle));
        assert.equal(p.machine.pc(), sites[0].start);
        const step = unit => {
            const engine = createSourceStep({info: p.info, machine: p.machine, unit, call: 'over'});
            let result = engine.advance(4000);
            for (let n = 0; n < 20000 && !result.done; n++) result = engine.advance(4000);
            return result;
        };
        // Statement: the PRINT on the same line is its own stop, before it prints.
        let result = step('statement');
        assert.deepEqual([result.location.line, result.pc, p.output()], [3, sites[1].start, '']);
        result = step('statement');
        assert.deepEqual([result.location.line, p.output()], [4, '1']);
        // Line: from line 4 the loop returns to line 3 once, not once per statement.
        result = step('line');
        assert.deepEqual([result.location.line, result.pc], [3, sites[0].start]);
        result = step('line');
        assert.deepEqual([result.location.line, p.output()], [4, '1 3']);
    } finally { p.close(); }
});

const stc89Gallery = examplesForCode.filter(lesson =>
    matchesCodeExampleScope(lesson, {language: 'basic', machine: 'stc89c52rc', basicProfile: 'bbc-c89'}));
const stc89Output = {
    'compact-greeting': 'HELLO, STC89C52RC',
    'array-total': '42',
    'signed-division': '-3,-1',
    'loop-total': '15',
    subroutine: '42',
    threshold: 'WARM',
    'counter-step': '8 6 4 2',
    'double-to-limit': '48',
    'repeat-until': '35',
    'flag-mask': '4 0',
    fibonacci: '0 1 1 2 3 5',
    'large-integer': '80000'
};

test('the compiled BASIC profile offers twelve distinct STC89C52RC lessons', () => {
    assert.equal(stc89Gallery.length, 12);
    for (const locale of ['en', 'de']) assert.equal(new Set(stc89Gallery.map(lesson => lesson.title[locale])).size, 12);
    for (const lesson of stc89Gallery) {
        assert.equal(lesson.profile, 'bbc-c89');
        assert.equal(matchesCodeExampleScope(lesson, {
            language: 'basic', machine: 'stc89c52rc', basicProfile: 'source:stc89c52rc'
        }), false);
    }
});

for (const {id, source} of stc89Gallery) {
    const name = id.replace('basic-stc89c52rc-bbc-c89-', '');
    test(`STC89C52RC runs the compiled BASIC lesson ${name} and sends its result over UART`,
        {skip, timeout: 120000}, async () => {
            const expected = stc89Output[name];
            assert.equal(typeof expected, 'string', id);
            const p = await program(source);
            try {
                p.target.run();
                p.target.runFor(250_000_000);
                assert.equal(p.output(), expected);
            } finally { p.close(); }
        });
}
