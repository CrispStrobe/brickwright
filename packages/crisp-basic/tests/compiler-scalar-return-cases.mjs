// SPDX-License-Identifier: BSD-3-Clause
// The first source is the unchanged review counterexample. Remaining overflow
// anchors use the exact integer 4294967296 so they require the same checked
// conversion across targets; the original 1E100 probes remain in evidence.
export const scalarReturnCases = [
    {
        "name": "RETURN copyback preserves the original repeated failure",
        "source": "FOR i%=1 TO 25\nPROCattempt\nNEXT\nPRINT \"done\"\nEND\nDEF PROCattempt\nLOCAL a$,n%\na$=\"caller\":n%=1\nON ERROR LOCAL ENDPROC\nPROCtake(a$,n%)\nENDPROC\nDEF PROCtake(RETURN p$,RETURN q)\np$=STRING$(128,\"result\"):q=1E100\nENDPROC\n",
        "output": "done\r\n",
        "allocationProbe": true,
        "allocationIterations": 25
    },
    {
        "name": "RETURN return copyback failure residual",
        "source": "FOR i%=1 TO 25\nPROCattempt\nNEXT\nPRINT \"done\"\nEND\nDEF PROCattempt\nLOCAL a$,n%\na$=\"caller\":n%=1\nON ERROR LOCAL ENDPROC\nPROCtake(a$,n%)\nENDPROC\nDEF PROCtake(RETURN p$,RETURN q)\np$=STRING$(128,\"result\"):q=4294967296\nENDPROC\n",
        "output": "done\r\n",
        "allocationProbe": true,
        "allocationIterations": 25
    },
    {
        "name": "RETURN return array copyback before later conversion",
        "source": "FOR i%=1 TO 25\nPROCattempt\nNEXT\nPRINT \"done\"\nEND\nDEF PROCattempt\nLOCAL a$(),n%\nDIM a$(0)\na$(0)=\"caller\":n%=1\nON ERROR LOCAL ENDPROC\nPROCtake(a$(),n%)\nENDPROC\nDEF PROCtake(RETURN p$(),RETURN q)\np$(0)=STRING$(128,\"result\"):q=4294967296\nENDPROC\n",
        "output": "done\r\n",
        "allocationProbe": true,
        "allocationIterations": 25
    },
    {
        "name": "RETURN function string result before copyback error",
        "source": "FOR i%=1 TO 25\nPROCattempt\nNEXT\nPRINT \"done\"\nEND\nDEF PROCattempt\nLOCAL n%\nn%=1\nON ERROR LOCAL ENDPROC\ns$=FNtake$(n%)\nENDPROC\nDEF FNtake$(RETURN q)\nq=4294967296\n=STRING$(128,\"fn-result\")\n",
        "output": "done\r\n",
        "allocationProbe": true,
        "allocationIterations": 25
    },
    {
        "name": "RETURN completed reverse string copyback before failure",
        "source": "FOR i%=1 TO 25\nPROCattempt\nNEXT\nPRINT \"done\"\nEND\nDEF PROCattempt\nLOCAL a$,n%\na$=\"caller\":n%=1\nON ERROR LOCAL ENDPROC\nPROCtake(n%,a$)\nENDPROC\nDEF PROCtake(RETURN q,RETURN p$)\np$=STRING$(128,\"result\"):q=4294967296\nENDPROC\n",
        "output": "done\r\n",
        "allocationProbe": true,
        "allocationIterations": 25
    },
    {
        "name": "RETURN copyback errors bypass the callee LOCAL handler",
        "source": "a$=\"caller\":n%=1\nON ERROR PRINT REPORT$:END\nPROCtake(a$,n%)\nPRINT a$;\":\";n%\nEND\nDEF PROCtake(RETURN p$,RETURN q)\nON ERROR LOCAL q=2:ENDPROC\np$=\"result\":q=4294967296\nENDPROC\n",
        "output": "Number too big\r\n"
    },
    {
        "name": "FN result copyback errors bypass the callee LOCAL handler",
        "source": "n%=1\nON ERROR PRINT REPORT$:END\ns$=FNtake$(n%)\nPRINT s$;\":\";n%\nEND\nDEF FNtake$(RETURN q)\nON ERROR LOCAL q=2:=\"handled\"\nq=4294967296\n=\"abandoned\"\n",
        "output": "Number too big\r\n"
    },
    {
        "name": "RETURN copyback error partial state",
        "source": "a$=\"caller\":n%=1:p$=\"formal\":q=3\nON ERROR PRINT ;ERR;\":\";a$;\":\";n%;\":\";p$;\":\";q:END\nPROCtake(n%,a$)\nEND\nDEF PROCtake(RETURN q,RETURN p$)\np$=\"written\":q=4294967296\nENDPROC\n",
        "output": "20:written:1:written:4.2949673E9\r\n"
    },
    {
        "name": "RETURN nested function result before inner copyback error",
        "source": "FOR i%=1 TO 25\nPROCattempt\nNEXT\nPRINT \"done\"\nEND\nDEF PROCattempt\nLOCAL n%\nn%=1\nON ERROR LOCAL ENDPROC\nPROCtake(STRING$(128,\"outer\"),FNfail$(n%))\nENDPROC\nDEF FNfail$(RETURN q)\nq=4294967296\n=STRING$(128,\"inner\")\nDEF PROCtake(p$,t$)\nENDPROC\n",
        "output": "done\r\n",
        "allocationProbe": true,
        "allocationIterations": 25
    },
    {
        "name": "RETURN copyback does not execute the departed callee rethrow handler",
        "source": "FOR i%=1 TO 25\nPROCattempt\nNEXT\nPRINT \"done\"\nEND\nDEF PROCattempt\nLOCAL n%\nn%=1\nON ERROR LOCAL ENDPROC\ns$=FNtake$(n%)\nENDPROC\nDEF FNtake$(RETURN q)\nON ERROR LOCAL RESTORE ERROR:ERROR 77,\"copyback\"\nq=4294967296\n=STRING$(128,\"result\")\n",
        "output": "done\r\n",
        "allocationProbe": true,
        "allocationIterations": 25
    },
    {
        "name": "RETURN handler state no copyback",
        "source": "a$=\"actual\":n%=1:p$=\"formal\":q=3:l$=\"outer\"\nON ERROR PRINT ;ERR;\":\";a$;\":\";n%;\":\";p$;\":\";q;\":\";l$:END\nPROCtake(a$,n%)\nEND\nDEF PROCtake(RETURN p$,RETURN q)\np$=\"result\":q=4294967296\nENDPROC\n",
        "output": "20:actual:1:result:4.2949673E9:outer\r\n"
    },
    {
        "name": "RETURN handler state body local and handler",
        "source": "a$=\"actual\":n%=1:p$=\"formal\":q=3:l$=\"outer\"\nON ERROR PRINT ;ERR;\":\";a$;\":\";n%;\":\";p$;\":\";q;\":\";l$:END\nPROCtake(a$,n%)\nEND\nDEF PROCtake(RETURN p$,RETURN q)\nLOCAL l$\nl$=\"inside\"\nON ERROR LOCAL PRINT \"wrong-local\":ENDPROC\np$=\"result\":q=4294967296\nENDPROC\n",
        "output": "20:actual:1:result:4.2949673E9:outer\r\n"
    },
    {
        "name": "RETURN handler state partial copyback",
        "source": "a$=\"actual\":n%=1:p$=\"formal\":q=3:l$=\"outer\"\nON ERROR PRINT ;ERR;\":\";a$;\":\";n%;\":\";p$;\":\";q;\":\";l$:END\nPROCtake(n%,a$)\nEND\nDEF PROCtake(RETURN q,RETURN p$)\nLOCAL l$\nl$=\"inside\"\nON ERROR LOCAL PRINT \"wrong-local\":ENDPROC\np$=\"result\":q=4294967296\nENDPROC\n",
        "output": "20:result:1:result:4.2949673E9:outer\r\n"
    },
    {
        "name": "RETURN handler state function result",
        "source": "a$=\"actual\":n%=1:p$=\"formal\":q=3:l$=\"outer\"\nON ERROR PRINT ;ERR;\":\";a$;\":\";n%;\":\";p$;\":\";q;\":\";l$:END\ns$=FNtake$(a$,n%)\nEND\nDEF FNtake$(RETURN p$,RETURN q)\nLOCAL l$\nl$=\"inside\"\nON ERROR LOCAL PRINT \"wrong-local\":=\"wrong\"\np$=\"result\":q=4294967296\n=\"abandoned\"\n",
        "output": "20:actual:1:result:4.2949673E9:outer\r\n"
    },
    {
        "name": "FN result expression keeps its LOCAL handler",
        "source": "n%=1\nON ERROR PRINT \"outer:\";REPORT$:END\ns$=FNtake$(n%)\nPRINT s$;\":\";n%\nEND\nDEF FNtake$(RETURN q)\nON ERROR LOCAL q=2:=\"handled\"\n=FNbad$\nDEF FNbad$\nERROR 99,\"expression\"\n=\"\"\n",
        "output": "handled:2\r\n"
    },
    {
        "name": "FN result expression keeps its LOCAL handler and body scope",
        "source": "a$=\"actual\":n%=1:p$=\"formal\":q=3:l$=\"outer\"\nON ERROR PRINT \"outer:\";REPORT$:END\ns$=FNtake$(a$,n%)\nPRINT s$;\":\";a$;\":\";n%;\":\";p$;\":\";q;\":\";l$\nEND\nDEF FNtake$(RETURN p$,RETURN q)\nLOCAL l$\nl$=\"inside\"\nON ERROR LOCAL p$=\"handled\":q=2:=p$\n=FNbad$\nDEF FNbad$\nERROR 99,\"expression\"\n=\"\"\n",
        "output": "handled:handled:2:formal:3:outer\r\n"
    },
    {
        "name": "FN result and RETURN string may share the same allocation",
        "source": "a$=\"caller\":p$=\"formal\"\nON ERROR PRINT REPORT$:END\nb$=FNtake$(a$)\nPRINT a$;\":\";b$;\":\";p$\nEND\nDEF FNtake$(RETURN p$)\np$+=\"!\"\n=p$\n",
        "output": "caller!:caller!:formal\r\n"
    }
];
