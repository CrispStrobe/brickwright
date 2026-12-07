// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerCompilerRecordJoin} from './compiler-record-join-cases.mjs';
registerCompilerRecordJoin({name: 'binary64', numericProfile: 'binary64', createSession: () => createWasmSession()});
