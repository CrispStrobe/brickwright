// SPDX-License-Identifier: BSD-3-Clause
// Native-compiled binary64 C against the BBCSDL WASM reference (binary64 profile).
import {createWasmSession} from '../index.mjs';
import {registerWideIntegerParity, restoredBindingCases, wideIntegerBinary64Cases, wideIntegerCases}
    from './compiler-wide-integer-cases.mjs';
registerWideIntegerParity({name: 'binary64 / WASM', numericProfile: 'binary64', createSession: () => createWasmSession(),
    fixtures: [...wideIntegerCases, ...wideIntegerBinary64Cases, ...restoredBindingCases]});
