// SPDX-License-Identifier: BSD-3-Clause
// Fixed outputs from the pinned native console and Wasm EVAL implementations.
// Native x64 BBCSDL retains the extended exponent range; ARM and Wasm use
// binary64. Select the expected rows independently of the program's output.
const evalFixtures = exponentRows => [
    {name: "operators, constants, names and errors", profiles: ["native-bbcsdl","binary64"],
        source: "DATA \"NOT 1.5\", \"NOT -2.7\", \"&FFFFFFFF\", \"&123456789\", \"%111\", \"%2\", \"&G\", \"3#+1\", \"PI#\", \".\", \"1.\", \"9223372036854775807\", \"9223372036854775808\"\nDATA \"-9223372036854775808\", \"1E400\", \"1E-400\", \"2^0.5\", \"2^-1\", \"1/0\", \"7 MOD 0\", \"\"\"a\"\"-1\", \"1+\"\"a\"\"\", \"(1\", \"\"\"abc\", \"1 < < 2\", \"1 =< 2\", \"2 => 1\", \"1 >< 2\"\nDATA \"3>>1\", \"-8>>>1\", \"1<<<2\", \"\"\"a\"\"<<1\", \"NOT \"\"a\"\"\", \"-\"\"a\"\"\", \"+\"\"a\"\"\", \"Q%\", \"@%\", \"abc\", \"abc$\", \"zz\", \"zz%\", \"abc$x\"\nDATA \"TRUE AND 3 OR 4 EOR 1\", \"1 AND 2 = 2\", \"1+2 = 3\", \"2*3^2\", \"-2^2\", \"10 DIV 3 * 2\", \"a%\", \"AB%\", \"abc%%\", \"_x\", \"`y\", \"[\", \"1:2\", \"4 5\"\nDATA \"1E5\", \"1.5E\", \"12345678901234567890\", \"0.1+0.2\", \"1 SUM 2\", \"x\"\nDIM a%(3)\nabc = 5 : abc$ = \"S\" : a% = 7 : AB% = 3 : abc%% = 2 : _x = 9 : `y = 8 : Q% = 11\nREPEAT\nREAD s$\nPRINT s$;\" -> \";\nPROCe(s$)\nUNTIL s$ = \"x\"\n\nEND\nDEF PROCe(s$)\nON ERROR LOCAL PRINT \"E\";ERR;\" \";REPORT$:ENDPROC\nPRINT EVAL(s$)\nENDPROC\n",
        output: "NOT 1.5 ->         -2\r\nNOT -2.7 ->          1\r\n&FFFFFFFF ->         -1\r\n&123456789 ->  591751049\r\n%111 ->          7\r\n%2 -> E28 Bad hex or binary\r\n&G -> E28 Bad hex or binary\r\n3#+1 ->          4\r\nPI# -> 3.14159265\r\n. ->          0\r\n1. ->          1\r\n9223372036854775807 -> 9.22337204E18\r\n9223372036854775808 -> 9.22337204E18\r\n-9223372036854775808 -> -9.22337204E18\r\n" + exponentRows + "2^0.5 -> 1.41421356\r\n2^-1 ->        0.5\r\n1/0 -> E18 Division by zero\r\n7 MOD 0 -> E18 Division by zero\r\n\"a\"-1 -> a\r\n1+\"a\" -> E6 Type mismatch\r\n(1 -> E27 Missing )\r\n\"abc -> E9 Missing \"\r\n1 < < 2 ->          4\r\n1 =< 2 ->         -1\r\n2 => 1 ->         -1\r\n1 >< 2 ->         -1\r\n3>>1 ->          1\r\n-8>>>1 -> 2.14748364E9\r\n1<<<2 ->          4\r\n\"a\"<<1 -> E6 Type mismatch\r\nNOT \"a\" -> E6 Type mismatch\r\n-\"a\" -> E6 Type mismatch\r\n+\"a\" -> E6 Type mismatch\r\nQ% ->         11\r\n@% ->       2314\r\nabc ->          5\r\nabc$ -> S\r\nzz -> E26 No such variable\r\nzz% -> E26 No such variable\r\nabc$x -> S\r\nTRUE AND 3 OR 4 EOR 1 ->          6\r\n1 AND 2 = 2 ->          1\r\n1+2 = 3 ->         -1\r\n2*3^2 ->         18\r\n-2^2 ->          4\r\n10 DIV 3 * 2 ->          6\r\na% ->          7\r\nAB% ->          3\r\nabc%% ->          2\r\n_x ->          9\r\n`y ->          8\r\n[ -> E16 Syntax error\r\n1:2 ->          1\r\n4 5 ->          4\r\n1E5 ->     100000\r\n1.5E ->        1.5\r\n12345678901234567890 -> 1.23456789E19\r\n0.1+0.2 ->        0.3\r\n1 SUM 2 ->          3\r\nx -> E26 No such variable\r\n"},
    {name: "pure builtins and named array elements", profiles: ["native-bbcsdl","binary64"],
        source: `DIM a%(2,3), words$(2)
a%(1,2)=42: words$(2)="BBC"
a%=7: index%=2
PRINT ;EVAL("a%(1,index%)+a%")
PRINT EVAL("CHR$(65)+words$(index%)")
PRINT ;EVAL("ABS -3 + INT(-1.5) + SGN(9)")
expression$="SIN(0)+COS(0)+TAN(0)+SQR(9)"
PRINT ;EVAL(expression$)
PRINT ;EVAL("ASC(words$(2))+LEN(words$(2))")
END
`,
        output: "49\r\nABBC\r\n2\r\n4\r\n69\r\n"},
    {name: "builtin types and array subscript errors", profiles: ["native-bbcsdl","binary64"],
        source: `DATA "ABS(""x"")","ASC(1)","a%(3,0)","a%(1)","a%(1,2,3)","known%(1)","a%(1.9,2)","CHR$(4294967361)"
DIM a%(2,3)
a%(1,2)=42
FOR j%=1 TO 8
READ s$
PROCprobe(s$)
NEXT
END
DIM known%(3)
DEF PROCprobe(s$)
ON ERROR LOCAL PRINT ;ERR;":";REPORT$:ENDPROC
PRINT EVAL(s$)
ENDPROC
`,
        output: "6:Type mismatch\r\n6:Type mismatch\r\n15:Bad subscript\r\n5:Missing ,\r\n27:Missing )\r\n26:No such variable\r\n        42\r\nA\r\n"},
    {name: "precedence, strings and statics", profiles: ["native-bbcsdl","binary64"],
        source: "PRINT EVAL(\"1+2*3\")\nA$=\"x\":PRINT EVAL(\"A$+\"\"y\"\"\")\nPRINT EVAL(\"\"\"a\"\" +\"\"b\"\"\")\nPRINT EVAL(\"2 3\")\nPRINT 0\nPRINT EVAL(\"&FFAND\")\nPRINT EVAL(\"Q%\")\nabc=5:PRINT EVAL(\"abc*2\"), EVAL(\"-abc^2\"), EVAL(\"NOT 3\"), EVAL(\"1<<33\"), EVAL(\"7 DIV 2 MOD 3\")\nPRINT EVAL(\"2=2\"), EVAL(\"\"\"a\"\"<\"\"b\"\"\"), EVAL(\"PI\"), EVAL(\"TRUE OR FALSE\")\nON ERROR PRINT ERR;\" \";REPORT$:END\nPRINT EVAL(\"\")\n",
        output: "         7\r\nxy\r\nab\r\n         2\r\n         0\r\n      4090\r\n         0\r\n        10        25        -4         0         0\r\n        -1        -13.14159265        -1\r\n        16 Syntax error\r\n"},
    {name: "@ names: host values, unknown names and @%", profiles: ["native-bbcsdl"],
        source: "DATA \"@foo\", \"@lib\", \"@platform% AND 0\", \"@vdu\", \"@%\", \"x\"\nREPEAT\nREAD s$\nPRINT s$;\" -> \";\nPROCe(s$)\nUNTIL s$ = \"x\"\nPRINT EVAL(\"@lib$x\") = @lib$, EVAL(\"@usr$\") = @usr$, EVAL(\" @dir$\") = @dir$, EVAL(\"@platform%\") = @platform%\nEND\nDEF PROCe(s$)\nON ERROR LOCAL PRINT \"E\";ERR;\" \";REPORT$:ENDPROC\nPRINT EVAL(s$)\nENDPROC\n",
        output: "@foo -> E16 Syntax error\r\n@lib -> E16 Syntax error\r\n@platform% AND 0 ->          0\r\n@vdu -> E16 Syntax error\r\n@% ->       2314\r\nx -> E26 No such variable\r\n        -1        -1        -1        -1\r\n"},
    {name: "tokeniser idiom (SDLIDE 4201, TouchIDE 1920/1922) on 45 lines", profiles: ["native-bbcsdl"],
        source: "IF @platform% AND &40 Accs%% = ]332 ELSE Accs%% = !332\nDATA \"PRINT \"\"hello\"\":GOTO 100\", \"IF x THEN 20 ELSE 30\", \"ON n GOTO 10,20 , 30\", \"P.\"\"a\"\";b:REM PRINT\", \"x=&FFAND 3\"\nDATA \"a$=LEFT$(b$,2)+MID$(c$,3)\", \"PTR#1=PAGE:TIME=0:HIMEM=LOMEM\", \"DEFPROCfoo(a%):LOCAL x:ENDPROC\", \"*FX 15\", \"DATA PRINT,GOTO\"\nDATA \"IF a THEN PRINT ELSE GOTO 5\", \"GOTO -5\", \"GOSUB 65535\", \"GOTO 70000\", \"RESTORE +10\", \"TRACE 0\", \"THEN\"\"x\"\"\", \"abcPRINT\", \"COLOR 1:COLOUR 2\"\nDATA \"GOT.10\", \"E.\", \"P.\", \"ENDPROCx\", \"ENDPROC:\", \"rectangleRECTANGLE\", \"WHILE TRUE:ENDWHILE\", \"x=PI:y=PIx\", \"  PRINT   2\", \"\\x\", \"a.b%=1\"\nDATA \"SYS \"\"x\"\",1:PRINT\", \"CASE x OF:WHEN 1:OTHERWISE\", \"INSTR(a$,b$)\", \"!a%=3:?b=2:$c=\"\"x\"\"\", \"EXT#1\", \"a%=TRUE AND FALSE\", \"x = 1E5 + .5\"\nDATA \"BPUT#1,2:BGETx\", \"ERROR 1,\"\"x\"\":ERR\", \"ON ERROR LOCAL RESTORE ERROR\", \"INPUT LINE a$\", \"READ a:DATA 1,2\", \"REPEAT UNTIL 0\", \"PRIVATE a,b\"\nDATA \"XYZ\"\nREPEAT\nREAD s$\na$ = s$\nIF EVAL(\"1RECTANGLERECTANGLE:\"+a$) a$ = $(Accs%%+4)\nPRINT s$;\" =>\";\nFOR i%=1 TO LEN a$:PRINT \" \";~ASC MID$(a$,i%,1);:NEXT:PRINT\nUNTIL s$=\"XYZ\"\n",
        output: "PRINT \"hello\":GOTO 100 => F1 20 22 68 65 6C 6C 6F 22 3A E5 20 8D 44 64 40\r\nIF x THEN 20 ELSE 30 => E7 20 78 20 8C 20 8D 54 54 40 20 8B 20 8D 54 5E 40\r\nON n GOTO 10,20 , 30 => EE 20 6E 20 E5 20 8D 54 4A 40 2C 8D 54 54 40 20 2C 20 8D 54 5E 40\r\nP.\"a\";b:REM PRINT => F1 22 61 22 3B 62 3A F4 20 50 52 49 4E 54\r\nx=&FFAND 3 => 78 3D 26 46 46 41 4E 44 20 33\r\na$=LEFT$(b$,2)+MID$(c$,3) => 61 24 3D C0 62 24 2C 32 29 2B C1 63 24 2C 33 29\r\nPTR#1=PAGE:TIME=0:HIMEM=LOMEM => CF 23 31 3D 90 3A D1 3D 30 3A D3 3D 92\r\nDEFPROCfoo(a%):LOCAL x:ENDPROC => DD F2 66 6F 6F 28 61 25 29 3A EA 20 78 3A E1\r\n*FX 15 => 2A 46 58 20 31 35\r\nDATA PRINT,GOTO => DC 20 50 52 49 4E 54 2C 47 4F 54 4F\r\nIF a THEN PRINT ELSE GOTO 5 => E7 20 61 20 8C 20 F1 20 8B 20 E5 20 8D 54 45 40\r\nGOTO -5 => E5 20 8D 68 7B 7F\r\nGOSUB 65535 => E4 20 8D 68 7F 7F\r\nGOTO 70000 => E5 20 8D 44 70 51\r\nRESTORE +10 => F7 20 2B 31 30\r\nTRACE 0 => FC 20\r\nTHEN\"x\" => 8C 22 78 22\r\nabcPRINT => 61 62 63 50 52 49 4E 54\r\nCOLOR 1:COLOUR 2 => FB 20 31 3A FB 20 32\r\nGOT.10 => E5 8D 54 4A 40\r\nE. => E1\r\nP. => F1\r\nENDPROCx => 45 4E 44 50 52 4F 43 78\r\nENDPROC: => E1 3A\r\nrectangleRECTANGLE => 72 65 63 74 61 6E 67 6C 65 52 45 43 54 41 4E 47 4C 45\r\nWHILE TRUE:ENDWHILE => C7 20 B9 3A CE\r\nx=PI:y=PIx => 78 3D AF 3A 79 3D 50 49 78\r\n  PRINT   2 => 20 20 F1 20 20 20 32\r\n\\x => 5C 78\r\na.b%=1 => 61 2E 62 25 3D 31\r\nSYS \"x\",1:PRINT => 9 20 22 78 22 2C 31 3A F1\r\nCASE x OF:WHEN 1:OTHERWISE => C8 20 78 20 CA 3A C9 20 31 3A CC\r\nINSTR(a$,b$) => A7 61 24 2C 62 24 29\r\n!a%=3:?b=2:$c=\"x\" => 21 61 25 3D 33 3A 3F 62 3D 32 3A 24 63 3D 22 78 22\r\nEXT#1 => A2 23 31\r\na%=TRUE AND FALSE => 61 25 3D B9 20 80 20 A3\r\nx = 1E5 + .5 => 78 20 3D 20 31 45 35 20 2B 20 2E 35\r\nBPUT#1,2:BGETx => D5 23 31 2C 32 3A 42 47 45 54 78\r\nERROR 1,\"x\":ERR => 85 20 31 2C 22 78 22 3A 9F\r\nON ERROR LOCAL RESTORE ERROR => EE 20 85 20 EA 20 F7 20 85\r\nINPUT LINE a$ => E8 20 86 20 61 24\r\nREAD a:DATA 1,2 => F3 20 61 3A DC 20 31 2C 32\r\nREPEAT UNTIL 0 => F5 20 FD 20 30\r\nPRIVATE a,b => E 20 61 2C 62\r\nXYZ => 58 59 5A\r\n"},
    {name: "IDE uses: unquoting, names built at run time, block IF window", profiles: ["native-bbcsdl"],
        source: "IF @platform% AND &40 Accs%% = ]332 ELSE Accs%% = !332\nCmd$ = \"\"\"C:\\my files\\prog.bbc\"\"\"\nIF ASC(Cmd$) = &22 Cmd$ = EVAL(Cmd$)\nPRINT Cmd$\nd$ = \"\"\"say \"\"hi\"\" there\"\"\"\nIF ASC(d$) = &22 IF RIGHT$(d$) = \"\"\"\" d$ = EVAL(d$)\nPRINT d$\nSDcard$ = \"/sd/\"\nfile$ = \"SDcard$\" : IF RIGHT$(file$) = \"$\" dir$ = EVAL(file$)\nPRINT dir$\nPRINT EVAL(\"@lib$\") = @lib$, EVAL(\"@usr$\") = @usr$\nPROCt(4)\na$ = \"x=1:y=2\"\nIF EVAL(\"1RECTANGLERECTANGLE:\"+a$) THEN\na$ = $(Accs%%+4)\nENDIF\nPRINT LEN(a$)\nIF EVAL(\"1RECTANGLERECTANGLE:\"+a$) a$ = $(]332+4)\nPRINT LEN(a$)\nEND\nDEF PROCt(n)\nLOCAL v\nv = n * 2\nPRINT EVAL(\"v+n\")\nENDPROC\n",
        output: "C:\\my files\\prog.bbc\r\nsay \r\n/sd/\r\n        -1        -1\r\n        12\r\n         7\r\n         7\r\n"},
];

