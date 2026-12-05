// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerBlockIfContinuation} from './compiler-block-if-continuation-cases.mjs';
registerCompilerBlockIfContinuation({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
