import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import {ackArtifactExportRoutes, ackAvailableRoutes, ackDiskImage, ackFirmware, ackMachineConfig, ackRouteFor, compileAck,
    validAckLinuxExport}
    from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {compileCowgol, cowgolEmExportRoute, linkCowgolEm} from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {createCowgolWasmToolchain} from '../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js';
import codeExamples from '../overlay/scratch-gui/src/lib/code-example-board-gaps.js';
import {createAckFreedosGuest} from '../overlay/scratch-gui/src/lib/bw-lang/ack-freedos.js';
import {load8051Hex} from '../overlay/scratch-gui/src/lib/bw-asm/stc-image.js';
import {runDosProgram} from '../overlay/scratch-gui/src/lib/bw-debug/dos-compile.js';
import {createI8086DosBench} from '../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js';
import {examplesForCode} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {createFreedosGuest, readFreedosGuestPackage} from '../overlay/scratch-gui/src/lib/bw-machines/freedos-guest.js';
import {guestWebMedia} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';
import {readDosFloppyFiles} from '../overlay/scratch-gui/src/lib/bw-machines/kim1-xkim-fat.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {importPackageSource, packageSourceFile} from './helpers/package-source.mjs';
import {ackWasmManifest, loadAckCompiler} from './helpers/ack-wasm-package.mjs';

const compile = (source, route, options) => compileAck(source, route, {
    ...options, loadCompiler: loadAckCompiler, fetcher: () => assert.fail('ACK source must compile locally')
});
const output = 'ACK execution 42';
const programs = {
    c: codeExamples.find(example => example.id === 'c-ack-i8086-pc86').source,
    pascal: `program verify(output); var n:integer; begin n:=6; if n*7=42 then writeln('${output}') end.`,
    modula2: `MODULE Verify; FROM InOut IMPORT WriteString, WriteLn;
VAR n: INTEGER; BEGIN n:=6; IF n*7=42 THEN WriteString('${output}'); WriteLn END END Verify.`,
    'ack-basic': `10 PRINT "${output}"\n20 END\n`
};
const compactC = codeExamples.find(example => example.id === 'c-ack-stc89c52rc-stc89').source;

async function bootPc86 (route, image, expected) {
    const config = ackMachineConfig(route);
    const {detail} = await runMachineConfig(config, {fetcher: () => ({bytes: image}), dispatch: () => {}});
    assert.equal(detail.slotId, 'disk');
    const guest = await createI8086DosBench({bytes: detail.bytes, variant: '8086', format: 'disk'});
    for (let step = 0; step < 300000; step++) {
        guest.step();
        if (step % 1024 === 0 && guest.screenText().some(line => line.trim() === expected)) break;
    }
    const screen = guest.screenText().join('\n');
    assert.match(screen, /ACKBOOT/);
    assert.ok(guest.screenText().some(line => line.trim() === expected), screen);
}

test('packaged Cowgol exports a bootable EM22 floppy and an EM44 Linux i386 executable', async () => {
    const bundling = new URL('../overlay/scratch-gui/src/lib/cowgol-wasm/dist/', import.meta.url);
    const local = createCowgolWasmToolchain({bundledBase: bundling.href});
    const source = 'include "cowgol.coh";\nprint("Cowgol export 42");\nprint_nl();\n';
    const em22 = await compileCowgol(source, 'em22', {local});
    const em44 = await compileCowgol(source, 'em44', {local});
    assert.equal(cowgolEmExportRoute('z80-cpm'), undefined);
    await assert.rejects(linkCowgolEm(em22, {exportPlatform: 'linux386', loadCompiler: loadAckCompiler}), /unavailable/);
    await assert.rejects(linkCowgolEm(em44, {exportPlatform: 'pc86', loadCompiler: loadAckCompiler}), /unavailable/);
    const floppy = await linkCowgolEm(em22, {exportPlatform: 'pc86', loadCompiler: loadAckCompiler});
    assert.equal(floppy.filename, 'program.img');
    assert.equal(floppy.bytes.length, 360 * 1024);
    await bootPc86(ackRouteFor('ack-em22', null, 'pc86'), floppy.bytes, 'Cowgol export 42');
    const elf = await linkCowgolEm(em44, {exportPlatform: 'linux386', loadCompiler: loadAckCompiler});
    assert.equal(elf.filename, 'program.elf');
    assert.ok(validAckLinuxExport(elf.bytes, 'linux386'));
});

