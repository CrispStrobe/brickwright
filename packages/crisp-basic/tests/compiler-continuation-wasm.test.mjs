// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerContinuation} from './compiler-continuation-cases.mjs';
registerCompilerContinuation({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
