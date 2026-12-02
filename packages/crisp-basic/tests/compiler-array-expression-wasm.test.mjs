// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerArrayExpressions} from './compiler-array-expression-cases.mjs';
registerArrayExpressions({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
