// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {ACK_SOURCE_LANGUAGES, ackRouteAvailable} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {validateEmvmImage} from '../overlay/scratch-gui/static/ack-emvm/runtime.mjs';

import {ACK_EM_MODELS, validateAckEmImage} from '../overlay/scratch-gui/static/ack-em22/runtime.mjs';

const [url, platform = 'emvm', ...selectedLanguages] = process.argv.slice(2);
assert.ok(platform === 'emvm' || Object.hasOwn(ACK_EM_MODELS, platform));
const name = platform.toUpperCase();
const action = `bw-ack-in-app-${platform}-run`;
const validateImage = platform === 'emvm' ? validateEmvmImage : image => validateAckEmImage(image, platform);
const defaultLabels = {'c': '🔧 C', 'ack-basic': 'ACK BAS'};
const languages = selectedLanguages.length ? selectedLanguages : ['c', 'pascal', 'modula2', 'ack-basic'];
for (const language of languages) assert.ok(ackRouteAvailable(language, null, platform), `${language}/${platform}`);
assert.ok(url, 'Pass the assembled Brickwright URL.');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    const origin = new URL(url).origin;
    await page.route('**/*', route =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const posts = [];
    page.on('request', request => { if (request.method() === 'POST') posts.push(request.url()); });
    const picker = page.getByTestId('bw-device-select');
    const serial = page.getByTestId('bw-serial-console').and(page.getByLabel(`${name} console`, {exact: true}));
    const run = page.getByTestId(action);
    const runChoices = page.getByTestId('bw-code-primary-run-options');
    const downloadChoices = page.getByTestId('bw-code-primary-download-options');
    const awaitEnabled = async () => page.locator(`[data-testid="${action}"]:enabled`).waitFor();
    await page.goto(url);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    for (const language of languages) {
        const label = defaultLabels[language] || ACK_SOURCE_LANGUAGES[language].label;
        await selectCodeLanguage(page, label);
        const profile = page.getByTestId(`bw-${language}-profile`);
        if (await profile.isVisible()) await profile.selectOption(action);
        else await runChoices.selectOption(action);
        await page.getByTestId('bw-code-examples-trigger').click();
        const examples = page.getByTestId('bw-code-examples-picker');
        const title = `Print 42 in ${name}`;
        await examples.getByTestId('bw-catalog-search').fill(title);
        await examples.getByRole('button', {name: title, exact: true}).click();
        await examples.waitFor({state: 'hidden'});
        if (await profile.isVisible()) assert.equal(await profile.inputValue(), action);
        await run.click();
        await (language === 'algol68' ? serial.filter({hasText: `${name} 42`}) :
            serial.getByText(`${name} 42`, {exact: true})).waitFor();
        await awaitEnabled();
        assert.equal(await picker.inputValue(), '');
        const outputDownload = downloadChoices.getByRole('option', {name: `ACK .OUT · ${name} console`, exact: true});
        assert.equal(await outputDownload.count(), 1);
        await downloadChoices.selectOption({label: await outputDownload.textContent()});
        const [download] = await Promise.all([page.waitForEvent('download'), page.getByTestId('bw-code-primary-download').click()]);
        assert.equal(download.suggestedFilename(), `ack-${platform}.out`);
        validateImage(await readFile(await download.path()));
        await awaitEnabled();
        if (language === 'c') {
            await runChoices.selectOption('bw-ack-in-app-cpm-run');
            await serial.waitFor({state: 'detached'});
        }
        console.log(`${label}: Scratch stage example ran in ${name} and downloaded validated e.out bytecode.`);
    }

    await selectCodeLanguage(page, '🔧 C');
    const restrictedSource = platform === 'emvm' ?
        'int main(void) { volatile int zero = 0; return 42 / zero; }' :
        '#include <stdio.h>\nint main(void) { return fopen("notes.txt", "r") ? 0 : 7; }';
    await typeIntoEditor(page, restrictedSource);
    await runChoices.selectOption(action);
    await run.click();
    await awaitEnabled();
    await page.getByTestId('bw-code-info').click();
    if (platform === 'emvm') {
        await page.getByText(/EMVM trap 6 at PC/).waitFor();
    } else {
        await page.getByText(`Error: ${name} exited with status 1.`, {exact: true}).waitFor();
        await serial.getByText(/ACK EM console does not support monitor call 63/).waitFor();
    }
    await page.getByTestId('bw-code-info').click();

    await typeIntoEditor(page, '#include <stdio.h>\nint main(void) { volatile unsigned x=0; puts("Still running"); fflush(stdout); while (1) x++; }');
    const isInterpreter = worker => worker.url().endsWith(`/ack-${platform === 'emvm' ? 'emvm' : 'em22'}/worker.mjs`);
    const start = () => Promise.all([page.waitForEvent('worker', isInterpreter), run.click()]);
    const awaitTerminate = async () => {
        const deadline = Date.now() + 5000;
        while (page.workers().some(isInterpreter) && Date.now() < deadline) {
            await new Promise(resolve => setTimeout(resolve, 20));
        }
        assert.ok(!page.workers().some(isInterpreter));
    };
    await start();
    await serial.getByText('Still running', {exact: true}).waitFor();
    await page.getByTestId('bw-code-stop').click();
    await awaitEnabled();
    await awaitTerminate();
    if (platform === 'em22') {
        await start();
        await serial.getByText('Still running', {exact: true}).waitFor();
        await awaitEnabled();
        await awaitTerminate();
        await page.getByTestId('bw-code-info').click();
        await page.getByText(`Error: ${name} execution timed out.`, {exact: true}).waitFor();
        await page.getByTestId('bw-code-info').click();
    }
    await start();
    await serial.getByText('Still running', {exact: true}).waitFor();
    await picker.selectOption('z80');
    await serial.waitFor({state: 'detached'});
    await awaitTerminate();
    assert.deepEqual(posts, []);
    console.log('The guest error appeared in Code notices. Stop and machine replacement released the worker after live output.');
} finally {
    await browser.close();
}
