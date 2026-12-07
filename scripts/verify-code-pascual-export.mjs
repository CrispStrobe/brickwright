// SPDX-License-Identifier: BSD-3-Clause
// Built-app check of Code → Export desktop C project (Pascual).
//
//   node scripts/verify-code-pascual-export.mjs packages/scratch-gui/build --results DIR [--cc clang] [--make make]
//
// Serves the assembled build on a loopback origin, aborts every request that
// leaves it, opens authored Pascal through Code's file picker, clicks the
// export action and saves the real download. Each ZIP must equal the packaged
// worker's output for the same source (run here under Node), its generated C
// must equal native Pascual's recorded hash, and the extracted project must
// build and print the replayed output. The edited checksum is changed in the
// editor and exported with the browser offline. A corrupted package and a
// translator diagnostic are also exercised through the UI.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {loadPascualTranslator, translatePascalToDesktopC} from '../overlay/scratch-gui/src/lib/bw-lang/pascual-export.js';
import {nodeWorkerOptions} from '../test/helpers/pascual-node-worker.mjs';

const {values, positionals} = parseArgs({allowPositionals: true, options: {results: {type: 'string'},
    cc: {type: 'string', default: 'clang'}, make: {type: 'string', default: 'make'}}});
assert.equal(positionals.length, 1, 'Pass the assembled Brickwright build directory.');
assert.ok(values.results, 'Pass --results DIR');
const site = path.resolve(positionals[0]);
const root = fileURLToPath(new URL('../', import.meta.url));
const pascual = path.join(root, 'services/pascal-variants/pascual');
const hash = data => createHash('sha256').update(data).digest('hex');
const reference = JSON.parse(await readFile(path.join(pascual, 'translator-reference.json'), 'utf8'));
const fixture = name => readFile(path.join(pascual, 'fixtures', name), 'utf8');
const scoped = await fixture('scoped.pas');
const crc = await fixture('checksum.pas');
const CASES = [
    ['product', scoped, 'Pascal 42\n'],
    ['edited-product', scoped.replace(':= 7', ':= 8'), 'Pascal 48\n'],
    ['checksum', crc, '10673\n'],
    ['numeric', await fixture('numeric.pas'), '0  1.23456789012345E+000\n-2147483648\nEOF\n'],
    ['binary-and-empty', "program Bytes; begin writeln(CrispCRC16('')); writeln(CrispCRC16('A'#0#$ff)) end.\n",
        '65535\n63729\n']
];
const EDITED = ['edited-checksum', crc.replace('123456789', '123456788'), '14736\n'];

const translatorDir = path.join(site, 'static/pascual-translator');
const nodeTranslator = await loadPascualTranslator({baseURL: 'file:///pascual/', fetchImpl: async url => {
    const data = await readFile(path.join(translatorDir, path.basename(new URL(url).pathname)));
    return {ok: true, status: 200, arrayBuffer: async () => data.buffer.slice(data.byteOffset, data.byteOffset + data.length)};
}});
const nodeZip = source => translatePascalToDesktopC({source, translator: nodeTranslator, ...nodeWorkerOptions});

let corruptWasm = false;
const types = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json',
    '.wasm': 'application/wasm', '.css': 'text/css', '.svg': 'image/svg+xml', '.txt': 'text/plain'};
const server = createServer(async (req, res) => {
    try {
        const pathname = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        const file = path.resolve(site, '.' + (pathname === '/' ? '/index.html' : pathname));
        if (!file.startsWith(site + path.sep)) return res.writeHead(404).end();
        let bytes = await readFile(file);
        if (corruptWasm && pathname.endsWith('/pascual-translator/compiler.wasm')) {
            bytes = Buffer.from(bytes);
            bytes[1000] ^= 0x40;
        }
        res.writeHead(200, {'Content-Type': types[path.extname(file)] || 'application/octet-stream',
            'Cache-Control': 'no-store'}).end(bytes);
    } catch (error) {
        res.writeHead(error.code === 'ENOENT' || error.code === 'EISDIR' ? 404 : 400).end();
    }
});
await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
const origin = `http://127.0.0.1:${server.address().port}`;
await mkdir(values.results, {recursive: true});
const work = await mkdtemp(path.join(os.tmpdir(), 'bw-pascual-code-export-'));
const requests = [];
const blocked = [];
let browser;

