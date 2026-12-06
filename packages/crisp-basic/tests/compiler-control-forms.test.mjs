// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerControlForms} from './compiler-control-forms-cases.mjs';
registerCompilerControlForms({name: 'native', native: true, createSession: () => createNativeSession(nativeOptions())});
