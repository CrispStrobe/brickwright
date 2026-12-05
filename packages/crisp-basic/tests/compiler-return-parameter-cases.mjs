// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

// Original programs. Every fixed output and error location was independently
// observed in the pinned native and WASM BBCSDL interpreters before compiler
// implementation. No external corpus source or compiler-produced oracle is used.
const source = (...lines) => lines.join('\n') + '\n';

export const returnParameterCases = [
    {id: "basic", name: "scalar RETURN PROC parameters copy their final value to the caller",
        source: source(
            "a%=2", "PROCchange(a%)", "PRINT ;a%",
            "END", "DEF PROCchange(RETURN x%)", "x%+=3",
            "ENDPROC"),
        output: "5\r\n"},
    {id: "all-types", name: "real double integer byte and string RETURN parameters preserve storage conversion",
        source: source(
            "a=1.5:b#=2.5:c%=3:d&=255:s$=\"a\"", "PROCchange(a,b#,c%,d&,s$)", "PRINT ;a;\":\";b#;\":\";c%;\":\";d&;\":\";s$",
            "END", "DEF PROCchange(RETURN w,RETURN x#,RETURN y%,RETURN z&,RETURN t$)", "w+=1:x#+=2:y%+=3:z&+=2:t$+=\"b\"",
            "ENDPROC"),
        output: "2.5:4.5:6:1:ab\r\n"},
    {id: "copy-in-not-alias", name: "RETURN parameters copy in and out without sharing intermediate assignments",
        source: source(
            "a%=2", "PROCchange(a%)", "PRINT ;a%",
            "END", "DEF PROCchange(RETURN x%)", "x%=5",
            "PRINT ;a%;\":\";x%", "a%=9", "PRINT ;x%",
            "ENDPROC"),
        output: "2:5\r\n5\r\n5\r\n"},
    {id: "same-name", name: "a same-name actual is not overwritten by formal restoration",
        source: source(
            "a%=2", "PROCchange(a%)", "PRINT ;a%",
            "END", "DEF PROCchange(RETURN a%)", "a%+=3",
            "ENDPROC"),
        output: "5\r\n"},
    {id: "crossed", name: "crossed actual and formal names copy back staged values",
        source: source(
            "a%=1:b%=2", "PROCchange(a%,b%)", "PRINT ;a%;\":\";b%",
            "END", "DEF PROCchange(RETURN b%,RETURN a%)", "PRINT ;a%;\":\";b%",
            "b%+=10:a%+=20", "ENDPROC"),
        output: "2:1\r\n11:22\r\n"},
    {id: "duplicate-actual", name: "duplicate actuals copy back in reverse order so the first formal wins",
        source: source(
            "a%=1", "PROCchange(a%,a%)", "PRINT ;a%",
            "END", "DEF PROCchange(RETURN x%,RETURN y%)", "x%=2:y%=3",
            "ENDPROC"),
        output: "2\r\n"},
    {id: "normal-formal-is-destination", name: "ordinary formals that name a RETURN destination are not restored over it",
        source: source(
            "a%=1", "PROCchange(a%,9)", "PRINT ;a%",
            "END", "DEF PROCchange(RETURN x%,a%)", "PRINT ;x%;\":\";a%",
            "x%=3", "ENDPROC"),
        output: "1:9\r\n3\r\n"},
    {id: "local-formal", name: "body LOCAL shadows are restored before scalar copyback",
        source: source(
            "a%=1", "PROCchange(a%)", "PRINT ;a%",
            "END", "DEF PROCchange(RETURN x%)", "x%=3",
            "LOCAL x%", "x%=9", "PRINT ;x%",
            "ENDPROC"),
        output: "9\r\n3\r\n"},
    {id: "repeated-local-formal", name: "repeated LOCAL string shadows restore before copyback",
        source: source(
            "a$=\"a\"", "PROCchange(a$)", "PRINT a$",
            "END", "DEF PROCchange(RETURN x$)", "x$+=\"b\"",
            "LOCAL x$", "x$=\"c\"", "LOCAL x$",
            "x$=\"d\"", "PRINT x$", "ENDPROC"),
        output: "d\r\nab\r\n"},
    {id: "recursive", name: "recursive RETURN calls copy values through restored formal bindings",
        source: source(
            "a%=1", "PROCchange(a%,3)", "PRINT ;a%",
            "END", "DEF PROCchange(RETURN x%,n%)", "x%+=n%",
            "IF n%>0 THEN PROCchange(x%,n%-1)", "PRINT ;n%;\":\";x%", "ENDPROC"),
        output: "0:7\r\n1:7\r\n2:7\r\n3:7\r\n7\r\n"},
    {id: "nested-dynamic", name: "nested procedures see RETURN formals through dynamic scope",
        source: source(
            "a%=1:x%=90", "PROCchange(a%)", "PRINT ;a%;\":\";x%",
            "END", "DEF PROCchange(RETURN x%)", "PROCtouch",
            "ENDPROC", "DEF PROCtouch", "x%+=4",
            "ENDPROC"),
        output: "5:90\r\n"},
    {id: "new-actual", name: "an undefined integer actual is created with zero before copy-in",
        source: source(
            "PROCchange(a%)", "PRINT ;a%", "END",
            "DEF PROCchange(RETURN x%)", "PRINT ;x%", "x%=7",
            "ENDPROC"),
        output: "0\r\n7\r\n"},
    {id: "new-string-actual", name: "an undefined string actual is created empty before copy-in",
        source: source(
            "PROCchange(a$)", "PRINT \"<\";a$;\">\"", "END",
            "DEF PROCchange(RETURN x$)", "PRINT \"<\";x$;\">\"", "x$=\"new\"",
            "ENDPROC"),
        output: "<>\r\n<new>\r\n"},
    {id: "new-real-actual", name: "an undefined real actual is created with zero before copy-in",
        source: source(
            "PROCchange(a)", "PRINT ;a", "END",
            "DEF PROCchange(RETURN x)", "PRINT ;x", "x=7.5",
            "ENDPROC"),
        output: "0\r\n7.5\r\n"},
    {id: "mixed-numeric-types", name: "numeric RETURN types convert independently on entry and exit",
        source: source(
            "a%=3:b=4.75:c&=255", "PROCchange(a%,b,c&)", "PRINT ;a%;\":\";b;\":\";c&",
            "END", "DEF PROCchange(RETURN x,RETURN y%,RETURN z%)", "PRINT ;x;\":\";y%;\":\";z%",
            "x=5.9:y%=8:z%=258", "ENDPROC"),
        output: "3:4:255\r\n5:8:2\r\n"},
    {id: "array-element-index", name: "array element actuals evaluate each index once from left to right",
        source: source(
            "DIM a%(2)", "a%()=1,2,3:i%=0", "PROCchange(a%(FNindex),a%(FNindex))",
            "PRINT ;i%;\":\";a%(0);\":\";a%(1);\":\";a%(2)", "END", "DEF FNindex",
            "PRINT ;i%", "i%+=1", "=i%-1",
            "DEF PROCchange(RETURN x%,RETURN y%)", "x%+=10:y%+=20", "ENDPROC"),
        output: "0\r\n1\r\n2:11:22:3\r\n"},
    {id: "array-swap-later-argument", name: "captured array elements retain their allocation across a later SWAP",
        source: source(
            "DIM a%(0),b%(0)", "a%()=1:b%()=2", "PROCchange(a%(0),FNside)",
            "PRINT ;a%(0);\":\";b%(0)", "END", "DEF FNside",
            "SWAP a%(),b%()", "=4", "DEF PROCchange(RETURN x%,n%)",
            "PRINT ;x%;\":\";n%", "x%=9", "ENDPROC"),
        output: "1:4\r\n2:9\r\n"},
    {id: "later-mutation-of-actual", name: "later argument effects do not replace an earlier copy-in value",
        source: source(
            "a%=1", "PROCchange(a%,FNside)", "PRINT ;a%",
            "END", "DEF FNside", "a%=9",
            "=4", "DEF PROCchange(RETURN x%,n%)", "PRINT ;x%;\":\";n%;\":\";a%",
            "x%=3", "ENDPROC"),
        output: "1:4:9\r\n3\r\n"},
    {id: "fn-return-number", name: "FN results are captured before scalar copyback",
        source: source(
            "a%=2", "PRINT ;FNchange(a%);\":\";a%", "END",
            "DEF FNchange(RETURN x%)", "x%+=3", "=x%*2"),
        output: "10:5\r\n"},
    {id: "fn-return-string", name: "FN string results retain their own storage across copyback",
        source: source(
            "a$=\"a\"", "b$=FNchange$(a$)", "PRINT a$;\":\";b$",
            "END", "DEF FNchange$(RETURN x$)", "x$+=\"b\"",
            "=x$"),
        output: "ab:ab\r\n"},
    {id: "fn-result-with-same-actual", name: "a same-name string FN result survives assignment to its actual",
        source: source(
            "a$=\"a\"", "a$=FNchange$(a$)", "PRINT a$",
            "END", "DEF FNchange$(RETURN a$)", "a$+=\"b\"",
            "=a$+\"!\""),
        output: "ab!\r\n"},
    {id: "fn-result-with-local", name: "FN string results survive restoration of a LOCAL formal shadow",
        source: source(
            "a$=\"a\"", "b$=FNchange$(a$)", "PRINT a$;\":\";b$",
            "END", "DEF FNchange$(RETURN x$)", "x$+=\"b\"",
            "LOCAL x$", "x$=\"local\"", "=x$"),
        output: "ab:local\r\n"},
    {id: "null-latin1", name: "string copy-in and copy-out preserve embedded NUL and Latin-1",
        source: source(
            "a$=\"a\"+CHR$(0)", "PROCchange(a$)", "PRINT ;LEN(a$);\":\";ASC(MID$(a$,2,1));\":\";ASC(RIGHT$(a$,1))",
            "END", "DEF PROCchange(RETURN x$)", "x$+=CHR$(255)",
            "ENDPROC"),
        output: "3:0:255\r\n"},
    {id: "array-string-elements", name: "string array element actuals copy back independent strings",
        source: source(
            "DIM a$(1)", "a$()=\"a\",\"b\"", "PROCchange(a$(0),a$(1))",
            "PRINT a$(0);\":\";a$(1)", "END", "DEF PROCchange(RETURN x$,RETURN y$)",
            "x$+=\"x\":y$+=\"y\"", "ENDPROC"),
        output: "ax:by\r\n"},
    {id: "fn-recursive-string", name: "recursive string RETURN arguments preserve FN result ownership",
        source: source(
            "a$=\"a\"", "b$=FNchange$(a$,3)", "PRINT a$;\":\";b$",
            "END", "DEF FNchange$(RETURN x$,n%)", "x$+=STR$n%",
            "IF n%>0 THEN =FNchange$(x$,n%-1)", "=x$+\"!\""),
        output: "a3210:a3210!\r\n"},
    {id: "global-actual-local-shadow", name: "a local shadow of the actual is removed before copyback",
        source: source(
            "a%=1", "PROCchange(a%)", "PRINT ;a%",
            "END", "DEF PROCchange(RETURN x%)", "LOCAL a%",
            "a%=9:x%=3", "ENDPROC"),
        output: "3\r\n"},
    {id: "return-system-format", name: "the format-control scalar can be a RETURN actual",
        source: source(
            "@%=10", "PROCchange(@%)", "PRINT ;@%",
            "END", "DEF PROCchange(RETURN x%)", "x%=11",
            "ENDPROC"),
        output: "11\r\n"},
    {id: "continued-return-call", name: "paired call continuations retain RETURN argument identity",
        source: source(
            "a%=1", "PROCchange(a%\\", "\\)",
            "PRINT ;a%", "END", "DEF PROCchange(RETURN x%)",
            "x%=3", "ENDPROC"),
        output: "3\r\n"},
    {id: "byref-to-byvalue-forward", name: "nested calls forward a RETURN formal as a new copy-in destination",
        source: source(
            "a%=1", "PROCouter(a%)", "PRINT ;a%",
            "END", "DEF PROCouter(RETURN x%)", "PROCinner(x%)",
            "ENDPROC", "DEF PROCinner(RETURN y%)", "y%=7",
            "ENDPROC"),
        output: "7\r\n"},
    {id: "formal-created-before-actuals", name: "all formal bindings exist before evaluating RETURN actuals",
        source: source(
            "PROCchange(x%,y%)", "PRINT ;x%;\":\";y%", "END",
            "DEF PROCchange(RETURN p%,RETURN x%)", "PRINT ;p%;\":\";x%", "p%=7:x%=9",
            "ENDPROC"),
        output: "0:0\r\n7:9\r\n"},

    {id: "actual-string-mutated-later", name: "later changes to a string actual retain the earlier copied value",
        source: source(
            "a$=\"original\"", "PROCchange(a$,FNside)", "PRINT a$",
            "END", "DEF FNside", "a$=\"replacement\"",
            "=4", "DEF PROCchange(RETURN x$,n%)", "PRINT x$",
            "x$+=\"!\"", "ENDPROC"),
        output: "original\r\noriginal!\r\n"},
    {id: "array-local-expiry-later", name: "captured LOCAL array elements survive nested same-name allocations",
        source: source(
            "PROCouter", "END", "DEF PROCouter",
            "LOCAL a%()", "DIM a%(0)", "a%()=2",
            "PROCchange(a%(0),FNside)", "PRINT ;a%(0)", "ENDPROC",
            "DEF FNside", "LOCAL a%()", "DIM a%(0)",
            "a%(0)=8", "=4", "DEF PROCchange(RETURN x%,n%)",
            "x%=9", "ENDPROC"),
        output: "9\r\n"},
    {id: "native-int64-return", name: "native int64 RETURN parameters preserve exact integer storage",
        source: source(
            "a%%=9223372036854775806", "PROCchange(a%%)", "PRINT ;a%%=9223372036854775807",
            "END", "DEF PROCchange(RETURN x%%)", "x%%+=1",
            "ENDPROC"),
        output: "-1\r\n"},
    {id: "early-proc-return", name: "an early ENDPROC copies RETURN values back",
        source: source(
            "a%=1", "PROCchange(a%)", "PRINT ;a%",
            "END", "DEF PROCchange(RETURN x%)", "x%=9",
            "IF TRUE THEN ENDPROC", "x%=10", "ENDPROC"),
        output: "9\r\n"},
    {id: "actual-local-number", name: "RETURN can write a caller LOCAL without changing its restored global",
        source: source(
            "a%=90", "PROCouter", "PRINT ;a%",
            "END", "DEF PROCouter", "LOCAL a%",
            "a%=1", "PROCinner(a%)", "PRINT ;a%",
            "ENDPROC", "DEF PROCinner(RETURN x%)", "x%=9",
            "ENDPROC"),
        output: "9\r\n90\r\n"},
    {id: "actual-local-string", name: "string RETURN can write a caller LOCAL without changing its restored global",
        source: source(
            "a$=\"global\"", "PROCouter", "PRINT a$",
            "END", "DEF PROCouter", "LOCAL a$",
            "a$=\"local\"", "PROCinner(a$)", "PRINT a$",
            "ENDPROC", "DEF PROCinner(RETURN x$)", "x$+=\"!\"",
            "ENDPROC"),
        output: "local!\r\nglobal\r\n"},
    {id: "return-mixed-array-formal", name: "scalar RETURN parameters coexist with aliased whole-array parameters",
        source: source(
            "DIM a%(0)", "a%()=2:b%=3", "PROCchange(a%(),b%)",
            "PRINT ;a%(0);\":\";b%", "END", "DEF PROCchange(x%(),RETURN y%)",
            "x%(0)+=y%:y%+=4", "ENDPROC"),
        output: "5:7\r\n"},
    // SDLIDE 4287-4290: PROCcentretext(X%, FN_stringwidth(" OVR "), ...)
    // with DEF PROCcentretext(RETURN X%, W%, a$) and DEF FN_stringwidth(a$).
    // The FN binds its own a$ and restores the caller's descriptor when it
    // returns (bbexec.c argue/resloc), so the saved formal is unchanged.
    {id: "restored-formal-fn-argument", name: "an FN actual with its own formal of the string formal's name leaves it unchanged",
        source: source(
            "o%=1:X%=100:a$=\"caller\"", "PROCc(X%, FNw(\" OVR \"), LEFT$(\"OVR\", o%))", "PRINT ;X%;\" \";a$",
            "PROCc(X%, FNw(\" 999,99999 \"), STR$(12)+\",\"+STR$(34))", "PRINT ;X%;\" \";a$",
            "END", "DEF PROCc(RETURN X%, W%, a$)", "WHILE ASCa$ = &20 a$ = MID$(a$,2) : ENDWHILE",
            "X% -= W%", "PRINT a$;\" \";W%", "ENDPROC",
            "DEF FNw(a$)", "a$ = a$ + STRING$(40, \"z\")", "MID$(a$, 1, 1) = \"Q\"", "=2 * LEN(a$)"),
        output: "O 90\r\n10 caller\r\n12,34 102\r\n-92 caller\r\n"},
    {id: "restored-formal-nested", name: "writes to the name inside the FN and the routines it calls are undone on return",
        source: source(
            "PROCc(FNw(\"abc\"), a$)", "PRINT \"[\";a$;\"]\"", "a$=\"set\"",
            "PROCc(FNw(\"abcdef\") + FNw(\"\"), a$)", "PRINT \"[\";a$;\"]\"", "END",
            "DEF PROCc(W%, RETURN a$)", "PRINT W%;\" \";a$", "a$ += \"!\"", "ENDPROC",
            "DEF FNw(a$)", "PROCset", "=LEN(a$) + FNv(a$ + a$)",
            "DEF FNv(a$)", "a$ = \"\"", "=7",
            "DEF PROCset", "a$ = a$ + \" set by PROCset\"", "ENDPROC"),
        output: "        25 \r\n[!]\r\n        50 set\r\n[set!]\r\n"},
];

