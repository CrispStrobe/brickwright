// SPDX-License-Identifier: BSD-3-Clause
// Local qualification only. Never point the file picker at a remote editor.
import assert from 'node:assert/strict';
import {mkdir, readFile} from 'node:fs/promises';
import {join} from 'node:path';
import {chromium} from 'playwright';
import {openCodeAfterProjectLoad, selectCodeLanguage} from './lib-code-actions.mjs';
import {chooseLesson} from './lib/electron-gallery-journey.mjs';
import {decodeProjectTape} from '../overlay/scratch-gui/src/lib/bw-basic/electron-tape.js';

const url = new URL(process.argv[2]);
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(url.hostname));
const images = process.env.ELECTRON_ROMS;
assert.ok(images, 'Set ELECTRON_ROMS to a directory containing your os.rom and basic.rom');
const output = 'artifacts/crispbasic-production';
await mkdir(output, {recursive: true});
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    let score;
    for (const language of ['en', 'de']) {
        const page = await browser.newPage({locale: language, viewport: {width: 1480, height: 980}, serviceWorkers: 'block'});
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('dialog', dialog => dialog.accept());
        await page.route('**/*', route => {
            const request = route.request();
            if (request.method() !== 'GET' || /\/(os|basic)\.rom($|\?)/i.test(request.url())) {
                errors.push(request.method() + ' ' + request.url());
                return route.abort();
            }
            return new URL(request.url()).origin === url.origin ? route.continue() : route.abort();
        });
        await page.addInitScript(() => {
            localStorage.setItem('bw-starter-v1-complete', '1');
            window.tones = [];
            const make = AudioContext.prototype.createOscillator;
            AudioContext.prototype.createOscillator = function (...args) {
                const oscillator = make.apply(this, args);
                const set = oscillator.frequency.setValueAtTime;
                oscillator.frequency.setValueAtTime = function (frequency, ...rest) {
                    window.tones.push(frequency);
                    return set.call(this, frequency, ...rest);
                };
                return oscillator;
            };
        });
        const get = key => page.getByTestId('bw-' + key);
        const canvas = get('electron-display');
        const loaded = name => canvas.and(page.locator('[data-program="' + name + '"]')).waitFor();
        const whenIdle = () => get('basic-run').and(page.locator(':enabled')).waitFor();
        const press = async (...keys) => {
            for (const key of keys) await page.keyboard.press(key);
        };
        try {
            await page.goto(new URL('?locale=' + language, url).href, {waitUntil: 'domcontentloaded'});
            await openCodeAfterProjectLoad(page, {tabName: language === 'de' ? 'Skripte' : 'Code'});
            await selectCodeLanguage(page, '📺 BAS');
            await get('basic-profile').selectOption('crispbasic');
            await chooseLesson(page, language + '-piano', {full: true, profile: 'basic-ii', edition: 'project'});
            assert.ok(await get('basic-run').isDisabled());
            const picker = get('electron-rom-files');
            await picker.setInputFiles({name: 'bad.rom', mimeType: 'application/octet-stream', buffer: Buffer.alloc(32)});
            await get('basic-options-row').getByRole('alert').waitFor();
            assert.ok(await get('basic-run').isDisabled());
            await picker.setInputFiles(['basic.rom', 'os.rom'].map(name => join(images, name)));
            await whenIdle();
            assert.equal(await get('electron-fast').isChecked(), false);
            if (score) {
                await get('electron-data-file').setInputFiles({
                    name: 'score.uef', mimeType: 'application/octet-stream', buffer: score
                });
                await get('electron-mount').filter({hasText: 'wechseln'}).waitFor();
            }
            await get('basic-run').click();
            await loaded('PIANO');
            await canvas.click();
            if (score) await press('!', 'l', 'Space', 'p');
            else await press('a', 's');
            await page.waitForFunction(() => window.tones.some(hz => Math.abs(hz - 261.625565) < 0.01));
            await page.waitForFunction(() => window.tones.some(hz => Math.abs(hz - 293.664768) < 0.01));
            await page.screenshot({path: output + '/rom-piano-' + language + '.png'});
            await press('!', 's');
            await get('electron-data').waitFor();
            await press('Space', 'q');
            await whenIdle();
            const [download] = await Promise.all([page.waitForEvent('download'), get('electron-data').click()]);
            const bytes = await readFile(await download.path());
            assert.equal(download.suggestedFilename(), 'score.uef');
            assert.equal((await decodeProjectTape(bytes)).value['pianoTotal%'], 2);
            if (score) assert.deepEqual(bytes, score);
            score = bytes;
            await download.delete();
            await chooseLesson(page, language + '-intro', {profile: 'basic-ii', edition: 'tour'});
            await get('basic-run').click();
            await loaded('INTRO');
            await get('electron-fast').check();
            await get('crispbasic-direct-keys').click();
            await press('g', 'Enter');
            await loaded(language === 'en' ? 'EPIANO' : 'DPIANO');
            await press('q');
            await loaded('INTRO');
            await press('Escape');
            assert.ok(!await get('crispbasic-direct-keys').evaluate(el => el === document.activeElement));
            await get('code-stop').click();
            await whenIdle();
            await get('electron-forget').click();
            assert.ok(await get('basic-run').isDisabled());
            assert.ok(await get('basic-export-uef').isEnabled());
            assert.equal(await canvas.count(), 0);
            assert.deepEqual(errors, []);
            console.log(language, 'ROM validation, PIANO sound and score, INTRO visit and return, Stop and Forget passed');
        } catch (error) {
            await page.screenshot({path: output + '/rom-error.png'}).catch(() => {});
            console.error(errors, (await page.locator('body').innerText().catch(() => '')).slice(-900));
            throw error;
        } finally { await page.close(); }
    }
} finally { await browser.close(); }
