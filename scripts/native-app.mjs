#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Provider-neutral application inputs and receipts, with explicit experimental
// builders. A build does not execute the returned user application.
import {link, open, readFile, writeFile, rename, rm, readdir, stat, realpath} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {randomUUID} from 'node:crypto';
import {applicationSha256, createApplicationSnapshot, validateApplicationSnapshot} from '../overlay/scratch-gui/src/lib/bw-app/source.js';
import {createApplicationDescriptor, validateApplicationDescriptor, validateBuildReceipt}
    from '../overlay/scratch-gui/src/lib/bw-app/contract.js';
import {inspectApplicationArtifact} from '../overlay/scratch-gui/src/lib/bw-app/artifact.js';

const HELP = `Brickwright application contracts and builds

  brickwright app snapshot PROJECT.sb3|PROJECT.json --kind blocks [--assets DIRECTORY] [--out SOURCE.json]
  brickwright app snapshot CODE-DOCUMENT.json --kind authored [--assets DIRECTORY] [--out SOURCE.json]
  brickwright app snapshot PROJECT.sb3 --kind authored [--out SOURCE.json]
  brickwright app describe SOURCE.json --config PROFILE.json [--out DESCRIPTOR.json]
  brickwright app build SOURCE.json --descriptor DESCRIPTOR.json --provider arcade-linux-x86_64-experimental --out APP-DIRECTORY
  brickwright app desktop APP-DIRECTORY --out EXISTING-LAUNCHER-DIRECTORY
  brickwright app inspect PROGRAM [--out INSPECTION.json]
  brickwright app verify RECEIPT.json --descriptor DESCRIPTOR.json --snapshot SOURCE.json --root APP-DIRECTORY

All results and refusals are JSON. A refusal exits with status 2.
The authored input is a saved versioned Code document, preserving its exact text.
Authored SB3 input selects the saved Arcade Code document in a current project
bundle. Its archive identity is retained separately from runtime assets.
Snapshot does not convert or admit a language. Describe records a requested
profile; it does not advertise an implemented compiler or platform.
Build explicitly selects the experimental authored Arcade Linux x86-64 provider.
It returns a new application directory with an ELF, archive and bound receipts.
Progress is JSON on stderr; the final result or refusal is JSON on stdout.
The provider admits a bounded authored JavaScript/Arcade document, not Blocks,
pseudocode or a general JavaScript application. It does not execute the result.
Desktop verifies a delivered Linux Arcade app and writes a new .desktop file
outside the app. Generate it after relocation; it points to the actual ELF.
Verify checks source identities, provider declarations, artifact formats and
bytes. On POSIX hosts, Linux/macOS/iOS executable program files also need owner
execute permission. Permission results explicitly identify unsupported hosts.
Verify does not execute programs or independently qualify a provider's
execution, signing or platform claims.
`;
const JSON_LIMIT = 8 * 1024 * 1024;
const ASSET_LIMIT = 64 * 1024 * 1024;
const FILE_LIMIT = 4096;
const ARTIFACT_LIMIT = 256 * 1024 * 1024;
const problem = (code, message, location) => Object.assign(new Error(message), {
    diagnostics: [{code, message, ...(location ? {path: location} : {})}]
});
const refusal = diagnostics => Object.assign(new Error('Application contract validation failed.'), {diagnostics});
const contained = (root, candidate) => {
    const relative = path.relative(root, candidate);
    return relative !== '..' && !relative.startsWith(`..${path.sep}`) && !path.isAbsolute(relative);
};
const portablePath = name => typeof name === 'string' && name.length > 0 && name.length <= 1024 &&
    !/[\\\x00-\x1f\x7f:]/.test(name) && !name.startsWith('/') &&
    name.split('/').every(part => part && part !== '.' && part !== '..');

