// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions, target} from './native-test-target.mjs';
import {registerEvalParity} from './compiler-eval-cases.mjs';
await registerEvalParity({name: 'native', profile: 'native-bbcsdl', architecture: target.architecture,
    createSession: () => createNativeSession(nativeOptions())});
