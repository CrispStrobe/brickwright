// SPDX-License-Identifier: BSD-3-Clause
// *LOWERCASE (liston bit 3) fixtures. Each output was recorded from the pinned
// native console interpreter (BBCSDL 6c302988, bbccos.c LOWERCASE, bbeval.c
// con(), bbmain.c tokit()/lexan()) running the same source and input.
// Regenerate only from that interpreter, never from compiled output.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {compileSource} from '../src/compiler/index.mjs';
import {resolveToolCommand} from '../src/toolchain-command.mjs';
import {workspace} from './compiler-regression-helpers.mjs';

/** Compile `source` for the native target and run it on `input`. */
export async function runLowercase(t, source, {numericProfile = 'native-bbcsdl', input = '', sanitize = ['-fsanitize=undefined']} = {}) {
    const directory = await workspace(t), file = join(directory, 'lower.c'), binary = join(directory, 'lower');
    await writeFile(file, compileSource(source, {numericProfile, filename: 'lower.bas'}).c);
    const command = resolveToolCommand(process.env.CRISP_BASIC_C99_CC || process.env.CC || 'cc', [
        '-std=c99', '-pedantic-errors', '-Werror=implicit-function-declaration', '-O1', ...sanitize,
        '-fno-sanitize-recover=all', file, '-lm', '-o', binary]);
    const built = spawnSync(command.executable, command.args, {encoding: 'utf8', timeout: 120000});
    assert.ifError(built.error);
    assert.equal(built.status, 0, built.stderr);
    const result = spawnSync(binary, [], {input, encoding: 'latin1', timeout: 20000});
    assert.ifError(result.error);
    return result;
}

