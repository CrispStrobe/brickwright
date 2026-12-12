import {test} from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync, execFileSync} from 'node:child_process';
import {mkdtempSync, rmSync, readFileSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createDebugTarget} from 'bw-board';
import {importPackageSource} from './helpers/package-source.mjs';
import SB3Creator from '../overlay/scratch-gui/src/lib/sb3-creator.js';
import examples from '../overlay/scratch-gui/src/lib/code-example-machine-pseudocode.js';
import {lowerMachineBlockProject, lowerMachinePseudocode, machinePseudocodeProfileFor} from '../overlay/scratch-gui/src/lib/machine-pseudocode.js';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {requestRiscvCBuild} from '../overlay/scratch-gui/src/lib/bw-asm/assemble-route.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';

const z80 = new Map([
    ['first-led', [1]], ['two-leds', [1, 3]], ['separate-leds', [1, 9]], ['all-off', [1, 3, 1, 0]],
    ['pulse', [4, 0]], ['blink-three', [1, 0, 1, 0, 1, 0]], ['alternate', [2, 0, 4, 0, 2, 0, 4, 0]],
    ['walk', [1, 0, 2, 0, 4, 0, 8]], ['threshold', [4]], ['until-zero', [8]], ['toggle', [2, 0]],
    ['nested', [1, 0, 1, 0, 8, 0, 1, 0, 1, 0, 8, 0]]
]);
const riscv = new Map([
    ['greeting', 'Hello from RISC-V!\n'], ['multiple', 'First line\nSecond line\n'],
    ['variable', '7\n'], ['change', '7\n'], ['sum', '42\n'], ['multiply', '42\n'],
    ['choice', 'Low\n'], ['repeat', 'Again\nAgain\nAgain\n'], ['until', '3\n2\n1\nGo!\n'],
    ['nested', '6\n'], ['signed', '-3\n'], ['stop', 'Done\n']
]);
const lessonId = ({id, machine}) => id.slice(('pseudocode-' + machine + '-').length);
const endpoint = 'https://stc-compiler.vercel.app';

