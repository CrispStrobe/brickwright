// SPDX-License-Identifier: BSD-3-Clause
// Fixed outputs observed on both pinned native and WASM references. The first
// two sources preserve the original #65 review probes byte-for-byte, including
// their final PRINT and exact BASIC records. Raw DATA spellings are not tokens.
export const dataSyntaxCases = [
    {
        "id": "data-empty",
        "name": "numeric DATA syntax: data-empty",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ x\n30 PRINT \"OK\"\n40 END\n100 DATA\n",
        "output": "16:100:Syntax error\r\n"
    },
    {
        "id": "data-invalid",
        "name": "numeric DATA syntax: data-invalid",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ x\n30 PRINT \"OK\"\n40 END\n100 DATA )\n",
        "output": "16:100:Syntax error\r\n"
    },
    {
        "id": "whitespace-only",
        "name": "numeric DATA syntax: whitespace-only",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA    \n",
        "output": "16:100:Syntax error\r\n"
    },
    {
        "id": "empty-leading-field",
        "name": "numeric DATA syntax: empty-leading-field",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA ,\n",
        "output": "16:100:Syntax error\r\n"
    },
    {
        "id": "empty-before-later-field",
        "name": "numeric DATA syntax: empty-before-later-field",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA ,7\n",
        "output": "16:100:Syntax error\r\n"
    },
    {
        "id": "empty-trailing-field",
        "name": "numeric DATA syntax: empty-trailing-field",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA 7,\n",
        "output": "7\r\n16:100:Syntax error\r\n"
    },
    {
        "id": "empty-between-fields",
        "name": "numeric DATA syntax: empty-between-fields",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA 7,,9\n",
        "output": "7\r\n16:100:Syntax error\r\n"
    },
    {
        "id": "unmatched-closing-parenthesis",
        "name": "numeric DATA syntax: unmatched-closing-parenthesis",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA )\n",
        "output": "16:100:Syntax error\r\n"
    },
    {
        "id": "incomplete-positive-unary",
        "name": "numeric DATA syntax: incomplete-positive-unary",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA +\n",
        "output": "16:100:Syntax error\r\n"
    },
    {
        "id": "incomplete-negative-unary",
        "name": "numeric DATA syntax: incomplete-negative-unary",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA -\n",
        "output": "16:100:Syntax error\r\n"
    },
    {
        "id": "empty-before-colon",
        "name": "numeric DATA syntax: empty-before-colon",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA :\n",
        "output": "16:100:Syntax error\r\n"
    },
    {
        "id": "incomplete-addition",
        "name": "numeric DATA syntax: incomplete-addition",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA 1+\n",
        "output": "16:100:Syntax error\r\n"
    },
    {
        "id": "invalid-addition-primary",
        "name": "numeric DATA syntax: invalid-addition-primary",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA 1+)\n",
        "output": "16:100:Syntax error\r\n"
    },
    {
        "id": "missing-group-close",
        "name": "numeric DATA syntax: missing-group-close",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA (1\n",
        "output": "27:100:Missing )\r\n"
    },
    {
        "id": "unclosed-array-missing-dimension",
        "name": "unclosed numeric DATA array: too few dimensions",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM arr(1,1)\n30 READ a:PRINT ;a\n40 END\n100 DATA arr(0\n",
        "output": "5:100:Missing ,\r\n"
    },
    {
        "id": "completed-group-and-read-cursor",
        "name": "numeric DATA syntax: completed-group-and-read-cursor",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA (1)\n",
        "output": "1\r\n42:30:Out of data\r\n"
    },
    {
        "id": "unknown-before-incomplete-addition",
        "name": "numeric DATA syntax: unknown-before-incomplete-addition",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA missing+\n",
        "output": "26:100:No such variable\r\n"
    },
    {
        "id": "unknown-before-extra-close",
        "name": "numeric DATA syntax: unknown-before-extra-close",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA missing)\n",
        "output": "26:100:No such variable\r\n"
    },
    {
        "id": "unknown-before-empty-index",
        "name": "numeric DATA syntax: unknown-before-empty-index",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA missing(,)\n",
        "output": "26:100:No such variable\r\n"
    },
    {
        "id": "raw-array-spelling",
        "name": "numeric DATA syntax: raw-array-spelling",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA sqr(0)\n",
        "output": "26:100:No such variable\r\n"
    },
    {
        "id": "string-value-still-type-error",
        "name": "numeric DATA syntax: string-value-still-type-error",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA \"123\"\n",
        "output": "6:100:Type mismatch\r\n"
    },
    {
        "id": "text-after-number",
        "name": "numeric DATA syntax: text-after-number",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA 1 trailing,2\n",
        "output": "1\r\n16:100:Syntax error\r\n"
    },
    {
        "id": "semicolon-after-number",
        "name": "numeric DATA syntax: semicolon-after-number",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA 1;2\n",
        "output": "1\r\n16:100:Syntax error\r\n"
    },
    {
        "id": "number-after-number",
        "name": "numeric DATA syntax: number-after-number",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA 1 2\n",
        "output": "1\r\n16:100:Syntax error\r\n"
    },
    {
        "id": "raw-builtin-array-spelling",
        "name": "numeric DATA syntax: raw-builtin-array-spelling",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA SQR(-1)\n",
        "output": "26:100:No such variable\r\n"
    },
    {
        "id": "raw-array-before-incomplete-addition",
        "name": "numeric DATA syntax: raw-array-before-incomplete-addition",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA SQR(-1)+\n",
        "output": "26:100:No such variable\r\n"
    },
    {
        "id": "division-before-incomplete-addition",
        "name": "numeric DATA syntax: division-before-incomplete-addition",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA 1/0+\n",
        "output": "18:100:Division by zero\r\n"
    },
    {
        "id": "division-before-extra-close",
        "name": "numeric DATA syntax: division-before-extra-close",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA 1/0)\n",
        "output": "18:100:Division by zero\r\n"
    },
    {
        "id": "bad-separator-numeric",
        "name": "numeric DATA syntax: bad-separator-numeric",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 x=3:READ a:PRINT ;a\n30 READ b\n40 END\n100 DATA x trailing,2\n",
        "output": "3\r\n16:100:Syntax error\r\n"
    },
    {
        "id": "bad-separator-string",
        "name": "numeric DATA syntax: bad-separator-string",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ s$:PRINT s$\n30 READ t$:PRINT t$\n40 END\n100 DATA \"abc\"junk,2\n",
        "output": "abc\r\n16:100:Syntax error\r\n"
    },
    {
        "id": "successful-read-then-error",
        "name": "numeric DATA syntax: successful-read-then-error",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ x:PRINT ;x\n30 x=1/0\n40 END\n100 DATA 7\n",
        "output": "7\r\n18:30:Division by zero\r\n"
    },
    {
        "id": "string-then-invalid-number",
        "name": "numeric DATA syntax: string-then-invalid-number",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ s$:PRINT \"[\";s$;\"]\"\n30 RESTORE:READ x\n40 END\n100 DATA )\n",
        "output": "[)]\r\n16:100:Syntax error\r\n"
    },
    {
        "id": "repeated-invalid",
        "name": "numeric DATA syntax: repeated-invalid",
        "source": "10 FOR i%=1 TO 3:PROCp:NEXT\n20 END\n100 DEF PROCp\n110 ON ERROR LOCAL PRINT ;ERR;\":\";ERL;\":\";REPORT$:ENDPROC\n120 READ x\n130 ENDPROC\n200 DATA )\n",
        "output": "16:200:Syntax error\r\n16:200:Syntax error\r\n16:200:Syntax error\r\n"
    },
    {
        "id": "owned-left-before-syntax",
        "name": "numeric DATA syntax: owned-left-before-syntax",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA s$+\"x\"+)\n",
        "output": "16:100:Syntax error\r\n"
    },
    {
        "id": "nested-owned-before-syntax",
        "name": "numeric DATA syntax: nested-owned-before-syntax",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA s$+(\"x\"+)\n",
        "output": "16:100:Syntax error\r\n"
    },
    {
        "id": "owned-group-before-close",
        "name": "numeric DATA syntax: owned-group-before-close",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA (s$\n",
        "output": "27:100:Missing )\r\n"
    },
    {
        "id": "arithmetic-before-close",
        "name": "numeric DATA syntax: arithmetic-before-close",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA (1/0\n",
        "output": "18:100:Division by zero\r\n"
    },
    {
        "id": "unknown-before-close",
        "name": "numeric DATA syntax: unknown-before-close",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA (missing\n",
        "output": "26:100:No such variable\r\n"
    },
    {
        "id": "unknown-array-before-syntax",
        "name": "numeric DATA syntax: unknown-array-before-syntax",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA SQR(-1)+\n",
        "output": "26:100:No such variable\r\n"
    },
    {
        "id": "known-array-index-syntax",
        "name": "numeric DATA syntax: known-array-index-syntax",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA a(1+)\n",
        "output": "16:100:Syntax error\r\n"
    },
    {
        "id": "known-array-index-arithmetic",
        "name": "numeric DATA syntax: known-array-index-arithmetic",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA a(1/0+)\n",
        "output": "18:100:Division by zero\r\n"
    },
    {
        "id": "unknown-index-syntax",
        "name": "numeric DATA syntax: unknown-index-syntax",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA missing(1+)\n",
        "output": "26:100:No such variable\r\n"
    },
    {
        "id": "grouped-syntax",
        "name": "numeric DATA syntax: grouped-syntax",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA (1+)\n",
        "output": "16:100:Syntax error\r\n"
    },
    {
        "id": "two-owned-before-unknown",
        "name": "numeric DATA syntax: two-owned-before-unknown",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA s$+(\"x\"+missing+)\n",
        "output": "26:100:No such variable\r\n"
    },
    {
        "id": "binary-type-before-syntax",
        "name": "numeric DATA syntax: binary-type-before-syntax",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA (s$+1)+\n",
        "output": "6:100:Type mismatch\r\n"
    },
    {
        "id": "unary-type-before-syntax",
        "name": "numeric DATA syntax: unary-type-before-syntax",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA (-s$)+\n",
        "output": "6:100:Type mismatch\r\n"
    },
    {
        "id": "comparison-type-before-syntax",
        "name": "numeric DATA syntax: comparison-type-before-syntax",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA (s$=1)+\n",
        "output": "6:100:Type mismatch\r\n"
    },
    {
        "id": "reverse-type-before-syntax",
        "name": "numeric DATA syntax: reverse-type-before-syntax",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA (1+s$)+\n",
        "output": "6:100:Type mismatch\r\n"
    },
    {
        "id": "nested-type-before-syntax",
        "name": "numeric DATA syntax: nested-type-before-syntax",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a(1):s$=\"abc\"\n30 READ x\n40 END\n100 DATA s$+(s$+1)+\n",
        "output": "6:100:Type mismatch\r\n"
    },
    {
        "id": "pending-data-inside-structure-argument",
        "name": "numeric DATA syntax: pending-data-inside-structure-argument",
        "source": "10 DIM a{(0) text$}\n20 a{(0)}.text$=\"retained\"\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n40 PROCp(a{()},FNbad)\n50 END\n100 DEF PROCp(items{()},n%)\n110 PRINT \"unexpected\"\n120 ENDPROC\n200 DEF FNbad\n210 READ n%\n220 =n%\n300 DATA \"x\"+missing+\n",
        "output": "26:300:No such variable\r\n"
    },
    {
        "id": "repeated-data-inside-structure-argument",
        "name": "numeric DATA syntax: repeated-data-inside-structure-argument",
        "source": "10 DIM a{(0) text$}:a{(0)}.text$=\"retained\"\n20 FOR i%=1 TO 3:PROCouter:NEXT\n30 PRINT a{(0)}.text$;\":done\"\n40 END\n100 DEF PROCouter\n110 ON ERROR LOCAL PRINT ;ERR;\":\";ERL;\":\";REPORT$:ENDPROC\n120 PROCp(a{()},FNbad)\n130 ENDPROC\n200 DEF PROCp(items{()},n%)\n210 PRINT \"unexpected\"\n220 ENDPROC\n300 DEF FNbad\n310 READ n%\n320 =n%\n400 DATA \"x\"+missing+\n",
        "output": "26:400:No such variable\r\n26:400:No such variable\r\n26:400:No such variable\r\nretained:done\r\n"
    },
    {
        "id": "bare-point",
        "name": "numeric DATA bare point before exhaustion",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA .\n",
        "output": "0\r\n42:30:Out of data\r\n"
    },
    {
        "id": "point-arithmetic",
        "name": "numeric DATA bare point in expressions and adjacent fields",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 FOR i%=1 TO 10:READ n:PRINT ;n:NEXT\n30 END\n100 DATA .,+.,. + 2,.+.5,2*.,.E-2+8,.E+,1.+.,.5E+,.5E-\n",
        "output": "0\r\n0\r\n2\r\n0.5\r\n0\r\n8\r\n0\r\n1\r\n0.5\r\n0.5\r\n"
    },
    {
        "id": "point-double",
        "name": "numeric DATA bare point with a second point",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA ..5,7\n",
        "output": "0\r\n16:100:Syntax error\r\n"
    },
    {
        "id": "point-lower-e",
        "name": "numeric DATA bare point with an unconsumed lowercase exponent",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA .e2,7\n",
        "output": "0\r\n16:100:Syntax error\r\n"
    },
    {
        "id": "point-read-types",
        "name": "numeric DATA bare point preserves string READ and RESTORE",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a$,b$:PRINT \"[\";a$;\"][\";b$;\"]\"\n30 RESTORE:READ a,b:PRINT ;a;\",\";b\n40 END\n100 DATA ., .E+2\n",
        "output": "[.][.E+2]\r\n0,0\r\n"
    },
    {
        "id": "point-overflow",
        "name": "numeric DATA bare point in an out-of-range exponent",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA .E8192,7\n",
        "output": "20:100:Number too big\r\n"
    },
    // Original syntax-16 and syntax-19 from the 2026-12-03 pinned oracle receipt.
    {
        "id": "unclosed-unknown-array",
        "name": "numeric DATA syntax: syntax-16 original unclosed array",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA missing(0\n",
        "output": "26:100:No such variable\r\n"
    },
    {
        "id": "unclosed-unknown-array-before-division",
        "name": "numeric DATA syntax: syntax-19 original unclosed array",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 READ a:PRINT ;a\n30 READ b:PRINT ;b\n40 END\n100 DATA missing(1/0\n",
        "output": "26:100:No such variable\r\n"
    }
];