async function openEditor (context) {
    const page = await context.newPage();
    page.setDefaultTimeout(90000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    page.on('dialog', dialog => dialog.accept());
    await page.goto(origin + '/');
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, 'Pascal');
    return page;
}
async function openSource (page, name, source) {
    const file = path.join(work, name + '.pas');
    await writeFile(file, source);
    await page.getByTestId('bw-open-file').locator('input[type=file]').setInputFiles(file);
    // gate-shapes-allow: the opened file's text replaces the editor; the export below asserts the built program's output.
    await page.locator('.cm-content').filter({hasText: source.split('\n')[0].trim()}).waitFor();
}
// Code's ↓ split action lists the editable source first and the C export by name.
const action = async page => {
    const options = page.getByTestId('bw-code-primary-download-options');
    const ids = await options.locator('option').evaluateAll(list => list.map(option => option.value));
    assert.equal(ids[0], 'source', 'Pascal offers its editable source export first');
    assert.ok(ids.includes('bw-pascual-export-desktop-c'), `the C export is listed: ${ids.join(', ')}`);
    await options.selectOption('bw-pascual-export-desktop-c');
    const button = page.getByTestId('bw-code-primary-download');
    assert.equal(await button.getAttribute('aria-label'), 'Export desktop C project · Pascual');
    return button;
};
async function exportZip (page, name) {
    const marker = requests.length;
    const button = await action(page);
    const download = page.waitForEvent('download', {timeout: 60000});
    await button.click();
    const saved = await download.catch(async error => {
        await page.screenshot({path: path.join(values.results, `failed-${name}.png`)});
        const output = await page.getByTestId('bw-code-output').textContent({timeout: 1000}).catch(() => '(no output)');
        throw new Error(`${name}: no download. Code output: ${output}`, {cause: error});
    });
    const file = path.join(work, name + '.zip');
    await saved.saveAs(file);
    await page.getByTestId('bw-code-output').filter({hasText: 'Desktop C project'}).waitFor();
    return {file, filename: saved.suggestedFilename(), requests: requests.slice(marker),
        summary: await page.getByTestId('bw-code-output').textContent()};
}
function buildAndRun (zip, name) {
    const dest = path.join(work, 'extracted ' + name);
    // gate-shapes-allow: the host unzip, make and C compiler build the exported desktop project; that is what this qualifies.
    execFileSync('unzip', ['-q', zip, '-d', dest]);
    execFileSync(values.make, ['CC=' + values.cc], {cwd: dest, stdio: 'pipe'});
    return {dest, stdout: execFileSync(path.join(dest, 'app'), {cwd: dest, input: ''}).toString()};
}

