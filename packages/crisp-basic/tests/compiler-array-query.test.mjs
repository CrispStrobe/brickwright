// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions, target} from './native-test-target.mjs';
import {registerCompilerArrayQueries} from './compiler-array-query-cases.mjs';
registerCompilerArrayQueries({name: 'native', createSession: () => createNativeSession(nativeOptions()),
    binary64Accumulation: target.architecture !== 'x64'});