test('ACK PC/XT artifacts boot through the production 8086 disk loader', async t => {
    for (const [language, source] of Object.entries(programs)) {
        await t.test(language, async () => {
            const route = ackRouteFor(language, 'i8086', 'pc86');
            await bootPc86(route, ackDiskImage(await compile(source, route)), output);
        });
    }
});

test('ACK 8086 programs divide signed minima by one at both optimization levels', async t => {
    const source = `#include <limits.h>
#include <stdio.h>
volatile int min_word = INT_MIN, one_word = 1;
volatile long min_long = LONG_MIN, one_long = 1;
int main(void) {
    if (min_word / one_word != INT_MIN || min_word % one_word != 0) return 1;
    if (min_word / 1 != INT_MIN || min_word % 1 != 0) return 2;
    if (min_long / one_long != LONG_MIN || min_long % one_long != 0) return 3;
    puts("Signed division passed");
    return 0;
}
`;
    for (const optimize of [0, 1]) {
        await t.test(`DOS 8086 O${optimize}`, async () => {
            const bytes = await compile(source, ackRouteFor('c', 'i8086', 'msdos86'), {optimize});
            const run = await runDosProgram({bytes, maxSteps: 300000});
            assert.deepEqual([run.terminated, run.exitCode, run.screen], [true, 0, 'Signed division passed\r\n']);
        });
        await t.test(`PC/XT O${optimize}`, async () => {
            const route = ackRouteFor('c', 'i8086', 'pc86');
            await bootPc86(route, ackDiskImage(await compile(source, route, {optimize})), 'Signed division passed');
        });
    }
});

const em22BootRoute = ackArtifactExportRoutes('ack-em22').find(route => route.platform === 'pc86');
test('external EM22 floppies boot through the production 8086 disk loader', {
    skip: !em22BootRoute && 'requires the EM22 PC/XT package'
}, async () => {
    const source = [
        ' mes 2,2,2', ' exp $main', ' exp $puts', ' ina message', 'message',
        " rom 'EM22 boot fixture',0", ' pro $main,0', ' lae message', ' cal $puts',
        ' asp 2', ' loc 0', ' ret 2', ' end 0', ''
    ].join('\n');
    await bootPc86(ackRouteFor('ack-em22', null, 'pc86'),
        ackDiskImage(await compile(source, em22BootRoute)), 'EM22 boot fixture');
});

const pc86Lessons = examplesForCode.filter(example => example.language === 'ack-em22' && example.routes?.includes('ack:pc86'));
const em22LessonOutput = new Map([['hello', 'Hello, EM22!'], ['add', '7'], ['multiply', '9'],
    ['procedure', '8'], ['countdown', '321'], ['subtract', '5'], ['divide', '4'],
    ['remainder', '2'], ['mask', '5'], ['shift', '8'], ['local', '7'], ['branch', '6']]);
test('all EM22 Code examples boot and print their result on the PC/XT', async t => {
    const route = ackRouteFor('ack-em22', null, 'pc86');
    assert.equal(pc86Lessons.length, em22LessonOutput.size);
    for (const lesson of pc86Lessons) {
        await t.test(lesson.id, async () => {
            const result = em22LessonOutput.get(lesson.id.replace('ack-em22-pc86-', ''));
            assert.ok(result);
            await bootPc86(route, ackDiskImage(await compile(lesson.source, route)), result);
        });
    }
});

const em22CpmRoute = ackRouteFor('ack-em22', null, 'cpm');

