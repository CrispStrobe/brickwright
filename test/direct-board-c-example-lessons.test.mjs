// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {test} from 'node:test';
import picoExamples from '../overlay/scratch-gui/src/lib/code-example-pico-c.js';
import stcExamples from '../overlay/scratch-gui/src/lib/code-example-stc-c.js';
import {importPackageSource} from './helpers/package-source.mjs';
import {codeLanguageRoutes, directCProfile} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';

const runProfile = 'bw-run-direct-c';
const language = 'c';
const stcMachines = ['stc12c5a60s2', 'stc12c5a16s2', 'stc15f2k60s2', 'stc15w408as', 'stc89c52rc', 'stc89c52'];

for (const [machine, examples] of [['pico', picoExamples], ...stcMachines.map(machine => [machine, stcExamples])]) {
    test(`${machine} offers twelve distinct native C lessons for the direct compiler`, () => {
        assert.ok(codeLanguageRoutes(language, machine, {remoteToolchains: true}).some(route => route.id === 'direct-c'));
        assert.equal(examples.length, 12);
        assert.equal(new Set(examples.map(example => example.source)).size, 12);
        for (const locale of ['en', 'de']) {
            assert.equal(new Set(examples.map(example => example.title[locale])).size, 12);
        }
        const registered = examplesForCode.filter(example => matchesCodeExampleScope(example, {machine, language, runProfile}));
        for (const example of examples) {
            assert.ok(registered.some(registeredExample => registeredExample.id === example.id), example.id);
            assert.deepEqual(example.routes, ['direct-c']);
            assert.equal(matchesCodeExampleScope(example, {machine: 'z80', language, runProfile}), false);
            assert.equal(matchesCodeExampleScope(example, {machine, language: 'asm', runProfile}), false);
        }
    });
}

const runHostedCompiler = process.env.BW_VERIFY_DIRECT_BOARD_C === '1';

async function compileFirmware(machine, source) {
    const {target, format} = directCProfile(machine, true);
    const response = await fetch('https://stc-compiler.vercel.app/compile', {
        method: 'POST', headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({code: source, language, target, format}), signal: AbortSignal.timeout(30000)
    });
    const firmware = await response.json();
    assert.ok(response.ok && firmware.base64, `${target}: ${JSON.stringify(firmware)}`);
    return Buffer.from(firmware.base64, 'base64');
}

test('hosted Pico C firmware pulses GP25 three times and writes to UART0', {skip: !runHostedCompiler && 'set BW_VERIFY_DIRECT_BOARD_C=1 to compile on the hosted service'}, async () => {
    const {createRp2040jsAdapter} = await importPackageSource('bw-board/rp2040js-adapter.js');
    const image = await compileFirmware('pico', picoExamples.find(example => example.id === 'c-pico-onboard-led').source);
    const padded = new Uint8Array((image.length + 1) & ~1);
    padded.set(image);
    const adapter = createRp2040jsAdapter({clockHz: 125e6});
    const levels = [];
    let output = '';
    adapter.onSerial(byte => { output += String.fromCharCode(byte); });
    adapter.loadProgram(new Uint16Array(padded.buffer));
    adapter.rp2040.gpio[25].addListener(level => { levels.push(level); });
    adapter.advanceNs(650e6);
    assert.deepEqual(levels.filter(level => level === 0 || level === 1).slice(-6), [1, 0, 1, 0, 1, 0]);
    assert.equal(output, 'LED pulse 1\r\nLED pulse 2\r\nLED pulse 3\r\nLED is off.\r\n');
});

for (const part of stcMachines) {
    test(`hosted ${part} C firmware drives P1.0 and reports each level over serial`, {skip: !runHostedCompiler && 'set BW_VERIFY_DIRECT_BOARD_C=1 to compile on the hosted service'}, async () => {
        const {createEmu8051Adapter} = await importPackageSource('bw-board/emu8051-adapter.js');
        const {default: createEmu8051} = await import('../overlay/scratch-gui/src/lib/emu8051/emu8051.js');
        const image = await compileFirmware(part, stcExamples.find(example => example.id === 'c-stc-port-pin').source);
        const cpu = await createEmu8051();
        const adapter = createEmu8051Adapter(cpu, {part, fosc: 11059200});
        const levels = [];
        let output = '';
        const expected = 'P1.0 high\r\nP1.0 low\r\nP1.0 high\r\n';
        assert.ok(adapter.onSerial(byte => { output += String.fromCharCode(byte); }));
        adapter.loadHex(image.toString('utf8'));
        for (let step = 0; step < 1000 && output !== expected; step++) {
            cpu._emu_run(200);
            const level = cpu._emu_get_sfr(0x90) & 1;
            if (level !== levels.at(-1)) levels.push(level);
        }
        assert.deepEqual(levels, [1, 0, 1]);
        assert.equal(output, expected);
    });
}
