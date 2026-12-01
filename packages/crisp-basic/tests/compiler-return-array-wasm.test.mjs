// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerReturnArrays} from './compiler-return-array-cases.mjs';
registerCompilerReturnArrays({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
