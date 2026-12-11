// SPDX-License-Identifier: BSD-3-Clause
// Test the packaged IDE with network access restricted to the loopback host.
import assert from 'node:assert/strict';
import {readFile, mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {openCodeAfterProjectLoad, selectCodeLanguage} from './lib-code-actions.mjs';
import {chooseLesson} from './lib/electron-gallery-journey.mjs';
import {basicIIEditions, exportBasicII} from '../overlay/scratch-gui/src/lib/bw-basic/electron-basic-ii.js';
import {modernExamples, tapeExamples} from '../overlay/scratch-gui/src/lib/code-example-electron.js';

const url = new URL(process.argv[2]);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname));
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const output = 'artifacts/crispbasic-production';
await mkdir(output, {recursive: true});
try {
    for (const locale of ['en', 'de']) {
        const page = await browser.newPage({locale, viewport: {width: 1480, height: 920}, serviceWorkers: 'block'});
        page.setDefaultTimeout(16000);
        const get = key => page.getByTestId('bw-' + key);
        const errors = [];
        const requests = [];
        page.on('pageerror', e => { errors.push(e.message); console.error(e.message); });
        page.on('dialog', dialog => dialog.accept());
        await page.route('**/*', route => {
            const file = new URL(route.request().url());
            if (/\.(bas|wasm\.bin|uef)$/.test(file.pathname)) requests.push(file.pathname);
            return file.origin === url.origin ? route.continue() : route.abort();
        });
        await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
        try {
            await page.goto(new URL('?locale=' + locale, url).href, {waitUntil: 'domcontentloaded'});
            await openCodeAfterProjectLoad(page, {tabName: locale === 'de' ? 'Skripte' : 'Code'});
            await selectCodeLanguage(page, '📺 BAS');
            await get('basic-profile').selectOption('crispbasic');
            assert.equal(await get('crispbasic-electron').count(), 0);
            assert.equal(await get('code-examples-trigger').count(), 1);
            await get('code-examples-trigger').click();
            await get('open-full-example-library').click();
            await get('catalog-language-filter').selectOption('basic');
            await get('catalog-search').fill('electron starter');
            const cards = page.locator('[data-group-id^="electron-"]');
            await cards.nth(18).waitFor();
            assert.equal(await cards.count(), 19);
            const expected = [...modernExamples, ...tapeExamples(basicIIEditions)].map(row => row.id);
            const ids = [];
            for (const card of await cards.all()) {
                await card.getByTestId('bw-catalog-item').click();
                const choices = card.getByTestId('bw-catalog-variant');
                await choices.first().waitFor();
                ids.push(...await choices.evaluateAll(items => items.map(item => item.dataset.variantId)));
                if (await card.getAttribute('data-group-id') === 'electron-piano') {
                    assert.equal((await choices.first().innerText()).trim(), locale.toUpperCase());
                    await page.screenshot({path: output + '/gallery-' + locale + '.png'});
                }
            }
            assert.deepEqual(ids.sort(), expected.sort());
            assert.deepEqual(requests, []);
            await get('catalog-machine-filter').selectOption('acorn-electron');
            await get('catalog-search').fill('piano project');
            const project = page.locator('[data-group-id="electron-piano"]');
            await project.getByTestId('bw-catalog-item').click();
            const label = locale === 'de' ? 'Projektkassette' : 'Project tape';
            assert.match(await project.innerText(), new RegExp(label));
            await project.locator('[data-variant-id="electron-piano-basic-ii-project-' + locale + '"]').click();
            await get('basic-export-uef').waitFor();
            assert.equal(await get('basic-profile').inputValue(), 'basic-ii');
            assert.ok(await get('basic-run').isDisabled());
            // Check the program, visit, project and tour tapes produced from
            // the active editor text. Include companions in the byte comparison.
            const folder = new URL('../packages/scratch-gui/build/', import.meta.url);
            const verifyDownload = async entry => {
                const listing = await readFile(new URL('static/crispbasic/electron-basic-ii/' + entry.filename, folder), 'utf8');
                const tape = await exportBasicII(entry, listing, {
                    base: folder, fetcher: async path => new Response(await readFile(path))
                });
                const [download] = await Promise.all([page.waitForEvent('download'), get('basic-export-uef').click()]);
                assert.equal(download.suggestedFilename(), tape.filename);
                assert.ok((await readFile(await download.path())).equals(Buffer.from(tape.bytes)), entry.filename);
                await download.delete();
            };
            const entries = basicIIEditions.filter(entry => entry.language === locale);
            const first = entries.find(row => row.id === 'piano' && row.kind === 'project');
            await verifyDownload(first);
            for (const entry of entries) {
                if (entry === first) continue;
                const key = ['electron', entry.id, 'basic-ii', entry.kind, locale].join('-');
                await get('code-examples-trigger').click();
                await get('catalog-search').fill(entry.id);
                const card = page.locator('[data-group-id="electron-' + entry.id + '"]');
                await card.getByTestId('bw-catalog-item').click();
                await card.locator('[data-variant-id="' + key + '"]').click();
                await get('catalog-panel').waitFor({state: 'hidden'});
                assert.equal(await get('basic-profile').inputValue(), 'basic-ii');
                assert.ok(await get('basic-run').isDisabled());
                assert.equal(await get('electron-mount').count(), ['project', 'project6502'].includes(entry.kind) ? 1 : 0);
                await verifyDownload(entry);
            }
            console.log(locale, entries.length, 'editor tape exports matched byte for byte');
            const start = requests.length;
            await chooseLesson(page, locale + '-intro', {full: true, profile: 'crispbasic-cpc', edition: 'cpc'});
            assert.deepEqual(requests.slice(start), ['/static/crispbasic/electron-cpc/intro-' + locale + '.bas']);
            assert.ok(await get('cpc-fast').isChecked());
            assert.equal(await get('electron-learner').count(), 0);
            const editor = get('code-editor').locator('.cm-content');
            const listing = await readFile(new URL('static/crispbasic/electron-cpc/intro-' + locale + '.bas', folder), 'utf8');
            // An edited CHAIN target must reach SKETCH when we select PIANO.
            // On return the same edited menu must resolve that target again.
            const edited = listing.replace('e$(2)="piano"', 'e$(2)="sketch"');
            assert.notEqual(edited, listing);
            await editor.click();
            await page.keyboard.press('ControlOrMeta+a');
            await page.keyboard.insertText(edited);
            await get('basic-run').click();
            const canvas = page.locator('[data-retro-screen="crispbasic-cpc"]');
            const see = async id => {
                await page.locator('[data-cpc-program="' + (locale + id).toUpperCase() + '"]').waitFor({timeout: 30000});
                await page.waitForTimeout(1200);
            };
            await see('intro');
            await canvas.press('Space');
            await page.waitForTimeout(1000);
            for (let visit = 0; visit < 2; visit++) {
                await canvas.press('3');
                await canvas.press('Enter');
                await see('sketch');
                await canvas.press('q');
                await see('intro');
            }
            assert.equal(requests.slice(start).filter(name => name.includes('/electron-cpc/')).length, 38);
            await get('cpc-fast').uncheck();
            await page.locator('[class*="stop-all_stop-all"]:visible').first().click();
            await get('basic-run').and(page.locator(':enabled')).waitFor();
            console.log(locale, 'CPC editor changes survived two CHAIN returns');
            await chooseLesson(page, locale + '-piano', {full: true, profile: 'bbc', edition: 'z80'});
            await get('electron-learner').waitFor();
            await chooseLesson(page, locale + '-sketch', {full: true, profile: 'crispbasic', edition: 'full'});
            await page.setViewportSize({width: 540, height: 800});
            await get('code-examples-trigger').click();
            await get('catalog-search').fill('electron piano');
            await project.getByTestId('bw-catalog-item').click();
            await project.getByTestId('bw-catalog-variant').first().waitFor();
            assert.equal(await project.getByTestId('bw-catalog-variant').count(), 2);
            assert.equal(await get('catalog-results').evaluate(el => el.scrollWidth <= el.clientWidth + 1), true);
            await page.screenshot({path: output + '/gallery-narrow-' + locale + '.png'});
            await get('open-full-example-library').click();
            await get('catalog-search').fill('electron piano');
            await project.getByTestId('bw-catalog-item').click();
            await project.getByTestId('bw-catalog-variant').first().waitFor();
            assert.equal(await get('catalog-panel').evaluate(el => el.scrollWidth <= el.clientWidth + 1), true);
            assert.equal(await get('catalog-results').evaluate(el => el.scrollWidth <= el.clientWidth + 1), true);
            await page.screenshot({path: output + '/gallery-library-narrow-' + locale + '.png'});
            assert.deepEqual(errors, []);
            console.log(locale, ids.length, 'variants, 19 cards, lazy loading, original tape, Z80, Stage and narrow screen passed');
        } catch (error) {
            await page.screenshot({path: output + '/gallery-error-' + locale + '.png'});
            console.error((await page.locator('body').innerText()).slice(-600));
            throw error;
        } finally { await page.close(); }
    }
} finally { await browser.close(); }
