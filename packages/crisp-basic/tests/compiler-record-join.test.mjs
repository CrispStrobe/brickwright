// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerRecordJoin} from './compiler-record-join-cases.mjs';
registerCompilerRecordJoin({name: 'native', createSession: () => createNativeSession(nativeOptions())});
