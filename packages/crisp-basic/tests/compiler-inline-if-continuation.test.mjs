// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions, target} from './native-test-target.mjs';
import {registerCompilerInlineIfContinuation} from './compiler-inline-if-continuation-cases.mjs';
registerCompilerInlineIfContinuation({name: 'native', nativeArchitecture: target.architecture,
    createSession: () => createNativeSession(nativeOptions())});