async function boundedRead (filename, limit) {
    const info = await stat(filename);
    if (!info.isFile() || info.size > limit) {
        throw problem('app-file-limit', `Expected a regular file of at most ${limit} bytes.`, filename);
    }
    const bytes = await readFile(filename);
    if (bytes.byteLength > limit) throw problem('app-file-limit', 'File grew beyond the read limit.', filename);
    return bytes;
}
async function readJson (filename) {
    const bytes = await boundedRead(filename, JSON_LIMIT);
    try { return JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes)); }
    catch (error) { throw problem('app-json-invalid', `Expected UTF-8 JSON: ${error.message}`, filename); }
}

async function assetDirectory (directory) {
    const files = Object.create(null);
    if (!directory) return files;
    const root = await realpath(directory);
    let total = 0;
    const walk = async (parent, prefix = '') => {
        const children = await readdir(parent, {withFileTypes: true});
        children.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
        for (const child of children) {
            const name = prefix + child.name;
            if (!portablePath(name)) throw problem('app-asset-path', 'Asset path is not a portable relative path.', name);
            if (child.isSymbolicLink()) throw problem('app-asset-symlink', 'Use regular files for source assets.', name);
            if (child.isDirectory()) { await walk(path.join(parent, child.name), name + '/'); continue; }
            if (!child.isFile()) throw problem('app-asset-file', 'Source asset is not a regular file.', name);
            if (Object.keys(files).length >= FILE_LIMIT) throw problem('app-asset-count', 'Too many source assets.');
            const filename = await realpath(path.join(parent, child.name));
            if (!contained(root, filename)) throw problem('app-asset-path', 'Asset resolves outside its directory.', name);
            const bytes = await boundedRead(filename, ASSET_LIMIT - total);
            total += bytes.byteLength;
            files[name] = bytes;
        }
    };
    await walk(root);
    return files;
}

async function sourceArchive (filename) {
    const {default: JSZip} = await import('jszip');
    const zip = await JSZip.loadAsync(await boundedRead(filename, ASSET_LIMIT));
    const entries = Object.values(zip.files).filter(entry => !entry.dir);
    if (entries.length > FILE_LIMIT + 1) throw problem('app-asset-count', 'Too many archive entries.');
    let total = 0;
    for (const entry of entries) {
        if (!portablePath(entry.name) || (entry.unsafeOriginalName && entry.unsafeOriginalName !== entry.name)) {
            throw problem('app-asset-path', 'Archive contains an unsafe or normalized path.', entry.unsafeOriginalName || entry.name);
        }
        // JSZip records the central-directory size before inflating a member.
        // A post-inflate check below also verifies the bytes that are retained.
        const declared = entry._data?.uncompressedSize;
        if (!Number.isSafeInteger(declared) || declared < 0 || declared > ASSET_LIMIT - total) {
            throw problem('app-archive-size', 'Archive exceeds the source byte budget.', entry.name);
        }
        if (entry.name === 'project.json' && declared > JSON_LIMIT) {
            throw problem('app-file-limit', 'project.json exceeds the JSON byte budget.', entry.name);
        }
        total += declared;
    }
    if (!zip.file('project.json')) throw problem('app-project-missing', 'SB3 archive is missing project.json.');
    const files = Object.create(null);
    let project;
    total = 0;
    for (const entry of entries) {
        const bytes = await entry.async('uint8array');
        total += bytes.byteLength;
        if (total > ASSET_LIMIT) throw problem('app-archive-size', 'Archive exceeds the source byte budget.', entry.name);
        if (entry.name === 'project.json') {
            if (bytes.byteLength > JSON_LIMIT) throw problem('app-file-limit', 'project.json exceeds the JSON byte budget.');
            try { project = JSON.parse(new TextDecoder('utf-8', {fatal: true}).decode(bytes)); }
            catch (error) { throw problem('app-json-invalid', `Invalid project.json: ${error.message}`); }
        } else files[entry.name] = bytes;
    }
    return {project, files};
}

