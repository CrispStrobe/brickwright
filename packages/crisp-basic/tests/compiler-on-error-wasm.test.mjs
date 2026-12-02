// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../src/wasm-session.mjs';
import {registerCompilerOnError} from './compiler-on-error-cases.mjs';
registerCompilerOnError({name: 'WASM', createSession: () => createWasmSession(), numericProfile: 'binary64'});
