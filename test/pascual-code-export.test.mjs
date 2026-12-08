// SPDX-License-Identifier: BSD-3-Clause
// The Code tab's Pascal → desktop C export: package admission, refusal of
// corrupted or mismatched packages, real translation by the packaged worker,
// byte identity with the standalone editor and authored-line diagnostics.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import fs from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {fileURLToPath, pathToFileURL} from 'node:url';
import JSZip from 'jszip';

import {PASCUAL_TRANSLATOR_DESTINATION, readPascualTranslatorLock, renderPins, unpackArchive,
    verifyPascualTranslatorPackage} from '../scripts/package-pascual-translator.mjs';
import {PASCUAL_EXPORT_ACTION, PascualExportError, exportPascalDesktopC, loadPascualTranslator, pascualDiagnostic,
    pascualExportFilename, pascualExportSummary, translatePascalToDesktopC} from '../overlay/scratch-gui/src/lib/bw-lang/pascual-export.js';
import {PASCUAL_TRANSLATOR_PINS} from '../overlay/scratch-gui/src/lib/bw-lang/pascual-translator-pins.js';
import {compilerMatrix} from '../overlay/scratch-gui/src/lib/bw-matrix/compiler-routes.js';
import {nodeWorkerOptions} from './helpers/pascual-node-worker.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const pascual = path.join(root, 'services/pascal-variants/pascual');
const receipts = path.join(root, 'docs/receipts/pascual-translator-20261205');
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const reference = JSON.parse(await fs.readFile(path.join(pascual, 'translator-reference.json'), 'utf8'));
const fixture = name => fs.readFile(path.join(pascual, 'fixtures', name), 'utf8');
const scoped = await fixture('scoped.pas');
const crc = await fixture('checksum.pas');
// The six sources of verify-translator.mjs, the replay recorded in translator-reference.json.
const CASES = [
    ['product', scoped, 'Pascal 42\n'],
    ['edited-product', scoped.replace(':= 7', ':= 8'), 'Pascal 48\n'],
    ['checksum', crc, '10673\n'],
    ['edited-checksum', crc.replace('123456789', '123456788'), '14736\n'],
    ['numeric', await fixture('numeric.pas'), '0  1.23456789012345E+000\n-2147483648\nEOF\n'],
    ['binary-and-empty', "program Bytes; begin writeln(CrispCRC16('')); writeln(CrispCRC16('A'#0#$ff)) end.\n",
        '65535\n63729\n']
];

const fileFetch = directory => async url => {
    const file = path.join(directory, path.basename(new URL(url).pathname));
    try {
        const data = await fs.readFile(file);
        return {ok: true, status: 200, arrayBuffer: async () => data.buffer.slice(data.byteOffset, data.byteOffset + data.length)};
    } catch {
        return {ok: false, status: 404, arrayBuffer: async () => new ArrayBuffer(0)};
    }
};
const baseOf = directory => pathToFileURL(directory).href + '/';
const load = (directory = PASCUAL_TRANSLATOR_DESTINATION, options = {}) =>
    loadPascualTranslator({baseURL: baseOf(directory), fetchImpl: fileFetch(directory), ...options});
const copyPackage = async () => {
    const directory = await fs.mkdtemp(path.join(os.tmpdir(), 'pascual-package-'));
    await fs.cp(PASCUAL_TRANSLATOR_DESTINATION, directory, {recursive: true});
    return directory;
};
const translator = await load();
const translate = source => translatePascalToDesktopC({source, translator, ...nodeWorkerOptions});

test('the staged package, its pins and the receipt archive agree with the lock', async () => {
    const lock = await readPascualTranslatorLock();
    await verifyPascualTranslatorPackage(PASCUAL_TRANSLATOR_DESTINATION, lock);
    assert.equal(renderPins(lock), await fs.readFile(
        path.join(root, 'overlay/scratch-gui/src/lib/bw-lang/pascual-translator-pins.js'), 'utf8'));
    assert.equal(lock.compilerHtml.sha256, reference.compilerHtmlSha256, 'the admitted editor is the replayed editor');
    assert.equal(lock.identity.compilerWasmSha256, reference.compilerWasmSha256);
    // The worker the Code tab runs is the reviewed worker.js of PR 2361.
    assert.equal(await fs.readFile(path.join(PASCUAL_TRANSLATOR_DESTINATION, 'worker.js'), 'utf8'),
        await fs.readFile(path.join(pascual, 'compiler/worker.js'), 'utf8'));
    const archive = await fs.readFile(path.join(root, lock.archive.path));
    const tampered = Buffer.from(archive);
    tampered[tampered.length >> 1] ^= 1;
    await assert.rejects(unpackArchive(tampered, lock), /archive differs from the lock/);
});

