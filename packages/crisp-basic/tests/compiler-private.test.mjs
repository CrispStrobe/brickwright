// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerPrivate} from './compiler-private-cases.mjs';
registerCompilerPrivate({name: 'native', createSession: () => createNativeSession(nativeOptions())});
