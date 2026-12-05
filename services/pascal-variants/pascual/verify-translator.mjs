import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {chromium} from 'playwright';

const {values} = parseArgs({options: {compiler: {type: 'string'}, results: {type: 'string'},
    cc: {type: 'string', default: 'clang'}}});
if (!values.compiler || !values.results) throw Error('Supply --compiler compiler.html and --results DIR');
const here = path.dirname(fileURLToPath(import.meta.url));
const hash = data => createHash('sha256').update(data).digest('hex');
const read = (name, encoding = 'utf8') => readFile(path.join(here, name), encoding);
const native = JSON.parse(await read('browser-reference.json')).samples;
const scoped = await read('fixtures/scoped.pas');
const crc = await read('fixtures/checksum.pas');
const cases = [
    ['product', scoped, 'Pascal 42\n'],
    ['edited-product', scoped.replace(':= 7', ':= 8'), 'Pascal 48\n'],
    ['checksum', crc, '10673\n'],
    ['edited-checksum', crc.replace('123456789', '123456788'), '14736\n'],
    ['numeric', await read('fixtures/numeric.pas'), '0  1.23456789012345E+000\n-2147483648\nEOF\n'],
    ['binary-and-empty', "program Bytes; begin writeln(CrispCRC16('')); writeln(CrispCRC16('A'#0#$ff)) end.\n",
        '65535\n63729\n']
];
await mkdir(values.results, {recursive: true});
const work = await mkdtemp(path.join(tmpdir(), 'Pascual browser translator λ '));
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const context = await browser.newContext({offline: true, acceptDownloads: true});
    const requests = [];
    context.on('request', request => { if (/^https?:/.test(request.url())) requests.push(request.url()); });
    const page = await context.newPage();
    await page.goto(pathToFileURL(path.resolve(values.compiler)).href);
    const source = page.getByLabel('main.pas');
    assert.equal(await source.inputValue(), crc, 'portable editor opens with the distributed checksum source');
    const translate = page.getByRole('button', {name: 'Translate to C'});
    const link = page.getByRole('link', {name: 'Download C project'});
    const receipt = {browser: browser.version(), compilerHtmlSha256: hash(await readFile(values.compiler)),
        samples: [], diagnostics: []};
    const compile = async text => {
        await source.fill(text);
        assert.equal(await link.count(), 0, 'old project cleared on edit');
        await translate.click();
        await page.waitForFunction(() => ['Failed', 'Ready', 'Translation timed out'].includes(
            document.querySelector('#status').textContent), null, {timeout: 35000});
        return page.locator('#status').textContent();
    };
    const download = async filename => {
        const promise = page.waitForEvent('download');
        await link.click();
        await (await promise).saveAs(filename);
    };
    for (const [name, text, expected] of cases) {
        assert.equal(await compile(text), 'Ready', await page.locator('#diagnostics').textContent());
        const zip = path.join(work, name + '.zip');
        await download(zip);
        const dest = path.join(work, 'extracted ' + name);
        execFileSync('unzip', ['-q', zip, '-d', dest]);
        const manifest = JSON.parse(await readFile(path.join(dest, 'manifest.json')));
        assert.equal(manifest.compilerHost, 'wasm32-emscripten');
        assert.equal(manifest.target, 'desktop-c');
        assert.equal(await readFile(path.join(dest, manifest.entry), 'utf8'), text);
        for (const [file, record] of Object.entries(manifest.files)) {
            const data = await readFile(path.join(dest, file));
            assert.equal(hash(data), record.sha256);
            assert.equal(data.length, record.bytes);
        }
        const reference = native.find(entry => entry.name === name);
        const generated = manifest.files['program.c'].sha256;
        assert.equal(generated, reference.generatedCSha256, name + ' browser compiler vs native Pascual');
        execFileSync('make', ['CC=' + values.cc], {cwd: dest});
        const stdout = execFileSync(path.join(dest, 'app'), {cwd: dest, input: ''}).toString();
        assert.equal(stdout, expected);
        receipt.samples.push({name, sourceSha256: hash(text), generatedCSha256: generated, stdout});
        receipt.compilerWasmSha256 = manifest.compilerWasmSha256;
        if (name === 'checksum') {
            // Reuse the same editor with a freshly constructed compiler worker.
            await translate.click();
            await link.waitFor();
            const repeat = path.join(values.results, 'checksum.zip');
            await download(repeat);
            assert.deepEqual(await readFile(repeat), await readFile(zip));
        }
    }
    for (const [text, message] of [
        ['program Bad;\nbegin\n  writeln(missing)\nend.\n', /Unknown identifier: MISSING/],
        ['program Bad;\nbegin { unfinished\n', /Unterminated comment/],
        ['program Bad;\n' + ' '.repeat(256) + 'begin end.\n', /main.pas:2:.*255 bytes/],
        ['program Bad;\n{$I missing.inc}\nbegin end.\n', /include files/]
    ]) {
        assert.equal(await compile(text), 'Failed');
        const diagnostic = await page.locator('#diagnostics').textContent();
        assert.match(diagnostic, message);
        if (text.includes('missing)')) assert.match(diagnostic, /row 3/);
        assert.equal(await link.count(), 0);
        receipt.diagnostics.push(diagnostic);
    }
    await source.fill(scoped);
    await page.evaluate(() => {
        document.querySelector('#compile').click();
        document.querySelector('#stop').click();
    });
    assert.equal(await page.locator('#status').textContent(), 'Stopped');
    assert.equal(await link.count(), 0);
    assert.equal(await compile(cases[1][1]), 'Ready', await page.locator('#diagnostics').textContent());
    assert.deepEqual(requests, []);
    receipt.httpRequests = requests.length;
    receipt.repeatZipIdentical = true;
    receipt.stopThenTranslate = true;
    await writeFile(path.join(values.results, 'translator-replay.json'), JSON.stringify(receipt, null, 2) + '\n');
    console.log(JSON.stringify(receipt, null, 2));
} finally {
    await browser.close();
    await rm(work, {recursive: true, force: true});
}