export function evalCasesFor(profile, architecture = process.arch) {
    const exponentRows = profile === 'native-bbcsdl' && architecture === 'x64'
        ? '1E400 ->      1E400\r\n1E-400 ->     1E-400\r\n'
        : '1E400 -> E20 Number too big\r\n1E-400 ->          0\r\n';
    return evalFixtures(exponentRows).filter(fixture => fixture.profiles.includes(profile));
}

// Live check: the pinned reference must still print the recorded bytes, and
// the compiled program must print the same.
export async function registerEvalParity({name, profile, createSession, architecture}) {
    const [{default: assert}, {default: test}, helpers] = await Promise.all([
        import('node:assert/strict'), import('node:test'), import('./compiler-regression-helpers.mjs')]);
    for (const fixture of evalCasesFor(profile, architecture))
        test(`compiler EVAL / ${name}: ${fixture.name}`, async t => {
            const expected = Buffer.from(fixture.output, 'latin1');
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'eval.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            assert.deepEqual(Buffer.from(reference.output), expected);
            const compiled = await helpers.execute(await helpers.build(await helpers.workspace(t), fixture.source, [],
                profile === 'binary64' ? 'binary64' : undefined));
            assert.equal(compiled.status, 0, compiled.stderr.toString());
            assert.deepEqual(compiled.stdout, expected);
            assert.equal(compiled.stderr.length, 0);
        });
}
