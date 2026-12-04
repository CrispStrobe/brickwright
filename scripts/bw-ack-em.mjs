#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {mkdtemp, readFile, realpath, rename, rm, stat, writeFile} from 'node:fs/promises';
import {basename, dirname, extname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {Worker} from 'node:worker_threads';
import {verifyAckPackage} from './package-ack-wasm.mjs';
import {
    ACK_PLATFORMS, ACK_SOURCE_LANGUAGES, ackArtifactExportRoutes, ackArtifactFormat, ackDiskImage,
    ackRouteFor, ackUsesPackagedCompiler, compileAck, compileAckProject, validAckLinuxExport, validAckPc86Image, validAckDosCom
} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {ACK_EM_MAX_IMAGE_BYTES, readAckEmImagePlatform, validateAckEmImage}
    from '../overlay/scratch-gui/static/ack-em22/runtime.mjs';

const bundled = new URL('../overlay/scratch-gui/static/ack-wasm-cpm/', import.meta.url);
const mib = 1024 * 1024;
const emTargets = {em22: ['em22', 'cpm', 'pc86', 'msdos86'], em44: ['em44', 'linux386']};
const sourceLanguages = new Map([
    ['.c', 'c'],
    ...Object.entries(ACK_SOURCE_LANGUAGES).filter(([, info]) => !info.model)
        .map(([lang, info]) => [`.${info.suffix}`, lang]),
    ['.p', 'pascal'],
    ['.8', 'algol68']
]);
const help = `ACK offline compiler and EM runner

  brickwright ack build SOURCE [...] --target TARGET --out FILE [--optimize]
      [--include FILE]... [--root DIRECTORY]
  brickwright ack em-build MODULE.e|MODULE.k [...] --out FILE
      [--model em22|em44] [--target em22|cpm|pc86|msdos86|em44|linux386] [--optimize]
  brickwright ack em-run IMAGE [--stdin FILE]

All commands accept --package DIRECTORY and --timeout-ms MILLISECONDS.
build compiles ${[...sourceLanguages.keys()].join(', ')} source with the bundled ACK compiler.
It supports packaged Code targets such as cpm, msdos86, pc86, em22, em24, em44 and mcs51.
em-build links EM22 or EM44 modules against ACK's C runtime. The default is EM44.
EM22 can produce an EM22 image, an 8080 CP/M .COM, a PC/XT boot image, or a DOS 8086 .COM.
em-run executes linked EM22, EM24 or EM44 images and returns the guest exit status.
Buffered stdin is available for images supported by the package's full EM interpreter.
`;

async function readInput (path, limit, info) {
    info ??= await stat(path);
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

async function readSourceInputs (paths, includes, root) {
    const sourceRoot = resolve(root ?? '.');
    const project = paths.length > 1 || includes.length > 0 || root !== undefined;
    const files = Object.create(null);
    const entrypoints = [];
    const originals = [];
    const fromUtf8 = new TextDecoder('utf-8', {fatal: true});
    let remaining = mib;
    for (const [index, path] of [...paths, ...includes].entries()) {
        const source = index < paths.length;
        const hostPath = resolve(sourceRoot, path);
        const relativePath = relative(sourceRoot, hostPath);
        if (project && (!relativePath || relativePath === '..' || relativePath.startsWith(`..${sep}`) ||
            isAbsolute(relativePath))) {
            throw new Error(`${path}: project inputs must be inside --root.`);
        }
        let name = project ? relativePath.split(sep).join('/') : basename(path);
        if (project && source) {
            const suffix = extname(name);
            name = name.slice(0, -suffix.length) + suffix.toLowerCase();
        }
        if (Object.hasOwn(files, name)) throw new Error(`${name}: duplicate ACK project input.`);
        const actualPath = await realpath(hostPath);
        const info = await stat(actualPath);
        const bytes = await readInput(actualPath, source ? Math.min(512 * 1024, remaining) : remaining, info);
        originals.push(info);
        remaining -= bytes.length;
        if (source) entrypoints.push(name);
        files[name] = source ? fromUtf8.decode(bytes) : bytes;
    }
    return {project, files, entrypoints, originals};
}

async function buildSource (paths, {out, target, optimize, include: includes = [], root, package: directory}, timeoutMs) {
    if (!out || !target || paths.length < 1 || paths.length > 32 || paths.length + includes.length > 128) {
        throw new Error('Supply 1–32 source files, up to 128 inputs total, --target TARGET and --out FILE.');
    }
    const lang = sourceLanguages.get(extname(paths[0]).toLowerCase());
    if (!lang) throw new Error(`Choose an ACK source file (${[...sourceLanguages.keys()].join(', ')}).`);
    if (paths.some(path => sourceLanguages.get(extname(path).toLowerCase()) !== lang)) {
        throw new Error('All ACK project sources must use the same language.');
    }
    const device = Object.hasOwn(ACK_PLATFORMS, target) ? ACK_PLATFORMS[target].device : undefined;
    const route = ackRouteFor(lang, device, target) ??
        ackArtifactExportRoutes(lang).find(candidate => candidate.platform === target);
    if (!route || !ackUsesPackagedCompiler(route)) {
        throw new Error(`The offline ACK compiler does not support ${lang} for ${target}.`);
    }

    const {project, files, entrypoints, originals} = await readSourceInputs(paths, includes, root);
    const destination = resolve(out);
    const checkDestination = async () => {
        const existing = await stat(destination).catch(error => {
            if (error.code !== 'ENOENT') throw error;
            return null;
        });
        if (existing && originals.some(info => existing.dev === info.dev && existing.ino === info.ino)) {
            throw new Error('The output path must differ from the input source or include files.');
        }
    };
    await checkDestination();
    const {url, manifest} = await packageFor(directory);
    if (!manifest.capabilities.targetDetails?.[target]?.languages?.includes(route.language)) {
        throw new Error(`The selected ACK package does not support ${lang} for ${target}.`);
    }

    const {createCompiler} = await import(new URL('ack.mjs', url));
    const options = {
        optimize: optimize ? 1 : 0,
        loadCompiler: () => ({createCompiler: () => createCompiler({baseURL: url, timeoutMs})}),
        fetcher: () => { throw new Error('ACK build requires an offline compiler.'); }
    };
    const [main] = entrypoints;
    const artifact = project ? await compileAckProject(files, entrypoints, route, options) :
        await compileAck(files[main], route, {...options, filename: main});
    if (target === 'cpm' && artifact.length > 0xe400 - 0x0100) {
        throw new Error('ACK returned a .COM that exceeds the CP/M transient program area.');
    }
    if ((target === 'cpm' || target === 'msdos86') && !validAckDosCom(artifact)) {
        throw new Error(`ACK returned an invalid ${target} .COM program.`);
    }
    await checkDestination();
    await writeArtifact(destination, target === 'pc86' ? ackDiskImage(artifact) : artifact,
        ackArtifactFormat(route) === 'elf');
}

function supportsExternalEm (manifest, model, target) {
    const external = manifest.capabilities?.externalEm;
    const profile = external?.models?.[model];
    const size = model === 'em22' ? 2 : 4;
    return profile?.word === size && profile.pointer === size && external.runtimes?.includes('c') &&
        (profile.targets ?? (model === 'em44' ? external.targets : []))?.includes(target);
}

async function build (paths, {out, target: requestedTarget, model: requestedModel, optimize, package: directory}, timeoutMs) {
    if (!out || !paths.length || paths.length > 32) {
        throw new Error('Supply 1–32 .e or .k modules and --out FILE.');
    }
    const model = requestedModel ?? (emTargets.em22.includes(requestedTarget) ? 'em22' : 'em44');
    const target = requestedTarget ?? model;
    if (!Object.hasOwn(emTargets, model) || !emTargets[model].includes(target)) {
        throw new Error('Use an EM22 module for em22, cpm, pc86 or msdos86, or an EM44 module for em44 or linux386.');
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
    if (!supportsExternalEm(manifest, model, target)) {
        throw new Error(`The ACK Wasm package does not support external ${model.toUpperCase()} for ${target}. Use --package with a qualified ACK release.`);
    }
    const {createCompiler} = await import(new URL('ack.mjs', url));
    const compiler = createCompiler({baseURL: url, timeoutMs});
    try {
        const {artifact, target: compiledTarget} = await compiler.compile({language: 'em', model, runtime: 'c',
            target, files, entrypoints, optimize: optimize ? 1 : 0});
        if (!(artifact instanceof Uint8Array) || !artifact.length || compiledTarget !== target) {
            throw new Error('ACK returned an invalid artifact for this target.');
        }
        if (target === model) validateAckEmImage(artifact, target);
        else if (target === 'cpm' && artifact.length > 0xff00) throw new Error('ACK returned an oversized CP/M .COM.');
        else if (target === 'pc86' && !validAckPc86Image(artifact)) throw new Error('ACK returned an invalid PC/XT boot image.');
        else if (target === 'msdos86' && !validAckDosCom(artifact)) throw new Error('ACK returned an invalid DOS .COM program.');
        else if (target === 'linux386' && !validAckLinuxExport(artifact, target)) {
            throw new Error('ACK returned an invalid Linux i386 executable.');
        }
        await writeArtifact(destination, target === 'pc86' ? ackDiskImage(artifact) : artifact, target === 'linux386');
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
    const platform = readAckEmImagePlatform(image);
    const {url, manifest} = await packageFor(directory);
    const fullEm = manifest.stages?.['/ack/lib/ack/em_int'] && manifest.files.some(file => file.path === 'em.mjs');
    const fullModel = platform === 'em44' || (platform === 'em22' && supportsExternalEm(manifest, platform, platform));
    if (!fullModel || !fullEm) {
        if (stdin !== undefined) throw new Error(`Buffered stdin requires a full ${platform.toUpperCase()} interpreter in an ACK Wasm package.`);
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

let command;
try {
    const {values, positionals} = parseArgs({allowPositionals: true, options: {
        out: {type: 'string', short: 'o'}, model: {type: 'string'}, target: {type: 'string'}, optimize: {type: 'boolean'},
        stdin: {type: 'string'}, package: {type: 'string'}, 'timeout-ms': {type: 'string'},
        include: {type: 'string', multiple: true}, root: {type: 'string'},
        help: {type: 'boolean', short: 'h'}
    }});
    const paths = positionals.slice(1);
    [command] = positionals;
    if (values.help || !command) {
        console.log(help);
    } else {
        const timeoutMs = values['timeout-ms'] === undefined ? (command === 'em-run' ? 15000 : 90000) :
            Number(values['timeout-ms']);
        if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 300000) {
            throw new Error('--timeout-ms must be an integer from 1 to 300000.');
        }
        const sourceOptions = values.include !== undefined || values.root !== undefined;
        if (command === 'build' && values.stdin === undefined && values.model === undefined) {
            await buildSource(paths, values, timeoutMs);
        } else if (command === 'em-build' && values.stdin === undefined && !sourceOptions) {
            await build(paths, values, timeoutMs);
        } else if (command === 'em-run' && paths.length === 1 && !sourceOptions &&
            !['out', 'model', 'target', 'optimize'].some(name => Object.hasOwn(values, name))) {
            const status = await run(paths[0], values, timeoutMs);
            if (!Number.isInteger(status)) throw new Error('ACK returned an invalid guest exit status.');
            process.exitCode = status & 255;
        } else {
            throw new Error('Use brickwright ack build, em-build or em-run. See brickwright ack --help.');
        }
    }
} catch (error) {
    console.error(`${command === 'build' ? 'ACK build' : 'ACK EM'}: ${error.message}`);
    if (typeof error.diagnostics === 'string' && !error.message.includes(error.diagnostics)) {
        console.error(error.diagnostics);
    }
    process.exitCode = 2;
}
