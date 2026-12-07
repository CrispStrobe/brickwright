// SPDX-License-Identifier: BSD-3-Clause
// Fixed expectations for the compact signed32 profile. Runtime diagnostics use
// physical source lines, even when the program has explicit BASIC numbers.
const boundaries = [
    {
        name: 'signed multiplication and division at the representable limits',
        source: `lo%=-2147483648
PRINT ;~(46340*46340);",";~(-65536*32768)
PRINT ;~(lo% DIV 1);",";lo% MOD -1;",";~(lo% DIV -2)
END
`,
        stdout: '7FFEA810,80000000\r\n80000000,0,40000000\r\n',
        stderr: '',
        status: 0
    },
    {
        name: 'signed minimum divided by minus one',
        source: 'a%=-2147483648\nb%=-1\nPRINT ;a% DIV b%\nEND\n',
        stdout: 'BASIC line 3: portable-integer overflow\r\n',
        stderr: '',
        status: 1
    },
    {
        name: 'shift counts zero and thirty-one in all three directions',
        source: `n%=-2147483647
PRINT ;~(n% << 0);",";~(n% >> 0);",";~(n% >>> 0)
PRINT ;~(n% << 31);",";~(n% >> 31);",";~(n% >>> 31)
END
`,
        stdout: '80000001,80000001,80000001\r\n80000000,FFFFFFFF,1\r\n',
        stderr: '',
        status: 0
    },
    {
        name: 'negative right shift count',
        source: '10 n%=-1\n\n30 PRINT ;3 >> n%\n40 END\n',
        stdout: 'BASIC line 3: portable-integer shift count must be 0..31\r\n',
        stderr: '',
        status: 1
    },
    {
        name: 'left shift count of thirty-two',
        source: 'n%=32\nPRINT ;1 << n%\nEND\n',
        stdout: 'BASIC line 2: portable-integer shift count must be 0..31\r\n',
        stderr: '',
        status: 1
    },
    {
        name: 'negative subscript on a dimensioned array',
        source: '10 DIM a%(1)\n20 a%(0)=7\n30 PRINT ;a%(0)\n\n50 PRINT ;a%(-1)\n60 END\n',
        stdout: '7\r\nBASIC line 5: subscript out of range\r\n',
        stderr: '',
        status: 1
    },
    {
        name: 'thirty-two nested GOSUBs return to their callers',
        source: `10 GOSUB 100
20 PRINT ;calls%;",";returns%
30 END
100 calls%+=1
110 IF calls%<32 THEN GOSUB 100
120 returns%+=1
130 RETURN
`,
        stdout: '32,32\r\n',
        stderr: '',
        status: 0
    },
    {
        name: 'thirty-third GOSUB reports the calling line',
        source: `10 GOSUB 100
20 PRINT "unexpected return"
30 END
100 calls%+=1
110 IF calls%=32 THEN PRINT ;calls%
120 GOSUB 100
130 RETURN
`,
        stdout: '32\r\nBASIC line 6: GOSUB stack overflow\r\n',
        stderr: '',
        status: 1
    },
    {
        name: 'raw NUL and high bytes followed by a nonzero program exit',
        source: 'PRINT TAB(0,255);"£ÿ"\nQUIT 37\n',
        // Two-coordinate TAB writes VDU 31 and its two raw coordinate bytes.
        stdout: Buffer.from([31, 0, 255, 163, 255, 13, 10]),
        stderr: '',
        status: 37
    }
];

const pilots = [
    ['arrays, signed DIV/MOD, 32-bit limits and GOSUB', `10 DIM a%(3)
20 FOR i%=0 TO 3:a%(i%)=i%*i%-5:NEXT
30 PRINT ;a%(0);",";a%(3);",";SUM a%()
40 PRINT ;-7 DIV 2;",";-7 MOD 2;",";7 DIV -2;",";7 MOD -2
50 PRINT ;~2147483647;",";~(-2147483647-1)
60 GOSUB 100
70 PRINT "back"
80 END
100 PRINT "sub"
110 RETURN
`, '-5,4,-6\r\n-3,-1,-3,1\r\n7FFFFFFF,80000000\r\nsub\r\nback\r\n', 0],
    ['checked multiplication overflow', 'a%=50000\nPRINT ;a%*a%\nEND\n', 'BASIC line 2: portable-integer overflow\r\n', 1],
    ['checked addition overflow at the boundary', 'a%=2147483647\nPRINT ;~a%\nPRINT ;a%+1\nEND\n',
        '7FFFFFFF\r\nBASIC line 3: portable-integer overflow\r\n', 1],
    ['division by zero', 'a%=0\nPRINT ;10 DIV a%\nEND\n', 'BASIC line 2: division by zero\r\n', 1],
    ['array bounds', 'DIM a%(2)\ni%=3\na%(i%)=1\nPRINT "bad"\nEND\n', 'BASIC line 3: subscript out of range\r\n', 1]
].map(([name, source, stdout, status]) => ({name, source, stdout, status, stderr: ''}));

export const emCorpus = [...pilots, ...boundaries];
