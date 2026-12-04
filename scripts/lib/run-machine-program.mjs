// SPDX-License-Identifier: BSD-3-Clause
import {constants} from 'node:fs';
import {link, mkdtemp, open, rm, writeFile} from 'node:fs/promises';
import {basename, dirname, join} from 'node:path';
import {parseArgs} from 'node:util';
import {normalizeComArguments} from '../../overlay/scratch-gui/src/lib/bw-debug/cpm-z80.js';
import {readLocalCodeProgramBytes} from '../../overlay/scratch-gui/src/lib/bw-machines/local-code-program.js';

const stepLimit = 20_000_000;
const inputLimit = 64 * 1024;
const mountLimit = 8 * 1024 * 1024;
const guestFileName = /^[A-Z0-9!#$%&'()@^_{}~`-]{1,8}(?:\.[A-Z0-9!#$%&'()@^_{}~`-]{1,3})?$/i;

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

function fileMapping (value, option) {
    const separator = value.indexOf('=');
    const name = value.slice(0, separator);
    if (separator <= 0 || !guestFileName.test(name) || separator === value.length - 1) {
        throw new Error(`${option} needs GUEST=HOST with a guest 8.3 file name.`);
    }
    return {name: name.toUpperCase(), path: value.slice(separator + 1)};
}

async function readFileBytes (file, limit, limitMessage) {
    if (file.size > limit) throw new Error(limitMessage);
    const bytes = new Uint8Array(await file.arrayBuffer());
    if (bytes.length !== file.size) throw new Error(`The size of ${file.name} changed while reading it.`);
    return bytes;
}

async function readMountedFiles (mappings) {
    let remaining = mountLimit;
    const files = new Map();
    for (const {name, path} of mappings) {
        if (files.has(name)) throw new Error(`Guest file ${name} is mounted more than once.`);
        const bytes = await withRegularFile(path, file =>
            readFileBytes(file, remaining, '--mount files must total at most 8 MiB.'));
        files.set(name, bytes);
        remaining -= bytes.length;
    }
    return files;
}

async function extractFile (files, {name, path}) {
    const savedName = files.has(name) ? name : [...files.keys()].find(key => key.toUpperCase() === name);
    if (savedName === undefined) throw new Error(`Guest file ${name} was not present at exit.`);
    const work = await mkdtemp(join(dirname(path), '.brickwright-extract-'));
    try {
        const staged = join(work, 'output');
        await writeFile(staged, files.get(savedName));
        // Publish the completed file with a single operation that preserves existing destinations.
        await link(staged, path).catch(error => {
            if (error.code === 'EEXIST') throw new Error(`Extraction destination already exists: ${path}`);
            throw error;
        });
    } finally {
        await rm(work, {recursive: true, force: true});
    }
}

export async function runMachineProgram (argv, out, err) {
    const {values, positionals} = parseArgs({
        args: argv,
        allowPositionals: true,
        options: {
            target: {type: 'string'}, stdin: {type: 'string'}, args: {type: 'string'}, 'max-steps': {type: 'string'},
            mount: {type: 'string', multiple: true, default: []},
            extract: {type: 'string', multiple: true, default: []}
        }
    });
    const {target, stdin, 'max-steps': budget = String(stepLimit)} = values;
    if (positionals.length !== 1 || !['msdos86', 'cpm'].includes(target)) {
        throw new Error('Supply one .COM program and --target msdos86 or --target cpm.');
    }
    const maxSteps = Number(budget);
    if (!/^\d+$/.test(budget) || maxSteps < 1 || maxSteps > stepLimit) {
        throw new Error(`--max-steps must be an integer from 1 to ${stepLimit}.`);
    }
    if (values.extract.length > 1) throw new Error('Supply at most one --extract mapping.');
    const [extraction] = values.extract.map(value => fileMapping(value, '--extract'));
    const mounts = values.mount.map(value => fileMapping(value, '--mount'));
    const args = values.args === undefined ? undefined : normalizeComArguments(values.args);
    const bytes = await withRegularFile(positionals[0], file => readLocalCodeProgramBytes(file, target));
    const input = stdin === undefined ? [] : await withRegularFile(stdin, file =>
        readFileBytes(file, inputLimit, '--stdin must be at most 64 KiB.'));
    const files = await readMountedFiles(mounts);

    const opts = {bytes, keys: Array.from(input), args, maxSteps, files};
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
    if (!result.terminated) return 1;
    if (result.exitCode === 0 && extraction) await extractFile(result.files, extraction);
    return result.exitCode;
}
