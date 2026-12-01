// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerDefinitions} from './compiler-definition-cases.mjs';
registerCompilerDefinitions({name: 'native', createSession: () => createNativeSession(nativeOptions())});
