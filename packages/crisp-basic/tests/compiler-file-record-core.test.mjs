// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {workspace} from './compiler-regression-helpers.mjs';
import {fileRecordCases} from './compiler-file-record-corpus.mjs';
import {prepareRecordCase, executeRecordCase, assertRecordExecution, assertRecordBytes} from './compiler-file-record-helpers.mjs';

for (const fixture of fileRecordCases) {
    test(`compiled file records / fixed BBCSDL anchor: ${fixture.name}`, async t => {
        const directory = await workspace(t);
        for (const numericProfile of ['native-bbcsdl', 'binary64']) {
            const {path, source} = await prepareRecordCase(directory, fixture);
            const result = await executeRecordCase(directory, source, numericProfile);
            assertRecordExecution(result, fixture, numericProfile);
            await assertRecordBytes(path, fixture, numericProfile);
        }
    });
}

test('record format switches and malformed item lists remain source-mapped refusals', () => {
    for (const statement of ['*FLOAT64', '*FLOAT80', 'PRINT#5,', 'INPUT#5,',
        'PRINT#5,42;', 'INPUT#5,n%;', 'PRINT#5,SPC(3)', 'PRINT#5,TAB(3)', 'INPUT#5,LINE s$']) {
        assert.throws(() => compileSource(`10 REM header\n20 ${statement}\n30 END\n`,
            {allowFileIO: true, filename: 'record-boundary.bas'}), error =>
            error instanceof CompileError && error.filename === 'record-boundary.bas' &&
            error.line === 2 && error.basicLine === 20, statement);
    }
});

test('INPUT# string writes participate in slice and function-argument lifetime guards', () => {
    const cases = [
        ['s$="abc"\nLEFT$(s$,1)=FNread$\nEND\nDEF FNread$\nINPUT#5,s$\n="x"\n', 'reentrant-slice'],
        ['s$="a"\nPRINT FNouter$(s$,FNread$)\nEND\nDEF FNouter$(RETURN s$,t$)=s$+t$\nDEF FNread$\nINPUT#5,s$\n="b"\n',
            'unsupported-return-string-side-effect']
    ];
    for (const [source, code] of cases) {
        assert.throws(() => compileSource(source, {allowFileIO: true}),
            error => error instanceof CompileError && error.code === code);
    }
});
