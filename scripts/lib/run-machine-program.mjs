// SPDX-License-Identifier: BSD-3-Clause
import {constants} from 'node:fs';
import {open} from 'node:fs/promises';
import {basename} from 'node:path';
import {parseArgs} from 'node:util';
import {readLocalCodeProgramBytes} from '../../overlay/scratch-gui/src/lib/bw-machines/local-code-program.js';

const stepLimit = 20_000_000;
const inputLimit = 64 * 1024;

async function withRegularFile (path, useFile) {
    const file = await open(path, constants.O_RDONLY | constants.O_NONBLOCK);
    try {
        const stats = await file.stat();
        if (!stats.isFile()) throw new Error(`${path} must be a regular file.`);
        const {size} = stats;
        return await useFile({
            name: basename(path),
            size,
            async arrayBuffer () {
                const bytes = new Uint8Array(size + 1);
                let length = 0;
                while (length < bytes.length) {
                    const {bytesRead} = await file.read(bytes, length, bytes.length - length);
                    if (!bytesRead) break;
                    length += bytesRead;
                }
                return bytes.buffer.slice(0, length);
            }
        });
    } finally {
        await file.close();
    }
}

export async function runMachineProgram (argv, out, err) {
    const {values, positionals} = parseArgs({
        args: argv,
        allowPositionals: true,
        options: {target: {type: 'string'}, stdin: {type: 'string'}, 'max-steps': {type: 'string'}}
    });
    const {target, stdin, 'max-steps': budget = String(stepLimit)} = values;
    if (positionals.length !== 1 || !['msdos86', 'cpm'].includes(target)) {
        throw new Error('Supply one .COM program and --target msdos86 or --target cpm.');
    }
    const maxSteps = Number(budget);
    if (!/^\d+$/.test(budget) || maxSteps < 1 || maxSteps > stepLimit) {
        throw new Error(`--max-steps must be an integer from 1 to ${stepLimit}.`);
    }
    const bytes = await withRegularFile(positionals[0], file => readLocalCodeProgramBytes(file, target));
    const keys = stdin === undefined ? [] : await withRegularFile(stdin, async file => {
        if (file.size > inputLimit) throw new Error('--stdin must be at most 64 KiB.');
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (bytes.length !== file.size) throw new Error('The input file size changed while reading it.');
        return Array.from(bytes);
    });

    const opts = {bytes, keys, maxSteps};
    let result;
    if (target === 'msdos86') {
        const {runDosProgram} = await import('../../packages/scratch-gui/src/lib/bw-debug/dos-compile.js');
        result = await runDosProgram(opts);
    } else {
        const {runCpmProgram} = await import('../../packages/scratch-gui/src/lib/bw-debug/cpm-compile.js');
        result = await runCpmProgram(opts);
    }
    out(result.screen);
    if (result.stdoutTruncated) err('machine-manager: CP/M console output was truncated by the emulator.\n');
    if (result.exhausted) {
        err(`machine-manager: program reached the instruction limit (${maxSteps}).\n`);
        return 124;
    }
    return result.terminated ? result.exitCode : 1;
}
