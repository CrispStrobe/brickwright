// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';

const workbench = new URL('http://127.0.0.1/');
const gui = new URL('../overlay/scratch-gui/', import.meta.url);
const compilerTypes = new URL('../packages/crisp-basic/src/compiler/compact-platforms.mjs', import.meta.url);
const jszip = fileURLToPath(import.meta.resolve('jszip/dist/jszip.min.js'));
const fixture = await readFile(new URL('../test/fixtures/saved-before-font-swap.sb3', import.meta.url));
const html = `<!doctype html><title>Pascal runtime check</title>
    <script type="importmap">{"imports":{"jszip":"/vendor/archive.mjs"}}</script>`;
const boardSource = new URL('.', import.meta.resolve('bw-board/m6502-machine.js'));
const rom = [...await readFile(new URL('../vendor/gpascal/gpascal.bin', boardSource))];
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
                if (/^\/board\/[a-zA-Z0-9_./-]+\.js$/.test(url.pathname)) {
                    const path = fileURLToPath(new URL(url.pathname.slice('/board/'.length), boardSource));
                    return route.fulfill({path, contentType: 'text/javascript'});
                }
                if (/^\/(src\/lib\/|static\/ack-(?:em22|emvm|wasm-cpm)\/)[a-zA-Z0-9_./-]+$/.test(url.pathname)) {
                    const path = fileURLToPath(new URL('.' + url.pathname, gui));
                    return route.fulfill({path, contentType: url.pathname.endsWith('.json') ? 'application/json' : 'text/javascript'});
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

    const execute = async (page, saved, factor) => page.evaluate(async ({saved, factor, rom}) => {
        const {createM6502Adapter} = await import('/board/m6502-adapter.js');
        const {GPASCAL} = await import('/board/m6502-machine.js');
        const {createCodeDocument, selectPascalEngine, editCodeDocument, readCodeDocument, serializeCodeDocument} = await import('/src/lib/code-source-document.js');
        const {GPASCAL_ROM_SHA256, createGPascalSerial, gPascalWaitingForAcknowledgement} = await import('/src/lib/bw-machines/gpascal.js');
        const {runMachineConfig} = await import('/src/lib/bw-machines/run-machine.js');
        const {getMachineStore} = await import('/src/lib/bw-machines/machine-store-instance.js');
        const original = {lang: 'pascal', target: 'eater6502', code: 'program original; begin end.'};
        let doc = saved ? readCodeDocument(JSON.parse(saved)) : selectPascalEngine(createCodeDocument(original), 'gpascal');
        if (factor) doc = editCodeDocument(doc, {lang: 'pascal', code: doc.code.replace('6 * 7', '6 * ' + factor)});
        const url = 'data:application/octet-stream;base64,' + btoa(String.fromCharCode(...rom));
        const store = getMachineStore();
        const id = 'gpascal-v407-local';
        await store.put({id, title: 'G-Pascal v4.07', machine: 'gpascal', executionMode: 'functional',
            slots: {rom: {url, sha256: GPASCAL_ROM_SHA256}}});
        let output = '';
        let serial;
        await runMachineConfig(await store.get(id), {
            onGPascalReady: guest => { serial = guest; },
            dispatch: detail => {
                const adapter = createM6502Adapter({config: GPASCAL, rom: detail.bytes});
                const machine = adapter.machine;
                const port = createGPascalSerial({
                    timeMs: () => machine.tMs,
                    sendByte: byte => adapter.sendSerial(byte),
                    atFinish: () => gPascalWaitingForAcknowledgement(machine),
                    wait: () => { machine.advanceToMs(machine.tMs + 8); port.tick(); }
                });
                adapter.onSerial(byte => { port.receive(byte); output += String.fromCharCode(byte); });
                machine.reset();
                detail.onGPascalReady(port);
            }
        });
        await serial.run(doc.code);
        const match = output.match(/Running\n(\d+)\n\nRun finished/);
        if (!match) throw new Error(output);
        return {saved: serializeCodeDocument(doc), output: match[1]};
    }, {saved, factor, rom});
    const page = await openPage();
    const original = await execute(page);
    const edited = await execute(page, original.saved, 9);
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
    const outputs = [original.output, edited.output, restored.output];
    assert.deepEqual(outputs, ['42', '54', '54']);
    const {pascal, target} = JSON.parse(restored.saved);
    assert.equal(target, 'eater6502');
    assert.equal(pascal.engine, 'gpascal');
    assert.equal(pascal.profiles.eater6502, 'bw-gpascal-resident-run');
    assert.deepEqual(unexpected, []);
    console.log(JSON.stringify({chromium: browser.version(), outputs, sb3Bytes: archive.length, pascal, unexpected}));
} finally {
    await browser.close();
}
