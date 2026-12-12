// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {findCircuitGalleryExample, verifyCircuitGalleryMotorPhases} from './lib/circuit-gallery-example.mjs';

const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const names = {pascal: 'ACK Pascal', 'ack-basic': 'ACK EM BASIC', crispbasic: 'CrispBASIC', logo: 'CrispLogo', cowgol: 'Cowgol'};
const args = process.argv.slice(3);
const motor = args.includes('--l293d');
const snapshots = args.includes('--snapshots');
assert.ok(!(motor && snapshots), 'Choose one Z80 lesson');
const targets = args.filter(arg => arg !== '--l293d' && arg !== '--snapshots');
const scenario = motor ? 'l293d' : snapshots ? 'sensor-snapshots' : 'spi-sensors';
const label = motor ? 'L293D motor control' : snapshots ? 'I²C sensor snapshots' : 'SPI and I²C';
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 980}, serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(showSerial => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        if (showSerial) localStorage.setItem('bw-right-pane-hidden', '0');
    }, snapshots);
    await page.goto(process.argv[2] || 'http://127.0.0.1:8617/', {waitUntil: 'domcontentloaded'});
    for (const language of targets.length ? targets : Object.keys(names)) {
        assert.ok(names[language], `Unknown consumer ${language}`);
        const id = `crisplib-z80-${scenario}-${language}`;
        const title = await findCircuitGalleryExample(page, id, `CrispLib Z80 ${label} · ${names[language]}`);
        const artwork = page.locator(`[data-example-id="${id}"] [data-example-artwork]`);
        await artwork.scrollIntoViewIfNeeded();
        await page.waitForFunction(example => {
            const element = document.querySelector(`[data-example-id="${example}"] [data-example-artwork]`);
            return element?.complete && element.naturalWidth > 0;
        }, id);
        await title.click();
        await page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).click();
        await page.waitForFunction(variant => {
            const media = window.__bwPendingMedia?.detail;
            return media?.kind === 'z80' && media.slotId === 'com' && media.name === `${variant}.com` &&
                media.wiredZ80Board === window.__board && window.__bwMachineBoard?.board === window.__board &&
                window.__benchTarget?.state() === 'halted';
        }, language);
        if (motor) {
            await verifyCircuitGalleryMotorPhases(page, ['latch.q2', 'latch.q1', 'latch.q0']);
        } else {
            await page.getByRole('radio', {name: 'Sim mode', exact: true}).click();
            if (snapshots) {
                const compact = page.getByTestId('bw-right-pane-view');
                const expanded = page.locator('[data-right-pane] button[title="Controller"]');
                await compact.or(expanded).filter({visible: true}).first().waitFor();
                if (await compact.isVisible()) await compact.selectOption({label: 'Controller'});
                else await expanded.click();
                const controller = page.locator('[data-bw-stage-dock="controller"]');
                const serial = controller.getByTestId('bw-serial-console').filter({hasText: /SENSOR[ -]OK/}).first();
                await serial.waitFor({state: 'visible', timeout: 180000});
                await page.waitForFunction(() => {
                    const board = window.__board;
                    return board?.getDeviceState('gas')?._respIdx === 6 &&
                        ['buffer.1a0', 'buffer.1a1'].every(pin => board.readPin(pin) === 1);
                });
            } else await page.waitForFunction(() => {
                const board = window.__board;
                const display = board?.getDeviceState('oled');
                const matrix = board?.getDeviceState('matrix');
                return display?.displayOn && display.fb[380] === 24 && display.fb[1023] === 165 &&
                    matrix?.digits?.join(',') === '129,66,36,24,24,36,66,129';
            }, undefined, {timeout: 180000});
        }
        await page.getByRole('radio', {name: 'Build mode', exact: true}).click();
        await page.waitForFunction(() => window.__benchTarget?.state() === 'halted');
        console.log(`${names[language]} ran the wired Z80 gallery example and ${motor ?
            'ran forward, coasted, reversed, braked and coasted again' : snapshots ?
                'reported SENSOR OK on the serial console' : 'drew both displays'}.`);
    }
} finally {
    await browser.close();
}
