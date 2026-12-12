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
import {openCodeActions, selectCodeLanguage} from './lib-code-actions.mjs';
import {llvmCxxAvailable, llvmProfile, llvmSignatureAvailable} from '../overlay/scratch-gui/src/lib/llvm-wasm/llvm-route.js';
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
                const data = await readFile(filename);
                response.writeHead(200, {'Content-Type': mediaTypes[extname(filename)] || 'application/octet-stream'}).end(data);
            } catch { response.writeHead(404).end(); }
        });
        await new Promise((ready, fail) => { server.once('error', fail); server.listen(0, '127.0.0.1', ready); });
        url = `http://127.0.0.1:${server.address().port}/`;
    }
    browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
    const context = await browser.newContext({locale: 'en-US', viewport: {width: 2000, height: 1100}, serviceWorkers: 'block'});
    const page = await context.newPage();
    page.setDefaultTimeout(60000);
    const mos = inventory.packages.find(pkg => pkg.id === 'crispllvm-mos-eater');
    const mosRequests = [];
    page.on('request', request => { if (mos && request.url().startsWith(mos.origin)) mosRequests.push(request.url()); });
    const packRequests = [];
    page.on('request', request => { if (request.url().startsWith(record.origin)) packRequests.push(request.url()); });
    if (process.env.LLVM_ROUTE_TRACE) {
        page.on('pageerror', error => console.log(`[pageerror] ${error.message.slice(0, 300)}`));
        page.on('crash', () => console.log('[crash] the page crashed'));
        page.on('console', message => { if (message.type() === 'error') console.log(`[console] ${message.text().slice(0, 300)}`); });
        page.on('framenavigated', frame => { if (frame === page.mainFrame()) console.log(`[navigated] ${frame.url()}`); });
    }
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await selectCodeLanguage(page, '🔧 C');
    await page.getByTestId('bw-c-profile').selectOption('bw-run-c-llvm');
    assert.deepEqual(packRequests, [], 'opening the C route must not download the compiler');

    const editor = page.locator('.cm-content').first();
    // Through the editor's own input path (as the other Code journeys type), so
    // the importer's buffer changes, not only the view.
    const setSource = async text => {
        await editor.click();
        await page.keyboard.press('ControlOrMeta+A');
        await page.keyboard.insertText(text);
    };
    // The current operation status, as the editor publishes it.
    const status = {innerText: () => page.evaluate(() =>
        document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || '')};
    // A download action is a toolbar button or an entry in the Code actions menu.
    // (the ↓ split button: choose it, then press ↓; on a narrow bar, the ⋯ menu).
    const clickDownload = async id => {
        const options = page.getByTestId('bw-code-primary-download-options');
        if (await options.isVisible()) {
            await options.selectOption(id);
            return page.getByTestId('bw-code-primary-download').click();
        }
        await openCodeActions(page);
        await page.getByTestId(`bw-code-download-menu-${id}`).click();
    };
    const run = page.getByTestId('bw-run-c-llvm');
    const source = n => `#include <stdint.h>\n\nstatic int32_t scale(int32_t x) { return x * ${n}; }\n\nint main(void) { return scale(6); }\n`;

    await setSource(source(7));
    await run.click();
    await page.waitForFunction(() => /not installed/.test(
        document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || ''));
    await clickDownload('bw-install-llvm-pack');
    await page.waitForFunction(() => /installed and verified/.test(
        document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || ''), null, {timeout: 600000});
    assert.ok(packRequests.some(u => u.endsWith('/manifest.json')), 'the install fetched the pinned manifest');

    const installed = packRequests.length;
    if (record.adapterVersion === '0.7.0') {
        assert.equal(await page.getByTestId('bw-code-definition').count(), 0);
        assert.equal(await page.getByTestId('bw-code-inspect').count(), 0);
    }
    const trace = async label => process.env.LLVM_ROUTE_TRACE && console.log(`[trace] ${label}: profile=${
        await page.getByTestId('bw-c-profile').inputValue().catch(() => '?')} status=${await status.innerText()}`);
    const runFor = async expected => {
        await trace(`before run (${expected})`);
        await run.click();
        await trace('after run click');
        if (process.env.LLVM_ROUTE_TRACE) {
            for (let i = 0; i < 24 && !(await status.innerText()).includes(expected); i++) {
                await page.waitForTimeout(5000);
                await trace(`t+${5 * (i + 1)}s runButton=${await run.count()} lang=${await page.evaluate(() =>
                    document.querySelector('[data-testid="bw-lang-row"] [aria-pressed="true"], [data-testid="bw-lang-row"] [aria-selected="true"]')?.textContent || '?')}`);
            }
        }
        await page.waitForFunction(text => (document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || '')
            .includes(text), expected, {timeout: 120000});
    };
    await runFor('main() returned 42');
    const check = page.getByTestId('bw-llvm-check');
    await setSource('extern int later(void); int main(void) { return later(); }');
    await check.click();
    await page.waitForFunction(() => /Syntax check passed/.test(
        document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || ''));
    await setSource('/* é 😀 */ int main(void) { return 42 }');
    await check.click();
    const syntax = page.getByTestId('bw-code-problem-link').first();
    await syntax.waitFor();
    assert.match(await syntax.innerText(), /expected ';'/);
    await syntax.click();
    await setSource('static int scale(int x) { return 7 * x; }\nint main(void) { return sca');
    await page.keyboard.press('Control+Space');
    await page.locator('.cm-tooltip-autocomplete .cm-completionLabel').filter({hasText: /^scale$/}).first().click();
    await page.waitForFunction(() => document.querySelector('[data-testid="bw-code-editor"] .cm-content')
        ?.textContent.includes('return scale'));
    console.log('LLVM-13 syntax-only, located error and Clang completion: PASS');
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
    await page.waitForFunction(() => /Running main/.test(document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || ''));
    const stopAt = Date.now();
    await page.getByTestId('bw-code-stop').click();
    await page.waitForFunction(() => /Stopped/.test(document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || ''));
    assert.ok(Date.now() - stopAt < 1500, 'Stop settles promptly');

    await setSource(source(8));
    await runFor('main() returned 48');
    // Reload: the autosaved document keeps source, route and pack identity.
    await page.waitForFunction(pin => {
        const saved = JSON.parse(localStorage.getItem('bw-code-autosave') || 'null');
        return saved?.llvm?.manifestSha256 === pin && saved.llvm.profile === 'wasm32-freestanding' &&
            saved.code.includes('return x * 8');
    }, record.integrity.manifest.sha256);
    await page.reload({waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    assert.equal(await page.getByTestId('bw-c-profile').inputValue(), 'bw-run-c-llvm');
    assert.match(await editor.innerText(), /return x \* 8/);
    await runFor('main() returned 48');
    console.log('LLVM-04 journey: PASS');

    // A control that is inline on a wide bar and in the ⋯ menu (suffix -menu) otherwise.
    const reach = async id => {
        const inline = page.getByTestId(id);
        if (await inline.isVisible()) return inline;
        await openCodeActions(page);
        return page.getByTestId(`${id}-menu`);
    };
    // Board output is the Controller terminal: open it from the Debug panel and
    // show the Widgets surface (as the other board journeys do) when it is not visible.
    const serialShows = async (text, timeout = 180000) => {
        const deadline = Date.now() + timeout;
        while (Date.now() < deadline) {
            const terminal = page.getByTestId('bw-serial-console').filter({hasText: text}).first();
            if (await terminal.isVisible().catch(() => false)) return;
            const open = page.getByRole('button', {name: 'Controller terminal', exact: true});
            if (await open.isVisible().catch(() => false)) await open.click();
            const surface = page.locator('[data-bw-stage-dock="controller"]').getByRole('combobox', {name: 'Controller surface'});
            if (await surface.isVisible().catch(() => false) && await surface.inputValue() !== 'widgets') {
                await surface.selectOption('widgets');
            }
            await page.waitForTimeout(1000);
        }
        throw new Error(`the Controller terminal did not show "${text}" within ${timeout} ms`);
    };

    // LLVM-05: only when the pinned pack declares riscv32-console.
    if ((record.targets || []).includes('riscv32-console')) {
        await page.getByTestId('bw-device-select').selectOption('riscv32');
        await setSource('#include <bw_console.h>\nint main(void) {\n  bw_puts("rv32 says ");\n  bw_put_i32(6 * 7);\n' +
            '  bw_putc(\'\\n\');\n  return 0;\n}\n');
        await (await reach('bw-riscv-c-route')).selectOption('llvm');
        const rvProfile = page.getByTestId('bw-c-profile');
        if (await rvProfile.isVisible()) await rvProfile.selectOption('bw-run-c-riscv');
        await page.getByTestId('bw-run-c-riscv').click();
        await serialShows('rv32 says 42');
        console.log('LLVM-05 RV32 journey: PASS');
        await page.getByTestId('bw-device-select').selectOption('');
    }

    // LLVM-07: only when the pinned pack declares atmega328p-console. The HEX boots
    // on the Uno's own engine; USART0 is the Debug panel's serial console.
    if ((record.targets || []).includes('atmega328p-console')) {
        await page.getByTestId('bw-device-select').selectOption('arduino-uno');
        await setSource('#include <bw_console.h>\nint main(void) {\n  bw_puts("uno says ");\n  bw_put_i32(6 * 7);\n' +
            '  bw_putc(\'\\n\');\n  return 0;\n}\n');
        const unoProfile = page.getByTestId('bw-c-profile');
        assert.equal(await unoProfile.inputValue(), 'bw-run-arduino-sketch',
            'optional Clang must not hide Arduino examples on a fresh Uno selection');
        await unoProfile.selectOption('bw-run-c-llvm-avr');
        await page.getByTestId('bw-run-c-llvm-avr').click();
        await serialShows('uno says 42');
        console.log('LLVM-07 Uno journey: PASS');
        await page.getByTestId('bw-device-select').selectOption('');
    }

    if (mos) {
        await page.getByTestId('bw-device-select').selectOption('eater6502');
        await page.getByTestId('bw-c-profile').selectOption('bw-run-c-llvm-mos');
        const program = n => `extern void __chrout(char);
int main(void) {
    int answer = 6 * ${n};
    __chrout('M');
    __chrout('0' + answer / 10);
    __chrout('0' + answer % 10);
    __chrout(10);
    return answer;
}
`;
        await setSource(program(7));
        assert.deepEqual(mosRequests, [], 'selecting Eater must not start a download');
        await clickDownload('bw-install-llvm-mos');
        await page.waitForFunction(() => /installed and verified/.test(
            document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || ''), null, {timeout: 240000});
        assert.ok(mosRequests.some(url => url.endsWith('/manifest.json')));
        const downloads = mosRequests.length;
        const launch = page.getByTestId('bw-run-c-llvm-mos');
        await launch.click();
        await serialShows('M42');
        await setSource(program(8));
        await launch.click();
        await serialShows('M48');
        assert.equal(mosRequests.length, downloads);
        // Reload the app, then remove just the MOS installation. The WASI,
        // libc++ and STM32 journeys below must still run from the general pack.
        await page.reload({waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        await selectCodeLanguage(page, '🔧 C');
        const device = page.getByTestId('bw-device-select');
        if (await device.inputValue() !== 'eater6502') await device.selectOption('eater6502');
        await page.getByTestId('bw-c-profile').selectOption('bw-run-c-llvm-mos');
        await setSource(program(9));
        await launch.click();
        await serialShows('M54');
        const option = page.locator('[data-testid="bw-code-primary-download-options"] option[value="bw-install-llvm-mos"]');
        assert.equal(await option.count(), 0);
        const settings = page.getByTestId('bw-settings-menu-trigger');
        if (!await settings.isVisible()) await page.getByTestId('bw-chrome-toggle').click();
        await settings.click();
        await page.getByText('Toolchains…', {exact: true}).click();
        const tools = page.getByTestId('bw-toolchain-manager');
        await tools.getByTestId('bw-llvm-mos-pack-remove').click();
        await tools.getByTestId('bw-llvm-mos-pack-download').waitFor();
        await option.waitFor({state: 'attached'});
        await tools.getByTestId('bw-llvm-pack-remove').waitFor();
        await tools.getByTestId('bw-toolchain-close').click();
        assert.equal(mosRequests.length, downloads, 'reload and removal must stay local');
        console.log('LLVM-09 Eater W65C02, reload and separate removal: PASS');
        await page.getByTestId('bw-device-select').selectOption('');
    }

    // LLVM-12 / LLVM-08b: only when the pinned pack declares the WASI console.
    if ((record.targets || []).includes('wasm32-wasi-console')) {
        const statusText = () => page.evaluate(() => document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || '');
        await page.getByTestId('bw-c-profile').selectOption('bw-run-c-llvm-wasi');
        await setSource('#include <stdio.h>\n#include <stdlib.h>\nint main(void) {\n  int *v = malloc(4 * sizeof *v);\n' +
            '  for (int i = 0; i < 4; i++) { v[i] = i * i; printf("sq %d=%d\\n", i, v[i]); }\n  free(v);\n  return 3;\n}\n');
        await page.getByTestId('bw-run-c-llvm-wasi').click();
        await page.waitForFunction(() => /exited with code 3/.test(document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || ''),
            null, {timeout: 120000});
        const consoleOutput = await page.getByTestId('bw-code-output').innerText();
        assert.match(consoleOutput, /sq 0=0\s+sq 1=1\s+sq 2=4\s+sq 3=9/);
        await setSource('#include <stdio.h>\nint main(void) { puts("looping"); fflush(stdout); for (volatile int i = 1; i;) {} }\n');
        await page.getByTestId('bw-run-c-llvm-wasi').click();
        await page.waitForFunction(() => /looping/.test(document.querySelector('[data-testid="bw-code-output"]')?.textContent || ''),
            null, {timeout: 120000});
        await page.getByTestId('bw-code-stop').click();
        await page.waitForFunction(() => /Stopped/.test(document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || ''));
        console.log(`LLVM-12 C console journey: PASS (${(await statusText()).trim()})`);

        // Both C++20 choices reuse the same editable buffer. The lightweight
        // runtime must not acquire libc++ headers from a previous request.
        const choose = async id => page.getByTestId('bw-c-profile').selectOption(id);
        const lite = 'bw-run-c-llvm-cxx';
        const standard = 'bw-run-c-llvm-libcxx';
        const runConsole = async (id, code, output) => {
            await page.getByTestId(id).click();
            await page.waitForFunction(expected => document.querySelector('[data-testid="bw-code-editor"]')
                ?.dataset.codeOperationStatus?.includes(expected), `exited with code ${code}`, {timeout: 120000});
            assert.match(await page.getByTestId('bw-code-output').innerText(), output);
        };
        const example = '#include <stdio.h>\ntemplate<int N> consteval int answer() { return N * 7; }\n' +
            'int main() { constexpr int x = answer<6>(); printf("lite=%d\\n", x); return x; }';
        await openCodeActions(page);
        const file = page.getByTestId('bw-open-file').locator('input[type=file]');
        assert.ok((await file.getAttribute('accept')).split(',').includes('.cc'));
        await file.setInputFiles({name: 'answer.cc', mimeType: 'text/x-c++src', buffer: Buffer.from(example)});
        await page.waitForFunction(id => document.querySelector('[data-testid="bw-c-profile"]')?.value === id, lite);
        assert.match(await page.getByTestId('bw-cxx-limits').innerText(), /No C\+\+ standard library/);
        await runConsole(lite, 42, /lite=42/);
        const [download] = await Promise.all([page.waitForEvent('download'), clickDownload('source')]);
        assert.equal(download.suggestedFilename(), 'program.cpp');
        assert.equal(await readFile(await download.path(), 'utf8'), example);
        console.log('LLVM-12 C++20 file intake, light console and .cpp download: PASS');
        await setSource('int main() { throw 42; }');
        await check.click();
        await problem.waitFor();
        assert.match(await problem.innerText(), /throw|exception/i);
        await problem.click();
        const words = '#include <vector>\n#include <string>\n#include <algorithm>\n#include <stdio.h>\n' +
            'int main() { std::vector<std::string> v{"wasm", "clang"}; std::sort(v.begin(), v.end());\n' +
            '  for (const auto& word : v) puts(word.c_str()); return 48; }';
        if (llvmSignatureAvailable(record)) {
            await setSource('int scale(int x, int factor);\nint main() { return scale(6, ');
            await page.keyboard.press('Control+Shift+Space');
            const parameter = page.getByTestId('bw-code-language-help').locator('mark');
            await parameter.waitFor();
            assert.equal(await parameter.innerText(), 'int factor');
            console.log('LLVM-13 parameter help: PASS');
        } else assert.equal(await page.getByTestId('bw-code-signature').count(), 0);
        if (llvmCxxAvailable(record, llvmProfile('wasm32-wasi-libcxx'))) {
            await choose(standard);
            await setSource(words);
            await runConsole(standard, 48, /clang\s+wasm/);
            await page.waitForFunction(() => JSON.parse(localStorage.getItem('bw-code-autosave') || 'null')
                ?.llvm?.profile === 'wasm32-wasi-libcxx');
            await page.reload({waitUntil: 'domcontentloaded'});
            await page.getByRole('tab', {name: 'Code', exact: true}).click();
            assert.equal(await page.getByTestId('bw-c-profile').inputValue(), standard);
            assert.match(await editor.innerText(), /std::sort/);
            await choose(lite);
            console.log('LLVM-12 C++20 libc++ and reload: PASS');
        } else {
            assert.equal(await page.getByTestId('bw-c-profile').locator(`option[value="${standard}"]`).count(), 0);
            await setSource(words);
        }
        await check.click();
        await problem.waitFor();
        assert.match(await problem.innerText(), /vector.*not found/i);
        console.log('LLVM-12 C++20 lite and header isolation: PASS');

        // An empty C buffer: switching languages then has nothing to convert.
        await editor.click();
        await page.keyboard.press('ControlOrMeta+A');
        await page.keyboard.press('Delete');
        await selectCodeLanguage(page, '📺 BAS');
        // A standalone profile edits its own buffer: choose it, then type.
        await page.getByTestId('bw-basic-profile').selectOption('crispbasic-clang');
        await setSource('10 DIM A(5)\n20 FOR I = 1 TO 5 : A(I) = I * I : NEXT I\n30 S = 0\n' +
            '40 FOR I = 1 TO 5 : S = S + A(I) : NEXT I\n50 PRINT "SUM="; S\n60 END\n');
        await page.getByTestId('bw-basic-run').click();
        await page.waitForFunction(() => /SUM=55/.test(document.querySelector('[data-testid="bw-basic-output"]')?.textContent || ''),
            null, {timeout: 180000});
        await setSource('10 PRINT "A"\n20 X = 1 / 0\n30 END\n');
        await page.getByTestId('bw-basic-run').click();
        // The runtime names the editor line of the failing statement (20 X = 1 / 0 is line 2).
        await page.waitForFunction(() => /Line 2: division by zero/.test(
            document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || ''), null, {timeout: 180000});
        assert.match(await page.getByTestId('bw-basic-output').innerText(), /^A\s*$/m);
        console.log('LLVM-08b compiled BASIC journey: PASS');
    }

    // LLVM-06: only when the pinned pack declares stm32f103-console. The ELF boots on
    // the Debug panel's LabWired STM32F103; USART1 is its serial console.
    if ((record.targets || []).includes('stm32f103-console')) {
        await selectCodeLanguage(page, '🔧 C');
        await page.getByTestId('bw-device-select').selectOption('');
        await setSource('#include <bw_console.h>\nint main(void) {\n  bw_puts("f103 says ");\n  bw_put_i32(6 * 7);\n' +
            '  bw_putc(\'\\n\');\n  return 42;\n}\n');
        await page.getByTestId('bw-c-profile').selectOption('bw-run-c-llvm-stm32');
        await page.getByTestId('bw-run-c-llvm-stm32').click();
        await serialShows('f103 says 42');
        console.log('LLVM-06 STM32F103 journey: PASS');
    }
    assert.equal(packRequests.length, installed, 'no compiler downloads after explicit installation');
} catch (error) {
    // Say where the journey stood: the status line, the output pane and a screenshot.
    const page = browser?.contexts()[0]?.pages()[0];
    if (page) {
        const text = id => page.evaluate(sel => document.querySelector(sel)?.textContent || '', `[data-testid="${id}"]`).catch(() => '');
        console.error(`status: ${await page.evaluate(() => document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || '').catch(() => '')}`);
        console.error(`output: ${(await text('bw-code-output')).slice(0, 2000)}`);
        if (process.env.LLVM_ROUTE_SCREENSHOT) await page.screenshot({path: process.env.LLVM_ROUTE_SCREENSHOT}).catch(() => {});
    }
    throw error;
} finally {
    await browser?.close();
    server?.close();
}
