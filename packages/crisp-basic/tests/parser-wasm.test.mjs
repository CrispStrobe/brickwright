// SPDX-License-Identifier: BSD-3-Clause
import {createWasmSession} from '../index.mjs';
import {registerParserSyntax} from './parser-syntax-cases.mjs';
registerParserSyntax({name: 'WASM parser', createSession: () => createWasmSession()});
