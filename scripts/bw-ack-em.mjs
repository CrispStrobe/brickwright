#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {mkdtemp, readFile, realpath, rename, rm, stat, writeFile} from 'node:fs/promises';
import {basename, dirname, extname, join, resolve, sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {Worker} from 'node:worker_threads';
import {verifyAckPackage} from './package-ack-wasm.mjs';
import {validAckLinuxExport} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {ACK_EM_MAX_IMAGE_BYTES, ACK_EM_MODELS, validateAckEmImage}
    from '../overlay/scratch-gui/static/ack-em22/runtime.mjs';

const bundled = new URL('../overlay/scratch-gui/static/ack-wasm-cpm/', import.meta.url);
const mib = 1024 * 1024;
const help = `ACK external EM

  bwlite ack em-build MODULE.e|MODULE.k [...] --out FILE [--target em44|linux386] [--optimize]
  bwlite ack em-run IMAGE [--stdin FILE]

Both commands accept --package DIRECTORY and --timeout-ms MILLISECONDS.
em-build links EM44 modules against ACK's C runtime (EM44 is the default output target).
em-run executes linked EM22, EM24 or EM44 images and returns the guest exit status.
Buffered stdin requires an ACK Wasm package with the full EM44 interpreter.
`;

async function readInput (path, limit) {
    const info = await stat(path);
    if (!info.isFile() || info.size > limit) throw new Error(`${path}: expected a regular file of at most ${limit} bytes`);
    const bytes = await readFile(path);
    if (bytes.length > limit) throw new Error(`${path}: input exceeds ${limit} bytes`);
    return bytes;
}

async function packageFor (directory) {
    if (directory === undefined) {
        const manifest = JSON.parse(await readFile(new URL('manifest.json', bundled), 'utf8'));
        return {url: bundled, manifest};
    }
    const root = resolve(directory);
    const manifest = await verifyAckPackage(root);
    return {url: pathToFileURL(root + sep), manifest};
}

async function writeArtifact (path, bytes, executable) {
    const work = await mkdtemp(join(dirname(path), '.bwlite-ack-em-'));
    try {
        const staged = join(work, 'artifact');
        await writeFile(staged, bytes, {mode: executable ? 0o755 : 0o666});
        await rename(staged, path);
    } finally {
        await rm(work, {recursive: true, force: true});
    }
}

async function build (paths, {out, target = 'em44', optimize, package: directory}, timeoutMs) {
    if (!out || !paths.length || paths.length > 32 || !['em44', 'linux386'].includes(target)) {
        throw new Error('Supply 1–32 EM44 modules, --out FILE, and a target of em44 or linux386.');
    }
    const inputs = await Promise.all(paths.map(path => realpath(path)));
    const destination = resolve(out);
    const physicalOutput = await realpath(destination).catch(error => {
        if (error.code !== 'ENOENT') throw error;
        return destination;
    });
    if (inputs.includes(physicalOutput)) throw new Error('The output path must differ from the input modules.');
    const files = Object.create(null);
    const entrypoints = [];
    let remaining = mib;
    for (const [index, path] of paths.entries()) {
        const extension = extname(path);
        const suffix = extension.toLowerCase();
        if (!['.e', '.k'].includes(suffix)) throw new Error(`${path}: expected a readable .e or compact .k EM module`);
        // Prefix names to preserve link order and avoid colliding object names.
        const name = basename(path, extension).replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 100);
        const entry = `module-${index + 1}-${name}${suffix}`;
        const bytes = await readInput(inputs[index], remaining);
        remaining -= bytes.length;
        files[entry] = bytes;
        entrypoints.push(entry);
    }
    const {url, manifest} = await packageFor(directory);
    const capability = manifest.capabilities?.externalEm;
    if (capability?.models?.em44?.word !== 4 || capability.models.em44.pointer !== 4 ||
        !capability.runtimes?.includes('c') || !capability.targets?.includes(target)) {
        throw new Error(`The ACK Wasm package does not support external EM44 for ${target}. Use --package with a qualified ACK release.`);
    }
    const {createCompiler} = await import(new URL('ack.mjs', url));
    const compiler = createCompiler({baseURL: url, timeoutMs});
    try {
        const {artifact, target: compiledTarget} = await compiler.compile({language: 'em', model: 'em44', runtime: 'c', target,
            files, entrypoints, optimize: optimize ? 1 : 0});
        if (!(artifact instanceof Uint8Array) || !artifact.length || compiledTarget !== target) {
            throw new Error('ACK returned an invalid artifact for this target.');
        }
        if (target === 'em44') validateAckEmImage(artifact, target);
        else if (!validAckLinuxExport(artifact, target)) throw new Error('ACK returned an invalid Linux i386 executable.');
        await writeArtifact(destination, artifact, target === 'linux386');
    } finally {
        compiler.dispose();
    }
}

