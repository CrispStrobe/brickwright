// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerDefinitions} from './compiler-definition-cases.mjs';
registerCompilerDefinitions({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
