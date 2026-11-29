// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../src/native-session.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerOutput} from './compiler-output-cases.mjs';

registerCompilerOutput({name: 'native', createSession: () => createNativeSession(nativeOptions())});
