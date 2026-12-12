// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {createAssemblySession} from '../src/assembler/session.mjs';

function run(source, options = {}) {
    const vm = createAssemblyInterpreter(source, options);
    const trace = Array.from(vm.events, e => e.step).filter(Boolean);
    return {...vm.snapshot(), trace};
}
const lesson = name => readFile(new URL('../examples/assembler/nmos6502/' + name + '.bas', import.meta.url), 'utf8');

test('Model B reference captures match both 6502 source profiles', () => {
    execFileSync(process.execPath, [fileURLToPath(new URL('../qualification/assembler-mos/qualify.mjs', import.meta.url))]);
});

for (const assembler of ['nmos6502', 'w65c02']) {
    test(assembler + ' direct calls, nested and tail services preserve register and stack contracts', async () => {
        const direct = run('A%=65:X%=88:Y%=123:CALL &FFEE:CALL &FFE7:A%=13:CALL &FFE3', {assembler});
        assert.equal(direct.text, 'A\n\r\n\r');
        assert.deepEqual(direct.trace.map(t => [t.service, t.after.x, t.after.y, t.after.a, t.after.s, t.after.cycles]),
            [['OSWRCH',88,123,65,255,6], ['OSNEWL',88,123,13,255,6], ['OSASCI',88,123,13,255,6]]);
        const source = await lesson('mos');
        const {screen, trace, memory} = run(source, {assembler});
        assert.equal(memory[0x70], 72);
        assert.equal(memory[0x71], 7);
        assert.equal(String.fromCharCode(...screen.cells.slice(85, 90)), 'Hello');
        assert.equal(screen.calls, 13);
        assert.equal(trace.at(-1).service, 'OSASCI');
        assert.equal(trace.at(-1).after.done, true);
        assert.equal(trace.find(s => s.service).after.s, 0xfd);
        const edited = run(source.replace('Hello', 'Hallo').replace('EQUB 5', 'EQUB 4'), {assembler});
        assert.equal(edited.memory[0x70], 97);
        const decimal = run('DIM c% 7:P%=c%:[OPT 2:SED:SEI:JMP &FFEE]:CALL c%', {assembler});
        assert.equal(decimal.trace.at(-1).after.p & 12, 4);
    });

    test(assembler + ' input, Escape and OSWORD writes share the live worker', async t => {
        const s = await createAssemblySession(await lesson('line'), {assembler, input: 'Ax\x7fda\r\n'});
        t.after(() => s.stop());
        const stop = await s.resume('continue', {watches: [0x712]});
        assert.equal(stop.reason, 'write');
        assert.equal(stop.lastStep.service, 'OSWORD');
        assert.equal(stop.lastStep.after.y, 3);
        assert.deepEqual(stop.lastStep.writes.map(w => w.value), [65,100,97,13]);
        stop.memory.fill(0);
        stop.screen.cells.fill(0);
        const end = await s.resume();
        assert.equal(end.text, 'Name? Ax\x7fda\n\rHello, Ada\r\nLength 3\r\n');
        assert.equal(end.screen.cells[0], 78);
        assert.equal(end.memory[0x70], 3);
        const raw = run('CALL &FFE0:A%=126:CALL &FFF4:CALL &FFE0', {assembler, input: '\x1bZ'});
        assert.deepEqual(raw.trace.map(t => t.after.a), [27,126,90]);
        assert.equal(raw.trace[0].after.p & 1, 1);
        assert.equal(raw.trace[1].after.x, 255);
        assert.equal(raw.trace[2].after.p & 1, 0);
    });
}

test('virtual clock advances across calls, timeout is immediate and interval wraps at 40 bits', () => {
    const r = run(`X%=0:Y%=7:!&700=-2:?&704=255:A%=4:CALL &FFF1
A%=129:X%=5:Y%=0:CALL &FFF4
X%=0:Y%=7:A%=3:CALL &FFF1
X%=5:A%=1:CALL &FFF1`);
    assert.deepEqual([...r.memory.slice(0x700, 0x70a)], [3,0,0,0,0,5,0,0,0,0]);
    assert.equal(r.trace[1].after.y, 255);
    assert.equal(r.trace[1].after.p & 1, 1);
    const fresh = run('A%=1:X%=0:Y%=7:CALL &FFF1');
    assert.equal(fresh.memory[0x700], 0);
});

test('malformed blocks, unavailable services, budgets and exhausted input produce explicit faults', () => {
    for (const [preset, code] of [
        ['A%=1:X%=252:Y%=255', 'mos-block'],
        ['A%=5:X%=254:Y%=0', 'mos-block'],
        ['A%=0:X%=0:Y%=7:!&700=&1007FFFE', 'mos-block'],
        ['A%=0:X%=0:Y%=7:!&700=&100700', 'mos-block'],
        ['A%=0:X%=0:Y%=7:!&700=&20100720:?&704=31', 'mos-block'],
        ['A%=6:X%=0:Y%=7:!&700=&12340010', 'mos-unsupported'],
        ['A%=7:X%=0:Y%=7', 'mos-unsupported']
    ]) assert.throws(() => run(preset + '\nCALL &FFF1'), {code, pc: 0xfff1, line: 2});
    assert.throws(() => run('CALL &FFE0'), {code: 'mos-input'});
    assert.throws(() => run('A%=129:Y%=255:CALL &FFF4'), {code: 'mos-unsupported'});
    assert.throws(() => run('A%=99:CALL &FFF4'), {code: 'mos-unsupported'});
    assert.throws(() => run('CALL &FFEF'), /outside DIM/);
    assert.throws(() => run('CALL &FFEE', {assembler: 'z80'}), /outside DIM/);
    assert.throws(() => run('DIM c% 7:P%=c%:[OPT 2:JSR &FFEE:RTS]:CALL c%', {maxInstructions: 1}), {code: 'LIMIT'});
    assert.throws(() => run('PRINT SPC(65536);:CALL &FFE7'), {code: 'asm-output-limit'});
});
