// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {join} from 'node:path';
import {stat} from 'node:fs/promises';
import {chromium} from 'playwright';

const [url, archiveDirectory] = process.argv.slice(2);
assert.ok(url && archiveDirectory, 'Pass the frontend URL and --hosted or the directory containing the three upstream ZIPs.');
const hosted = archiveDirectory === '--hosted';
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const page = await browser.newPage({viewport: {width: 1600, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
page.setDefaultTimeout(45000);
const errors = [];
page.on('pageerror', error => errors.push(error.message));
await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
try {
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    const library = page.getByTestId('bw-machine-manager');
    const row = library.getByTestId('bw-mm-kim1-cpm65');
    const terminal = page.getByTestId('bw-machine-terminal');
    const output = terminal.getByTestId('bw-serial-console');
    const open = async () => {
        await page.getByTestId('bw-file-menu-trigger').click();
        await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
        await library.getByRole('combobox', {name: 'Machine type'}).selectOption('kim1');
    };
    await open();
    const run = row.getByRole('button', {name: 'Run', exact: true});
    const showInfo = async () => {
        const info = row.getByTestId('bw-mm-item-info');
        if (await info.getAttribute('aria-expanded') === 'false') await info.click();
    };
    const waitForBoot = async label => {
        await library.waitFor({state: 'hidden'});
        await terminal.getByText('CP/M-65 · ' + label, {exact: true}).waitFor();
        await output.filter({hasText: /CP\/M-65 for the KIM-1[\s\S]*A>\s*$/}).waitFor({timeout: 90000});
    };
    const command = async (line, expected) => {
        const input = terminal.getByRole('textbox', {name: 'CP/M-65 command'});
        await input.fill(line);
        await input.press('Enter');
        await output.filter({hasText: expected}).waitFor({timeout: 90000});
    };
    const stop = async () => {
        await page.getByTitle('Stop', {exact: true}).click();
        await terminal.waitFor({state: 'hidden'});
    };
    await row.getByLabel('CP/M-65 ZIP').setInputFiles({name: 'invalid.zip', mimeType: 'application/zip', buffer: Buffer.alloc(8)});
    await run.click();
    await library.getByText(/Choose the pinned upstream ZIP/).waitFor();
    assert.equal(await terminal.count(), 0);

    if (hosted) await row.getByLabel('CP/M-65 ZIP').setInputFiles([]);
    const drives = [
        ['sdcard', 'SPI SD', 'spi-development.zip'],
        ['sdshield', 'Corsham DSK', 'corsham-development.zip'],
        ['k1013', 'K-1013', 'k1013-development.zip']
    ];
    for (const [id, label, hostedFile] of drives) {
        await row.getByLabel('CP/M-65 drive').selectOption(id);
        if (hosted) assert.equal(await run.isEnabled(), true);
        else await row.getByLabel('CP/M-65 ZIP').setInputFiles(join(archiveDirectory, 'kim-1-' + id + '.zip'));
        await showInfo();
        assert.match(await row.getByRole('link', {name: 'upstream ZIP'}).getAttribute('href'),
            new RegExp('davidgiven/cpm65/releases/download/dev/kim-1-' + id + '[.]zip$'));
        if (hosted) {
            const [response] = await Promise.all([
                page.waitForResponse(response => new URL(response.url()).pathname.endsWith('/kim1-cpm65/' + hostedFile)),
                run.click()
            ]);
            assert.ok(response.ok(), 'Pinned remote CP/M-65 download failed');
        } else await run.click();
        await waitForBoot(label);
        await command('DIR', /A>DIR[\s\S]*HELLO +ASM[\s\S]*A>\s*$/i);
        if (id === 'sdcard') {
            const zoom = terminal.getByTestId('bw-machine-fullscreen');
            await zoom.click();
            await terminal.getByRole('button', {name: 'Exit full screen', exact: true}).click();
        }
        if (hosted) {
            await command('DIR ASM.COM', /A>DIR ASM\.COM[\s\S]*ASM +COM[\s\S]*A>\s*$/i);
            await command('DIR BEDIT.COM', /A>DIR BEDIT\.COM[\s\S]*BEDIT +COM[\s\S]*A>\s*$/i);
            await command('TYPE HELLO.ASM', /A>TYPE HELLO[.]ASM[\s\S]*Hello, world![\s\S]*A>\s*$/i);
            await command('REN NOTES.ASM=HELLO.ASM', /A>REN NOTES[.]ASM=HELLO[.]ASM[\s\S]*A>\s*$/i);
            const [download] = await Promise.all([
                page.waitForEvent('download'),
                terminal.getByRole('button', {name: 'Save image', exact: true}).click()
            ]);
            assert.equal(download.suggestedFilename(), 'cpm65-' + id + '.img');
            const image = await download.path();
            assert.equal((await stat(image)).size, id === 'sdcard' ? 33554432 : 512512);
            await stop();
            await open();
            await row.getByLabel('CP/M-65 drive').selectOption(id);
            await showInfo();
            await row.getByLabel('Saved CP/M-65 disk (.img)', {exact: true}).setInputFiles(image);
            await run.click();
            await waitForBoot(label);
            await command('DIR', /A>DIR[\s\S]*NOTES +ASM[\s\S]*A>\s*$/i);
            await command('TYPE NOTES.ASM', /A>TYPE NOTES[.]ASM[\s\S]*Hello, world![\s\S]*A>\s*$/i);
        }
        await stop();
        console.log(label + (hosted ? ' downloaded, booted, and preserved a guest rename across save and reopen.' :
            ' booted, listed the guest disk with DIR, and stopped.'));
        if (id !== 'k1013') await open();
    }
    await open();
    await row.getByLabel('CP/M-65 drive').selectOption('sdcard');
    const pascal = row.getByTestId('bw-cpm65-run-pascal');
    if (hosted) {
        const [response] = await Promise.all([
            page.waitForResponse(item => new URL(item.url()).pathname.endsWith('/kim1-cpm65/spi-pascal.zip')),
            pascal.click()
        ]);
        assert.ok(response.ok(), 'Pinned remote Pascal-M download failed');
    } else {
        await row.getByLabel('CP/M-65 ZIP').setInputFiles(join(archiveDirectory, 'kim-1-sdcard.zip'));
        await pascal.click();
    }
    await library.waitFor({state: 'hidden'});
    await output.filter({hasText: /Compilation successful\.[\s\S]*Success\.[\s\S]*Hello from Pascal![\s\S]*A>\s*$/})
        .waitFor({timeout: 300000});
    await command('DIR HELLO.OBB', /A>DIR HELLO[.]OBB[\s\S]*HELLO +OBB[\s\S]*A>\s*$/);
    await stop();
    console.log(`The ${hosted ? 'downloaded' : 'local'} Pascal-M sample compiled, ran in Controller, and returned to CP/M-65.`);
    assert.deepEqual(errors, []);
} catch (error) {
    console.error(await page.getByTestId('bw-serial-console').allTextContents());
    console.error(await page.getByTestId('bw-machine-manager').allTextContents());
    throw error;
} finally {
    await browser.close();
}
