// SPDX-License-Identifier: BSD-3-Clause
import {createNativeSession} from '../index.mjs';
import {nativeOptions, target} from './native-test-target.mjs';
import {registerArrayExpressions} from './compiler-array-expression-cases.mjs';
registerArrayExpressions({name: 'native', createSession: () => createNativeSession(nativeOptions()),
    binary64Arithmetic: target.architecture !== 'x64'});
