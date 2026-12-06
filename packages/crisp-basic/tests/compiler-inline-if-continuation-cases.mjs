// SPDX-License-Identifier: BSD-3-Clause
// Original fixtures: every fixed byte output was independently observed in
// both the locked native and WASM interpreters before compiling these sources.
import assert from 'node:assert/strict';
import test from 'node:test';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

import {chainedIfCases} from './compiler-chained-if-cases.mjs';
import {gosubReturnCases, profileTargetedReturns} from './compiler-gosub-return-cases.mjs';

export const inlineIfContinuationCases = [
    ...chainedIfCases,
    ...gosubReturnCases,
    {
        "id": "simple-bare-0-noelse",
        "name": "simple-bare-0-noelse",
        "source": "x%=1\nIF 0+\\\n\\0 x%=2\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "1\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-0-bare-0-noelse",
        "name": "outer-0-bare-0-noelse",
        "source": "x%=1\nIF 0 THEN\nIF 0+\\\n\\0 x%=2\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer no\r\n1\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-1-bare-0-noelse",
        "name": "outer-1-bare-0-noelse",
        "source": "x%=1\nIF 1 THEN\nIF 0+\\\n\\0 x%=2\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer body\r\n1\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "simple-bare-0-else",
        "name": "simple-bare-0-else",
        "source": "x%=1\nIF 0+\\\n\\0 x%=2 ELSE x%=3\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "3\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-0-bare-0-else",
        "name": "outer-0-bare-0-else",
        "source": "x%=1\nIF 0 THEN\nIF 0+\\\n\\0 x%=2 ELSE x%=3\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer no\r\n1\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-1-bare-0-else",
        "name": "outer-1-bare-0-else",
        "source": "x%=1\nIF 1 THEN\nIF 0+\\\n\\0 x%=2 ELSE x%=3\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer body\r\n3\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "simple-bare-1-noelse",
        "name": "simple-bare-1-noelse",
        "source": "x%=1\nIF 1+\\\n\\0 x%=2\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "2\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-0-bare-1-noelse",
        "name": "outer-0-bare-1-noelse",
        "source": "x%=1\nIF 0 THEN\nIF 1+\\\n\\0 x%=2\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer no\r\n1\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-1-bare-1-noelse",
        "name": "outer-1-bare-1-noelse",
        "source": "x%=1\nIF 1 THEN\nIF 1+\\\n\\0 x%=2\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer body\r\n2\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "simple-bare-1-else",
        "name": "simple-bare-1-else",
        "source": "x%=1\nIF 1+\\\n\\0 x%=2 ELSE x%=3\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "2\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-0-bare-1-else",
        "name": "outer-0-bare-1-else",
        "source": "x%=1\nIF 0 THEN\nIF 1+\\\n\\0 x%=2 ELSE x%=3\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer no\r\n1\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-1-bare-1-else",
        "name": "outer-1-bare-1-else",
        "source": "x%=1\nIF 1 THEN\nIF 1+\\\n\\0 x%=2 ELSE x%=3\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer body\r\n2\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "simple-then-0-noelse",
        "name": "simple-then-0-noelse",
        "source": "x%=1\nIF 0+\\\n\\0 THEN x%=2\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "1\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-0-then-0-noelse",
        "name": "outer-0-then-0-noelse",
        "source": "x%=1\nIF 0 THEN\nIF 0+\\\n\\0 THEN x%=2\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer no\r\n1\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-1-then-0-noelse",
        "name": "outer-1-then-0-noelse",
        "source": "x%=1\nIF 1 THEN\nIF 0+\\\n\\0 THEN x%=2\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer body\r\n1\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "simple-then-0-else",
        "name": "simple-then-0-else",
        "source": "x%=1\nIF 0+\\\n\\0 THEN x%=2 ELSE x%=3\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "3\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-0-then-0-else",
        "name": "outer-0-then-0-else",
        "source": "x%=1\nIF 0 THEN\nIF 0+\\\n\\0 THEN x%=2 ELSE x%=3\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer no\r\n1\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-1-then-0-else",
        "name": "outer-1-then-0-else",
        "source": "x%=1\nIF 1 THEN\nIF 0+\\\n\\0 THEN x%=2 ELSE x%=3\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer body\r\n3\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "simple-then-1-noelse",
        "name": "simple-then-1-noelse",
        "source": "x%=1\nIF 1+\\\n\\0 THEN x%=2\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "2\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-0-then-1-noelse",
        "name": "outer-0-then-1-noelse",
        "source": "x%=1\nIF 0 THEN\nIF 1+\\\n\\0 THEN x%=2\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer no\r\n1\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-1-then-1-noelse",
        "name": "outer-1-then-1-noelse",
        "source": "x%=1\nIF 1 THEN\nIF 1+\\\n\\0 THEN x%=2\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer body\r\n2\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "simple-then-1-else",
        "name": "simple-then-1-else",
        "source": "x%=1\nIF 1+\\\n\\0 THEN x%=2 ELSE x%=3\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "2\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-0-then-1-else",
        "name": "outer-0-then-1-else",
        "source": "x%=1\nIF 0 THEN\nIF 1+\\\n\\0 THEN x%=2 ELSE x%=3\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer no\r\n1\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "outer-1-then-1-else",
        "name": "outer-1-then-1-else",
        "source": "x%=1\nIF 1 THEN\nIF 1+\\\n\\0 THEN x%=2 ELSE x%=3\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;x%\nPRINT \"tail\"\nEND\n",
        "output": "outer body\r\n2\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "many-body-0",
        "name": "many-body-0",
        "source": "x%=1\nIF 0+\\\n\\0 THEN x%=2:PRINT \"body\":x%+=3 ELSE x%=9:PRINT \"else\"\nPRINT ;x%\nEND\n",
        "output": "else\r\n9\r\n",
        "compact": true
    },
    {
        "id": "many-body-1",
        "name": "many-body-1",
        "source": "x%=1\nIF 1+\\\n\\0 THEN x%=2:PRINT \"body\":x%+=3 ELSE x%=9:PRINT \"else\"\nPRINT ;x%\nEND\n",
        "output": "body\r\n5\r\n",
        "compact": true
    },
    {
        "id": "numeric-member-0",
        "name": "numeric-member-0",
        "source": "DIM pal{0%(2)}\npal.0%(1)=7\nIF 0+\\\n\\pal.0%(1)=8 pal.0%(2)=9\nPRINT ;pal.0%(1);\":\";pal.0%(2)\nEND\n",
        "output": "7:0\r\n"
    },
    {
        "id": "numeric-member-1",
        "name": "numeric-member-1",
        "source": "DIM pal{0%(2)}\npal.0%(1)=7\nIF 1+\\\n\\pal.0%(1)=8 pal.0%(2)=9\nPRINT ;pal.0%(1);\":\";pal.0%(2)\nEND\n",
        "output": "7:9\r\n"
    },
    {
        "id": "error-div-before",
        "name": "division before the join reports lookahead onto the continued record",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF 1 DIV 0\\\n70 \\+1 THEN PRINT \"wrong\"\n90 PRINT \"tail\"\n100 END\n",
        "output": "18:70:Division by zero\r\n"
    },
    {
        "id": "error-div-after",
        "name": "division by the continued operand reports that operand record",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF 1 DIV\\\n70 \\0 THEN PRINT \"wrong\"\n90 PRINT \"tail\"\n100 END\n",
        "output": "18:70:Division by zero\r\n"
    },
    {
        "id": "error-missing-before",
        "name": "an undefined first-record condition leaf fails before the join",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF missing%\\\n70 \\+1 THEN PRINT \"wrong\"\n90 PRINT \"tail\"\n100 END\n",
        "output": "26:20:No such variable\r\n"
    },
    {
        "id": "error-missing-after",
        "name": "an undefined final-record condition leaf reports its own record",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF 1+\\\n70 \\missing% THEN PRINT \"wrong\"\n90 PRINT \"tail\"\n100 END\n",
        "output": "26:70:No such variable\r\n"
    },
    {
        "id": "error-string-truth",
        "name": "a completed string condition reports the final physical record",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF \"a\"+\\\n70 \\\"b\" THEN PRINT \"wrong\"\n90 PRINT \"tail\"\n100 END\n",
        "output": "6:70:Type mismatch\r\n"
    },
    {
        "id": "error-body-error",
        "name": "a selected inline body failure reports its final physical record",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF 1+\\\n70 \\0 THEN PRINT ;missing%\n90 PRINT \"tail\"\n100 END\n",
        "output": "26:70:No such variable\r\n"
    },
    {
        "id": "error-body-skipped-error",
        "name": "a false condition skips the failing inline body",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF 0+\\\n70 \\0 THEN PRINT ;missing%\n90 PRINT \"tail\"\n100 END\n",
        "output": "tail\r\n"
    },
    {
        "id": "arguments-order",
        "name": "three continued arguments preserve left-to-right effects before the inline body",
        "source": "calls%=0\nIF FNjoin(FNarg(1),\\\n\\FNarg(2),\\\n\\FNarg(3))=123 PRINT \"yes\":PRINT ;calls% ELSE PRINT \"no\"\nPRINT \"tail\"\nEND\nDEF FNarg(n%)\ncalls%+=1\nPRINT \"arg:\";n%\n=n%\nDEF FNjoin(a%,b%,c%)=a%*100+b%*10+c%\n",
        "output": "arg:1\r\narg:2\r\narg:3\r\nyes\r\n3\r\ntail\r\n"
    },
    {
        "id": "return-search-7",
        "name": "successful array search copies its RETURN index and preserves the SDLIDE-style flags",
        "source": "DIM values%(2)\nvalues%()=4,7,9:found%=-1:flags%=&30007\nIF NOT FNsearch(values%(),\\\n\\7,found%) flags% AND= &30000\nPRINT ;found%;\":\";flags%;\":\";values%(1)\nEND\nDEF FNsearch(a%(),needle%,RETURN index%)\nLOCAL i%\nindex%=-1\nFOR i%=0 TO DIM(a%(),1)\nIF a%(i%)=needle% THEN index%=i%\nNEXT\n=index%>=0\n",
        "output": "1:196615:7\r\n"
    },
    {
        "id": "return-search-8",
        "name": "failed array search copies its RETURN index before NOT selects the flags update",
        "source": "DIM values%(2)\nvalues%()=4,7,9:found%=-1:flags%=&30007\nIF NOT FNsearch(values%(),\\\n\\8,found%) flags% AND= &30000\nPRINT ;found%;\":\";flags%;\":\";values%(1)\nEND\nDEF FNsearch(a%(),needle%,RETURN index%)\nLOCAL i%\nindex%=-1\nFOR i%=0 TO DIM(a%(),1)\nIF a%(i%)=needle% THEN index%=i%\nNEXT\n=index%>=0\n",
        "output": "-1:196608:7\r\n",
        "compiledWasmId": "inline-if-return-array"
    },
    {
        "id": "return-before-truth",
        "name": "RETURN string copyback completes before the final-record truth-conversion error",
        "source": "10 result$=\"a\"\n20 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$;\":\";result$:END\n30 IF FNchange$(result$,\\\n80 \\\"b\") PRINT \"wrong\"\n90 END\n200 DEF FNchange$(RETURN value$,suffix$)\n210 value$+=suffix$\n220 =value$\n",
        "output": "6:80:Type mismatch:ab\r\n"
    },
    {
        "id": "blank-record",
        "name": "blank numbered records preserve the inline continuation and record identities",
        "source": "10 IF 1+\\\n\n70 \\2=3 PRINT \"yes\"\n100 PRINT \"tail\"\n300 END\n",
        "output": "yes\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "marker-only-0",
        "name": "marker-only-0",
        "source": "10 IF 0+\\\n20 \\\\\n70 \\0 PRINT \"yes\" ELSE PRINT \"no\"\n100 PRINT \"tail\"\n200 END\n",
        "output": "no\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "marker-only-1",
        "name": "marker-only-1",
        "source": "10 IF 1+\\\n20 \\\\\n70 \\0 PRINT \"yes\" ELSE PRINT \"no\"\n100 PRINT \"tail\"\n200 END\n",
        "output": "yes\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "skip-call-0",
        "name": "a skipped outer block does not evaluate the continued function condition",
        "source": "calls%=0\nIF 0 THEN\nIF FNarg(1)+\\\n\\FNarg(2)=3 PRINT \"yes\" ELSE PRINT \"no\"\nPRINT \"body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;calls%\nEND\nDEF FNarg(n%)\ncalls%+=1\nPRINT \"arg:\";n%\n=n%\n",
        "output": "outer no\r\n0\r\n",
        "compiledWasmId": "inline-if-skipped-call"
    },
    {
        "id": "skip-call-1",
        "name": "an active outer block evaluates each continued condition call once",
        "source": "calls%=0\nIF 1 THEN\nIF FNarg(1)+\\\n\\FNarg(2)=3 PRINT \"yes\" ELSE PRINT \"no\"\nPRINT \"body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT ;calls%\nEND\nDEF FNarg(n%)\ncalls%+=1\nPRINT \"arg:\";n%\n=n%\n",
        "output": "arg:1\r\narg:2\r\nyes\r\nbody\r\n2\r\n"
    },
    {
        "id": "continued-outer-0",
        "name": "continued-outer-0",
        "source": "IF 0+\\\n\\0 THEN\nIF 0+\\\n\\0 PRINT \"wrong\" ELSE PRINT \"inner no\"\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT \"tail\"\nEND\n",
        "output": "outer no\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "continued-outer-1",
        "name": "continued-outer-1",
        "source": "IF 1+\\\n\\0 THEN\nIF 0+\\\n\\0 PRINT \"wrong\" ELSE PRINT \"inner no\"\nPRINT \"outer body\"\nELSE\nPRINT \"outer no\"\nENDIF\nPRINT \"tail\"\nEND\n",
        "output": "inner no\r\nouter body\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "string-expression",
        "name": "owned string condition and selected string assignment preserve byte output",
        "source": "s$=\"a\"\nIF (s$+\\\n\\\"b\")=\"ab\" s$+=\"c\":PRINT s$ ELSE PRINT \"wrong\"\nEND\n",
        "output": "ac\r\n"
    },
    {
        "id": "fractional",
        "name": "continued fractional conditions retain integer truth conversion",
        "source": "IF 0.5+\\\n\\0 PRINT \"wrong\" ELSE PRINT \"zero\"\nIF -1.5+\\\n\\0 PRINT \"nonzero\" ELSE PRINT \"wrong\"\nEND\n",
        "output": "zero\r\nnonzero\r\n"
    },
    {
        "id": "loop",
        "name": "loop visits preserve true and false inline updates",
        "source": "total%=0\nFOR i%=0 TO 3\nIF i%+\\\n\\0 total%+=i% ELSE total%+=10\nNEXT\nPRINT ;total%\nEND\n",
        "output": "16\r\n",
        "compact": true
    },
    {
        "id": "proc-body",
        "name": "selected final-record procedure calls execute in order",
        "source": "IF 1+\\\n\\0 PROCbody(\"a\"):PROCbody(\"b\") ELSE PRINT \"wrong\"\nEND\nDEF PROCbody(s$)\nPRINT s$\nENDPROC\n",
        "output": "a\r\nb\r\n"
    },
    {
        "id": "dim-body",
        "name": "selected final-record DIM and indexed assignment compose",
        "source": "n%=2\nIF 1+\\\n\\0 THEN DIM a%(n%):a%(2)=7 ELSE PRINT \"wrong\"\nPRINT ;a%(2)\nEND\n",
        "output": "7\r\n"
    },
    {
        "id": "return-error",
        "name": "RETURN copyback completes before a failing selected body",
        "source": "10 result%=1\n20 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$;\":\";result%:END\n30 IF FNchange(result%,\\\n80 \\2) PRINT ;missing%\n90 END\n200 DEF FNchange(RETURN value%,n%)\n210 value%+=n%\n220 =1\n",
        "output": "26:80:No such variable:3\r\n",
        "compiledWasmId": "inline-if-error-copyback"
    },
    {
        "id": "callee-error",
        "name": "a condition function failure retains its callee BASIC record",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF FNbad(1,\\\n70 \\2) PRINT \"wrong\"\n80 END\n200 DEF FNbad(a%,b%)\n210 =1 DIV 0\n",
        "output": "18:210:Division by zero\r\n"
    },
    {
        "id": "callee-return-caller-error",
        "name": "an error after a successful condition call restores the continued caller record",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF FNok(1,\\\n70 \\2) DIV 0 PRINT \"wrong\"\n80 END\n200 DEF FNok(a%,b%)=a%+b%\n",
        "output": "18:70:Division by zero\r\n"
    },
    {
        "id": "early-missing-with-call",
        "name": "an undefined first leaf prevents the later side-effecting call",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF missing%+\\\n70 \\FNside PRINT \"wrong\"\n80 END\n200 DEF FNside\n210 PRINT \"wrong side\"\n220 =1\n",
        "output": "26:20:No such variable\r\n"
    },
    {
        "id": "computed-entry-first",
        "name": "computed jump to the first inline header record remains valid",
        "source": "10 n%=50:GOTO n%\n20 PRINT \"wrong\"\n30 END\n50 IF 0+\\\n70 \\0 PRINT \"wrong\" ELSE PRINT \"no\"\n90 PRINT \"tail\"\n100 END\n",
        "output": "no\r\ntail\r\n"
    },
    {
        "id": "literal-entry-first",
        "name": "literal jump to the first inline header record remains valid",
        "source": "10 GOTO 50\n20 PRINT \"wrong\"\n30 END\n50 IF 1+\\\n70 \\0 PRINT \"yes\" ELSE PRINT \"wrong\"\n90 PRINT \"tail\"\n100 END\n",
        "output": "yes\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "condition-end-before-join-0",
        "name": "condition-end-before-join-0",
        "source": "IF 0\\\n\\PRINT \"yes\" ELSE PRINT \"no\"\nPRINT \"tail\"\nEND\n",
        "output": "no\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "condition-end-before-join-1",
        "name": "condition-end-before-join-1",
        "source": "IF 1\\\n\\PRINT \"yes\" ELSE PRINT \"no\"\nPRINT \"tail\"\nEND\n",
        "output": "yes\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "colon-after-condition-0",
        "name": "colon-after-condition-0",
        "source": "IF 0+\\\n\\0:PRINT \"yes\" ELSE PRINT \"no\"\nPRINT \"tail\"\nEND\n",
        "output": "no\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "colon-after-condition-1",
        "name": "colon-after-condition-1",
        "source": "IF 1+\\\n\\0:PRINT \"yes\" ELSE PRINT \"no\"\nPRINT \"tail\"\nEND\n",
        "output": "yes\r\ntail\r\n",
        "compact": true
    },
    {
        "id": "legacy-inline-body",
        "name": "the exact former block-IF inline refusal now emits its observed body",
        "source": "10 IF 1+\\\n70 \\0 THEN PRINT \"wrong\"\n150 END\n",
        "output": "wrong\r\n",
        "compact": true
    },
    {
        "id": "legacy-inline-simple",
        "name": "original general-continuation refusal now has exact inline output",
        "source": "IF 1+\\\n\\0 PRINT \"yes\"\nEND\n",
        "output": "yes\r\n",
        "compact": true
    }
];

