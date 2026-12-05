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
            name: 'STRING$ returns empty for nonpositive counts and truncates fractional counts',
            source: `PRINT "[";STRING$(-2,"ab");"][";STRING$(-0.9,"ab");"][";STRING$(0,"ab");"]"
PRINT "[";STRING$(1.9,"ab");"][";STRING$(2.9,"ab");"]"
PRINT LEN(STRING$(-4294967295,"x"));LEN(STRING$(-9223372036854775808,"x"))
PRINT STRING$(2,CHR$(0)+CHR$(255))
END
`
        },
        {
            name: 'STRING$ returns an empty source immediately for full-width integer counts',
            source: `PRINT LEN(STRING$(2147483648,""));LEN(STRING$(4294967296,""))
PRINT LEN(STRING$(9223372036854775807,""));LEN(STRING$(-1,""))
END
`
        },
        {
            name: 'substring and CHR$ narrowing retains exact integer low bits',
            source: `PRINT LEFT$("abc",9007199254740993);RIGHT$("abc",9007199254740993);MID$("abc",1,9007199254740993)
PRINT LEFT$("abc",9223372036854775807);RIGHT$("abc",9223372036854775807);MID$("abc",1,9223372036854775807)
PRINT ASC(CHR$(9007199254740993));ASC(CHR$(9223372036854775807))
PRINT LEFT$("abc",4294967296);RIGHT$("abc",4294967297);MID$("abc",1,4294967297)
PRINT LEFT$("abc",-1.9);RIGHT$("abc",1.9);MID$("abc",1,1.9);ASC(CHR$(257.9))
END
`
        },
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
            name: 'slice count functions may change the string before RHS evaluation',
            source: `s$="abcdef":LEFT$(s$,FNcount)="AB":PRINT s$
s$="abcdef":RIGHT$(s$,FNcount)="AB":PRINT s$
s$="abcdef":MID$(s$,FNcount,2)="AB":PRINT s$
s$="abcdef":LEFT$(s$)=FNpure$(2):PRINT s$
END
DEF FNcount
s$="UVWXYZ123"
=2
DEF FNpure$(n%)
PRINT "safe RHS"
=LEFT$("XYZZ",n%)
`
        },
        {
            name: 'slice array target identity survives a count function swapping arrays',
            source: `DIM a$(0),b$(0)
a$(0)="abcdef":b$(0)="UVWXYZ123"
LEFT$(a$(0),FNcount)="XY"
PRINT a$(0);":";b$(0)
END
DEF FNcount
SWAP a$(),b$()
=2
`
        },
        {
            name: 'optional LEFT and RIGHT assignment counts retain BBCSDL defaults',
            source: `s$="abcdef":LEFT$(s$)="12345678":PRINT s$
s$="abcdef":RIGHT$(s$)="12345678":PRINT s$
s$="a":LEFT$(s$)="XY":PRINT s$
s$="a":RIGHT$(s$)="XY":PRINT s$
s$="":LEFT$(s$)="X":RIGHT$(s$)="Y":PRINT LEN(s$)
DIM a$(1):a$(1)="abcdef":LEFT$(a$(1))="XY":RIGHT$(a$(1))="!":PRINT a$(1)
END
`
        },
        {
            name: 'whole-array SWAP retains descriptors bounds values and self-swap',
            source: `DIM a%(1),b%(2,1),s$(1),t$(2),x&(0),y&(2)
a%(1)=11:b%(2,1)=21:s$(1)="A":t$(2)="B":x&(0)=7:y&(2)=255
SWAP a%(),b%():PRINT ;a%(2,1);":";b%(1)
SWAP a%(),a%():PRINT ;a%(2,1)
SWAP s$(),t$():PRINT s$(2);t$(1)
SWAP s$(),s$():PRINT s$(2)
SWAP x&(),y&():PRINT ;x&(2);":";y&(0)
SWAP a%(),b%():PRINT ;a%(1);":";b%(2,1)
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
    'PRINT LEN(STRING$(2147483648,"x"))',
    'PRINT LEN(STRING$(1073741824,"ab"))',
    'PRINT LEN(STRING$(9223372036854775807,"abc"))'
]) {
    testCase(`STRING$ rejects an oversized result before allocating it: ${statement}`, async t => {
        await compareError(t, `10 PRINT "before"\n\n120 ${statement}\n130 PRINT "unreachable"\n140 END\n`,
            19, 'string too long', 3);
    });
}

for (const value of ['1E100', '-1E100']) {
    for (const expression of [
        `CHR$(${value})`, `LEFT$("abc",${value})`, `RIGHT$("abc",${value})`,
        `MID$("abc",1,${value})`, `STRING$(${value},"")`
    ]) {
        testCase(`string argument conversion retains the target integer range: ${expression}`, async t => {
            const source = `10 PRINT "before"\n\n120 PRINT ${expression}\n130 PRINT "after"\n140 END\n`;
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(source);
            assert.equal(reference.status, saturatingSlice ? 'completed' : 'error', JSON.stringify(reference));
            const compiled = await execute(await build(await workspace(t), source, [], numericProfile));
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            if (saturatingSlice) {
                assert.equal(compiled.status, 0);
                assert.equal(compiled.stderr.length, 0);
            } else {
                assert.equal(reference.error.code, 20);
                assert.equal(reference.error.line, 3);
                assert.equal(reference.error.basicLine, 120);
                assert.equal(compiled.status, 1);
                assert.match(compiled.stderr.toString(), /^BASIC line 3: number too big/);
            }
        });
    }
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

testCase('whole-array SWAP preserves undefined-array and type errors', async t => {
    await compareError(t, 'PRINT "before"\nDIM a%(1):SWAP a%(),missing%()\nEND\n', 26, 'no such variable');
    await compareError(t, 'PRINT "before"\nDIM a%(1),b(1):SWAP a%(),b()\nEND\n', 6, 'type mismatch');
});

testCase('whole-array SWAP refuses unqualified LOCAL lifetimes and mixed operands', () => {
    // Without GOSUB in a routine, no routine frame is live in the main
    // program, so the main SWAP names the global arrays (main-swap-localized
    // in compiler-control-forms-cases.mjs). A routine GOSUB keeps it refused.
    compileSource('10 DIM a$(1),b$(2)\n20 SWAP a$(),b$()\n30 END\n40 DEF PROCunused\n50 LOCAL a$()\n60 ENDPROC\n');
    const source = '10 DIM a$(1),b$(2)\n20 SWAP a$(),b$()\n30 END\n40 DEF PROCunused\n50 LOCAL a$()\n' +
        '55 GOSUB 70\n60 ENDPROC\n70 RETURN\n';
    assert.throws(() => compileSource(source, {filename: 'local-swap.bas'}), error => {
        assert.equal(error.code, 'unsupported-array-swap');
        assert.equal(error.line, 2);
        assert.equal(error.basicLine, 20);
        return true;
    });
    assert.throws(() => compileSource('DIM a%(1)\nSWAP a%(),a%(0)\nEND\n'), error => error.code === 'type');
});

for (const [statement, code, message] of [
    ['LEFT$(missing$)=FNside$', 26, 'no such variable'],
    ['RIGHT$(missing$)=FNside$', 26, 'no such variable'],
    ['LEFT$(missing$,FNcount)=FNside$', 26, 'no such variable'],
    ['MID$(missing$,FNcount,2)=FNside$', 26, 'no such variable'],
    ['n%=1:LEFT$(n%,FNcount)=FNside$', 6, 'type mismatch']
]) {
    testCase(`slice validates target before count and RHS side effects: ${statement}`, async t => {
        await compareError(t, `PRINT "before"\n${statement}\nEND\nDEF FNcount\nPRINT "COUNT"\n=2\nDEF FNside$\nPRINT "RHS"\n="X"\n`, code, message);
    });
}

for (const target of ['LEFT$(s$)', 'RIGHT$(s$)', 'LEFT$(s$,2)', 'RIGHT$(s$,2)', 'MID$(s$,2,2)']) {
    testCase(`slice refuses allocation-sensitive RHS mutation: ${target}`, async t => {
        const source = `s$="abcdef"\n${target}=FNchange$\nPRINT s$\nEND\nDEF FNchange$\ns$="UVWXYZ123"\n="AB"\n`;
        const session = createSession();
        t.after(() => session.dispose());
        const reference = await session.run(source);
        assert.equal(reference.status, 'completed', JSON.stringify(reference));
        assert.equal(reference.text, 'UVWXYZ123\r\n');
        for (const target of ['native', 'pico', 'arduino-uno']) {
            assert.throws(() => compileSource(source, {filename: 'slice-rhs.bas', target}), error => {
                assert.equal(error.code, 'reentrant-slice');
                assert.equal(error.line, 2);
                return true;
            });
        }
    });
}

testCase('slice refuses RHS SWAP aliases before emitting incorrect assignments', async t => {
    const source = 's$="abcdef":t$="UVWXYZ123"\nLEFT$(s$)=FNchange$\nPRINT s$;":";t$\nEND\nDEF FNchange$\nSWAP s$,t$\n="AB"\n';
    const session = createSession();
    t.after(() => session.dispose());
    const reference = await session.run(source);
    assert.equal(reference.status, 'completed', JSON.stringify(reference));
    assert.equal(reference.text, 'UVWXYZ123:ABcdef\r\n');
    assert.throws(() => compileSource(source), error => error.code === 'reentrant-slice');
});

testCase('slice RHS analysis follows nested expressions and transitive PROC calls', () => {
    for (const expression of ['FNouter$', 'LEFT$(FNouter$,1)', 'STR$(LEN(FNouter$))', 'values$(FNindex)']) {
        const source = `s$="abcdef":DIM values$(1):values$(0)="X"\nLEFT$(s$)=${expression}\nEND\nDEF FNouter$\nPROCchange\n="X"\nDEF FNindex\nPROCchange\n=0\nDEF PROCchange\ns$="UVWXYZ123"\nENDPROC\n`;
        assert.throws(() => compileSource(source), error => error.code === 'reentrant-slice');
    }
});

testCase('slice RHS analysis includes every write form that reaches the scalar target', () => {
    for (const body of ['LOCAL s$', 'PRIVATE s$', 'READ s$', 'INPUT s$', 'SWAP s$,other$', 'LEFT$(s$,1)="X"', 's$+="X"']) {
        const source = `s$="abcdef"\nLEFT$(s$)=FNchange$\nEND\nDEF FNchange$\n${body}\n="X"\n`;
        assert.throws(() => compileSource(source), error => error.code === 'reentrant-slice');
    }
    assert.throws(() => compileSource('s$="abcdef"\nLEFT$(s$)=FNbound$(s$)\nEND\nDEF FNbound$(s$)=s$\n'),
        error => error.code === 'reentrant-slice');
    // Another variable has its own storage in the reference: the target's
    // loaded length and storage are unaffected (stringlib's FN_upper slice).
    for (const body of ['LOCAL other$', 'DIM other$(1)', 'other$="UVWXYZ123"'])
        compileSource(`s$="abcdef"\nLEFT$(s$)=FNchange$\nEND\nDEF FNchange$\n${body}\n="X"\n`);
    compileSource('s$="abcdef"\nLEFT$(s$)=FNbound$(s$)\nEND\nDEF FNbound$(value$)=value$\n');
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
