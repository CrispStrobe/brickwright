// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../src/wasm-session.mjs';
import {registerCompilerInputPrompts} from './compiler-input-prompt-cases.mjs';

registerCompilerInputPrompts({name: 'WASM', createSession: () => createWasmSession(), numericProfile: 'binary64'});
