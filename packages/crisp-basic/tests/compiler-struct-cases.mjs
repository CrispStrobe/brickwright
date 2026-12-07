// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {build, execute, workspace} from './compiler-regression-helpers.mjs';
import {structDimCases, structDimAllocationCases, structLayoutCallRefusals} from './compiler-struct-dim-cases.mjs';
import {structArgumentCases} from './compiler-struct-argument-cases.mjs';
import {numericStructCases, numericStructNativeCases, numericStructLexicalCases,
    numericStructLexicalNativeCases, numericDataStructRefusals} from './compiler-struct-numeric-cases.mjs';
import {lookupStructCases} from './compiler-struct-lookup-cases.mjs';
import {bindingStructCases} from './compiler-struct-binding-cases.mjs';

export const structCases = [
    {
        name: 'scalar, string, nested sub-structure, and array members',
        source: [
            'DIM p{x%, s$, sub{a%, b$}, arr%(2)}',
            'p.x% = 7 : p.s$ = "hi" : p.sub.a% = 9 : p.sub.b$ = "ok" : p.arr%(1) = 42',
            'PRINT ;p.x%;"|";p.s$;"|";p.sub.a%;"|";p.sub.b$;"|";p.arr%(1)'
        ].join('\n') + '\n'
    },
    {
        name: 'prototype DIM zero-initializes and whole-struct copy deep-copies strings',
        source: [
            'DIM Proto{x%, s$}',
            'Proto.x% = 5 : Proto.s$ = "abc"',
            'DIM a{} = Proto{}',
            'PRINT ;a.x%;"|";a.s$',
            'a{} = Proto{}',
            'a.s$ += "!"',
            'PRINT ;a.x%;"|";a.s$;"|";Proto.s$'
        ].join('\n') + '\n'
    },
    {
        name: 'inline and prototype structure arrays including 2D arrays',
        source: [
            'DIM items{(2) k%, tag$}',
            'FOR i% = 0 TO 2',
            '  items{(i%)}.k% = i% * 10',
            '  items{(i%)}.tag$ = "t" + STR$(i%)',
            'NEXT',
            'items{(2)} = items{(0)}',
            'items{(2)}.tag$ = "modified"',
            'PRINT ;items{(0)}.k%;"|";items{(0)}.tag$;"|";items{(2)}.k%;"|";items{(2)}.tag$',
            'DIM Proto{v%, s$}',
            'DIM grid{(1, 1)} = Proto{}',
            'grid{(1, 0)}.v% = 77 : grid{(1, 0)}.s$ = "g"',
            'PRINT ;grid{(0, 0)}.v%;"|";grid{(1, 0)}.v%;"|";grid{(1, 0)}.s$'
        ].join('\n') + '\n'
    },
    {
        name: 'whole-structure SWAP and member SWAP',
        source: [
            'DIM a{x%, s$}, b{x%, s$}',
            'a.x% = 1 : a.s$ = "one" : b.x% = 2 : b.s$ = "two"',
            'SWAP a{}, b{}',
            'PRINT ;a.x%;"|";a.s$;"|";b.x%;"|";b.s$',
            'SWAP a.x%, b.x%',
            'PRINT ;a.x%;"|";b.x%'
        ].join('\n') + '\n'
    },
    {
        name: 'structure reference parameters with plain, nested, and array-element actuals',
        source: [
            'DIM a{x%, s$, sub{x%, s$}}',
            'a.x% = 10 : a.s$ = "init" : a.sub.x% = 20 : a.sub.s$ = "sub"',
            'PROCmut(a{})',
            'PROCmutSub(a{})',
            'DIM arr{(1) x%, s$}',
            'arr{(1)}.x% = 30 : arr{(1)}.s$ = "el"',
            'PROCmut(arr{(1)})',
            'PRINT ;a.x%;"|";a.s$;"|";a.sub.x%;"|";a.sub.s$;"|";arr{(1)}.x%;"|";arr{(1)}.s$',
            'END',
            'DEF PROCmut(p{})',
            'p.x% += 5 : p.s$ += "!"',
            'ENDPROC',
            'DEF PROCmutSub(p{})',
            'p.sub.x% += 7 : p.sub.s$ += "?"',
            'ENDPROC'
        ].join('\n') + '\n'
    },
    {
        name: 'LOCAL and PRIVATE structure bindings preserve caller and persistent state',
        source: [
            'DIM a{x%, s$}',
            'a.x% = 1 : a.s$ = "outer"',
            'PROCloc',
            'PRINT ;a.x%;"|";a.s$',
            'PROCpriv(1) : PROCpriv(2)',
            'PRINT ;a.x%;"|";a.s$',
            'END',
            'DEF PROCloc',
            'LOCAL a{}',
            'DIM a{x%, s$}',
            'a.x% = 99 : a.s$ = "inner"',
            'PRINT ;a.x%;"|";a.s$;"|";',
            'ENDPROC',
            'DEF PROCpriv(first%)',
            'PRIVATE a{}',
            'IF first% = 1 THEN DIM a{x%, s$} : a.x% = 50 : a.s$ = "p"',
            'a.x% += 1 : a.s$ += "+"',
            'PRINT ;a.x%;"|";a.s$',
            'ENDPROC'
        ].join('\n') + '\n'
    },
    {
        name: 'READ, slice assignment, FOR, and compound assignment on structure members',
        source: [
            'DATA 12, "hello"',
            'DIM r{n%, txt$}',
            'READ r.n%, r.txt$',
            'MID$(r.txt$, 2, 2) = "XY"',
            'r.n% += 8',
            'PRINT ;r.n%;"|";r.txt$'
        ].join('\n') + '\n'
    },
    {
        name: 'whole structure-array parameters, DIM(s{()}) queries, and LOCAL structure arrays',
        source: [
            'DIM pts{(3) x, y, tag$}',
            'FOR i% = 0 TO 3',
            '  pts{(i%)}.x = i% * 2 : pts{(i%)}.y = i% + 1 : pts{(i%)}.tag$ = "p" + STR$(i%)',
            'NEXT',
            'PRINT ;DIM(pts{()});"|";DIM(pts{()}, 1)',
            'PROCscale(pts{()}, 10)',
            'PROClocArr',
            'PRINT ;pts{(0)}.x;"|";pts{(3)}.x;"|";pts{(3)}.tag$',
            'END',
            'DEF PROCscale(a{()}, factor)',
            'LOCAL i%',
            'PRINT ;DIM(a{()});"|";DIM(a{()}, 1)',
            'FOR i% = 0 TO DIM(a{()}, 1)',
            '  a{(i%)}.x *= factor',
            '  a{(i%)}.tag$ += "!"',
            'NEXT',
            'ENDPROC',
            'DEF PROClocArr',
            'LOCAL pts{()}',
            'DIM pts{(1) x, y, tag$}',
            'pts{(1)}.x = 999 : pts{(1)}.tag$ = "inner"',
            'PRINT ;DIM(pts{()}, 1);"|";pts{(1)}.x;"|";pts{(1)}.tag$',
            'ENDPROC'
        ].join('\n') + '\n'
    }
];


