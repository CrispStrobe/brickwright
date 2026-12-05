// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerBlockIfContinuation} from './compiler-block-if-continuation-cases.mjs';
registerCompilerBlockIfContinuation({name: 'native', createSession: () => createNativeSession(nativeOptions())});
