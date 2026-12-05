// SPDX-License-Identifier: BSD-3-Clause
// Original fixed anchors, observed on pinned native BBCSDL before implementation.
// Numeric member names are addressable values; these fixtures do not use raw layout.
export const numericStructCases = [
    {
        "name": "numeric palette array is addressable and zero-initialized",
        "source": "DIM pal{0%(15)}\npal.0%(5)=17\nPRINT ;pal.0%(0);\":\";pal.0%(5);\":\";pal.0%(15)\n",
        "output": "0:17:0\r\n"
    },
    {
        "name": "digit-leading scalar and string member names retain literal spelling",
        "source": "DIM a{1abc%,0009$,12}\na.1abc%=7:a.0009$=\"s\":a.12=8\nPRINT ;a.1abc%;\":\";a.0009$;\":\";a.12\n",
        "output": "7:s:8\r\n"
    },
    {
        "name": "duplicate numeric member names remain usable",
        "source": "DIM a{0%,0%,last%}\na.0%=7:a.last%=9\nPRINT ;a.0%;\":\";a.last%\n",
        "output": "7:9\r\n"
    },
    {
        "name": "nested numeric members and numeric array members compose",
        "source": "DIM a{0{1%,2$(1)},3%(2)}\na.0.1%=7:a.0.2$(1)=\"s\":a.3%(2)=9\nPRINT ;a.0.1%;\":\";a.0.2$(1);\":\";a.3%(2)\n",
        "output": "7:s:9\r\n"
    },
    {
        "name": "structure arrays expose numeric scalar and string-array members",
        "source": "DIM a{(1) 0%,1$(1)}\na{(1)}.0%=7:a{(1)}.1$(0)=\"s\"\nPRINT ;a{(0)}.0%;\":\";a{(1)}.0%;\":\";a{(1)}.1$(0)\n",
        "output": "0:7:s\r\n"
    },
    {
        "name": "numeric structure copy preserves independent string values",
        "source": "DIM a{0%,1$},b{0%,1$}\na.0%=5:a.1$=\"v\":b{}=a{}:b.1$+=\"!\"\nPRINT ;a.0%;\":\";a.1$;\":\";b.0%;\":\";b.1$\n",
        "output": "5:v:5:v!\r\n"
    },
    {
        "name": "repeated numeric structure DIM retains scalar and string-array values",
        "source": "DIM a{0%,1$(1)}\na.0%=5:a.1$(1)=\"v\":DIM a{0%,1$(1)}\nPRINT ;a.0%;\":\";a.1$(1)\n",
        "output": "5:v\r\n"
    },
    {
        "name": "numeric prototype DIM zero-initializes and explicit copy transfers values",
        "source": "DIM p{0%,1$}\np.0%=5:p.1$=\"v\":DIM a{}=p{}\nPRINT ;a.0%;\":\";a.1$\na{}=p{}\nPRINT ;a.0%;\":\";a.1$\n",
        "output": "0:\r\n5:v\r\n"
    },
    {
        "name": "numeric structure reference parameters mutate caller values",
        "source": "DIM a{0%,1$}\na.0%=5:a.1$=\"v\":PROCchange(a{})\nPRINT ;a.0%;\":\";a.1$\nEND\nDEF PROCchange(p{})\np.0%+=2:p.1$+=\"!\"\nENDPROC\n",
        "output": "7:v!\r\n"
    },
    {
        "name": "numeric LOCAL structure bindings restore caller values",
        "source": "DIM a{0%,1$}\na.0%=5:a.1$=\"v\":PROCtest\nPRINT ;a.0%;\":\";a.1$\nEND\nDEF PROCtest\nLOCAL a{}\nDIM a{0%,1$}\nPRINT ;a.0%;\":\";a.1$\na.0%=9:a.1$=\"local\"\nENDPROC\n",
        "output": "0:\r\n5:v\r\n"
    },
    {
        "name": "leading zeros distinguish numeric member names",
        "source": "DIM a{0%,00%,01%,1%}\na.0%=1:a.00%=2:a.01%=3:a.1%=4\nPRINT ;a.0%;\":\";a.00%;\":\";a.01%;\":\";a.1%\n",
        "output": "1:2:3:4\r\n"
    },
    {
        "name": "exponent-looking member names are names and remain case-sensitive",
        "source": "DIM a{1E2,100,1e2}\na.1E2=1:a.100=2:a.1e2=3\nPRINT ;a.1E2;\":\";a.100;\":\";a.1e2\n",
        "output": "1:2:3\r\n"
    },
    {
        "name": "numeric members do not change decimal and exponent expressions",
        "source": "DIM a{0(1+2),1%(3)}\na.0(1)=.25:a.1%(2)=1E2\nPRINT ;a.0(1);\":\";a.1%(2);\":\";.5;\":\";0.25;\":\";1E2\n",
        "output": "0.25:100:0.5:0.25:100\r\n"
    },
    {
        "name": "numeric nested structure prototypes preserve member lookup",
        "source": "DIM p{0%,1$},a{0{}=p{}}\na.0.0%=7:a.0.1$=\"v\"\nPRINT ;a.0.0%;\":\";a.0.1$\n",
        "output": "7:v\r\n"
    },
    {
        "name": "numeric member-array negative bounds preserve Bad DIM and error line",
        "source": "ON ERROR PRINT ;ERR;\":\";ERL:END\nDIM a{0%(-1)}\nPRINT \"bad\"\n",
        "output": "10:2\r\n"
    },
    {
        "name": "numeric member-array invalid indices preserve Bad subscript and error line",
        "source": "DIM a{0%(1)}\nON ERROR PRINT ;ERR;\":\";ERL:END\nPRINT a.0%(2)\n",
        "output": "15:3\r\n"
    },
    {
        "name": "absent numeric members preserve No such variable and error line",
        "source": "DIM a{0%}\nON ERROR PRINT ;ERR;\":\";ERL:END\nPRINT a.1%\n",
        "output": "26:3\r\n"
    },
    {
        "name": "renamed numeric member layouts reject repeated DIM",
        "source": "DIM a{0%}\na.0%=7\nON ERROR PRINT ;ERR;\":\";ERL:END\nDIM a{1%}\nPRINT a.0%\n",
        "output": "10:4\r\n"
    },
    {
        "name": "paired continued DIM permits a new numeric field after the comma",
        "source": "DIM a{0%, \\\n\\ 1$(1)}\na.0%=7:a.1$(1)=\"v\"\nPRINT ;a.0%;\":\";a.1$(1)\n",
        "output": "7:v\r\n"
    },
    {
        "name": "DATA READ destinations include numeric member names",
        "source": "DIM a{0%,1$}\nREAD a.0%,a.1$\nPRINT ;a.0%;\":\";a.1$\nEND\nDATA 7,\"v\"\n",
        "output": "7:v\r\n"
    }
];

