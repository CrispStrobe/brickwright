// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../browser.mjs';
import {checkSlimPrograms} from './helpers/electron-starter-slim.mjs';

await checkSlimPrograms('WASM', () => createWasmSession({sound: false}));
