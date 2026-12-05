// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerControlForms} from './compiler-control-forms-cases.mjs';
registerCompilerControlForms({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
