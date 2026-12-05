// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {verifyAckPackage} from './package-ack-wasm.mjs';

const workbench = new URL('http://127.0.0.1/');
const gui = new URL('../overlay/scratch-gui/', import.meta.url);
const compilerTypes = new URL('../packages/crisp-basic/src/compiler/compact-platforms.mjs', import.meta.url);
const jszip = fileURLToPath(import.meta.resolve('jszip/dist/jszip.min.js'));
const fixture = await readFile(new URL('../test/fixtures/saved-before-font-swap.sb3', import.meta.url));
const html = `<!doctype html><title>Pascal runtime check</title>
    <script type="importmap">{"imports":{"jszip":"/vendor/archive.mjs"}}</script>`;
const args = process.argv.slice(2);
assert.ok(!args.length || (args.length === 2 && args[0] === '--c89'), 'Use --c89 <qualified ACK package> for mixed Pascal');
const mixed = args.length > 0;
const provider = mixed ? 'crisplib.crc16.c89' : 'standalone-pascal';
const packageRoot = mixed ? resolve(args[1]) : fileURLToPath(new URL('static/ack-wasm-cpm/', gui));
const compiler = await verifyAckPackage(packageRoot);
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const unexpected = [];
try {
    const openPage = async () => {
        const page = await browser.newPage({serviceWorkers: 'block'});
        await page.context().route('**/*', async route => {
            const request = route.request();
            const url = new URL(request.url());
            if (request.method() === 'GET' && url.origin === workbench.origin) {
                if (url.pathname === '/') return route.fulfill({
                    contentType: 'text/html', body: html
                });
                if (url.pathname === '/vendor/archive.mjs') return route.fulfill({
                    contentType: 'text/javascript', body: "import '/vendor/jszip.js'; export default globalThis.JSZip;"
                });
                if (url.pathname === '/vendor/jszip.js') return route.fulfill({path: jszip, contentType: 'text/javascript'});
                if (url.pathname === '/packages/crisp-basic/src/compiler/compact-platforms.mjs') {
                    return route.fulfill({path: fileURLToPath(compilerTypes), contentType: 'text/javascript'});
                }
                if (/^\/(src\/lib\/|static\/ack-(?:em22|emvm|wasm-cpm)\/)[a-zA-Z0-9_./-]+$/.test(url.pathname)) {
                    const prefix = '/static/ack-wasm-cpm/';
                    const path = url.pathname.startsWith(prefix) ? join(packageRoot, url.pathname.slice(prefix.length)) :
                        fileURLToPath(new URL('.' + url.pathname, gui));
                    const contentType = url.pathname.endsWith('.wasm') ? 'application/wasm' :
                        url.pathname.endsWith('.json') ? 'application/json' : 'text/javascript';
                    return route.fulfill({path, contentType});
                }
            }
            unexpected.push(request.method() + ' ' + url.href);
            return route.abort();
        });
        // The assembled editor substitutes its distribution settings in webpack.
        await page.addInitScript(() => { globalThis.process = {env: {BW_REMOTE_CODE_POLICY: 'deny'}}; });
        await page.goto(workbench.href);
        return page;
    };

    const execute = async (page, saved, edit = false) => page.evaluate(async ({saved, edit, mixed}) => {
        const {compileAck, ackPascalC89Available} = await import('/src/lib/bw-lang/ack.js');
        const {runAckExternalEm} = await import('/src/lib/bw-lang/ack-em-console.js');
        const {createCodeDocument, editCodeDocument, readCodeDocument, savedPascalRunRoute, selectPascalCrcProvider, serializeCodeDocument} =
            await import('/src/lib/code-source-document.js');
        const {default: examples} = await import('/src/lib/code-example-ack-em.js');
        const lesson = examples.find(example => example.id === 'pascal-crisplib-crc16-em44');
        let doc = saved ? readCodeDocument(JSON.parse(saved)) : createCodeDocument({
            lang: lesson.language, code: lesson.source, target: null,
            pascal: {engine: 'ack', provider: lesson.pascalProvider, profiles: {'scratch-stage': lesson.runProfile}}
        });
        if (mixed && !saved) {
            if (!await ackPascalC89Available()) throw Error('This ACK package lacks the EM44 Pascal C provider v1.');
            const {pascalCrcProviderSource} = await import('/src/lib/pascal-crc-provider-source.js');
            const id = 'crisplib.crc16.c89';
            doc = selectPascalCrcProvider(doc, id, pascalCrcProviderSource(doc.code, id).code);
        }
        if (edit) doc = editCodeDocument(doc, {lang: 'pascal', code: doc.code.replace("'123456789'", "'123456788'")});
        const image = await compileAck(doc.code, savedPascalRunRoute(doc, doc.target), {pascalProvider: doc.pascal.provider});
        const {stdout, stderr, exitCode} = await runAckExternalEm(image);
        const digest = await crypto.subtle.digest('SHA-256', image);
        return {saved: serializeCodeDocument(doc), imageBytes: image.length,
            imageHash: Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join(''),
            stdout: new TextDecoder().decode(stdout), stderr: new TextDecoder().decode(stderr), exitCode};
    }, {saved, edit, mixed});

    const page = await openPage();
    const original = await execute(page);
    const edited = await execute(page, original.saved, true);
    const archive = await page.evaluate(async ({saved, fixtureBytes}) => {
        const {attachBrickwrightState} = await import('/src/lib/bw-project-bundle.js');
        const {CODE_AUTOSAVE_KEY} = await import('/src/lib/hard-reload.js');
        localStorage.setItem(CODE_AUTOSAVE_KEY, saved);
        const sb3 = await attachBrickwrightState(new Blob([new Uint8Array(fixtureBytes)]));
        return Array.from(new Uint8Array(await sb3.arrayBuffer()));
    }, {saved: edited.saved, fixtureBytes: Array.from(fixture)});
    await page.close();

    const reopened = await openPage();
    const loaded = await reopened.evaluate(async bytes => {
        const {extractBrickwrightState} = await import('/src/lib/bw-project-bundle.js');
        const {CODE_AUTOSAVE_KEY} = await import('/src/lib/hard-reload.js');
        const previous = localStorage.getItem(CODE_AUTOSAVE_KEY);
        const {outcome} = await extractBrickwrightState(new Uint8Array(bytes).buffer);
        return {previous, outcome, saved: localStorage.getItem(CODE_AUTOSAVE_KEY)};
    }, archive);
    assert.equal(loaded.previous, null);
    assert.equal(loaded.outcome, 'loaded');
    assert.deepEqual(JSON.parse(loaded.saved), JSON.parse(edited.saved));
    const restored = await execute(reopened, loaded.saved);
    assert.deepEqual(restored, edited);
    const receipts = [original, edited].map(({saved, ...result}, i) => {
        const doc = JSON.parse(saved);
        assert.equal(doc.pascal.engine, 'ack');
        assert.equal(doc.pascal.provider, provider);
        assert.equal(doc.pascal.profiles['scratch-stage'], 'bw-ack-in-app-em44-run');
        assert.equal(result.stdout, i === 0 ? '10673\n' : '14736\n');
        assert.equal(result.stderr, '');
        assert.equal(result.exitCode, 0);
        return {sourceHash: createHash('sha256').update(doc.code).digest('hex'), ...result};
    });
    assert.notEqual(receipts[0].imageHash, receipts[1].imageHash);
    assert.deepEqual(unexpected, []);
    console.log(JSON.stringify({browser: browser.version(), ackRevision: compiler.source.revision,
        provider, profile: 'bw-ack-in-app-em44-run', receipts, reopened: restored.stdout}, null, 2));
} finally {
    await browser.close();
}
