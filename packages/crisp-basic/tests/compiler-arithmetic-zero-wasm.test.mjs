// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerArithmeticZero} from './compiler-arithmetic-zero-cases.mjs';
registerCompilerArithmeticZero({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
