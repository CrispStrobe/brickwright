// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import path from 'node:path';
import JSZip from 'jszip';
import {p5BuildServer} from './lib/p5-build-server.mjs';
import {chromium, firefox, webkit} from 'playwright';
import hostLock from '../services/pascal-variants/p5/ack-host.lock.json' with {type: 'json'};
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const build = process.argv[2] === '--build' && process.argv[3];
assert.ok(build || /^https?:\/\//.test(process.argv[2]), 'Pass a frontend URL or --build DIRECTORY.');
const server = build ? p5BuildServer(() => path.resolve(build)) : null;
const listen = port => new Promise((resolve, reject) => {
    server.once('error', reject).listen(port, '127.0.0.1', () => {
        server.off('error', reject);
        resolve();
    });
});
const closeOrigin = async () => {
    const closed = new Promise(resolve => server.close(resolve));
    server.closeAllConnections();
    await closed;
};
const runProfile = 'bw-pascal-p5-run';
const ackDraft = "program separate(output); begin writeln('ACK draft') end.";
const badSource = 'program spelling(output);\nbegin\n  writeln(missing)\nend.';
const liveOutput = process.env.P5_EXPECT_LIVE_STDOUT || (hostLock.liveStdout ? 'burst' : '0');
assert.ok(['0', '1', 'burst'].includes(liveOutput), 'P5_EXPECT_LIVE_STDOUT must be 0, 1, or burst.');
const loop = "program loop(output); begin writeln('ready'); while true do begin end end.";
// Exceed the EM host's prompt-line allowance and leave it no later write to trigger a flush.
const burst = [
    'program burst(output); var i: integer;',
    'begin',
    "  for i := 1 to 30 do writeln('prelude ', i:1);",
    "  writeln('ready');",
    '  while true do begin end',
    'end.'
].join('\n');
const burstLines = [...Array.from({length: 30}, (_, i) => `prelude ${i + 1}`), 'ready'].join('\n');
const excessive = [
    'program large(output); var i: integer;',
    'begin',
    "  for i := 1 to 1000 do writeln('" + 'x'.repeat(80) + "')",
    'end.'
].join('\n');
const engines = {chromium, firefox, webkit};
const browserName = process.env.BW_BROWSER_ENGINE || 'chromium';
assert.ok(Object.hasOwn(engines, browserName), 'BW_BROWSER_ENGINE must be chromium, firefox, or webkit.');
const browser = await engines[browserName].launch({
    headless: process.env.BW_BROWSER_HEADED !== '1',
    executablePath: process.env[`PLAYWRIGHT_${browserName.toUpperCase()}_EXECUTABLE_PATH`]
});
console.log(`Rendered P5 Stage in ${browserName} ${browser.version()}`);
const compilerRequests = [];
let url = process.argv[2];
let port;

async function disconnect (page) {
    if (server) {
        await closeOrigin();
        await assert.rejects(fetch(url), error => error.cause?.code === 'ECONNREFUSED');
    } else {
        await page.context().setOffline(true);
        assert.equal(await page.evaluate(() => navigator.onLine), false);
    }
}

async function openPage () {
    // browser.newPage creates a fresh storage context. Use the built app's service
    // worker to warm the package, just as a first-time online visitor would.
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1650, height: 1050}});
    page.setDefaultTimeout(60000);
    page.context().on('request', request => {
        if (request.method() === 'POST' && /\/compile\/?$/.test(new URL(request.url()).pathname)) {
            compilerRequests.push(request.url());
        }
    });
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    page.on('dialog', dialog => dialog.accept());
    await page.goto(url, {waitUntil: 'load'});
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
    return page;
}

const openCode = page => page.getByRole('tab', {name: 'Code', exact: true}).click();
const engine = page => page.getByTestId('bw-pascal-engine');
const output = page => page.locator('[data-bw-stage-dock=controller]').getByTestId('bw-controller-wasm-console');
const editor = page => page.getByTestId('bw-code-editor').locator('.cm-content');
const editorText = page => editor(page).evaluate(el => el.cmTile.root.view.state.doc.toString());

async function run (page, expected, {flag = false} = {}) {
    const button = flag ? page.getByTitle('Go', {exact: true}) : page.getByTestId(runProfile);
    await button.click();
    await output(page).filter({hasText: expected}).waitFor();
    await page.getByTestId('bw-code-stop').waitFor({state: 'detached'});
}

async function startLoop (page, source, expected) {
    // pcom and pint start separate EM workers. Return the interpreter so the caller
    // can verify the worker really terminates when the UI releases the session.
    await typeIntoEditor(page, source);
    let workers = 0;
    const [interpreter] = await Promise.all([
        page.waitForEvent('worker', worker =>
            /\/em-worker\.mjs$/.test(new URL(worker.url()).pathname) && ++workers === 2),
        page.getByTestId(runProfile).click()
    ]);
    if (liveOutput !== '0') {
        const controller = output(page);
        await controller.filter({hasText: /ready$/}).waitFor();
        assert.equal(await controller.textContent(), expected);
        assert.ok(await page.getByTestId('bw-code-stop').isVisible());
    }
    return interpreter;
}

async function openChecksum (page) {
    await page.getByTestId('bw-code-examples-trigger').click();
    const picker = page.getByTestId('bw-code-examples-picker');
    await picker.locator('[data-catalog=ready]').waitFor();
    await picker.getByRole('button', {name: 'CRC-16 checksum (CrispLib · P5)', exact: true}).click();
    await page.waitForFunction(() =>
        document.querySelector('[data-testid="bw-code-editor"] .cm-content')?.cmTile.root.view.state.doc
            .toString().includes("'123456789'"));
    assert.equal(await page.getByTestId('bw-pascal-provider').innerText(), 'CrispLib · Standalone Pascal');
    const text = await editorText(page);
    assert.equal(text.split("'123456789'").length, 2, 'the checksum example contains one editable input');
    return text;
}