const querySource = (...lines) => lines.join('\n') + '\n';
const queryError = 'ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END';
export const structArrayQueryCases = [
    {name: 'structure-array DIM preserves adjacent axes versus separated PRINT commas', source: querySource(
        'DIM a{(3) x%}', 'PRINT DIM a{()},1', 'PRINT DIM a{()} ,1', 'END'),
        output: '         3\r\n         1         1\r\n'},
    {name: 'structure-array DIM preserves ranks, fractional axes and wrapped integer axes', source: querySource(
        'DIM a{(3,5) x%}',
        'PRINT ;DIM(a{()});":";DIM(a{()},1.9);":";DIM(a{()},2.9)',
        'PRINT ;DIM(a{()},4294967297);":";DIM(a{()},-4294967294)', 'END'),
        output: '2:3:5\r\n3:5\r\n'},
    {name: 'missing structure-array queries fail before axis function side effects', source: querySource(
        queryError, 'PRINT DIM(a{()},FNside)', 'END', 'DEF FNside', 'PRINT "unexpected"', '=1'),
        output: '26:2:No such variable\r\n'},
    {name: 'missing structure-array rank queries report No such variable', source: querySource(
        queryError, 'PRINT DIM(a{()})', 'END'), output: '26:2:No such variable\r\n'},
    {name: 'LOCAL null structure-array queries preserve Bad use of array before axis effects', source: querySource(
        queryError, 'PROCp', 'END', 'DEF PROCp', 'LOCAL a{()}', 'PRINT DIM(a{()},FNside)', 'ENDPROC',
        'DEF FNside', 'PRINT "unexpected"', '=1'), output: '14:6:Bad use of array\r\n'},
    ...['0', '-1', '2', '0.9', '4294967296', '"bad"'].map(axis => ({
        name: `structure-array DIM catches invalid axis ${axis} with its BBC error identity`,
        source: querySource(queryError, 'DIM a{(3) x%}', `PRINT DIM(a{()},${axis})`, 'END'),
        output: axis === '"bad"' ? '6:3:Type mismatch\r\n' : '15:3:Bad subscript\r\n'
    })),
    {name: 'structure-array DIM restores the caller BASIC line after an axis function', source: querySource(
        '10 ' + queryError, '20 DIM a{(3) x%}', '80 PRINT DIM(a{()},FNside)', '90 END',
        '100 DEF FNside', '110 PRINT "side"', '120 =0'), output: 'side\r\n15:80:Bad subscript\r\n'},
    {name: 'structure-array DIM retains its original shape across axis LOCAL bindings', source: querySource(
        'DIM a{(3) x%}', 'PRINT ;DIM(a{()},FNside)', 'PRINT ;DIM(a{()},1)', 'END', 'DEF FNside',
        'LOCAL a{()}', 'DIM a{(8,9) x%}', 'PRINT ;DIM(a{()});":";DIM(a{()},2)', '=1'),
        output: '2:9\r\n3\r\n3\r\n'},
    {name: 'structure-array DIM automatic shape storage permits numbered line jumps', source: querySource(
        '10 DIM a{(3) x%}', '20 GOTO 40', '30 PRINT DIM(a{()},1)', '40 PRINT ;DIM(a{()},1)', '50 END'),
        output: '3\r\n'},
    {name: 'GOTO may enter an IF body whose skipped condition contains a structure-array query', source: querySource(
        '10 DIM a{(3) x%}', '20 GOTO 40', '30 IF DIM(a{()},1)>0 THEN',
        '40 PRINT "inside"', '50 ENDIF', '60 END'), output: 'inside\r\n'},
    {name: 'GOTO may enter a WHILE body whose skipped condition contains a structure-array query', source: querySource(
        '10 DIM a{(3) x%}', '20 GOTO 40', '30 WHILE DIM(a{()},1)>0',
        '40 PRINT "inside"', '45 END', '50 ENDWHILE', '60 END'), output: 'inside\r\n'},
    {name: 'ON ERROR may jump past a failing structure-array query into its IF body', source: querySource(
        '10 ON ERROR GOTO 50', '20 DIM a{(3) x%}', '30 IF DIM(a{()},0)>0 THEN',
        '40 PRINT "bad"', '50 PRINT "handler"', '55 END', '60 ENDIF', '70 END'), output: 'handler\r\n'},
    {name: 'computed GOTO and backwards line control preserve structure-array query shapes', source: querySource(
        '10 DIM a{(3) x%}', '20 i%=0:where%=50', '30 GOTO (where%)', '40 IF DIM(a{()},1)>0 THEN',
        '50 i%+=1:PRINT ;i%', '60 ENDIF', '70 IF i%<2 THEN GOTO 40', '80 END'), output: '1\r\n2\r\n'},
    {name: 'GOSUB may enter a body after a skipped structure-array query condition', source: querySource(
        '10 DIM a{(3) x%}', '20 GOSUB 40', '25 END', '30 IF DIM(a{()},1)>0 THEN',
        '40 PRINT "inside":RETURN', '50 ENDIF', '60 END'), output: 'inside\r\n'},
    {name: 'LOCAL structure-array exit preserves its declared null query identity', source: querySource(
        'PROClocal', queryError, 'PRINT DIM(a{()})', 'END', 'DEF PROClocal',
        'LOCAL a{()}', 'DIM a{(1) x%}', 'ENDPROC'), output: '14:3:Bad use of array\r\n'},
    {name: 'structure-array formal parameter exit preserves its declared null query identity', source: querySource(
        'DIM a{(1) x%}', 'PROCp(a{()})', queryError, 'PRINT DIM(p{()})', 'END',
        'DEF PROCp(p{()})', 'ENDPROC'), output: '14:4:Bad use of array\r\n'},
    {name: 'repeated absent structure-array queries do not create a binding', source: querySource(
        'PROCreport', 'PROCreport', 'END', 'DEF PROCreport',
        'ON ERROR LOCAL PRINT ;ERR;":";REPORT$:ENDPROC', 'PRINT DIM(a{()})', 'ENDPROC'),
        output: '26:No such variable\r\n26:No such variable\r\n'},
    {name: 'unexecuted DIM text does not create a structure-array query binding', source: querySource(
        queryError, 'PRINT DIM(a{()})', 'END', 'DIM a{(1) x%}'), output: '26:2:No such variable\r\n'},
    ...['-1', '1 DIV 0'].map(bound => ({
        name: `failed structure-array DIM ${bound} leaves a declared null query binding`, source: querySource(
            '10 ON ERROR GOTO 50', `20 DIM a{(${bound}) x%}`, '30 END',
            '50 ON ERROR PRINT ;ERR;":";REPORT$:END', '60 PRINT DIM(a{()})', '70 END'),
        output: '14:Bad use of array\r\n'
    })),
    {name: 'structure-array DIM releases local arrays when a query error returns from PROC', source: querySource(
        'FOR i%=1 TO 10', 'PROCquery', 'NEXT', 'PRINT "clean"', 'END', 'DEF PROCquery',
        'LOCAL a{()}', 'DIM a{(2) text$}', 'a{(0)}.text$=STRING$(200,"x")',
        'ON ERROR LOCAL ENDPROC', 'PRINT DIM(a{()},0)', 'ENDPROC'), output: 'clean\r\n'}
];

