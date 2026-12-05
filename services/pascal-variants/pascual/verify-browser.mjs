import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {copyFile, mkdir, mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {chromium} from 'playwright';

const here = path.dirname(fileURLToPath(import.meta.url));
const {values} = parseArgs({options: {
    pascual: {type: 'string'}, crisplib: {type: 'string'}, results: {type: 'string'},
    cc: {type: 'string', default: 'clang'}, emcc: {type: 'string', default: 'emcc'}
}});
if (!values.pascual || !values.crisplib) throw Error('Supply --pascual and --crisplib checkouts');
const readFixture = name => readFile(path.join(here, 'fixtures', name + '.pas'), 'utf8');
const scoped = await readFixture('scoped');
const crc = await readFixture('checksum');
const numeric = await readFixture('numeric');
const samples = [
    {name: 'product', text: scoped, output: 'Pascal 42\n'},
    {name: 'edited-product', text: scoped.replace(':= 7', ':= 8'), output: 'Pascal 48\n'},
    {name: 'checksum', text: crc, provider: true, output: '10673\n'},
    {name: 'edited-checksum', text: crc.replace('123456789', '123456788'), provider: true, output: '14736\n'},
    {name: 'binary-and-empty', provider: true, output: '65535\n63729\n',
        text: "program Bytes; begin writeln(CrispCRC16('')); writeln(CrispCRC16('A'#0#$ff)) end.\n"},
    {name: 'numeric', text: numeric, output: '0  1.23456789012345E+000\n-2147483648\nEOF\n'},
    {name: 'bounds', text: 'program Bounds; var a: array[1..2] of integer; i: integer;\n' +
        'begin i := 3; a[i] := 42; writeln(a[i]) end.\n'},
    {name: 'stop', text: "program Wait; begin writeln('ready'); while true do begin end end.\n"}
];
const hash = data => createHash('sha256').update(data).digest('hex');
const root = await mkdtemp(path.join(tmpdir(), 'Pascual offline λ '));
const source = path.join(root, 'main.pas');
const zip = path.join(root, 'application.zip');
const command = [path.join(here, 'export.py'), source, '-o', zip, '--cc', values.cc,
    '--emcc', values.emcc, '--target', 'browser-wasm', '--pascual', path.resolve(values.pascual)];
if (values.results) await mkdir(values.results, {recursive: true});
const build = args => execFileSync('python3', [...command, ...args], {timeout: 120000});
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const receipt = {chromium: browser.version(), samples: []};
    for (const sample of samples) {
        await writeFile(source, sample.text);
        const args = sample.provider ? ['--crisplib', path.resolve(values.crisplib)] : [];
        build(args);
        const dest = path.join(root, 'extracted ' + sample.name);
        execFileSync('unzip', ['-q', zip, '-d', dest]);
        const manifest = JSON.parse(await readFile(path.join(dest, 'manifest.json')));
        const binary = await readFile(path.join(dest, manifest.module));
        const html = await readFile(path.join(dest, 'app.html'));
        assert.deepEqual(WebAssembly.Module.imports(new WebAssembly.Module(binary)), manifest.wasmImports);
        assert.equal(hash(binary), manifest.files['app.wasm'].sha256);
        assert.equal(hash(html), manifest.files['app.html'].sha256);
        assert.equal(await readFile(path.join(dest, manifest.entry), 'utf8'), sample.text);
        assert.equal(Boolean(manifest.crisplibRevision), Boolean(sample.provider));
        if (sample.name === 'checksum') {
            const saved = await readFile(zip);
            build(args);
            assert.deepEqual(await readFile(zip), saved, 'two separate exports');
            await rm(path.join(dest, 'app.wasm'));
            await rm(path.join(dest, 'app.html'));
            execFileSync('python3', [path.join(dest, 'browser/build.py'), '--emcc', values.emcc]);
            assert.deepEqual(await readFile(path.join(dest, 'app.wasm')), binary, 'relocated Wasm rebuild');
            assert.deepEqual(await readFile(path.join(dest, 'app.html')), html, 'relocated HTML rebuild');
            if (values.results) await copyFile(zip, path.join(values.results, 'checksum.zip'));
        }
        const context = await browser.newContext({offline: true});
        const httpRequests = [];
        context.on('request', request => {
            if (/^https?:/.test(request.url())) httpRequests.push(request.url());
        });
        const page = await context.newPage();
        // Open the actual distributed entry point with networking already disabled.
        await page.goto(pathToFileURL(path.join(dest, 'app.html')).href);
        const checkRun = async () => {
            if (sample.name === 'stop') {
                await page.waitForFunction(() => document.querySelector('#output').textContent === 'ready\n');
                await page.getByRole('button', {name: 'Stop', exact: true}).click();
            }
            await page.waitForFunction(() => document.querySelector('#status').textContent !== 'Running');
            const status = await page.locator('#status').textContent();
            const output = await page.locator('#output').textContent();
            if (sample.name === 'bounds') {
                assert.equal(status, 'Failed');
                assert.match(output, /Run-time error: Out of bounds/);
            } else {
                assert.equal(status, sample.name === 'stop' ? 'Stopped' : 'Exited 0');
                assert.equal(output, sample.output ?? 'ready\n');
            }
            return {status, output};
        };
        const result = await checkRun();
        if (sample.name === 'checksum' || sample.name === 'stop') {
            await page.getByRole('button', {name: 'Run again'}).click();
            assert.deepEqual(await checkRun(), result, 'fresh worker rerun');
        }
        assert.deepEqual(httpRequests, []);
        await context.close();
        receipt.emcc = manifest.emcc;
        receipt.compilerHost = manifest.compilerHost;
        receipt.cc = manifest.cc;
        receipt.samples.push({name: sample.name, ...result, sourceSha256: hash(sample.text),
            generatedCSha256: manifest.files['program.c'].sha256, wasmBytes: binary.length,
            wasmSha256: hash(binary), imports: manifest.wasmImports.map(i => i.module + '.' + i.name),
            httpRequests: httpRequests.length});
        console.log(sample.name, result.status, JSON.stringify(result.output));
    }
    // A failed backend build cannot replace the user's previous successful export.
    const saved = await readFile(zip);
    assert.throws(() => build(['--emcc', path.join(root, 'absent-emcc')]));
    assert.deepEqual(await readFile(zip), saved);
    const json = JSON.stringify(receipt, null, 2) + '\n';
    if (values.results) await writeFile(path.join(values.results, 'browser-replay.json'), json);
    else console.log(json);
} finally {
    await browser.close();
    await rm(root, {recursive: true, force: true});
}
