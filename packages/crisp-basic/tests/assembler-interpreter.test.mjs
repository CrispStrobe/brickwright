// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {createAssemblyInterpreter, ASSEMBLY_LIMITS} from '../src/assembler/interpreter.mjs';
import {disasm6502} from '../src/assembler/bw-board/w65c02-disasm.js';
import {NMOS6502_OPCODES} from '../src/assembler/bw-board/nmos6502.js';

const demo = await readFile(new URL('../examples/assembler/nmos6502/multiply.bas', import.meta.url), 'utf8');
const run = (source, options) => {
    const machine = createAssemblyInterpreter(source, options);
    for (const event of machine.events) assert.ok(event.kind === 'basic' || event.kind === 'cpu');
    return machine.snapshot();
};

test('253 input pairs change actual ADC bytes, guest writes and six BASIC results', () => {
    const source = demo.replace('base%=7', 'INPUT ""base%');
    for (let n = 1; n <= 253; n++) {
        const operands = [], writes = [], returns = [];
        const machine = createAssemblyInterpreter(source, {
            input: n + '\n',
            onAssembly(row) {
                if (row.pc === 0x2007 && row.opt === 2) operands.push(...row.bytes);
            }
        });
        for (const {kind, step} of machine.events) {
            if (kind !== 'cpu') continue;
            for (const w of step.writes) if (w.address === 0x201f) writes.push(w.value);
            if (step.after.done) returns.push(step.after.result & 255);
        }
        const expected = [n, n + 2].flatMap(b => [6 * b & 255, 10 * b & 255, 0]);
        assert.deepEqual(operands, [0x69, n, 0x69, n + 2]);
        assert.deepEqual(writes, expected);
        assert.deepEqual(returns, expected);
        const {text, memory} = machine.snapshot();
        assert.equal(text, '\r\n' + expected.map(x => String(x).padStart(10) + '\r\n').join(''));
        assert.equal(memory[0x2008], n + 2);
    }
});

test('the source interpreter emits all documented forms with the same widths as the CPU', () => {
    let pc = 0x2000;
    const instructions = [], expected = [];
    for (const op of NMOS6502_OPCODES) {
        const decoded = disasm6502(a => [op, 0xd4, 0x83][a - pc], pc);
        instructions.push(op === 0 ? 'BRK' : decoded.text.replaceAll('$', '&'));
        const bytes = op === 0 ? [0] : decoded.bytes;
        expected.push(...bytes);
        pc += bytes.length;
    }
    const source = ['DIM c% 511', 'P%=c%', '[OPT 2', ...instructions, ']', 'END'].join('\n');
    const {memory, variables} = run(source);
    assert.equal(instructions.length, 151);
    assert.equal(variables['P%'], pc);
    assert.deepEqual([...memory.slice(0x2000, pc)], expected);
});

test('offset assembly tracks logical addresses, both passes and label drift', () => {
    const source = `DIM code% 31
FOR pass%=0 TO 2 STEP 2
P%=&4000:O%=code%
[OPT pass%+5
.entry LDX #2
.loop DEX:BNE loop:RTS
]
NEXT
PRINT ~P%;":";~O%
PRINT USR(code%) AND &FF00
END`;
    const {text, variables, memory} = run(source);
    assert.equal(variables.loop, 0x4002);
    assert.deepEqual([...memory.slice(0x2000, 0x2006)], [0xa2, 2, 0xca, 0xd0, 0xfd, 0x60]);
    assert.equal(text, '4000 A2 02\r\n4002 CA\r\n4003 D0 00\r\n4005 60\r\n' +
        '4000 A2 02\r\n4002 CA\r\n4003 D0 FD\r\n4005 60\r\n' +
        '      4006:2006\r\n         0\r\n');
    assert.throws(() => run(source.replace('&4000', '&4000+pass%')), /moved between passes/);
});

