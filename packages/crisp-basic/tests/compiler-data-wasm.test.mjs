// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerData} from './compiler-data-cases.mjs';
registerCompilerData({name:'binary64 DATA', numericProfile:'binary64', createSession: () => createWasmSession()});
