#!/usr/bin/env node
// Native Cowgol artifacts use the same compiler client and image validation as
// the Code tab. Source conversion stays in brickwright convert/compile.
import {createRequire} from 'node:module';
import {spawnSync} from 'node:child_process';
import {readFile, writeFile, mkdtemp, rename, rm, realpath} from 'node:fs/promises';
import {basename, dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createCowgolWasmToolchain} from '../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js';
import {parseArgs} from 'node:util';
import {compileCowgol, COWGOL_COMPILE_ENDPOINT, COWGOL_COMPILE_TARGETS} from
    '../overlay/scratch-gui/src/lib/bw-lang/cowgol-compile.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const guiRequire = createRequire(join(root, 'packages/scratch-gui/package.json'));
const help = `Native Cowgol builds

  brickwright cowgol targets
  brickwright cowgol build PROGRAM.cow|.cowgol|.bw|.sb3 --target TARGET --out FILE
      [--endpoint URL] [--timeout-ms MILLISECONDS]
  brickwright cowgol em-build PROGRAM.cow|.cowgol --cowgol-dir DIRECTORY --out FILE
      [--model em22|em44] [--target em22|cpm|pc86|msdos86|stc89c52rc|em44|linux386] [--emit-em FILE]
      [--bindir DIRECTORY] [-I DIRECTORY] [--optimize] [--package DIRECTORY | --native-ack FILE]
      [--timeout-ms MILLISECONDS]

Full .cow/.cowgol source is compiled directly, including language features
outside the Blocks reader. .bw and .sb3 inputs use the checked native generator.
The cowgol-cgen target exports C and requires .cow/.cowgol input.

CP/M uses the bundled offline compiler unless an endpoint is explicitly configured.
Other targets require --endpoint or BWLITE_COWGOL_ENDPOINT.
em-build uses host EM stages from a trusted Cowgol checkout and ACK Wasm to link
an EM44 image by default. EM22 can also target 8080 CP/M, a PC/XT boot image, or DOS 8086.
STC89C52RC uses the native ACK STC89 SDK supplied with --native-ack.
EM44 can target Linux i386. --emit-em saves the readable module alongside the linked output.
--timeout-ms sets the packaged ACK link deadline (90000 by default).
--timeout-ms defaults to 120000 (1..300000). -o is an alias for --out.
An output path is required. Refused or invalid builds preserve an existing file.
This command builds an artifact; it does not flash a board or launch a machine.
`;

async function sourceForBuild (file, target) {
    const extension = extname(file).toLowerCase();
    const input = await readFile(file);
    if (['.cow', '.cowgol'].includes(extension)) return input.toString('utf8');
    if (!['.bw', '.sb3'].includes(extension)) {
        throw new Error('Cowgol build input must be .cow, .cowgol, .bw or .sb3');
    }
    if (target === 'cowgol-cgen') {
        throw new Error('C export requires .cow or .cowgol source; choose a native target for checked Blocks builds');
    }
    const {default: SB3Creator} = await import('../packages/scratch-gui/src/lib/sb3-creator.js');
    const creator = new SB3Creator();
    let project;
    if (extension === '.sb3') {
        const zip = await guiRequire('jszip').loadAsync(input);
        const entry = zip.file('project.json');
        if (!entry) throw new Error(`${file}: missing project.json`);
        // Feed the actual graph to the generator. A decompile/reparse pass could
        // discard an unsupported block before the native profile can refuse it.
        project = JSON.parse(await entry.async('string'));
    } else {
        creator.parse(input.toString('utf8'));
        if (creator.warnings.length) throw new Error(`Cowgol generation refused: ${creator.warnings.join('; ')}`);
        project = creator.project;
    }
    const generated = creator.generateCowgol(project, {target});
    if (!generated.ok) {
        throw new Error(`Cowgol generation refused: ${(generated.reasons || []).join('; ') || 'unsupported program'}`);
    }
    for (const warning of generated.warnings || []) console.error(`warning: ${warning}`);
    return generated.cowgol;
}

