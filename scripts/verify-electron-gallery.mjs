// SPDX-License-Identifier: BSD-3-Clause
// Test the packaged IDE with network access restricted to the loopback host.
import assert from 'node:assert/strict';
import {readFile, mkdir} from 'node:fs/promises';
import {chromium} from 'playwright';
import {monitorAudio} from '../packages/crisp-basic/tests/helpers/electron-starter-browser.mjs';
import {openCodeAfterProjectLoad, selectCodeLanguage} from './lib-code-actions.mjs';
import {chooseLesson} from './lib/electron-gallery-journey.mjs';
import {basicIIEditions, exportBasicII} from '../overlay/scratch-gui/src/lib/bw-basic/electron-basic-ii.js';
import {decodeProjectTape} from '../overlay/scratch-gui/src/lib/bw-basic/electron-tape.js';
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
            const galleryResults = get('catalog-results');
            const cards = galleryResults.locator('[data-group-id^="electron-"]');
            const galleryEntries = [...modernExamples, ...tapeExamples(basicIIEditions)];
            const groups = [...new Set(galleryEntries.map(row => row.groupId))].sort();
            const expected = galleryEntries.map(row => row.id);
            const resultCards = galleryResults.getByTestId('bw-catalog-card');
            await resultCards.first().waitFor();
            while (await cards.count() < groups.length) {
                const previousCount = await resultCards.count();
                await galleryResults.evaluate(node => { node.scrollTop = node.scrollHeight; });
                await page.waitForFunction(count =>
                    document.querySelectorAll('[data-testid="bw-catalog-results"] [data-testid="bw-catalog-card"]').length > count,
                previousCount);
            }
            assert.deepEqual((await cards.evaluateAll(items => items.map(item => item.dataset.groupId))).sort(), groups);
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
            assert.equal(await get('electron-files').count(), 0);
            const editor = get('code-editor').locator('.cm-content');
            const listing = await readFile(new URL('static/crispbasic/electron-cpc/intro-' + locale + '.bas', folder), 'utf8');
            // Swap two CHAIN targets. Both edits must survive repeated returns.
            const edited = listing.replace('e$(2)="piano"', 'e$(2)="sketch"')
                .replace('e$(1)="sketch"', 'e$(1)="piano"');
            assert.notEqual(edited, listing);
            await editor.click();
            await page.keyboard.press('ControlOrMeta+a');
            await page.keyboard.insertText(edited);
            await page.evaluate(monitorAudio);
            await get('basic-run').click();
            // The CPC runs as a Controller screen face since #2647; the face takes the keys.
            const canvas = page.locator('[data-testid="bw-screen-face"]');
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
            await canvas.press('2');
            await canvas.press('Enter');
            await see('piano');
            // Listen to the real CPC speaker. Accelerated AY output stays muted.
            assert.ok(await page.evaluate(() => window.meters.length > 0 && window.peak() === 0));
            await get('cpc-fast').uncheck();
            await canvas.press('a');
            await page.waitForFunction(() => window.peak() > 0.005);
            await get('cpc-fast').check();
            await canvas.press('q');
            await see('intro');
            await page.waitForFunction(() => window.peak() === 0);
            const cpcListings = requests.slice(start).filter(name => name.includes('/electron-cpc/'));
            assert.equal(cpcListings.length, 38);
            assert.equal(new Set(cpcListings).size, 38);
            const idle = get('basic-run').and(page.locator(':enabled'));
            const stopCpc = async () => {
                await page.locator('[class*="stop-all_stop-all"]:visible').first().click();
                await idle.waitFor();
            };
            await stopCpc();
            console.log(locale, 'CPC editor changes survived three CHAIN returns, PIANO sound and mute passed');
            // Continue one score across the two real interpreters. Inspect
            // bytes downloaded by the learner dialog, without seeding storage.
            const slot = get('electron-learner');
            const results = get('electron-results');
            const piano = locale + '-piano';
            const cpcPiano = () => chooseLesson(page, piano, {full: true, profile: 'crispbasic-cpc', edition: 'cpc'});
            const score = async notes => {
                await get('electron-files').click();
                await get('tape-piano').click();
                await get('electron-dialog').filter({hasText: 'score.uef'}).waitFor();
                const [file] = await Promise.all([page.waitForEvent('download'), get('electron-export').click()]);
                assert.equal(file.suggestedFilename(), 'score.uef');
                const decoded = await decodeProjectTape(await readFile(await file.path()));
                assert.equal(decoded.name, 'piano');
                assert.deepEqual(decoded.value['pianoScore%'], notes);
                await file.delete();
            };
            const playCpc = async (keys, count) => {
                assert.equal(await slot.inputValue(), '2');
                await get('basic-run').click();
                await see('piano');
                assert.ok(await slot.isDisabled());
                assert.equal(await get('electron-files').count(), 0);
                for (const key of keys + 'q') await canvas.press(key);
                await results.filter({hasText: count + '/96'}).waitFor();
                await stopCpc();
            };
            await cpcPiano();
            await slot.selectOption('2');
            await playCpc('as', 2);
            await score([321, 323]);
            await slot.selectOption('1');
            await results.filter({hasText: locale === 'de' ? 'Neu' : 'New'}).waitFor();
            await slot.selectOption('2');
            await editor.click();
            await page.keyboard.press('ControlOrMeta+a');
            await page.keyboard.insertText('1 PRINT 42\n');
            await get('electron-paused').waitFor();
            assert.equal(await get('electron-files').count(), 0);
            await chooseLesson(page, locale + '-piano', {full: true, profile: 'bbc', edition: 'z80'});
            await results.filter({hasText: '2/96'}).waitFor();
            await get('basic-run').click();
            await get('crispbasic-direct-keys').click();
            await page.keyboard.press('d');
            await page.keyboard.press('q');
            await idle.waitFor();
            await results.filter({hasText: '3/96'}).waitFor();
            await cpcPiano();
            await playCpc('f', 4);
            await score([321, 323, 325, 326]);
            console.log(locale, 'PIANO learner 2 · CPC → Z80 → CPC → UEF · isolated slot and paused edits passed');
            await chooseLesson(page, locale + '-sketch', {full: true, profile: 'crispbasic', edition: 'full'});
            await page.setViewportSize({width: 540, height: 800});
            await get('code-examples-trigger').click();
            await get('catalog-search').fill('electron piano');
            await project.getByTestId('bw-catalog-item').click();
            const narrowChoices = project.getByTestId('bw-catalog-variant');
            await narrowChoices.first().waitFor();
            const wanted = galleryEntries.filter(entry => entry.groupId === 'electron-piano').map(entry => entry.id).sort();
            assert.deepEqual((await narrowChoices.evaluateAll(items => items.map(item => item.dataset.variantId))).sort(), wanted);
            const names = await narrowChoices.evaluateAll(items => items.map(item => item.getAttribute('aria-label')));
            assert.equal(new Set(names).size, wanted.length, 'language and runtime identify each PIANO edition');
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