async function bootCpm (source) {
    const {createZ80Target} = await import(new URL('z80-target-factory.js',
        pathToFileURL(packageSourceFile('bw-board/index.js'))));
    const rom = name => readFile(new URL(`../overlay/scratch-gui/static/roms/${name}`, import.meta.url));
    const [image, ccpBdos, bios] = await Promise.all([
        compile(source, em22CpmRoute), rom('cpm22-64k.bin'), rom('cpm-bios.bin')
    ]);
    const {detail} = await runMachineConfig(ackMachineConfig(em22CpmRoute), {
        fetcher: () => ({bytes: image}), dispatch: () => {}, controllerConsole: true
    });
    assert.equal(detail.slotId, 'cpmsys');
    assert.equal(detail.kind, 'z80');
    assert.equal(detail.machineView, 'controller');
    assert.equal(detail.name, 'ACK.COM');
    const {adapter} = await createZ80Target({cpmSystem: {
        ccpBdos, bios, files: {...detail.cpmFiles, [detail.name]: detail.bytes}
    }});
    let transcript = '';
    adapter.onSerial(byte => { transcript += String.fromCharCode(byte); });
    const advance = until => {
        for (let frame = 0; frame < 100; frame++) {
            adapter.advanceNs(10_000_000);
            if (until(transcript)) return;
        }
        assert.fail(`Expected CP/M to reach the next terminal prompt or output. Received ${JSON.stringify(transcript)}`);
    };
    const send = text => {
        for (const char of text) assert.equal(adapter.sendSerial(char.charCodeAt(0)), true);
    };
    advance(text => text.endsWith('A>'));
    send(`${detail.cpmLaunch}\r`);
    return {advance, send, wait: () => adapter.advanceNs(100_000_000), transcript: () => transcript.replaceAll('\r\n', '\n')};
}

test('all EM22 CP/M console lessons print through the Z80 bench serial port', {skip: !em22CpmRoute}, async t => {
    const lessons = examplesForCode.filter(example => example.language === 'ack-em22' &&
        example.routes?.includes('ack:cpm') && example.id !== 'ack-em22-cpm-keyboard');
    assert.deepEqual(new Set(lessons.map(lesson => lesson.id.replace('ack-em22-cpm-', ''))), new Set(em22LessonOutput.keys()));
    for (const lesson of lessons) {
        await t.test(lesson.id, async () => {
            const guest = await bootCpm(lesson.source);
            guest.advance(text => text.endsWith('A>') && text.includes('A>ACK'));
            const result = em22LessonOutput.get(lesson.id.replace('ack-em22-cpm-', ''));
            assert.ok(guest.transcript().split('\n').includes(result), guest.transcript());
        });
    }
});

test('EM22 CP/M waits for terminal input and returns to a prompt', {skip: !em22CpmRoute}, async () => {
    const lesson = examplesForCode.find(example => example.id === 'ack-em22-cpm-keyboard');
    const guest = await bootCpm(lesson.source);
    guest.advance(text => text.includes('Type a letter and press Enter'));
    guest.wait();
    assert.match(guest.transcript(), /Type a letter and press Enter\n$/);
    guest.send('Q\r');
    guest.advance(text => text.endsWith('A>') && text.includes('Type a letter and press Enter'));
    assert.match(guest.transcript(), /R\n+[\s\S]*A>$/);
});

const em22DosRoute = ackRouteFor('ack-em22', null, 'msdos86');
test('all EM22 DOS examples run as .COM programs and exit normally', {skip: !em22DosRoute}, async t => {
    const lessons = examplesForCode.filter(example => example.language === 'ack-em22' &&
        example.routes?.includes('ack:msdos86'));
    assert.deepEqual(new Set(lessons.map(lesson => lesson.id.replace('ack-em22-msdos86-', ''))),
        new Set(em22LessonOutput.keys()));
    for (const lesson of lessons) {
        await t.test(lesson.id, async () => {
            const image = await compile(lesson.source, em22DosRoute);
            const {detail} = await runMachineConfig(ackMachineConfig(em22DosRoute), {
                fetcher: () => ({bytes: image}), dispatch: () => {}
            });
            assert.equal(detail.slotId, 'com');
            assert.equal(detail.kind, 'i8086');
            const result = await runDosProgram({bytes: detail.bytes, maxSteps: 300000});
            assert.equal(result.terminated, true);
            assert.equal(result.exitCode, 0);
            assert.equal(result.screen, `${em22LessonOutput.get(lesson.id.replace('ack-em22-msdos86-', ''))}\r\n`);
        });
    }
});