export const inlineIfContinuationOracleRefusals = [
    {
        "id": "refused-body-continuation-0",
        "name": "retained boundary: body-continuation-0",
        "source": "IF 0+\\\n\\0 THEN PRINT \"yes\";\\\n\\\"end\" ELSE PRINT \"no\"\nPRINT \"tail\"\nEND\n",
        "output": "tail\r\n"
    },
    {
        "id": "refused-prefix-0",
        "name": "retained boundary: prefix-0",
        "source": "x%=1:IF 0+\\\n\\0 x%=2 ELSE x%=3\nPRINT ;x%\nEND\n",
        "output": "3\r\n"
    },
    {
        "id": "refused-nested-prefix-0",
        "name": "retained boundary: nested-prefix-0",
        "source": "IF 0 THEN IF 0+\\\n\\0 PRINT \"yes\" ELSE PRINT \"no\"\nPRINT \"tail\"\nEND\n",
        "output": "tail\r\n"
    },
    {
        "id": "refused-nested-inline-0",
        "name": "retained boundary: nested-inline-0",
        "source": "IF 0+\\\n\\0 THEN IF 0 THEN PRINT \"bad\" ELSE PRINT \"nested no\" ELSE PRINT \"last\"\nPRINT \"tail\"\nEND\n",
        "output": "nested no\r\ntail\r\n"
    },
    {
        "id": "refused-then-before-join-0",
        "name": "retained boundary: then-before-join-0",
        "source": "IF 0 THEN \\\n\\PRINT \"yes\" ELSE PRINT \"no\"\nPRINT \"tail\"\nEND\n",
        "output": "tail\r\n"
    },
    {
        "id": "refused-jump-body",
        "name": "retained boundary: jump-body",
        "source": "10 IF 1+\\\n70 \\0 THEN GOTO 150 ELSE PRINT \"wrong\"\n90 PRINT \"wrong\"\n100 END\n150 PRINT \"jumped\"\n200 END\n",
        "output": "jumped\r\n"
    },
    {
        "id": "refused-gosub-body",
        "name": "retained boundary: gosub-body",
        "source": "10 IF 1+\\\n70 \\0 GOSUB 150 ELSE PRINT \"wrong\"\n90 PRINT \"tail\"\n100 END\n150 PRINT \"sub\"\n160 RETURN\n",
        "output": "sub\r\ntail\r\n"
    },
    {
        "id": "refused-return-body",
        "name": "retained boundary: return-body",
        "source": "10 GOSUB 100\n20 PRINT \"tail\"\n30 END\n100 IF 1+\\\n150 \\0 PRINT \"sub\":RETURN ELSE PRINT \"wrong\"\n200 END\n",
        "output": "sub\r\ntail\r\n"
    },
    {
        "id": "refused-on-body",
        "name": "retained boundary: on-body",
        "source": "n%=1\nIF 1+\\\n\\0 ON n% PROCbody ELSE PRINT \"wrong\"\nPRINT \"tail\"\nEND\nDEF PROCbody\nPRINT \"proc\"\nENDPROC\n",
        "output": "proc\r\ntail\r\n"
    },
    {
        "id": "refused-literal-number-then",
        "name": "retained boundary: literal-number-then",
        "source": "10 IF 1+\\\n70 \\0 THEN 150 ELSE PRINT \"wrong\"\n90 PRINT \"wrong\"\n100 END\n150 PRINT \"jumped\"\n200 END\n",
        "output": "jumped\r\n"
    },
    {
        "id": "refused-body-nested-block-0",
        "name": "retained boundary: body-nested-block-0",
        "source": "IF 0+\\\n\\0 THEN IF 0 THEN\nPRINT \"wrong\"\nELSE\nPRINT \"inner no\"\nENDIF\nPRINT \"tail\"\nEND\n",
        "output": "inner no\r\ntail\r\n"
    }
];

