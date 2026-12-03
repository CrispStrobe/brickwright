// SPDX-License-Identifier: BSD-3-Clause
// Full ERR/ERL/REPORT$ anchors independently observed on both pinned
// interpreters. The first eight sources preserve the original #65 review
// counterexamples byte for byte; the existing cursor-only cases remain intact.
// SQR of negative zero keeps each numeric profile's observed printed sign.
export const errorIdentityCases = [
    {
        "id": "sqrt-argument-continuation",
        "name": "error identity: sqrt-argument-continuation",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 x=SQR(\\\n70 \\-1)\n100 END\n",
        "output": "21:70:Negative root\r\n"
    },
    {
        "id": "sqrt-closing-continuation",
        "name": "error identity: sqrt-closing-continuation",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 x=SQR(-1\\\n70 \\)\n100 END\n",
        "output": "21:70:Negative root\r\n"
    },
    {
        "id": "sqrt-complete-before-continuation",
        "name": "error identity: sqrt-complete-before-continuation",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 x=SQR(-1)\\\n70 \\+1\n100 END\n",
        "output": "21:20:Negative root\r\n"
    },
    {
        "id": "continued-dim-negative-bound",
        "name": "error identity: continued-dim-negative-bound",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a%(\\\n70 \\-1)\n100 END\n",
        "output": "10:70:Bad DIM statement\r\n"
    },
    {
        "id": "array-initializer-comma-before-continuation",
        "name": "error identity: array-initializer-comma-before-continuation",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n15 DIM a%(0)\n20 a%()=1,\\\n70 \\2\n100 END\n",
        "output": "16:20:Syntax error\r\n"
    },
    {
        "id": "array-initializer-comma-after-continuation",
        "name": "error identity: array-initializer-comma-after-continuation",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n15 DIM a%(0)\n20 a%()=1\\\n70 \\,2\n100 END\n",
        "output": "16:70:Syntax error\r\n"
    },
    {
        "id": "array-query-axis-later-record",
        "name": "error identity: array-query-axis-later-record",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n15 DIM a%(1)\n20 x%=DIM(a%(),\\\n70 \\2)\n100 END\n",
        "output": "15:70:Bad subscript\r\n"
    },
    {
        "id": "array-query-closing-record",
        "name": "error identity: array-query-closing-record",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n15 DIM a%(1)\n20 x%=DIM(a%(),2\\\n70 \\)\n100 END\n",
        "output": "15:70:Bad subscript\r\n"
    },
    {
        "id": "sqrt-side-effect",
        "name": "error identity: sqrt-side-effect",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 x=SQR(FNarg)\n100 END\n200 DEF FNarg\n210 PRINT \"arg\"\n220 =-1\n",
        "output": "arg\r\n21:20:Negative root\r\n"
    },
    {
        "id": "sqrt-negative-zero",
        "name": "error identity: sqrt-negative-zero",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 PRINT ;SQR(-0.0);\":\";SQR(0);\":\";SQR(9)\n100 END\n",
        "output": "0:0:3\r\n",
        "binary64Output": "-0:0:3\r\n"
    },
    {
        "id": "sqrt-string",
        "name": "error identity: sqrt-string",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 x=SQR(\"bad\")\n100 END\n",
        "output": "6:20:Type mismatch\r\n"
    },
    {
        "id": "sqrt-owned-string",
        "name": "error identity: sqrt-owned-string",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 x=SQR(STRING$(32,\"x\"))\n100 END\n",
        "output": "6:20:Type mismatch\r\n"
    },
    {
        "id": "dim-first-bound",
        "name": "error identity: dim-first-bound",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a%(-1,FNside)\n100 END\n200 DEF FNside\n210 PRINT \"unexpected\"\n220 =1\n",
        "output": "10:20:Bad DIM statement\r\n"
    },
    {
        "id": "dim-second-bound",
        "name": "error identity: dim-second-bound",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a%(FNside,-1)\n100 END\n200 DEF FNside\n210 PRINT \"first\"\n220 =1\n",
        "output": "first\r\n10:20:Bad DIM statement\r\n"
    },
    {
        "id": "dim-existing-negative",
        "name": "error identity: dim-existing-negative",
        "source": "10 DIM a%(1):a%(0)=17\n15 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$;\":\";a%(0):END\n20 DIM a%(-1)\n100 END\n",
        "output": "10:20:Bad DIM statement:17\r\n"
    },
    {
        "id": "dim-fraction-negative",
        "name": "error identity: dim-fraction-negative",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n20 DIM a%(-0.5):PRINT ;DIM(a%(),1)\n100 END\n",
        "output": "0\r\n"
    },
    {
        "id": "initializer-partial-numeric",
        "name": "error identity: initializer-partial-numeric",
        "source": "10 DIM a%(0):a%(0)=17\n15 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$;\":\";a%(0):END\n20 a%()=4,FNside\n100 END\n200 DEF FNside\n210 PRINT \"unexpected\"\n220 =9\n",
        "output": "16:20:Syntax error:4\r\n"
    },
    {
        "id": "initializer-type-before-excess",
        "name": "error identity: initializer-type-before-excess",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n15 DIM a%(0)\n20 a%()=\"bad\",1\n100 END\n",
        "output": "6:20:Type mismatch\r\n"
    },
    {
        "id": "initializer-expr-excess",
        "name": "error identity: initializer-expr-excess",
        "source": "10 DIM a%(0):a%(0)=17\n15 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$;\":\";a%(0):END\n20 a%()=a%()+3,FNside\n100 END\n200 DEF FNside\n210 PRINT \"unexpected\"\n220 =9\n",
        "output": "16:20:Syntax error:20\r\n"
    },
    {
        "id": "query-zero",
        "name": "error identity: query-zero",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n15 DIM a%(1)\n20 x=DIM(a%(),0)\n100 END\n",
        "output": "15:20:Bad subscript\r\n"
    },
    {
        "id": "query-negative",
        "name": "error identity: query-negative",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n15 DIM a%(1)\n20 x=DIM(a%(),-1)\n100 END\n",
        "output": "15:20:Bad subscript\r\n"
    },
    {
        "id": "query-fraction",
        "name": "error identity: query-fraction",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n15 DIM a%(1)\n20 PRINT ;DIM(a%(),1.9)\n100 END\n",
        "output": "1\r\n"
    },
    {
        "id": "query-axis-side-effect",
        "name": "error identity: query-axis-side-effect",
        "source": "10 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n15 DIM a%(1)\n20 x=DIM(a%(),FNside)\n100 END\n200 DEF FNside\n210 PRINT \"axis\"\n220 =2\n",
        "output": "axis\r\n15:20:Bad subscript\r\n"
    }
];
