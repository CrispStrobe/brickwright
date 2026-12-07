// SPDX-License-Identifier: BSD-3-Clause
// micro:bit V2 BASIC source debugging end to end: the compile service's SDK
// build with lines (PlatformIO, -g over #line-marked C), its BASIC line sites,
// the ELF Code converts the HEX to, and source breakpoints and steps on the
// LabWired engine through the controller and Cortex-M machine the runner uses.
//
// Needs BW_TEST_MICROBIT_BASIC=1 with PlatformIO 6.1.18 (PLATFORMIO, and
// PLATFORMIO_CORE_DIR if not the default), an arm-none-eabi-objdump
// (ARM_GNU_PREFIX), and BW_TEST_LABWIRED_ENGINE_DIR (labwired_wasm.js and
// labwired_wasm_bg.wasm).
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';

const engineDir = process.env.BW_TEST_LABWIRED_ENGINE_DIR;
const skip = process.env.BW_TEST_MICROBIT_BASIC === '1' && engineDir ? false :
    'requires BW_TEST_MICROBIT_BASIC=1, PlatformIO and BW_TEST_LABWIRED_ENGINE_DIR';

test('micro:bit V2 BASIC stops before each PRINT and steps by statement, with an unchanged HEX', {skip}, async t => {
    const {buildMicrobitFirmware} = await import('../services/pybadge-crispbasic/build.mjs');
    const {basicFirmwareLineSites, microbitV2HexToElf} =
        await import('../overlay/scratch-gui/src/lib/bw-debug/microbit-basic-firmware.js');
    const {firmwareLineDebugInfo, sourceDigest} = await import('../overlay/scratch-gui/src/lib/code-debug-info.js');
    const {createSourceDebugController} = await import('../overlay/scratch-gui/src/lib/bw-debug/source-debug-controller.js');
    const {createCortexMSourceMachine} = await import('../overlay/scratch-gui/src/lib/bw-debug/cortexm-source-machine.js');
    const {importPackageSource} = await import('./helpers/package-source.mjs');
    const {createDebugTarget} = await importPackageSource('bw-board/debug-target-factory.js');
    const {LABWIRED_CATALOG, LABWIRED_BOARDS} = await importPackageSource('bw-board/labwired-catalog.js');
    const wasm = await import(pathToFileURL(join(engineDir, 'labwired_wasm.js')).href);
    wasm.initSync({module: await readFile(join(engineDir, 'labwired_wasm_bg.wasm'))});

    const source = '10 FOR I = 1 TO 3\n20 PRINT I\n30 NEXT I\n40 END\n';
    const root = await mkdtemp(join(tmpdir(), 'microbit-basic-debug-'));
    t.after(() => rm(root, {recursive: true, force: true}));
    const {mkdir} = await import('node:fs/promises');
    await mkdir(join(root, 'plain'));
    await mkdir(join(root, 'lined'));
    const plain = await buildMicrobitFirmware({source, work: join(root, 'plain')});
    const {hex, lines} = await buildMicrobitFirmware({source, work: join(root, 'lined'), lines: true});
    assert.equal(hex, plain, '-g and #line change no flashed byte');
    const sites = basicFirmwareLineSites({file: 'editor.bas', sites: lines}, {flashStart: 0, flashEnd: 0x80000});
    const info = firmwareLineDebugInfo(sites, {source: {id: 'basic-source:test', digest: sourceDigest(source)},
        imageText: hex});
    assert.deepEqual(info.lines, [1, 2, 3, 4]);

    const board = LABWIRED_BOARDS['microbit-v2'];
    const {target, adapter} = await createDebugTarget('labwired', {wasm, chip: LABWIRED_CATALOG[board.chip],
        firmware: await microbitV2HexToElf(hex), labwiredBoard: board});
    let serial = '';
    adapter.onSerial(byte => { serial += String.fromCharCode(byte); });
    const printed = () => serial.split('\n').map(line => line.trim()).filter(Boolean).join(',');
    const controller = createSourceDebugController({info, target, machine: createCortexMSourceMachine(target),
        schedule: callback => setImmediate(callback)});
    const runToHalt = () => {
        target.run();
        for (let n = 0; n < 4000 && target.state() === 'running'; n++) target.runFor(2_000_000);
    };
    assert.equal(controller.setBreakpoints([2])[0].addresses.length, 1);
    const hits = [];
    for (let pass = 0; pass < 3; pass++) {
        runToHalt();
        hits.push([controller.location().line, printed()]);
    }
    assert.deepEqual(hits, [[2, ''], [2, '1'], [2, '1,2']]);
    controller.setBreakpoints([]);
    const steps = [];
    for (let k = 0; k < 2; k++) {
        controller.step('statement');
        const until = Date.now() + 30_000;
        while (controller.busy && Date.now() < until) await new Promise(done => setImmediate(done));
        assert.equal(controller.busy, false);
        steps.push(controller.location().line);
    }
    assert.deepEqual(steps, [3, 4]);
    assert.equal(printed(), '1,2,3');
});
