// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../src/wasm-session.mjs';
import {registerCompilerStructs} from './compiler-struct-cases.mjs';
registerCompilerStructs({name: 'WASM', createSession: () => createWasmSession(), numericProfile: 'binary64'});