export function registerCompilerInlineIfContinuation({name, createSession, numericProfile, nativeArchitecture}) {
    for (const fixture of inlineIfContinuationCases) {
        test(`continued inline IF / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'inline-if-continuation.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output, 'latin1'));
            const result = await execute(await build(await workspace(t), fixture.source,
                ['-fsanitize=undefined', '-fno-sanitize-recover=all'], numericProfile));
            assert.equal(result.status, 0, result.stderr.toString());
            assert.deepEqual(result.stdout, Buffer.from(fixture.output, 'latin1'));
            assert.equal(result.stderr.length, 0);
        });
    }
    for (const fixture of profileTargetedReturns) {
        test(`targeted RETURN profile / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'targeted-return.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            const binary64 = numericProfile === 'binary64';
            const actual = Buffer.from(reference.output).toString('latin1');
            if (binary64 || nativeArchitecture === 'x64') {
                assert.equal(actual, binary64 ? fixture.binary64 : fixture.native);
            } else {
                // Record the guest's own result. ARM guests have a separate ABI
                // and the compiler refuses the unqualified native operation.
                t.diagnostic(JSON.stringify({nativeArchitecture, source: fixture.name, output: actual}));
                assert.ok([fixture.native, fixture.binary64].includes(actual), 'unclassified guest result: ' + actual);
            }
            if (!binary64 && fixture.routine) {
                assert.throws(() => compileSource(fixture.source, {numericProfile}),
                    error => error instanceof CompileError && error.code === 'unsupported-jump' &&
                        error.basicLine === fixture.targetLine);
                return;
            }
            const result = await execute(await build(await workspace(t), fixture.source,
                ['-fsanitize=undefined', '-fno-sanitize-recover=all'], numericProfile));
            if (binary64) {
                assert.equal(result.status, 0, result.stderr.toString());
                assert.deepEqual(result.stdout, Buffer.from(fixture.binary64));
                assert.equal(result.stderr.length, 0);
            } else {
                assert.equal(result.status, 1);
                assert.equal(result.stdout.length, 0, 'refusal precedes the target function and global handler');
                assert.match(result.stderr.toString(), /^BASIC line 6: unsupported-jump:/);
            }
        });
    }
    for (const fixture of inlineIfContinuationOracleRefusals) {
        test(`continued inline IF boundary / BBCSDL ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'inline-if-refusal.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), Buffer.from(fixture.output, 'latin1'));
            assert.throws(() => compileSource(fixture.source, {numericProfile, filename: 'inline-if-refusal.bas'}),
                error => error instanceof CompileError && error.code === 'unsupported-continuation' &&
                    error.filename === 'inline-if-refusal.bas');
        });
    }
}
