// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerStorage} from './compiler-storage-cases.mjs';
registerCompilerStorage({name:'binary64 storage extensions', numericProfile:'binary64', createSession: () => createWasmSession()});
