// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../src/native-session.mjs';
import {nativeOptions, target} from './native-test-target.mjs';
import {registerCompilerOnError} from './compiler-on-error-cases.mjs';
registerCompilerOnError({name: 'native', createSession: () => createNativeSession(nativeOptions()),
    armv7Native: target.name === 'linux-armv7', binary64Arithmetic: target.architecture !== 'x64'});
