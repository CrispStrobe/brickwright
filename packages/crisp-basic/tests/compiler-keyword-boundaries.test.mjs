// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createNativeSession} from '../index.mjs';
import {CompileError, compileSource} from '../src/compiler/index.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerParity} from './compiler-parity-runner.mjs';

for (const name of ['ORDER%', 'ANDvalue%', 'DIVvalue%', 'EORvalue%', 'MODvalue%',
    'MODEvalue%', 'NOTvalue%', 'OPENINvalue%', 'OPENOUTvalue%', 'OPENUPvalue%']) {
    test(`reserved prefix cannot become an assignment variable: ${name}`, async t => {
        const source = `10 ${name}=7\n20 PRINT ${name}\n30 END\n`;
        const session = createNativeSession(nativeOptions());
        t.after(() => session.dispose());
        const reference = await session.run(source);
        assert.equal(reference.status, 'error');
        assert.throws(() => compileSource(source, {filename:'boundary.bas'}), error => {
            assert.ok(error instanceof CompileError);
            // MODE is now an executable statement, so its first occurrence
            // parses as MODE value%=7; PRINT MODE... is then refused.
            const line = name === 'MODEvalue%' ? 2 : 1;
            assert.equal(error.line, line);
            assert.equal(error.basicLine, line * 10);
            return true;
        });
    });
}

registerCompilerParity({
    name: 'native keyword delimiters',
    createSession: () => createNativeSession(nativeOptions()),
    fixtures: [{name:'legal delimited keyword prefixes remain variables', source:
        'CLSx%=7:OFFSET%=3:RND2=11:TRUEvalue=13\nPRINT CLSx%;OFFSET%;RND2;TRUEvalue\nEND\n'},
    {name:'literal backslashes in strings and comments remain data', source:
        'PRINT "C:\\path"\nREM \\ continuation is only comment data\nEND\n'}]
});