test('scalar procedure, self modification, CR strings and directives share fresh RAM', () => {
    const source = `DIM code% 15,buf% 15
P%=code%
n%=90
PROCmake(42)
PRINT USR(code%) AND 255
code%?1=128
PRINT USR(code%)<0
!buf%=&12345678
PRINT buf%?2
$buf%="Hi"
PRINT LEN($buf%)
PRINT buf%?2
P%=buf%
[OPT 2:EQUB 11:EQUW &1234:EQUD -1:EQUS "A:B"]
PRINT buf%?2
PRINT buf%?8
PRINT n%
END
DEF PROCmake(n%)
[OPT 2:LDA #n%:RTS]
ENDPROC`;
    const machine = createAssemblyInterpreter(source);
    const loads = [];
    for (const {step} of machine.events) if (step?.before.pc === 0x2000) loads.push(step.source);
    assert.equal(loads[0].line, 20);
    assert.equal(loads[1], null);
    const {text, variables, memory} = machine.snapshot();
    assert.deepEqual(text.trim().split(/\s+/).map(Number), [42, -1, 52, 2, 13, 18, 58, 90]);
    assert.deepEqual([...memory.slice(0x2010, 0x201a)], [11, 52, 18, 255, 255, 255, 255, 65, 58, 66]);
    variables['code%'] = memory[0x2000] = 0;
    assert.equal(machine.snapshot().variables['code%'], 0x2000);
    assert.equal(machine.snapshot().memory[0x2000], 0xa9);
    assert.equal(run('END').memory[0x2000], 0);
});

test('CALL clears the parameter count, USR preserves it, register arguments remain BASIC variables', () => {
    const {text, memory} = run(`DIM c% 31
P%=c%
[OPT 2:ADC #1:STA &72:LDX &600:RTS]
A%=39:X%=5:C%=1:Y%=2
?&600=7
PRINT ~USR(c%)
CALL c%
PRINT ?&600
PRINT A%+X%+Y%+C%`);
    assert.equal(text, '  20020729\r\n         0\r\n        47\r\n');
    assert.equal(memory[0x72], 41);
});

test('integer control flow, line mapping and print formatting', () => {
    const source = `10 n%=3
20 FOR j%=2 TO 0 STEP -1
30 IF j%<>1 THEN PRINT j%; ELSE PRINT "-";
40 NEXT
50 WHILE n%>0:n%-=1:ENDWHILE
60 REPEAT:n%+=1:UNTIL n%=3
70 IF n%=3 THEN
80 PRINT CHR$(65);TAB(7);~&FF,ASC("B")
90 ENDIF
100 END`;
    const machine = createAssemblyInterpreter(source);
    const events = [...machine.events];
    assert.deepEqual(events.filter(e => e.line === 4).map(e => e.basicLine), [40, 40, 40]);
    assert.equal(machine.snapshot().text, '         2-         0A\r\n       FF         66\r\n');
});

test('unsupported constructs, bounds and runtime failures retain source locations', () => {
    for (const statement of ['PRINT @%', 'PRINT TIME', 'PRINT RND(1)']) {
        assert.throws(() => run('10 REM example\n\n30 ' + statement),
            {line: 3, basicLine: 30, code: 'asm-unsupported'});
    }
    assert.throws(() => run('10 DIM c% 7\n20 P%=c%\n30 [OPT 2:LDA #256]'), {line: 3, basicLine: 30, column: 9});
    assert.throws(() => run('DIM c% 15\nP%=c%\n[OPT 2:BNE missing]'), /No such variable/);
    assert.throws(() => run('PRINT !65533'), /outside/);
    assert.throws(() => run('$65535="a"'), /exceeds memory/);
    assert.throws(() => run('PRINT $0'), /Unterminated/);
    assert.throws(() => run('INPUT x%'), /End of input/);
    assert.throws(() => run('x%=2147483647+1'), /32-bit/);
    assert.throws(() => run('PRINT 7 MOD 0'), /Division by zero/);
});

test('empty loops, guest calls, buffers and options are independently bounded', () => {
    for (const source of ['FOR i%=1 TO 200:NEXT', 'REPEAT:UNTIL FALSE', 'WHILE TRUE:ENDWHILE'])
        assert.throws(() => run(source, {maxStatements: 4}), {code: 'asm-statement-limit'});
    assert.throws(() => run('DIM c% 7:P%=c%\n[OPT 2:JMP c%]\nCALL c%', {maxInstructions: 5}),
        {code: 'LIMIT', line: 3, steps: 5});
    assert.throws(() => run('PRINT SPC(65536)'), {code: 'asm-output-limit'});
    assert.throws(() => run('PRINT SPC(2147483647)'), {code: 'asm-output-limit'});
    assert.throws(() => run(' '.repeat(ASSEMBLY_LIMITS.source + 1)), RangeError);
    for (const options of [{input: 'a'.repeat(65537)}, {input: '€'}, {maxStatements: 0}, {maxInstructions: 1000001}])
        assert.throws(() => run('END', options), RangeError);
});

