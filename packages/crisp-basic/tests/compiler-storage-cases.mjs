// SPDX-License-Identifier: BSD-3-Clause
// Bounded regressions for storage extensions, independently checked in BBCSDL.
import assert from 'node:assert/strict';
import test from 'node:test';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {registerCompilerParity} from './compiler-parity-runner.mjs';
import {build, execute, workspace} from './compiler-regression-helpers.mjs';

export function registerCompilerStorage({name, createSession, numericProfile, saturatingSlice = false}) {
const testCase = (title, fn) => test(`${name}: ${title}`, fn);
const sliceProgram = cases => cases.map(([operator, args, rhs, initial = 'abcdef']) =>
    `s$="${initial}":${operator}(s$,${args})="${rhs}":PRINT "[";s$;"]"\n`).join('') + 'END\n';

registerCompilerParity({
    name, createSession, numericProfile,
    fixtures: [
        {
            name: 'byte storage uses checked integer conversion before low-byte wrap',
            source: `a&=257:b&=-1:DIM c&(1):c&(1)=300
PRINT ;a&;":";b&;":";c&(1)
a&=2147483647:PRINT ;a&
a&=-2147483648:PRINT ;a&
a&=2147483647.9:PRINT ;a&
a&=-2147483648.9:PRINT ;a&
a&=257.9:PRINT ;a&
a&=-0.9:PRINT ;a&
a&=250:a&+=10:PRINT ;a&
END
`
        },
        {
            name: 'same-type byte numeric string and array-element SWAP',
            source: `a%=1:b%=2:SWAP a%,b%:PRINT ;a%;":";b%
a&=255:b&=2:SWAP a&,b&:PRINT ;a&;":";b&
a=1.25:b=2.5:SWAP a,b:PRINT ;a;":";b
a#=1.25:b#=2.5:SWAP a#,b#:PRINT ;a#;":";b#
s$="abc":t$="xyz":SWAP s$,t$:PRINT s$;":";t$
SWAP s$,s$:PRINT s$
DIM v%(1):v%(0)=3:v%(1)=4:SWAP v%(0),v%(1):PRINT ;v%(0);":";v%(1)
DIM bytes&(1):bytes&(0)=1:bytes&(1)=255:SWAP bytes&(0),bytes&(1):PRINT ;bytes&(0);":";bytes&(1)
END
`
        },
        {
            name: 'short and clipped LEFT and RIGHT replacements',
            source: sliceProgram([
                ['LEFT$', '4', 'X'], ['RIGHT$', '4', 'X'],
                ['RIGHT$', '9', '12345678'], ['RIGHT$', '1', 'XY'],
                ['LEFT$', '4', ''], ['RIGHT$', '4', ''],
                ['LEFT$', '-1', '12345678'], ['RIGHT$', '-1', '12345678'],
                ['LEFT$', '0', 'XY'], ['RIGHT$', '0', 'XY'],
                ['LEFT$', '-1', 'X', 'a'], ['RIGHT$', '-1', 'X', '']
            ])
        },
        {
            name: 'MID assignment positions and exact minus-one length',
            source: sliceProgram([
                ['MID$', '-1,3', 'XYZ'], ['MID$', '0,3', 'XYZ'],
                ['MID$', '1,3', 'XYZ'], ['MID$', '2,3', 'XYZ'],
                ['MID$', '6,3', 'XYZ'], ['MID$', '7,3', 'XYZ'],
                ['MID$', '1,-1', '12345678'], ['MID$', '2,-1', '12345678'],
                ['MID$', '6,-1', '12345678'], ['MID$', '2,0', 'XYZ'],
                ['MID$', '2', '12345678'], ['MID$', '1,-1', 'X', '']
            ])
        },
        {
            name: 'slice arguments narrow through signed32 after integer conversion',
            source: sliceProgram([
                ['LEFT$', '4294967296', 'XY'], ['RIGHT$', '4294967296', 'XY'],
                ['MID$', '4294967297,2', 'XY'],
                ['LEFT$', '4294967295', '12345678'], ['RIGHT$', '4294967295', '12345678'],
                ['MID$', '-4294967295,2', 'XY'],
                ['LEFT$', '-4294967296', 'XY'], ['RIGHT$', '-4294967297', '12345678'],
                ['MID$', '2,4294967296', 'XYZ'], ['MID$', '2,4294967295', '12345678']
            ])
        },
        {
            name: 'slice fractional arguments truncate before signed32 narrowing',
            source: sliceProgram([
                ['LEFT$', '3.9', 'XYZ'], ['RIGHT$', '3.9', 'X'],
                ['MID$', '2.9,2.9', 'XYZ'], ['MID$', '-0.9,2', 'XYZ'],
                ['RIGHT$', '-1.9', '12345678']
            ])
        },
        {
            name: 'byte LOCAL and array-element storage retain values',
            source: `a&=255:DIM v&(1):v&(1)=300
PROCbyte(257)
PRINT ;a&;":";v&(1)
END
DEF PROCbyte(n&)
LOCAL a&
a&=-1
PRINT ;n&;":";a&
ENDPROC
`
        },
        {
            name: 'existing raw VDU command bytes are unchanged',
            source: 'MODE 7\nCLS\nMOVE 10,20\nDRAW 300,400\nVDU 65,66;\nEND\n'
        },
        {
            name: 'existing raw VDU controls preserve following PRINT columns',
            source: 'PRINT "A";\nVDU 13,10\nPRINT 1\nVDU 65|\nEND\n'
        }
    ]
});

async function compareError(t, source, code, message, line = 2) {
    const directory = await workspace(t);
    const session = createSession();
    t.after(() => session.dispose());
    const reference = await session.run(source, {filename: 'storage-error.bas'});
    assert.equal(reference.status, 'error', JSON.stringify(reference));
    assert.equal(reference.error.code, code);
    assert.equal(reference.error.line, line);
    const compiled = await execute(await build(directory, source, [], numericProfile));
    assert.equal(compiled.status, 1);
    assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
    assert.match(compiled.stderr.toString(), new RegExp(`BASIC line ${line}: ${message}`));
}

for (const statement of [
    'a&=2147483648', 'a&=-2147483649', 'a&=4294967296',
    'a&=2147483648.0', 'a&=-2147483649.0',
    'DIM a&(1):a&(1)=4294967296'
]) {
    testCase(`byte assignment preserves BBCSDL range error: ${statement}`, async t => {
        await compareError(t, `PRINT "before"\n${statement}\nPRINT "unreachable"\nEND\n`,
            20, 'number too big');
    });
}

for (const statement of [
    'a%=7:b=2.5:SWAP a%,b',
    'a%=7:b&=2:SWAP a%,b&',
    'a=7:b#=2.5:SWAP a,b#',
    'a%=7:b$="text":SWAP a%,b$'
]) {
    testCase(`SWAP preserves BBCSDL type error: ${statement}`, async t => {
        await compareError(t, `PRINT "before"\n${statement}\nPRINT "unreachable"\nEND\n`,
            6, 'type mismatch');
    });
}

testCase('SWAP checks undefined operands before comparing their types', async t => {
    await compareError(t, 'PRINT "before"\na%=7:SWAP a%,missing\nEND\n', 26, 'no such variable');
});

for (const target of ['LEFT$(s$,1E100)', 'MID$(s$,1,1E100)']) {
    testCase(`slice parameter conversion retains the target profile before RHS evaluation: ${target}`, async t => {
        const source = `PRINT "before":s$="abc"
${target}=FNside$
PRINT "after":PRINT s$
END
DEF FNside$
PRINT "late RHS"
="X"
`;
        if (!saturatingSlice) await compareError(t, source, 20, 'number too big');
        else {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(source);
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            const directory = await workspace(t);
            const compiled = await execute(await build(directory, source, [], numericProfile));
            assert.equal(compiled.status, 0);
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            assert.equal(compiled.stdout.toString('latin1'), 'before\r\nlate RHS\r\nafter\r\nXbc\r\n');
            assert.equal(compiled.stderr.length, 0);
        }
    });
}

testCase('known slice counts below minus one are refused at the original source line', () => {
    for (const statement of [
        'LEFT$(s$,-2)="X"', 'RIGHT$(s$,-2)="X"', 'MID$(s$,1,-2)="X"',
        'RIGHT$(s$,4294967294)="X"'
    ]) {
        assert.throws(() => compileSource(`10 s$="abcdef"\n\n120 ${statement}\n`,
            {filename: 'slice-bound.bas'}), error => {
            assert.ok(error instanceof CompileError);
            assert.equal(error.code, 'unsupported-slice-bound');
            assert.equal(error.filename, 'slice-bound.bas');
            assert.equal(error.line, 3);
            assert.equal(error.basicLine, 120);
            return true;
        });
    }
    assert.doesNotThrow(() => compileSource('PRINT LEFT$("abc",-2);RIGHT$("abc",-2);MID$("abc",1,-2)\nEND\n'));
});

testCase('dynamic unsupported slice counts receive a runtime source diagnostic', async t => {
    const directory = await workspace(t);
    const source = 'PRINT "before":s$="abcdef":n%=-2\nRIGHT$(s$,n%)="X"\nPRINT "unreachable"\nEND\n';
    const result = await execute(await build(directory, source, [], numericProfile));
    assert.equal(result.status, 1);
    assert.equal(result.stdout.toString('latin1'), 'before\r\n');
    assert.match(result.stderr.toString(), /BASIC line 2: slice lengths below -1 are outside the compiled subset/);
});
}
