// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';
import {importPackageSource} from './helpers/package-source.mjs';
import {asmExamplesFor} from '../overlay/scratch-gui/src/lib/bw-asm/examples.js';
import {armRunFor, imageFromIntelHex} from '../overlay/scratch-gui/src/lib/bw-asm/arm-image.js';
import {requestAssembly} from '../overlay/scratch-gui/src/lib/bw-asm/assemble-route.js';
import {examplesForCode, groupCodeExamples, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import examples from '../overlay/scratch-gui/src/lib/code-example-retro.js';

const hosted = process.env.BW_VERIFY_ASM_PROFILE_GALLERY === '1';
const eaterBoard = new URL('../overlay/scratch-gui/examples/eater6502-blink/circuit.json', import.meta.url);
const stcParts = {stc12c5a60s2: 0, stc12c5a16s2: 4, stc89c52rc: 2, stc15f2k60s2: 1, stc15w408as: 3, stc89c52: 2};
const assemble = (device, id) => {
    const source = examples.find(example => example.id === `asm-${id}`)?.source;
    assert.ok(source, id);
    return requestAssembly({device, source}, {hostedFetch: (url, opts) => fetch(url, {...opts, signal: AbortSignal.timeout(30000)})});
};

for (const machine of [...Object.keys(stcParts), 'pico', 'stm32f030', 'eater6502', 'z80', 'riscv32', 'i8086',
    'atmega328p', 'arduino-uno', 'arduino-nano']) {
    test(`${machine} offers at least twelve distinct ASM gallery titles`, () => {
        const catalog = examplesForCode.filter(example => matchesCodeExampleScope(example, {machine, language: 'asm'}));
        const all = [...catalog, ...asmExamplesFor(machine)];
        assert.ok(groupCodeExamples(all, example => example.label || example.title.en).length >= 12);
    });
}

for (const [part, id] of Object.entries(stcParts)) {
    test(`${part} ASM executes the carry, rotate, and lookup examples`, {skip: !hosted && 'set BW_VERIFY_ASM_PROFILE_GALLERY=1 to assemble on the hosted toolchain'}, async () => {
        const {default: emu} = await import('../overlay/scratch-gui/src/lib/emu8051/emu8051.js');
        for (const [lesson, expected] of [['carry', 254], ['bit-count', 3], ['lookup', 7]]) {
            const out = await assemble(part, `stc12c5a60s2-${lesson}`);
            assert.equal(out.target, part);
            const cpu = await emu();
            cpu._emu_init(1);
            cpu._emu_set_part(id);
            const hex = new TextDecoder().decode(out.bytes);
            assert.equal(cpu.ccall('emu_load_hex', 'number', ['string', 'number'], [hex, hex.length]), 0);
            cpu._emu_reset(0);
            cpu._emu_run(1000);
            assert.equal(cpu._emu_get_sfr(0x90), expected, lesson);
        }
    });
}

const armExpected = {'add': 7, 'subtract': 6, 'multiply': 12, 'shift': 22, 'mask': 1, 'bit-toggle': 165,
    'branch': 5, 'loop': 6, 'memory': 6, 'compare': 10, 'signed-byte': -3, 'subroutine': 42};
for (const [machine, catalog] of [['pico', 'pico'], ['stm32f030', 'stm32f030'], ['stm32g030', 'stm32f030']]) {
    test(`${machine} ARM gallery assembles and all twelve lessons write their results to SRAM`, {skip: !hosted && 'set BW_VERIFY_ASM_PROFILE_GALLERY=1 to assemble on the hosted toolchain'}, async () => {
        const {BoardImpl, createDebugTarget} = await importPackageSource('bw-board/index.js');
        for (const [lesson, expected] of Object.entries(armExpected)) {
            const out = await assemble(machine, `${catalog}-${lesson}`);
            const run = armRunFor(out.target);
            let program = imageFromIntelHex(new TextDecoder().decode(out.bytes), run.origin);
            if (run.kind === 'rp2040js') {
                if (program.length % 2) program = Uint8Array.of(...program, 0);
                program = new Uint16Array(program.buffer);
            }
            const board = new BoardImpl(3.3);
            board.setNetlist([], []);
            board.setPower(true);
            const {target, adapter} = await createDebugTarget(run.kind, {board, program,
                ...(run.kind === 'rp2040js' ? {clockHz: 125e6} : {})});
            adapter.advanceNs(100_000);
            // Both cores expose absolute byte addresses in their debugger memory API.
            const result = target.readMem('sram', 0x20000080, 4);
            assert.equal(Buffer.from(result).readInt32LE(), expected, lesson);
        }
    });
}

test('the 6502 ASM gallery links to the eight-LED example bench', async () => {
    const {extract6502Machine} = await importPackageSource('bw-board/m6502-extract.js');
    const board = JSON.parse(readFileSync(eaterBoard));
    const lessons = examples.filter(example => example.id.startsWith('asm-eater6502-') && example.id !== 'asm-eater6502-blink');
    assert.equal(lessons.length, 11);
    assert.ok(lessons.every(example => example.circuitId === 'eater6502-blink'));
    const config = extract6502Machine(board);
    assert.ok(config.ok, config.reasons.join('; '));
    assert.equal(config.chips.find(chip => chip.kind === 'via')?.at, 0x6000);
    assert.equal(board.parts.filter(part => /^led[0-7]$/.test(part.id) && part.kind === 'led').length, 8);
});

for (const [machine, expectedOutput] of [['eater6502', [18, 3]], ['z80', ['12\n', '03\n']]]) {
    test(`${machine} ASM subroutine and bit count reach their output devices`, {skip: !hosted && 'set BW_VERIFY_ASM_PROFILE_GALLERY=1 to assemble on the hosted toolchain'}, async () => {
        for (const [index, lesson] of ['subroutine', 'bit-count'].entries()) {
            const out = await assemble(machine, `${machine}-${lesson}`);
            if (machine === 'eater6502') {
                const {createM6502Adapter} = await importPackageSource('bw-board/m6502-adapter.js');
                const {extract6502Machine} = await importPackageSource('bw-board/m6502-extract.js');
                const {Circuit} = await loadCircuitModel(fileURLToPath(new URL('../', import.meta.url)));
                const data = JSON.parse(readFileSync(eaterBoard));
                const {ok, reasons, regions, chips} = extract6502Machine(data);
                assert.ok(ok, reasons.join('; '));
                const via = chips.find(chip => chip.kind === 'via');
                const circuit = Circuit.fromJSON(data);
                circuit.setPower(true);
                const adapter = createM6502Adapter({config: {clockHz: 1e6, regions, chips}, rom: out.bytes});
                adapter.attachBoard(circuit.board);
                adapter.advanceNs(1e6);
                const expected = expectedOutput[index];
                assert.equal(adapter.machine.chips[via.name].read(0), expected);
                for (let bit = 0; bit < 8; bit++) {
                    assert.equal(circuit.board.ledBrightnessNow(`led${bit}`) > 0.02, Boolean(expected & (1 << bit)),
                        `${lesson}: LED ${bit}`);
                }
            } else {
                const {createZ80Adapter} = await importPackageSource('bw-board/z80-adapter.js');
                const adapter = createZ80Adapter({rom: out.bytes});
                let output = '';
                adapter.onSerial(byte => { output += String.fromCharCode(byte); });
                adapter.advanceNs(10e6);
                assert.equal(output, expectedOutput[index]);
            }
        }
    });
}

test('RISC-V ASM runs the XOR and descending sum on the local guest', async () => {
    const {RiscV32Machine} = await importPackageSource('bw-board/riscv32-machine.js');
    for (const lesson of ['xor', 'countdown-sum']) {
        const {image, route} = await assemble('riscv32', `riscv32-${lesson}`);
        assert.equal(route, 'local');
        const machine = new RiscV32Machine({resetPc: image.entry});
        for (const {addr, bytes} of image.segments) machine.load(bytes, addr);
        machine.run(500);
        assert.equal(machine.halted, true);
        assert.equal(machine.output, '6\n');
    }
});
