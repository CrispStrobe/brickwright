// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerPrivate} from './compiler-private-cases.mjs';
registerCompilerPrivate({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