function parseArguments (argv) {
    const [command, ...rest] = argv;
    const allowed = {
        snapshot: ['kind', 'assets', 'out'],
        describe: ['config', 'out'],
        build: ['descriptor', 'provider', 'out'],
        desktop: ['out'],
        inspect: ['out'],
        verify: ['descriptor', 'snapshot', 'root']
    };
    if (!Object.hasOwn(allowed, command || '')) throw problem('app-usage', 'Choose snapshot, describe, build, desktop, inspect or verify.');
    const options = Object.create(null);
    const positional = [];
    for (let index = 0; index < rest.length; index++) {
        const arg = rest[index];
        if (!arg.startsWith('-')) { positional.push(arg); continue; }
        const match = /^--([a-z]+)(?:=(.*))?$/.exec(arg);
        if (!match || !allowed[command].includes(match[1]) || Object.hasOwn(options, match[1])) {
            throw problem('app-usage', `Unknown or repeated option ${arg}.`);
        }
        const value = match[2] ?? rest[++index];
        if (!value || value.startsWith('--')) throw problem('app-usage', `Option --${match[1]} requires a value.`);
        options[match[1]] = value;
    }
    if (positional.length !== 1) throw problem('app-usage', `${command} requires exactly one input file.`);
    return {command, input: positional[0], options};
}

async function emit (record, destination, inputPaths) {
    const text = JSON.stringify(record, null, 2) + '\n';
    if (!destination) { process.stdout.write(text); return; }
    const absolute = path.resolve(destination);
    const resolvedInputs = await Promise.all(inputPaths.map(file => realpath(file)));
    let existing;
    try { existing = await realpath(absolute); } catch (error) { if (error.code !== 'ENOENT') throw error; }
    if (inputPaths.some(file => path.resolve(file) === absolute) || (existing && resolvedInputs.includes(existing))) {
        throw problem('app-output-is-input', 'Output must not replace an input file.', destination);
    }
    const temporary = path.join(path.dirname(absolute), `.bw-app-${randomUUID()}.tmp`);
    try {
        await writeFile(temporary, text, {flag: 'wx'});
        await rename(temporary, absolute);
    } finally { await rm(temporary, {force: true}); }
    process.stdout.write(JSON.stringify({ok: true, output: destination}) + '\n');
}

async function receiptFiles (receipt, directory) {
    const root = await realpath(directory);
    const files = Object.create(null);
    const diagnostics = [];
    const executablePermissions = [];
    const executableFormat = {linux: 'elf', macos: 'mach-o', ios: 'mach-o'}[receipt?.target?.os];
    const executablePaths = new Set(executableFormat && executableFormat === receipt.target.format &&
        Array.isArray(receipt.outputs) ? receipt.outputs.filter(entry => entry?.role === 'program').map(entry => entry.path) : []);
    let total = 0;
    const entries = ['outputs', 'sourceMaps'].flatMap(key =>
        Array.isArray(receipt?.[key]) ? receipt[key] : []);
    // System and build-only dependencies can be inventory records without
    // redistributed bytes. The shared validator checks those declarations.
    entries.push(...(Array.isArray(receipt?.dependencies) ? receipt.dependencies.filter(item => item?.path !== undefined) : []));
    if (receipt?.evidence && typeof receipt.evidence === 'object' && !Array.isArray(receipt.evidence)) {
        entries.push(...Object.values(receipt.evidence));
    }
    if (entries.length > FILE_LIMIT) throw problem('app-artifact-count', 'Too many receipt files.');
    for (const entry of entries) {
        const name = entry?.path;
        if (!portablePath(name)) {
            diagnostics.push({code: 'app-artifact-path', message: 'Receipt file must use a portable relative path.', path: String(name)});
            continue;
        }
        if (Object.hasOwn(files, name)) continue;
        try {
            const filename = await realpath(path.resolve(root, name));
            if (!contained(root, filename)) throw problem('app-artifact-path', 'Receipt file resolves outside the app directory.', name);
            const bytes = await boundedRead(filename, ARTIFACT_LIMIT - total);
            total += bytes.byteLength;
            files[name] = bytes;
            if (executablePaths.has(name)) {
                if (process.platform === 'win32') {
                    executablePermissions.push({path: name, requirement: 'owner-execute', status: 'unsupported-host'});
                } else {
                    // The recipient normally owns a copied or extracted app.
                    // Other/group execute alone cannot make that owner's file
                    // runnable, so require S_IXUSR rather than any execute bit.
                    const info = await stat(filename);
                    const mode = (info.mode & 0o7777).toString(8).padStart(4, '0');
                    const passed = Boolean(info.mode & 0o100);
                    executablePermissions.push({path: name, requirement: 'owner-execute', status: 'checked', mode, passed});
                    if (!passed) diagnostics.push({code: 'app-artifact-mode',
                        message: `Executable program ${name} needs owner-execute permission; its mode is ${mode}.`, path: name});
                }
            }
        } catch (error) {
            diagnostics.push(...(error.diagnostics || [{code: 'app-artifact-read', message: error.message, path: name}]));
        }
    }
    return {files, diagnostics, executablePermissions};
}

