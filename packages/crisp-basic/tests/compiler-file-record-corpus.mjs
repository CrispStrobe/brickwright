// SPDX-License-Identifier: BSD-3-Clause
// Independent, fixed native BBCSDL observations at upstream 6c302988.
// @FILE@ is replaced with an isolated regular-file path by the test harness.
// The default format has no tags: numeric records occupy five bytes and
// strings contain forward bytes followed by CR. Alternate OS-selected numeric
// formats are deliberately outside this corpus and the compiled contract.

const hex = value => Buffer.from(value, 'hex');
const trap = 'ON ERROR PRINT ;ERR;":";REPORT$:END\n';
const effect = 'END\nDEF FNeffect\nPRINT "effect"\n=1\n';
const numbers123 = hex('000000008000000000810000004081');

export const fileRecordCases = [
    {
        name: 'mixed records have fixed default file bytes and cross-read values',
        source: 'f%=OPENOUT("@FILE@")\nPRINT#f%,"hello",123,1/3,-1,""\nCLOSE#f%\n' +
            'f%=OPENIN("@FILE@")\nINPUT#f%,s$,n%,q,r,empty$\n' +
            'PRINT s$;":";n%;":";q;":";r;":";LEN(empty$);":";PTR#f%;":";EOF#f%\nCLOSE#f%\nEND\n',
        output: 'hello:123:0.333333333:-1:0:22:-1\r\n',
        bytes: hex('68656c6c6f0d0000007686abaaaa2a7e00000080800d')
    },
    {
        name: 'string records preserve binary bytes and split only at CR',
        source: 'f%=OPENOUT("@FILE@")\nPRINT#f%,"",CHR$0+CHR$10+CHR$255,"left"+CHR$13+"right"\nCLOSE#f%\n' +
            'f%=OPENIN("@FILE@")\nINPUT#f%,empty$,binary$,left$,right$\n' +
            'PRINT ;LEN(empty$);":";LEN(binary$);":";ASC(binary$);":";ASC(MID$(binary$,2,1));":";ASC(RIGHT$(binary$,1))\n' +
            'PRINT left$;":";right$;":";PTR#f%;":";EOF#f%\nCLOSE#f%\nEND\n',
        output: '0:3:0:10:255\r\nleft:right:16:-1\r\n',
        bytes: hex('0d000aff0d6c6566740d72696768740d')
    },
    {
        name: 'legacy signed integer and truncated records zero-fill without moving beyond EOF',
        seed: hex('0100000000ffffffff0000000080007b'),
        source: 'f%=OPENIN("@FILE@")\nINPUT#f%,a%,b%,c%,short%,past%,empty$\n' +
            'PRINT ;a%;":";b%;":";c%;":";short%;":";past%;":";LEN(empty$);":";PTR#f%;":";EOF#f%\nCLOSE#f%\nEND\n',
        output: '1:-1:-2.14748365E9:123:0:0:16:-1\r\n'
    },
    {
        name: 'string reads retain LF and unterminated binary tails',
        seed: hex('410d0a00ff'),
        source: 'f%=OPENIN("@FILE@")\nINPUT#f%,a$,b$,empty$\n' +
            'PRINT a$;":";LEN(b$);":";ASC(b$);":";ASC(MID$(b$,2,1));":";ASC(RIGHT$(b$,1));":";LEN(empty$)\n' +
            'PRINT ;PTR#f%;":";EOF#f%;":";BGET#f%\nCLOSE#f%\nEND\n',
        output: 'A:3:10:0:255:0\r\n5:-1:0\r\n'
    },
    {
        name: 'typed numeric destinations convert only after consuming the record',
        seed: hex('00000040ff'),
        source: 'ON ERROR PRINT ;ERR;":";REPORT$;":";PTR#f%:END\n' +
            'f%=OPENIN("@FILE@")\nINPUT#f%,n%\nPRINT ;n%;":";PTR#f%\nCLOSE#f%\nEND\n',
        output: '20:Number too big:5\r\n'
    },
    {
        name: 'INPUT index side effects run before the first read',
        seed: numbers123,
        source: 'DIM a%(2)\nf%=OPENIN("@FILE@")\nINPUT#f%,a%(FNindex)\n' +
            'PRINT ;a%(1);":";PTR#f%\nCLOSE#f%\nEND\nDEF FNindex\nPRINT ;PTR#f%\n=1\n',
        output: '0\r\n1:5\r\n'
    },
    {
        name: 'nested INPUT in an index reads before the outer destination',
        seed: numbers123,
        source: 'DIM a%(2)\nf%=OPENIN("@FILE@")\nINPUT#f%,a%(FNindex)\n' +
            'PRINT ;a%(1);":";seen%;":";PTR#f%\nCLOSE#f%\nEND\nDEF FNindex\nINPUT#f%,seen%\n=1\n',
        output: '2:1:10\r\n'
    },
    {
        name: 'INPUT captures its channel once despite index mutations',
        seed: numbers123,
        source: 'DIM a%(2)\nf%=OPENIN("@FILE@")\ng%=f%\nINPUT#f%,a%(FNindex),a%(2)\n' +
            'PRINT ;a%(1);":";a%(2);":";PTR#g%\nCLOSE#g%\nEND\nDEF FNindex\nf%=0\n=1\n',
        output: '1:2:10\r\n'
    },
    {
        name: 'PRINT captures its channel once despite expression mutations',
        source: 'f%=OPENOUT("@FILE@")\ng%=f%\nPRINT#f%,FNvalue,3\nCLOSE#g%\nEND\nDEF FNvalue\nf%=0\n=2\n',
        output: '',
        bytes: hex('00000000810000004081')
    },
    {
        name: 'nested PRINT executes before its outer expression result',
        source: 'f%=OPENOUT("@FILE@")\nPRINT#f%,FNvalue,3\nCLOSE#f%\nEND\nDEF FNvalue\nPRINT#f%,1\n=2\n',
        output: '',
        bytes: numbers123
    },
    {
        name: 'empty item lists perform no numeric channel lookup',
        source: 'PRINT#5\nINPUT#5\nPRINT "empty"\nEND\n',
        output: 'empty\r\n'
    },
    {
        name: 'PRINT channel type conversion precedes expression effects',
        source: trap + 'PRINT#"bad",FNeffect\n' + effect,
        output: '6:Type mismatch\r\n'
    },
    {
        name: 'PRINT expression effects precede numeric channel lookup',
        source: trap + 'PRINT#5,FNeffect\n' + effect,
        output: 'effect\r\n222:Invalid channel\r\n'
    },
    {
        name: 'empty PRINT string still writes its CR and validates the channel',
        source: trap + 'PRINT#5,""\nEND\n',
        output: '222:Invalid channel\r\n'
    },
    {
        name: 'INPUT channel type conversion precedes index effects',
        source: trap + 'DIM a%(2)\nINPUT#"bad",a%(FNeffect)\n' + effect,
        output: '6:Type mismatch\r\n'
    },
    {
        name: 'INPUT index effects precede numeric channel lookup',
        source: trap + 'DIM a%(2)\nINPUT#5,a%(FNeffect)\n' + effect,
        output: 'effect\r\n222:Invalid channel\r\n'
    },
    {
        name: 'INPUT rejects bad destination bounds before channel lookup',
        source: trap + 'DIM a%(2)\nINPUT#5,a%(3)\nEND\n',
        output: '15:Bad subscript\r\n'
    },
    {
        name: 'INPUT validates the channel after an index closes it',
        seed: numbers123,
        source: trap + 'DIM a%(2)\nf%=OPENIN("@FILE@")\nINPUT#f%,a%(FNclose)\nEND\nDEF FNclose\nCLOSE#f%\n=1\n',
        output: '222:Invalid channel\r\n'
    },
    {
        name: 'PRINT validates the channel after an expression closes it',
        source: trap + 'f%=OPENOUT("@FILE@")\nPRINT#f%,FNclose\nEND\nDEF FNclose\nCLOSE#f%\n=1\n',
        output: '222:Invalid channel\r\n',
        bytes: Buffer.alloc(0)
    },
    {
        name: 'empty item lists still convert their channel type',
        source: trap + 'INPUT#"bad"\nEND\n',
        output: '6:Type mismatch\r\n'
    },
    {
        name: 'PRINT performs numeric encoding before nonexistent-channel lookup',
        source: trap + 'PRINT#5,2^128\nEND\n',
        output: '20:Number too big\r\n'
    },
    {
        name: 'PRINT converts a large numeric expression before nonexistent-channel lookup',
        source: trap + 'PRINT#5,1E300\nEND\n',
        output: '20:Number too big\r\n'
    },
    {
        name: 'PRINT preserves earlier expression errors before channel lookup',
        source: trap + 'PRINT#5,1/0\nEND\n',
        output: '18:Division by zero\r\n'
    },
    {
        name: 'record overflow on a read-only channel writes no pending bytes',
        seed: Buffer.from('abc'),
        source: trap + 'f%=OPENIN("@FILE@")\nPRINT#f%,2^128\nPRINT "after write"\nCLOSE#f%\nEND\n',
        output: '20:Number too big\r\n'
    },
    {
        name: 'empty string writes on a read-only channel defer failure until close',
        seed: Buffer.from('abc'),
        source: trap + 'f%=OPENIN("@FILE@")\nPRINT#f%,""\nPRINT "after write"\nCLOSE#f%\nEND\n',
        output: "after write\r\n189:Couldn't close file\r\n"
    }
];