test('Pseudocode profiles expose their actual simulators and twelve source examples each', () => {
    for (const [machine, expected] of [['z80', z80], ['riscv32', riscv]]) {
        const {id} = machinePseudocodeProfileFor(machine);
        assert.deepEqual(codeLanguageRoutes('pseudocode', machine).map(route => [route.id, route.available]), [[id, true]]);
        assert.equal(codeLanguageRoutes('pseudocode', machine, {remoteToolchains: false})[0].available, false);
        const shown = examplesForCode.filter(example => example.routes?.includes(id) &&
            matchesCodeExampleScope(example, {machine, language: 'pseudocode', runProfile: id}));
        assert.equal(new Set(shown.map(example => example.title)).size, 12);
        for (const example of shown) {
            assert.ok(expected.has(lessonId(example)));
            assert.match(lowerMachinePseudocode(SB3Creator, example.source, machine), /main\(/);
        }
    }
    assert.equal(codeLanguageRoutes('pseudocode', 'riscv32', {riscvHosted: false})[0].available, false);
    assert.throws(() => lowerMachinePseudocode(SB3Creator, examples[0].source, 'riscv32'), /DEVICE declaration/);
    assert.throws(() => lowerMachinePseudocode(SB3Creator,
        'DEVICE RISCV32\nPIN red = PA0 OUTPUT\nWHEN flag clicked:\n  turn on red\n', 'riscv32'), {reason: 'source'});
});

test('W65C02 lowers its Eater 6502 gallery source on the shared VIA route', () => {
    const device = 'w65c02';
    const {id} = machinePseudocodeProfileFor(device);
    assert.deepEqual(codeLanguageRoutes('pseudocode', device).map(route => route.id), [id]);
    const scope = {machine: device, language: 'pseudocode', runProfile: id};
    const example = examplesForCode.find(item => item.id === 'eater6502-pseudocode-gpio-power-light');
    assert.ok(matchesCodeExampleScope(example, scope));
    const canonical = lowerMachinePseudocode(SB3Creator, example.source, 'eater6502');
    assert.match(canonical, /main\(/);
    assert.equal(lowerMachinePseudocode(SB3Creator, example.source, device), canonical);
    assert.equal(lowerMachinePseudocode(SB3Creator, example.source.replace(/DEVICE EATER6502/i, 'DEVICE W65C02'), device),
        canonical);
    assert.throws(() => lowerMachinePseudocode(SB3Creator, 'DEVICE Z80\nWHEN flag clicked:\n  wait 1 second\n', device),
        /DEVICE declaration/);
});

test('Z80 refuses source outside the executable ROM and I/O contract', () => {
    const source = body => 'DEVICE Z80\n' + body + '\n';
    const lower = (body, options) => lowerMachinePseudocode(SB3Creator, source(body), 'z80', options);
    assert.throws(() => lower('WHEN flag clicked:\n  print "Hello"'), /no terminal output/);
    assert.throws(() => lower('WHEN flag clicked:\n  wait 1 second\nWHEN flag clicked:\n  wait 1 second'),
        /requires one WHEN flag clicked script/);
    assert.throws(() => lower('PIN light = IN2 OUTPUT\nWHEN flag clicked:\n  turn on light'), /must use OUT0/);
    assert.throws(() => lower('PIN light = OUT2 OUTPUT\nWHEN flag clicked:\n  set level to (read light)'),
        /no C equivalent for "read light"/);
    const input = 'PIN switch1 = IN3 INPUT\nWHEN flag clicked:\n  set level to (read switch1)';
    assert.throws(() => lower(input, {z80Ports: []}), /requires a port 0 input buffer/);
    assert.match(lower(input, {z80Ports: [{kind: 'buffer', at: 0}]}), /BW_PORT_IN >> 3/);
});

const hostedZ80 = process.env.BW_VERIFY_PSEUDOCODE_Z80_HOSTED === '1';
// CI's unit job installs these tools for this file's shard and sets BW_REQUIRE_NATIVE_TOOLCHAINS=1:
// there a missing tool FAILS the test instead of skipping it (test/gate-shapes.test.mjs, AMBIENT-BINDING).
const requireNativeTools = process.env.BW_REQUIRE_NATIVE_TOOLCHAINS === '1';
const nativeSdcc = ['sdcc', 'makebin'].every(tool => spawnSync(tool, ['--version']).error?.code !== 'ENOENT');

async function z80Rom (source) {
    if (hostedZ80) {
        const response = await fetch(endpoint + '/compile', {
            method: 'POST', headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({code: source, language: 'c', target: 'z80', format: 'bin'}),
            signal: AbortSignal.timeout(60000)
        });
        const result = await response.json();
        assert.ok(response.ok && result.success, JSON.stringify(result));
        return Buffer.from(result.base64, 'base64');
    }
    const directory = mkdtempSync(join(tmpdir(), 'bw-sdcc-z80-pseudocode-'));
    try {
        writeFileSync(join(directory, 'main.c'), source);
        execFileSync('sdcc', ['-mz80', '--code-loc', '0x0200', '--data-loc', '0x8000', 'main.c'], {cwd: directory});
        execFileSync('makebin', ['-s', '32768', 'main.ihx', 'main.bin'], {cwd: directory});
        return readFileSync(join(directory, 'main.bin'));
    } finally {
        rmSync(directory, {recursive: true, force: true});
    }
}

test('Z80 Pseudocode runs all twelve lessons and drives the wired bench latch', {
    skip: !hostedZ80 && !nativeSdcc && !requireNativeTools && 'SDCC and makebin are required for local qualification'
}, async t => {
    const {extractZ80Machine} = await importPackageSource('bw-board/z80-extract.js');
    const {createZ80Adapter} = await importPackageSource('bw-board/z80-adapter.js');
    const circuit = new URL('../overlay/scratch-gui/examples/z80-pd-bench/circuit.json', import.meta.url);
    const {ok, reasons, regions, ports} = extractZ80Machine(JSON.parse(readFileSync(circuit, 'utf8')));
    assert.ok(ok, reasons.join('; '));
    await t.test('IN3 reads the wired input buffer and controls OUT2', async () => {
        const input = 'DEVICE Z80\nPIN switch1 = IN3 INPUT\nPIN led = OUT2 OUTPUT\nWHEN flag clicked:\n' +
            '  FOREVER:\n    IF (read switch1) = 1 THEN:\n      turn on led\n    ELSE:\n      turn off led\n';
        const rom = await z80Rom(lowerMachinePseudocode(SB3Creator, input, 'z80', {z80Ports: ports}));
        const adapter = createZ80Adapter({config: {clockHz: 7_372_800, regions, ports}, rom});
        const buffer = ports.find(port => port.kind === 'buffer' && port.at === 0);
        let switchHigh = false;
        let ledHigh = false;
        adapter.attachBoard({
            advanceTo () {},
            readPin: name => name === buffer.name + '.1a3' && switchHigh,
            setPin (name, _drive, high) {
                if (name === 'latch1.Q2') ledHigh = high;
            }
        });
        for (const value of [false, true, false]) {
            switchHigh = value;
            adapter.advanceNs(10_000_000);
            assert.equal(ledHigh, value);
        }
    });
    const z80Examples = examples.filter(item => item.machine === 'z80');
    const blinkThree = z80Examples.find(example => lessonId(example) === 'blink-three');
    const runs = [...z80Examples, {...blinkThree, fromBlocks: true, title: 'Blink three times from serialized Blocks'}];
    for (const example of runs) {
        await t.test(example.title, async () => {
            let code;
            if (example.fromBlocks) {
                const editor = new SB3Creator();
                const {targets, stc} = editor.parse(example.source);
                const project = {...JSON.parse(JSON.stringify({targets})), stc};
                code = lowerMachineBlockProject(new SB3Creator(), project, 'z80', {z80Ports: ports});
            } else {
                code = lowerMachinePseudocode(SB3Creator, example.source, example.machine);
            }
            const rom = await z80Rom(code);
            assert.equal(rom[0], 0xc3);
            const adapter = createZ80Adapter({config: {clockHz: 7_372_800, regions, ports}, rom});
            const reads = [];
            let pins = 0;
            adapter.attachBoard({
                advanceTo () {},
                setPin (name, _drive, high) {
                    const bit = /^latch1\.Q([0-7])$/.exec(name);
                    if (!bit) return;
                    const mask = 1 << Number(bit[1]);
                    pins = high ? pins | mask : pins & ~mask;
                }
            });
            const latch = adapter.machine.chips.latch1;
            const write = latch.write.bind(latch);
            latch.write = (register, byte) => {
                write(register, byte);
                assert.equal(pins, byte, 'latch pins did not follow OUT port 0');
                if (reads.at(-1) !== pins) reads.push(pins);
            };
            for (let frame = 0; frame < 100; frame++) adapter.advanceNs(10_000_000);
            if (reads[0] === 0) reads.shift();
            assert.deepEqual(reads, z80.get(lessonId(example)));
        });
    }
});

test('Hosted RISC-V Pseudocode executes all twelve lessons with the expected guest output', {
    skip: process.env.BW_VERIFY_PSEUDOCODE_RISCV_HOSTED !== '1' && 'Opt in to the hosted compiler'
}, async t => {
    for (const example of examples.filter(item => item.machine === 'riscv32')) {
        await t.test(example.title, async () => {
            const source = lowerMachinePseudocode(SB3Creator, example.source, example.machine);
            const artifact = await requestRiscvCBuild({source, route: 'server', endpoint, hostedTarget: 'riscv32-gcc'});
            assert.equal(artifact.route, 'hosted');
            const {adapter} = await createDebugTarget('riscv32', {image: artifact.image});
            const bytes = [];
            adapter.onSerial(byte => bytes.push(byte));
            for (let frame = 0; frame < 100 && !adapter.exited(); frame++) adapter.advanceNs(5_000_000);
            assert.equal(adapter.exited(), true);
            assert.equal(adapter.exitCode(), 0);
            assert.equal(Buffer.from(bytes).toString('utf8').replace(/\r/g, ''), riscv.get(lessonId(example)));
        });
    }
});