export const numericStructNativeCases = [
    {
        "name": "numeric members retain byte int32 int64 default float double and string suffixes",
        "source": "DIM a{0&,1%,2%%,3,4#,5$}\na.0&=257:a.1%=5:a.2%%=123:a.3=1.5:a.4#=2.5:a.5$=\"yes\"\nPRINT ;a.0&;\":\";a.1%;\":\";a.2%%;\":\";a.3;\":\";a.4#;\":\";a.5$\n",
        "output": "1:5:123:1.5:2.5:yes\r\n"
    }
];

// Lexical anchors include ordinary scalars, so they are separate from the
// structure-only target-refusal matrix above. Exact original sources retained.
export const numericStructLexicalCases = [
    {
        "name": "decimal after typed value 0",
        "source": "x%=5:PRINT x%.5\n",
        "output": "         5       0.5\r\n"
    },
    {
        "name": "decimal after typed value 2",
        "source": "x#=5:PRINT x#.5\n",
        "output": "         5       0.5\r\n"
    },
    {
        "name": "decimal after typed value 3",
        "source": "x&=5:PRINT x&.5\n",
        "output": "         5       0.5\r\n"
    },
    {
        "name": "decimal after typed value 4",
        "source": "x$=\"v\":PRINT x$.5\n",
        "output": "v       0.5\r\n"
    },
    {
        "name": "decimal after typed value 5",
        "source": "DIM a{x%}\na.x%=5:PRINT a.x%.5\n",
        "output": "         5       0.5\r\n"
    },
    {
        "name": "decimal after typed value 6",
        "source": "DIM a{0%}\na.0%=5:PRINT a.0%.5\n",
        "output": "         5       0.5\r\n"
    },
    {
        "name": "numeric name and decimal boundary 0",
        "source": "DIM a{0&,1%}\nPRINT a.0&.5\n",
        "output": "         0       0.5\r\n"
    },
    {
        "name": "numeric name and decimal boundary 1",
        "source": "DIM a{0$,1%}\nPRINT a.0$.5\n",
        "output": "       0.5\r\n"
    },
    {
        "name": "numeric name and decimal boundary 2",
        "source": "DIM a{0%(1)}\nPRINT a.0%(0).5\n",
        "output": "         0       0.5\r\n"
    },
    {
        "name": "numeric name and decimal boundary 3",
        "source": "DIM a{0E}\na.0E=7:PRINT a.0E+2\n",
        "output": "         9\r\n"
    },
    {
        "name": "numeric name and decimal boundary 4",
        "source": "DIM a{0INSTR}\na.0INSTR=7:PRINT a.0INSTR\n",
        "output": "         7\r\n"
    },
    {
        "name": "numeric name and decimal boundary 7",
        "source": "DIM a{0(1E2)}\nPRINT a.0(99)\n",
        "output": "         0\r\n"
    },
    {
        "name": "numeric name and decimal boundary 9",
        "source": "DIM a{0%}\na.0%=1:PRINT .5\n",
        "output": "       0.5\r\n"
    },
    {
        "name": "numeric name and decimal boundary 10",
        "source": "DIM a{0%}\na.0%=1:PRINT a.0% .5\n",
        "output": "         1       0.5\r\n"
    },
    {
        "name": "valid structure spacing 4",
        "source": "DIM a{(1) 0%}\nPRINT ;a{( 1 )}.0%\n",
        "output": "0\r\n"
    },
    {
        "name": "valid structure spacing 6",
        "source": "DIM p{x%},a{0{ }=p{}}\nPRINT ;a.0.x%\n",
        "output": "0\r\n"
    },
    {
        "name": "valid structure spacing 7",
        "source": "DIM p{x%},a{0{} =p{}}\nPRINT ;a.0.x%\n",
        "output": "0\r\n"
    },
    {
        "name": "valid structure spacing 8",
        "source": "DIM p{x%},a{0{}= p{}}\nPRINT ;a.0.x%\n",
        "output": "0\r\n"
    },
    {
        "name": "valid structure spacing 9",
        "source": "DIM a{0{ x% }}\nPRINT ;a.0.x%\n",
        "output": "0\r\n"
    },
    {
        "name": "string READ preserves literal numeric member text",
        "source": "DIM a{0%}\na.0%=7\nREAD x$\nPRINT x$\nEND\nDATA a.0%\n",
        "output": "a.0%\r\n"
    },
    {
        "name": "quoted structure-looking DATA permits mixed reads",
        "source": "DIM a{0%}\na.0%=7\nREAD x$\nREAD n%\nPRINT x$;\":\";n%\nEND\nDATA \"a.0%\",1\n",
        "output": "a.0%:1\r\n"
    }
];

