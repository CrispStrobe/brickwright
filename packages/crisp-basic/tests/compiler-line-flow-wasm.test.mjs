// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../src/wasm-session.mjs';
import {registerCompilerLineFlow} from './compiler-line-flow-cases.mjs';
registerCompilerLineFlow({name: 'WASM', createSession: () => createWasmSession(), numericProfile: 'binary64'});
