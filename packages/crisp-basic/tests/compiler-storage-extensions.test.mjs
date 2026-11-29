// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions, target} from './native-test-target.mjs';
import {registerCompilerStorage} from './compiler-storage-cases.mjs';
import {registerCompilerStringArguments} from './compiler-string-arguments.mjs';
import {registerCompilerCorpusParity} from './compiler-corpus-parity-cases.mjs';
import {registerCompilerFunctionResults} from './compiler-function-results.mjs';
registerCompilerStorage({name:'native storage extensions', createSession: () => createNativeSession(nativeOptions()),
    saturatingSlice: target.name === 'linux-arm64'});
registerCompilerStringArguments({name: 'native', createSession: () => createNativeSession(nativeOptions()),
    saturatingIntegerConversions: target.name === 'linux-arm64'});
registerCompilerCorpusParity({name: 'native corpus parity', createSession: () => createNativeSession(nativeOptions()),
    saturatingIntegerConversions: target.name === 'linux-arm64'});
registerCompilerFunctionResults({name: 'native', createSession: () => createNativeSession(nativeOptions())});
