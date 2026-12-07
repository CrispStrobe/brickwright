// SPDX-License-Identifier: BSD-3-Clause
import {dirname, join} from 'node:path';
import {createNativeSession} from '../src/native-session.mjs';
import {loadLockedLibraries} from '../src/library-lock.mjs';
import {executable, nativeOptions} from './native-test-target.mjs';
import {registerNativeLibraryLinkage} from './compiler-library-linkage-runner.mjs';
// The reference's @lib$ is lib/ beside its executable; the compiled program
// links the same bytes, checked against the lock.
registerNativeLibraryLinkage({createSession: () => createNativeSession(nativeOptions()),
    libraries: loadLockedLibraries({directory: join(dirname(executable), 'lib')})});
