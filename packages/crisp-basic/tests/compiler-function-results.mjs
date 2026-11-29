// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource} from '../src/compiler/index.mjs';
import {registerCompilerParity} from './compiler-parity-runner.mjs';

export function registerCompilerFunctionResults({name, createSession, numericProfile}) {
    registerCompilerParity({name: `${name} function results`, createSession, numericProfile, fixtures: [
        {
            name: 'numeric FN dollar result supports every expression level',
            source: [
                '^2', '*2', '/2', 'DIV 3', 'MOD 3', '+2', '-2',
                '=8', '<>8', '<9', '>7', '<=8', '>=8', '<<1', '>>1', '>>>1',
                'AND 3', 'OR 3', 'EOR 3'
            ].map(operator => `PRINT FNnumber$(8) ${operator}\n`).join('') +
                'PRINT FNnumber$(8)+1-2\nEND\nDEF FNnumber$(n%)=n%\n'
        },
        {
            name: 'numeric FN dollar subtraction evaluates each side once in order',
            source: `count%=0
PRINT FNleft$-FNright
PRINT count%
END
DEF FNleft$
count%+=1
PRINT "left"
=9
DEF FNright
count%+=1
PRINT "right"
=4
`
        },
        {
            name: 'numeric FN dollar results retain assignment condition and loop arithmetic',
            source: `value%=FNlimit$*2
IF FNlimit$-2 THEN PRINT value%
total%=0
FOR i%=1 TO FNlimit$-1
total%+=i%
NEXT
PRINT total%
END
DEF FNlimit$=3
`
        },
        {
            name: 'constant string return boundaries ignore the FN name suffix',
            source: `PRINT FNmarked$-1
PRINT FNplain-1
END
DEF FNmarked$="a"
DEF FNplain="b"
`
        },
        {
            name: 'builtin and typed variable returns establish string boundaries',
            source: `PRINT FNleft-1
PRINT FNtext("abc")-2
END
DEF FNleft=LEFT$("abc",2)
DEF FNtext(value$)=value$
`
        },
        {
            name: 'forward return calls propagate string types to a fixed point',
            source: `PRINT FNouter$-1
END
DEF FNouter$=FNmiddle
DEF FNmiddle=FNinner$
DEF FNinner$="linked"
`
        },
        {
            name: 'consistent conditional string returns preserve both branches',
            source: `PRINT FNbranch(0)-1
PRINT FNbranch(1)-1
END
DEF FNbranch(n%)
IF n% THEN ="a"
="b"
`
        },
        {
            name: 'consistent conditional numeric FN dollar returns preserve both branches',
            source: `PRINT FNbranch$(0)-1
PRINT FNbranch$(1)-1
END
DEF FNbranch$(n%)
IF n% THEN =5
=7
`
        },
        {
            name: 'recursive string concatenation retains a following PRINT item',
            source: `PRINT FNrepeat$(3)-1
END
DEF FNrepeat$(n%)
IF n%<=0 THEN =""
="a"+FNrepeat$(n%-1)
`
        },
        {
            name: 'mutually recursive returns propagate their string base cases',
            source: `PRINT FNa$(3)-1
END
DEF FNa$(n%)
IF n%=0 THEN ="a"
=FNb(n%-1)
DEF FNb(n%)
IF n%=0 THEN ="b"
=FNa$(n%-1)
`
        },
        {
            name: 'recursive numeric FN dollar return keeps subtraction inside the expression',
            source: `PRINT FNfactorial$(5)-1
END
DEF FNfactorial$(n%)
IF n%<=1 THEN =1
=n%*FNfactorial$(n%-1)
`
        },
        {
            name: 'mixed return functions work through explicit typed intermediates',
            source: `s$=FNmixed$(1)
PRINT s$-1
value=FNmixed$(0)
PRINT value-1
END
DEF FNmixed$(n%)
IF n% THEN ="a"
=5
`
        },
        {
            name: 'mixed returns remain supported when token consumption is unambiguous',
            source: `PRINT FNmixed$(1)
PRINT FNmixed$(0)
PRINT FNmixed$(1)+"b"-1
PRINT FNmixed$(0)+1-1
PRINT FNmixed$(1)="a"
PRINT FNmixed$(0)=5
END
DEF FNmixed$(n%)
IF n% THEN ="a"
=5
`
        },
        {
            name: 'user FN definition overrides the numeric portable builtin return type',
            source: `PRINT FNmillis-1
END
DEF FNmillis="a"
`
        },
        {
            name: 'unrooted recursive return aliases do not prevent compilation',
            source: `PRINT "unused-cycle"
END
DEF FNleft$=FNright$
DEF FNright$=FNleft$
`
        },
        {
            name: 'string result output precedes the next PRINT item side effect',
            source: `count%=0
PRINT FNtext-FNnumber
PRINT count%
END
DEF FNtext
count%+=1
PRINT "text"
="a"
DEF FNnumber
count%+=1
PRINT "number"
=1
`
        }
    ]});

    test(`${name} function results: ambiguous boundaries are refused even for a numeric selected path`, async t => {
        const session = createSession();
        t.after(() => session.dispose());
        for (const operator of ['-1', '^2', '*2', '/2', 'DIV 2', 'MOD 2', 'AND 1', 'OR 1', 'EOR 1']) {
            const source = `PRINT FNmixed$(0) ${operator}\nEND\nDEF FNmixed$(n%)\nIF n% THEN ="a"\n=5\n`;
            const reference = await session.run(source);
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.throws(() => compileSource(source, {numericProfile}),
                error => error.code === 'ambiguous-function-boundary' && error.line === 1, operator);
        }
    });

    test(`${name} function results: mixed string boundary has an explicit source diagnostic`, async t => {
        const session = createSession();
        t.after(() => session.dispose());
        for (const suffix of ['', '$']) {
            const source = `10 PRINT "before"\n20 PRINT FNmixed${suffix}(1)-1\n30 END\n40 DEF FNmixed${suffix}(n%)\n50 IF n% THEN ="a"\n60 =5\n`;
            const reference = await session.run(source);
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.equal(reference.text, 'before\r\na        -1\r\n');
            assert.throws(() => compileSource(source, {numericProfile}),
                error => error.code === 'ambiguous-function-boundary' && error.line === 2 && error.basicLine === 20);
        }
    });

    test(`${name} function results: undefined diagnostics and numeric builtin fallbacks remain distinct`, () => {
        assert.throws(() => compileSource('PRINT FNmissing-1\nEND\n', {numericProfile}),
            error => error.code === 'undefined-procedure');
        assert.doesNotThrow(() => compileSource('PRINT FNmillis*0;FNdigitalRead(0)*2\nEND\n', {numericProfile}));
        assert.throws(() => compileSource('PRINT FNchoose(0)-1\nEND\nDEF FNchoose(n%)\nIF n% THEN ="a"\n=FNmillis\n', {numericProfile}),
            error => error.code === 'ambiguous-function-boundary');
    });

    test(`${name} function results: unreachable mixed return sites retain the documented conservative refusal`, async t => {
        const source = 'PRINT FNvalue$-1\nEND\nDEF FNvalue$\n="a"\n=5\n';
        const session = createSession();
        t.after(() => session.dispose());
        const reference = await session.run(source);
        assert.equal(reference.status, 'completed', JSON.stringify(reference));
        assert.equal(reference.text, 'a        -1\r\n');
        assert.throws(() => compileSource(source, {numericProfile}),
            error => error.code === 'ambiguous-function-boundary');
    });
}
