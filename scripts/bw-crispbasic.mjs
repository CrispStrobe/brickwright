#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {mkdtemp, readFile, realpath, rename, rm, stat, writeFile} from 'node:fs/promises';
import {basename, dirname, join, resolve, sep} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {ackArtifactFormat, ackDiskImage, ackRouteFor, ackUsesPackagedCompiler, compileAck, validAckDosCom}
    from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {crispBasicConsoleRoute, crispBasicConsoleTargets, prepareCompiledBasic}
    from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {verifyAckPackage} from './package-ack-wasm.mjs';
import {packageCrispBasicCompiler} from './package-crispbasic-compiler.mjs';

const targets = [...crispBasicConsoleTargets, 'cpm'];
const help = `CrispBASIC offline compiler

  brickwright crispbasic build PROGRAM.bas --target ${targets.join('|')} --out FILE

EM22 and EM44 produce linked EM images for brickwright ack em-run.
CP/M and DOS 8086 produce .COM programs. PC/XT produces a bootable .IMG.
The bundled compilers use CrispBASIC’s portable-integer profile.
`;
const bundledAck = new URL('../overlay/scratch-gui/static/ack-wasm-cpm/', import.meta.url);
const basicSourceRoot = fileURLToPath(new URL('../packages/crisp-basic/', import.meta.url));
const sourceLimit = 512 * 1024;

async function build (file, target, out) {
    if (!/\.bas$/i.test(file) || !out || !targets.includes(target)) {
        throw new Error('Supply a .bas source, a supported --target, and --out FILE.');
    }
    const route = target === 'cpm' ? ackRouteFor('c', 'z80', 'cpm') : crispBasicConsoleRoute(null, target);
    if (!route || !ackUsesPackagedCompiler(route)) throw new Error(`The bundled compiler does not support ${target}.`);
    const sourcePath = await realpath(file);
    const sourceStat = await stat(sourcePath);
    if (!sourceStat.isFile() || sourceStat.size > sourceLimit) throw new Error('BASIC source must be a regular file of at most 512 KiB.');
    const output = resolve(out);
    const source = await readFile(sourcePath);
    if (source.length > sourceLimit) throw new Error('BASIC source exceeds 512 KiB.');
    const checkDestination = async () => {
        const existing = await stat(output).catch(error => {
            if (error.code !== 'ENOENT') throw error;
            return null;
        });
        if (existing?.dev === sourceStat.dev && existing.ino === sourceStat.ino) {
            throw new Error('The output path must differ from the BASIC source.');
        }
    };
    await checkDestination();
    await verifyAckPackage(fileURLToPath(bundledAck));
    const work = await mkdtemp(join(dirname(output), '.brickwright-crispbasic-'));
    try {
        const compiler = join(work, 'compiler');
        await packageCrispBasicCompiler({packageRoot: basicSourceRoot, destination: compiler});
        const sourceTarget = target === 'cpm' ? 'cpm8080' : route.sourceTarget ?? target;
        const built = await prepareCompiledBasic({source: source.toString('utf8'), device: sourceTarget,
            filename: basename(file), baseURL: pathToFileURL(compiler + sep)});
        const bytes = await compileAck(built.c, route, {
            loadCompiler: () => import(new URL('ack.mjs', bundledAck)),
            fetcher: () => { throw new Error('CrispBASIC needs the bundled ACK compiler.'); }
        });
        if (target === 'msdos86' && !validAckDosCom(bytes)) throw new Error('ACK returned an invalid DOS .COM program.');
        const staged = join(work, 'output');
        await writeFile(staged, ackArtifactFormat(route) === 'img' ? ackDiskImage(bytes) : bytes);
        await checkDestination();
        await rename(staged, output);
        console.log(`Wrote ${out} (${target})`);
    } finally {
        await rm(work, {recursive: true, force: true});
    }
}

try {
    const {positionals, values} = parseArgs({allowPositionals: true, options: {
        help: {short: 'h', type: 'boolean'}, target: {type: 'string'}, out: {short: 'o', type: 'string'}
    }});
    if (values.help || !positionals.length) console.log(help);
    else if (positionals[0] === 'build' && positionals.length === 2) await build(positionals[1], values.target, values.out);
    else throw new Error('Use brickwright crispbasic --help for build commands.');
} catch (error) {
    console.error(`CrispBASIC: ${error.message}`);
    process.exitCode = 2;
}
