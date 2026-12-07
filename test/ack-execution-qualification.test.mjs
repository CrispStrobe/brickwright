import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import test from 'node:test';
import {ackArtifactExportRoutes, ackAvailableRoutes, ackDiskImage, ackFirmware, ackMachineConfig, ackRouteFor, compileAck,
    validAckLinuxExport}
    from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {compileCowgol, cowgolEmExportRoute, linkCowgolEm} from '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';
import {createCowgolWasmToolchain} from '../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js';
import {createAckFreedosGuest} from '../overlay/scratch-gui/src/lib/bw-lang/ack-freedos.js';
import {load8051Hex} from '../overlay/scratch-gui/src/lib/bw-asm/stc-image.js';
import {runDosProgram} from '../overlay/scratch-gui/src/lib/bw-debug/dos-compile.js';
import {createI8086DosBench} from '../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js';
import {examplesForCode} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {importPackageSource, packageSourceFile} from './helpers/package-source.mjs';
import {loadAckCompiler} from './helpers/ack-wasm-package.mjs';

const compile = (source, route, options) => compileAck(source, route, {
    ...options, loadCompiler: loadAckCompiler, fetcher: () => assert.fail('ACK source must compile locally')
});
const output = 'ACK execution 42';
const programs = {
    c: `#include <stdio.h>
int main(void) {
    volatile unsigned int answer = 6;
    if (answer * 7 == 42) puts("${output}");
    return 0;
}`,
    pascal: `program verify(output); var n:integer; begin n:=6; if n*7=42 then writeln('${output}') end.`,
    modula2: `MODULE Verify; FROM InOut IMPORT WriteString, WriteLn;
VAR n: INTEGER; BEGIN n:=6; IF n*7=42 THEN WriteString('${output}'); WriteLn END END Verify.`,
    'ack-basic': `10 PRINT "${output}"\n20 END\n`
};
const compactC = `#define SCON (*(volatile unsigned char *)0xFF98)
#define SBUF (*(volatile unsigned char *)0xFF99)
static void send(unsigned char b) { while (!(SCON & 2)) {} SCON &= 253; SBUF=b; }
int main(void) { volatile unsigned int x=21; send(x+x==42 ? 79 : 88); send(75); send(10); return 0; }`;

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
        source: '.PR POINT .PR\n.BEGIN PRINT(("ACK Algol 68", NEWLINE)) .END\n'}
];

const freedosTest = {skip: mediaDir ? false : 'Set BW_ACK_FREEDOS_MEDIA to the pinned FreeDOS and CWSDPMI files'};

async function checkDos386Programs (t, fixtures) {
    const {createDebugTarget, applyMedia} = await importPackageSource('bw-board/index.js');
    const floppy = new Blob([await readFile(`${mediaDir}/freedos-1200.img`)]);
    const extender = new Blob([await readFile(`${mediaDir}/cwsdpmi.zip`)]);
    const rom = name => readFile(new URL(`../overlay/scratch-gui/static/roms/${name}`, import.meta.url));
    const bios = await rom('free-386-bochs-bios.rom');
    const vgaRom = await rom('free-386-vgabios-lgpl.bin');
    for (const {language, source, expected, entry} of fixtures) {
        await t.test(language, async () => {
            let bytes;
            if (entry) {
                // These frontends are in the package even before a Code route exposes them.
                const {createCompiler} = await loadAckCompiler();
                const compiler = createCompiler({timeoutMs: 90000});
                try {
                    const {artifact, target} = await compiler.compile({language, target: 'msdos386',
                        files: {[entry]: source}, entrypoints: [entry], output: 'hello.exe', optimize: 1});
                    assert.equal(target, 'msdos386');
                    bytes = artifact;
                } finally {
                    compiler.dispose();
                }
            } else {
                bytes = await compile(source, ackRouteFor(language, 'i80386', 'msdos386'));
            }
            const {config, fetcher} = await createAckFreedosGuest(bytes, floppy, extender);
            const {detail} = await runMachineConfig(config, {fetcher, dispatch: () => {}});
            assert.equal(detail.machinePreset, 'freedos-vga');
            const result = await createDebugTarget('i80386', {profile: detail.machinePreset});
            const machine = result.adapter.machine;
            const applied = applyMedia({kind: 'i80386', adapter: result.adapter, machine}, {
                bios, 'vga-rom': vgaRom, floppy: detail.bytes
            });
            assert.deepEqual(applied.errors, []);
            machine.reset();
            const checkVga = () => {
                const bytes = result.target.readMem('mem', 0xb8000, 4000);
                return String.fromCharCode(...bytes.filter((_, offset) => offset % 2 === 0));
            };
            let rows = [];
            for (let batch = 0; batch < 900; batch++) {
                for (let step = 0; step < 20000; step++) machine.step();
                rows = Array.from(checkVga().matchAll(/.{80}/g), row => row[0].trim()).filter(Boolean);
                if (rows.some(row => /\bFault\b/i.test(row)) ||
                    (rows.includes(expected) && rows.at(-1)?.startsWith('A:\\>'))) break;
            }
            const screen = rows.join('\n');
            assert.match(screen, /CWSDPMI/);
            assert.doesNotMatch(screen, /\bFault\b/i);
            assert.ok(rows.includes(expected), screen);
            assert.match(rows.at(-1), /^A:\\>/);
        });
    }
}

test('ACK DPMI executables print and return to the FreeDOS prompt on the Brickwright 386', freedosTest,
    t => checkDos386Programs(t, dos386Programs));
test('ACK DOS386 stack relocation returns Fortran and Algol programs to FreeDOS', freedosTest,
    t => checkDos386Programs(t, stackRelocationPrograms));
