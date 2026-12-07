// SPDX-License-Identifier: BSD-3-Clause
// Calliope mini 1.x BASIC source debugging end to end: CrispBASIC, the
// compile service's lined build (GCC -g over #line-marked C), the BASIC line
// sites, and source breakpoints and steps on the LabWired engine through the
// same controller and Cortex-M machine the debug runner uses.
//
// Needs BW_TEST_CALLIOPE_COMPILER_ENTRY (CrispBASIC src/compiler/index.mjs),
// ARM GNU GCC with newlib-nano (ARM_GNU_PREFIX), and BW_TEST_LABWIRED_ENGINE_DIR
// (a directory holding the engine's labwired_wasm.js and labwired_wasm_bg.wasm).
import assert from 'node:assert/strict';
import {mkdtemp, rm, readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';

const compilerEntry = process.env.BW_TEST_CALLIOPE_COMPILER_ENTRY;
const engineDir = process.env.BW_TEST_LABWIRED_ENGINE_DIR;
const skip = compilerEntry && engineDir ? false :
    'requires BW_TEST_CALLIOPE_COMPILER_ENTRY, ARM GNU GCC and BW_TEST_LABWIRED_ENGINE_DIR';

test('Calliope BASIC stops on a breakpoint once per pass and steps statement by statement', {skip}, async t => {
    const {withBasicLineMarkers} = await import('../overlay/scratch-gui/src/lib/basic-source-lines.js');
    const {buildCalliopeMiniV1} = await import('../services/calliope-crispbasic/build.mjs');
    const {calliopeLineSites} = await import('../overlay/scratch-gui/src/lib/bw-debug/calliope-basic-firmware.js');
    const {firmwareLineDebugInfo, sourceDigest} = await import('../overlay/scratch-gui/src/lib/code-debug-info.js');
    const {createSourceDebugController} = await import('../overlay/scratch-gui/src/lib/bw-debug/source-debug-controller.js');
    const {createCortexMSourceMachine} = await import('../overlay/scratch-gui/src/lib/bw-debug/cortexm-source-machine.js');
    const {importPackageSource} = await import('./helpers/package-source.mjs');
    const {createDebugTarget} = await importPackageSource('bw-board/debug-target-factory.js');
    const {LABWIRED_CATALOG, LABWIRED_BOARDS} = await importPackageSource('bw-board/labwired-catalog.js');
    const {compileSource} = await import(pathToFileURL(resolve(compilerEntry)).href);
    const wasm = await import(pathToFileURL(join(engineDir, 'labwired_wasm.js')).href);
    wasm.initSync({module: await readFile(join(engineDir, 'labwired_wasm_bg.wasm'))});

    const source = '10 FOR I = 1 TO 3\n20 PRINT I\n30 NEXT I\n40 END\n';
    const c = compileSource(source, {target: 'calliope-mini-v1', filename: 'editor.bas'}).c;
    const work = await mkdtemp(join(tmpdir(), 'calliope-basic-debug-'));
    t.after(() => rm(work, {recursive: true, force: true}));
    const {hex, lines} = await buildCalliopeMiniV1({work, lines: true,
        c: withBasicLineMarkers(c, {basicPath: 'editor.bas', cPath: 'program.c', stride: 0})});
    const sites = calliopeLineSites({file: 'editor.bas', sites: lines});
    const info = firmwareLineDebugInfo(sites, {source: {id: 'basic-source:test', digest: sourceDigest(source)},
        imageText: hex});
    assert.deepEqual(info.lines, [1, 2, 3, 4]);

    const board = LABWIRED_BOARDS['calliope-mini-v1'];
    const {target, adapter} = await createDebugTarget('labwired', {wasm, chip: LABWIRED_CATALOG[board.chip],
        firmware: new TextEncoder().encode(hex), labwiredBoard: board});
    let serial = '';
    adapter.onSerial(byte => { serial += String.fromCharCode(byte); });
    const printed = () => serial.split('\n').map(line => line.trim()).filter(Boolean);
    const controller = createSourceDebugController({info, target, machine: createCortexMSourceMachine(target),
        schedule: callback => setImmediate(callback)});
    const runToHalt = () => {
        target.run();
        for (let n = 0; n < 4000 && target.state() === 'running'; n++) target.runFor(2_000_000);
        return controller.noteHalt(null);
    };

    const [binding] = controller.setBreakpoints([2]);
    assert.equal(binding.addresses.length, 1, 'one statement, one breakpoint, despite inlined helpers');
    const hits = [];
    for (let pass = 0; pass < 2; pass++) {
        runToHalt();
        hits.push([controller.location().line, printed().join(',')]);
    }
    assert.deepEqual(hits, [[2, ''], [2, '1']], 'stopped before each PRINT');

    controller.setBreakpoints([]);
    const steps = [];
    for (let k = 0; k < 4; k++) {
        assert.equal(controller.step('statement'), undefined);
        const until = Date.now() + 30_000;
        while (controller.busy && Date.now() < until) await new Promise(done => setImmediate(done));
        assert.equal(controller.busy, false, 'the step finished');
        steps.push([controller.stop.reason, controller.location().line]);
    }
    assert.deepEqual(steps, [['step', 3], ['step', 2], ['step', 3], ['step', 4]]);
    assert.deepEqual(printed(), ['1', '2', '3']);
});
