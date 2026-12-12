// SPDX-License-Identifier: BSD-3-Clause
// LLVM-08b: compiled CrispBASIC entirely in the browser. The bundled CrispBASIC
// compiler exports C99 for its wasm32-wasi target (binary64 profile); the
// CrispLLVM pack compiles it with the wasm32-wasi-console profile (wasi-libc,
// setjmp for error trapping); the program runs in the adapter's WASI Worker.
import {llvmPackRecord} from './llvm-pack.js';

export const BASIC_LLVM_PROFILE = 'crispbasic-clang';
export const BASIC_C_FILENAME = 'program.c';

export const llvmBasicAvailable = (record = llvmPackRecord()) =>
    Boolean(record && Array.isArray(record.targets) && record.targets.includes('wasm32-wasi-console'));

const importCompiler = url => import(/* webpackIgnore: true */ url);

/** BASIC source -> the generated C99 for wasm32-wasi (throws the compiler's own errors). */
export async function exportBasicForWasi (source, {filename = 'editor.bas', baseURL, loadCompiler = importCompiler} = {}) {
    const url = new URL('src/compiler/index.mjs', baseURL ||
        new URL('static/crispbasic-compiler/', globalThis.document?.baseURI || globalThis.location?.href)).href;
    const compiler = await loadCompiler(url);
    if (typeof compiler.compileSource !== 'function') throw new Error('The staged BASIC compiler has no compileSource entrypoint.');
    return compiler.compileSource(source, {filename, target: 'wasm32-wasi'});
}

/** A runtime error the generated program reports on stderr: "BASIC line 12: message". */
export function basicRuntimeError (stderr) {
    const m = /BASIC line (\d+): ([^\n]+)/.exec(String(stderr || ''));
    return m ? {line: Number(m[1]), message: m[2].trim()} : null;
}