test('missing, truncated, corrupted and mismatched packages are refused before a worker starts', async t => {
    await assert.rejects(loadPascualTranslator({baseURL: null}), {code: 'unavailable'});
    // The services directory is a plausible but wrong package path.
    await assert.rejects(load(path.join(pascual, 'compiler')), {code: 'missing', message: /incomplete: jszip\.min\.js \(HTTP 404\)/});
    const directory = await copyPackage();
    t.after(() => fs.rm(directory, {recursive: true, force: true}));
    const wasm = path.join(directory, 'compiler.wasm');
    const original = await fs.readFile(wasm);
    const flipped = Buffer.from(original);
    flipped[1000] ^= 0x40;
    await fs.writeFile(wasm, flipped);
    await assert.rejects(load(directory), {code: 'corrupted', message: /compiler\.wasm has 317669 bytes, SHA-256 [0-9a-f]{12}…; the pinned member has 317669 bytes, SHA-256 ab9cd632a8b5…/});
    await fs.writeFile(wasm, original.subarray(0, 4096));
    await assert.rejects(load(directory), {code: 'corrupted', message: /compiler\.wasm has 4096 bytes/});
    await fs.writeFile(wasm, original);
    await fs.rm(path.join(directory, 'runtime.json'));
    await assert.rejects(load(directory), {code: 'missing', message: /runtime\.json/});
    await fs.cp(path.join(PASCUAL_TRANSLATOR_DESTINATION, 'runtime.json'), path.join(directory, 'runtime.json'));
    await load(directory);
    // A build whose pins name another translator refuses this package.
    const otherPins = JSON.parse(JSON.stringify(PASCUAL_TRANSLATOR_PINS));
    otherPins.identity.pascualRevision = '0'.repeat(40);
    await assert.rejects(load(directory, {pins: otherPins}), {code: 'mismatch'});
    const swapped = JSON.parse(JSON.stringify(PASCUAL_TRANSLATOR_PINS));
    swapped.files['compiler.wasm'] = swapped.files['compiler.js'];
    await assert.rejects(load(directory, {pins: swapped}), {code: 'corrupted', message: /compiler\.wasm/});
});

test('the Code-tab worker reproduces the standalone editor for all six replayed sources', async t => {
    const work = await fs.mkdtemp(path.join(os.tmpdir(), 'pascual-code-export-'));
    t.after(() => fs.rm(work, {recursive: true, force: true}));
    for (const [name, source] of CASES) {
        const bytes = await translate(source);
        const zip = await JSZip.loadAsync(bytes);
        const manifest = JSON.parse(await zip.file('manifest.json').async('string'));
        const sample = reference.samples.find(entry => entry.name === name);
        assert.equal(sha256(source), sample.sourceSha256, name);
        assert.equal(await zip.file('source/main.pas').async('string'), source, `${name}: authored source kept`);
        assert.equal(sha256(await zip.file('program.c').async('nodebuffer')), sample.generatedCSha256,
            `${name}: generated C equals native Pascual`);
        assert.equal(manifest.files['source/main.pas'].sha256, sample.sourceSha256);
        assert.equal(manifest.files['program.c'].sha256, sample.generatedCSha256);
        assert.deepEqual({format: manifest.format, target: manifest.target, compilerHost: manifest.compilerHost,
            build: manifest.build, run: manifest.run, pascualRevision: manifest.pascualRevision,
            crisplibRevision: manifest.crisplibRevision, compilerWasmSha256: manifest.compilerWasmSha256}, {
            format: 'brickwright-pascual-browser-to-desktop-c-v1', target: 'desktop-c', compilerHost: 'wasm32-emscripten',
            build: 'make CC=clang', run: './app', pascualRevision: 'a99dc89fe39ad6949fa20fce614e2a48f7218001',
            crisplibRevision: '35655fae4ed1acf40c93c156fbc273fdbf642821', compilerWasmSha256: reference.compilerWasmSha256});
        for (const notice of ['runtime/LICENSE', 'crisplib/LICENSE', 'LICENSE.Brickwright', 'Makefile', 'README.txt']) {
            assert.ok(zip.file(notice), `${name}: ${notice}`);
        }
        await fs.writeFile(path.join(work, name + '.zip'), bytes);
    }
    // Chromium's download from the standalone editor in the qualifying CI run.
    assert.deepEqual(await fs.readFile(path.join(work, 'checksum.zip')), await fs.readFile(path.join(receipts, 'checksum.zip')),
        'the checksum project is byte-identical to the standalone editor download');
    assert.deepEqual(Buffer.from(await translate(crc)), await fs.readFile(path.join(work, 'checksum.zip')), 'repeat export');
});

