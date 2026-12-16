#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Build SDLIDE and TouchIDE from their hash-locked sources into native SDL
// applications on the route the IDE audit emits (native, native-bbcsdl,
// --allow-file-io, --allow-native-graphics, INSTALLed libraries linked from
// ide/libraries.lock.json). Decoding the tokenized blobs belongs to this probe,
// as in scripts/audit-ide.mjs. The C toolchain command is the one
// buildCompiledC uses for the native target; it is run directly here so the
// warnings, timing and source adjustments are recorded. Usage:
//   node validation/ide-e2e-20261204/build-ide.mjs OUTPUT_DIR [--upstream CHECKOUT] [--cc CC] [--only NAME] [--readable-menus] [--emit-only] [--arch arm64|x64]
import {execFileSync, spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {basename, dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {decodeInterpreterSource} from '../../src/detokenize.mjs';
import {cacheSDLIDEDefaultMenuFont, fastSDLIDEMenus, fastSDLIDEStatusbar, fastSDLIDEToolbar,
    loadSDLIDEKeywords, prioritiseSDLIDERun, readableSDLIDEMenus, writeSDLIDEColourSwatches} from '../../src/sdlide-menus.mjs';
import {compileSource} from '../../src/compiler/index.mjs';
import {loadLockedLibraries} from '../../src/library-lock.mjs';
import {validateIDEResourceLock} from '../../src/ide-resources.mjs';
import {touchIDEDirectorySort} from './touchide-directory-sort.mjs';
import {verifyNativeCompiledExecutable} from '../../src/compiler-targets.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const {values, positionals} = parseArgs({allowPositionals: true,
    options: {upstream: {type: 'string'}, cc: {type: 'string'}, only: {type: 'string'}, 'readable-menus': {type: 'boolean'},
        'emit-only': {type: 'boolean'}, arch: {type: 'string'}}});
if (positionals.length !== 1) throw new Error('Usage: build-ide.mjs OUTPUT_DIR [--upstream CHECKOUT] [--cc CC] [--only NAME] [--readable-menus] [--emit-only] [--arch arm64|x64]');
const architecture = values.arch ?? process.arch;
if (values.arch !== undefined && (process.platform !== 'darwin' || !['arm64', 'x64'].includes(architecture)))
    throw new Error('--arch selects arm64 or x64 on macOS');
