// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerPhysicalIf} from './compiler-physical-if-cases.mjs';
registerCompilerPhysicalIf({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
