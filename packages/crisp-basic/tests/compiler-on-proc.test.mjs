// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../src/native-session.mjs';
import {nativeOptions, target} from './native-test-target.mjs';
import {registerCompilerOnProcedure} from './compiler-on-proc-cases.mjs';
registerCompilerOnProcedure({name: 'native', createSession: () => createNativeSession(nativeOptions()),
    saturatingIntegerConversions: target.architecture === 'arm64'});
