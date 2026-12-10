// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {createAssemblySession} from '../src/assembler/session.mjs';

const lesson = await readFile(new URL('../examples/assembler/nmos6502/parameters.bas', import.meta.url), 'utf8');
function run(source) {
    const machine = createAssemblyInterpreter(source), calls = [];
    for (const {step} of machine.events) if (step?.after.done) calls.push(machine.snapshot().memory);
    return {...machine.snapshot(), calls};
}

test('source worker pauses inside the CALL lesson and validates data before returning to BASIC', async t => {
    const session = await createAssemblySession(lesson);
    t.after(() => session.stop());
    const paused = await session.resume('continue', {watches: [0x700]});
    assert.equal(paused.reason, 'write');
    assert.deepEqual([...paused.memory.slice(0x600, 0x60a)], [3, 0, 7, 4, 4, 7, 4, 16, 7, 129]);
    assert.equal(paused.memory[0x700], 42);
    assert.equal(paused.variables['total%'], 0);
    assert.deepEqual(paused.arrays['scores%'], {bounds: [2], values: [18, 24, 0]});
    paused.arrays['scores%'].values[0] = 99;
    paused.arrays['scores%'].bounds[0] = 1;
    const last = await session.resume('continue', {watches: [0x717]});
    assert.deepEqual([...last.memory.slice(0x710, 0x718)], [20, 7, 255, 4, 83, 117, 109, 58]);
    assert.equal(last.variables['label$'], 'Sum?');
    const back = await session.resume('basic');
    assert.equal(back.variables['total%'], 42);
    assert.equal(back.variables['label$'], 'Sum:');
    assert.deepEqual(back.arrays['scores%'], {bounds: [2], values: [18, 24, 42]});
    assert.equal(back.memory.slice(0x600, 0x2000).some(Boolean), false);
    assert.equal((await session.resume()).text, 'Sum:\r\n        42\r\n        42\r\n');
    assert.equal(run(lesson.replace('=18', '=240')).text, 'Sum:\r\n         8\r\n         8\r\n');
});

test('repeated calls share mirrors across aliases, preserving array shape and distinct scalar bindings', () => {
    const {text, calls, arrays} = run(`DIM c% 127
DIM a%(1,1),s$(1)
a%()=10,20,39,50
a%(1,0)+=1
a%=8
s$()="ab"
P%=c%
[OPT 2
LDA &601:STA &70:LDA &602:STA &71
LDY #0:LDA (&70),Y:CLC:ADC #1:STA (&70),Y
LDA &607:STA &70:LDA &608:STA &71
LDY #3:LDA #1:STA (&70),Y
RTS
]
FOR i%=1 TO 2
CALL c%,a%(1,0),a%(),s$(1),s$(),a%,a%,a%(1,0)
NEXT
DIM a%(1,1)
PRINT a%(1,0)
PRINT a%
PRINT s$(1)
PRINT DIM(a%())
PRINT DIM(a%(),2)`);
    assert.deepEqual(text.trim().split(/\s+/), ['42', '8', 'a', '2', '1']);
    assert.deepEqual(arrays['a%'].values, [10, 20, 42, 50]);
    assert.deepEqual(arrays['s$'].values, ['ab', 'a']);
    assert.equal(calls.length, 2);
    for (const [iteration, ram] of calls.entries()) {
        const pointer = i => new DataView(ram.buffer).getUint16(0x601 + i * 3, true);
        assert.equal(pointer(0), pointer(1) + 8);
        assert.equal(pointer(0), pointer(6));
        assert.equal(pointer(2), pointer(3) + 4);
        assert.equal(pointer(4), pointer(5));
        assert.equal(ram[pointer(0)], 41 + iteration);
    }
});

