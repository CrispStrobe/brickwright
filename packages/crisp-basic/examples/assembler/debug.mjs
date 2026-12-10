// SPDX-License-Identifier: BSD-3-Clause
import {readFileSync, readSync, writeSync} from 'node:fs';
import {runCompiledWasm} from '../../src/compiled-wasm.mjs';
import {guestModules} from '../../src/assembler/format.mjs';
import {mixedDebugger} from './debugger.mjs';

if (process.argv.length !== 3) throw new Error('Usage: node examples/assembler/debug.mjs program.wasm');
const bytes = readFileSync(process.argv[2]);
const imports = WebAssembly.Module.imports(new WebAssembly.Module(bytes));
const assembler = Object.keys(guestModules).find(cpu => imports.some(item => item.module === guestModules[cpu]));
if (!assembler || !imports.some(item => item.module === 'crispbasic_debug'))
    throw new Error('Compile with --target wasm32-wasi --assembler nmos6502 (or w65c02 or z80) --debug');

function read() {
    writeSync(2, '> ');
    const byte = Buffer.alloc(1);
    let line = '';
    while (readSync(0, byte, 0, 1, null)) {
        if (byte[0] === 10) return line;
        if (byte[0] !== 13) line += String.fromCharCode(byte[0]);
        if (line.length > 128) throw new Error('Debugger command too long');
    }
    return 'c';
}
function write(message) { writeSync(2, message + '\n'); }
write('Enter ? for commands. BASIC stops before execution and CPU steps stop after execution.');
try {
    const result = await runCompiledWasm(bytes, {
        ...mixedDebugger({read, write, assembler}),
        onStdout: chunk => process.stdout.write(chunk),
        onStderr: chunk => process.stderr.write(chunk)
    });
    process.exitCode = result.exitCode;
} catch (error) {
    write(error.message);
    process.exitCode = 1;
}
