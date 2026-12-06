// SPDX-License-Identifier: BSD-3-Clause
// Original fixtures with fixed outputs independently observed in the pinned
// native and WASM interpreters. Generated C did not supply these expectations.
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

export const blockIfContinuationCases = [
    {
        "id": "simple-0",
        "name": "simple-0",
        "source": "IF 0+\\\n\\0 THEN\nPRINT \"yes\"\nELSE\nPRINT \"no\"\nENDIF\nPRINT \"tail\"\nEND\n",
        "output": "no\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "simple-1",
        "name": "simple-1",
        "source": "IF 1+\\\n\\0 THEN\nPRINT \"yes\"\nELSE\nPRINT \"no\"\nENDIF\nPRINT \"tail\"\nEND\n",
        "output": "yes\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "nested-0-0",
        "name": "nested-0-0",
        "source": "IF 0 THEN\nIF 0+\\\n\\0 THEN\nPRINT \"inner yes\"\nELSE\nPRINT \"inner no\"\nENDIF\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT \"tail\"\nEND\n",
        "output": "outer no\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "nested-0-1",
        "name": "nested-0-1",
        "source": "IF 0 THEN\nIF 1+\\\n\\0 THEN\nPRINT \"inner yes\"\nELSE\nPRINT \"inner no\"\nENDIF\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT \"tail\"\nEND\n",
        "output": "outer no\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "nested-1-0",
        "name": "nested-1-0",
        "source": "IF 1 THEN\nIF 0+\\\n\\0 THEN\nPRINT \"inner yes\"\nELSE\nPRINT \"inner no\"\nENDIF\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT \"tail\"\nEND\n",
        "output": "inner no\r\nouter body\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "nested-1-1",
        "name": "nested-1-1",
        "source": "IF 1 THEN\nIF 1+\\\n\\0 THEN\nPRINT \"inner yes\"\nELSE\nPRINT \"inner no\"\nENDIF\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT \"tail\"\nEND\n",
        "output": "inner yes\r\nouter body\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "continued-outer-0-0",
        "name": "continued-outer-0-0",
        "source": "IF 0+\\\n\\0 THEN\nIF 0 THEN\nPRINT \"inner yes\"\nELSE\nPRINT \"inner no\"\nENDIF\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT \"tail\"\nEND\n",
        "output": "outer no\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "continued-outer-0-1",
        "name": "continued-outer-0-1",
        "source": "IF 0+\\\n\\0 THEN\nIF 1 THEN\nPRINT \"inner yes\"\nELSE\nPRINT \"inner no\"\nENDIF\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT \"tail\"\nEND\n",
        "output": "outer no\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "continued-outer-1-0",
        "name": "continued-outer-1-0",
        "source": "IF 1+\\\n\\0 THEN\nIF 0 THEN\nPRINT \"inner yes\"\nELSE\nPRINT \"inner no\"\nENDIF\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT \"tail\"\nEND\n",
        "output": "inner no\r\nouter body\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "continued-outer-1-1",
        "name": "continued-outer-1-1",
        "source": "IF 1+\\\n\\0 THEN\nIF 1 THEN\nPRINT \"inner yes\"\nELSE\nPRINT \"inner no\"\nENDIF\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT \"tail\"\nEND\n",
        "output": "inner yes\r\nouter body\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "arguments-order",
        "name": "three continued arguments preserve left-to-right effects",
        "source": "calls%=0\nIF FNjoin(FNarg(1),\\\n\\FNarg(2),\\\n\\FNarg(3))=123 THEN\nPRINT \"yes\"\nELSE\nPRINT \"no\"\nENDIF\nPRINT ;calls%\nEND\nDEF FNarg(n%)\ncalls%+=1\nPRINT \"arg:\";n%\n=n%\nDEF FNjoin(a%,b%,c%)=a%*100+b%*10+c%\n",
        "output": "arg:1\r\narg:2\r\narg:3\r\nyes\r\n3\r\n"
    },
    {
        "id": "return-search",
        "name": "array-reference search copies RETURN index back before entering the branch",
        "source": "DIM values%(2)\nvalues%()=4,7,9:found%=-1\nIF FNsearch(values%(),\\\n\\7,found%) THEN\nPRINT \"found:\";found%\nELSE\nPRINT \"missing\"\nENDIF\nPRINT ;found%;\":\";values%(1)\nEND\nDEF FNsearch(a%(),needle%,RETURN index%)\nLOCAL i%\nindex%=-1\nFOR i%=0 TO DIM(a%(),1)\nIF a%(i%)=needle% THEN index%=i%\nNEXT\n=index%>=0\n",
        "output": "found:1\r\n1:7\r\n",
        "compiledWasmId": "block-if-return-array"
    },
    {
        "id": "return-before-truth",
        "name": "RETURN string copyback completes before condition type failure",
        "source": "10 result$=\"a\"\n20 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$;\":\";result$:END\n30 IF FNchange$(result$,\\\n80 \\\"b\") THEN\n90 PRINT \"wrong\"\n100 ENDIF\n110 END\n200 DEF FNchange$(RETURN value$,suffix$)\n210 value$+=suffix$\n220 =value$\n",
        "output": "6:80:Type mismatch:ab\r\n"
    },
    {
        "id": "recursive",
        "name": "recursive functions preserve continued block return paths",
        "source": "PRINT ;FNsum(4)\nEND\nDEF FNsum(n%)\nIF n%>\\\n\\0 THEN\n=n%+FNsum(n%-1)\nELSE\n=0\nENDIF\n",
        "output": "10\r\n"
    },
    {
        "id": "blank-record",
        "name": "blank numbered records preserve paired continuation and source identities",
        "source": "10 IF 1+\\\n\n70 \\2=3 THEN\n100 PRINT \"yes\"\n150 ELSE\n170 PRINT \"no\"\n210 ENDIF\n300 END\n",
        "output": "yes\r\n",
        "compact": true
    },
    {
        "id": "string-comparison",
        "name": "owned string condition preserves concatenation and comparison",
        "source": "a$=\"a\"\nIF (a$+\\\n\\\"b\")=\"ab\" THEN\nPRINT \"joined\"\nELSE\nPRINT \"wrong\"\nENDIF\nEND\n",
        "output": "joined\r\n"
    },
    {
        "id": "condition-fractions",
        "name": "continued fractional conditions retain integer truth conversion",
        "source": "IF 0.5+\\\n\\0 THEN\nPRINT \"wrong\"\nELSE\nPRINT \"zero\"\nENDIF\nIF -1.5+\\\n\\0 THEN\nPRINT \"nonzero\"\nENDIF\nEND\n",
        "output": "zero\r\nnonzero\r\n"
    },
    {
        "id": "error-div-lookup",
        "name": "DIV error follows lookahead onto the continued record",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF 1 DIV 0\\\n70 \\+1 THEN\n100 PRINT \"wrong\"\n110 ENDIF\n150 END\n",
        "output": "18:70:Division by zero\r\n"
    },
    {
        "id": "error-div-operand",
        "name": "DIV error follows its continued operand record",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF 1 DIV\\\n70 \\0 THEN\n100 PRINT \"wrong\"\n110 ENDIF\n150 END\n",
        "output": "18:70:Division by zero\r\n"
    },
    {
        "id": "error-missing-before",
        "name": "undefined first-record leaf fails before continuation lookahead",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF missing%\\\n70 \\+1 THEN\n100 PRINT \"wrong\"\n110 ENDIF\n150 END\n",
        "output": "26:20:No such variable\r\n"
    },
    {
        "id": "error-missing-after",
        "name": "undefined continued leaf reports its own BASIC record",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF 1+\\\n70 \\missing% THEN\n100 PRINT \"wrong\"\n110 ENDIF\n150 END\n",
        "output": "26:70:No such variable\r\n"
    },
    {
        "id": "error-string-truth",
        "name": "completed string condition reports the final physical record",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF \"a\"+\\\n70 \\\"b\" THEN\n100 PRINT \"wrong\"\n110 ENDIF\n150 END\n",
        "output": "6:70:Type mismatch\r\n"
    },
    {
        "id": "error-complete-builtin",
        "name": "complete builtin fails before subsequent continuation lookahead",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF SQR(-1)\\\n70 \\+1 THEN\n100 PRINT \"wrong\"\n110 ENDIF\n150 END\n",
        "output": "21:20:Negative root\r\n"
    },
    {
        "id": "error-continued-builtin",
        "name": "builtin with continued argument reports that argument record",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF SQR(\\\n70 \\-1) THEN\n100 PRINT \"wrong\"\n110 ENDIF\n150 END\n",
        "output": "21:70:Negative root\r\n"
    },
    {
        "id": "error-early-array",
        "name": "first array bounds check precedes later continued argument effects",
        "source": "10 DIM a%(1,1)\n20 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n30 IF a%(2,\\\n70 \\FNside) THEN\n100 PRINT \"wrong\"\n110 ENDIF\n150 END\n200 DEF FNside\n210 PRINT \"unexpected\"\n220 =1\n",
        "output": "15:30:Bad subscript\r\n"
    },
    {
        "id": "error-later-argument",
        "name": "later argument error preserves earlier argument effects",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF FNsum(FNside,\\\n70 \\missing%) THEN\n100 PRINT \"wrong\"\n110 ENDIF\n150 END\n200 DEF FNside\n210 PRINT \"first\"\n220 =1\n300 DEF FNsum(a%,b%)=a%+b%\n",
        "output": "first\r\n26:70:No such variable\r\n",
        "compiledWasmId": "block-if-error-line",
        "requiresErrorTrapping": true
    },
    {
        "id": "error-fn-body",
        "name": "called function error keeps its body BASIC record",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF FNsum(1,\\\n70 \\2) THEN\n100 PRINT \"wrong\"\n110 ENDIF\n150 END\n200 DEF FNsum(a%,b%)\n210 =1 DIV 0\n",
        "output": "18:210:Division by zero\r\n"
    },
    {
        "id": "keyword-builtin-dim",
        "name": "DIM expression remains permitted within a continued condition",
        "source": "DIM a%(2)\nIF DIM(a%(),\\\n\\1)=2 THEN\nPRINT \"two\"\nENDIF\nEND\n",
        "output": "two\r\n",
        "compact": true
    },
    {
        "id": "numeric-members",
        "name": "continued block condition composes with digit-leading structure members",
        "source": "DIM pal{0%(2)}\npal.0%(1)=7\nIF pal.0%(\\\n\\1)=7 THEN\nPRINT \"palette\"\nENDIF\nEND\n",
        "output": "palette\r\n"
    },
    {
        "id": "two-continued-inner",
        "name": "false outer block skips two complete continued nested blocks",
        "source": "IF 0 THEN\nIF 0+\\\n\\0 THEN\nPRINT \"inner yes\"\nENDIF\nIF 1+\\\n\\0 THEN\nPRINT \"other yes\"\nENDIF\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT \"tail\"\nEND\n",
        "output": "outer no\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "continuation-after-if",
        "name": "condition may begin on the continuation record",
        "source": "IF \\\n\\1 THEN\nPRINT \"yes\"\nENDIF\nEND\n",
        "output": "yes\r\n",
        "compact": true
    },
    {
        "id": "continuation-before-then",
        "name": "THEN alone on the final record starts the block",
        "source": "IF 1\\\n\\THEN\nPRINT \"yes\"\nENDIF\nEND\n",
        "output": "yes\r\n",
        "compact": true
    },
    {
        "id": "empty-middle-record",
        "name": "an empty paired middle record preserves the condition",
        "source": "IF 1+\\\n\\\\\n\\2=3 THEN\nPRINT \"yes\"\nENDIF\nEND\n",
        "output": "yes\r\n",
        "compact": true
    },
    {
        "id": "skipped-effects",
        "name": "false outer block skips nested continued function effects",
        "source": "calls%=0\nIF 0 THEN\nIF FNside(\\\n\\7) THEN\nPRINT \"wrong\"\nELSE\nPRINT \"also wrong\"\nENDIF\nELSE\nPRINT \"outer\"\nENDIF\nPRINT ;calls%\nEND\nDEF FNside(n%)\ncalls%+=1\nPRINT \"unexpected\"\n=n%\n",
        "output": "outer\r\n0\r\n",
        "compiledWasmId": "block-if-nested"
    },
    {
        "id": "loops",
        "name": "loop iterations choose the continued block once per iteration",
        "source": "sum%=0\nFOR i%=0 TO 3\nIF i% MOD\\\n\\2 THEN\nsum%+=i%\nELSE\nsum%+=10\nENDIF\nNEXT\nPRINT ;sum%\nEND\n",
        "output": "24\r\n",
        "compact": true
    },
    {
        "id": "short-circuit-absent",
        "name": "AND and OR retain evaluation of both continued operands",
        "source": "IF FNside(1) OR\\\n\\FNside(0) THEN\nPRINT \"yes\"\nENDIF\nIF FNside(0) AND\\\n\\FNside(1) THEN\nPRINT \"wrong\"\nELSE\nPRINT \"no\"\nENDIF\nEND\nDEF FNside(n%)\nPRINT ;n%\n=n%\n",
        "output": "1\r\n0\r\nyes\r\n0\r\n1\r\nno\r\n"
    },
    {
        "id": "return-before-false",
        "name": "RETURN copyback is visible in the false arm",
        "source": "value%=0\nIF FNchange(value%,\\\n\\3) THEN\nPRINT \"wrong\"\nELSE\nPRINT ;value%\nENDIF\nEND\nDEF FNchange(RETURN result%,n%)\nresult%=n%\n=0\n",
        "output": "3\r\n"
    },
    {
        "id": "string-operator-text",
        "name": "control words colons and backslashes inside strings remain literal",
        "source": "IF \"IF: THEN ELSE \\\\\"=\\\n\\\"IF: THEN ELSE \\\\\" THEN\nPRINT \"literal\"\nENDIF\nEND\n",
        "output": "literal\r\n"
    }
];

