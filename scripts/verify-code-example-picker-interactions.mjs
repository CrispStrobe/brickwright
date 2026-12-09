import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const url = process.argv[2];
if (!url) throw new Error('Supply the local Brickwright build URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 900}, serviceWorkers: 'block'});
    page.setDefaultTimeout(25000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const fixtures = Array.from({length: 70}, (_, i) => ({
        id: `interaction-${i}`, title: `Interaction fixture ${String(i).padStart(2, '0')}`,
        machine: 'scratch-stage', files: {program: `interaction-${i}.bw`}
    }));
    fixtures.push({id: 'retry-picker', title: 'Retry picker fixture', machine: 'scratch-stage',
        files: {program: 'retry-picker.bw'}});
    fixtures.push({id: 'pending-picker', title: 'Pending picker fixture', machine: 'scratch-stage',
        files: {program: 'pending-picker.bw'}});
    fixtures.push({id: 'wired-picker-consent', title: 'Wired picker consent', machine: 'pico',
        files: {program: 'wired-picker-consent.bw'}});
    await page.route('**/examples/index.json', async route => {
        const response = await route.fetch();
        const data = await response.json();
        (Array.isArray(data) ? data : data.examples).push(...fixtures);
        await route.fulfill({response, json: data});
    });
    let requests = 0;
    await page.route('**/examples/retry-picker.bw', route => ++requests === 1 ?
        route.fulfill({status: 503, body: 'Retry me'}) :
        route.fulfill({contentType: 'text/plain', body: 'WHEN flag clicked:\n  say "Picker retry worked"\n'}));
    const releasePending = Promise.withResolvers();
    let pendingRequests = 0;
    await page.route('**/examples/pending-picker.bw', async route => {
        pendingRequests++;
        await releasePending.promise;
        await route.fulfill({contentType: 'text/plain', body: 'WHEN flag clicked:\n  say "Late source"\n'}).catch(() => {});
    });
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const byId = id => page.getByTestId(id);
    const trigger = byId('bw-code-examples-trigger');
    const quick = byId('bw-code-examples-picker');
    const focus = locator => locator.evaluate(el => el === document.activeElement);
    const shown = scope => scope.getByTestId('bw-catalog-item');
    await trigger.click();
    const search = quick.getByTestId('bw-catalog-search');
    await search.waitFor();
    assert.equal(await focus(search), true, 'quick search takes keyboard focus');
    await search.fill('Interaction fixture');
    await shown(quick).first().waitFor();
    assert.equal(await shown(quick).count(), 48, 'quick results render one initial batch');
    await search.press('ArrowDown');
    assert.equal(await focus(shown(quick).first()), true, 'ArrowDown enters the results');
    await page.keyboard.press('ArrowUp');
    assert.equal(await focus(search), true, 'ArrowUp returns to search');
    await search.press('ArrowDown');
    await page.keyboard.press('End');
    await page.waitForFunction(() => document.querySelectorAll(
        '[data-testid="bw-code-examples-picker"] [data-testid="bw-catalog-item"]').length > 48);
    assert.equal(await shown(quick).count(), 70, 'scrolling adds the rest of the quick results');
    await page.keyboard.press('Home');
    assert.equal(await focus(shown(quick).first()), true, 'Home returns to the first result');
    await search.fill('Retry picker fixture');
    await shown(quick).first().click();
    await quick.getByRole('alert').filter({hasText: 'HTTP 503'}).waitFor();
    assert.equal(await search.inputValue(), 'Retry picker fixture', 'failed source load keeps the search and picker');
    await shown(quick).first().click();
    await page.locator('.cm-content').getByText(/Picker retry worked/).first().waitFor();
    await quick.waitFor({state: 'hidden'});
    assert.equal(requests, 2);

    await trigger.click();
    await search.fill('Pending picker fixture');
    const pending = page.waitForRequest('**/examples/pending-picker.bw');
    await shown(quick).first().evaluate(button => { button.click(); button.click(); });
    await pending;
    assert.equal(pendingRequests, 1, 'repeated selection starts only one source request');
    await page.locator('.cm-content').first().click();
    await quick.waitFor({state: 'hidden'});
    releasePending.resolve();
    assert.equal(await page.locator('.cm-content').getByText(/Late source/).count(), 0);

    await trigger.click();
    await quick.getByTestId('bw-open-full-example-library').click();
    const dialog = page.getByRole('dialog', {name: 'Examples library'});
    const fullSearch = dialog.getByTestId('bw-catalog-search');
    await fullSearch.waitFor();
    await fullSearch.fill('Wired picker consent');
    await shown(dialog).first().waitFor();
    const confirmation = page.waitForEvent('dialog');
    const selecting = shown(dialog).first().click();
    const consent = await confirmation;
    assert.match(consent.message(), /switch from Scratch stage/i);
    await consent.dismiss();
    await selecting;
    await dialog.waitFor();
    assert.equal(await fullSearch.inputValue(), 'Wired picker consent');
    assert.equal(await shown(dialog).count(), 1);
    assert.equal(await page.locator('.cm-content').getByText(/Picker retry worked/).first().count(), 1);
    assert.equal(await page.locator('.cm-content').getByText(/Late source/).count(), 0);
    await dialog.getByRole('button', {name: 'Close', exact: true}).click();
    await dialog.waitFor({state: 'hidden'});
    assert.equal(await focus(trigger), true, 'closing the full library returns focus to Examples');
    assert.deepEqual(errors, []);
    console.log('PASS production example picker keyboard search, lazy batches, source-load retry, in-flight cancellation, consent cancellation and focus restoration');
} finally {
    await browser.close();
}
