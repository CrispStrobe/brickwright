// SPDX-License-Identifier: BSD-3-Clause
// Full source programs and fixed bytes independently observed on both pinned
// interpreters. Original #66 review counterexamples are retained verbatim.
import assert from 'node:assert/strict';
import test from 'node:test';
import {build, execute, workspace} from './compiler-regression-helpers.mjs';

export const arrayLookupCases = [
    {
        "id": "original-swap-element-first",
        "name": "original swap element first",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 b=1:SWAP a(0),b\n30 PRINT \"no-error\"\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA a(1/0)\n",
        "output": "5:20:Missing ,\r\n26:200:No such variable\r\n"
    },
    {
        "id": "original-swap-element-second",
        "name": "original swap element second",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 b=1:SWAP b,a(0)\n30 PRINT \"no-error\"\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA a(1/0)\n",
        "output": "26:20:No such variable\r\n26:200:No such variable\r\n"
    },
    {
        "id": "original-swap-array-first",
        "name": "original swap array first",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 DIM b(1):SWAP a(),b()\n30 PRINT \"no-error\"\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA a(1/0)\n",
        "output": "5:20:Missing ,\r\n26:200:No such variable\r\n"
    },
    {
        "id": "original-swap-array-second",
        "name": "original swap array second",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 DIM b(1):SWAP b(),a()\n30 PRINT \"no-error\"\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA a(1/0)\n",
        "output": "26:20:No such variable\r\n26:200:No such variable\r\n"
    },
    {
        "id": "original-dim-query",
        "name": "original dim query",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 n=DIM(a())\n30 PRINT \"no-error\"\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA a(1/0)\n",
        "output": "26:20:No such variable\r\n26:200:No such variable\r\n"
    },
    {
        "id": "original-dim-axis-query",
        "name": "original dim axis query",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 n=DIM(a(),1)\n30 PRINT \"no-error\"\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA a(1/0)\n",
        "output": "26:20:No such variable\r\n26:200:No such variable\r\n"
    },
    {
        "id": "original-sum-query",
        "name": "original sum query",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 n=SUM(a())\n30 PRINT \"no-error\"\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA a(1/0)\n",
        "output": "27:20:Missing )\r\n26:200:No such variable\r\n"
    },
    {
        "id": "original-mod-query",
        "name": "original mod query",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 n=MOD(a())\n30 PRINT \"no-error\"\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA a(1/0)\n",
        "output": "27:20:Missing )\r\n26:200:No such variable\r\n"
    },
    {
        "id": "original-copy-rhs",
        "name": "original copy rhs",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 DIM b(1):b()=a()\n30 PRINT \"no-error\"\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA a(1/0)\n",
        "output": "26:20:No such variable\r\n26:200:No such variable\r\n"
    },
    {
        "id": "original-dot-left",
        "name": "original dot left",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 DIM b(1,1),c(1,1):c()=a().b()\n30 PRINT \"no-error\"\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA a(1/0)\n",
        "output": "26:20:No such variable\r\n26:200:No such variable\r\n"
    },
    {
        "id": "sumlen",
        "name": "sumlen",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 n=SUM LEN(a$())\n100 END\n150 DEF FNside\n160 PRINT \"side\"\n170 =0\n",
        "output": "27:20:Missing )\r\n"
    },
    {
        "id": "dot-right",
        "name": "dot right",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM b(1,1),c(1,1):c()=b().a()\n100 END\n150 DEF FNside\n160 PRINT \"side\"\n170 =0\n",
        "output": "26:20:No such variable\r\n"
    },
    {
        "id": "copy-second",
        "name": "copy second",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM b(1):b()=1+a()\n100 END\n150 DEF FNside\n160 PRINT \"side\"\n170 =0\n",
        "output": "26:20:No such variable\r\n"
    },
    {
        "id": "negative-rhs",
        "name": "negative rhs",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM b(1):b()=-a()\n100 END\n150 DEF FNside\n160 PRINT \"side\"\n170 =0\n",
        "output": "26:20:No such variable\r\n"
    },
    {
        "id": "dim-axis-effect",
        "name": "dim axis effect",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 n=DIM(a(),FNside)\n100 END\n150 DEF FNside\n160 PRINT \"side\"\n170 =0\n",
        "output": "26:20:No such variable\r\n"
    },
    {
        "id": "swap-first-effect",
        "name": "swap first effect",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 b=1:SWAP a(FNside),b\n100 END\n150 DEF FNside\n160 PRINT \"side\"\n170 =0\n",
        "output": "5:20:Missing ,\r\n"
    },
    {
        "id": "swap-second-effect",
        "name": "swap second effect",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 b=1:SWAP b,a(FNside)\n100 END\n150 DEF FNside\n160 PRINT \"side\"\n170 =0\n",
        "output": "26:20:No such variable\r\n"
    },
    {
        "id": "local-rank",
        "name": "local rank",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 PROCp\n100 END\n150 DEF PROCp\n160 LOCAL a()\n170 n=DIM(a())\n180 ENDPROC\n200 DEF FNside\n210 PRINT \"side\"\n220 =0\n",
        "output": "14:170:Bad use of array\r\n"
    },
    {
        "id": "local-axis",
        "name": "local axis",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 PROCp\n100 END\n150 DEF PROCp\n160 LOCAL a()\n170 n=DIM(a(),FNside)\n180 ENDPROC\n200 DEF FNside\n210 PRINT \"side\"\n220 =0\n",
        "output": "14:170:Bad use of array\r\n"
    },
    {
        "id": "local-sum",
        "name": "local sum",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 PROCp\n100 END\n150 DEF PROCp\n160 LOCAL a()\n170 n=SUM(a())\n180 ENDPROC\n200 DEF FNside\n210 PRINT \"side\"\n220 =0\n",
        "output": "14:170:Bad use of array\r\n"
    },
    {
        "id": "local-mod",
        "name": "local mod",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 PROCp\n100 END\n150 DEF PROCp\n160 LOCAL a()\n170 n=MOD(a())\n180 ENDPROC\n200 DEF FNside\n210 PRINT \"side\"\n220 =0\n",
        "output": "14:170:Bad use of array\r\n"
    },
    {
        "id": "local-copy",
        "name": "local copy",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 PROCp\n100 END\n150 DEF PROCp\n160 LOCAL a()\n170 DIM b(1):b()=a()\n180 ENDPROC\n200 DEF FNside\n210 PRINT \"side\"\n220 =0\n",
        "output": "14:170:Bad use of array\r\n"
    },
    {
        "id": "local-swap-first",
        "name": "local swap first",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 PROCp\n100 END\n150 DEF PROCp\n160 LOCAL a()\n170 b=1:SWAP a(0),b\n180 ENDPROC\n200 DEF FNside\n210 PRINT \"side\"\n220 =0\n",
        "output": "14:170:Bad use of array\r\n"
    },
    {
        "id": "local-swap-second",
        "name": "local swap second",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 PROCp\n100 END\n150 DEF PROCp\n160 LOCAL a()\n170 b=1:SWAP b,a(0)\n180 ENDPROC\n200 DEF FNside\n210 PRINT \"side\"\n220 =0\n",
        "output": "14:170:Bad use of array\r\n"
    },
    {
        "id": "continued-write",
        "name": "continued write",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 a(\\\n70 \\0)=1\n100 END\n",
        "output": "14:70:Bad use of array\r\n"
    },
    {
        "id": "continued-read",
        "name": "continued read",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 x=a(\\\n70 \\0)\n100 END\n",
        "output": "26:20:No such variable\r\n"
    },
    {
        "id": "continued-rank",
        "name": "continued rank",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 x=DIM(a(\\\n70 \\))\n100 END\n",
        "output": "26:20:No such variable\r\n"
    },
    {
        "id": "continued-sum",
        "name": "continued sum",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 x=SUM(a(\\\n70 \\))\n100 END\n",
        "output": "27:20:Missing )\r\n"
    },
    {
        "id": "continued-rhs",
        "name": "continued rhs",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM b(1):b()=a(\\\n70 \\)\n100 END\n",
        "output": "26:20:No such variable\r\n"
    },
    {
        "id": "dim-side-formal",
        "name": "dim side formal",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n15 DIM q(1):PROCinit(q())\n20 n=DIM(a(),FNside)\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n400 DEF PROCinit(a())\n420 ENDPROC\n",
        "output": "14:20:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "id": "sum-bare",
        "name": "sum bare",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n20 n=SUM a()\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n",
        "output": "6:20:Type mismatch\r\n26:200:No such variable\r\n"
    },
    {
        "id": "sum-bare-local",
        "name": "sum bare local",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n15 PROCinit\n20 n=SUM a()\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n400 DEF PROCinit\n410 LOCAL a()\n420 ENDPROC\n",
        "output": "14:20:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "id": "sum-two-paren",
        "name": "sum two paren",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n20 n=SUM((a()))\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n",
        "output": "27:20:Missing )\r\n26:200:No such variable\r\n"
    },
    {
        "id": "mod-bare",
        "name": "mod bare",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n20 n=MOD a()\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n",
        "output": "26:20:No such variable\r\n26:200:No such variable\r\n"
    },
    {
        "id": "mod-bare-private",
        "name": "mod bare private",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n15 PROCinit\n20 n=MOD a()\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n400 DEF PROCinit\n410 PRIVATE a()\n420 ENDPROC\n",
        "output": "14:20:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "id": "mod-two-paren",
        "name": "mod two paren",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n20 n=MOD((a()))\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n",
        "output": "27:20:Missing )\r\n26:200:No such variable\r\n"
    },
    {
        "id": "sumlen-bare",
        "name": "sumlen bare",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n20 n=SUM LEN a$()\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a$(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n",
        "output": "6:20:Type mismatch\r\n26:200:No such variable\r\n"
    },
    {
        "id": "sumlen-paren-private",
        "name": "sumlen paren private",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n15 PROCinit\n20 n=SUM LEN(a$())\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a$(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n400 DEF PROCinit\n410 PRIVATE a$()\n420 ENDPROC\n",
        "output": "14:20:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "id": "copy-before",
        "name": "copy before",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n15 DIM b(1)\n20 b()=(FNside)+a()\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n",
        "output": "SIDE\r\n26:20:No such variable\r\n26:200:No such variable\r\n"
    },
    {
        "id": "copy-before-local",
        "name": "copy before local",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n15 PROCinit:DIM b(1)\n20 b()=(FNside)+a()\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n400 DEF PROCinit\n410 LOCAL a()\n420 ENDPROC\n",
        "output": "SIDE\r\n14:20:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "id": "copy-after",
        "name": "copy after",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n15 DIM b(1)\n20 b()=a()+(FNside)\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n",
        "output": "26:20:No such variable\r\n26:200:No such variable\r\n"
    },
    {
        "id": "copy-staged",
        "name": "copy staged",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n15 DIM b(1)\n20 b()=b()+a()\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n",
        "output": "26:20:No such variable\r\n26:200:No such variable\r\n"
    },
    {
        "id": "continued-dim-inner-close-local",
        "name": "continued dim inner close local",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n15 PROCinit\n20 n=DIM(a(\\\n70 \\))\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n400 DEF PROCinit\n410 LOCAL a()\n420 ENDPROC\n",
        "output": "14:70:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "id": "continued-dim-outer-close-local",
        "name": "continued dim outer close local",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n15 PROCinit\n20 n=DIM(a()\\\n70 \\)\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n400 DEF PROCinit\n410 LOCAL a()\n420 ENDPROC\n",
        "output": "14:20:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "id": "continued-sum-outer-close-local",
        "name": "continued sum outer close local",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n15 PROCinit\n20 n=SUM(a()\\\n70 \\)\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n400 DEF PROCinit\n410 LOCAL a()\n420 ENDPROC\n",
        "output": "14:70:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "id": "continued-sum-bare-after-name",
        "name": "continued sum bare after name",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n20 n=SUM a(\\\n70 \\)\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n",
        "output": "6:20:Type mismatch\r\n26:200:No such variable\r\n"
    },
    {
        "id": "continued-mod-outer-close-local",
        "name": "continued mod outer close local",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n15 PROCinit\n20 n=MOD(a()\\\n70 \\)\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n400 DEF PROCinit\n410 LOCAL a()\n420 ENDPROC\n",
        "output": "14:70:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "id": "continued-copy-before-name",
        "name": "continued copy before name",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n15 DIM b(1)\n20 b()=\\\n70 \\a()\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n",
        "output": "26:70:No such variable\r\n26:200:No such variable\r\n"
    },
    {
        "id": "continued-copy-inner-close-local",
        "name": "continued copy inner close local",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n15 PROCinit:DIM b(1)\n20 b()=a(\\\n70 \\)\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n400 DEF PROCinit\n410 LOCAL a()\n420 ENDPROC\n",
        "output": "14:70:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "id": "continued-undefined-write-index",
        "name": "continued undefined write index",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n20 a(\\\n70 \\FNside)=3\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n",
        "output": "14:70:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "id": "continued-undefined-write-close",
        "name": "continued undefined write close",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n20 a(1\\\n70 \\)=3\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n",
        "output": "14:20:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "id": "continued-undefined-write-right-local",
        "name": "continued undefined write right local",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n15 PROCinit\n20 a(1)=\\\n70 \\FNside\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n400 DEF PROCinit\n410 LOCAL a()\n420 ENDPROC\n",
        "output": "14:20:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "id": "continued-undefined-compound-index",
        "name": "continued undefined compound index",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 100\n20 a(\\\n70 \\FNside)+=3\n90 PRINT \"no-error\"\n100 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n110 READ n%\n190 END\n200 DATA a(1/0)\n300 DEF FNside\n310 PRINT \"SIDE\"\n320 =1\n",
        "output": "14:70:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "id": "grouped-write-first-token",
        "name": "grouped write first token",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 a((\\\n70 \\0))=1\n100 END\n",
        "output": "14:20:Bad use of array\r\n"
    },
    {
        "id": "grouped-write-later-first-token",
        "name": "grouped write later first token",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 a(\\\n70 \\(\\\n90 \\0))=1\n100 END\n",
        "output": "14:70:Bad use of array\r\n"
    },
    {
        "id": "grouped-null-read-first-token",
        "name": "grouped null read first token",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 PROCp\n100 END\n150 DEF PROCp\n160 LOCAL a()\n170 x=a((\\\n180 \\0))\n190 ENDPROC\n",
        "output": "14:170:Bad use of array\r\n"
    },
    {
        "id": "grouped-unknown-read-name",
        "name": "grouped unknown read name",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 x=a((\\\n70 \\0))\n100 END\n",
        "output": "26:20:No such variable\r\n"
    }
];

export function registerCompilerArrayLookups({name, createSession, numericProfile}) {
    for (const fixture of arrayLookupCases) {
        test(`compiler array lookup / ${name}: ${fixture.name}`, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source, {filename: 'array-lookup.bas'});
            assert.equal(reference.status, 'completed', JSON.stringify(reference));
            const expected = Buffer.from(fixture.output, 'latin1');
            assert.deepEqual(Buffer.from(reference.output), expected);
            const run = await execute(await build(await workspace(t), fixture.source, [], numericProfile));
            assert.equal(run.status, 0, run.stderr.toString());
            assert.deepEqual(run.stdout, expected);
            assert.equal(run.stderr.length, 0);
        });
    }
}
