// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {openCodeAfterProjectLoad, selectCodeLanguage} from '../lib-code-actions.mjs';
import {observeStarterHeadings} from './crispbasic-electron-journeys.mjs';
import {chooseLesson} from './electron-gallery-journey.mjs';

async function stage (page, german) {
    const direct = page.getByTestId('bw-crispbasic-direct-keys');
    const press = async (...keys) => {
        await direct.click();
        await page.evaluate(() => { window.starterText = ''; });
        for (const key of keys) await page.keyboard.press(key);
    };
    const wait = text => page.waitForFunction(text => window.starterText.includes(text), text, {timeout: 10000});
    await wait(german ? 'WILLKOMMEN' : 'WELCOME');
    await press('Space');
    await wait('MY MENU');
    await press('3', 'Enter');
    await wait('P I A N O');
    await press('a');
    await wait(german ? 'Tonhöhe 53' : 'Pitch 53');
    await press('q');
    await wait(german ? 'besucht' : 'visited');
    await wait('MY MENU');
    await press('l', 'Enter');
    await wait(german ? 'visited' : 'besucht');
    await wait('MY MENU');
    await press('q', 'Enter');
    await page.waitForFunction(() => /^Completed/.test(
        document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus));
}

// Exercise the real SDL batch keyboard and CHAIN. The controller captures
// VDU bytes only when requested. Every child must answer before returning.
async function controller (page, german, children) {
    const display = page.locator('iframe[src*="crispbasic-sdl/viewer.html"]');
    await display.waitFor();
    const outer = await (await display.elementHandle()).contentFrame();
    const inner = outer.locator('iframe[title="CrispBASIC SDL display"]');
    await inner.waitFor();
    const frame = await (await inner.elementHandle()).contentFrame();
    const keys = ' ' + children.map(({id, input}) => id + '\r' + input).join('') + 'l\rq\r';
    await frame.evaluate(input => {
        window.crispbasicSDL.run({input, capture: true});
    }, keys);
    await frame.waitForFunction(() => ['completed', 'failed'].includes(window.crispbasicSDL.status), null, {timeout: 60000});
    const {status, exitCode, text} = await frame.evaluate(() => {
        const {status, exitCode, output} = window.crispbasicSDL;
        return {status, exitCode, text: new TextDecoder('windows-1252').decode(output)};
    });
    assert.equal(status, 'completed');
    assert.equal(exitCode, 0, text.slice(-100));
    for (const {id, anchor} of children) assert.ok(text.includes(anchor), id + ' missing ' + anchor);
    assert.ok(text.split('MY MENU').length > children.length);
    assert.ok(text.includes('visited') && text.includes('besucht'));
    assert.ok(text.includes(german ? 'Thanks for exploring' : 'Danke und bis'));
}

export async function checkFullIntro (browser, url, options, journeys) {
    for (const profile of ['crispbasic', 'crispbasic-sdl']) {
        for (const language of ['en', 'de']) {
            const page = await browser.newPage(options);
            page.setDefaultTimeout(25000);
            const errors = [];
            const programs = [];
            page.on('pageerror', error => errors.push(error.message));
            page.on('dialog', dialog => dialog.accept());
            page.on('request', request => {
                const file = new URL(request.url()).pathname;
                if (/\.(bas|wasm\.bin)$/.test(file)) programs.push(file);
            });
            try {
                await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
                await page.goto(url, {waitUntil: 'domcontentloaded'});
                await openCodeAfterProjectLoad(page);
                await selectCodeLanguage(page, '📺 BAS');
                await page.getByTestId('bw-basic-profile').selectOption(profile);
                await chooseLesson(page, language + '-intro', {profile, edition: 'full'});
                const programsFor = journeys.filter(entry => entry.language === language);
                assert.deepEqual(programs.sort(), programsFor.map(({id}) =>
                    '/static/crispbasic/electron/' + id + '-' + language + '.bas').sort());
                const source = programsFor.find(item => item.id === 'intro').readable;
                await page.getByTestId('bw-code-editor').locator('.cm-content').click();
                await page.keyboard.press('ControlOrMeta+a');
                await page.keyboard.insertText(source.replace('ELECTRON STARTER"', 'MY MENU"'));
                assert.equal(await page.getByTestId('bw-electron-learner').count(), 0);
                if (profile === 'crispbasic') await page.evaluate(observeStarterHeadings);
                await page.getByTestId('bw-basic-run').click();
                if (profile === 'crispbasic') await stage(page, language === 'de');
                else await controller(page, language === 'de', programsFor.filter(({id}) => id !== 'intro'));
                assert.deepEqual(errors, []);
                assert.equal(programs.length, 19);
                console.log(profile, language, 'edited full-resolution INTRO, visits, language and return passed');
            } catch (error) {
                console.error(profile, language, errors, await page.evaluate(() => [
                    document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus,
                    window.starterText?.slice(-280)
                ]).catch(() => null));
                throw error;
            } finally {
                await page.close();
            }
        }
    }
}
