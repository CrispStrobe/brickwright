// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerInlineIfContinuation} from './compiler-inline-if-continuation-cases.mjs';
registerCompilerInlineIfContinuation({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
