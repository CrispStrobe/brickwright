// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

// Original fixtures. Both pinned BBCSDL profiles independently produced these
// exact byte strings and error locations before they became compiler anchors.
export const privateCases = [
    {
        "id": "scalar",
        "name": "private scalar state persists between calls and restores the global",
        "source": "x%=99\nPROCcount:PROCcount\nPRINT ;x%\nEND\nDEF PROCcount\nPRIVATE x%\nx%+=1\nPRINT ;x%\nENDPROC\n",
        "output": "1\r\n2\r\n99\r\n"
    },
    {
        "id": "undefined",
        "name": "PRIVATE creates zero and empty caller bindings before preserving them",
        "source": "PROCcount:PROCcount\nPRINT ;x%;\":\";r;\":\";s$\nEND\nDEF PROCcount\nPRIVATE x%,r,s$\nx%+=1:r+=0.5:s$+=\"!\"\nPRINT ;x%;\":\";r;\":\";s$\nENDPROC\n",
        "output": "1:0.5:!\r\n2:1:!!\r\n0:0:\r\n"
    },
    {
        "id": "recursive",
        "name": "reentrant calls share the active declaration instead of reinitializing it",
        "source": "x%=99\nPROCcount(2):PROCcount(1)\nPRINT ;x%\nEND\nDEF PROCcount(n%)\nPRIVATE x%\nx%+=1\nPRINT ;n%;\":\";x%\nIF n%>0 THEN PROCcount(n%-1)\nPRINT ;n%;\":\";x%\nENDPROC\n",
        "output": "2:1\r\n1:2\r\n0:3\r\n0:3\r\n1:3\r\n2:3\r\n1:4\r\n0:5\r\n0:5\r\n1:5\r\n99\r\n"
    },
    {
        "id": "two_sites",
        "name": "separate conditional declaration sites have independent persistent values",
        "source": "x%=99\nPROCcount(1):PROCcount(0):PROCcount(1):PROCcount(0)\nPRINT ;x%\nEND\nDEF PROCcount(n%)\nIF n% THEN PRIVATE x% ELSE PRIVATE x%\nx%+=1\nPRINT ;n%;\":\";x%\nENDPROC\n",
        "output": "1:1\r\n0:1\r\n1:2\r\n0:2\r\n99\r\n"
    },
    {
        "id": "array",
        "name": "private integer arrays persist across calls and restore the caller array",
        "source": "DIM a%(1):a%()=90,91\nPROCcount:PROCcount\nPRINT ;a%(0);\":\";a%(1)\nEND\nDEF PROCcount\nPRIVATE a%()\nDIM a%(1)\na%(0)+=1:a%(1)+=2\nPRINT ;a%(0);\":\";a%(1)\nENDPROC\n",
        "output": "1:2\r\n2:4\r\n90:91\r\n"
    },
    {
        "id": "repeat",
        "name": "PRIVATE diagnoses an active FOR frame before entering a declaration",
        "source": "x%=99\nPROCcount:PROCcount\nPRINT ;x%\nEND\nDEF PROCcount\nFOR i%=1 TO 3\nPRIVATE x%\nx%+=1\nPRINT ;x%\nNEXT\nENDPROC\n",
        "output": "",
        "line": 7,
        "errorCode": 12
    },
    {
        "id": "duplicate",
        "name": "duplicate scalar names use staged entry and exit",
        "source": "x%=99\nPROCcount:PROCcount\nPRINT ;x%\nEND\nDEF PROCcount\nPRIVATE x%,x%\nx%+=1\nPRINT ;x%\nENDPROC\n",
        "output": "1\r\n2\r\n99\r\n"
    },
    {
        "id": "privatelocal",
        "name": "LOCAL bindings restore before PRIVATE results are saved",
        "source": "x%=99\nPROCcount:PROCcount\nPRINT ;x%\nEND\nDEF PROCcount\nPRIVATE x%\nx%+=1\nLOCAL x%\nx%=50\nPRINT ;x%\nENDPROC\n",
        "output": "50\r\n50\r\n99\r\n"
    },
    {
        "id": "string",
        "name": "FN string results retain their values while the private string is restored",
        "source": "s$=\"global\"\nPRINT FNcount$;\":\";FNcount$;\":\";s$\nEND\nDEF FNcount$\nPRIVATE s$\ns$+=\"!\"\n=s$\n",
        "output": "!:!!:global\r\n"
    },
    {
        "id": "arrayside",
        "name": "nested DIM of an inherited private array persists and restores the null caller",
        "source": "PROCcount:PROCcount\nPRINT ;DIM(a%())\nEND\nDEF PROCcount\nPRIVATE a%()\nPROCdim\nPRINT ;a%(0)\nENDPROC\nDEF PROCdim\nDIM a%(0)\na%(0)+=1\nENDPROC\n",
        "output": "1\r\n2\r\n",
        "line": 2,
        "errorCode": 14
    },
    {
        "id": "bytes",
        "name": "byte double and real private scalars retain their exact storage semantics",
        "source": "PROCcount:PROCcount\nEND\nDEF PROCcount\nPRIVATE a&,b#,c\na&+=255:b#+=0.25:c+=0.5\nPRINT ;a&;\":\";b#;\":\";c\nENDPROC\n",
        "output": "255:0.25:0.5\r\n254:0.5:1\r\n"
    },
    {
        "id": "returnparam",
        "name": "PRIVATE restores the RETURN formal before copying it to the caller",
        "source": "a%=4\nPROCcount(a%):PRINT ;a%\nPROCcount(a%):PRINT ;a%\nEND\nDEF PROCcount(RETURN x%)\nx%+=10\nPRIVATE x%\nx%+=1\nPRINT ;x%\nENDPROC\n",
        "output": "1\r\n14\r\n2\r\n24\r\n"
    },
    {
        "id": "string-array",
        "name": "private string arrays retain their values while restoring global descriptors",
        "source": "DIM a$(1):a$()=\"global\",\"other\"\nPRINT FNstep$;\":\";FNstep$;\":\";a$(0);\":\";a$(1)\nEND\nDEF FNstep$\nPRIVATE a$()\nDIM a$(1)\na$(0)+=\"!\":a$(1)+=\"?\"\n=a$(0)+a$(1)\n",
        "output": "!?:!!??:global:other\r\n"
    },
    {
        "id": "array-reference",
        "name": "nested reference parameters can mutate a persistent private array",
        "source": "DIM a%(1):a%()=90,91\nPROCstep:PROCstep\nPRINT ;a%(0);\":\";a%(1)\nEND\nDEF PROCstep\nPRIVATE a%()\nDIM a%(1)\nPROCchange(a%())\nPRINT ;a%(0);\":\";a%(1)\nENDPROC\nDEF PROCchange(v%())\nv%(0)+=1:v%(1)+=2\nENDPROC\n",
        "output": "1:2\r\n2:4\r\n90:91\r\n"
    },
    {
        "id": "recursive-array",
        "name": "recursive declaration reentry shares the active private array",
        "source": "DIM a%(0):a%(0)=90\nPROCstep(2):PROCstep(1)\nPRINT ;a%(0)\nEND\nDEF PROCstep(n%)\nPRIVATE a%()\nDIM a%(0)\na%(0)+=1\nPRINT ;n%;\":\";a%(0)\nIF n%>0 THEN PROCstep(n%-1)\nENDPROC\n",
        "output": "2:1\r\n1:2\r\n0:3\r\n1:4\r\n0:5\r\n90\r\n"
    },
    {
        "id": "local-array-shadow",
        "name": "LOCAL string arrays restore before PRIVATE copyback and returned strings remain alive",
        "source": "DIM a$(0):a$(0)=\"global\"\nPRINT FNstep$;\":\";FNstep$;\":\";a$(0)\nEND\nDEF FNstep$\nPRIVATE a$()\nDIM a$(0)\na$(0)+=\"!\"\nPRINT a$(0)\nLOCAL a$()\nDIM a$(0)\na$(0)=\"local\"\n=a$(0)\n",
        "output": "!\r\nlocal:!!\r\nlocal:global\r\n"
    },
    {
        "id": "same-scalar-array",
        "name": "same-spelling scalar and array private bindings remain independent",
        "source": "a%=90:DIM a%(0):a%(0)=91\nPROCstep:PROCstep\nPRINT ;a%;\":\";a%(0)\nEND\nDEF PROCstep\nPRIVATE a%,a%()\nDIM a%(0)\na%+=1:a%(0)+=2\nPRINT ;a%;\":\";a%(0)\nENDPROC\n",
        "output": "1:2\r\n2:4\r\n90:91\r\n"
    },
    {
        "id": "sequential-sites",
        "name": "different private declarations of the same name retain independent slots",
        "source": "x%=90\nPROCstep:PROCstep\nPRINT ;x%\nEND\nDEF PROCstep\nPRIVATE x%\nx%+=1\nPRINT ;x%\nPRIVATE x%\nx%+=10\nPRINT ;x%\nENDPROC\n",
        "output": "1\r\n10\r\n2\r\n20\r\n90\r\n"
    },
    {
        "id": "early-proc",
        "name": "early ENDPROC preserves private state and restores callers",
        "source": "x%=90\nPROCstep(1):PROCstep(0):PROCstep(1)\nPRINT ;x%\nEND\nDEF PROCstep(n%)\nPRIVATE x%\nx%+=1\nIF n% THEN PRINT ;x%:ENDPROC\nx%+=10:PRINT ;x%\nENDPROC\n",
        "output": "1\r\n12\r\n13\r\n90\r\n"
    },
    {
        "id": "recursive-string",
        "name": "recursive FN results preserve active private strings through their owners",
        "source": "s$=\"global\"\nPRINT FNstep$(2);\":\";FNstep$(1);\":\";s$\nEND\nDEF FNstep$(n%)\nPRIVATE s$\ns$+=STR$n%\nIF n% THEN =FNstep$(n%-1)+\"!\"\n=s$\n",
        "output": "210!!:21010!:global\r\n"
    },
    {
        "id": "recursive-formal-shadow",
        "name": "reentry skips PRIVATE and exposes a recursive scalar formal shadow",
        "source": "x%=90\nPROCstep(2):PROCstep(1)\nPRINT ;x%\nEND\nDEF PROCstep(x%)\nPRIVATE x%\nx%+=1\nPRINT ;x%\nIF x%<3 THEN PROCstep(x%+1)\nENDPROC\n",
        "output": "1\r\n3\r\n2\r\n4\r\n90\r\n"
    },
    {
        "id": "private-local-input",
        "name": "a private declaration can temporarily replace an outer LOCAL binding",
        "source": "x%=90\nPROCstep:PROCstep\nPRINT ;x%\nEND\nDEF PROCstep\nLOCAL x%\nx%=40\nPRIVATE x%\nx%+=1\nPRINT ;x%\nENDPROC\n",
        "output": "1\r\n2\r\n90\r\n"
    },
    {
        "id": "private-case",
        "name": "PRIVATE is valid in a selected CASE branch after selector removal",
        "source": "PROCstep\nEND\nDEF PROCstep\nCASE 1 OF\nWHEN 1:PRIVATE x%\nENDCASE\nENDPROC\n",
        "output": ""
    },
    {
        "id": "private-while-error",
        "name": "PRIVATE detects a WHILE frame before entering its declaration",
        "source": "PROCstep\nEND\nDEF PROCstep\nWHILE TRUE\nPRIVATE x%\nEXIT WHILE\nENDWHILE\nENDPROC\n",
        "output": "",
        "line": 5,
        "errorCode": 12
    },
    {
        "id": "private-repeat-error",
        "name": "PRIVATE detects a REPEAT frame before entering its declaration",
        "source": "PROCstep\nEND\nDEF PROCstep\nREPEAT\nPRIVATE x%\nUNTIL TRUE\nENDPROC\n",
        "output": "",
        "line": 5,
        "errorCode": 12
    },
    {
        "id": "helper-within-loop",
        "name": "PRIVATE in a called procedure has a fresh call frame inside a caller loop",
        "source": "FOR n%=1 TO 3\nPROCstep\nNEXT\nEND\nDEF PROCstep\nPRIVATE x%\nx%+=1:PRINT ;x%\nENDPROC\n",
        "output": "1\r\n2\r\n3\r\n"
    },
    {
        "id": "empty-private-array",
        "name": "a private undimensioned array retains its state across no-op calls",
        "source": "PROCstep(0):PROCstep(1):PROCstep(0):PROCstep(1)\nEND\nDEF PROCstep(n%)\nPRIVATE a%()\nIF n% THEN DIM a%(0):a%(0)+=1:PRINT ;a%(0)\nENDPROC\n",
        "output": "1\r\n2\r\n"
    },
    {
        "id": "format-control",
        "name": "PRIVATE @% starts at zero and restores the global format control",
        "source": "@%=5\nPROCstep:PROCstep\nPRINT ;@%\nEND\nDEF PROCstep\nPRIVATE @%\nPRINT ;@%\n@%+=1\nENDPROC\n",
        "output": "0\r\n1\r\n5\r\n"
    },
    {
        "id": "two-array-kinds",
        "name": "private numeric string byte and multidimensional arrays keep distinct shapes",
        "source": "PROCstep:PROCstep\nEND\nDEF PROCstep\nPRIVATE a(),b$(),c&()\nDIM a(1,1),b$(0),c&(0)\na(1,1)+=0.25:b$(0)+=\"!\":c&(0)+=255\nPRINT ;a(1,1);\":\";b$(0);\":\";c&(0)\nENDPROC\n",
        "output": "0.25:!:255\r\n0.5:!!:254\r\n"
    },
    {
        "id": "private-return-string",
        "name": "PRIVATE string binding restores before scalar RETURN copyback",
        "source": "a$=\"a\"\nPROCstep(a$):PRINT a$\nPROCstep(a$):PRINT a$\nEND\nDEF PROCstep(RETURN x$)\nx$+=\"p\"\nPRIVATE x$\nx$+=\"!\"\nPRINT x$\nENDPROC\n",
        "output": "!\r\nap\r\n!!\r\napp\r\n"
    },
    {
        "id": "duplicate-array",
        "name": "duplicate whole-array private names share staged entry and exit",
        "source": "DIM a$(0):a$(0)=\"global\"\nPROCstep:PROCstep\nPRINT a$(0)\nEND\nDEF PROCstep\nPRIVATE a$(),a$()\nDIM a$(0)\na$(0)+=\"!\"\nPRINT a$(0)\nENDPROC\n",
        "output": "!\r\n!!\r\nglobal\r\n"
    },
    {
        "id": "raw-bytes",
        "name": "private strings retain embedded NUL and Latin-1 bytes",
        "source": "PRINT FNstep$;FNstep$\nEND\nDEF FNstep$\nPRIVATE s$\ns$+=CHR$(0)+CHR$(255)\n=s$\n",
        "output": "\u0000\u00ff\u0000\u00ff\u0000\u00ff\r\n"
    },
    {
        "id": "string-slice",
        "name": "ordinary private string slice assignment preserves the saved global",
        "source": "s$=\"global\"\nPROCstep:PROCstep\nPRINT s$\nEND\nDEF PROCstep\nPRIVATE s$\ns$+=\"abc\"\nLEFT$(s$,1)=\"!\"\nPRINT s$\nENDPROC\n",
        "output": "!bc\r\n!bcabc\r\nglobal\r\n"
    },
    {
        "id": "churn",
        "name": "repeated private strings and local string arrays release replaced allocations",
        "source": "FOR i%=1 TO 400\nresult$=FNstep$(i% MOD 7)\nNEXT\nPRINT result$\nEND\nDEF FNstep$(n%)\nPRIVATE s$,a$()\nDIM a$(1)\ns$=STRING$(n%,\"q\"):a$(0)=s$+\"!\":a$(1)=a$(0)+\"?\"\nLOCAL a$()\nDIM a$(1)\na$()=\"local\",\"value\"\n=a$(0)+\":\"+s$\n",
        "output": "local:q\r\n"
    },
    {
        "id": "duplicate-string-baseline",
        "name": "the original duplicate nonempty PRIVATE string counterexample raises error 31",
        "source": "s$=\"old\"\nPROCp\nPRINT \"after:\";s$\nEND\nDEF PROCp\nPRIVATE s$,s$\ns$+=\"x\"\nPRINT \"body:\";s$\nENDPROC\n",
        "output": "",
        "line": 6,
        "errorCode": 31
    },
    {
        "id": "duplicate-string-undefined",
        "name": "duplicate undefined string bindings stay valid and retain cached PRIVATE contents",
        "source": "PROCp:PROCp\nPRINT \"after:\";s$\nEND\nDEF PROCp\nPRIVATE s$,s$\ns$+=\"x\"\nPRINT \"body:\";s$\nENDPROC\n",
        "output": "body:x\r\nbody:xx\r\nafter:\r\n"
    },
    {
        "id": "duplicate-string-empty",
        "name": "duplicate explicitly empty string bindings stay valid on repeated calls",
        "source": "s$=\"\"\nPROCp:PROCp\nPRINT \"after:\";s$\nEND\nDEF PROCp\nPRIVATE s$,s$\ns$+=\"x\"\nPRINT \"body:\";s$\nENDPROC\n",
        "output": "body:x\r\nbody:xx\r\nafter:\r\n"
    },
    {
        "id": "duplicate-string-nul",
        "name": "a nonempty NUL string triggers the duplicate entry error",
        "source": "s$=CHR$(0)\nPROCp:PROCp\nPRINT \"after:\";s$\nEND\nDEF PROCp\nPRIVATE s$,s$\ns$+=\"x\"\nPRINT \"body:\";s$\nENDPROC\n",
        "output": "",
        "line": 6,
        "errorCode": 31
    },
    {
        "id": "duplicate-string-partial-tail",
        "name": "reverse entry stops at a duplicate before clearing earlier unrelated strings",
        "source": "s$=\"old\":t$=\"tail\":x%=7:DIM a$(0):a$(0)=\"array\"\nPROCp:PROCp\nPRINT \"after:\";s$;\":\";t$;\":\";x%;\":\";a$(0)\nEND\nDEF PROCp\nON ERROR LOCAL PRINT \"caught:\";ERR;\":\";REPORT$;\":\";s$;\":\";t$;\":\";x%;\":\";a$(0):ENDPROC\nPRIVATE s$,t$,t$\nPRINT \"body:\";s$;\":\";t$;\":\";x%\ns$+=\"x\":t$+=\"y\":x%+=1\nENDPROC\n",
        "output": "caught:31:Incorrect arguments:old::7:array\r\nbody:old::7\r\nafter:oldx:y:8:array\r\n"
    },
    {
        "id": "duplicate-string-partial-interleaved",
        "name": "reverse entry clears intervening strings before the duplicate error",
        "source": "s$=\"old\":t$=\"tail\":x%=7:DIM a$(0):a$(0)=\"array\"\nPROCp:PROCp\nPRINT \"after:\";s$;\":\";t$;\":\";x%;\":\";a$(0)\nEND\nDEF PROCp\nON ERROR LOCAL PRINT \"caught:\";ERR;\":\";REPORT$;\":\";s$;\":\";t$;\":\";x%;\":\";a$(0):ENDPROC\nPRIVATE s$,t$,s$\nPRINT \"body:\";s$;\":\";t$;\":\";x%\ns$+=\"x\":t$+=\"y\":x%+=1\nENDPROC\n",
        "output": "caught:31:Incorrect arguments:::7:array\r\nbody:::7\r\nafter:x:y:8:array\r\n"
    },
    {
        "id": "duplicate-string-partial-head",
        "name": "reverse entry clears the distinct tail before the duplicate head error",
        "source": "s$=\"old\":t$=\"tail\":x%=7:DIM a$(0):a$(0)=\"array\"\nPROCp:PROCp\nPRINT \"after:\";s$;\":\";t$;\":\";x%;\":\";a$(0)\nEND\nDEF PROCp\nON ERROR LOCAL PRINT \"caught:\";ERR;\":\";REPORT$;\":\";s$;\":\";t$;\":\";x%;\":\";a$(0):ENDPROC\nPRIVATE s$,s$,t$\nPRINT \"body:\";s$;\":\";t$;\":\";x%\ns$+=\"x\":t$+=\"y\":x%+=1\nENDPROC\n",
        "output": "caught:31:Incorrect arguments:::7:array\r\nbody:::7\r\nafter:x:y:8:array\r\n"
    },
    {
        "id": "duplicate-string-partial-numeric",
        "name": "entry staging leaves numeric bindings unchanged before a duplicate error",
        "source": "s$=\"old\":t$=\"tail\":x%=7:DIM a$(0):a$(0)=\"array\"\nPROCp:PROCp\nPRINT \"after:\";s$;\":\";t$;\":\";x%;\":\";a$(0)\nEND\nDEF PROCp\nON ERROR LOCAL PRINT \"caught:\";ERR;\":\";REPORT$;\":\";s$;\":\";t$;\":\";x%;\":\";a$(0):ENDPROC\nPRIVATE s$,x%,s$\nPRINT \"body:\";s$;\":\";t$;\":\";x%\ns$+=\"x\":t$+=\"y\":x%+=1\nENDPROC\n",
        "output": "caught:31:Incorrect arguments::tail:7:array\r\nbody::tail:7\r\nafter:x:taily:8:array\r\n"
    },
    {
        "id": "duplicate-string-partial-array",
        "name": "entry staging leaves whole-array bindings unchanged before a duplicate error",
        "source": "s$=\"old\":t$=\"tail\":x%=7:DIM a$(0):a$(0)=\"array\"\nPROCp:PROCp\nPRINT \"after:\";s$;\":\";t$;\":\";x%;\":\";a$(0)\nEND\nDEF PROCp\nON ERROR LOCAL PRINT \"caught:\";ERR;\":\";REPORT$;\":\";s$;\":\";t$;\":\";x%;\":\";a$(0):ENDPROC\nPRIVATE s$,s$,a$()\nPRINT \"body:\";s$;\":\";t$;\":\";x%\ns$+=\"x\":t$+=\"y\":x%+=1\nENDPROC\n",
        "output": "caught:31:Incorrect arguments::tail:7:array\r\nbody::tail:7\r\nafter:x:taily:8:array\r\n"
    },
    {
        "id": "duplicate-string-cached-tail",
        "name": "cached PRIVATE values are installed only after all caller strings stage successfully",
        "source": "s$=\"\":t$=\"\":x%=7\nPROCp\ns$=\"old\":t$=\"tail\"\nPROCp:PROCp\nPRINT \"after:\";s$;\":\";t$;\":\";x%\nEND\nDEF PROCp\nON ERROR LOCAL PRINT \"caught:\";ERR;\":\";s$;\":\";t$;\":\";x%:ENDPROC\nPRIVATE s$,t$,t$\nPRINT \"body:\";s$;\":\";t$;\":\";x%\ns$+=\"x\":t$+=\"y\":x%+=1\nENDPROC\n",
        "output": "body:::7\r\ncaught:31:old::8\r\nbody:old::8\r\nafter:oldx:y:9\r\n"
    },
    {
        "id": "duplicate-string-cached-interleaved",
        "name": "cached strings do not replace partially cleared caller strings on entry failure",
        "source": "s$=\"\":t$=\"\":x%=7\nPROCp\ns$=\"old\":t$=\"tail\"\nPROCp:PROCp\nPRINT \"after:\";s$;\":\";t$;\":\";x%\nEND\nDEF PROCp\nON ERROR LOCAL PRINT \"caught:\";ERR;\":\";s$;\":\";t$;\":\";x%:ENDPROC\nPRIVATE s$,t$,s$\nPRINT \"body:\";s$;\":\";t$;\":\";x%\ns$+=\"x\":t$+=\"y\":x%+=1\nENDPROC\n",
        "output": "body:::7\r\ncaught:31:::8\r\nbody:::8\r\nafter:x:y:9\r\n"
    },
    {
        "id": "duplicate-string-recursive",
        "name": "recursive reentry skips duplicate string staging at an already active site",
        "source": "s$=\"\"\nPROCp(2):PROCp(1)\nPRINT \"after:\";s$\nEND\nDEF PROCp(n%)\nPRIVATE s$,s$\ns$+=STR$n%\nPRINT ;n%;\":\";s$\nIF n% THEN PROCp(n%-1)\nENDPROC\n",
        "output": "2:2\r\n1:21\r\n0:210\r\n1:2101\r\n0:21010\r\nafter:\r\n"
    },
    {
        "id": "private-string-shared-values",
        "name": "distinct private names may hold the same caller string bytes",
        "source": "s$=\"old\":t$=s$\nPROCp:PROCp\nPRINT \"after:\";s$;\":\";t$\nEND\nDEF PROCp\nPRIVATE s$,t$\ns$+=\"x\":t$+=\"y\"\nPRINT \"body:\";s$;\":\";t$\nENDPROC\n",
        "output": "body:x:y\r\nbody:xx:yy\r\nafter:old:old\r\n"
    },
    {
        "id": "private-string-separate-sites",
        "name": "separate string declaration sites preserve independent cached values",
        "source": "s$=\"old\"\nPROCp:PROCp\nPRINT \"after:\";s$\nEND\nDEF PROCp\nPRIVATE s$\ns$+=\"x\":PRINT \"first:\";s$\nPRIVATE s$\ns$+=\"y\":PRINT \"second:\";s$\nENDPROC\n",
        "output": "first:x\r\nsecond:y\r\nfirst:xx\r\nsecond:yy\r\nafter:old\r\n"
    },
    {
        "id": "duplicate-string-original-caught",
        "name": "the original caught-error observation reaches the body only on the second call",
        "source": "s$=\"old\"\nPROCp:PROCp\nPRINT s$\nEND\nDEF PROCp\nON ERROR LOCAL ENDPROC\nPRIVATE s$,s$\ns$+=\"x\"\nERROR 99,\"fail\"\nENDPROC\n",
        "output": "x\r\n"
    },
    {
        "id": "duplicate-string-caller-catch",
        "name": "a caller error handler observes the callee duplicate error and partial string bindings",
        "source": "s$=\"old\":t$=\"tail\"\nPROCp:PROCp\nPRINT \"after:\";s$;\":\";t$\nEND\nDEF PROCp\nON ERROR LOCAL PRINT \"caught:\";ERR;\":\";ERL;\":\";REPORT$;\":\";s$;\":\";t$:ENDPROC\nPROCq\nENDPROC\nDEF PROCq\nPRIVATE s$,t$,t$\ns$+=\"x\":t$+=\"y\"\nPRINT \"body:\";s$;\":\";t$\nENDPROC\n",
        "output": "caught:31:10:Incorrect arguments:old:\r\nbody:oldx:y\r\nafter:oldx:y\r\n"
    },
    {
        "id": "duplicate-string-churn",
        "name": "repeated duplicate string staging releases temporary and replaced allocations",
        "source": "s$=\"\"\nFOR i%=1 TO 400\nPROCp\nNEXT\nPRINT ;LEN(s$)\nEND\nDEF PROCp\nPRIVATE s$,s$\ns$=STRING$(i% MOD 7,\"q\")\nENDPROC\n",
        "output": "0\r\n"
    }
];

export function registerCompilerPrivate({name, createSession, numericProfile}) {
    for (const fixture of privateCases) {
        test(`compiler PRIVATE / ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'private.bas'});
            assert.equal(reference.status, fixture.line ? 'error' : 'completed', JSON.stringify(reference));
            const expected = Buffer.from(fixture.output, 'latin1');
            assert.deepEqual(Buffer.from(reference.output), expected, 'reference matches fixed observed bytes');
            if (fixture.line) {
                assert.equal(reference.error.line, fixture.line);
                assert.equal(reference.error.code, fixture.errorCode);
            }
            const actual = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(actual.status, fixture.line ? 1 : 0, actual.stderr.toString());
            assert.deepEqual(actual.stdout, expected);
            if (fixture.line) assert.match(actual.stderr.toString(), new RegExp(`BASIC line ${fixture.line}:`));
            else assert.equal(actual.stderr.length, 0);
        });
    }
}
