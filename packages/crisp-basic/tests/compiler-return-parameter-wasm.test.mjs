// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerReturnParameters} from './compiler-return-parameter-cases.mjs';
registerCompilerReturnParameters({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