async function saveProject (page) {
    await page.getByText('File', {exact: true}).click();
    const [download] = await Promise.all([page.waitForEvent('download'),
        page.getByText('Save to your computer', {exact: true}).click()]);
    return readFile(await download.path());
}

async function restoreProject (page, saved) {
    await page.getByText('File', {exact: true}).click();
    await page.getByText('Load from your computer', {exact: true}).click();
    await page.locator('body > input[type=file][accept*=".sb3"]').setInputFiles({
        name: 'p5-checksum.sb3', mimeType: 'application/x.scratch.sb3', buffer: saved
    });
    await openCode(page);
    await engine(page).locator('option[value="pascal-p5"]:checked').waitFor({state: 'attached'});
}

try {
    if (server) {
        await listen(0);
        port = server.address().port;
        url = `http://127.0.0.1:${port}/`;
    }
    const page = await openPage();
    await openCode(page);
    await selectCodeLanguage(page, 'Pascal');
    await typeIntoEditor(page, ackDraft);
    await engine(page).selectOption('pascal-p5');
    await page.getByTestId(runProfile).waitFor();
    assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
    assert.equal(await page.getByTestId('bw-pascal-profile').inputValue(), runProfile);

    const product = await editorText(page);
    assert.match(product, /6 \* 7/);
    const editedProduct = product.replace('6 * 7', '6 * 8');
    await typeIntoEditor(page, product.replace('6 * 7', '6 * 6'));
    await run(page, /^\s*36\s*$/);
    const checksum = await openChecksum(page);
    const editedChecksum = checksum.replace("'123456789'", "'123456788'");
    await disconnect(page);

    await typeIntoEditor(page, product);
    await run(page, /^\s*42\s*$/);
    await typeIntoEditor(page, editedProduct);
    await run(page, /^\s*48\s*$/, {flag: true});
    await typeIntoEditor(page, badSource);
    await run(page, /main\.pas:3\b/);
    assert.match(await output(page).innerText(), /Identifier not declared/i);
    await typeIntoEditor(page, editedProduct);
    await run(page, /^\s*48\s*$/);

    await typeIntoEditor(page, excessive);
    await run(page, /console output limit \(65,536 characters\) was reached/i);
    await typeIntoEditor(page, editedProduct);
    await run(page, /^\s*48\s*$/);

    const stopped = liveOutput === 'burst' ?
        await startLoop(page, burst, burstLines) : await startLoop(page, loop, 'ready');
    await Promise.all([stopped.waitForEvent('close'), page.getByTestId('bw-code-stop').click()]);
    await page.getByTestId('bw-code-stop').waitFor({state: 'detached'});
    await typeIntoEditor(page, product);
    await run(page, /^\s*42\s*$/);

    const switched = await startLoop(page, loop, 'ready');
    await Promise.all([switched.waitForEvent('close'), engine(page).selectOption('ack')]);
    await page.getByTestId('bw-code-stop').waitFor({state: 'detached'});
    assert.equal(await editorText(page), ackDraft);
    await engine(page).selectOption('pascal-p5');
    assert.equal(await editorText(page), loop);

    assert.equal(await openChecksum(page), checksum);
    await run(page, /^\s*10673\s*$/);
    await typeIntoEditor(page, editedChecksum);
    await run(page, /^\s*14736\s*$/, {flag: true});
    const saved = await saveProject(page);
    const archive = await JSZip.loadAsync(saved);
    const {state} = JSON.parse(await archive.file('brickwright/state.json').async('string'));
    assert.equal(state.code.code, editedChecksum);
    assert.equal(state.code.pascal.engine, 'pascal-p5');
    assert.equal(state.code.pascal.provider, 'standalone-pascal');
    assert.equal(state.code.pascal.profiles['scratch-stage'], runProfile);
    assert.equal(state.code.pascal.drafts.ack.code, ackDraft);
    await page.close();

    if (server) await listen(port);
    const reopened = await openPage();
    await restoreProject(reopened, saved);
    assert.equal(await reopened.getByTestId('bw-device-select').inputValue(), '');
    assert.equal(await reopened.getByTestId('bw-pascal-profile').inputValue(), runProfile);
    assert.equal(await editorText(reopened), editedChecksum);
    await run(reopened, /^\s*14736\s*$/);
    await engine(reopened).selectOption('ack');
    assert.equal(await editorText(reopened), ackDraft);
    await engine(reopened).selectOption('pascal-p5');
    assert.equal(await editorText(reopened), editedChecksum);
    await disconnect(reopened);
    await typeIntoEditor(reopened, checksum);
    await run(reopened, /^\s*10673\s*$/);
    await typeIntoEditor(reopened, editedChecksum);
    await run(reopened, /^\s*14736\s*$/);
    assert.deepEqual(compilerRequests, []);
    if (liveOutput !== '0') console.log('Controller displayed ready before Stop and before the dialect switch.');
    if (liveOutput === 'burst') console.log('Controller preserved all 30 numbered lines and ready before Stop.');
    console.log('Pascal-P5 Stage: offline 42 → 48, main.pas:3 and output-limit recovery, interpreter closed on Stop and dialect switch, ' +
        'CRC-16 10673 → 14736, fresh SB3 reopen 14736, separate ACK draft and disconnected rerun.');
} finally {
    if (server?.listening) await closeOrigin();
    await browser.close();
}
