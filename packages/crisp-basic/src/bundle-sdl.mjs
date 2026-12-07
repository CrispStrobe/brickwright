import {createHash, randomBytes} from 'node:crypto';
import {chmod, link, mkdir, readFile, realpath, rename, stat, unlink, writeFile} from 'node:fs/promises';
import {basename, dirname, extname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {prepareSource, SourceError} from './source.mjs';
import {hostSDLTarget, sdlNativeTarget, verifySDLNativeBinary} from '../scripts/sdl-native-targets.mjs';
import {createMacAppZip, createSignedMacAppDistribution} from './sdl-app-zip.mjs';
import {macOSSigningConfiguration} from './sdl-macos-signing.mjs';
import {isFileWithinDirectory} from './bundle-paths.mjs';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const magic = Buffer.alloc(16); magic.write('CRISPSDLBNDL1');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const maximum = 512 * 1024 * 1024;
export function validateSDLAssetPath(path, {windows = false} = {}) {
    if (typeof path !== 'string' || !path || Buffer.byteLength(path) > 1000 ||
        /[\\\x00-\x1f\x7f]/.test(path) || path.split('/').some(part => !part || part === '.' || part === '..')) {
        throw new Error('SDL asset paths must be relative file paths without empty, dot, parent, or control segments');
    }
    if (windows && path.split('/').some(part => /[<>:"|?*]/.test(part) || /[ .]$/.test(part) ||
        /^(?:CON|PRN|AUX|NUL|COM[1-9]|LPT[1-9])(?:\.|$)/i.test(part))) {
        throw new Error('SDL Windows asset paths must avoid reserved device names, trailing dots/spaces and forbidden characters');
    }
    return path;
}
function archive(entries) {
    if (entries.length > 10000) throw new Error('Full SDL archive exceeds 10000 files');
    const count = Buffer.alloc(4); count.writeUInt32LE(entries.length);
    const chunks = [count]; let total = 4;
    for (const entry of entries) {
        const path = Buffer.from(validateSDLAssetPath(entry.path)), header = Buffer.alloc(16);
        header.writeUInt32LE(path.length); header.writeUInt32LE(entry.executable ? 0o700 : 0o600, 4);
        header.writeBigUInt64LE(BigInt(entry.bytes.length), 8);
        total += 16 + path.length + entry.bytes.length;
        if (total > maximum) throw new Error('Full SDL bundle payload exceeds 512 MiB');
        chunks.push(header, path, entry.bytes);
    }
    return Buffer.concat(chunks, total);
}
async function canonical(path) {
    try { return await realpath(path); }
    catch (error) { if (error.code === 'ENOENT') return resolve(path); throw error; }
}
/** Package the full SDL host as a native executable or relocatable macOS app.
 * Receipts and hashes are mandatory; resources are addressed through @dir$.
 */
export async function bundleSDL(source, options = {}) {
    const filename = options.filename ?? 'main.bas';
    const prepared = prepareSource(source, {filename}), program = Buffer.from(prepared.numberedSource, 'latin1');
    if (program.length > 4 * 1024 * 1024) throw new SourceError('prepared source exceeds 4 MiB', {filename, code: 'source-too-large'});
    return packageSDLApplication({program, sourceMap: prepared.sourceMap}, options);
}

// Shared package writer. The dedicated IDE entry verifies its locked stage
// before selecting an existing binary program in the runtime closure.
export async function packageSDLApplication(application, {
    filename = 'main.bas', output, target = hostSDLTarget(), runtimePack,
    title = basename(filename), assets = [], overwrite = false, macosSigning
} = {}) {
    const configuration = sdlNativeTarget(target);
    if (configuration.platform !== 'darwin' && macosSigning !== undefined) throw new Error('macosSigning requires a macOS SDL target');
    const signing = configuration.platform === 'darwin' ? macOSSigningConfiguration(macosSigning) : null;
    if (signing?.mode === 'developer-id' && process.platform !== 'darwin') throw new Error('Developer ID signing and notarization require macOS');
    const validatePath = path => validateSDLAssetPath(path, {windows: configuration.platform === 'win32'});
    if (typeof overwrite !== 'boolean') throw new TypeError('overwrite must be boolean');
    if (typeof title !== 'string' || !title || title.includes('\0')) throw new TypeError('title must be a nonempty string');
    if (!Array.isArray(assets)) throw new TypeError('assets must be an array of {source,path}');
    const {program, sourceMap, runtimeEntry, ideResources, expectedReceiptSha256} = application;
    if (!(program instanceof Uint8Array) || program.length > 4 * 1024 * 1024) throw new TypeError('Invalid SDL application bytes');
    if (runtimeEntry !== undefined) validatePath(runtimeEntry);
    const pack = resolve(runtimePack ?? join(root, '.build/sdl/native', target, 'runtime'));
    const destination = resolve(output ?? join(dirname(filename), basename(filename, extname(filename)) + configuration.extension));
    const inputs = [resolve(filename), join(pack, 'runtime.json')];
    let receipt;
    try {
        const receiptBytes = await readFile(join(pack, 'runtime.json'));
        if (expectedReceiptSha256 && digest(receiptBytes) !== expectedReceiptSha256) throw new Error('SDL runtime receipt changed during packaging');
        receipt = JSON.parse(receiptBytes.toString('utf8'));
    }
    catch (error) {
        if (error.code === 'ENOENT') throw new Error('Full SDL runtime pack not found; run npm run build:sdl:native or select --runtime-pack');
        throw error;
    }
    if (receipt.schemaVersion !== 1 || receipt.format !== 'crispbasic-sdl-runtime' || receipt.target !== target ||
        receipt.profile !== 'bbcsdl-full-native' || !Array.isArray(receipt.files) || receipt.files.length > 9000) {
        throw new Error('Invalid or incompatible full SDL runtime pack');
    }
    if (runtimeEntry && receipt.launcher?.programEntry !== 'crispbasic-sdl-entry-v1')
        throw new Error('SDLIDE packaging requires a rebuilt runtime with the native program-entry launcher contract');
    if (signing?.mode === 'developer-id' && (receipt.macOSSigning?.mode !== 'developer-id' ||
        receipt.macOSSigning.identity !== signing.identity || receipt.macOSSigning.hardenedRuntime !== true ||
        receipt.macOSSigning.secureTimestamp !== true))
        throw new Error('Developer ID app signing requires a runtime pack built with the same Developer ID identity and hardened runtime');
    if (signing?.entitlements) {
        const path = resolve(signing.entitlements); inputs.push(path);
        if (receipt.macOSSigning.runtimeEntitlementsSha256 !== digest(await readFile(path)))
            throw new Error('macOS runtime entitlements differ from the signed pack; rebuild it before bundling');
    }
    const launcherPath = join(pack, validatePath(receipt.launcher?.path));
    const launcher = await readFile(launcherPath); inputs.push(launcherPath);
    if (digest(launcher) !== receipt.launcher.sha256) throw new Error('SDL launcher SHA-256 mismatch');
    verifySDLNativeBinary(launcher, configuration);
    const entries = [], paths = new Set(), notices = [];
    const normalizedPaths = new Set();
    const add = entry => {
        validatePath(entry.path);
        const normalized = configuration.platform === 'linux' ? entry.path : entry.path.normalize('NFC').toLowerCase();
        if (normalizedPaths.has(normalized)) throw new Error('Duplicate SDL archive path (case or normalization collision): ' + entry.path);
        for (const existing of normalizedPaths) if (existing.startsWith(normalized + '/') || normalized.startsWith(existing + '/'))
            throw new Error('Conflicting SDL file and directory paths: ' + entry.path);
        normalizedPaths.add(normalized);
        for (const path of paths) if (path.startsWith(entry.path + '/') || entry.path.startsWith(path + '/')) {
            throw new Error('Conflicting SDL file and directory paths: ' + entry.path);
        }
        paths.add(entry.path); entries.push(entry);
    };
    for (const file of receipt.files) {
        const path = validatePath(file.path), input = join(pack, path);
        if (Object.hasOwn(file, 'executable') && typeof file.executable !== 'boolean')
            throw new Error('Invalid SDL runtime executable flag: ' + path);
        if (path === configuration.runtime && file.executable !== true)
            throw new Error('SDL runtime must be marked executable: ' + path);
        if (!isFileWithinDirectory(await canonical(pack), await canonical(input))) throw new Error('SDL runtime entry escapes runtime pack');
        if ((await stat(input)).size > maximum) throw new Error('SDL runtime file exceeds 512 MiB: ' + path);
        const bytes = await readFile(input); inputs.push(input);
        if (digest(bytes) !== file.sha256 || bytes.length !== file.bytes) throw new Error('SDL runtime SHA-256/size mismatch: ' + path);
        if (path === configuration.runtime || path === 'libstb.so' || path.endsWith('.so.0')) verifySDLNativeBinary(bytes, configuration);
        add({path: 'runtime/' + path, bytes, executable: file.executable === true});
        if (path.startsWith('notices/') && !path.includes('/upstream/')) notices.push({path, text: bytes.toString('utf8')});
    }
    if (configuration.platform !== 'linux' && receipt.linkage !== 'static') throw new Error('Desktop SDL packs require their statically linked dependency closure');
    const requiredFiles = receipt.linkage === 'static' ? [configuration.runtime, 'notices/BBCSDL-LICENSE.txt', 'notices/dependencies.json'] :
        ['bbcsdl', 'libstb.so', 'libSDL2-2.0.so.0', 'libSDL2_ttf-2.0.so.0', 'libSDL2_net-2.0.so.0', 'notices/BBCSDL-LICENSE.txt'];
    for (const required of requiredFiles) {
        if (!paths.has('runtime/' + required)) throw new Error('Incomplete SDL runtime pack: ' + required);
    }
    if (runtimeEntry) {
        const entry = entries.find(entry => entry.path === 'runtime/' + runtimeEntry);
        if (!entry || !entry.bytes.equals(Buffer.from(program))) throw new Error('SDL runtime entry does not match the selected program');
        add({path: 'crispbasic/entrypoint', bytes: Buffer.from('CRISPBASIC-SDL-ENTRY-1\nbinary\nruntime/' + runtimeEntry + '\n'), executable: false});
    } else add({path: 'program/main.bas', bytes: program, executable: false});
    const resources = [];
    for (const asset of assets) {
        const path = validatePath(asset?.path);
        if (typeof asset.source !== 'string' || !asset.source) throw new TypeError('SDL asset source must name a file');
        const input = resolve(asset.source); inputs.push(input);
        const info = await stat(input);
        if (!info.isFile()) throw new Error('SDL assets must be ordinary files: ' + input);
        if (info.size > maximum) throw new Error('SDL asset exceeds 512 MiB: ' + input);
        const bytes = await readFile(input);
        const assetSha256 = digest(bytes);
        if (asset.sha256 !== undefined && asset.sha256 !== assetSha256) throw new Error('SDL asset SHA-256 mismatch: ' + path);
        add({path: 'program/' + path, bytes, executable: false});
        resources.push({path, bytes: bytes.length, sha256: assetSha256});
    }
    const canonicalDestination = await canonical(destination);
    for (const input of inputs) if (canonicalDestination === await canonical(input)) {
        throw new Error('Bundle output must differ from source, runtime, and asset inputs');
    }
    const metadata = {
        schemaVersion: 1, format: 'crispbasic-sdl-bundle', profile: 'bbcsdl-full-native', target, title,
        filename: basename(filename), upstreamCommit: receipt.upstreamCommit, cpuRequirement: receipt.cpuRequirement,
        sourceSha256: digest(program), ...(sourceMap ? {sourceMap} : {}),
        ...(runtimeEntry ? {programEntry: {path: 'runtime/' + runtimeEntry, encoding: 'tokenized-bbc', contract: receipt.launcher.programEntry}} : {}),
        ...(ideResources ? {ideResources} : {}),
        implementation: runtimeEntry ? 'Pinned full BBCSDL interpreter and SDL host; unchanged tokenized BASIC is loaded by the native binary loader' :
            'Pinned full BBCSDL interpreter and SDL host; original BASIC source is embedded and tokenized by BBCSDL',
        lifetime: 'END/fallthrough exits the application; QUIT preserves the exit status; ON ERROR remains active',
        packageFormat: configuration.packageFormat,
        ...(configuration.platform === 'darwin' ? {macAppSigning: process.platform === 'darwin' ?
            `${signing.mode}-resource-sealed` : 'unsealed-cross-host', notarizationRequested: Boolean(signing.notarizationProfile)} : {}),
        extraction: {privateDirectory: configuration.platform !== 'darwin', cleanupAfterExit: configuration.platform !== 'darwin',
            ...(runtimeEntry && configuration.platform !== 'darwin' ? {waitsForOwnedDescendants: true, exitStatus: 'original editor process'} : {}),
            parent: configuration.platform === 'darwin' ? 'Unzip the persistent .app package' : configuration.platform === 'win32' ? 'TMPDIR or Windows user temporary directory' : 'TMPDIR or /tmp', callerWorkingDirectory: 'preserved',
            applicationResources: '@dir$', executableTemporaryFiles: true},
        capabilities: {graphics: true, graphicsReadback: true, sound: true, envelope: true, mouse: true,
            files: true, time: true, timeString: true, eval: true, inlineAssembler: configuration.architecture,
            indirection: true, nativeSystemCalls: true, osCommands: true, timeout: false, outputLimit: false,
            physicalPins: false, description: 'Full upstream native SDL host, subject to target architecture, operating system, drivers and supplied libraries/resources'},
        systemDependencies: receipt.systemDependencies, excludedOptionalLibraries: receipt.excludedOptionalLibraries,
        resources, notices, runtimeFiles: receipt.files.map(({path, sha256, bytes}) => ({path, sha256, bytes}))
    };
    const payload = archive(entries), encoded = Buffer.from(JSON.stringify(metadata));
    if (encoded.length > 8 * 1024 * 1024) throw new Error('SDL bundle metadata exceeds 8 MiB');
    const footer = Buffer.alloc(32); magic.copy(footer);
    footer.writeBigUInt64LE(BigInt(payload.length), 16); footer.writeBigUInt64LE(BigInt(encoded.length), 24);
    let bytes = Buffer.concat([launcher, payload, encoded, footer]), distribution;
    if (configuration.platform === 'darwin') {
        // Stable app folder name; the user's title is data, never a path.
        const prefix = 'CrispBASIC.app/Contents/';
        const xml = value => String(value).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
        const bundleIdentifier = runtimeEntry === 'examples/tools/touchide.bbc' ? 'org.crispbasic.touchide' :
            runtimeEntry === 'examples/tools/SDLIDE.bbc' || ideResources?.variant === 'readable-menus' ?
                'org.crispbasic.sdlide' : 'org.crispbasic.application';
        const plist = '<?xml version="1.0" encoding="UTF-8"?>\n' +
            '<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">\n' +
            '<plist version="1.0"><dict><key>CFBundleExecutable</key><string>launcher</string>' +
            '<key>CFBundleIdentifier</key><string>' + bundleIdentifier + '</string><key>CFBundleName</key><string>' + xml(title) +
            '</string><key>CFBundlePackageType</key><string>APPL</string>' +
            '<key>CFBundleVersion</key><string>1</string><key>CFBundleShortVersionString</key><string>1.0</string>' +
            '<key>NSHighResolutionCapable</key><true/></dict></plist>\n';
        const appEntries = [
            {path: prefix + 'Info.plist', bytes: Buffer.from(plist)},
            {path: prefix + 'MacOS/launcher', bytes: launcher, executable: true},
            {path: prefix + 'Resources/bundle.json', bytes: Buffer.from(JSON.stringify(metadata, null, 2) + '\n')},
            ...entries.map(entry => {
                let path = entry.path;
                if (path === 'runtime/' + configuration.runtime)
                    return {...entry, path: prefix + 'MacOS/' + configuration.runtime};
                // Staged IDE examples, including keywords.txt, are siblings
                // of lib/ in both the interpreter app and compiled renderer.
                if (path.startsWith('runtime/') && (runtimeEntry || path.startsWith('runtime/lib/') ||
                    (receipt.ideResources && path.startsWith('runtime/examples/'))))
                    path = path.slice('runtime/'.length);
                return {...entry, path: prefix + 'Resources/' + path};
            }),
            // BBCSDL's @lib$ is Resources/lib/ in every app; the reference
            // starts child interpreters as @lib$+"../bbcsdl" (SDLIDE *RUN).
            {path: prefix + 'Resources/bbcsdl', symlink: '../MacOS/bbcsdl'}
        ];
        if (process.platform === 'darwin') {
            const signed = await createSignedMacAppDistribution(appEntries, {configuration: signing});
            bytes = signed.bytes;
            distribution = {signing: signed.signing, notarization: signed.notarization,
                archiveVerification: signed.archiveVerification};
        } else bytes = createMacAppZip(appEntries);
    }
    await mkdir(dirname(destination), {recursive: true});
    const temporary = destination + '.tmp-' + randomBytes(8).toString('hex');
    try {
        await writeFile(temporary, bytes, {flag: 'wx', mode: configuration.platform === 'darwin' ? 0o644 : 0o755});
        if (configuration.platform !== 'darwin') await chmod(temporary, 0o755);
        if (overwrite) await rename(temporary, destination);
        else { await link(temporary, destination); await unlink(temporary); }
    } finally { await unlink(temporary).catch(error => { if (error.code !== 'ENOENT') throw error; }); }
    return {path: destination, target, profile: 'sdl', bytes: bytes.length, sha256: digest(bytes), capabilities: metadata.capabilities, metadata,
        ...(distribution ? {distribution} : {})};
}
