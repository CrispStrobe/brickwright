// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../src/wasm-session.mjs';
import {registerCompilerColour} from './compiler-colour-cases.mjs';

registerCompilerColour({name: 'WASM', createSession: () => createWasmSession(), numericProfile: 'binary64'});