test('byte, signed word, fixed string and direct offsets use the same guest addresses', () => {
    const {text, calls, memory} = run(`DIM code% 63,p% 31
DIM b&(1)
b&()=-1,256
b&=257
!p%=&12345678
$(p%+8)="abc"
n%=-2
P%=code%
[OPT 2
LDA #&80:STA p%+3
LDA #90:STA p%+9
INC &700:INC &704:DEC &706:RTS
]
CALL code%,p%?1,n%,$(p%+8),!p%,?p%,p%!0,b&(),b&(1),b&
PRINT ~!p%
PRINT $(p%+8)
PRINT n%
PRINT b&(0)
PRINT b&(1)
PRINT b&`);
    assert.deepEqual(text.trim().split(/\s+/), ['80345678', 'aZc', '-1', '0', '0', '0']);
    assert.deepEqual([...calls[0].slice(0x600, 0x61c)], [9, 65, 32, 0, 0, 7, 4, 72, 32, 128,
        64, 32, 4, 64, 32, 0, 64, 32, 4, 4, 7, 0, 5, 7, 0, 6, 7, 0]);
    assert.deepEqual([...calls[0].slice(0x700, 0x704)], [255, 255, 255, 255]);
    assert.equal(memory[0x2049], 90);
});

test('a damaged count, type, pointer, capacity or terminator stops all mirrored copyback', () => {
    for (const [instruction, failure] of [
        ['INC &600', /damaged .*count/i], ['INC &601', /damaged .*descriptor/i],
        ['INC &606', /damaged .*descriptor/i], ['INC &70C', /damaged .*string descriptor/i],
        ['DEC &70E', /damaged .*string descriptor/i], ['INC &9001', /unterminated/i]
    ]) {
        const machine = createAssemblyInterpreter(`DIM c% 63
DIM a%(1)
n%=1:a%(1)=2:s$="hi"
$&9000="x"
P%=c%
[OPT 2:INC &700:INC &708:${instruction}:RTS]
CALL c%,n%,a%(),s$,$&9000
PRINT "unexpected"`);
        assert.throws(() => [...machine.events], failure);
        const snapshot = machine.snapshot();
        assert.equal(snapshot.text, '');
        assert.equal(snapshot.variables['n%'], 1);
        assert.equal(snapshot.arrays['a%'].values[1], 2);
        assert.equal(snapshot.variables['s$'], 'hi');
        assert.equal(snapshot.memory[0x700], 2);
        assert.equal(snapshot.memory[0x708], 3);
    }
});

test('invalid arguments fail before starting a CPU, with bounded array allocation and workspace', () => {
    for (const [statement, error] of [
        ['CALL c%,missing%', /undefined .*parameter/i], ['CALL c%,unallocated%()', /not dimensioned/],
        ['CALL c%,big%()', /workspace exhausted/], ['CALL c%,big%(1601)', /subscript/],
        ['CALL c%,big%(0,0)', /subscripts/], ['CALL c%,big%(-1)', /subscript/],
        ['CALL c%,real', /undefined .*parameter/i], ['CALL c%,?(-1)', /outside memory/],
        ['x=1E50:CALL c%,x', /real out of range/], ['x=1E-50:CALL c%,x', /real out of range/],
        ['CALL c%,!&FFFE', /boundary/], ['CALL c%,?&1FE', /boundary/],
        ['CALL c%,!&FE', /boundary/], ['CALL c%,?&600', /boundary/],
        ['CALL c%,!&5FF', /boundary/], ['CALL c%,?&1FFF', /boundary/],
        ['CALL c%,$&9000', /unterminated/i], ['DIM big%(1)', /Bad DIM/],
        ['DIM a%(-1)', /bound/], ['DIM a%(7000)', /cell limit/],
        ['DIM a%(99999999,99999999)', /cell limit/], ['PRINT DIM(big%(),2)', /dimension out of range/]
    ]) {
        const machine = createAssemblyInterpreter(`DIM c% 7
DIM big%(1600)
P%=c%
[OPT 2:INC &70:RTS]
${statement}`);
        assert.throws(() => [...machine.events], {message: error, line: 5});
        assert.equal(machine.snapshot().memory[0x70], 0);
    }
});

