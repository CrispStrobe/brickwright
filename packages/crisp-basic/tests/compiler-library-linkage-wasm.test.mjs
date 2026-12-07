// SPDX-License-Identifier: BSD-3-Clause
import {fileURLToPath} from 'node:url';
import {createWasmSession} from '../index.mjs';
import {loadLockedLibraries} from '../src/library-lock.mjs';
import {registerBinary64LibraryLinkage} from './compiler-library-linkage-runner.mjs';
registerBinary64LibraryLinkage({createSession: () => createWasmSession(),
    libraries: loadLockedLibraries({directory: fileURLToPath(new URL('../.build/lib', import.meta.url))})});
