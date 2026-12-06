// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions, target} from './native-test-target.mjs';
import {registerCompilerPhysicalIf} from './compiler-physical-if-cases.mjs';
registerCompilerPhysicalIf({name: 'native', createSession: () => createNativeSession(nativeOptions()),
    saturatingIntegerConversions: target.architecture === 'arm64'});
