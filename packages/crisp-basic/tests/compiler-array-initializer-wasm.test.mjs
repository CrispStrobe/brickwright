// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerArrayInitializers} from './compiler-array-initializer-cases.mjs';
registerCompilerArrayInitializers({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