export const numericStructLexicalNativeCases = [
    {
        "name": "decimal after int64 scalar",
        "source": "x%%=5:PRINT x%%.5\n",
        "output": "         5       0.5\r\n"
    }
];

export const numericDataStructRefusals = [
    {
        "name": "numeric DATA structure expression 0",
        "source": "DIM a{0%}\na.0%=7\nON ERROR PRINT ;ERR;\":\";REPORT$:END\nREAD x%\nPRINT ;x%\nEND\nDATA a.0%\n",
        "output": "7\r\n"
    },
    {
        "name": "numeric DATA structure expression 1",
        "source": "DIM a{x%}\na.x%=7\nON ERROR PRINT ;ERR;\":\";REPORT$:END\nREAD x%\nPRINT ;x%\nEND\nDATA a.x%\n",
        "output": "7\r\n"
    },
    {
        "name": "numeric DATA structure expression 3",
        "source": "DIM a{0}\na.0=7\nON ERROR PRINT ;ERR;\":\";REPORT$:END\nREAD x\nPRINT ;x\nEND\nDATA a.0\n",
        "output": "7\r\n"
    },
    {
        "name": "unquoted structure-looking DATA refuses mixed reads",
        "source": "DIM a{0%}\na.0%=7\nREAD x$\nREAD n%\nPRINT x$;\":\";n%\nEND\nDATA a.0%,1\n",
        "output": "a.0%:1\r\n"
    }
];