try {
    browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
    const newContext = async () => {
        const created = await browser.newContext({locale: 'en-US', viewport: {width: 1650, height: 1050}, acceptDownloads: true});
        await created.route('**/*', route => {
            const url = route.request().url();
            if (url.startsWith(origin + '/') || url.startsWith('blob:') || url.startsWith('data:')) return route.continue();
            blocked.push(url);
            return route.abort();
        });
        created.on('request', request => requests.push(`${request.method()} ${request.url().replace(origin, '')}`));
        return created;
    };
    const context = await newContext();
    const page = await openEditor(context);
    // Project identity: the title the user gave the project names the ZIP.
    const title = page.locator('input[class*="title-field"]').first();
    await title.fill('Checksum Demo');
    await title.press('Enter');
    const receipt = {chromium: browser.version(), origin: 'loopback, other hosts aborted', samples: []};
    for (const [name, source, expected] of [...CASES, EDITED]) {
        const edited = name === 'edited-checksum';
        if (edited) {
            // Edit the authored checksum in the editor itself, then go offline.
            await openSource(page, 'checksum-again', crc);
            await page.locator('.cm-line', {hasText: "'123456789'"}).click();
            await page.keyboard.press('End');
            await page.keyboard.press('ArrowLeft');
            await page.keyboard.press('ArrowLeft');
            await page.keyboard.press('Backspace');
            await page.keyboard.type('8');
            await page.locator('.cm-line', {hasText: "'123456788'"}).waitFor();
            await context.setOffline(true);
        } else {
            await openSource(page, name, source);
        }
        const exported = await exportZip(page, name);
        const bytes = await readFile(exported.file);
        assert.deepEqual(bytes, Buffer.from(await nodeZip(source)), `${name}: Code-tab ZIP equals the packaged worker's ZIP`);
        const {dest, stdout} = buildAndRun(exported.file, name);
        const manifest = JSON.parse(await readFile(path.join(dest, 'manifest.json'), 'utf8'));
        const sample = reference.samples.find(entry => entry.name === name);
        assert.equal(await readFile(path.join(dest, 'source/main.pas'), 'utf8'), source, `${name}: authored source`);
        assert.equal(hash(await readFile(path.join(dest, 'program.c'))), sample.generatedCSha256, `${name}: native Pascual C`);
        assert.equal(manifest.files['source/main.pas'].sha256, sample.sourceSha256);
        assert.equal(stdout, expected, name);
        assert.ok(exported.summary.includes(sample.sourceSha256), `${name}: receipt names the source hash`);
        const translatorRequests = exported.requests.filter(line => !/^GET \/static\/pascual-translator\//.test(line));
        assert.deepEqual(translatorRequests, [], `${name}: export made no other requests`);
        assert.equal(exported.filename, 'Checksum-Demo-pascual-c.zip', `${name}: project title names the ZIP`);
        receipt.samples.push({name, zipSha256: hash(bytes), zipBytes: bytes.length, filename: exported.filename,
            generatedCSha256: sample.generatedCSha256, stdout, offline: edited, requests: exported.requests});
        if (name === 'checksum') {
            assert.deepEqual(bytes, await readFile(path.join(root, 'docs/receipts/pascual-translator-20261205/checksum.zip')),
                'checksum ZIP equals the standalone editor download from the qualifying run');
            await writeFile(path.join(values.results, 'checksum.zip'), bytes);
        }
        if (edited) await writeFile(path.join(values.results, 'edited-checksum.zip'), bytes);
    }
    // Diagnostics name the authored line; the source in the editor is untouched.
    await openSource(page, 'bad', 'program Bad;\nbegin\n  writeln(missing)\nend.\n');
    await (await action(page)).click();
    const output = page.getByTestId('bw-code-output');
    await output.filter({hasText: 'main.pas:3:18'}).waitFor();
    receipt.diagnostic = await output.textContent();
    assert.match(receipt.diagnostic, /^main\.pas:3:18: Unknown identifier: MISSING\n {4}3 \| {3}writeln\(missing\)/);
    assert.match(await page.locator('.cm-content').textContent(), /writeln\(missing\)/);
    await context.setOffline(false);

    // A corrupted package is refused in a fresh profile (no service-worker
    // cache), before any translation.
    corruptWasm = true;
    const fresh = await openEditor(await newContext());
    await openSource(fresh, 'checksum-corrupt', crc);
    await (await action(fresh)).click();
    await fresh.getByTestId('bw-code-output').filter({hasText: 'Pascual translator package is corrupted'}).waitFor();
    receipt.corrupted = await fresh.getByTestId('bw-code-output').textContent();
    assert.match(receipt.corrupted, /compiler\.wasm has 317669 bytes, SHA-256 [0-9a-f]{12}…; the pinned member has 317669 bytes, SHA-256 ab9cd632a8b5…/);
    corruptWasm = false;

    assert.deepEqual(requests.filter(line => /\/compile\b/.test(line) && line.startsWith('POST')), [], 'no compiler service');
    receipt.blockedExternalRequests = blocked.length;
    receipt.compilerServiceRequests = 0;
    await writeFile(path.join(values.results, 'code-export-replay.json'), JSON.stringify(receipt, null, 2) + '\n');
    console.log(JSON.stringify(receipt, null, 2));
} finally {
    await browser?.close();
    server.closeAllConnections();
    await new Promise(resolve => server.close(resolve));
    await rm(work, {recursive: true, force: true});
}
