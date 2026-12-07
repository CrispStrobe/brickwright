// SPDX-License-Identifier: BSD-3-Clause
// Fixed sources and outputs independently observed on pinned native and WASM
// BBCSDL. Unsafe reference cases belong only to deliberate runtime refusals;
// they are not interpreted as successful parity fixtures.
export const bindingStructCases = [
    {
        "name": "nested-local-restores-data-without-error-handlers",
        "source": "DIM a{0%,1$}\na.0%=99:a.1$=\"outer\"\nPROCfirst\nPRINT ;a.0%;\":\";a.1$\nEND\nDEF PROCfirst\nLOCAL a{}\nDIM a{0%,1$}\na.0%=7:a.1$=\"first\"\nPROCsecond\nPRINT ;a.0%;\":\";a.1$\nENDPROC\nDEF PROCsecond\nLOCAL a{}\nDIM a{0%,1$}\na.0%=9:a.1$=\"second\"\nPRINT ;a.0%;\":\";a.1$\nENDPROC\n",
        "output": "9:second\r\n7:first\r\n99:outer\r\n"
    },
    {
        "name": "private-retains-values-and-restores-caller",
        "source": "DIM a{0%,1$}\na.0%=99:a.1$=\"outer\"\nPROCprivate(1):PROCprivate(0)\nPRINT ;a.0%;\":\";a.1$\nEND\nDEF PROCprivate(first%)\nPRIVATE a{}\nIF first% THEN DIM a{0%,1$}:a.0%=5:a.1$=\"v\"\na.0%+=1:a.1$+=\"!\"\nPRINT ;a.0%;\":\";a.1$\nENDPROC\n",
        "output": "6:v!\r\n7:v!!\r\n99:outer\r\n"
    },
    {
        "name": "private-null-stays-catchable-and-restores-dimensioned-local",
        "source": "DIM a{0%}\na.0%=99\nPROCouter\nPRINT ;a.0%\nEND\nDEF PROCouter\nLOCAL a{}\nDIM a{0%}\na.0%=7\nPROCprivate\nPRINT ;a.0%\nENDPROC\nDEF PROCprivate\nPRIVATE a{}\nON ERROR LOCAL PRINT ;ERR;\":\";REPORT$:ENDPROC\nPRINT a.0%\nENDPROC\n",
        "output": "26:No such variable\r\n7\r\n99\r\n"
    },
    {
        "name": "parameter-and-local-aliases-restore-without-error-handlers",
        "source": "DIM a{0%,1$},p{0%,1$}\na.0%=7:a.1$=\"actual\":p.0%=11:p.1$=\"caller\"\nPROCuse(a{})\nPRINT ;a.0%;\":\";a.1$;\":\";p.0%;\":\";p.1$\nEND\nDEF PROCuse(p{})\np.0%+=1:p.1$+=\"!\"\nLOCAL p{}\nDIM p{0%,1$}\np.0%=9:p.1$=\"local\"\nPRINT ;p.0%;\":\";p.1$\nENDPROC\n",
        "output": "9:local\r\n8:actual!:11:caller\r\n"
    },
    {
        "name": "returned-local-restores-absent-global",
        "source": "PROCsetup\nON ERROR PRINT ;ERR;\":\";REPORT$:END\nPRINT a.0%\nEND\nDEF PROCsetup\nLOCAL a{}\nDIM a{0%}\na.0%=7\nENDPROC\n",
        "output": "26:No such variable\r\n"
    },
    {
        "name": "direct-local-null-prototype-preserves-bad-dim",
        "source": "10 PROCtest\n20 END\n30 DEF PROCtest\n40 LOCAL p{}\n50 ON ERROR LOCAL PRINT ;ERR;\":\";ERL;\":\";REPORT$:ENDPROC\n90 DIM a{0{}=p{}}\n100 ENDPROC\n",
        "output": "10:90:Bad DIM statement\r\n"
    },
    {
        "name": "private-null-repeated-entry-preserves-caller",
        "source": "DIM a{0%}\na.0%=99\nPROCprivate:PROCprivate\nPRINT ;a.0%\nEND\nDEF PROCprivate\nPRIVATE a{}\nON ERROR LOCAL PRINT ;ERR;\":\";REPORT$:ENDPROC\nPRINT a.0%\nENDPROC\n",
        "output": "26:No such variable\r\n26:No such variable\r\n99\r\n"
    },
    {
        "name": "active LOCAL null direct prototype: DIM a{}=p{}",
        "source": "10 PROCtest\n20 END\n30 DEF PROCtest\n40 LOCAL p{}\n50 ON ERROR LOCAL PRINT ;ERR;\":\";ERL;\":\";REPORT$:ENDPROC\n90 DIM a{}=p{}\n100 ENDPROC\n",
        "output": "10:90:Bad DIM statement\r\n"
    },
    {
        "name": "active LOCAL null direct prototype: DIM a{(1)}=p{}",
        "source": "10 PROCtest\n20 END\n30 DEF PROCtest\n40 LOCAL p{}\n50 ON ERROR LOCAL PRINT ;ERR;\":\";ERL;\":\";REPORT$:ENDPROC\n90 DIM a{(1)}=p{}\n100 ENDPROC\n",
        "output": "10:90:Bad DIM statement\r\n"
    },
    {
        "name": "caught-local-error-restores-caller-after-discard",
        "source": "DIM a{0%,1$}\na.0%=99:a.1$=\"outer\"\nPROCtry\nPRINT ;a.0%;\":\";a.1$\nEND\nDEF PROCtry\nLOCAL a{}\nON ERROR LOCAL PRINT ;ERR;\":\";REPORT$:ENDPROC\nDIM a{0%,1$}\na.0%=7:a.1$=\"inner\"\nERROR 99,\"fail\"\nENDPROC\n",
        "output": "99:fail\r\n99:outer\r\n"
    }
];

