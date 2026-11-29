// SPDX-License-Identifier: BSD-3-Clause
// Each fixture is executed by the independent BBCSDL reference as well as the
// generated C. Numeric text, padding and trailing E-format spaces are bytes.
export const compilerFormatFixtures = [
    {name: 'initial format binding and default conversions', source: `
PRINT ;@%
PRINT 1/3;"/";STR$(1/3);"/";STR$~255
END
`},
    {name: 'fixed fields, comma alignment and semicolon suppression', source: `
@%=&2020A
PRINT 1/3
PRINT ;1/3;"/";STR$(1/3)
@%=&903
PRINT "x",123,456
PRINT ;1,2
@%=&900
PRINT "x",123,456
END
`},
    {name: 'general precision, default precision and ignored mode bits', source: `
@%=&300
PRINT ;12345;"/";1/3;"/";0.000012345
@%=0
PRINT ;12345;"/";1/3
@%=&30300
PRINT ;12345;"/";1/3
@%=&7C0304
PRINT 1/3
END
`},
    {name: 'exponential precision and padded exponent fields', source: `
@%=&1030A
PRINT 123.4
PRINT ;123.4;"/";1E-20;"/";1E99;"/";1E-99
@%=&10000
PRINT ;12.34;"/";0;"/";1E-20
@%=&10100
PRINT ;9.9;"/";-9.9
END
`},
    {name: 'STR formatting opt-in and decimal commas', source: `
@%=&82020A
PRINT 1/3;"/";STR$(1/3);"/";STR$~255
@%=&182020A
PRINT 123.4
PRINT "[";STR$(123.4);"]"
@%=&101030A
PRINT "[";STR$(123.4);"]"
@%=&202020A
PRINT "[";STR$(123.4);"]"
END
`},
    {name: 'fixed rounding and signed zero', source: `
z#=-1E-300:z#=z#*1E-300
@%=&20000
PRINT ;0.5;",";1.5;",";2.5;",";-0.5;",";z#;",";1E-9
@%=&20200
PRINT ;0.125;",";0.375;",";9.999;",";-0.001;",";z#
@%=&10300
PRINT ;z#
@%=&900
PRINT ;z#
END
`},
    {name: 'exact large integers at high general precision', source: `
@%=&1400
PRINT ;9007199254740993;"/";-9007199254740993
PRINT ;9223372036854775807;"/";-9223372036854775808
@%=&1001000
PRINT STR$(9007199254740993);"/";STR$(-9007199254740993)
END
`},
    {name: 'all precision bytes and results beyond the local buffer', source: `
@%=&21900
PRINT ;1/3
@%=&2FF00
PRINT ;1/3;"/";1E-300
@%=&1FF00
PRINT ;1/3
@%=&FF00
PRINT ;1/3
@%=&20000
PRINT ;1E300
END
`},
    {name: 'negative control word and hexadecimal independence', source: `
@%=-1
PRINT ;1/3;"/";9007199254740993
PRINT STR$(1/3);"/";STR$~255
@%=&1820208
PRINT ~255
PRINT STR$~(-1)
END
`},
    {name: 'localized formatting control and caller width restoration', source: `
PRINT ;@%
PROCtest
PRINT ;@%
@%=&903
PRINT FNchange,2
END
DEF PROCtest
LOCAL @%
PRINT ;@%
@%=&2020A
PRINT 1/3
ENDPROC
DEF FNchange
@%=&2020A
PRINT ;"fn:"
=1/3
`}
];
