// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerData} from './compiler-data-cases.mjs';
registerCompilerData({name:'native DATA', createSession: () => createNativeSession(nativeOptions())});