// An active undimensioned LOCAL value has an unqualified reference lifetime.
// The compiler must stop before a handler or callee can treat it as valid.
export const bindingStructRefusals = [
    {
        "name": "callee-allocated LOCAL structure expires on return",
        "source": "PROCouter\nEND\nDEF PROCouter\nLOCAL a{}\nPROCdimension\nPRINT ;a.0%\nENDPROC\nDEF PROCdimension\nDIM a{0%}\na.0%=7\nENDPROC\n",
        "output": "",
        "line": 6
    },
    {
        "name": "local-null-marker-restored-after-parameter-alias",
        "source": "DIM a{0%}\na.0%=7\nPROCouter\nEND\nDEF PROCouter\nLOCAL p{}\nON ERROR LOCAL PRINT \"caught\":ENDPROC\nPROCbind(a{})\nPRINT p.0%\nENDPROC\nDEF PROCbind(p{})\nPRINT ;p.0%\nENDPROC\n",
        "output": "7\r\n",
        "line": 9
    },
    {
        "name": "local-null-marker-restored-after-private-null",
        "source": "PROCouter\nEND\nDEF PROCouter\nLOCAL a{}\nON ERROR LOCAL PRINT \"caught\":ENDPROC\nPROCprivate\nPRINT a.0%\nENDPROC\nDEF PROCprivate\nPRIVATE a{}\nON ERROR LOCAL PRINT ;ERR;\":\";REPORT$:ENDPROC\nPRINT a.0%\nENDPROC\n",
        "output": "26:No such variable\r\n",
        "line": 7
    },
    {
        "name": "local-null-marker-restored-after-inner-local-dimension",
        "source": "PROCouter\nEND\nDEF PROCouter\nLOCAL a{}\nON ERROR LOCAL PRINT \"caught\":ENDPROC\nPROCinner\nPRINT a.0%\nENDPROC\nDEF PROCinner\nLOCAL a{}\nDIM a{0%}\na.0%=9\nPRINT ;a.0%\nENDPROC\n",
        "output": "9\r\n",
        "line": 7
    },
    {
        "name": "local-null-actual-refuses-before-callee",
        "source": "PROCouter\nEND\nDEF PROCouter\nLOCAL p{}\nON ERROR LOCAL PRINT \"caught\":ENDPROC\nPROCuse(p{})\nENDPROC\nDEF PROCuse(p{})\nPRINT \"callee\"\nENDPROC\n",
        "output": "",
        "line": 6
    },
    {
        "name": "local-null-nested-prototype-refuses-before-traversal",
        "source": "PROCouter\nEND\nDEF PROCouter\nLOCAL p{}\nON ERROR LOCAL PRINT \"caught\":ENDPROC\nDIM a{0{}=p.0{}}\nENDPROC\n",
        "output": "",
        "line": 6
    },
    {
        "name": "active LOCAL null direct access bypasses ON ERROR with an explicit refusal",
        "source": "10 PROCtest\n20 END\n30 DEF PROCtest\n40 LOCAL a{}\n50 ON ERROR LOCAL PRINT ;ERR;\":\";ERL;\":\";REPORT$:ENDPROC\n90 PRINT a.0%\n100 ENDPROC\n",
        "output": "",
        "line": 6
    }
];
