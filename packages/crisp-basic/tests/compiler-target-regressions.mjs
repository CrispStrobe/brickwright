// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {workspace, build, execute} from './compiler-regression-helpers.mjs';

export const targetRegressions = [
    {name: 'QUIT preserves exact integer low bits', source: 'QUIT 9007199254740993\n', exitCode: 1},
    {name: 'QUIT uses the target integer overflow conversion', source: 'QUIT 1E300\n', errorLine: 1, saturating: {errorCode: 512}},
    ...[
        ['-1', 255, 512], ['-2', 1], ['-17', 16], ['-256', 255],
        ['4294967295', 255, 512], ['4294967294', 1]
    ].map(([status, errorCode, nativeErrorCode]) => ({
        name: `QUIT ${status} retains its signed-32 error control`,
        source: `PRINT "before"\nQUIT ${status}\nPRINT "unreachable"\n`,
        errorLine: 2, errorCode, nativeErrorCode
    })),
    ...[['-257', 0], ['4294967039', 0], ['-4294967295', 1], ['256', 0]].map(([status, exitCode]) => ({
        name: `QUIT ${status} retains its signed-32 normal termination`,
        source: `PRINT "before"\nQUIT ${status}\nPRINT "unreachable"\n`, exitCode
    })),
    {name: 'TIME uses the target integer overflow conversion', source: 'TIME=1E300\nEND\n', errorLine: 1, saturating: {errorLine: null, exitCode: 0}},
    {name: 'ERROR preserves exact integer low bits', source: 'ERROR 9007199254740993,"detail"\n', errorLine: 1, errorCode: 1},
    {name: 'ERROR converts its code before message functions', source: 'ERROR 1E300,FNmessage\nEND\nDEF FNmessage\nPRINT "message"\n="detail"\n', errorLine: 1, saturating: {errorLine: null, exitCode: 0}},
    ...[0, -1, -2, -2147483648, 256].map(code => ({
        name: `ERROR ${code} evaluates its message and retains error or termination semantics`,
        source: `ERROR ${code},FNmessage\nPRINT "unreachable"\nEND\nDEF FNmessage\nPRINT "message"\n="detail"\n`,
        ...(code === 0 ? {errorLine: 1, errorCode: 255, nativeErrorCode: 512} : {exitCode: code < 0 ? (-code - 1) & 255 : 0})
    })),
    {name: 'FOR checks TO before STEP functions', source: 'FOR i%=1 TO "invalid" STEP FNstep\nNEXT\nEND\nDEF FNstep\nPRINT "unreachable"\n=1\n', errorLine: 1},
    {name: 'array bounds and indices narrow exact integer expressions', source: 'DIM a%(9007199254740993)\na%(1)=9\nPRINT a%(9007199254740993);a%(4294967296);a%(-4294967296)\nEND\n'},
    {name: 'DIM accepts the same shape without resetting numeric or string elements', source: 'DIM a%(1,2),s$(0)\na%(1,2)=9:s$(0)="saved"\nDIM a%(1,2),s$(0)\nPRINT a%(1,2);s$(0)\nEND\n'},
    {name: 'DIM rejects an earlier negative bound before later functions', source: 'DIM a%(-1,FNside)\nEND\nDEF FNside\nPRINT "unreachable"\n=0\n', errorLine: 1},
    {name: 'DIM checks integer overflow before later functions', source: 'DIM a%(1E300,FNside)\nEND\nDEF FNside\nPRINT "unreachable"\n=0\n', errorLine: 1},
    {name: 'DIM shape mismatch evaluates its complete bound list', source: 'DIM a%(1,1)\nDIM a%(0,FNside)\nEND\nDEF FNside\nPRINT "side"\n=0\n', errorLine: 2},
    {name: 'array lookup resolves the array before index functions', source: 'PRINT a%(FNside)\nEND\nDEF FNside\nPRINT "unreachable"\n=0\n', errorLine: 1},
    {name: 'array lookup stops after an earlier invalid subscript', source: 'DIM a%(0,0)\nPRINT a%(1,FNside)\nEND\nDEF FNside\nPRINT "unreachable"\n=0\n', errorLine: 2},
    {name: 'array lookup checks integer overflow before later functions', source: 'DIM a%(0,0)\nPRINT a%(1E300,FNside)\nEND\nDEF FNside\nPRINT "unreachable"\n=0\n', errorLine: 2},
    {name: 'extra index expressions are not evaluated', source: 'DIM a%(0)\nPRINT a%(FNside,FNside)\nEND\nDEF FNside\nPRINT "side"\n=0\n', errorLine: 2},
    {name: 'missing index is checked after supplied index expressions', source: 'DIM a%(0,0)\nPRINT a%(FNside)\nEND\nDEF FNside\nPRINT "side"\n=0\n', errorLine: 2},
    {name: 'array lookup retains its descriptor across an index function SWAP', source: 'DIM a%(0),b%(1)\na%(0)=10:b%(0)=20:b%(1)=30\nPRINT a%(FNswap)\nPRINT a%(0);b%(0)\nEND\nDEF FNswap\nSWAP a%(),b%()\n=0\n'},
    {name: 'captured array bounds remain active after an index function SWAP', source: 'DIM a%(0),b%(1)\na%(0)=10:b%(0)=20:b%(1)=30\nPRINT a%(FNswap)\nEND\nDEF FNswap\nSWAP a%(),b%()\n=1\n', errorLine: 3}
];

export function registerCompilerTargetRegressions({name, numericProfile, createSession, saturatingIntegerConversions = false}) {
    for (const original of targetRegressions) {
        const fixture = {...original, ...(saturatingIntegerConversions ? original.saturating : {})};
        if (numericProfile !== 'binary64' && fixture.nativeErrorCode) fixture.errorCode = fixture.nativeErrorCode;
        test(`compiler target regression / ${name}: ${fixture.name}`, async t => {
            const directory = await workspace(t);
            const session = createSession();
            t.after(() => session.dispose());
            const reference = await session.run(fixture.source);
            assert.equal(reference.status, fixture.errorLine ? 'error' : 'completed', JSON.stringify(reference));
            if (fixture.errorLine) assert.equal(reference.error.line, fixture.errorLine);
            else assert.equal(reference.exitCode, fixture.exitCode ?? 0);
            const result = await execute(await build(directory, fixture.source, [], numericProfile));
            assert.equal(result.status, reference.exitCode, result.stderr.toString());
            assert.deepEqual(result.stdout, Buffer.from(reference.output));
            if (fixture.errorLine) assert.match(result.stderr.toString(), new RegExp(`BASIC line ${fixture.errorLine}:`));
            else assert.equal(result.stderr.length, 0);
            if (fixture.errorCode) {
                assert.equal(reference.error.code, fixture.errorCode);
                assert.match(result.stderr.toString(), new RegExp(`error ${fixture.errorCode}:`));
            }
        });
    }
}
