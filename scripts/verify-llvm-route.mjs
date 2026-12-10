// SPDX-License-Identifier: BSD-3-Clause
// LLVM-04 journey in the assembled app: the C route that compiles with the
// CrispLLVM pack. Startup and route discovery download no compiler bytes; the
// user installs the pinned pack explicitly; 42 -> 48 after an edit; a syntax
// error is a clickable Problem on editor.c and leaves nothing to run; Stop ends
// a non-returning main(); reload keeps source, route and pack identity.
//
//   node scripts/verify-llvm-route.mjs --built            (packages/scratch-gui/build)
//   node scripts/verify-llvm-route.mjs http://host/path/  (e.g. a downloaded Pages artifact)
// The pack itself is fetched from its pinned origin (network required).
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {extname, isAbsolute, relative, resolve, sep} from 'node:path';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import inventory from '../overlay/scratch-gui/src/lib/runtime-package-inventory.json' with {type: 'json'};

const record = inventory.packages.find(pkg => pkg.id === 'crispllvm-wasm');
assert.ok(record, 'The inventory pins no CrispLLVM pack; nothing to verify.');
const mediaTypes = {'.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.wasm': 'application/wasm',
    '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2'};

let browser, server;
try {
    let url = process.argv[2];
    assert.ok(url, 'Pass --built or a Brickwright URL.');
    if (url === '--built') {
        const build = resolve('packages/scratch-gui/build');
        server = createServer(async (request, response) => {
            try {
                const asset = decodeURIComponent(new URL(request.url, 'http://localhost').pathname).slice(1);
                const filename = resolve(build, asset || 'index.html');
                const path = relative(build, filename);
                if (path === '..' || path.startsWith(`..${sep}`) || isAbsolute(path)) { response.writeHead(403).end(); return; }
                response.writeHead(200, {'Content-Type': mediaTypes[extname(filename)] || 'application/octet-stream'})
                    .end(await readFile(filename));
            } catch { response.writeHead(404).end(); }
        });
        await new Promise((ready, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', ready); });
        url = `http://127.0.0.1:${server.address().port}/`;
    }
    browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
    const context = await browser.newContext({locale: 'en-US', viewport: {width: 2000, height: 1100}, serviceWorkers: 'block'});
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    const packRequests = [];
    page.on('request', request => { if (request.url().startsWith(record.origin)) packRequests.push(request.url()); });
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, 'C');
    await page.getByTestId('bw-c-profile').selectOption('llvm-wasm');
    assert.deepEqual(packRequests, [], 'opening the C route must not download the compiler');

    const editor = page.locator('.cm-content').first();
    const setSource = async text => {
        await editor.click();
        await page.keyboard.press('ControlOrMeta+A');
        await page.keyboard.press('Delete');
        await editor.evaluate((node, value) => {
            const view = node.cmView?.view || node.closest('.cm-editor')?.cmView?.view;
            if (view) view.dispatch({changes: {from: 0, to: view.state.doc.length, insert: value}});
            else document.execCommand('insertText', false, value);
        }, text);
    };
    const status = page.getByTestId('bw-code-status');
    const run = page.getByTestId('bw-run-c-llvm');
    const source = n => `#include <stdint.h>\n\nstatic int32_t scale(int32_t x) { return x * ${n}; }\n\nint main(void) { return scale(6); }\n`;

    await setSource(source(7));
    await run.click();
    await page.getByTestId('bw-install-llvm-pack').waitFor();
    assert.match(await status.innerText(), /not installed/);
    await page.getByTestId('bw-install-llvm-pack').click();
    await page.waitForFunction(() => /installed and verified/.test(
        document.querySelector('[data-testid="bw-code-status"]')?.textContent || ''), null, {timeout: 600000});
    assert.ok(packRequests.some(u => u.endsWith('/manifest.json')), 'the install fetched the pinned manifest');

    const runFor = async expected => {
        await run.click();
        await page.waitForFunction(text => (document.querySelector('[data-testid="bw-code-status"]')?.textContent || '')
            .includes(text), expected, {timeout: 120000});
    };
    await runFor('main() returned 42');
    await setSource(source(8));
    await runFor('main() returned 48');

    await setSource('int main(void) { return 42 }\n');
    await run.click();
    const problem = page.getByTestId('bw-code-problem-link').first();
    await problem.waitFor();
    assert.match(await problem.innerText(), /expected ';'/);
    await problem.click();
    assert.doesNotMatch(await status.innerText(), /returned/);

    await setSource('int main(void) { for (;;) {} return 0; }\n');
    await run.click();
    await page.waitForFunction(() => /Running main/.test(document.querySelector('[data-testid="bw-code-status"]')?.textContent || ''));
    const stopAt = Date.now();
    await page.getByTestId('bw-code-stop').click();
    await page.waitForFunction(() => /Stopped/.test(document.querySelector('[data-testid="bw-code-status"]')?.textContent || ''));
    assert.ok(Date.now() - stopAt < 1500, 'Stop settles promptly');

    await setSource(source(8));
    await runFor('main() returned 48');
    // Reload: the autosaved document keeps source, route and pack identity.
    const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('bw-code-autosave') || 'null'));
    assert.equal(saved?.llvm?.manifestSha256, record.integrity.manifest.sha256);
    await page.reload({waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    assert.equal(await page.getByTestId('bw-c-profile').inputValue(), 'llvm-wasm');
    assert.match(await editor.innerText(), /return x \* 8/);
    await runFor('main() returned 48');
    console.log('LLVM-04 journey: PASS');

    // LLVM-12 / LLVM-08b: only when the pinned pack declares the WASI console.
    if ((record.targets || []).includes('wasm32-wasi-console')) {
        const statusText = () => page.evaluate(() => document.querySelector('[data-testid="bw-code-status"]')?.textContent || '');
        await page.getByTestId('bw-c-profile').selectOption('llvm-wasi');
        await setSource('#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n  int *v = malloc(4 * sizeof *v);\n' +
            '  for (int i = 0; i < 4; i++) { v[i] = i * i; printf("sq %d=%d\\n", i, v[i]); }\n  free(v);\n  return 3;\n}\n');
        await page.getByTestId('bw-run-c-llvm-wasi').click();
        await page.waitForFunction(() => /exited with code 3/.test(document.querySelector('[data-testid="bw-code-status"]')?.textContent || ''),
            null, {timeout: 120000});
        const consoleOutput = await page.getByTestId('bw-code-output').innerText();
        assert.match(consoleOutput, /sq 0=0\s+sq 1=1\s+sq 2=4\s+sq 3=9/);
        await setSource('#include <stdio.h>\nint main(void) { puts("looping"); fflush(stdout); for (volatile int i = 1; i;) {} }\n');
        await page.getByTestId('bw-run-c-llvm-wasi').click();
        await page.waitForFunction(() => /looping/.test(document.querySelector('[data-testid="bw-code-output"]')?.textContent || ''),
            null, {timeout: 120000});
        await page.getByTestId('bw-code-stop').click();
        await page.waitForFunction(() => /Stopped/.test(document.querySelector('[data-testid="bw-code-status"]')?.textContent || ''));
        console.log(`LLVM-12 C console journey: PASS (${(await statusText()).trim()})`);

        await selectCodeLanguage(page, 'BASIC');
        await page.getByTestId('bw-basic-profile').selectOption('crispbasic-clang');
        await setSource('10 DIM A(5)\n20 FOR I = 1 TO 5 : A(I) = I * I : NEXT I\n30 S = 0\n' +
            '40 FOR I = 1 TO 5 : S = S + A(I) : NEXT I\n50 PRINT "SUM="; S\n60 END\n');
        await page.getByTestId('bw-basic-run').click();
        await page.waitForFunction(() => /SUM=55/.test(document.querySelector('[data-testid="bw-basic-output"]')?.textContent || ''),
            null, {timeout: 180000});
        await setSource('10 PRINT "A"\n20 X = 1 / 0\n30 END\n');
        await page.getByTestId('bw-basic-run').click();
        await page.waitForFunction(() => /Line 20/i.test(document.querySelector('[data-testid="bw-code-status"]')?.textContent || ''),
            null, {timeout: 180000});
        console.log('LLVM-08b compiled BASIC journey: PASS');
    }
} finally {
    await browser?.close();
    server?.close();
}