async function saveArtifact (destination, bytes) {
    // The temporary file shares the output filesystem: an atomic rename is the
    // only step that replaces a previous successful artifact.
    const work = await mkdtemp(join(dirname(destination), '.bwlite-cowgol-'));
    try {
        const staged = join(work, basename(destination));
        await writeFile(staged, bytes);
        await rename(staged, destination);
    } finally {
        await rm(work, {recursive: true, force: true});
    }
}

function buildEm (file, values) {
    if (!/\.(cow|cowgol)$/i.test(file) || !values.out || !values['cowgol-dir']) {
        throw new Error('Use brickwright cowgol em-build PROGRAM.cow --cowgol-dir DIRECTORY --out FILE');
    }
    if (values.target === 'stc89c52rc') return buildStc89(file, values);
    const destinations = {em22: ['em22', 'cpm', 'pc86', 'msdos86'], em44: ['em44', 'linux386']};
    const model = values.model ?? (destinations.em22.includes(values.target) ? 'em22' : 'em44');
    const target = values.target ?? model;
    if (values.endpoint !== undefined || !Object.hasOwn(destinations, model) || !destinations[model].includes(target)) {
        throw new Error('Cowgol EM builds use a local checkout. Select em22, cpm, pc86 or msdos86 for EM22, or em44 or linux386 for EM44.');
    }
    if (values['native-ack'] !== undefined) throw new Error('--native-ack requires --target stc89c52rc.');
    const limit = values['timeout-ms'] ?? '90000';
    if (!Number.isSafeInteger(Number(limit)) || Number(limit) < 1 || Number(limit) > 300000) {
        throw new Error('--timeout-ms must be an integer from 1 to 300000');
    }
    const checkout = resolve(values['cowgol-dir']);
    const driver = join(checkout, 'scripts', 'build-em.py');
    const bindir = resolve(values.bindir ?? join(checkout, 'bin'));
    const ack = [process.execPath, join(root, 'scripts', 'bw-ack-em.mjs'), 'em-build',
        '--model', model, '--target', target, '--timeout-ms', limit];
    if (values.package !== undefined) ack.push('--package', resolve(values.package));
    if (values.optimize) ack.push('--optimize');
    const plan = {
        driver, bindir, source: resolve(file), out: resolve(values.out), model, target, ack,
        emitEm: values['emit-em'] === undefined ? null : resolve(values['emit-em']),
        includes: (values.include ?? []).map(path => resolve(path)),
        packageDir: resolve(values.package ?? join(root, 'overlay/scratch-gui/static/ack-wasm-cpm'))
    };
    const result = spawnSync('python3', ['-B', join(root, 'scripts', 'bw-cowgol-em-source.py')], {
        input: JSON.stringify(plan), stdio: ['pipe', 'inherit', 'inherit']
    });
    reportBuild(result, values.out, target);
}

function reportBuild (result, output, target) {
    if (result.error) throw result.error;
    if (result.signal) throw new Error(`Cowgol EM build terminated by ${result.signal}`);
    process.exitCode = result.status;
    if (result.status === 0) console.log(`Wrote ${output} (${target})`);
}

function buildStc89 (file, values) {
    if (!values['native-ack']) throw new Error('STC89C52RC requires an ACK STC89 SDK. Pass --native-ack FILE.');
    if (values.model !== undefined && values.model !== 'em22') throw new Error('STC89C52RC uses EM22.');
    if (['package', 'endpoint', 'timeout-ms'].some(option => Object.hasOwn(values, option))) {
        throw new Error('STC89C52RC uses the native Cowgol and ACK drivers. Omit --package, --endpoint and --timeout-ms.');
    }
    const checkout = resolve(values['cowgol-dir']);
    const command = [join(checkout, 'scripts', 'build-em.py'), '--model', 'em22', '--target', 'stc89',
        '--ack', resolve(values['native-ack']), '--bindir', resolve(values.bindir ?? join(checkout, 'bin')),
        '-o', resolve(values.out)];
    if (values['emit-em'] !== undefined) command.push('--emit-em', resolve(values['emit-em']));
    for (const include of values.include ?? []) command.push('-I', resolve(include));
    if (values.optimize) command.push('-O');
    command.push(resolve(file));
    reportBuild(spawnSync('python3', ['-B', ...command], {stdio: 'inherit'}), values.out, values.target);
}

