// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerArrayParameters} from './compiler-array-parameter-cases.mjs';
registerCompilerArrayParameters({name: 'native', createSession: () => createNativeSession(nativeOptions())});
