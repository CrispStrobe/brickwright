import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {ackAvailableRoutes, ackDiskImage, ackFirmware, ackMachineConfig, ackRouteFor, compileAck}
    from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {createAckFreedosGuest} from '../overlay/scratch-gui/src/lib/bw-lang/ack-freedos.js';
import {load8051Hex} from '../overlay/scratch-gui/src/lib/bw-asm/stc-image.js';
import {createI8086DosBench} from '../overlay/scratch-gui/src/lib/bw-debug/i8086-dos-bench.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {importPackageSource} from './helpers/package-source.mjs';

const loadCompiler = () => import('../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs');
const compile = (source, route) => compileAck(source, route, {
    loadCompiler, fetcher: () => assert.fail('ACK source must compile locally')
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

test('ACK PC/XT artifacts boot through the production 8086 disk loader', async t => {
    for (const [language, source] of Object.entries(programs)) {
        await t.test(language, async () => {
            const route = ackRouteFor(language, 'i8086', 'pc86');
            const image = ackDiskImage(await compile(source, route));
            const {detail} = await runMachineConfig(ackMachineConfig(route), {
                fetcher: () => ({bytes: image}), dispatch: () => {}
            });
            assert.equal(detail.slotId, 'disk');
            const guest = await createI8086DosBench({bytes: detail.bytes, variant: '8086', format: 'disk'});
            for (let step = 0; step < 300000; step++) {
                guest.step();
                if (step % 1024 === 0 && guest.screenText().some(line => line.includes(output))) break;
            }
            const screen = guest.screenText().join('\n');
            assert.match(screen, /ACKBOOT/);
            assert.match(screen, /ACK execution 42/);
        });
    }
});

test('ACK firmware executes in the exact STC part models and large HEX images load safely', async t => {
    const {createEmu8051Adapter, createEmu8051DebugTarget, BoardImpl} = await importPackageSource('bw-board/index.js');
    const {default: emu} = await import('../overlay/scratch-gui/src/lib/emu8051/emu8051.js');
    for (const [part, languages] of Object.entries({
        stc12c5a60s2: ['c', 'pascal'],
        stc15f2k60s2: Object.keys(programs),
        stc15w408as: ['c'],
        stc89c52rc: ['c']
    })) {
        for (const language of Object.keys(programs)) {
            const route = ackAvailableRoutes(language, part)[0];
            assert.equal(Boolean(route), languages.includes(language), `${part} ${language}`);
            if (!route) continue;
            await t.test(`${part} ${language}`, async () => {
                const compact = language === 'c' && part !== 'stc15f2k60s2';
                const expected = (compact ? 'OK' : output) + '\n';
                const bytes = await compile(compact ? compactC : programs[language], route);
                if (part === 'stc15f2k60s2' && language === 'modula2') assert.ok(bytes.length > 65536);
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
test('ACK DPMI runs all four executables under FreeDOS and CWSDPMI on the Brickwright 386', {
    skip: mediaDir ? false : 'Set BW_ACK_FREEDOS_MEDIA to the pinned FreeDOS and CWSDPMI files'
}, async t => {
    const {createDebugTarget, applyMedia} = await importPackageSource('bw-board/index.js');
    const floppy = new Blob([await readFile(`${mediaDir}/freedos-1200.img`)]);
    const extender = new Blob([await readFile(`${mediaDir}/cwsdpmi.zip`)]);
    const rom = name => readFile(new URL(`../overlay/scratch-gui/static/roms/${name}`, import.meta.url));
    const bios = await rom('free-386-bochs-bios.rom');
    const vgaRom = await rom('free-386-vgabios-lgpl.bin');
    for (const [language, source] of Object.entries(programs)) {
        await t.test(language, async () => {
            const route = ackRouteFor(language, 'i80386', 'msdos386');
            const {config, fetcher} = await createAckFreedosGuest(await compile(source, route), floppy, extender);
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
            let screen = '';
            for (let batch = 0; batch < 900; batch++) {
                for (let step = 0; step < 20000; step++) machine.step();
                screen = checkVga();
                if (screen.includes(output)) break;
            }
            assert.match(screen, /CWSDPMI/);
            assert.match(screen, /ACK execution 42/);
        });
    }
});