test('85 descriptors, all 6400 mirror bytes and 255-byte strings fit exactly', () => {
    const {calls, variables, arrays, memory} = run(`DIM c% 31
DIM grid%(1599)
s$=""
FOR i%=1 TO 255:s$+="Z":NEXT
P%=c%
[OPT 2
.table RTS
.last LDA #&80:STA &1FFF:RTS
]
CALL table,${Array(85).fill('A%').join(',')}
CALL last,grid%(),grid%(1599)
CALL table,s$`);
    assert.equal(calls[0][0x600], 85);
    assert.deepEqual([...calls[0].slice(0x6fd, 0x700)], [0, 7, 4]);
    assert.deepEqual([...calls[1].slice(0x600, 0x607)], [2, 0, 7, 4, 252, 31, 4]);
    assert.equal(arrays['grid%'].values[1599], -2147483648);
    assert.equal(calls[2][0x703], 255);
    assert.equal(variables['s$'], 'Z'.repeat(255));
    assert.equal(memory.slice(0x600, 0x2000).some(Boolean), false);
    assert.equal(memory[0x2000], 0x60);
});

test('both 6502 profiles expose five-byte real vectors and preserve untouched high precision', async t => {
    const source = `DIM code% 31
DIM r(5)
r()=0,1,-0.5,3.625,1/3,1+2^-32
P%=code%
[OPT 2:LDA &710:EOR #&80:STA &710:RTS]
CALL code%,r(3),r(),r(3)
PRINT r(3)
PRINT r(4)=1/3`;
    for (const assembler of ['nmos6502', 'w65c02']) {
        const session = await createAssemblySession(source, {assembler});
        t.after(() => session.stop());
        const hit = await session.resume('continue', {watches: [0x710]});
        assert.equal(hit.reason, 'write');
        assert.deepEqual([...hit.memory.slice(0x600, 0x60a)], [3, 15, 7, 5, 0, 7, 5, 15, 7, 5]);
        assert.deepEqual([...hit.memory.slice(0x700, 0x71e)], [
            0, 0, 0, 0, 0, 0x81, 0, 0, 0, 0, 0x80, 0x80, 0, 0, 0,
            0x82, 0xe8, 0, 0, 0, 0x7f, 0x2a, 0xaa, 0xaa, 0xab, 0x81, 0, 0, 0, 1
        ]);
        assert.equal(hit.arrays.r.values[3], 3.625);
        const end = await session.resume();
        assert.deepEqual(end.arrays.r.values, [0, 1, -0.5, -3.625, 1 / 3, 1 + 2 ** -32]);
        assert.deepEqual(end.text.trim().split(/\s+/), ['-3.625', '-1']);
        assert.equal(end.memory.slice(0x600, 0x2000).some(Boolean), false);
    }
});

test('the Model B CALL programs run unedited across both signs and all 255 real exponents', async () => {
    for (const [name, count, output] of [
        ['probe', 1, ['42', '42', 'sum:', '-3.625', '90', 'aZc']],
        ['alias', 1, ['15', '14', 'OX']], ['lifetime', 3, ['ab', '0', '77', '77']],
        ['reals', 510, ['1']], ['power', 510, ['1']]
    ]) {
        const source = await readFile(new URL('../qualification/assembler-6502/' + name + '.bas', import.meta.url), 'utf8');
        const machine = createAssemblyInterpreter(source);
        let calls = 0;
        for (const {step} of machine.events) if (step?.after.done) {
            if (count === 510) {
                const {memory} = machine.snapshot();
                assert.deepEqual([...memory.slice(0x700, 0x705)], [1 + (calls >> 1), calls % 2 ? 0xd0 : 0x50, 0, 0, 0]);
            }
            calls++;
        }
        assert.equal(calls, count);
        assert.deepEqual(machine.snapshot().text.trim().split(/\s+/), output);
    }
});
