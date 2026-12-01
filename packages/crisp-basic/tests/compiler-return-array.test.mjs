// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerReturnArrays} from './compiler-return-array-cases.mjs';
registerCompilerReturnArrays({name: 'native', createSession: () => createNativeSession(nativeOptions())});
