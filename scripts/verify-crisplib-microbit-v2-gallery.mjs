// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {findCircuitGalleryExample, setCircuitGalleryMode, verifyCircuitGalleryMotorPhases} from './lib/circuit-gallery-example.mjs';

const [url, ...options] = process.argv.slice(2);
assert.ok(url, 'Usage: node scripts/verify-crisplib-microbit-v2-gallery.mjs APP_URL [--snapshots|--i2c-peripherals|--spi-sensors] [CONSUMER ...]');
const snapshots = options.includes('--snapshots');
const peripherals = options.includes('--i2c-peripherals');
const mixed = options.includes('--spi-sensors');
assert.ok([snapshots, peripherals, mixed].filter(Boolean).length <= 1, 'Choose one bus fixture');
const requested = options.filter(option => option !== '--snapshots' && option !== '--i2c-peripherals' && option !== '--spi-sensors');
const lessons = snapshots ? [['sensor-snapshots', 'I²C sensor snapshots']] :
    peripherals ? [['i2c-peripherals', '5 V I²C peripherals']] :
        mixed ? [['spi-sensors', 'SPI and I²C peripherals']] :
        [['button-led', 'button and LED'], ['l293d', 'L293D motor control']];
const consumers = {'ack-basic': 'ACK EM BASIC', crispbasic: 'CrispBASIC', logo: 'CrispLogo', cowgol: 'Cowgol', pascal: 'ACK Pascal'};
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 980}, serviceWorkers: 'block'});
    page.setDefaultTimeout(60_000);
    await page.route(/.*/, r => new URL(r.request().url()).origin === new URL(url).origin ? r.continue() : r.abort());
    await page.addInitScript(showSerial => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        if (showSerial) localStorage.setItem('bw-right-pane-hidden', '0');
    }, snapshots || peripherals || mixed);
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    for (const language of requested.length ? requested : Object.keys(consumers)) {
        assert.ok(consumers[language], `Unknown consumer ${language}`);
        for (const [part, label] of lessons) {
            const id = `crisplib-microbit-v2-${part}-${language}`;
            const name = `CrispLib micro:bit V2 ${label} · ${consumers[language]}`;
            const card = await findCircuitGalleryExample(page, id, name);
            const artwork = page.locator(`[data-example-id="${id}"] [data-example-artwork]`);
            await artwork.scrollIntoViewIfNeeded();
            await page.waitForFunction(example => {
                const img = document.querySelector(`[data-example-id="${example}"] [data-example-artwork]`);
                return img?.complete && img.naturalWidth > 0;
            }, id);
            await card.click();
            const dialog = page.getByRole('dialog');
            const ok = dialog.getByRole('button', {name: 'OK', exact: true});
            if (await ok.count()) await ok.click();
            await page.waitForFunction(({language, part}) => {
                const pending = window.__bwPendingMedia;
                const firmware = pending?.detail?.firmware;
                return pending?.attached && pending.detail.kind === 'labwired' && firmware?.device === 'microbit' &&
                    firmware.name === `${language}.hex` && firmware.wiredBoard === window.__board &&
                    window.__board.getParts().some(item => item.kind === 'microbit_breakout') &&
                    window.__board.getParts().some(item => item.id === part);
            }, {language, part: snapshots ? 'gas' : peripherals ? 'lcd' : mixed ? 'matrix' : part === 'button-led' ? 'button' : 'motor'});
            if (snapshots || peripherals || mixed) {
                const compact = page.getByTestId('bw-right-pane-view');
                const expanded = page.locator('[data-right-pane] button[title="Controller"]');
                await compact.or(expanded).filter({visible: true}).first().waitFor();
                if (await compact.isVisible()) await compact.selectOption({label: 'Controller'});
                else await expanded.click();
                const controller = page.locator('[data-bw-stage-dock="controller"]');
                const serial = controller.getByTestId('bw-serial-console').filter({hasText: snapshots ? /SENSOR[ -]OK/ : mixed ? /BUS[ -]OK/ : /I2C[ -]OK/}).first();
                // Open Controller before Sim can occupy the renderer with a firmware batch.
                await setCircuitGalleryMode(page, 'sim', {noWaitAfter: true, timeout: 180_000});
                await serial.waitFor({state: 'visible', timeout: 180_000});
                await page.waitForFunction(({snapshots, mixed}) => {
                    const board = window.__board;
                    if (!board || !['p0', 'p1'].every(pin => board.readPin(pin) === 1)) return false;
                    if (snapshots) return board.getDeviceState('gas')?._respIdx === 6;
                    if (mixed) {
                        const matrix = board.getDeviceState('matrix');
                        const oled = board.getDeviceState('oled');
                        return !matrix?.shutdown && matrix?.digits?.join(',') === '129,66,36,24,24,36,66,129' &&
                            oled?.displayOn && oled.fb[380] === 24 && oled.fb[1023] === 165;
                    }
                    const lcd = board.getDeviceState('lcd');
                    const rows = lcd?.text?.map(row => row.trimEnd());
                    return lcd?.displayOn && rows?.join('|') === 'CRISP|  OK' &&
                        board.getDeviceState('expander')?.port === 0xfb &&
                        board.ledCurrents.get('expLed') > 0.0005 &&
                        board.getDeviceState('dac')?.dacCode === 3072 &&
                        board.getDeviceState('eeprom')?.mem[255] === 195 &&
                        board.getDeviceState('protected')?.mem[255] === 255;
                }, {snapshots, mixed});
            } else if (part === 'l293d') {
                await verifyCircuitGalleryMotorPhases(page, ['p8', 'p12', 'p16']);
            } else {
                await setCircuitGalleryMode(page, 'sim');
                await page.waitForFunction(() => window.__board?.readPin('p0') === 1);
                const button = page.locator('wokwi-pushbutton:visible').first();
                await button.scrollIntoViewIfNeeded();
                const bounds = await button.boundingBox();
                assert.ok(bounds);
                await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
                await page.mouse.down();
                await page.waitForFunction(() => window.__board.readPin('p0') === 0 && window.__board.ledBrightnessNow('led') > 0.1);
                await page.mouse.up();
                await page.waitForFunction(() => window.__board.readPin('p0') === 1 && window.__board.ledBrightnessNow('led') === 0);
            }
            await setCircuitGalleryMode(page, 'build');
            if (part === 'l293d') await page.waitForFunction(() => window.__board?.readPin('p8') === 0);
            console.log(name);
        }
    }
} finally {
    await browser.close();
}
