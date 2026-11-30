// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerContinuation} from './compiler-continuation-cases.mjs';
registerCompilerContinuation({name: 'native', createSession: () => createNativeSession(nativeOptions())});
