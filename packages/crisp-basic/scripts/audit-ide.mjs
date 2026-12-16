#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Audit unchanged pinned IDEs. Decoding belongs to this external probe, never
// to the independent compiler. First refusals are not complete feature lists.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFileSync, readdirSync} from 'node:fs';
import {dirname, join, relative, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {decodeInterpreterSource} from '../src/detokenize.mjs';
import {prepareSource, SourceError} from '../src/source.mjs';
import {compileSource, CompileError} from '../src/compiler/index.mjs';
import {compileTokenizedSource} from '../src/tokenized-compile.mjs';
import {listCompilerTargets} from '../src/compiler-target-catalog.mjs';
import {loadLockedLibraries} from '../src/library-lock.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const {values} = parseArgs({options: {upstream: {type: 'string'}, 'browser-file-io': {type: 'boolean'}, help: {type: 'boolean'}}});
if (values.help) {
    console.log('Usage: node scripts/audit-ide.mjs [--upstream BBCSDL_CHECKOUT] [--browser-file-io]\n' +
        'Read the exact locked IDE blobs, prepare interpreter input, and attempt C generation\n' +
        'for every catalog target plus native binary64. JSON goes to stdout.\n' +
        '--browser-file-io enables the existing virtual file I/O profile on both WASM targets.\n' +
        'A completed audit may contain compiler refusals; it does not build or run an IDE.\n' +
        'Default checkout: CRISP_BASIC_UPSTREAM or .build/BBCSDL (created by build:sdl:native).');
} else {
    const lock = JSON.parse(readFileSync(join(root, 'ide/upstream.lock.json'), 'utf8'));
    const sdl = JSON.parse(readFileSync(join(root, 'sdl/upstream.lock.json'), 'utf8')).bbcSDL;
    if (lock.schemaVersion !== 1 || lock.bbcSDL.commit !== sdl.commit || lock.bbcSDL.repository !== sdl.repository)
        throw new Error('IDE audit lock must match the pinned SDL interpreter source');
    const checkout = resolve(values.upstream || process.env.CRISP_BASIC_UPSTREAM || join(root, '.build/BBCSDL'));
    const git = args => execFileSync('git', ['-C', checkout, ...args], {maxBuffer: 8 << 20, stdio: ['ignore', 'pipe', 'pipe']});
    try {
        if (git(['rev-parse', '--verify', lock.bbcSDL.commit + '^{commit}']).toString().trim() !== lock.bbcSDL.commit)
            throw new Error('Unexpected upstream identity');
    } catch (error) {
        throw new Error('The IDE audit needs the pinned BBCSDL Git checkout; run build:sdl:native or pass --upstream. ' + error.message);
    }
    const sha256 = value => createHash('sha256').update(value).digest('hex');
    // INSTALL @lib$ + "<name>" links the hash-locked libraries (ide/libraries.lock.json).
    const libraries = loadLockedLibraries({checkout});
    const diagnostic = error => ({code: error.code, message: error.message, line: error.line,
        column: error.column, ...(error.basicLine !== undefined ? {basicLine: error.basicLine} : {})});
    const targets = listCompilerTargets();
    const routes = targets.map(target => ({target: target.id, numericProfile: target.numericProfile,
        ...(target.id === 'native' ? {allowFileIO: true, allowNativeGraphics: true} : {}),
        ...(values['browser-file-io'] && ['wasm32-wasi', 'wasm32-brickwright'].includes(target.id) ?
            {allowFileIO: true} : {})}));
    routes.push({target: 'native', numericProfile: 'binary64', allowFileIO: true, allowNativeGraphics: true});
    const programs = lock.bbcSDL.files.map(file => {
        const bytes = git(['show', lock.bbcSDL.commit + ':' + file.path]);
        if (bytes.length !== file.bytes || sha256(bytes) !== file.sha256)
            throw new Error('IDE source SHA-256/size mismatch: ' + file.path);
        const source = decodeInterpreterSource(bytes, {filename: file.path});
        let preparation;
        try {
            const prepared = prepareSource(source, {filename: file.path});
            const numbered = Buffer.from(prepared.numberedSource, 'latin1');
            preparation = {status: 'accepted', numberedBytes: numbered.length, numberedSha256: sha256(numbered)};
        } catch (error) {
            if (!(error instanceof SourceError)) throw error;
            preparation = {status: 'refused', diagnostic: diagnostic(error)};
        }
        const compilation = routes.map(options => {
            try {
                const browser = ['wasm32-wasi', 'wasm32-brickwright'].includes(options.target);
                const result = browser ? compileTokenizedSource(bytes, {...options, filename: file.path, libraries})
                    : compileSource(source, {...options, filename: file.path, libraries});
                return {...options, status: 'emitted-c', cBytes: Buffer.byteLength(result.c), cSha256: sha256(result.c),
                    ...(result.metadata.libraries ? {libraries: result.metadata.libraries} : {})};
            } catch (error) {
                if (!(error instanceof CompileError) && !(error instanceof SourceError)) throw error;
                return {...options, status: 'refused', diagnostic: diagnostic(error)};
            }
        });
        return {...file, decodedUtf8Sha256: sha256(source), preparation, compilation};
    });
    const sourcePaths = ['scripts/audit-ide.mjs', 'ide/upstream.lock.json', 'ide/libraries.lock.json', 'sdl/upstream.lock.json',
        'src/source.mjs', 'src/file-source.mjs', 'src/detokenize.mjs', 'src/compiler-target-catalog.mjs',
        'src/graphics-protocol.mjs', 'src/library-lock.mjs', 'src/tokenized-compile.mjs'];
    function compilerInputs(directory) {
        for (const entry of readdirSync(directory, {withFileTypes: true})) {
            const path = join(directory, entry.name);
            if (entry.isDirectory()) compilerInputs(path);
            else if (/\.(?:mjs|json)$/.test(entry.name)) sourcePaths.push(relative(root, path).replaceAll('\\', '/'));
        }
    }
    compilerInputs(join(root, 'src/compiler'));
    const attempts = programs.flatMap(program => program.compilation);
    console.log(JSON.stringify({schemaVersion: 1, format: 'crispbasic-upstream-ide-audit',
        scope: 'Source preparation and independent C emission only; no toolchain build, execution or full IDE qualification',
        upstream: {repository: lock.bbcSDL.repository, commit: lock.bbcSDL.commit},
        host: {platform: process.platform, architecture: process.arch, node: process.version},
        sourceInputs: sourcePaths.sort().map(path => ({path, sha256: sha256(readFileSync(join(root, path)))})),
        catalogTargets: targets.map(target => target.id),
        summary: {programs: programs.length, routesPerProgram: routes.length, attempts: attempts.length,
            emittedC: attempts.filter(attempt => attempt.status === 'emitted-c').length,
            refused: attempts.filter(attempt => attempt.status === 'refused').length},
        programs}, null, 2));
}
