// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../src/wasm-session.mjs';
import {registerCompilerOutput} from './compiler-output-cases.mjs';

registerCompilerOutput({name: 'WASM', createSession: () => createWasmSession(), numericProfile: 'binary64'});