function legacyRun (image, platform, timeoutMs) {
    return new Promise((complete, fail) => {
        const worker = new Worker(new URL('./lib/bw-ack-em-worker.mjs', import.meta.url), {
            workerData: {image, platform}, execArgv: []
        });
        let settled = false;
        const finish = (callback, value) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            void worker.terminate();
            callback(value);
        };
        const timer = setTimeout(() => finish(fail, new Error(`${platform.toUpperCase()} execution timed out.`)), timeoutMs);
        worker.on('message', ({output, error, status}) => {
            if (settled) return;
            if (output instanceof Uint8Array) process.stdout.write(output);
            else if (Number.isInteger(status)) finish(complete, status);
            else finish(fail, new Error(error || 'Invalid EM worker response.'));
        });
        worker.once('error', error => finish(fail, error));
        worker.once('exit', status => finish(fail, new Error(`EM worker exited with status ${status}.`)));
    });
}

async function run (path, {stdin, package: directory}, timeoutMs) {
    const image = await readInput(path, ACK_EM_MAX_IMAGE_BYTES);
    const platform = image.length >= 12 && Object.keys(ACK_EM_MODELS).find(name =>
        ACK_EM_MODELS[name].word === image.readUInt16LE(8) && ACK_EM_MODELS[name].pointer === image.readUInt16LE(10));
    if (!platform) throw new Error('Expected a linked ACK EM22, EM24 or EM44 image.');
    validateAckEmImage(image, platform);
    const {url, manifest} = await packageFor(directory);
    const fullEm = manifest.stages?.['/ack/lib/ack/em_int'] && manifest.files.some(file => file.path === 'em.mjs');
    if (platform !== 'em44' || !fullEm) {
        if (stdin !== undefined) throw new Error('Buffered stdin requires the full EM44 interpreter in an ACK Wasm package.');
        return legacyRun(image, platform, timeoutMs);
    }
    const {createEmRunner} = await import(new URL('em.mjs', url));
    const runner = createEmRunner({baseURL: url, timeoutMs});
    try {
        const input = stdin === undefined ? undefined : await readInput(stdin, mib);
        const result = await runner.run({artifact: image, stdin: input});
        process.stdout.write(result.stdout);
        process.stderr.write(result.stderr);
        return result.exitCode;
    } catch (error) {
        if (error.stdout) process.stdout.write(error.stdout);
        if (error.stderr) process.stderr.write(error.stderr);
        throw error;
    } finally {
        runner.dispose();
    }
}

try {
    const {values, positionals} = parseArgs({allowPositionals: true, options: {
        out: {type: 'string', short: 'o'}, target: {type: 'string'}, optimize: {type: 'boolean'},
        stdin: {type: 'string'}, package: {type: 'string'}, 'timeout-ms': {type: 'string'},
        help: {type: 'boolean', short: 'h'}
    }});
    const [command, ...paths] = positionals;
    if (values.help || !command) {
        console.log(help);
    } else {
        const timeoutMs = values['timeout-ms'] === undefined ? (command === 'em-build' ? 90000 : 15000) :
            Number(values['timeout-ms']);
        if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 300000) {
            throw new Error('--timeout-ms must be an integer from 1 to 300000.');
        }
        if (command === 'em-build' && values.stdin === undefined) {
            await build(paths, values, timeoutMs);
        } else if (command === 'em-run' && paths.length === 1 &&
            !['out', 'target', 'optimize'].some(name => Object.hasOwn(values, name))) {
            const status = await run(paths[0], values, timeoutMs);
            if (!Number.isInteger(status)) throw new Error('ACK returned an invalid guest exit status.');
            process.exitCode = status & 255;
        } else {
            throw new Error('Use bwlite ack em-build or bwlite ack em-run. See bwlite ack --help.');
        }
    }
} catch (error) {
    console.error(`ACK EM: ${error.message}`);
    if (error.diagnostics && !error.message.includes(error.diagnostics)) console.error(error.diagnostics);
    process.exitCode = 2;
}
