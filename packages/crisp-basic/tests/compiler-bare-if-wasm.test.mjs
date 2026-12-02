// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../src/wasm-session.mjs';
import {registerCompilerBareIf} from './compiler-bare-if-cases.mjs';

registerCompilerBareIf({name: 'WASM', numericProfile: 'binary64', createSession: () => createWasmSession()});
