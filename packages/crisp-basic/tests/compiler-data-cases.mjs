// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {registerCompilerParity} from './compiler-parity-runner.mjs';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';
import {dataErrorCases} from './compiler-data-error-cases.mjs';
import {dataSyntaxCases} from './compiler-data-syntax-cases.mjs';

export function registerCompilerData({name, createSession, numericProfile}) {
    const fixtures = [
        {name:'DATA preserves unquoted spaces, trailing spaces, empty items and quoted commas', source:
            'READ a$,b$,c$,d$,e$,f$,g$\nPRINT "[";a$;"][";b$;"][";c$;"][";d$;"][";e$;"][";f$;"][";g$;"]"\nEND\nDATA hello world, trailing  ,, "quoted, ""quote""",42,1E2,\n'},
        {name:'numeric DATA bare point keeps profile-specific signed zero and exponent range', source:
            '10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA -.,.E512\n'},
        {name:'numeric DATA bare point leaves member and matrix dots available to their own syntax', source:
            'DIM s{x%}:s.x%=73\nDIM a(1,1),b(1,1),c(1,1):a()=2:b()=3:c()=a().b()\nREAD field$,matrix$,n:PRINT field$;"|";matrix$;"|";s.x%;"|";c(0,0);"|";n\nEND\nDATA "s.x%","a().b()",.\n'},
        {name:'DATA numeric literals use the qualified decimal and radix paths', source:
            'READ a,b,c,d,e\nPRINT a;b;c;d;e\nEND\nDATA &FF,%101,-3.5,1E-3,12345\n'},
        {name:'READ type chooses text or numeric interpretation and RESTORE resets the cursor', source:
            'READ s$,t$:PRINT s$;"|";t$\nRESTORE\nREAD a,b:PRINT a;b\nEND\nDATA 0012,&FF\n'},
        {name:'a bare zero RESTORE literal is tokenized as a reset', source:
            'READ a:PRINT a\nRESTORE 0\nREAD b:PRINT b\nRESTORE -0\nREAD c:PRINT c\nEND\nDATA 8\n'},
        {name:'numeric DATA evaluates variables and ASCII operators when READ executes', source:
            'x=7:DIM arr(2):arr(1)=3\nREAD a,b:PRINT a;b\nx=11:RESTORE:READ a,b:PRINT a;b\nEND\nDATA x+1,arr(1)*2\n'},
        {name:'DATA after another statement is not found by READ', source:
            'READ a:PRINT a\nEND\nPRINT "unreachable":DATA 99\nDATA 7\n'},
        {name:'RESTORE selects an existing non-DATA line and searches forward', source:
            '10 READ a:PRINT a\n20 RESTORE 80\n30 READ a:PRINT a\n40 RESTORE\n50 READ a:PRINT a\n60 END\n70 DATA 7\n80 REM marker\n90 DATA 9\n'},
        {name:'numeric and string READ follow their different DATA colon boundaries', source:
            'READ a,b:PRINT a;b\nRESTORE:READ s$,t$:PRINT "[";s$;"][";t$;"]"\nEND\nDATA 1: rest ,5\nDATA 8\n'},
        {name:'empty DATA supplies one empty string before the next DATA record', source:
            'READ a$,b$:PRINT "[";a$;"][";b$;"]"\nEND\nDATA\nDATA "next"\n'},
        {name:'DATA text does not tokenize function names', source:
            'READ a$,b$:PRINT a$;"|";b$\nEND\nDATA SIN(0),REM text\n'},
        {name:'literal DATA backslashes survive string reads', source:
            'READ a$,b$,c$:PRINT a$;"|";b$;"|";c$\nEND\nDATA C:\\path,raw\\text,"quoted\\text"\n'},
        {name:'numeric DATA array expressions retain argument commas', source:
            'DIM a(1,1):a(1,1)=77\nREAD x,s$:PRINT x;s$\nEND\nDATA a(1,1), last\n'},
        {name:'RESTORE evaluates an absolute expression and retains line-number wrapping', source:
            '10 n=80:RESTORE (n+10)\n20 READ a:PRINT a\n30 RESTORE 65626\n40 READ a:PRINT a\n50 END\n90 DATA 9\n'}
    ];
    const arrayDataCases = [
        ['valid subscript without close', 'arr(0', '27:100:Missing )'],
        ['valid closed operand', 'arr(0)', '7'],
        ['division before close', 'arr(1/0', '18:100:Division by zero'],
        ['out-of-range subscript', 'arr(2', '15:100:Bad subscript'],
        ['extra dimension', 'arr(0,0', '27:100:Missing )'],
        ['extra dimension before division', 'arr(0,1/0', '27:100:Missing )'],
        ['nested unknown array', 'arr(missing(0', '26:100:No such variable'],
        ['string subscript', 'arr("x"', '6:100:Type mismatch'],
        ['colon after unknown array', 'missing(1/0:REM comment', '26:100:No such variable'],
        ['colon after valid index', 'arr(0:REM comment', '27:100:Missing )'],
        ['unexpected token after bad index', 'arr(2 trailing', '15:100:Bad subscript'],
        ['unexpected token after division', 'arr(1/0 trailing', '18:100:Division by zero']
    ].map(([label, operand, output]) => ({
        name: 'numeric DATA array: ' + label,
        source: '10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END\n20 DIM arr(1):arr(0)=7\n' +
            '30 READ a:PRINT ;a\n40 END\n100 DATA ' + operand + '\n',
        output: output + '\r\n'
    }));
    // String READ consumes the same bytes that numeric READ evaluates after RESTORE.
    // Use the outer and inner lookup order to distinguish errors 26 and 14.
    for (const [setup, field, error] of [
        ['DIM x(0)', 'arr(x()', '26:100:No such variable'],
        ['DIM arr(0)', 'arr(x()', '26:100:No such variable'],
        ['DIM arr(0),x(0)', 'arr(x()', '14:100:Bad use of array'],
        ['DIM arr(0),x(0)', 'x()+arr(0', '14:100:Bad use of array'],
        ['DIM arr(0)', 'x()+arr(0', '26:100:No such variable'],
        ['DIM arr(0),x(0)', '1/0+x()+arr(0', '18:100:Division by zero']
    ]) arrayDataCases.push({
        name: 'whole array in unclosed DATA field: ' + field + ' with ' + setup,
        source: '10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END\n20 ' + setup +
            '\n30 READ s$:PRINT s$:RESTORE:READ n\n40 END\n100 DATA ' + field + '\n',
        output: field + '\r\n' + error + '\r\n'
    });
    fixtures.push({
        name: 'unclosed DATA stays literal for string READ before numeric RESTORE',
        source: '10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END\n20 READ s$:PRINT s$\n' +
            '30 RESTORE:READ a\n40 END\n100 DATA missing(1/0\n'
    });
    if (numericProfile !== 'binary64') fixtures.push({name:'DATA preserves exact integers above two to the power of53', source:
        'READ a%%\nPRINT ;a%%=9007199254740993;",";a%%-9007199254740992\nEND\nDATA 9007199254740993\n'});
    registerCompilerParity({name, createSession, numericProfile, fixtures});

    for (const fixture of [...dataErrorCases, ...dataSyntaxCases, ...arrayDataCases]) test(`independent C99 / BBCSDL ${name}: ${fixture.name}`, async t => {
        const session = createSession();
        t.after(() => session.dispose());
        const reference = await session.run(fixture.source, {filename: 'data-error-identity.bas'});
        assert.equal(reference.status, 'completed', JSON.stringify(reference));
        assert.equal(Buffer.from(reference.output).toString('latin1'), fixture.output, 'fixed reference bytes');
        const directory = await workspace(t);
        const result = await execute(await build(directory, fixture.source, [], numericProfile));
        assert.equal(result.status, 0, result.stderr.toString());
        assert.equal(result.stdout.toString('latin1'), fixture.output, 'fixed compiled bytes');
        assert.deepEqual(result.stdout, Buffer.from(reference.output));
        assert.equal(result.stderr.length, 0, result.stderr.toString());
    });

    const errors = [
        ['no DATA', 'PRINT "before"\nREAD a%\nEND\n'],
        ['READ past final item', 'READ a%:PRINT a%\nREAD b%\nEND\nDATA 4\n'],
        ['RESTORE missing line', '10 PRINT "before"\n20 RESTORE 95\n30 END\n100 DATA 1\n'],
        ['RESTORE parenthesized zero requires an existing line', 'PRINT "before"\nRESTORE (0)\nEND\nDATA 1\n'],
        ['RESTORE after the final DATA', '10 RESTORE 60\n20 READ a%\n30 END\n40 DATA 1\n60 REM beyond data\n'],
        ['empty numeric DATA', 'READ a%\nEND\nDATA\n'],
        ['quoted DATA is not a numeric expression', 'READ a%\nEND\nDATA "123"\n'],
        ['numeric DATA error uses its DATA source line', 'PRINT "before"\nREAD a\nEND\nDATA 1/0\n'],
        ['DATA numeric overflow uses its DATA source line', 'PRINT "before"\nREAD a\nEND\nDATA 1E5000\n'],
        ['invalid separator is diagnosed at the next READ', 'x=3:READ a:PRINT a\nREAD b\nEND\nDATA x trailing,2\n'],
        ['un-tokenized function spelling is a DATA variable name', 'READ a\nEND\nDATA SIN(0)\n']
    ];
    for (const [label, source] of errors) test(`independent C99 / BBCSDL ${name}: ${label}`, async t => {
        const session = createSession();
        t.after(() => session.dispose());
        const reference = await session.run(source, {filename:'data-error.bas'});
        assert.equal(reference.status, 'error', JSON.stringify(reference));
        const directory = await workspace(t);
        const result = await execute(await build(directory, source, [], numericProfile));
        assert.equal(result.status, 1);
        assert.deepEqual(result.stdout, Buffer.from(reference.output));
        assert.match(result.stderr.toString(), new RegExp(`BASIC line ${reference.error.line}:`));
    });

    test(`${name}: numeric DATA indirection and literal RESTORE forms have source-line refusals`, () => {
        for (const source of ['10 END\n20 DATA !P%\n',
            '10 END\n20 RESTORE 1.5\n', '10 END\n20 RESTORE 0+1\n',
            '10 END\n20 DATA hello\tworld\n', '10 READ a\n20 DATA 1\\\n',
            '10 READ s$\n20 DATA "literal"\\\n'])
            assert.throws(() => compileSource(source, {filename:'data-refusal.bas', numericProfile}), error => {
                assert.ok(error instanceof CompileError);
                assert.equal(error.line, 2);
                assert.equal(error.basicLine, 20);
                return true;
            });
    });
}
