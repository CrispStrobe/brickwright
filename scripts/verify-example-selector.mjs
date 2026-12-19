#!/usr/bin/env node
/** Browser acceptance for the Code-tab examples picker and game gallery. */
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {loadAllCatalogRows} from './lib-code-actions.mjs';
import games from '../overlay/scratch-gui/src/lib/sb3-creator-game-examples.js';

const url = process.env.PROOF_URL || 'http://localhost:8617/';
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1600, height: 1000}, serviceWorkers: 'block'});
    page.setDefaultTimeout(15000);
    page.on('dialog', dialog => dialog.accept());
    await page.addInitScript(() => {
        localStorage.clear();
        localStorage.setItem('bw-starter-v1-complete', '1');
        // Machine switches report completion in the diagnostic log.
        localStorage.setItem('bw-diagnostic-capture', '1');
        sessionStorage.clear();
    });
    const device = page.getByTestId('bw-device-select');
    const trigger = page.getByTestId('bw-code-examples-trigger');
    const picker = page.getByTestId('bw-code-examples-picker');
    const items = picker.getByTestId('bw-catalog-item');
    const search = picker.getByTestId('bw-catalog-search');
    const editor = page.getByTestId('bw-code-editor');
    const source = () => editor.locator('.cm-content').innerText();
    const openCode = async () => {
        await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 60000});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        await device.waitFor();
    };
    const openExamples = async () => {
        await trigger.click();
        await picker.locator('[data-catalog=ready]').waitFor();
        await picker.locator('[data-bundled-examples=ready]').waitFor();
    };
    const lastSettledSwitch = () => page.evaluate(() => {
        try {
            const entries = JSON.parse(sessionStorage.getItem('bw-diagnostic-session-v1') || '[]');
            return entries.filter(entry => entry.event === 'machine switch settled').at(-1) || null;
        } catch { return null; }
    });
    const selectDevice = async id => {
        const previous = await device.inputValue();
        const before = (await lastSettledSwitch())?.id ?? 0;
        await device.selectOption(id);
        const selector = '[data-testid="bw-device-select"]';
        const dialog = page.getByTestId('bw-code-target-dialog');
        const outcome = await page.waitForFunction(({selector, id}) => {
            if (document.querySelector('[data-testid="bw-code-target-dialog"][open]')) return 'dialog';
            if (document.querySelector(selector)?.value === id) return 'selected';
            return false;
        }, {selector, id});
        if (await outcome.jsonValue() === 'dialog') {
            await dialog.getByLabel('Compatible machine').selectOption('rewire');
            await dialog.getByRole('button', {name: 'Continue', exact: true}).click();
        }
        await page.waitForFunction(({selector, id}) => document.querySelector(selector)?.value === id, {selector, id});
        // The selector shows the new machine before the switch finishes
        // (project reload, then vm.stopAll). Starting the next switch earlier
        // races the previous one, which a user waiting for the editor does not.
        if (previous !== id) {
            const settled = await page.waitForFunction(before => {
                try {
                    return JSON.parse(sessionStorage.getItem('bw-diagnostic-session-v1') || '[]').find(entry =>
                        entry.id > before && entry.event === 'machine switch settled') || false;
                } catch { return false; }
            }, before, {timeout: 30000});
            const outcome = (await settled.jsonValue()).fields?.outcome;
            assert.equal(outcome, 'applied', `switching the Code machine from ${previous || 'Scratch stage'} to ${id} ended ${outcome}`);
        }
    };
    const loadExample = async id => {
        await search.fill(id);
        await items.first().waitFor();
        const direct = items.and(picker.locator(`[title="${id}"]`));
        if (await direct.count()) await direct.click();
        else {
            await items.and(picker.locator('[aria-expanded=false]')).click();
            await picker.getByTestId('bw-catalog-variant').and(picker.locator(`[title="${id}"]`)).click();
        }
        await picker.waitFor({state: 'hidden'});
    };
    const bundledExampleRequests = () => page.evaluate(() => performance.getEntriesByType('resource').filter(entry =>
        /\/chunks\/pseudocode-examples(?:\.[^/]+)?\.js$/.test(new URL(entry.name).pathname)));

    await openCode();
    assert.equal(await device.inputValue(), '');
    assert.match(await device.locator('option').first().textContent(), /scratch stage/i);

    // micro:bit has an authored simulator route, independent of Circuit benches.
    await selectDevice('microbit');
    const languages = page.getByTestId('bw-lang-row');
    const microbitTab = languages.getByRole('button', {name: /micro:bit/i});
    if (!(await microbitTab.isVisible())) {
        await languages.getByTestId('bw-lang-more').click();
        await page.getByTestId('bw-lang-more-menu').getByRole('menuitem', {name: /micro:bit/i}).waitFor();
        await page.keyboard.press('Escape');
    }
    await selectDevice('');
    assert.equal((await bundledExampleRequests()).length, 0, 'opening Code does not fetch bundled examples');

    await openExamples();
    assert.equal((await bundledExampleRequests()).length, 1, 'opening Examples fetches one bundled-examples chunk');
    // The picker renders rows in batches as it scrolls; reach the end first.
    await loadAllCatalogRows(page, picker);
    const shown = new Set(await items.evaluateAll(rows => rows.map(row => row.title)));
    assert.deepEqual(Object.keys(games).filter(id => !shown.has(id)), [], 'all curated games are in the quick picker');
    assert.equal(shown.has('14-traffic-light'), false, 'the Scratch picker excludes the wired traffic light');
    await trigger.click();
    await picker.waitFor({state: 'hidden'});
    await openExamples();
    assert.equal((await bundledExampleRequests()).length, 1, 'reopening Examples reuses the bundled-examples chunk');

    // Load an earlier gallery entry without using the search field.
    await items.and(picker.locator('[title=sky_skim]')).click();
    await editor.locator('.cm-content').getByText(/Skyline Swoop/).waitFor();
    const gameSource = await source();
    assert.match(gameSource, /WHEN flag clicked/);
    const sprites = [...gameSource.matchAll(/^\s*SPRITE\s+([^\s:]+)/gm)].map(match => match[1]);
    assert.ok(sprites.length, 'the selected game source declares sprites');
    await page.waitForFunction(names => {
        const targets = window.__brickwrightStore?.getState().scratchGui.vm?.runtime?.targets || [];
        return names.every(name => targets.some(target => target.getName() === name && target.blocks.getScripts().length));
    }, sprites);
    console.log(`Code kept the examples chunk cold, surfaced all ${Object.keys(games).length} games and loaded Skyline Swoop into editable source and the VM.`);

    if (!process.argv.includes('--auto-blocks-only')) {
        await page.setViewportSize({width: 1600, height: 560});
        await openExamples();
        await picker.getByTestId('bw-open-full-example-library').click();
        const library = page.getByRole('dialog', {name: 'Examples library'});
        const results = library.getByTestId('bw-catalog-results');
        const libraryItems = results.getByTestId('bw-catalog-item');
        const targets = library.locator('summary').filter({hasText: 'Targets'});
        await libraryItems.nth(47).waitFor();
        assert.equal(await libraryItems.count(), 48, 'the full library starts with one batch');
        assert.equal(await library.getByRole('button', {name: 'Show more examples'}).count(), 0);
        await results.evaluate(node => { node.scrollTop = node.scrollHeight; });
        await libraryItems.nth(95).waitFor();
        await results.focus();
        await page.keyboard.press('End');
        await libraryItems.nth(143).waitFor();

        assert.equal(await library.getByRole('checkbox').count(), 0, 'target choices start collapsed');
        const machineFilter = library.getByTestId('bw-catalog-machine-filter');
        const languageFilter = library.getByTestId('bw-catalog-language-filter');
        const filterPositions = await Promise.all([machineFilter, languageFilter, targets].map(control => control.boundingBox()));
        assert.ok(Math.max(...filterPositions.map(position => position.y)) -
            Math.min(...filterPositions.map(position => position.y)) < 12, 'all three filters share a row');
        await targets.click();
        const scratch = library.getByRole('checkbox', {name: 'Scratch stage'});
        const circuit = library.getByRole('checkbox', {name: 'Circuit', exact: true});
        assert.equal(await library.getByRole('checkbox').count(), 5);
        const scratchLines = await scratch.locator('..').evaluate(label => {
            const text = [...label.childNodes].find(node => node.textContent.includes('Scratch stage'));
            const range = document.createRange();
            range.selectNodeContents(text);
            return new Set([...range.getClientRects()].map(rect => rect.top)).size;
        });
        assert.equal(scratchLines, 1, 'Scratch stage occupies one line');
        await scratch.check();
        await circuit.check();
        assert.equal(await scratch.isChecked(), true);
        assert.equal(await circuit.isChecked(), true);
        await circuit.uncheck();
        await page.keyboard.press('Escape');
        assert.equal(await library.isVisible(), true);
        assert.equal(await library.getByRole('checkbox').count(), 0);
        await machineFilter.selectOption('stage');
        await languageFilter.selectOption('pseudocode');
        await page.waitForFunction(() => document.querySelector('[data-testid=bw-catalog-results]').scrollTop === 0);
        assert.equal(await libraryItems.count(), 48);
        await results.evaluate(node => { node.scrollTop = node.scrollHeight; });
        await libraryItems.nth(48).waitFor();
        await library.getByTestId('bw-catalog-search').fill('Triple Bingo');
        await libraryItems.filter({hasText: 'Triple Bingo'}).waitFor();
        assert.equal(await libraryItems.count(), 1);

        await machineFilter.selectOption('arduino-uno');
        await languageFilter.selectOption('');
        await targets.click();
        await scratch.uncheck();
        await library.getByTestId('bw-catalog-search').fill('CrispLib LED PWM');
        const pwmCard = results.getByTestId('bw-catalog-card').filter({
            has: page.getByTestId('bw-catalog-item').filter({hasText: 'CrispLib LED PWM', hasNotText: ' · Stop'})
        });
        const pwm = pwmCard.getByTestId('bw-catalog-item');
        const pwmVariants = pwmCard.getByTestId('bw-catalog-variant');
        await pwm.click();
        assert.equal(await pwm.getAttribute('aria-expanded'), 'true');
        assert.equal(await pwmVariants.count(), 5);
        assert.ok(await pwmCard.evaluate(card => {
            const outer = card.getBoundingClientRect();
            return parseFloat(getComputedStyle(card).borderTopWidth) > 0 &&
                [...card.querySelectorAll('button')].every(button => {
                    const inner = button.getBoundingClientRect();
                    return inner.left >= outer.left && inner.right <= outer.right &&
                        inner.top >= outer.top && inner.bottom <= outer.bottom;
                });
        }), 'CrispLib LED PWM language choices sit inside the visible card border');
        await pwm.click();
        assert.equal(await pwm.getAttribute('aria-expanded'), 'false');
        assert.equal(await pwmVariants.count(), 0);
        await library.getByRole('button', {name: 'Close', exact: true}).click();
        console.log('The full library appended and filtered results, kept Scratch stage on one line and expanded CrispLib language choices inside the card.');
        await page.setViewportSize({width: 1600, height: 1000});

        await openCode();
        await selectDevice('arduino-uno');
        await openExamples();
        await items.first().waitFor();
        assert.equal(await picker.locator('[title=sky_skim]').count(), 0, 'Arduino picker excludes Scratch games');
        const total = await items.count();
        assert.ok(total > 20, `Expected a substantial Arduino catalog, got ${total} rows.`);
        await search.fill('blink');
        await page.waitForFunction(() => [...document.querySelectorAll(
            '[data-testid="bw-code-examples-picker"] [data-testid="bw-catalog-item"]')].length > 0);
        // 563ca2860b: a typed quick search spans every machine, and an example on
        // several boards is one card ("N machines"). Cards may match on their
        // summary or keywords (e.g. "Flash twice with a pause"), so the label
        // alone no longer proves the match. The search still narrows: Blink rows
        // are found, a non-Blink lesson is gone, and a nonsense query empties it.
        const filtered = await items.evaluateAll(rows => rows.map(row => `${row.textContent} ${row.title}`));
        assert.ok(filtered.some(label => /^blink/i.test(label)), `Expected Blink rows, got ${filtered.join(', ')}.`);
        assert.ok(!filtered.some(label => /traffic light/i.test(label)), `A non-Blink lesson survived: ${filtered.join(', ')}.`);
        await search.fill('no-such-example-xyz');
        await page.waitForFunction(() => ![...document.querySelectorAll(
            '[data-testid="bw-code-examples-picker"] [data-testid="bw-catalog-item"]')].length);
        await search.fill('');
        await page.waitForFunction(total => document.querySelectorAll(
            '[data-testid="bw-code-examples-picker"] [data-testid="bw-catalog-item"]').length >= Math.min(total, 48), total);
        await loadExample('14-traffic-light');
        await page.waitForFunction(() => /PIN\s+red\s*=/i.test(document.querySelector('.cm-content')?.textContent || ''));
        const benched = await page.evaluate(async () => {
            const response = await fetch('examples/index.json');
            const data = await response.json();
            const example = (Array.isArray(data) ? data : data.examples).find(entry => entry.id === '14-traffic-light');
            return Object.keys(example.benches);
        });
        const targetCases = benched.filter(id => id !== 'arduino-uno');
        assert.ok(targetCases.length > 0, 'traffic light has advertised retargetable benches');
        for (const target of targetCases) {
            await selectDevice(target);
            await page.waitForFunction(id => {
                const code = document.querySelector('.cm-content')?.textContent || '';
                const runtime = window.__brickwrightStore?.getState().scratchGui.vm?.runtime;
                return code.includes(`DEVICE ${id.toUpperCase()}`) && runtime?.bwDeviceId === id &&
                    runtime?.stc?.device?.toLowerCase() === id;
            }, target);
            console.log(`Traffic light retargeted to ${target} in Code and the active VM.`);
        }

        // The traffic light has no i8086 bench. Open a fresh editor before selecting it.
        await openCode();
        await selectDevice('i8086');
        await openExamples();
        await loadExample('i8086-blink');
        await page.waitForFunction(() => {
            const code = document.querySelector('.cm-content')?.textContent || '';
            const runtime = window.__brickwrightStore?.getState().scratchGui.vm?.runtime;
            return /DEVICE\s+i8086/i.test(code) && /P2\.0/.test(code) && /WHEN flag clicked/i.test(code) &&
                runtime?.bwDeviceId === 'i8086' && runtime?.stc?.device?.toLowerCase() === 'i8086';
        });
        assert.equal(await device.inputValue(), 'i8086');
        console.log('The i8086 picker loaded the 8255 blink example into Code and the active VM.');
    }
} finally {
    await browser.close();
}
