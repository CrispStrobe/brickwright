#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import {createHash} from 'node:crypto';
import {chmod, lstat, mkdir, mkdtemp, readFile, readdir, rename, rm, utimes, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {dirname, isAbsolute, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {germanStarterSource} from './electron-starter-locale.mjs';
import {createNativeSession} from '../src/native-session.mjs';
import {prepareSource, SOURCE_LIMITS} from '../src/source.mjs';
import {detokenizeBbc, isTokenizedBbc} from '../src/detokenize.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const starterSourceDirectory = join(root, 'examples/electron-starter');
const format = 'crispbasic-electron-starter';
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const jsonBytes = value => Buffer.from(JSON.stringify(value, null, 2) + '\n');
const expectedListing = prepared => prepared.lines.map(line =>
    `${line.basicLine} ${line.text.replace(/^[ \t]+/, '')}`).join('\n') + '\n';

/** A separately shipped menu companion; standalone sources stay unchanged. */
export function starterMenuSource(source, language = 'en') {
    const german = language === 'de';
    const entry = /^PROCmain\r?\nEND$/m;
    if (!entry.test(source) || source.includes('PROCstarterMenuReturn')) {
        throw new Error('Menu companions require one PROCmain / END entry and an unused return procedure name');
    }
    return source.replace(entry, 'PROCmain\nPROCstarterMenuReturn\nEND').trimEnd() + `

REM Generated menu adapter. @dir$ remains the initial INTRO directory.
DEF PROCstarterMenuReturn
IF Z%<>&454C53 ENDPROC
ON ERROR LOCAL Z%=0:PRINT "${german ? 'Menü fehlt. INTRO neu starten.' : 'Menu unavailable. Run INTRO again.'}":ENDPROC
SOUND OFF
CHAIN @dir$+"${german ? 'de-' : ''}intro.bbc"
ENDPROC
`;
}

/** Use the actual native tokenizer; original source is loaded but never run. */
export async function tokenizeStarterSource(source, {filename = 'program.bas', native = {}} = {}) {
    const prepared = prepareSource(source, {filename});
    if (!prepared.lines.length || prepared.lines.length >= SOURCE_LIMITS.maxBasicLine) {
        throw new Error(`${filename}: tokenization requires 1..65278 source records`);
    }
    const directory = await mkdtemp(join(tmpdir(), 'crisp-starter-tokenize-'));
    const session = createNativeSession({...native, cwd: directory});
    try {
        // Line 1 copies this program's tokenized PAGE..TOP span to a file
        // (the bytes SAVE would write) without running any distributed
        // statement. A 64-bit loop variable, because PAGE lies above 4 GB on
        // 64-bit macOS, where STR$~PAGE fails with "Number too big".
        // Temporary sequential record numbers leave numeric-reference tokens
        // untouched; final record headers are restored below.
        const bootstrap = '1 F%=OPENOUT"starter-tokenize.bbc":FOR A%%=PAGE TO TOP-1:BPUT#F%,?A%%:NEXT:CLOSE#F%:END';
        const scaffold = [bootstrap, ...prepared.lines.map((line, index) =>
            `${index + 2} ${line.text}`)].join('\n') + '\n';
        const result = await session.run(scaffold, {filename, timeoutMs: 10000});
        if (result.status !== 'completed') {
            throw new Error(`${filename}: native tokenization failed: ${result.error?.message || result.status}`);
        }
        if (result.output.length) throw new Error(`${filename}: tokenization unexpectedly produced program output`);
        const saved = await readFile(join(directory, 'starter-tokenize.bbc'));
        if (!isTokenizedBbc(saved) || saved.readUInt16LE(1) !== 1) {
            throw new Error(`${filename}: native SAVE returned invalid records`);
        }
        const bytes = Buffer.from(saved.subarray(saved[0]));
        let offset = 0;
        let index = 0;
        while (offset < bytes.length && bytes[offset] !== 0) {
            const length = bytes[offset];
            if (index >= prepared.lines.length || length < 4 || offset + length > bytes.length ||
                bytes[offset + length - 1] !== 13 || bytes.readUInt16LE(offset + 1) !== index + 2) {
                throw new Error(`${filename}: native SAVE changed source record framing`);
            }
            bytes.writeUInt16LE(prepared.lines[index].basicLine, offset + 1);
            index++;
            offset += length;
        }
        if (index !== prepared.lines.length || !isTokenizedBbc(bytes) ||
            !bytes.subarray(offset).equals(Buffer.from([0, 255, 255]))) {
            throw new Error(`${filename}: native SAVE returned an unexpected program trailer`);
        }
        // Exact comparison includes blank lines, comments, strings and numeric
        // references. Only loader-trimmed leading indentation is normalized.
        if (detokenizeBbc(bytes) !== expectedListing(prepared)) {
            throw new Error(`${filename}: tokenized source did not decode exactly; use canonical BBC BASIC keywords`);
        }
        return bytes;
    } finally {
        await session.dispose();
        await rm(directory, {recursive: true, force: true});
    }
}

async function markdownFiles(directory, prefix = '') {
    const files = [];
    for (const entry of await readdir(directory, {withFileTypes: true})) {
        const path = prefix + entry.name;
        if (entry.isSymbolicLink()) throw new Error(`Source package cannot contain a symbolic link: ${path}`);
        if (entry.isDirectory()) files.push(...await markdownFiles(join(directory, entry.name), path + '/'));
        else if (entry.isFile() && entry.name.endsWith('.md')) files.push(path);
    }
    return files.sort();
}

function contains(parent, child) {
    const path = relative(parent, child);
    return path === '' || (!path.startsWith('..' + '/') && path !== '..' &&
        !path.startsWith('..' + '\\') && !isAbsolute(path));
}

async function existingOutput(outputDir) {
    let stat;
    try { stat = await lstat(outputDir); } catch (error) {
        if (error.code === 'ENOENT') return false;
        throw error;
    }
    if (!stat.isDirectory() || stat.isSymbolicLink()) throw new Error('Output must be an ordinary package directory');
    let receipt;
    try { receipt = JSON.parse(await readFile(join(outputDir, 'package-manifest.json'), 'utf8')); } catch {}
    if (receipt?.format !== format) throw new Error('Refusing to replace an output directory without a matching package manifest');
    return true;
}

async function reproducibleMetadata(directory) {
    for (const entry of await readdir(directory, {withFileTypes: true})) {
        const path = join(directory, entry.name);
        if (entry.isDirectory()) await reproducibleMetadata(path);
        else await utimes(path, 0, 0);
    }
    await chmod(directory, 0o755);
    await utimes(directory, 0, 0);
}

const launcher = `#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Launch this package with CrispBASIC's normal full SDL source/binary runner.
import {spawn} from 'node:child_process';
import {existsSync, readFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = args.findIndex(arg => arg === '--lang' || arg.startsWith('--lang='));
let language = 'en';
if (flag >= 0) {
    const [arg, value] = args.splice(flag, args[flag] === '--lang' ? 2 : 1);
    language = (arg === '--lang' ? value || '' : arg.slice(7)).toLowerCase();
}
const de = language === 'de';
if (!['en','de'].includes(language) || (de && !existsSync(join(here, 'de/activities.json')))) {
    console.error('Use --lang en or --lang de / Bitte --lang en oder --lang de angeben.');
    process.exit(2);
}
const prefix = de ? 'de-' : '';
const selection = args.shift() || 'intro';
const catalog = file => JSON.parse(readFileSync(join(here, file), 'utf8'));
const {programs} = catalog('manifest.json');
const cards = de ? catalog('de/activities.json') : {};
const list = () => console.log(programs.map(entry =>
    '  ' + entry.id.padEnd(13) + (cards[entry.id]?.summary || entry.summary || entry.historicalName || entry.id)).join('\\n'));
if (selection === '--help' || selection === '-h') {
    console.log([
        de ? 'Electron Starter mit Spielen, Musik und Lernprogrammen.' : 'Electron Starter: games, drawing, music and learning activities.',
        '',
        (de ? 'Aufruf' : 'Usage') + ': node run.mjs [--lang en|de] [ACTIVITY] [SDL runner options]',
        '       node run.mjs --list',
        '       node run.mjs --info ACTIVITY',
        '',
        de ? 'Ohne Namen erscheint das Menü. L wechselt die Sprache.' : 'Omit the name for the menu. L switches languages.',
        de ? 'Groß- und Kleinschreibung ist egal. .bas oder .bbc ist optional.' : 'Names ignore case. The .bas or .bbc suffix is optional.',
        '       node run.mjs --lang de piano',
        '       node run.mjs --info turtle',
        '',
        de ? 'Q kehrt zum Menü zurück oder beendet einen Direktstart.' : 'Q returns to the menu or exits a directly launched activity.',
        de ? 'Bei verschobenem Paket CRISP_BASIC_ROOT auf das CrispBASIC-Verzeichnis setzen.' :
            'Set CRISP_BASIC_ROOT when this collection is outside the CrispBASIC checkout.',
        '', de ? 'Programme' : 'Activities'
    ].join('\\n'));
    list();
    process.exit(0);
}
if (selection === '--list') { list(); process.exit(0); }
const info = selection === '--info';
const requested = info ? (args.shift() || '') : selection;
const id = requested.trim().replace(/\\.(bas|bbc)$/i, '').toLowerCase();
const program = programs.find(entry => entry.id === id);
if (!program) {
    console.error(de ? 'Unbekanntes Programm ' + (requested || '(fehlt)') + '. Auswahl mit --list.' :
        'Unknown activity: ' + (requested || '(missing)') + '. Use --list to see the choices.');
    process.exit(2);
}
if (info) {
    const card = cards[id] || program;
    console.log([(program.historicalName || id).toUpperCase(), card.summary || '', '',
        (de ? 'Tasten: ' : 'Controls: ') + (card.controls || 'See the activity screen.'),
        (de ? 'Probier mal: ' : 'Try this: ') + (card.try || 'Explore the source and change one number.'),
        (de ? 'Quelle: ' : 'Source: ') + prefix + program.file,
        (de ? 'Start: node run.mjs --lang de ' : 'Launch: node run.mjs ') + id].join('\\n'));
    process.exit(0);
}
const candidates = process.env.CRISP_BASIC_ROOT ? [resolve(process.env.CRISP_BASIC_ROOT)] : [];
for (const start of [here, process.cwd()]) {
    let current = resolve(start);
    for (;;) {
        candidates.push(current);
        const parent = dirname(current);
        if (parent === current) break;
        current = parent;
    }
}
const runner = candidates.map(candidate => join(candidate, 'scripts/run-sdl-native.mjs')).find(existsSync);
if (!runner) {
    console.error(de ? 'CRISP_BASIC_ROOT muss auf CrispBASIC mit gebauter SDL-Laufzeit zeigen.' : 'Set CRISP_BASIC_ROOT to a CrispBASIC checkout with a built full SDL runtime.');
    process.exit(1);
}
const child = spawn(process.execPath, [runner, join(here, prefix + program.file.replace(/\\.bas$/, '.bbc')), ...args],
    {cwd: here, stdio: 'inherit'});
const signals = ['SIGINT', 'SIGTERM', 'SIGHUP'];
const handlers = signals.map(signal => { const handler = () => child.kill(signal); process.on(signal, handler); return handler; });
try {
    process.exitCode = await new Promise((resolveStatus, reject) => {
        child.once('error', reject);
        child.once('exit', (code, signal) => resolveStatus(code ?? ({SIGINT: 130, SIGTERM: 143, SIGHUP: 129}[signal] || 1)));
    });
} finally { signals.forEach((signal, index) => process.off(signal, handlers[index])); }
`;

/** Build a source-and-token package; runtime distribution is deliberately separate. */
export async function packageElectronStarter({sourceDir = starterSourceDirectory,
    outputDir = join(root, '.build/electron-starter'), native = {}} = {}) {
    sourceDir = resolve(sourceDir);
    outputDir = resolve(outputDir);
    if (contains(sourceDir, outputDir) || contains(outputDir, sourceDir)) {
        throw new Error('Source and output directories must not overlap');
    }
    const replace = await existingOutput(outputDir);
    const manifestBytes = await readFile(join(sourceDir, 'manifest.json'));
    const manifest = JSON.parse(manifestBytes.toString('utf8'));
    if (manifest.schemaVersion !== 1 || manifest.license !== 'BSD-3-Clause' || !Array.isArray(manifest.programs)) {
        throw new Error('Expected the version 1 BSD-3-Clause starter manifest');
    }
    const ids = new Set();
    for (const program of manifest.programs) {
        if (!/^[a-z][a-z0-9]*$/.test(program.id) || program.file !== program.id + '.bas' || ids.has(program.id) ||
            !/^specs\/[a-z][a-z0-9-]*\.md$/.test(program.specification)) {
            throw new Error('Manifest programs require unique safe ids, matching .bas files and a specification');
        }
        ids.add(program.id);
    }
    if (!ids.has('intro')) throw new Error('The package requires an intro entry point');
    const docs = await markdownFiles(sourceDir);
    for (const program of manifest.programs) {
        if (!docs.includes(program.specification)) throw new Error(`Missing specification: ${program.specification}`);
    }
    const inputs = new Map([['manifest.json', manifestBytes]]);
    for (const path of [...manifest.programs.map(program => program.file), ...docs].sort()) {
        inputs.set(path, await readFile(join(sourceDir, path)));
    }
    // A custom English-only collection may omit the locale directory.
    const german = (await readdir(sourceDir)).includes('de');
    const catalogs = german ? ['activities', ...ids].map(id => 'de/' + id + '.json') : [];
    for (const path of catalogs) inputs.set(path, await readFile(join(sourceDir, path)));
    const json = path => JSON.parse(inputs.get(path).toString('utf8'));
    const activities = german && json('de/activities.json');
    const files = new Map(inputs);
    files.set('LICENSE', await readFile(join(root, 'LICENSE')));
    files.set('run.mjs', Buffer.from(launcher));
    const menuPrograms = [];
    const languages = german ? ['en', 'de'] : ['en'];
    for (const language of languages) {
        const prefix = language === 'de' ? 'de-' : '';
        for (const program of manifest.programs) {
            const base = prefix + program.id;
            const filename = base + '.bas';
            const original = inputs.get(program.file).toString('utf8');
            const source = language === 'de' ? germanStarterSource(original, program.id,
                json('de/' + program.id + '.json'), manifest.programs, activities) : original;
            if (prefix) files.set(filename, Buffer.from(source));
            files.set(base + '.bbc', await tokenizeStarterSource(source, {filename, native}));
            if (program.id === 'intro') continue;
            const adapter = starterMenuSource(source, language);
            const path = 'menu/' + base;
            files.set(path + '.bas', Buffer.from(adapter));
            files.set(path + '.bbc', await tokenizeStarterSource(adapter, {filename: path + '.bas', native}));
            menuPrograms.push({id: base, source: path + '.bas', file: path + '.bbc', standaloneSource: filename});
        }
    }
    const executable = resolve(native.executable || join(root, '.build/crispbasic-native'));
    const receipt = {
        schemaVersion: 1, format, license: 'BSD-3-Clause', entryPoint: 'intro.bbc', timestampEpoch: 0,
        sourceManifest: 'manifest.json', launcher: 'run.mjs', languages, menuPrograms,
        tokenizer: {method: 'native-save-exact-round-trip', nativeExecutableSha256: digest(await readFile(executable))},
        files: [...files].sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([path, bytes]) =>
            ({path, bytes: bytes.length, sha256: digest(bytes), mode: path === 'run.mjs' ? '0755' : '0644'}))
    };
    // Recheck the snapshot before publishing so concurrent source/doc edits
    // cannot silently produce a package assembled from changing inputs.
    if (JSON.stringify(await markdownFiles(sourceDir)) !== JSON.stringify(docs)) {
        throw new Error('Source documentation changed while packaging; rerun the build');
    }
    for (const [path, bytes] of inputs) {
        if (!(await readFile(join(sourceDir, path))).equals(bytes)) {
            throw new Error(`Source changed while packaging: ${path}; rerun the build`);
        }
    }
    await mkdir(dirname(outputDir), {recursive: true});
    const stage = await mkdtemp(join(dirname(outputDir), '.electron-starter-stage-'));
    let backup;
    try {
        for (const [path, bytes] of files) {
            await mkdir(dirname(join(stage, path)), {recursive: true});
            await writeFile(join(stage, path), bytes, {mode: path === 'run.mjs' ? 0o755 : 0o644});
            await chmod(join(stage, path), path === 'run.mjs' ? 0o755 : 0o644);
        }
        await writeFile(join(stage, 'package-manifest.json'), jsonBytes(receipt), {mode: 0o644});
        await chmod(join(stage, 'package-manifest.json'), 0o644);
        await reproducibleMetadata(stage);
        if (replace) {
            backup = await mkdtemp(join(dirname(outputDir), '.electron-starter-old-'));
            await rm(backup, {recursive: true});
            await rename(outputDir, backup);
        }
        try { await rename(stage, outputDir); } catch (error) {
            if (backup) await rename(backup, outputDir);
            backup = undefined;
            throw error;
        }
        if (backup) await rm(backup, {recursive: true, force: true});
        return {outputDir, manifest: receipt};
    } finally {
        await rm(stage, {recursive: true, force: true});
    }
}

async function main(args) {
    const options = {native: {}};
    let json = false;
    let runnerExecutable;
    const runnerArgs = [];
    for (let index = 0; index < args.length; index++) {
        let option = args[index];
        let inlineValue;
        const equals = option.indexOf('=');
        if (equals !== -1) {
            inlineValue = option.slice(equals + 1);
            option = option.slice(0, equals);
        }
        if (option === '--help') {
            console.log('Usage: node scripts/package-electron-starter.mjs [--output DIR] [--source DIR] [--native-executable FILE]\n' +
                '       [--native-runner FILE] [--native-runner-arg ARG] [--json]\n' +
                'Build the native tokenizer first with npm run build:native. The package launcher uses the normal full SDL runner.');
            return;
        }
        if (option === '--json' && inlineValue === undefined) { json = true; continue; }
        if (!['--output', '-o', '--source', '--native-executable', '--native-runner', '--native-runner-arg'].includes(option)) {
            throw new Error('Unknown or incomplete option: ' + option);
        }
        const value = inlineValue === undefined ? args[++index] : inlineValue;
        if (value === undefined || value === '') throw new Error('Missing value for ' + option);
        if (option === '--source') options.sourceDir = value;
        else if (option === '--native-executable') options.native.executable = value;
        else if (option === '--native-runner') runnerExecutable = value;
        else if (option === '--native-runner-arg') runnerArgs.push(value);
        else options.outputDir = value;
    }
    if (runnerArgs.length && !runnerExecutable) throw new Error('--native-runner-arg requires --native-runner');
    if (runnerExecutable) options.native.runner = {executable: runnerExecutable, args: runnerArgs};
    const result = await packageElectronStarter(options);
    if (json) console.log(JSON.stringify(result));
    else console.log(`Packaged ${result.manifest.files.filter(file => file.path.endsWith('.bbc')).length} programs in ${result.outputDir}\n` +
        `Launch with: node ${join(result.outputDir, 'run.mjs')}`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    main(process.argv.slice(2)).catch(error => { console.error(error.message); process.exitCode = 1; });
}
