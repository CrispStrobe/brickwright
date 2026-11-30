// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerArrayParameters} from './compiler-array-parameter-cases.mjs';
registerCompilerArrayParameters({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