export const lowercaseCases = [
    {
        name: "VAL and ?419 across every *LOWERCASE spelling, star command and OSCLI",
        profiles: ["native-bbcsdl"],
        source: "ON ERROR PRINT ERR;\":\";REPORT$:END\nPROCv\n*LOWERCASE ON\nPROCv\n*lowercase off\nPROCv\n*lowercase\nPROCv\nOSCLI \"lowercase 1\"\nPROCv\nOSCLI \"LOWERCASE O\"\nPROCv\n*LOWERCASE 0\nPROCv\nc$=\"LOWERCASE OFF\":OSCLI c$\nPROCv\n*LOWERCASE oN\nPROCv\nEND\nDEF PROCv\nPRINT ?419;\" \";VAL(\"1e3\");\" \";VAL(\"1E3\");\" \";VAL(\"-2.5e-2\");\" \";VAL(\"1e\");\" \";VAL(\" +7e1x\");\" \";VAL(\"3e+\")\nENDPROC\n",
        output: "        48 1 1000 -2.5 1 7 3\r\n        56 1000 1000 -0.025 1 70 3\r\n        48 1 1000 -2.5 1 7 3\r\n        56 1000 1000 -0.025 1 70 3\r\n        48 1 1000 -2.5 1 7 3\r\n        56 1000 1000 -0.025 1 70 3\r\n        56 1000 1000 -0.025 1 70 3\r\n        48 1 1000 -2.5 1 7 3\r\n        56 1000 1000 -0.025 1 70 3\r\n"
    },
    {
        name: "INPUT numbers with a lowercase e, before, during and after ON",
        profiles: ["native-bbcsdl","binary64"],
        input: "1e3,2.5e-1x,4e2\n1e3,2.5e-1x,4e2\n6e2\n7e1,\"8e1\"\n",
        source: "INPUT a,b,c$\nPRINT a;\" \";b;\" \";c$\n*LOWERCASE ON\nINPUT a,b,c$\nPRINT a;\" \";b;\" \";c$\nINPUT LINE l$\nPRINT VAL(l$)\n*LOWERCASE OFF\nINPUT a,b\nPRINT a;\" \";b\n",
        output: "? \r\n         1 2.5 4e2\r\n? \r\n      1000 0.25 4e2\r\n? \r\n       600\r\n? \r\n         7 8\r\n"
    },
    {
        name: "READ: each DATA item read with the flag in effect, positions included",
        profiles: ["native-bbcsdl","binary64"],
        source: "ON ERROR PRINT ERR;\":\";REPORT$:END\n*LOWERCASE ON\nREAD a,b,c,d$:PRINT a;\" \";b;\" \";c;\" \";d$\nREAD e,f:PRINT e;\" \";f\n*LOWERCASE OFF\nRESTORE\nREAD a,b:PRINT a;\" \";b\n*LOWERCASE ON\nREAD c:PRINT c\n*LOWERCASE OFF\nRESTORE +1\nREAD e:PRINT e\nREAD f:PRINT f\nDATA 1E1,2e1,3e+2+1,4e4\nDATA 5e,6\n",
        output: "        10 20 301 4e4\r\n         5 6\r\n        10 2\r\n        16:Syntax error\r\n"
    },
    {
        name: "READ: a bare point consumes the lowercase exponent only while enabled",
        profiles: ["native-bbcsdl","binary64"],
        source: '10 ON ERROR PRINT ;ERR;":";ERL;":";REPORT$:END\n20 *LOWERCASE ON\n30 READ n,m:PRINT ;n;",";m\n40 *LOWERCASE OFF\n50 RESTORE:READ n:PRINT ;n\n60 READ m:PRINT ;m\n70 END\n100 DATA .e-2+3,.E+,8\n',
        output: "3,0\r\n0\r\n16:100:Syntax error\r\n"
    },
    {
        name: "READ: exponent letters without digits (con() takes them)",
        profiles: ["native-bbcsdl","binary64"],
        source: "ON ERROR PRINT ERR;\":\";REPORT$:END\nREAD a:PRINT a\nREAD b:PRINT b\nREAD c\nPRINT c\nDATA 1E,2E+,3e3\n",
        output: "         1\r\n         2\r\n         3\r\n"
    },
    {
        name: "EVAL: lowercase keywords, hexadecimal mode and exponents",
        profiles: ["native-bbcsdl"],
        source: "pi=7:not=5:true=3\nDIM t$(19):t$()=\"1e3\",\"1E3\",\"pi\",\"PI\",\"3 and 1\",\"not 0\",\"true\",\"tRUE\",\"&def+1\",\"&Def\",\"&dEF\",\"2e-1\",\"1 or 2\",\"&abs\",\"1 eor 3\",\"-1e2\",\"5 mod 3\",\"5 div 2\",\"pi+&de\",\"1e\"\nFOR L%=0 TO 1\nIF L% THEN *LOWERCASE ON\nFOR I%=0 TO 19\nPROCe(t$(I%))\nNEXT\nNEXT\nEND\nDEF PROCe(a$)\nON ERROR LOCAL PRINT a$;\" -> \";ERR;\":\";REPORT$:ENDPROC\nPRINT a$;\" -> \";EVAL(a$)\nENDPROC\n",
        output: "1e3 -> 1\r\n1E3 -> 1000\r\npi -> 7\r\nPI -> 3.14159265\r\n3 and 1 -> 3\r\nnot 0 -> 5\r\ntrue -> 3\r\ntRUE -> tRUE -> 26:No such variable\r\n&def+1 -> 3568\r\n&Def -> 3567\r\n&dEF -> 3567\r\n2e-1 -> 2\r\n1 or 2 -> 1\r\n&abs -> 171\r\n1 eor 3 -> 1\r\n-1e2 -> -1\r\n5 mod 3 -> 5\r\n5 div 2 -> 5\r\npi+&de -> 229\r\n1e -> 1\r\n1e3 -> 1000\r\n1E3 -> 1000\r\npi -> 3.14159265\r\nPI -> 3.14159265\r\n3 and 1 -> 1\r\nnot 0 -> -1\r\ntrue -> -1\r\ntRUE -> tRUE -> 26:No such variable\r\n&def+1 -> 3568\r\n&Def -> 3567\r\n&dEF -> 3567\r\n2e-1 -> 0.2\r\n1 or 2 -> 3\r\n&abs -> 171\r\n1 eor 3 -> 2\r\n-1e2 -> -100\r\n5 mod 3 -> 2\r\n5 div 2 -> 2\r\npi+&de -> 225.141593\r\n1e -> 1\r\n"
    },
    {
        name: "SDLIDE FNtokenise: VAL, EVAL tokenising and the accumulator under *lowercase",
        profiles: ["native-bbcsdl"],
        source: "Lowercase% = TRUE\nPRINT FNt(\"10 print \"\"Hi\"\":for i=1 to 2:next i\")\nPRINT FNt(\"20 x=1e3:if x then goto 10 else proc_a\")\nPRINT FNt(\"30 REM print\")\nLowercase% = FALSE\nPRINT FNt(\"40 print \"\"Hi\"\":FOR i=1 TO 2:NEXT\")\nPRINT VAL(\"1e3\")\nEND\nDEF FNt(a$)\nLOCAL n, I%, o$\nIF Lowercase% THEN *lowercase\nn = VAL(a$)\nWHILE ASCa$=&20 OR ASCa$>=&30 AND ASCa$<=&39 a$ = MID$(a$,2) : ENDWHILE\nIF EVAL(\"1RECTANGLERECTANGLE:\"+a$) a$ = $(]332+4)\n*lowercase off\no$ = STR$n + \":\"\nFOR I% = 1 TO LEN(a$) : o$ += \" \" + STR$~ASC MID$(a$,I%,1) : NEXT\n= o$\n",
        output: "10: F1 20 22 48 69 22 3A E3 20 69 3D 31 20 B8 20 32 3A ED 20 69\r\n20: 78 3D 31 65 33 3A E7 20 78 20 8C 20 E5 20 8D 54 4A 40 20 8B 20 F2 5F 61\r\n30: F4 20 70 72 69 6E 74\r\n40: 70 72 69 6E 74 20 22 48 69 22 3A E3 20 69 3D 31 20 B8 20 32 3A ED\r\n         1\r\n"
    }
];