export const returnParameterErrors = [
    {id: "error-type-first", name: "a mismatched first RETURN type stops before later argument effects",
        source: source(
            "PRINT \"before\"", "PROCchange(a$,FNside)", "END",
            "DEF PROCchange(RETURN x%,n%)", "PRINT \"unreachable\"", "ENDPROC",
            "DEF FNside", "PRINT \"side\"", "=1"),
        output: "before\r\n", line: 2, errorCode: 6},
    {id: "error-type-second", name: "a mismatched later RETURN type retains earlier argument effects",
        source: source(
            "PRINT \"before\"", "PROCchange(FNside,a$)", "END",
            "DEF PROCchange(n%,RETURN x%)", "PRINT \"unreachable\"", "ENDPROC",
            "DEF FNside", "PRINT \"side\"", "=1"),
        output: "before\r\nside\r\n", line: 2, errorCode: 6},
    {id: "error-actual-bounds", name: "invalid array element actuals stop before later argument effects",
        source: source(
            "DIM a%(0)", "PRINT \"before\"", "PROCchange(a%(1),FNside)",
            "END", "DEF PROCchange(RETURN x%,n%)", "PRINT \"unreachable\"",
            "ENDPROC", "DEF FNside", "PRINT \"side\"",
            "=1"),
        output: "before\r\n", line: 3, errorCode: 15},
    {id: "error-copy-in-range", name: "numeric copy-in conversion waits until every actual has been evaluated",
        source: source(
            "a=2147483648", "PRINT \"before\"", "PROCchange(a,FNside)",
            "END", "DEF PROCchange(RETURN x%,n%)", "PRINT \"unreachable\"",
            "ENDPROC", "DEF FNside", "PRINT \"side\"",
            "=1"),
        output: "before\r\nside\r\n", line: 3, errorCode: 20},
    {id: "error-copy-out-range", name: "PROC copy-out overflow reports its ENDPROC line",
        source: source(
            "a%=1", "PRINT \"before\"", "PROCchange(a%)",
            "PRINT \"unreachable\"", "END", "DEF PROCchange(RETURN x)",
            "x=2147483648", "PRINT \"body\"", "ENDPROC"),
        output: "before\r\nbody\r\n", line: 9, errorCode: 20},
    {id: "error-fn-copy-out-range", name: "FN copy-out overflow reports its result-return line",
        source: source(
            "a%=1", "PRINT \"before\"", "PRINT ;FNchange(a%)",
            "PRINT \"unreachable\"", "END", "DEF FNchange(RETURN x)",
            "x=2147483648", "PRINT \"body\"", "=7"),
        output: "before\r\nbody\r\n", line: 9, errorCode: 20},
    {id: "error-copy-out-mixed-string", name: "a string formal rejects a numeric actual at the call",
        source: source(
            "PRINT \"before\"", "PROCchange(a%)", "END",
            "DEF PROCchange(RETURN x$)", "x$=\"x\"", "ENDPROC"),
        output: "before\r\n", line: 2, errorCode: 6},


    {id: "numbered-error-copyout", name: "copy-out errors preserve BASIC numbers and physical source lines",
        source: source(
            "10 a%=1", "20 PRINT \"before\"", "30 PROCchange(a%)",
            "40 END", "100 DEF PROCchange(RETURN x)", "110 x=2147483648",
            "120 PRINT \"body\"", "200 ENDPROC"),
        output: "before\r\nbody\r\n", line: 8, basicLine: 200, errorCode: 20},
    {id: "continued-copy-in-range", name: "delayed copy-in failure reports the continued call closing line",
        source: source(
            "a=2147483648", "PRINT \"before\"", "PROCchange(a,\\",
            "\\FNside)", "END", "DEF PROCchange(RETURN x%,n%)",
            "PRINT \"unreachable\"", "ENDPROC", "DEF FNside",
            "PRINT \"side\"", "=1"),
        output: "before\r\nside\r\n", line: 4, errorCode: 20},
];

