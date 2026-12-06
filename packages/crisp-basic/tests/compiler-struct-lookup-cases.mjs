// SPDX-License-Identifier: BSD-3-Clause
// Original fixed sources observed on pinned native and WASM BBCSDL.
// Keep exact ERR/ERL/REPORT$ output and member-shape evaluation order.
// Active LOCAL-null crash cases are excluded from these shared oracle anchors.
export const lookupStructCases = [
    {
        "name": "missing-named-%-read",
        "source": "10 DIM a{x%}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.y%\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-named-$-read",
        "source": "10 DIM a{x%}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.y$\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-named-%-write",
        "source": "10 DIM a{x%}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 a.y%=7\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-named-$-write",
        "source": "10 DIM a{x%}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 a.y$=\"v\"\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-named-%-data",
        "source": "10 DIM a{x%}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 READ a.y%\n100 END\n110 DATA 7\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-named-$-data",
        "source": "10 DIM a{x%}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 READ a.y$\n100 END\n110 DATA 7\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-x-nested-leaf",
        "source": "10 DIM a{x{present%}}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.x.missing%\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-x-nested-root",
        "source": "10 DIM a{x{present%}}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.y.missing%\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-x-array",
        "source": "10 DIM a{x%(1)}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.y%(0)\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-x-array-with-side-effect",
        "source": "10 DIM a{x%(1)}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.y%(FNside)\n100 END\n120 DEF FNside\n130 PRINT \"side\"\n140 =0\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-x-entire-struct",
        "source": "10 REM no structure declaration\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.x%\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "primitive-untyped-x-as-nested",
        "source": "10 DIM a{x}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.x.x%\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "array-x-as-scalar",
        "source": "10 DIM a{x%(1)}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.x%\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "scalar-x-as-array",
        "source": "10 DIM a{x%}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.x%(0)\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-numeric-%-read",
        "source": "10 DIM a{0%}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.1%\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-numeric-$-read",
        "source": "10 DIM a{0%}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.1$\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-numeric-%-write",
        "source": "10 DIM a{0%}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 a.1%=7\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-numeric-$-write",
        "source": "10 DIM a{0%}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 a.1$=\"v\"\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-numeric-%-data",
        "source": "10 DIM a{0%}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 READ a.1%\n100 END\n110 DATA 7\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-numeric-$-data",
        "source": "10 DIM a{0%}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 READ a.1$\n100 END\n110 DATA 7\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-0-nested-leaf",
        "source": "10 DIM a{0{present%}}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.0.missing%\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-0-nested-root",
        "source": "10 DIM a{0{present%}}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.1.missing%\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-0-array",
        "source": "10 DIM a{0%(1)}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.1%(0)\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-0-array-with-side-effect",
        "source": "10 DIM a{0%(1)}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.1%(FNside)\n100 END\n120 DEF FNside\n130 PRINT \"side\"\n140 =0\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "missing-0-entire-struct",
        "source": "10 REM no structure declaration\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.0%\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "primitive-untyped-0-as-nested",
        "source": "10 DIM a{0}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.0.x%\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "array-0-as-scalar",
        "source": "10 DIM a{0%(1)}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.0%\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "scalar-0-as-array",
        "source": "10 DIM a{0%}\n30 ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\n90 PRINT a.0%(0)\n100 END\n",
        "output": "26:90:No such variable\r\n"
    },
    {
        "name": "x-scalar-array-order-false",
        "source": "DIM a{x%,x%(1)}\nON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\na.x%=5:a.x%(1)=9\nPRINT ;a.x%;\":\";a.x%(0);\":\";a.x%(1)\n",
        "output": "5:0:9\r\n"
    },
    {
        "name": "x-scalar-substruct-order-false",
        "source": "DIM a{x,x{field%}}\nON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\na.x=5:a.x.field%=9\nPRINT ;a.x;\":\";a.x.field%\n",
        "output": "5:9\r\n"
    },
    {
        "name": "x-scalar-stringarray-order-false",
        "source": "DIM a{x$,x$(1)}\nON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\na.x$=\"v\":a.x$(1)=\"w\"\nPRINT ;a.x$;\":\";a.x$(0);\":\";a.x$(1)\n",
        "output": "v::w\r\n"
    },
    {
        "name": "x-scalar-array-order-true",
        "source": "DIM a{x%(1),x%}\nON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\na.x%=5:a.x%(1)=9\nPRINT ;a.x%;\":\";a.x%(0);\":\";a.x%(1)\n",
        "output": "5:0:9\r\n"
    },
    {
        "name": "x-scalar-substruct-order-true",
        "source": "DIM a{x{field%},x}\nON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\na.x=5:a.x.field%=9\nPRINT ;a.x;\":\";a.x.field%\n",
        "output": "5:9\r\n"
    },
    {
        "name": "x-scalar-stringarray-order-true",
        "source": "DIM a{x$(1),x$}\nON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\na.x$=\"v\":a.x$(1)=\"w\"\nPRINT ;a.x$;\":\";a.x$(0);\":\";a.x$(1)\n",
        "output": "v::w\r\n"
    },
    {
        "name": "x-both-scalar-shapes",
        "source": "DIM a{x,x%,x$}\nON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\na.x=5:a.x%=9:a.x$=\"v\"\nPRINT ;a.x;\":\";a.x%;\":\";a.x$\n",
        "output": "5:9:v\r\n"
    },
    {
        "name": "0-scalar-array-order-false",
        "source": "DIM a{0%,0%(1)}\nON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\na.0%=5:a.0%(1)=9\nPRINT ;a.0%;\":\";a.0%(0);\":\";a.0%(1)\n",
        "output": "5:0:9\r\n"
    },
    {
        "name": "0-scalar-substruct-order-false",
        "source": "DIM a{0,0{field%}}\nON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\na.0=5:a.0.field%=9\nPRINT ;a.0;\":\";a.0.field%\n",
        "output": "5:9\r\n"
    },
    {
        "name": "0-scalar-stringarray-order-false",
        "source": "DIM a{0$,0$(1)}\nON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\na.0$=\"v\":a.0$(1)=\"w\"\nPRINT ;a.0$;\":\";a.0$(0);\":\";a.0$(1)\n",
        "output": "v::w\r\n"
    },
    {
        "name": "0-scalar-array-order-true",
        "source": "DIM a{0%(1),0%}\nON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\na.0%=5:a.0%(1)=9\nPRINT ;a.0%;\":\";a.0%(0);\":\";a.0%(1)\n",
        "output": "5:0:9\r\n"
    },
    {
        "name": "0-scalar-substruct-order-true",
        "source": "DIM a{0{field%},0}\nON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\na.0=5:a.0.field%=9\nPRINT ;a.0;\":\";a.0.field%\n",
        "output": "5:9\r\n"
    },
    {
        "name": "0-scalar-stringarray-order-true",
        "source": "DIM a{0$(1),0$}\nON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\na.0$=\"v\":a.0$(1)=\"w\"\nPRINT ;a.0$;\":\";a.0$(0);\":\";a.0$(1)\n",
        "output": "v::w\r\n"
    },
    {
        "name": "0-both-scalar-shapes",
        "source": "DIM a{0,0%,0$}\nON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\na.0=5:a.0%=9:a.0$=\"v\"\nPRINT ;a.0;\":\";a.0%;\":\";a.0$\n",
        "output": "5:9:v\r\n"
    },
    {
        "name": "private numeric",
        "source": "PROCtest\nEND\nDEF PROCtest\nPRIVATE a{}\nON ERROR PRINT ;ERR;\":\";REPORT$:END\nPRINT a.0%\nENDPROC\n",
        "output": "26:No such variable\r\n"
    },
    {
        "name": "local prototype numeric nested",
        "source": "PROCtest\nEND\nDEF PROCtest\nLOCAL p{}\nON ERROR PRINT ;ERR;\":\";REPORT$:END\nDIM a{0{}=p{}}\nPRINT \"ok\"\nENDPROC\n",
        "output": "10:Bad DIM statement\r\n"
    },
    {
        "name": "restored-local name numeric",
        "source": "PROCtest\nON ERROR PRINT ;ERR;\":\";REPORT$:END\nPRINT a.0%\nEND\nDEF PROCtest\nLOCAL a{}\nENDPROC\n",
        "output": "26:No such variable\r\n"
    },
    {
        "name": "absent global scalar structure actual",
        "source": "ON ERROR PRINT ;ERR;\":\";ERL;\":\";REPORT$:END\nPROCuse(a{})\nEND\nDEF PROCuse(p{})\nPRINT p.0%\nENDPROC\n",
        "output": "26:2:No such variable\r\n"
    }
];