test('ACK firmware executes in the exact STC part models', async t => {
    const [{createEmu8051Adapter}, {createEmu8051DebugTarget}, {BoardImpl}] = await Promise.all([
        importPackageSource('bw-board/emu8051-adapter'),
        importPackageSource('bw-board/emu8051-debug'),
        import(new URL('board.js', pathToFileURL(packageSourceFile('bw-board/index.js'))))
    ]);
    const {default: emu} = await import('../overlay/scratch-gui/src/lib/emu8051/emu8051.js');
    for (const [part, languages] of Object.entries({
        stc12c5a60s2: ['c', 'pascal'],
        stc15f2k60s2: Object.keys(programs),
        // ACK Pascal is offered on these two parts too (804a1570d).
        stc15w408as: ['c', 'pascal'],
        stc89c52rc: ['c', 'pascal']
    })) {
        for (const language of Object.keys(programs)) {
            const route = ackAvailableRoutes(language, part)[0];
            assert.equal(Boolean(route), languages.includes(language), `${part} ${language}`);
            if (!route) continue;
            await t.test(`${part} ${language}`, async () => {
                const compact = language === 'c' && part !== 'stc15f2k60s2';
                const expected = (compact ? 'OK' : output) + '\n';
                const bytes = await compile(compact ? compactC : programs[language], route);
                const {firmware} = ackFirmware(route, bytes, {device: 'pico', clock: 125000000});
                assert.equal(firmware.device, part);
                assert.equal(firmware.fCpu, 11059200);
                const wasm = await emu();
                const adapter = createEmu8051Adapter(wasm, {fosc: firmware.fCpu, part: firmware.device});
                try {
                    const board = new BoardImpl();
                    board.setNetlist([], []);
                    board.setPower(true);
                    adapter.attachBoard(board);
                    let serial = '';
                    adapter.onSerial(byte => { if (byte !== 13) serial += String.fromCharCode(byte); });
                    assert.equal(load8051Hex(wasm, firmware.text), 0);
                    const target = createEmu8051DebugTarget(wasm, {clockHz: firmware.fCpu});
                    try {
                        target.reset();
                        target.run();
                        for (let step = 0; step < 1200 && !serial.includes(expected); step++) target.runFor(250000);
                        assert.ok(serial.includes(expected), JSON.stringify(serial));
                    } finally {
                        target.detach();
                    }
                } finally {
                    adapter.destroy();
                }
            });
        }
    }
});

const mediaDir = process.env.BW_ACK_FREEDOS_MEDIA;
const dos386Programs = Object.entries(programs).map(([language, source]) => ({language, source, expected: output}));
const stackRelocationPrograms = [
    {language: 'fortran', entry: 'main.f', expected: 'ACK wasm Fortran',
        source: "      PROGRAM HELLO\n      WRITE (*, '(A)') 'ACK wasm Fortran'\n      END\n"},
    {language: 'algol68', entry: 'main.8', expected: 'ACK Algol 68',
        stdout: 'STARTING ...\nACK Algol 68\n\n ... AND YET ANOTHER ALGOL68 PROGRAM RUNS TO COMPLETION\n',
        source: '.PR POINT .PR\n.BEGIN PRINT(("ACK Algol 68", NEWLINE)) .END\n'}
];

const freedosTest = {skip: mediaDir ? false : 'Set BW_ACK_FREEDOS_MEDIA to the pinned FreeDOS and CWSDPMI files'};

async function compileDos386Program ({language, source, entry}) {
    if (!entry) return compile(source, ackRouteFor(language, 'i80386', 'msdos386'));
    // These frontends are in the package even before a Code route exposes them.
    const {createCompiler} = await loadAckCompiler();
    const compiler = createCompiler({timeoutMs: 90000});
    try {
        const {artifact, target} = await compiler.compile({language, target: 'msdos386',
            files: {[entry]: source}, entrypoints: [entry], output: 'hello.exe', optimize: 1});
        assert.equal(target, 'msdos386');
        return artifact;
    } finally {
        compiler.dispose();
    }
}

async function loadDos386GuestAssets () {
    const rom = name => readFile(new URL(`../overlay/scratch-gui/static/roms/${name}`, import.meta.url));
    const [disk, zip, bios, vgaRom] = await Promise.all([
        readFile(join(mediaDir, 'freedos-1200.img')), readFile(join(mediaDir, 'cwsdpmi.zip')),
        rom('free-386-bochs-bios.rom'), rom('free-386-vgabios-lgpl.bin')
    ]);
    return {floppy: new Blob([disk]), extender: new Blob([zip]), bios, vgaRom};
}

async function bootDos386Guest ({config, fetcher}, {bios, vgaRom}, options = {}) {
    const {createDebugTarget, applyMedia} = await importPackageSource('bw-board/index.js');
    const {detail} = await runMachineConfig(config, {fetcher, dispatch: () => {}});
    assert.equal(detail.machinePreset, 'freedos-vga');
    const {adapter, target} = await createDebugTarget('i80386', {profile: detail.machinePreset, ...options});
    const {machine} = adapter;
    const applied = applyMedia({kind: 'i80386', adapter, machine}, {
        bios, 'vga-rom': vgaRom, floppy: detail.bytes
    });
    assert.deepEqual(applied.errors, []);
    machine.reset();
    return {adapter, target};
}

