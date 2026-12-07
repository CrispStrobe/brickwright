// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerEvalParity} from './compiler-eval-cases.mjs';
await registerEvalParity({name: 'binary64', profile: 'binary64', createSession: () => createWasmSession()});