export const structArrayQueryRefusals = [
    {name: 'a separated DIM comma is not an axis inside parentheses', source: querySource(
        '10 DIM a{(3) x%}', '90 PRINT DIM(a{()} ,1)', '100 END'), line: 2, basicLine: 90, code: 27},
];

const stagedArgumentSource = (actuals, formals, body = ['ENDPROC'], helpers = []) => querySource(
    'FOR i%=1 TO 10', 'PROCouter', 'NEXT', 'PRINT "clean"', 'END',
    'DEF PROCouter', 'LOCAL a{()},s{},v$()', 'DIM a{(1) text$},s{text$},v$(1)',
    'a{(0)}.text$=STRING$(200,"a")', 's.text$=STRING$(200,"s")', 'v$(0)=STRING$(200,"v")',
    'ON ERROR LOCAL ENDPROC', `PROCtarget(${actuals})`, 'ENDPROC',
    `DEF PROCtarget(${formals})`, ...body, ...helpers);

export const structArrayArgumentCases = [
    {name: 'later argument failure releases mixed staged values and parameter snapshots', allocationProbe: true,
        source: stagedArgumentSource('a{()},s{},v$(),STRING$(200,"t"),1 DIV 0', 'b{()},p{},v$(),text$,n'),
        output: 'clean\r\n'},
    {name: 'parameter conversion failure releases actuals not yet bound', allocationProbe: true,
        source: stagedArgumentSource('a{()},s{},v$(),STRING$(200,"t"),4294967296', 'b{()},p{},v$(),text$,n%'),
        output: 'clean\r\n'},
    {name: 'partial reverse binding preserves scalar ownership without growing retained allocations', allocationProbe: true,
        source: stagedArgumentSource('a{()},4294967296,STRING$(200,"t")', 'b{()},n%,text$'),
        output: 'clean\r\n'},
    {name: 'partial reverse binding preserves reference ownership without growing retained allocations', allocationProbe: true,
        source: stagedArgumentSource('4294967296,a{()},v$(),s{}', 'n%,b{()},p$(),p{}'),
        output: 'clean\r\n'},
    {name: 'failed parameter conversion keeps scalar formals already bound in reverse order', source: querySource(
        'DIM a{(0) text$}', 'a{(0)}.text$="live"', 'n%=7:text$="old"',
        'ON ERROR PRINT ;ERR;":";n%;":";text$;":";a{(0)}.text$:END',
        'PROCtarget(a{()},4294967296,"new")', 'END', 'DEF PROCtarget(b{()},n%,text$)', 'ENDPROC'),
        output: '20:7:new:live\r\n'},
    {name: 'failed parameter conversion keeps a bound RETURN formal and its caller destination', source: querySource(
        'DIM a{(0) text$},v$(1)', 'a{(0)}.text$="live"', 'n%=7:text$="old":v$(0)="actual"',
        'ON ERROR PRINT ;ERR;":";n%;":";text$;":";v$(0);":";a{(0)}.text$:END',
        'PROCtarget(a{()},4294967296,v$(0))', 'END', 'DEF PROCtarget(b{()},n%,RETURN text$)', 'ENDPROC'),
        output: '20:7:actual:actual:live\r\n'},
    {name: 'failed parameter conversion keeps already bound structure and ordinary-array references', source: querySource(
        'DIM a{(0) text$},b{(0) text$},v$(0),w$(0),p{text$},s{text$}',
        'a{(0)}.text$="new":b{(0)}.text$="old":n%=7',
        'v$(0)="old-v":w$(0)="new-v":p.text$="old-p":s.text$="new-p"',
        'ON ERROR PRINT ;ERR;":";n%;":";b{(0)}.text$;":";v$(0);":";p.text$:END',
        'PROCtarget(4294967296,a{()},w$(),s{})', 'END', 'DEF PROCtarget(n%,b{()},v$(),p{})', 'ENDPROC'),
        output: '20:7:new:new-v:new-p\r\n'},
    {name: 'failed RETURN subscript releases its retained destination array', allocationProbe: true,
        source: stagedArgumentSource('a{()},v$(FNfail)', 'b{()},RETURN text$', ['ENDPROC'],
            ['DEF FNfail', 'ERROR 99,"index"', '=0']), output: 'clean\r\n'},
    {name: 'callee errors release caller RETURN destination ownership after binding', allocationProbe: true,
        source: stagedArgumentSource('a{()},v$(0)', 'b{()},RETURN text$', ['ERROR 99,"body"', 'ENDPROC']),
        output: 'clean\r\n'},
    {name: 'failed argument evaluation preserves earlier side effects on formal globals', source: querySource(
        'DIM a{(1) text$}', 'x=100:y=0', 'ON ERROR PRINT ;x;":";y;":";ERR:END',
        'PROCtarget(a{()},FNside,1 DIV 0)', 'END', 'DEF FNside', 'x=200:y=300', '=1',
        'DEF PROCtarget(b{()},x,y)', 'ENDPROC'), output: '200:300:18\r\n'},
    {name: 'nested LOCAL handlers retain the outer call staged structure-array ownership', source: querySource(
        'DIM a{(1) text$}', 'a{(0)}.text$="live"', 'PROCuse(a{()},FNsafe(a{()}))', 'PRINT a{(0)}.text$', 'END',
        'DEF FNsafe(b{()})', 'ON ERROR LOCAL =7', 'ERROR 99,"caught"', '=0',
        'DEF PROCuse(c{()},n%)', 'PRINT ;n%;":";c{(0)}.text$', 'ENDPROC'), output: '7:live\r\nlive\r\n'},
    {name: 'successful structure-array calls retain RETURN-element destinations until copyback', source: querySource(
        'DIM a{(1) text$},v$(1)', 'a{(0)}.text$="array"', 'v$(0)="value"',
        'ON ERROR PRINT REPORT$:END', 'PROCuse(a{()},v$(0))', 'PRINT a{(0)}.text$;":";v$(0)', 'END',
        'DEF PROCuse(b{()},RETURN text$)', 'b{(0)}.text$+="!"', 'text$+="!"', 'ENDPROC'),
        output: 'array!:value!\r\n'}
];