async function checkDelivery (receiptPath, descriptorPath, snapshotPath, root) {
    const [receipt, descriptor, snapshot] = await Promise.all([
        readJson(receiptPath), readJson(descriptorPath), readJson(snapshotPath)
    ]);
    const diagnostics = await validateApplicationSnapshot(snapshot);
    diagnostics.push(...await validateApplicationDescriptor(descriptor, {snapshot}));
    const {files, diagnostics: fileIssues, executablePermissions} = await receiptFiles(receipt, root);
    diagnostics.push(...fileIssues, ...await validateBuildReceipt(receipt, {descriptor, snapshot, files}));
    return {receipt, descriptor, snapshot, diagnostics, files, executablePermissions};
}

async function desktopEntry (input, directory) {
    if (!directory) throw problem('app-usage', 'desktop requires --out EXISTING-LAUNCHER-DIRECTORY.');
    const [root, out] = await Promise.all([realpath(input), realpath(directory).catch(error => {
        if (!['ENOENT', 'ENOTDIR'].includes(error.code)) throw error;
        throw problem('app-desktop-output', 'Choose an existing directory outside the application.', directory);
    })]);
    if (contained(root, out) || !(await stat(out)).isDirectory()) {
        throw problem('app-desktop-output', 'Choose an existing directory outside the application.', directory);
    }
    const records = await checkDelivery(path.join(root, 'receipt.json'), path.join(root, 'descriptor.json'),
        path.join(root, 'source.json'), root);
    if (records.diagnostics.length) throw refusal(records.diagnostics);
    const {linuxArcadeDesktopEntry} = await import('./native-app-linux.mjs');
    const {filename, program, contents} = await linuxArcadeDesktopEntry(root, records);
    const output = path.join(out, filename);
    const sha256 = await applicationSha256(contents);
    // Publish a complete entry with no opportunity to overwrite an existing
    // file (including a symlink) or an entry written by a concurrent caller.
    const temporary = path.join(out, `.bw-app-${randomUUID()}.tmp`);
    const handle = await open(temporary, 'wx', 0o600);
    try {
        try {
            await handle.writeFile(contents);
            await handle.chmod(0o644);
        } finally { await handle.close(); }
        await link(temporary, output);
    } catch (error) {
        if (error.code === 'EEXIST') throw problem('app-output-exists', 'A launcher already exists at this path.', output);
        throw error;
    } finally { await rm(temporary, {force: true}); }
    return {ok: true, output, program, receiptSha256: records.receipt.receiptSha256, sha256};
}

