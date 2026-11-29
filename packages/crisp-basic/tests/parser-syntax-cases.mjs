// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';

export function bbcRecords(records) {
    return Uint8Array.from(records.flatMap(([number, body]) => [
        body.length + 4, number & 255, number >> 8, ...body, 13
    ]).concat([0, 255, 255]));
}

// Crunched stored tokens need delimiter reconstruction: rAND and TRUETO
// would otherwise become identifiers when the decoded text is tokenized.
export const crunchedProgram = bbcRecords([[10, [
    114, 61, 51, 58, 116, 61, 114, 0x80, 0xB4, 114, 58,
    0xE7, 48, 0x8B, 0xE3, 105, 61, 0xB9, 0xB8, 48, 58,
    0xF1, 59, 116, 58, 0xED, 58, 0xE0
]]]);

const syntaxCases = [
    {
        name: 'no-space numbered E-prefixed variables are not exponent notation',
        source: '10E1=7\n20PRINT ;E1\n30END\n',
        text: '7\r\n'
    },
    {
        name: 'unquoted DATA keeps Latin-1 bytes',
        source: 'DATA café,£ÿ\nREAD a$,b$\nPRINT a$;":";b$\nEND\n',
        text: 'café:£ÿ\r\n'
    },
    {
        name: 'DATA keeps literal tabs and quotes',
        source: 'DATA one\ttwo,"café"\nREAD a$,b$\nPRINT a$;":";b$\nEND\n',
        text: 'one\ttwo:café\r\n'
    },
    {
        name: 'compact THEN REM and dotted comments keep Latin-1',
        source: 'IFTRUE THENREM café\nIFTRUE THENREM. £ÿ\nPRINT "ok"\nEND\n',
        text: 'ok\r\n'
    },
    {
        name: 'tabs separate statements without changing quoted tabs',
        source: 'IF\tTRUE\tTHEN\tPRINT "a\tb"\nEND\n',
        text: 'a\tb\r\n'
    },
    {
        name: 'valid paired BBCSDL continuation stays available in the interpreter',
        source: 'x%=1+\\\n\\2\nPRINT ;x%\nEND\n',
        text: '3\r\n'
    },
    {name: 'crunched binary tokens keep variable and keyword boundaries', source: crunchedProgram, text: '1\r\n1\r\n'},
    {
        name: 'tokenized DATA remains literal rather than a second token stream',
        source: bbcRecords([
            [10, [0xDC, 32, 0xF1, 0xE9]],
            [20, [0xF3, 32, 115, 36]],
            [30, [0xF1, 32, 115, 36]],
            [40, [0xE0]]
        ]),
        text: 'ñé\r\n'
    }
];

export function registerParserSyntax({name, createSession}) {
    for (const fixture of syntaxCases) {
        test(name + ': ' + fixture.name, async t => {
            const session = createSession();
            t.after(() => session.dispose());
            const result = await session.run(fixture.source, {filename: 'syntax.bas'});
            assert.equal(result.status, 'completed', JSON.stringify(result.error));
            assert.deepEqual(Buffer.from(result.output), Buffer.from(fixture.text, 'latin1'));
        });
    }
    test(name + ': high bytes cannot inject tokens outside literal contexts', async t => {
        const session = createSession();
        t.after(() => session.dispose());
        for (const source of ['\n100 \xF1 "injected"\n', '10 a%=1\n20 PRINT a%\xE9\n']) {
            const result = await session.run(source, {filename: 'guard.bas'});
            assert.equal(result.status, 'error');
            assert.equal(result.output.length, 0);
            assert.equal(result.error.code, 16);
            assert.equal(result.error.line, 2);
            assert.equal(result.error.filename, 'guard.bas');
        }
    });
    test(name + ': decoded binary errors retain stored and physical line identities', async t => {
        const session = createSession();
        t.after(() => session.dispose());
        const result = await session.run(bbcRecords([
            [10, [0xF4, 32, 111, 107]],
            [200, [0x85, 32, 49, 48, 48, 44, 34, 98, 111, 111, 109, 34]]
        ]), {filename: 'mapped.bbc'});
        assert.equal(result.status, 'error');
        assert.equal(result.error.code, 100);
        assert.equal(result.error.basicLine, 200);
        assert.equal(result.error.line, 2);
        assert.equal(result.error.filename, 'mapped.bbc');
    });
}