function waitForDos386Guest ({adapter, target}, ready) {
    let rows = [];
    for (let batch = 0; batch < 900; batch++) {
        for (let step = 0; step < 20000; step++) adapter.machine.step();
        const bytes = target.readMem('mem', 0xb8000, 4000);
        const vga = String.fromCharCode(...bytes.filter((_, offset) => offset % 2 === 0));
        rows = Array.from({length: 25}, (_, row) => vga.slice(row * 80, (row + 1) * 80).trim()).filter(Boolean);
        const screen = rows.join('\n');
        assert.doesNotMatch(screen, /\bFault\b/i);
        if (ready(rows)) return rows;
    }
    assert.fail(`FreeDOS did not reach the expected prompt within 18,000,000 steps.\n${rows.join('\n')}`);
}

const atDosPrompt = rows => /^A:\\>/.test(rows.at(-1) || '');

async function checkDos386Programs (t, fixtures) {
    const assets = await loadDos386GuestAssets();
    for (const fixture of fixtures) {
        await t.test(fixture.language, async () => {
            const bytes = await compileDos386Program(fixture);
            const launch = await createAckFreedosGuest(bytes, assets.floppy, assets.extender);
            const guest = await bootDos386Guest(launch, assets);
            const rows = waitForDos386Guest(guest, rows => rows.includes(fixture.expected) && atDosPrompt(rows));
            assert.match(rows.join('\n'), /CWSDPMI/);
        });
    }
}

test('ACK DPMI executables print and return to the FreeDOS prompt on the Brickwright 386', freedosTest,
    t => checkDos386Programs(t, dos386Programs));
test('ACK DOS386 stack relocation returns Fortran and Algol programs to FreeDOS', freedosTest,
    t => checkDos386Programs(t, stackRelocationPrograms));

// The paths are relative to wasm/dos-execution-controls/dos386 in ACK run 47061141859's
// artifact 15700868109, built from 13eee468bcae3f8374efb3413ed8f4cd4b340a1b.
const dos386FixtureDir = process.env.BW_ACK_DOS386_FIXTURES;
const dos386FixtureHashes = {
    'preparation/RUNNER.COM': '16f0590d1b1a22fd79494e12e0f61640edce32e46481c076f07779fb3cb54f1d',
    'preparation/DPMIPRB.COM': '5ee31771b09f019f4e82a89d368790bc4ad85cfc430683a85ab7f54644244b99',
    'inputs/guest-exit-one.exe': '5e11f832d25fc388e22628bc4112edd4cc4da192a230b85826d1943ced5b1b5d'
};
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const dos386OutputNames = [
    'RESULT.BIN', 'STDOUT.TXT', 'STDERR.TXT', 'DPMI.BIN', 'DPMIOK.TXT', 'DPMIOUT.TXT', 'DPMIFAIL.TXT'
];
const readDosFiles = image => new Map(readDosFloppyFiles(image).map(({name, bytes}) =>
    [name.toUpperCase(), Buffer.from(bytes)]));

async function readDos386Fixture (name) {
    const bytes = await readFile(join(dos386FixtureDir, name));
    assert.equal(sha256(bytes), dos386FixtureHashes[name], name);
    return bytes;
}

