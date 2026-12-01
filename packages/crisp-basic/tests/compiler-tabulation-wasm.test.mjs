// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../src/wasm-session.mjs';
import {registerCompilerTabulation} from './compiler-tabulation-cases.mjs';
registerCompilerTabulation({name: 'WASM', createSession: () => createWasmSession(), numericProfile: 'binary64'});
