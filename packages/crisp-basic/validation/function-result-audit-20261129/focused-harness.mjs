// SPDX-License-Identifier: BSD-3-Clause
import {fileURLToPath} from 'node:url';
import {createNativeSession, createWasmSession} from '../../crispbasic-audit/src/index.mjs';
import {registerCompilerCorpusParity} from './repo/tests/compiler-corpus-parity-cases.mjs';
import {registerCompilerStringArguments} from './repo/tests/compiler-string-arguments.mjs';
import {registerCompilerFunctionResults} from './repo/tests/compiler-function-results.mjs';

process.env.TMPDIR = fileURLToPath(new URL('./tmp/', import.meta.url));
const refs = new URL('../../crispbasic-audit/.build/', import.meta.url);
for (const options of [
    {name: 'native', createSession: () => createNativeSession({executable: fileURLToPath(new URL('crispbasic-native', refs))})},
    {name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession({moduleURL: new URL('wasm/crispbasic.mjs', refs)})}
]) {
    registerCompilerCorpusParity({...options, name: `${options.name} corpus parity`});
    registerCompilerStringArguments(options);
    registerCompilerFunctionResults(options);
}