export const blockIfContinuationOracleRefusals = [
    {
        "id": "refused-inline",
        "name": "inline IF with continuation retains physical ELSE refusal",
        "source": "IF 0 THEN PRINT \"yes\";\\\n\\\"tail\" ELSE PRINT \"no\"\nPRINT \"after\"\nEND\n",
        "output": "after\r\n"
    },
    {
        "id": "refused-then-before-join",
        "name": "THEN before continuation does not become an ordinary block",
        "source": "IF 0 THEN \\\n\\\nPRINT \"yes\"\nENDIF\nPRINT \"after\"\nEND\n",
        "output": "yes\r\nafter\r\n"
    },
    {
        "id": "refused-trailing-then",
        "name": "THEN followed by whitespace retains physical-record refusal",
        "source": "IF 0+\\\n\\0 THEN \nPRINT \"yes\"\nELSE\nPRINT \"no\"\nENDIF\nPRINT \"after\"\nEND\n",
        "output": "yes\r\nafter\r\n"
    },
    {
        "id": "refused-colon-prefix",
        "name": "a statement prefix before a continued IF remains outside the slice",
        "source": "x%=1:IF x%+\\\n\\0 THEN\nPRINT \"yes\"\nENDIF\nEND\n",
        "output": "yes\r\n"
    }
];

export function registerCompilerBlockIfContinuation({name, createSession, numericProfile}) {
    for (const fixture of blockIfContinuationCases) {
        test(`continued block IF / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'block-if-continuation.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output, 'latin1'));
            const result = await execute(await build(await workspace(t), fixture.source,
                ['-fsanitize=undefined', '-fno-sanitize-recover=all'], numericProfile));
            assert.equal(result.status, 0, result.stderr.toString());
            assert.deepEqual(result.stdout, Buffer.from(fixture.output, 'latin1'));
            assert.equal(result.stderr.length, 0);
        });
    }
    for (const fixture of blockIfContinuationOracleRefusals) {
        test(`continued block IF boundary / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'block-if-refusal.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output, 'latin1'));
            assert.throws(() => compileSource(fixture.source, {numericProfile, filename: 'block-if-refusal.bas'}),
                error => error instanceof CompileError && error.code === 'unsupported-continuation' &&
                    error.filename === 'block-if-refusal.bas' && error.line === 1);
        });
    }
}