export async function nativeAppCli (argv) {
    if (!argv.length || argv.includes('--help') || argv[0] === 'help') { process.stdout.write(HELP); return 0; }
    try {
        const {command, input, options} = parseArguments(argv);
        if (command === 'snapshot') {
            if (!['blocks', 'authored'].includes(options.kind)) throw problem('app-source-kind', 'Select --kind blocks or --kind authored explicitly.');
            if (options.assets && options.out) {
                const assetRoot = await realpath(options.assets);
                const outputParent = await realpath(path.dirname(path.resolve(options.out)));
                if (contained(assetRoot, path.join(outputParent, path.basename(options.out)))) {
                    throw problem('app-output-is-asset', 'Write the snapshot outside the source asset directory.', options.out);
                }
            }
            let source;
            if (/\.sb3$/i.test(input)) {
                if (options.assets) throw problem('app-usage', 'An SB3 already contains its assets; omit --assets.');
                if (options.kind === 'authored') {
                    const {authoredArchiveSource} = await import('./native-app-archive.mjs');
                    source = await authoredArchiveSource(await boundedRead(input, ASSET_LIMIT));
                } else source = {kind: 'blocks', ...await sourceArchive(input)};
            } else {
                source = {kind: options.kind, files: await assetDirectory(options.assets),
                    [options.kind === 'blocks' ? 'project' : 'document']: await readJson(input)};
            }
            const {snapshot} = await createApplicationSnapshot(source);
            await emit(snapshot, options.out, [input]);
        } else if (command === 'describe') {
            if (!options.config) throw problem('app-usage', 'describe requires --config PROFILE.json.');
            const snapshot = await readJson(input);
            const diagnostics = await validateApplicationSnapshot(snapshot);
            if (diagnostics.length) throw refusal(diagnostics);
            const config = await readJson(options.config);
            if (!config || Array.isArray(config) || typeof config !== 'object' || Object.hasOwn(config, 'snapshot')) {
                throw problem('app-profile-invalid', 'Profile config must be an object without a replacement snapshot.');
            }
            const descriptor = await createApplicationDescriptor({...config, snapshot});
            await emit(descriptor, options.out, [input, options.config]);
        } else if (command === 'build') {
            if (!options.descriptor || !options.provider || !options.out) {
                throw problem('app-usage', 'build requires --descriptor, --provider and a new --out directory.');
            }
            const {buildLinuxArcadeApplication, LINUX_ARCADE_PROVIDER} = await import('./native-app-linux.mjs');
            if (options.provider !== LINUX_ARCADE_PROVIDER.id) {
                throw problem('app-provider-unknown', `Unknown build provider ${options.provider}. Select ${LINUX_ARCADE_PROVIDER.id}.`);
            }
            const [snapshot, descriptor] = await Promise.all([readJson(input), readJson(options.descriptor)]);
            const controller = new AbortController();
            const cancel = () => controller.abort();
            process.on('SIGINT', cancel);
            process.on('SIGTERM', cancel);
            try {
                const result = await buildLinuxArcadeApplication({snapshot, descriptor, output: options.out,
                    signal: controller.signal, onProgress: event => process.stderr.write(JSON.stringify({
                        type: 'application-build-progress', ...event
                    }) + '\n')});
                process.stdout.write(JSON.stringify(result, null, 2) + '\n');
            } finally {
                process.removeListener('SIGINT', cancel);
                process.removeListener('SIGTERM', cancel);
            }
        } else if (command === 'desktop') {
            process.stdout.write(JSON.stringify(await desktopEntry(input, options.out), null, 2) + '\n');
        } else if (command === 'inspect') {
            await emit(inspectApplicationArtifact(await boundedRead(input, ARTIFACT_LIMIT)), options.out, [input]);
        } else {
            if (!options.descriptor || !options.snapshot || !options.root) {
                throw problem('app-usage', 'verify requires --descriptor, --snapshot and --root.');
            }
            const result = await checkDelivery(input, options.descriptor, options.snapshot, options.root);
            const {diagnostics} = result;
            process.stdout.write(JSON.stringify({ok: diagnostics.length === 0, diagnostics,
                checkedFiles: Object.keys(result.files).sort(), executablePermissions: result.executablePermissions}, null, 2) + '\n');
            return diagnostics.length ? 2 : 0;
        }
        return 0;
    } catch (error) {
        process.stdout.write(JSON.stringify({ok: false, diagnostics: error.diagnostics || [{
            code: error.code || 'app-input-invalid', message: error.message
        }]}, null, 2) + '\n');
        return 2;
    }
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    process.exitCode = await nativeAppCli(process.argv.slice(2));
}