test('ACK DOS386 records exact child statuses and output under FreeDOS', {
    skip: freedosTest.skip || (!dos386FixtureDir && 'Set BW_ACK_DOS386_FIXTURES to the archived ACK DOS386 fixture directory')
}, async t => {
    const [assets, runner, probe, exitOne] = await Promise.all([
        loadDos386GuestAssets(), readDos386Fixture('preparation/RUNNER.COM'),
        readDos386Fixture('preparation/DPMIPRB.COM'), readDos386Fixture('inputs/guest-exit-one.exe')
    ]);
    const extender = await readFreedosGuestPackage(assets.extender, {
        ...guestWebMedia.cwsdpmi, name: 'CWSDPMI', title: 'FreeDOS CWSDPMI',
        files: ['BIN/CWSDPMI.EXE']
    });
    const mediaSha256 = {
        freedos: sha256(Buffer.from(await assets.floppy.arrayBuffer())),
        cwsdpmi: sha256(extender[0].bytes), bios: sha256(assets.bios), vgaRom: sha256(assets.vgaRom)
    };
    assert.equal(mediaSha256.freedos, guestWebMedia.freedos14.sha256);
    assert.equal(mediaSha256.cwsdpmi, '2de899fecaa90632b8b9bdfc0305cb0375e59ae252c37e32d06c1ed3f98a8f44');

    const completion = 'BW-ACK-CHILD-DONE';
    const control = {language: 'exit-one control', expected: 'OK ', exitCode: 1, bytes: exitOne};
    for (const fixture of [...stackRelocationPrograms, control]) {
        await t.test(fixture.language, async t => {
            const bytes = fixture.bytes || await compileDos386Program(fixture);
            const launch = await createFreedosGuest(assets.floppy, {
                title: 'ACK FreeDOS child status qualification',
                readFiles: () => [...extender, {name: 'RUNNER.COM', bytes: runner},
                    {name: 'DPMIPRB.COM', bytes: probe}, {name: 'TEST.EXE', bytes}],
                startup: [
                    'CWSDPMI -p -s- > DPMIOUT.TXT',
                    'IF ERRORLEVEL 1 GOTO DPMIFAIL',
                    'DPMIPRB.COM',
                    'IF ERRORLEVEL 1 GOTO DPMIFAIL',
                    'ECHO READY>DPMIOK.TXT',
                    'RUNNER.COM',
                    'IF ERRORLEVEL 1 GOTO END',
                    `ECHO ${completion}`,
                    'GOTO END',
                    ':DPMIFAIL',
                    'ECHO FAILED>DPMIFAIL.TXT',
                    ':END'
                ]
            });
            // The Algol fixture checks the historical loader smoke profile without its separate x87 guard.
            const loaderSmokeProfile = fixture.language === 'algol68';
            const debuggerProfile = {preset: 'freedos-vga', rejectUnsupportedX87: !loaderSmokeProfile,
                scope: loaderSmokeProfile ? 'loader smoke with default x87 handling' : 'guarded child status'};
            t.diagnostic(JSON.stringify({debuggerProfile}));
            const guest = await bootDos386Guest(launch, assets,
                loaderSmokeProfile ? {} : {rejectUnsupportedX87: true});
            const before = guest.adapter.captureFloppy();
            const beforeFiles = readDosFiles(before);
            for (const name of dos386OutputNames) assert.equal(beforeFiles.has(name), false, name);

            let settled = false;
            let after;
            waitForDos386Guest(guest, rows => {
                if (!rows.includes(completion) || !atDosPrompt(rows)) {
                    settled = false;
                    return false;
                }
                if (!settled) {
                    settled = true;
                    return false;
                }
                try {
                    after = guest.adapter.captureFloppy();
                    return true;
                } catch (error) {
                    if (!/The floppy drive is busy/.test(error.message)) throw error;
                    return false;
                }
            });
            const files = readDosFiles(after);
            const rawOutputs = Object.fromEntries(dos386OutputNames.map(name =>
                [name, files.get(name)?.toString('hex') ?? null]));
            t.diagnostic(JSON.stringify({ackRevision: ackWasmManifest.source.revision, mediaSha256,
                fixturesSha256: dos386FixtureHashes, programSha256: sha256(bytes),
                inputFloppySha256: sha256(before), outputFloppySha256: sha256(after), rawOutputs}));

            assert.deepEqual(files.get('RESULT.BIN'), Buffer.from([fixture.exitCode ?? 0, 0]));
            const stdout = files.get('STDOUT.TXT')?.toString('latin1').replace(/\r\n/g, '\n');
            assert.equal(stdout, fixture.stdout ?? `${fixture.expected}\n`);
            assert.deepEqual(files.get('STDERR.TXT'), Buffer.alloc(0));
            assert.deepEqual(files.get('DPMIOK.TXT'), Buffer.from('READY\r\n'));
            assert.equal(files.has('DPMIOUT.TXT'), true);
            assert.equal(files.has('DPMIFAIL.TXT'), false);
            const dpmi = files.get('DPMI.BIN');
            assert.equal(dpmi?.length, 4);
            assert.equal(dpmi.readUInt16LE(0), 0);
            assert.equal(dpmi.readUInt16LE(2) & 1, 1);
        });
    }
});
