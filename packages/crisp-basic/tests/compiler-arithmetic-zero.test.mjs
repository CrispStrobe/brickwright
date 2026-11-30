// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions, target} from './native-test-target.mjs';
import {registerCompilerArithmeticZero} from './compiler-arithmetic-zero-cases.mjs';
registerCompilerArithmeticZero({name: 'native', createSession: () => createNativeSession(nativeOptions()),
    binary64Arithmetic: target.architecture !== 'x64'});