test('translator diagnostics point to the authored line', async () => {
    const unknown = await translate('program Bad;\nbegin\n  writeln(missing)\nend.\n').catch(error => error);
    assert.ok(unknown instanceof PascualExportError);
    assert.equal(unknown.code, 'diagnostic');
    assert.deepEqual([unknown.diagnostic.line, unknown.diagnostic.column], [3, 18]);
    assert.equal(unknown.diagnostic.raw, reference.diagnostics[0]);
    assert.equal(unknown.message, 'main.pas:3:18: Unknown identifier: MISSING\n    3 |   writeln(missing)\n      |                  ^');
    const comment = await translate('program Bad;\nbegin { unfinished\n').catch(error => error);
    assert.equal(comment.diagnostic.raw, reference.diagnostics[1]);
    assert.match(comment.message, /^main\.pas:2:7: Unterminated comment\n {4}2 \| begin \{ unfinished/);
    const long = await translate('program Bad;\n' + ' '.repeat(256) + 'begin end.\n').catch(error => error);
    assert.equal(long.diagnostic.raw, reference.diagnostics[2]);
    assert.match(long.message, /^main\.pas:2: Pascual reads at most 255 bytes per source line\n/);
    const include = await translate('program Bad;\n{$I missing.inc}\nbegin end.\n').catch(error => error);
    assert.equal(include.message, reference.diagnostics[3]);
    assert.equal(include.diagnostic.line, null);
    // Windows line endings: the row still names the authored line.
    const crlf = await translate('program Bad;\r\nbegin\r\n  writeln(missing)\r\nend.\r\n').catch(error => error);
    assert.equal(crlf.diagnostic.line, 3);
    assert.match(crlf.message, /\n {4}3 \| {3}writeln\(missing\)\n/);
    assert.equal(pascualDiagnostic('Something else\nError: Pascual exited 2', '').text, 'Something else');
});

test('export keeps the authored bytes, names the project and stops cleanly', async () => {
    const crlf = crc.replace(/\n/g, '\r\n');
    const exported = await exportPascalDesktopC({source: crlf, projectTitle: 'Prüfsumme demo/1',
        loadTranslator: async () => translator, ...nodeWorkerOptions});
    assert.equal(exported.filename, 'Pru-fsumme-demo-1-pascual-c.zip');
    assert.equal(pascualExportFilename(''), 'program-pascual-c.zip');
    const zip = await JSZip.loadAsync(exported.bytes);
    assert.equal(await zip.file('source/main.pas').async('string'), crlf, 'CRLF survives');
    assert.equal(exported.sourceSha256, sha256(crlf));
    assert.deepEqual(exported.receipt, {profile: 'pascual-desktop-c', entry: 'source/main.pas', sourceSha256: sha256(crlf),
        pascualRevision: translator.identity.pascualRevision, crisplibRevision: translator.identity.crisplibRevision,
        compilerWasmSha256: reference.compilerWasmSha256, build: 'make CC=clang', run: './app', zipBytes: exported.bytes.length});
    assert.match(pascualExportSummary(exported), /make CC=clang && \.\/app/);
    const controller = new AbortController();
    const pending = translatePascalToDesktopC({source: scoped, translator, signal: controller.signal, ...nodeWorkerOptions});
    controller.abort();
    await assert.rejects(pending, {code: 'aborted'});
    await assert.rejects(translatePascalToDesktopC({source: scoped, translator, timeoutMs: 1, ...nodeWorkerOptions}),
        {code: 'timeout'});
    // The cached wasm remains intact after transfers, so the next export works.
    assert.equal(sha256(translator.wasm), reference.compilerWasmSha256);
    assert.equal(PASCUAL_EXPORT_ACTION, 'bw-pascual-export-desktop-c');
});

test('the compiler matrix lists the export behind the packaged translator', () => {
    const row = compilerMatrix.find(entry => entry.label === 'Pascual → C');
    assert.ok(row);
    assert.match(row.execution, /desktop C project ZIP/);
    const saved = process.env.BW_PASCUAL_TRANSLATOR_PATH;
    try {
        delete process.env.BW_PASCUAL_TRANSLATOR_PATH;
        assert.equal(row.available(), false);
        process.env.BW_PASCUAL_TRANSLATOR_PATH = 'static/pascual-translator/';
        assert.equal(row.available(), true);
    } finally {
        if (saved === undefined) delete process.env.BW_PASCUAL_TRANSLATOR_PATH;
        else process.env.BW_PASCUAL_TRANSLATOR_PATH = saved;
    }
});

// Opt-in: rebuild two exported projects with the host C compiler. The
// qualified target is Linux/Clang; macOS Clang is exercised when available.
test('exported projects build and print 10673, 14736, Pascal 42 and Pascal 48', {skip: process.env.BW_PASCUAL_NATIVE_BUILD !== '1' && 'set BW_PASCUAL_NATIVE_BUILD=1 for the native Pascal and C toolchains'}, async t => {
    const work = await fs.mkdtemp(path.join(os.tmpdir(), 'pascual-native-'));
    t.after(() => fs.rm(work, {recursive: true, force: true}));
    for (const [name, source, expected] of CASES.filter(([name]) => name.includes('checksum') || name.includes('product'))) {
        const dir = path.join(work, name);
        await fs.writeFile(dir + '.zip', await translate(source));
        // gate-shapes-allow: the host unzip, make and C compiler build the exported desktop project; that is what this qualifies.
        execFileSync('unzip', ['-q', dir + '.zip', '-d', dir]);
        execFileSync(process.env.MAKE || 'make', ['CC=' + (process.env.CC || 'clang')], {cwd: dir, stdio: 'pipe'});
        assert.equal(execFileSync(path.join(dir, 'app'), {cwd: dir, input: ''}).toString(), expected, name);
    }
});
