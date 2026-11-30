// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerArrayQueries} from './compiler-array-query-cases.mjs';
registerCompilerArrayQueries({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
