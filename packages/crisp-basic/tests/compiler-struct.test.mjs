// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../src/native-session.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerStructs} from './compiler-struct-cases.mjs';
registerCompilerStructs({name: 'native', createSession: () => createNativeSession(nativeOptions())});
