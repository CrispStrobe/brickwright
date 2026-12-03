// SPDX-License-Identifier: BSD-3-Clause
// Independent fixed bytes observed on both pinned interpreter profiles.
// The first source preserves the complete original #65 review counterexample.
// DATA names remain un-tokenized; uppercase SQR is an array name here.
export const dataErrorCases = [
    {
        "name": "array READ identity: original",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 dummy%=1+\\\n30 \\1\n70 READ n%\n100 END\n200 DATA SQR(-1)\n",
        "output": "26:200:No such variable\r\n"
    },
    {
        "name": "array READ identity: ordinary-missing",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 n%=missing%(1/0)\n100 END\n",
        "output": "26:70:No such variable\r\n"
    },
    {
        "name": "array READ identity: missing-array",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA missing%(1/0)\n",
        "output": "26:200:No such variable\r\n"
    },
    {
        "name": "array READ identity: builtin-array-before-index",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA SQR(1/0)\n",
        "output": "26:200:No such variable\r\n"
    },
    {
        "name": "array READ identity: lowercase-undefined",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA sqr(1/0)\n",
        "output": "26:200:No such variable\r\n"
    },
    {
        "name": "array READ identity: lowercase-defined",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM sqr(2):sqr(1)=42\n70 READ n%:PRINT ;n%\n100 END\n200 DATA sqr(1)\n",
        "output": "42\r\n"
    },
    {
        "name": "array READ identity: missing-text-index",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA SQR(\"x\")\n",
        "output": "26:200:No such variable\r\n"
    },
    {
        "name": "array READ identity: present-array-zero-divisor",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM sqr(2)\n70 READ n%\n100 END\n200 DATA sqr(1/0)\n",
        "output": "18:200:Division by zero\r\n"
    },
    {
        "name": "array READ identity: present-array-bad-index",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM sqr(2)\n70 READ n%\n100 END\n200 DATA sqr(3)\n",
        "output": "15:200:Bad subscript\r\n"
    },
    {
        "name": "array READ identity: present-array-case",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM sqr(2)\n70 READ n%\n100 END\n200 DATA SQR(1)\n",
        "output": "26:200:No such variable\r\n"
    },
    {
        "name": "array READ identity: scalar-same-name",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 sqr=42\n70 READ n%\n100 END\n200 DATA sqr(1)\n",
        "output": "26:200:No such variable\r\n"
    },
    {
        "name": "array READ identity: null-local",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 PROCtest\n100 END\n150 DEF PROCtest\n160 LOCAL sqr()\n170 READ n%\n180 ENDPROC\n200 DATA sqr(1/0)\n",
        "output": "14:200:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: unused-function",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA FNbad(1/0)\n",
        "output": "26:200:No such variable\r\n"
    },
    {
        "name": "array READ identity: undefined-left",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA missing+SQR(1/0)\n",
        "output": "26:200:No such variable\r\n"
    },
    {
        "name": "array READ identity: index-before-later-expression",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1,1)\n70 READ n%\n100 END\n200 DATA a(2,1/0)\n",
        "output": "15:200:Bad subscript\r\n"
    },
    {
        "name": "array READ identity: null-parameter",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 PROCtest(sqr())\n100 END\n150 DEF PROCtest(sqr())\n170 READ n%\n180 ENDPROC\n200 DATA sqr(1/0)\n",
        "output": "14:200:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: missing-single-scalar",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA SQR\n",
        "output": "26:200:No such variable\r\n"
    },
    {
        "name": "array READ identity: undefined-write",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 missing%(1/0)=1\n100 END\n",
        "output": "14:70:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: undefined-read-before-fn",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 n%=missing%(FNside)\n100 END\n200 DEF FNside\n210 PRINT \"unexpected\"\n220 =1\n",
        "output": "26:70:No such variable\r\n"
    },
    {
        "name": "array READ identity: undefined-write-before-fn",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 missing%(FNside)=1\n100 END\n200 DEF FNside\n210 PRINT \"unexpected\"\n220 =1\n",
        "output": "14:70:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: string-read-then-numeric",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ s$:PRINT s$\n80 RESTORE:READ n%\n100 END\n200 DATA SQR(1/0)\n",
        "output": "SQR(1/0)\r\n26:200:No such variable\r\n"
    },
    {
        "name": "array READ identity: restore-and-read-cursor",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM sqr(1,1):sqr(1,0)=42\n70 READ n%,m%:PRINT ;n%;\",\";m%\n80 RESTORE:READ n%:PRINT ;n%:x%=1 DIV 0\n100 END\n200 DATA sqr(1,0),7\n",
        "output": "42,7\r\n42\r\n18:80:Division by zero\r\n"
    },
    {
        "name": "array READ identity: after-local",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 PROCtest\n70 READ n%\n100 END\n150 DEF PROCtest\n160 LOCAL sqr()\n180 ENDPROC\n200 DATA sqr(1/0)\n",
        "output": "14:200:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: after-local-dimensioned",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 PROCtest\n70 READ n%\n100 END\n150 DEF PROCtest\n160 LOCAL sqr():DIM sqr(1)\n180 ENDPROC\n200 DATA sqr(1/0)\n",
        "output": "14:200:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: private-null",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 PROCtest\n100 END\n150 DEF PROCtest\n160 PRIVATE sqr()\n170 READ n%\n180 ENDPROC\n200 DATA sqr(1/0)\n",
        "output": "14:200:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: after-write-fail",
        "source": "10 ON ERROR GOTO 60\n20 sqr(1/0)=1\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA sqr(1/0)\n",
        "output": "14:200:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: repeated-read",
        "source": "10 FOR i%=1 TO 3:PROCtest:NEXT\n100 END\n150 DEF PROCtest\n160 ON ERROR LOCAL PRINT ;ERR;\":\";ERL;\":\";REPORT$:ENDPROC\n170 READ n%\n180 ENDPROC\n200 DATA SQR(1/0)\n",
        "output": "26:200:No such variable\r\n26:200:No such variable\r\n26:200:No such variable\r\n"
    },
    {
        "name": "array READ identity: return-null",
        "source": "10 PROCtest(sqr())\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n150 DEF PROCtest(RETURN a())\n180 ENDPROC\n200 DATA sqr(1/0)\n",
        "output": "14:200:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: indexed-string-success",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM sqr$(1):sqr$(1)=\"7\"\n70 READ s$:PRINT s$\n80 RESTORE:READ n%\n100 END\n200 DATA sqr$(1)\n",
        "output": "sqr$(1)\r\n6:200:Type mismatch\r\n"
    },
    {
        "name": "array READ identity: failed-dim",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 DIM a(1/0)\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA a(1/0)\n",
        "output": "18:20:Division by zero\r\n14:200:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: read-target",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 READ a(0)\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA a(1/0)\n",
        "output": "14:20:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: input-target",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 INPUT a(0)\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA a(1/0)\n",
        "output": "14:20:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: whole-scalar-target",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 a()=1\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA a(1/0)\n",
        "output": "14:20:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: whole-array-target",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 DIM b(1):a()=b()\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA a(1/0)\n",
        "output": "14:20:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: unvisited-local",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF 0 THEN PROCtest\n70 READ n%\n100 END\n150 DEF PROCtest\n160 LOCAL sqr()\n180 ENDPROC\n200 DATA sqr(1/0)\n",
        "output": "26:200:No such variable\r\n"
    },
    {
        "name": "array READ identity: unvisited-dim",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 IF 0 THEN DIM sqr(1)\n70 READ n%\n100 END\n200 DATA sqr(1/0)\n",
        "output": "26:200:No such variable\r\n"
    },
    {
        "name": "array READ identity: slice-target",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 MID$(sqr$(0),1)=\"x\"\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n200 DATA sqr$(1/0)\n",
        "output": "26:20:No such variable\r\n26:200:No such variable\r\n"
    },
    {
        "name": "array READ identity: return-element-target",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:GOTO 60\n20 PROCtest(a(1/0))\n60 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n70 READ n%\n100 END\n150 DEF PROCtest(RETURN z)\n180 ENDPROC\n200 DATA a(1/0)\n",
        "output": "14:20:Bad use of array\r\n14:200:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: after-private",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 PROCtest\n70 READ n%\n100 END\n150 DEF PROCtest\n160 PRIVATE sqr()\n180 ENDPROC\n200 DATA sqr(1/0)\n",
        "output": "14:200:Bad use of array\r\n"
    },
    {
        "name": "array READ identity: after-formal",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM b(1):PROCtest(b())\n70 READ n%\n100 END\n150 DEF PROCtest(sqr())\n180 ENDPROC\n200 DATA sqr(1/0)\n",
        "output": "14:200:Bad use of array\r\n"
    }
];
