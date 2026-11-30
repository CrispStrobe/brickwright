// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerArrayInitializers} from './compiler-array-initializer-cases.mjs';
registerCompilerArrayInitializers({name: 'native', createSession: () => createNativeSession(nativeOptions())});
