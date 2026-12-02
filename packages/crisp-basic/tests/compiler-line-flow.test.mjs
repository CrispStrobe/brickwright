// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../src/native-session.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerLineFlow} from './compiler-line-flow-cases.mjs';
registerCompilerLineFlow({name: 'native', createSession: () => createNativeSession(nativeOptions())});
