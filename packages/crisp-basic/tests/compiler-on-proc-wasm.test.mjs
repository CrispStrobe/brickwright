// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../src/wasm-session.mjs';
import {registerCompilerOnProcedure} from './compiler-on-proc-cases.mjs';
registerCompilerOnProcedure({name: 'WASM', createSession: () => createWasmSession(), numericProfile: 'binary64'});
