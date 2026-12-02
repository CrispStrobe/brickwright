// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../src/native-session.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerInputPrompts} from './compiler-input-prompt-cases.mjs';

registerCompilerInputPrompts({name: 'native', createSession: () => createNativeSession(nativeOptions())});
