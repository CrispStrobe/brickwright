// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerReturnParameters} from './compiler-return-parameter-cases.mjs';
registerCompilerReturnParameters({name: 'native', createSession: () => createNativeSession(nativeOptions())});