export function registerCompilerStructs({name, createSession, numericProfile = 'native-bbcsdl'}) {
    for (const fixture of [...structCases, ...numericStructCases, ...numericStructLexicalCases, ...lookupStructCases, ...bindingStructCases,
        ...(numericProfile === 'native-bbcsdl' ? [...numericStructNativeCases, ...numericStructLexicalNativeCases] : []), ...structDimCases, ...structDimAllocationCases, ...structArrayQueryCases,
        ...structArrayArgumentCases, ...structArgumentCases]) {
        test(`compiler structs / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'struct.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            if (fixture.output !== undefined)
                assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output, 'latin1'));
            const compiled = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(compiled.status, 0, compiled.stderr.toString());
            assert.deepEqual(compiled.stdout, Buffer.from(reference.output));
            assert.equal(compiled.stderr.length, 0);
        });
    }
    for (const fixture of numericDataStructRefusals) {
        test(`compiler numeric DATA structure refusal / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'struct-data.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output, 'latin1'));
            assert.throws(() => compileSource(fixture.source, {numericProfile, filename: 'struct-data.bas'}), error =>
                error instanceof CompileError && error.code === 'forbidden-feature' &&
                    error.filename === 'struct-data.bas' && error.line === fixture.source.trimEnd().split('\n').length &&
                    error.column === 6);
        });
    }
    for (const fixture of structArrayQueryRefusals) {
        test(`compiler struct query refusal / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'struct-query.bas'});
            assert.equal(reference.status, 'error', JSON.stringify(reference));
            assert.equal(reference.error.code, fixture.code);
            assert.equal(reference.error.line, fixture.line);
            assert.equal(reference.error.basicLine, fixture.basicLine);
            assert.throws(() => compileSource(fixture.source, {numericProfile, filename: 'struct-query.bas'}),
                error => error instanceof CompileError && error.code === 'syntax' && error.line === fixture.line &&
                    error.basicLine === fixture.basicLine && error.filename === 'struct-query.bas');
        });
    }
    for (const fixture of structLayoutCallRefusals.filter(item => item.output !== undefined)) {
        test(`compiler struct layout refusal / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'struct-layout-call.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output, 'latin1'));
            assert.throws(() => compileSource(fixture.source, {numericProfile, filename: 'struct-layout-call.bas'}),
                error => error instanceof CompileError && error.code === 'unsupported-structure-layout-call' &&
                    error.line === fixture.line && error.column === fixture.column);
        });
    }

}
