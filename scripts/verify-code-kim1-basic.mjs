// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const [url, compiler] = process.argv.slice(2);
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    ...(process.platform === 'linux' ? {args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']} : {})
});
try {
    const page = await browser.newPage({viewport: {width: 1600, height: 980}, locale: 'en-US', serviceWorkers: 'block'});
    const errors = [];
    const compilerAssets = new URL('static/crispbasic-compiler/', url).href;
    const compilerResponses = [];
    page.on('response', response => {
        if (response.url().startsWith(compilerAssets)) compilerResponses.push(response);
    });
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const documentResponse = await page.goto(url, {waitUntil: 'domcontentloaded'});
    assert.ok(documentResponse?.ok(), `Brickwright editor returned HTTP ${documentResponse?.status()} at ${url}`);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '📺 BAS');
    const machine = page.getByTestId('bw-device-select');
    const profile = page.getByTestId('bw-basic-profile');
    await machine.selectOption('kim1');
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-basic-profile"]')?.value === 'source:kim1');
    await page.getByTestId('bw-code-examples-trigger').click();
    const gallery = page.getByTestId('bw-code-examples-picker');
    const lesson = gallery.getByRole('button', {name: 'Send a KIM-1 terminal greeting', exact: true});
    await lesson.waitFor();
    assert.equal(await gallery.getByTestId('bw-catalog-item').count(), 12);
    await lesson.click();
    const listing = page.getByTestId('bw-code-editor').locator('.cm-content');
    await listing.getByText('KIM-1 BASIC READY', {exact: false}).waitFor();
    const marker = 'KIM-1 EDITED LISTING';
    await typeIntoEditor(page, `PRINT "${marker}"\nEND\n`);

    const label = 'Download C source for Expanded KIM-1';
    await page.getByTestId('bw-code-primary-download-options').selectOption({label});
    const [download] = await Promise.all([
        page.waitForEvent('download'), page.getByRole('button', {name: label, exact: true}).click()
    ]);
    assert.equal(download.suggestedFilename(), 'kim1-basic.c');
    const source = await readFile(await download.path(), 'utf8');
    assert.match(source, /^\/\* CrispBASIC C89 target: kim1 \*\//);
    const lock = JSON.parse(await readFile(new URL('../crispbasic-compiler.lock.json', import.meta.url), 'utf8'));
    const modules = Object.keys(lock.files).filter(name => /\.(mjs|json)$/.test(name));
    const loadedModules = compilerResponses.filter(response => /\.(mjs|json)$/.test(response.url()) &&
        response.url() !== compilerAssets + 'manifest.json');
    assert.deepEqual(loadedModules.map(response => response.url().slice(compilerAssets.length)).sort(), modules.sort());
    for (const response of loadedModules) {
        const name = response.url().slice(compilerAssets.length);
        assert.ok(response.ok(), name);
        const bytes = await response.body();
        assert.deepEqual({bytes: bytes.length, sha256: createHash('sha256').update(bytes).digest('hex')},
            lock.files[name], name);
    }
    console.log(`KIM-1 BASIC loaded all ${modules.length} locked browser compiler modules.`);
    const literal = Array.from(marker, char => `\\${char.charCodeAt(0).toString(8).padStart(3, '0')}`).join('');
    assert.ok(source.includes(`"${literal}"`), 'the compact compiler emitted the edited string bytes');
    assert.ok((await listing.innerText()).includes(marker));
    assert.equal(await machine.inputValue(), 'kim1');
    assert.equal(await profile.inputValue(), 'source:kim1');
    if (compiler) {
        const run = page.getByTestId('bw-basic-run-kim1');
        const terminal = page.getByTestId('bw-machine-terminal');
        const stop = page.getByRole('img', {name: 'Stop', exact: true});
        const compileOn = async button => {
            const [response] = await Promise.all([
                page.waitForResponse(reply => reply.url() === compiler && reply.request().method() === 'POST'),
                button.click()
            ]);
            return response;
        };
        const assertCompiles = async button => {
            const response = await compileOn(button);
            if (!response.ok()) assert.fail(`KIM-1 BASIC compile returned HTTP ${response.status()}: ${await response.text()}`);
        };
        await assertCompiles(run);
        await terminal.getByText(marker, {exact: false}).waitFor();
        await stop.click();
        await terminal.waitFor({state: 'detached'});

        const rerun = 'KIM-1 GREEN FLAG';
        await typeIntoEditor(page, `PRINT "${rerun}"\nEND\n`);
        await assertCompiles(page.getByTitle('Go', {exact: true}));
        await terminal.getByText(rerun, {exact: false}).waitFor();
        await machine.selectOption('');
        await terminal.waitFor({state: 'detached'});
        await machine.selectOption('kim1');
        await page.waitForFunction(() => document.querySelector('[data-testid="bw-basic-profile"]')?.value === 'source:kim1');
        await typeIntoEditor(page, 'PRINT "PROXY FAILURE MUST NOT RUN"\nEND\n');
        await page.route(compiler, route => route.request().method() === 'POST' ? route.fulfill({
            status: 503,
            contentType: 'text/html',
            headers: {'access-control-allow-origin': new URL(url).origin},
            body: '<html>Service unavailable</html>'
        }) : route.continue());
        try {
            assert.equal((await compileOn(run)).status(), 503);
            await page.waitForFunction(() => /KIM-1 compiler HTTP 503/.test(
                document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || ''));
            assert.equal(await terminal.count(), 0);
        } finally {
            await page.unroute(compiler);
        }
        await typeIntoEditor(page, 'PRINT 1.25');
        assert.equal((await compileOn(run)).status(), 422);
        await page.waitForFunction(() => /fraction|integer|numeric/i.test(
            document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || ''));
        assert.match(await listing.innerText(), /PRINT 1\.25/);
        assert.equal(await terminal.count(), 0);

        await typeIntoEditor(page, 'PRINT "PENDING MUST STOP"\nEND\n');
        const release = Promise.withResolvers();
        const isCompile = request => request.url() === compiler && request.method() === 'POST';
        await page.route(compiler, async route => {
            if (!isCompile(route.request())) return route.continue();
            await release.promise;
            await route.continue().catch(() => {});
        });
        await Promise.all([page.waitForRequest(isCompile), run.click()]);
        const aborted = page.waitForEvent('requestfailed', {predicate: isCompile});
        try { await stop.click(); }
        finally { release.resolve(); }
        await aborted;
        await page.unroute(compiler);
        await run.waitFor({state: 'visible'});
        await page.waitForFunction(() => !document.querySelector('[data-testid="bw-basic-run-kim1"]')?.disabled);
        assert.equal(await terminal.count(), 0);
        await typeIntoEditor(page, 'PRINT "KIM-1 RECOVERED"\nEND\n');
        await assertCompiles(run);
        await terminal.getByText('KIM-1 RECOVERED', {exact: false}).waitFor();
        console.log('KIM-1 BASIC passed Code Run, green flag, Stop, route cleanup, proxy and source diagnostics, cancellation and recovery.');
    } else {
        assert.equal(await page.getByTestId('bw-code-primary-run-options').count(), 0);
    }
    assert.deepEqual(errors, []);
    console.log('KIM-1 BASIC passed machine and profile selection, twelve lessons, and edited C89 download.');
} finally {
    await browser.close();
}