// Reference behavior is retained here for the explicitly refused pointer-sensitive
// formal-string argument side effects; these are not compiled execution passes.
export const returnParameterRefusals = [
    {id: "formal-mutated-by-later-arg", name: "a later actual cannot replace the saved string formal allocation",
        source: source(
            "a$=\"original\":x$=\"saved\"", "PRINT \"before\"", "PROCchange(a$,FNside)",
            "END", "DEF FNside", "PRINT \"side\"",
            "x$=\"\"", "=4", "DEF PROCchange(RETURN x$,n%)",
            "PRINT \"unreachable\"", "ENDPROC"),
        output: "before\r\nside\r\n", line: 3, errorCode: 31},
    {id: "formal-created-by-later-arg", name: "a later actual cannot allocate a previously empty string formal",
        source: source(
            "a$=\"original\"", "PRINT \"before\"", "PROCchange(a$,FNside)",
            "END", "DEF FNside", "PRINT \"side\"",
            "x$=\"changed\"", "=4", "DEF PROCchange(RETURN x$,n%)",
            "PRINT \"unreachable\"", "ENDPROC"),
        output: "before\r\nside\r\n", line: 3, errorCode: 31},
    {id: "formal-inplace-by-later-arg", name: "in-place edits of a saved string formal survive ordinary restoration",
        source: source(
            "a$=\"original\":x$=\"saved\"", "PRINT \"before\"", "PROCchange(a$,FNside)",
            "PRINT a$;\":\";x$", "END", "DEF FNside",
            "PRINT \"side\"", "LEFT$(x$,1)=\"!\"", "=4",
            "DEF PROCchange(RETURN x$,n%)", "PRINT x$", "x$+=\"!\"",
            "ENDPROC"),
        output: "before\r\nside\r\noriginal\r\noriginal!:!aved\r\n"},
    {id: "formal-local-in-fn-argument", name: "an FN that writes the name through LOCAL rather than a formal stays refused",
        source: source(
            "a$=\"original\"", "PRINT \"before\"", "PROCchange(a$,FNside(\"x\"))",
            "PRINT a$", "END", "DEF FNside(b$)", "LOCAL x$",
            "x$=\"changed\"", "=4", "DEF PROCchange(RETURN x$,n%)",
            "ENDPROC"),
        output: "before\r\noriginal\r\n"},
    {id: "formal-returned-in-fn-argument", name: "an FN with a RETURN formal of the name stays refused",
        source: source(
            "a$=\"original\":x$=\"saved\"", "PRINT \"before\"", "PROCchange(a$,FNside(x$))",
            "PRINT a$;\":\";x$", "END", "DEF FNside(RETURN x$)",
            "x$=\"changed\"", "=4", "DEF PROCchange(RETURN x$,n%)",
            "ENDPROC"),
        output: "before\r\n", line: 3, errorCode: 31},
];

export function registerCompilerReturnParameters({name, createSession, numericProfile}) {
    for (const fixture of [...returnParameterCases, ...returnParameterErrors]) {
        test(`compiler RETURN parameter / ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'return-parameter.bas'});
            assert.equal(reference.status, fixture.line ? 'error' : 'completed', JSON.stringify(reference));
            const expected = Buffer.from(fixture.output, 'latin1');
            assert.deepEqual(Buffer.from(reference.output), expected, 'independent reference must match the fixed byte anchor');
            if (fixture.line) {
                assert.equal(reference.error.line, fixture.line);
                assert.equal(reference.error.basicLine, fixture.basicLine ?? fixture.line);
                assert.equal(reference.error.code, fixture.errorCode);
            }
            const result = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(result.status, fixture.line ? 1 : 0, result.stderr.toString());
            assert.deepEqual(result.stdout, expected);
            // The compiled diagnostic reports the physical source line. The
            // interpreter also carries its independently checked BASIC number.
            if (fixture.line)
                assert.match(result.stderr.toString(), new RegExp(`BASIC line ${fixture.line}:`));
            else assert.equal(result.stderr.length, 0);
        });
    }
}