try {
    const {values, positionals} = parseArgs({allowPositionals: true, options: {
        target: {type: 'string'}, model: {type: 'string'}, out: {type: 'string', short: 'o'},
        endpoint: {type: 'string'}, 'timeout-ms': {type: 'string'},
        'cowgol-dir': {type: 'string'}, 'native-ack': {type: 'string'}, bindir: {type: 'string'}, package: {type: 'string'}, 'emit-em': {type: 'string'},
        include: {type: 'string', short: 'I', multiple: true}, optimize: {type: 'boolean'},
        help: {type: 'boolean', short: 'h'}
    }});
    const [command, file] = positionals;
    if (values.help || !command) {
        console.log(help);
    } else if (command === 'targets') {
        if (positionals.length !== 1 || Object.keys(values).length) throw new Error('Use brickwright cowgol targets without build options');
        for (const [target, spec] of Object.entries(COWGOL_COMPILE_TARGETS)) {
            console.log(`${target.padEnd(16)} ${spec.format.padEnd(4)} ${spec.filename}`);
        }
    } else if (command === 'em-build' && positionals.length === 2) {
        buildEm(file, values);
    } else if (command !== 'build' || positionals.length !== 2) {
        throw new Error('Use brickwright cowgol --help for build commands');
    } else {
        if (['cowgol-dir', 'native-ack', 'bindir', 'include', 'package', 'optimize', 'model', 'emit-em']
            .some(option => Object.hasOwn(values, option))) {
            throw new Error('Native Cowgol builds use --target, --out, --endpoint and --timeout-ms');
        }
        if (!values.target || !Object.hasOwn(COWGOL_COMPILE_TARGETS, values.target)) {
            throw new Error('Choose a supported --target; see brickwright cowgol targets');
        }
        if (!values.out) throw new Error('Cowgol build requires --out FILE');
        const input = resolve(file), destination = resolve(values.out);
        if (input === destination) throw new Error('The artifact output must differ from the input source');
        const physicalInput = await realpath(input);
        const physicalDestination = await realpath(destination).catch(async error => {
            if (error.code !== 'ENOENT') throw error;
            return join(await realpath(dirname(destination)), basename(destination));
        });
        if (physicalInput === physicalDestination) throw new Error('The artifact output must differ from the input source');
        const timeout = values['timeout-ms'] === undefined ? 120000 : Number(values['timeout-ms']);
        if (!Number.isSafeInteger(timeout) || timeout < 1 || timeout > 300000) {
            throw new Error('--timeout-ms must be an integer from 1 to 300000');
        }
        const configured = values.endpoint ?? process.env.BWLITE_COWGOL_ENDPOINT ?? COWGOL_COMPILE_ENDPOINT;
        const endpoint = configured == null ? null : new URL(configured);
        if (endpoint && (!['http:', 'https:'].includes(endpoint.protocol) || endpoint.username || endpoint.password)) {
            throw new Error('Cowgol endpoint must be an HTTP(S) URL without embedded credentials');
        }
        const code = await sourceForBuild(input, values.target);
        const local = endpoint ? null : createCowgolWasmToolchain({
            bundledBase: new URL('../overlay/scratch-gui/src/lib/cowgol-wasm/dist/', import.meta.url).href
        });
        const artifact = await compileCowgol(code, values.target, {
            endpoint: endpoint?.href ?? null, local, signal: AbortSignal.timeout(timeout),
            // Keep source at the selected service even if it returns a redirect.
            fetcher: (url, options) => fetch(url, {...options, redirect: 'error'})
        });
        await saveArtifact(destination, artifact.bytes);
        console.log(`Wrote ${values.out} (${artifact.bytes.length} bytes; ${artifact.toolchain})`);
    }
} catch (error) {
    console.error(`Cowgol build failed: ${error.message}`);
    if (error.log) console.error(error.log);
    process.exitCode = 2;
}