test('real expressions, typed conversions, fractional steps and nine significant digits', () => {
    const {text} = run(`total=0
FOR x=0.25 TO 1 STEP 0.25
total+=x
NEXT
n%=-total:b&=total+256
PRINT total
PRINT n%
PRINT b&
PRINT INT(-total)
PRINT SQR(2^4)
PRINT SIN(RAD(90))
PRINT 1/3
PRINT 1.25E-6
PRINT 2147483647+1
PRINT 2147483645`);
    assert.deepEqual(text.trim().split(/\s+/), ['2.5', '-2', '2', '-3', '4', '1', '0.333333333',
        '1.25E-6', '2.14748365E9', '2.14748364E9']);
    assert.throws(() => run('PRINT 1/0'), /Division by zero/);
    assert.throws(() => run('PRINT SQR(-1)'), /finite number/);
    assert.throws(() => run('PRINT 1E300*1E300'), /finite number/);
});

test('recursive FN, local bindings and array parameters work inside an assembly expression', () => {
    const {variables, arrays, text, memory} = run(`DIM code% 31
DIM a(1)
a()=1.25,3.5
x=83:t=99
PROCscale(a(),2)
P%=code%
[OPT 2:LDA #FNproduct(a(),3):RTS]
PRINT USR(code%) AND 255
PRINT t
PRINT x
END
DEF PROCscale(b(),x)
LOCAL t
t=b(1)*x
b(1)=t
ENDPROC
DEF FNproduct(b(),x)
IF x=1 THEN =b(1)
=x*FNproduct(b(),x-1)`);
    assert.deepEqual(text.trim().split(/\s+/), ['42', '99', '83']);
    assert.deepEqual(arrays.a.values, [1.25, 7]);
    assert.equal(arrays.b, undefined);
    assert.equal(variables.t, 99);
    assert.equal(memory[0x2001], 42);
    assert.throws(() => run('PRINT FNloop(1)\nEND\nDEF FNloop(n)=FNloop(n+1)'), /depth limit/);
    assert.throws(() => run('PRINT FNbad(1)\nEND\nDEF FNbad(n)=n/0'), {line: 3});
});

test('string functions build bounded EQUS values, support translation and reject oversized repeats', () => {
    const {text, memory} = run(`DIM c% 63
lang%=1
P%=c%
[OPT 2:EQUS FNtr$("Hi",LEFT$("Hallo!",5)):EQUB 13]
PRINT $c%
PRINT INSTR($c%,"l",4)
PRINT MID$($c%,2,3)+RIGHT$($c%)
PRINT LEFT$("ab")
PRINT STRING$(3,"ab")
PRINT STR$~255
PRINT VAL("-2.5E1 kg")
END
DEF FNtr$(en$,de$)
IF lang%=1 THEN =de$
=en$`);
    assert.deepEqual([...memory.slice(0x2000, 0x2006)], [72, 97, 108, 108, 111, 13]);
    assert.deepEqual(text.trim().split(/\s+/), ['Hallo', '4', 'allo', 'a', 'ababab', 'FF', '-25']);
    assert.throws(() => run('PRINT STRING$(2147483647,"a")'), /255 bytes/);
});

test('single-value INPUT shares the cursor across quoted strings, lines and reals', () => {
    const {variables} = run('INPUT ""a$\nINPUT LINE ""b$\nINPUT ""x\nINPUT ""i%', {
        input: '  "say ""hi"", now"\r\n  left, right\n-1.25E2\n7\n'
    });
    assert.deepEqual(variables, {'a$': 'say "hi", now', 'b$': '  left, right', x: -125, 'i%': 7});
    assert.throws(() => run('INPUT x', {input: '1.2.3\n'}), /Expected real/);
    assert.throws(() => run('INPUT x%', {input: '1.2\n'}), /decimal integer/);
    assert.throws(() => run('INPUT LINE s$', {input: 'x'.repeat(256)}), /255 bytes/);
});
