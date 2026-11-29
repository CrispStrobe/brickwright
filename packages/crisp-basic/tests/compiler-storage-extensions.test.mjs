// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions, target} from './native-test-target.mjs';
import {registerCompilerStorage} from './compiler-storage-cases.mjs';
registerCompilerStorage({name:'native storage extensions', createSession: () => createNativeSession(nativeOptions()),
    saturatingSlice: target.name === 'linux-arm64'});