const out = resolve(positionals[0]);
mkdirSync(out, {recursive: true});
const checkout = resolve(values.upstream || join(root, '.build/BBCSDL'));
const cc = values.cc || process.env.CC || (process.platform === 'darwin' ? 'cc' : 'gcc');
const sha256 = value => createHash('sha256').update(value).digest('hex');
const lock = JSON.parse(readFileSync(join(root, 'ide/upstream.lock.json'), 'utf8')).bbcSDL;
const libraries = loadLockedLibraries({checkout});
const ccVersion = execFileSync(cc, ['--version'], {encoding: 'utf8'}).split('\n')[0];
const receipt = {commit: lock.commit, cc, ccVersion, platform: process.platform, arch: architecture, programs: []};
function touchIDEStarter(source, bytes) {
    // PTR(PROCinit)+1 in the interpreter points at the first record after
    // DEF PROCinit. The two PRINT# strings write those records including
    // their carriage returns. Reuse those bytes in the compiled application.
    const definition = Buffer.from([0xdd, 0x20, 0xf2, 0x69, 0x6e, 0x69, 0x74, 0x0d]);
    let starter;
    for (let offset = 0; bytes[offset]; offset += bytes[offset]) {
        const next = offset + bytes[offset];
        if (!bytes.subarray(offset + 3, next).equals(definition)) continue;
        const second = next + bytes[next], end = second + bytes[second];
        if (second <= next || end <= second || end >= bytes.length || starter)
            throw new Error('Invalid TouchIDE starter record boundaries');
        starter = Buffer.concat([bytes.subarray(next, end), Buffer.of(0)]);
    }
    const original = 'PRINT #F%,$(PTR(PROCinit)+1),$(PTR(PROCinit)+1+PTR#F%) : BPUT#F%,0';
    if (!starter || source.split(original).length !== 2)
        throw new Error('Locked TouchIDE starter routine no longer matches the compiled build');
    const writes = [];
    for (let offset = 0; offset < starter.length; offset += 16) {
        const text = Array.from(starter.subarray(offset, offset + 16), value => 'CHR$(' + value + ')').join('+');
        writes.push('BPUT#F%,' + text + ';');
    }
    return {source: source.replace(original, writes.join('\n')), starter};
}
function stageSDLIDECompanions(file) {
    const resourceLock = validateIDEResourceLock(JSON.parse(readFileSync(join(root, 'ide/resources.lock.json'))));
    if (resourceLock.bbcSDL.commit !== lock.commit || resourceLock.entryPoint !== file.path)
        throw new Error('SDLIDE source and companion resources use different locks');
    const companions = resourceLock.files.filter(resource =>
        dirname(resource.path) === dirname(file.path) && !lock.files.some(editor => editor.path === resource.path));
    for (const resource of companions) {
        const bytes = execFileSync('git', ['-C', checkout, 'show', `${lock.commit}:${resource.sourcePath}`]);
        if (bytes.length !== resource.bytes || sha256(bytes) !== resource.sha256)
            throw new Error('IDE companion blob mismatch: ' + resource.sourcePath);
        writeFileSync(join(out, basename(resource.path)), bytes);
    }
    return companions.map(({path, sha256}) => ({path: basename(path), sha256}));
}
for (const file of lock.files) {
    const name = basename(file.path, '.bbc');
    if (values.only && values.only !== name) continue;
    const bytes = execFileSync('git', ['-C', checkout, 'show', `${lock.commit}:${file.path}`], {maxBuffer: 8 << 20});
    if (bytes.length !== file.bytes || sha256(bytes) !== file.sha256) throw new Error('IDE blob mismatch: ' + file.path);
    const source = decodeInterpreterSource(bytes, {filename: file.path});
    const touch = name === 'touchide' ? touchIDEStarter(source, bytes) : null;
    const sourceAdjustments = [];
    let adjusted = source;
    if (touch) {
        adjusted = touch.source;
        sourceAdjustments.push('TouchIDE starter records from the locked binary');
        if (process.platform === 'win32') {
            for (const [original, replacement] of [['FreeSans,16', 'DejaVuSans,16'], ['FreeMono,16', 'DejaVuSansMono,16']]) {
                if (adjusted.split(original).length !== 2)
                    throw new Error('Locked TouchIDE Windows default font no longer matches: ' + original);
                adjusted = adjusted.replace(original, replacement);
            }
            sourceAdjustments.push('use the packaged DejaVu defaults for Windows TouchIDE');
        }
        if (architecture === 'x64') {
            const keepInitializer = process.platform === 'linux';
            adjusted = touchIDEDirectorySort(adjusted, file.sha256, libraries['@lib$/sortlib.bbc'].sha256, {keepInitializer});
            sourceAdjustments.push(keepInitializer ? 'Linux x64 TouchIDE directory type/name sort via the bounded compiled @fn%(14)' :
                'use the compiled TouchIDE sorter on x86-64');
        }
    } else {
        const timer = 'DEF PROCtimer(F%) : LOCAL $$Accs%%';
        if (source.split(timer).length !== 2) throw new Error('Locked SDLIDE timer handler no longer matches');
        // Renderer calls can take longer than the timer interval. Suspend
        // this timer while its own handler runs; ENDPROC restores the trap.
        adjusted = source.replace(timer, () => timer + '\nON TIME LOCAL OFF');
        sourceAdjustments.push('suspend SDLIDE timer while its handler is running');
        const execute = /DEF PROCexecute\(bbcfile\$, flag\$\)\nON ERROR LOCAL IF FALSE THEN\n([\s\S]*?)\nENDIF : RESTORE ERROR\nENDPROC/g;
        if ([...adjusted.matchAll(execute)].length !== 1)
            throw new Error('Locked SDLIDE child launch procedure no longer matches');
        adjusted = adjusted.replace(execute, (_, body) =>
            'DEF PROCexecute(bbcfile$, flag$)\n' +
            'ON ERROR LOCAL PROCmessagebox("SDLIDE", REPORT$, &30) : RESTORE ERROR : ENDPROC\n' +
            body + '\nRESTORE ERROR\nENDPROC');
        sourceAdjustments.push('show child launch errors in the SDLIDE dialog');
        if (process.platform === 'win32') {
            const launch = adjusted.split('\n').filter(line => line.startsWith('SYS "WinExec",') && line.includes('bbcsdl'));
            if (launch.length !== 1) throw new Error('Locked SDLIDE Windows interpreter launch no longer matches');
            adjusted = adjusted.replace(launch[0],
                'LOCAL launch%%, launchResult%\nlaunch%%=SYS("WinExec")\n' +
                'IF launch%%=0 THEN ERROR 254,"Cannot run the SDLIDE child interpreter"\n' +
                launch[0].replace('SYS "WinExec"', 'SYS launch%%').replace('bbcsdl', 'bbcsdl.exe') +
                ' TO launchResult%\nIF launchResult%<=31 THEN ERROR 254,"Cannot run the SDLIDE child interpreter"');
            sourceAdjustments.push('check the Windows SDLIDE child interpreter launch result');
        }
        const about = 'AboutBox% = FN_newdialog("About SDLIDE", 150, 72)';
        const aboutButton = 'PROC_button(AboutBox%, "OK", 1, 58, 56, 34, 11, 0)';
        if (adjusted.split(about).length !== 2 || adjusted.split(aboutButton).length !== 2)
            throw new Error('Locked SDLIDE About dialog no longer matches');
        adjusted = adjusted.replace(about, 'AboutBox% = FN_newdialog("About SDLIDE", 150, 83)')
            .replace(aboutButton, 'PROC_static(AboutBox%, "Compiled and packaged by CrispBASIC", 106, 4, 54, 142, 9, SS_CENTER)\n' +
                'PROC_button(AboutBox%, "OK", 1, 58, 67, 34, 11, 0)');
        sourceAdjustments.push('credit CrispBASIC packaging in the SDLIDE About dialog');
        if (architecture === 'x64') {
            // The pinned sortlib supplies a machine-code address on desktop x64.
            // Keep its initializer and use the bounded ascending sort at the two editor call sites.
            const directorySort = 'C% = N%\nCALL Sort%%, type&(1), name$(1)';
            const procedureSort = 'IF SortList% C% = N% : CALL Sort%%, d$(1), l%(1)';
            if (libraries['@lib$/sortlib.bbc'].sha256 !== 'e45ca1d66650025559ad24be27d1f4191d4bdaff4bfe51ae4a67a8fccb7bb7e5' ||
                !adjusted.includes('Sort%% = FN_sortinit(0,2)') || (adjusted.match(/Sort%%/gi) ?? []).length !== 3 ||
                adjusted.split(directorySort).length !== 2 || adjusted.split(procedureSort).length !== 2)
                throw new Error('Locked SDLIDE sort call sites no longer match');
            adjusted = adjusted.replace(directorySort, 'C% = N%\nCALL @fn%(14), type&(1), name$(1)')
                .replace(procedureSort, 'IF SortList% C% = N% : CALL @fn%(14), d$(1), l%(1)');
            sourceAdjustments.push('use the compiled ascending sort for SDLIDE directory and procedure lists on x86-64');
        }
        adjusted = loadSDLIDEKeywords(adjusted);
        sourceAdjustments.push('read the original LF-delimited keyword database');
        adjusted = writeSDLIDEColourSwatches(adjusted);
        sourceAdjustments.push('write solid colour swatches without capturing the display');
        if (values['readable-menus']) {
            adjusted = readableSDLIDEMenus(adjusted);
            sourceAdjustments.push('explicit SDLIDE menu text colours');
        }
        adjusted = fastSDLIDEMenus(adjusted);
        sourceAdjustments.push('measure menu labels and row height with the SDL graphics font and reuse unchanged menu frames');
        adjusted = cacheSDLIDEDefaultMenuFont(adjusted);
        sourceAdjustments.push('reuse menu widths for the bundled default font at the same cell height');
        adjusted = fastSDLIDEStatusbar(adjusted);
        sourceAdjustments.push('measure status-bar fields from a single graphics font snapshot');
        adjusted = prioritiseSDLIDERun(adjusted);
        sourceAdjustments.push('dispatch a queued SDLIDE Run before the next timer update or listing repaint');
        adjusted = fastSDLIDEToolbar(adjusted);
        sourceAdjustments.push('draw the SDLIDE toolbar and its hotspot using one window height per frame');
        sourceAdjustments.push('outline the active SDLIDE menu without obscuring its toolbar label');
    }
    let started = process.hrtime.bigint();
    const result = compileSource(adjusted, {target: 'native', numericProfile: 'native-bbcsdl', allowFileIO: true,
        allowNativeGraphics: true, filename: file.path, libraries});
    const generateMs = Number(process.hrtime.bigint() - started) / 1e6;
    const cPath = join(out, name + '.c'), exe = join(out, name);
    writeFileSync(cPath, result.c);
    const companions = name === 'SDLIDE' ? stageSDLIDECompanions(file) : undefined;
    if (values['emit-only']) {
        receipt.programs.push({path: file.path, sourceSha256: file.sha256, cSha256: sha256(result.c),
            status: 'emitted', companions, sourceAdjustments});
        continue;
    }
    const removeUnused = process.platform === 'darwin' ? '-Wl,-dead_strip' : '-Wl,--gc-sections';
    const archArgs = process.platform === 'darwin' ? ['-arch', architecture === 'x64' ? 'x86_64' : 'arm64'] : [];
    const args = [...archArgs, '-std=c99', '-Os', '-ffunction-sections', '-fdata-sections', cPath, removeUnused, '-lm', '-o', exe];
    started = process.hrtime.bigint();
    const build = spawnSync(cc, args, {encoding: 'utf8', maxBuffer: 64 << 20});
    const buildMs = Number(process.hrtime.bigint() - started) / 1e6;
    if (build.error) throw build.error;
    const diagnostics = build.stderr || '';
    writeFileSync(join(out, name + '.cc.log'), diagnostics);
    const warnings = diagnostics.match(/warning: [^\n]*/g) || [];
    const entry = {path: file.path, sourceSha256: file.sha256, cBytes: Buffer.byteLength(result.c), cSha256: sha256(result.c),
        libraries: (result.metadata.libraries || []).map(l => l.filename), generateMs: Math.round(generateMs),
        command: [cc, ...args.map(a => a.replace(out + '/', ''))].join(' '), buildMs: Math.round(buildMs),
        status: build.status, warningCount: warnings.length,
        sourceAdjustments, compiledSourceSha256: sha256(adjusted),
        ...(touch ? {starterSha256: sha256(touch.starter)} : {}),
        warningKinds: Object.entries(warnings.reduce((m, w) => { const k = (w.match(/\[(-W[^\]]+)\]/) || [, 'other'])[1]; m[k] = (m[k] || 0) + 1; return m; }, {}))};
    if (build.status === 0) {
        const binary = readFileSync(exe);
        entry.binaryBytes = binary.length;
        entry.binarySha256 = sha256(binary);
        entry.abi = verifyNativeCompiledExecutable(binary, {architecture});
        if (companions) entry.companions = companions;
    }
    receipt.programs.push(entry);
    console.error(JSON.stringify(entry));
}
writeFileSync(join(out, "build.json"), JSON.stringify(receipt, null, 2) + "\n");
console.log(JSON.stringify(receipt, null, 2));
if (!values['emit-only'] && receipt.programs.some(program => program.status !== 0)) process.exitCode = 1;
