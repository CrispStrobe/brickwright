import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {compileAvrWithLlvm, llvmAvrAvailable, LlvmAvrError, disposeAvrLlvmCompiler, AVR_LLVM_DEVICES}
    from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-avr.js';
import {sketchFirmware} from '../overlay/scratch-gui/src/lib/bw-debug/arduino-sketch.js';
import {parseIntelHex} from '../node_modules/bw-board/src/intel-hex.js';

// CrispLLVM fixtures/avr (main.c + calc.c), atmega328p-console profile at -Os, linked
// with the CrispLLVM AVR runtime (vectors/crt0, USART0 console, 32-bit helpers,
// compiler-rt builtins) and converted with CrispLLVM's elfToIntelHex.
const hex = readFileSync(new URL('fixtures/llvm/avr-console-fixture.hex', import.meta.url), 'utf8');
const avr = createRequire(import.meta.url)('avr8js');

const runOnUno = (text) => {
    const cpu = new avr.CPU(parseIntelHex(text, 0x8000), 0x900);
    cpu.data.fill(0xa5, 0x100);
    const usart = new avr.AVRUSART(cpu, avr.usart0Config, 16e6);
    let output = '';
    usart.onByteTransmit = b => { output += String.fromCharCode(b); };
    let last = -1, same = 0;
    while (cpu.cycles < 50e6 && same <= 4) {
        avr.avrInstruction(cpu);
        cpu.tick();
        same = cpu.pc === last ? same + 1 : 0;
        last = cpu.pc;
    }
    return {output, exitCode: cpu.data[0x3e]};
};

test('the Clang-built HEX runs on the Uno console engine with USART output and its exit code', () => {
    assert.deepEqual(runOnUno(hex), {output: 'sum=7\nscaled=-42\nratio=-1285714285714\ntally=1\n', exitCode: 42});
});

const record = {cacheName: 'bw-llvm-wasm-v1', targets: ['wasm32-unknown-unknown', 'atmega328p-console'],
    integrity: {manifest: {sha256: 'd'.repeat(64)}}, version: '0.2.0', id: 'crispllvm-wasm'};
const installed = async () => ({complete: true});
const compilerWith = (result, seen = []) => async () => ({compiler: {dispose () {}, submit: request => {
    seen.push(request);
    return {result: Promise.resolve(result), cancel () {}};
}}});

test('only ATmega328P boards with a pack that declares the target', () => {
    for (const device of AVR_LLVM_DEVICES) assert.equal(llvmAvrAvailable(device, record), true);
    assert.equal(llvmAvrAvailable('arduino-mega', record), false);
    assert.equal(llvmAvrAvailable('arduino-uno', {...record, targets: ['wasm32-unknown-unknown']}), false);
});

test('a successful build is delivered exactly like a built sketch', async () => {
    disposeAvrLlvmCompiler();
    const seen = [];
    const built = await compileAvrWithLlvm('int main(void){return 42;}', {device: 'arduino-uno', record, inspect: installed,
        createCompiler: compilerWith({ok: true, hex, artifact: new Uint8Array(4), sha256: 's', log: '', diagnostics: []}, seen)});
    assert.equal(seen[0].target, 'atmega328p-console');
    assert.equal(seen[0].opt, '-Os');
    assert.deepEqual({kind: built.kind, target: built.target, clockHz: built.clockHz},
        {kind: 'avr8js', target: 'arduino-uno', clockHz: 16000000});
    const firmware = sketchFirmware(built);
    assert.equal(firmware.text, hex);
    assert.equal(firmware.device, 'arduino-uno');
    assert.ok(built.bytes > 1000 && built.bytes < 32768);
    disposeAvrLlvmCompiler();
});

test('compile errors, a missing pack and an oversized image are refused by name', async () => {
    disposeAvrLlvmCompiler();
    await assert.rejects(compileAvrWithLlvm('x', {device: 'arduino-uno', record, inspect: async () => ({complete: false})}),
        e => e instanceof LlvmAvrError && e.reason === 'transport');
    const failing = {ok: false, stage: 'link', log: 'l', diagnostics: [{stage: 'link', severity: 'error', code: 'undefined-symbol',
        symbol: 'missing_helper', file: 'editor.c', message: 'undefined symbol: missing_helper'}]};
    await assert.rejects(compileAvrWithLlvm('x', {device: 'arduino-uno', record, inspect: installed, createCompiler: compilerWith(failing)}),
        e => e.reason === 'source' && e.message === 'editor.c: undefined symbol: missing_helper' && e.result === failing);
    disposeAvrLlvmCompiler();
    const big = Array.from({length: 2100}, (_, i) => `:10${(i * 16 & 0xffff).toString(16).padStart(4, '0').toUpperCase()}00${'00'.repeat(16)}00`).join('\n');
    await assert.rejects(compileAvrWithLlvm('x', {device: 'arduino-uno', record, inspect: installed,
        createCompiler: compilerWith({ok: true, hex: big, artifact: new Uint8Array(1), diagnostics: []})}),
        e => e.reason === 'source' && /needs 33600 bytes of flash/.test(e.message));
    disposeAvrLlvmCompiler();
});
