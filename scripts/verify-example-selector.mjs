#!/usr/bin/env node
/** Browser acceptance for the Code-tab examples picker and game gallery. */
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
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
    };
    const selectDevice = async id => {
        await device.selectOption(id);
        await page.waitForFunction(value => document.querySelector('[data-testid="bw-device-select"]')?.value === value, id);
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
        await openCode();
        await selectDevice('arduino-uno');
        await openExamples();
        await items.first().waitFor();
        assert.equal(await picker.locator('[title=sky_skim]').count(), 0, 'Arduino picker excludes Scratch games');
        const total = await items.count();
        assert.ok(total > 20, `Expected a substantial Arduino catalog, got ${total} rows.`);
        await search.fill('blink');
        const filtered = await items.evaluateAll(rows => rows.map(row => `${row.textContent} ${row.title}`));
        assert.ok(filtered.length > 0 && filtered.length < total && filtered.every(label => /blink/i.test(label)),
            `Expected a narrower Blink search, got ${filtered.join(', ')}.`);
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
