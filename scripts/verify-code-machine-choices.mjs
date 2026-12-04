// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {selectCodeLanguage} from './lib-code-actions.mjs';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the assembled Brickwright frontend');
const browser = await chromium.launch({headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const app = async () => {
    const page = await browser.newPage({viewport: {width: 1600, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '1');
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    await page.getByTestId('bw-lang-row').waitFor();
    return page;
};

try {
    const menuPage = await app();
    const more = menuPage.getByTestId('bw-lang-more');
    const menu = menuPage.getByTestId('bw-lang-more-menu');
    for (const [kind, title] of [['cardiac', 'CARDIAC'], ['cp1', 'CP1']]) {
        const tab = menuPage.getByTestId(`bw-code-${kind}-tab`);
        assert.equal(await tab.count(), 0);
        await more.click();
        await menu.getByRole('menuitem', {name: title, exact: true}).click();
        if (kind === 'cp1') {
            const ok = menuPage.getByRole('button', {name: 'OK', exact: true});
            await Promise.race([tab.waitFor(), ok.waitFor({state: 'visible'}).then(() => ok.click())]);
        }
        await tab.waitFor();
        assert.equal(await tab.getAttribute('aria-pressed'), 'true');
        await more.click();
        await menu.waitFor();
        assert.equal(await menu.getByRole('menuitem', {name: title, exact: true}).count(), 0);
        await menuPage.keyboard.press('Escape');
        await menuPage.getByRole('button', {name: /Pseudo/, exact: false}).first().click();
        await tab.waitFor({state: 'detached'});
    }
    console.log('CP1 and CARDIAC are offered from +, appear while active and hide again when leaving the tab.');
    await menuPage.close();

    const hosted = await app();
    await hosted.getByTestId('bw-device-select').selectOption('riscv32');
    await hosted.getByRole('button', {name: '🔧 C', exact: true}).click();
    const action = async selector => {
        const visible = hosted.locator(selector);
        if (!(await visible.count())) await hosted.getByTestId('bw-code-actions-trigger').click();
        await visible.waitFor();
        return visible;
    };
    const route = await action('select[data-testid^="bw-riscv-c-route"]:visible');
    assert.equal(await route.locator('option[value="server"]').isEnabled(), true);
    await route.selectOption('server');
    await hosted.keyboard.press('Escape');
    await typeIntoEditor(hosted, '#include <stdio.h>\nint main(void) { puts("RISCV HOSTED CODE OK"); return 0; }\n');
    const run = await action('[data-testid="bw-run-c-riscv"]:visible,[data-testid="bw-run-c-riscv-menu"]:visible');
    const [response] = await Promise.all([
        hosted.waitForResponse(reply => reply.request().method() === 'POST' &&
            new URL(reply.url()).pathname.endsWith('/compile') &&
            reply.request().postDataJSON()?.target === 'riscv32-gcc'),
        run.click()
    ]).catch(async error => {
        const status = (await hosted.locator('body').innerText()).split('\n').find(line => /compiler|Compiling/i.test(line));
        throw new Error(`${error.message} (${status || 'no compiler status'})`);
    });
    assert.equal(response.ok(), true, `Compiler HTTP status ${response.status()}`);
    await hosted.getByTestId('bw-serial-console').getByText('RISCV HOSTED CODE OK', {exact: false}).waitFor();
    console.log('The built Code tab compiles with hosted RISC-V GCC and runs the returned image to serial output.');
    await hosted.close();

    const basic = await app();
    const machine = basic.getByTestId('bw-device-select');
    await machine.selectOption('riscv32');
    await selectCodeLanguage(basic, '📺 BAS');
    const profile = basic.getByTestId('bw-basic-profile');
    await basic.waitForFunction(() => document.querySelector('[data-testid="bw-basic-profile"]')?.value === 'crispbasic-riscv32');
    assert.equal(await profile.locator('option[value="crispbasic"]').isDisabled(), true);
    const isRiscvCompile = request => request.method() === 'POST' &&
        new URL(request.url()).pathname.endsWith('/compile') && request.postDataJSON()?.target === 'riscv32-gcc';
    const submitted = [];
    basic.on('request', request => { if (isRiscvCompile(request)) submitted.push(request.postDataJSON().code); });
    const basicRun = basic.getByTestId('bw-basic-run-riscv');
    await typeIntoEditor(basic, 'PRINT "unterminated');
    await basicRun.click();
    await basic.waitForFunction(() => /unterminated string/i.test(
        document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus || ''));
    assert.deepEqual(submitted, [], 'invalid BASIC must fail locally before a hosted C request');

    await basic.getByTestId('bw-code-examples-trigger').click();
    const examples = basic.getByTestId('bw-code-examples-picker');
    const clockLesson = examples.getByRole('button', {name: 'Measure simulated time on RISC-V', exact: true});
    await clockLesson.waitFor();
    assert.equal(await examples.getByTestId('bw-catalog-item').count(), 12);
    assert.equal(await examples.getByText('A first message', {exact: true}).count(), 0);
    await clockLesson.click();
    assert.equal(await machine.inputValue(), 'riscv32');
    assert.equal(await profile.inputValue(), 'crispbasic-riscv32');
    const [compiled] = await Promise.all([
        basic.waitForResponse(response => isRiscvCompile(response.request())), basicRun.click()
    ]);
    assert.equal(compiled.ok(), true);
    assert.equal(submitted.length, 1);
    assert.match(submitted[0], /^\/\* CrispBASIC C99 target: riscv32 \*\//);
    const serial = basic.getByTestId('bw-serial-console');
    await serial.getByText('SIMULATED MS=500', {exact: false}).waitFor();
    await typeIntoEditor(basic, 'PRINT "RV32 BASIC GREEN FLAG"\nEND');
    const [flagCompiled] = await Promise.all([
        basic.waitForResponse(response => isRiscvCompile(response.request())), basic.getByTitle('Go', {exact: true}).click()
    ]);
    assert.equal(flagCompiled.ok(), true);
    assert.equal(submitted.length, 2);
    assert.match(submitted[1], /RV32 BASIC GREEN FLAG/);
    await serial.getByText('RV32 BASIC GREEN FLAG', {exact: false}).waitFor();
    console.log('RISC-V BASIC example filtering, local diagnostics, and RV32 serial output from Run and Green Flag passed.');
    await basic.close();
} finally {
    await browser.close();
}
