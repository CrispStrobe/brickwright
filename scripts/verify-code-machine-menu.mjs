// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium, webkit} from 'playwright';

const base = process.argv[2];
assert.ok(base, 'Pass the URL of the Brickwright frontend');
const engine = process.env.BW_BROWSER_ENGINE === 'webkit' ? webkit : chromium;
const browser = await engine.launch({headless: true,
    executablePath: engine === chromium ? process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH : undefined});
try {
    const page = await browser.newPage({viewport: {width: 1260, height: 840}, locale: 'en-US', serviceWorkers: 'block'});
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => {
        Object.defineProperty(navigator, 'platform', {value: 'MacIntel'});
        window.__TAURI__ = {};
        localStorage.setItem('bw-starter-v1-complete', '1');
    });
    await page.goto(base, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const trigger = page.getByTestId('bw-device-picker-trigger');
    await trigger.waitFor({state: 'attached'});
    assert.match(await trigger.innerText(), /^Scratch stage\s+▾$/);
    assert.equal(await trigger.evaluate(button => getComputedStyle(button).whiteSpace), 'nowrap');

    await page.getByTestId('bw-code-actions-trigger').click();
    const menu = page.getByTestId('bw-code-actions-menu');
    const examples = menu.getByTestId('bw-load-example');
    await examples.waitFor();
    assert.equal(await menu.locator('[data-code-menu-group]').first().getAttribute('aria-label'), 'Examples');
    const games = examples.locator('optgroup[label="Games"] option');
    assert.ok(await games.count() > 30);
    assert.ok((await games.allTextContents()).every(title => !/\s[–—-]\s/.test(title)));
    assert.match(await games.first().innerText(), /Nova Grid$/);
    await page.keyboard.press('Escape');

    await trigger.click();
    const picker = page.getByTestId('bw-mac-device-menu');
    await picker.waitFor();
    const scratch = picker.getByRole('menuitemradio', {name: 'Scratch stage', exact: true});
    const cp1 = picker.getByRole('menuitemradio', {name: 'Kosmos CP1', exact: true});
    assert.equal(await scratch.getAttribute('aria-checked'), 'true');
    assert.equal(await cp1.evaluate(button => button.previousElementSibling?.textContent), 'Intel 8049');
    assert.deepEqual(await cp1.evaluate(button => {
        const style = getComputedStyle(button);
        return [style.textAlign, style.whiteSpace];
    }), ['left', 'nowrap']);
    await cp1.press('Enter');
    await picker.waitFor({state: 'hidden'});
    await page.getByTestId('bw-code-cp1-tab').waitFor();
    assert.match(await trigger.innerText(), /^Kosmos CP1\s+▾$/);
    await trigger.click();
    assert.equal(await cp1.getAttribute('aria-checked'), 'true');
    await page.keyboard.press('Escape');

    const overflow = page.getByTestId('bw-code-actions-trigger');
    const cp1Tools = page.locator('[data-cp1-code-editor] [data-cp1-program-tools]');
    const help = page.getByTestId('bw-code-info-popover');
    const maximize = page.getByTestId('bw-editor-maximize');
    await cp1Tools.getByRole('button', {name: 'Run CP1 program'}).waitFor();
    assert.equal(await cp1Tools.getByRole('button', {name: 'CP1 editor help'}).count(), 0);
    await page.getByTestId('bw-code-info').click();
    await help.getByText('CP1 editor help', {exact: true}).waitFor();
    await help.getByRole('button', {name: 'Close Code help'}).click();
    await overflow.click();
    await menu.getByRole('button', {name: 'Save CP1 project'}).waitFor();
    await menu.getByTestId('bw-device-picker-trigger-menu').waitFor();
    await page.keyboard.press('Escape');
    await maximize.click();
    await page.getByTestId('bw-lang-row').waitFor({state: 'hidden'});
    await cp1Tools.waitFor({state: 'hidden'});
    assert.equal(await page.locator('[data-testid="bw-code-editor"] button:visible')
        .filter({has: page.locator('svg[stroke-width="3.5"]')}).count(), 1);
    await overflow.click();
    for (const label of ['Run CP1 program', 'Load cells', 'Open source', 'Export listing', 'Save CP1 project']) {
        await menu.getByRole('button', {name: label, exact: true}).waitFor();
    }
    await menu.getByRole('button', {name: 'About the Code tab'}).click();
    await help.getByText('CP1 editor help', {exact: true}).waitFor();
    await help.getByRole('button', {name: 'Close Code help'}).click();
    await overflow.click();
    await menu.getByTestId('bw-device-picker-trigger-menu').click();
    await scratch.click();
    await picker.waitFor({state: 'hidden'});
    await overflow.click();
    await menu.getByRole('button', {name: /To blocks/}).waitFor();
    await menu.getByRole('button', {name: 'Restore panels'}).click();
    await page.getByTestId('bw-lang-row').waitFor();
    assert.match(await trigger.innerText(), /^Scratch stage\s+▾$/);
    await trigger.click();
    await picker.locator('[data-device-option="i8086"]').click();
    await picker.waitFor({state: 'hidden'});
    await overflow.click();
    await menu.getByTestId('bw-examples-library').click();
    const gallery = page.getByRole('dialog', {name: 'Examples library'});
    await gallery.getByText('Examples · All machines', {exact: true}).waitFor();
    const blink = gallery.getByTestId('bw-catalog-item').filter({hasText: 'Blink an LED on the 8086'});
    await blink.waitFor();
    assert.ok(await gallery.getByTestId('bw-catalog-item').count() > 1);
    await gallery.getByRole('checkbox', {name: 'Current machine only'}).check();
    await blink.click();
    await gallery.waitFor({state: 'hidden'});
    await page.locator('.cm-content').filter({hasText: 'PIN led = P2.0 OUTPUT'}).first().waitFor();
    assert.equal(await page.getByTestId('bw-run-8086').innerText(), '▶');
    assert.equal(await page.getByTestId('bw-download-8086').innerText(), '↓');
    assert.equal(await page.getByTestId('bw-download-8086-options').inputValue(), 'com');
    await page.getByTestId('bw-download-8086-options').selectOption('img');
    assert.match(await page.getByTestId('bw-download-8086').getAttribute('aria-label'), /\.img/);
    await overflow.click();
    const cowgol = menu.getByTestId('bw-cowgol-blocks-options');
    const dosRun = cowgol.getByTestId('bw-cowgol-blocks-dos-display-run');
    assert.equal(await dosRun.isVisible(), false);
    await cowgol.locator('summary').click();
    await dosRun.waitFor();
    await menu.getByTestId('bw-device-picker-trigger-menu').click();
    await picker.locator('[data-device-option="z80"]').click();
    await picker.waitFor({state: 'hidden'});
    await page.waitForFunction(() => document.querySelector('.cm-content')?.textContent.includes('DEVICE Z80'));
    console.log(`PASS ${engine.name()} CP1 selection, one collapsed menu, CP1 actions and shared help, and returning to Scratch`);
} finally {
    await browser.close();
}