// Literal independent byte anchors include both rounding directions and the
// 32-significant-bit halfway-away rule after binary64 narrowing.
for (const [expression, bytesHex] of [
    ['0', '0000000000'], ['-0.0', '0000000000'],
    ['1', '0000000080'], ['-1', '0000008080'],
    ['1/3', 'abaaaa2a7e'], ['PI', 'a2da0f4981'],
    ['2147483647', 'feffff7f9e'], ['-2147483648', '000000809f'],
    ['4294967295', 'ffffff7f9f'], ['4294967296', '00000000a0'],
    ['1+2^-32-2^-52', '0000000080'], ['1+2^-32', '0100000080'],
    ['1+2^-32+2^-52', '0100000080'],
    ['2^-127', '0000000001'], ['2^-128', '0000000000'],
    ['-2^-128', '0000000000'], ['2^128-2^96', 'ffffff7fff']
]) {
    fileRecordCases.push({
        name: `default numeric record bytes: ${expression}`,
        source: `f%=OPENOUT("@FILE@")\nPRINT#f%,${expression}\nCLOSE#f%\nEND\n`,
        output: '', bytes: hex(bytesHex)
    });
}

for (const length of [65535, 65536, 65537]) {
    fileRecordCases.push({
        name: `string record supports ${length} bytes across the old 16-bit boundary`,
        source: `f%=OPENOUT("@FILE@")\nPRINT#f%,STRING$(${length},"x")\nCLOSE#f%\n` +
            'f%=OPENIN("@FILE@")\nINPUT#f%,s$\nPRINT ;LEN(s$);":";PTR#f%;":";EOF#f%\nCLOSE#f%\nEND\n',
        output: `${length}:${length + 1}:-1\r\n`,
        bytes: Buffer.concat([Buffer.alloc(length, 120), Buffer.from([13])])
    });
}

for (const length of [254, 255, 256, 257, 510, 511, 512, 513]) {
    fileRecordCases.push({
        name: `unhandled record overflow preserves only completed windows after ${length} string bytes`,
        source: `f%=OPENOUT("@FILE@")\nPRINT#f%,STRING$(${length},"x"),2^128\nCLOSE#f%\nEND\n`,
        output: '', bytes: Buffer.alloc(Math.floor(length / 256) * 256, 120),
        error: 20, errorLine: 2, exitCode: 1
    });
}

for (const expression of ['2^128', '-2^128', '2^128-2^95']) {
    fileRecordCases.push({
        name: `caught record overflow flushes the earlier item on END: ${expression}`,
        source: trap + `f%=OPENOUT("@FILE@")\nPRINT#f%,"prefix",${expression}\nCLOSE#f%\nEND\n`,
        output: '20:Number too big\r\n', bytes: Buffer.from('prefix\r')
    });
}
