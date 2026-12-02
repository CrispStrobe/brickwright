// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../src/native-session.mjs';
import {nativeOptions} from './native-test-target.mjs';
import {registerCompilerColour} from './compiler-colour-cases.mjs';

registerCompilerColour({name: 'native', createSession: () => createNativeSession(nativeOptions())});
