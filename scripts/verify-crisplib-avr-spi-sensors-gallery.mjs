// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {findCircuitGalleryExample} from './lib/circuit-gallery-example.mjs';

const [url, ...options] = process.argv.slice(2);
assert.ok(url, 'Usage: node scripts/verify-crisplib-avr-spi-sensors-gallery.mjs APP_URL [--i2c|--snapshots] [CONSUMER ...]');
const i2c = options.includes('--i2c');
const snapshots = options.includes('--snapshots');
assert.ok(!(i2c && snapshots), 'Choose one AVR I²C example family');
const requested = options.filter(option => option !== '--i2c' && option !== '--snapshots');
const scenario = snapshots ? 'sensor-snapshots' : i2c ? 'i2c-peripherals' : 'spi-sensors';
const title = snapshots ? 'I²C sensor snapshots' : i2c ? 'I²C peripherals' : 'SPI and I²C peripherals';
const consumers = {'ack-basic': 'ACK EM BASIC', crispbasic: 'CrispBASIC', logo: 'CrispLogo', cowgol: 'Cowgol',
    'ack-pascal': 'ACK Pascal'};
async function checkSensorConsole(page) {
    const compact = page.getByTestId('bw-right-pane-view');
    const expanded = page.locator('[data-right-pane] button[title="Controller"]');
    await compact.or(expanded).filter({visible: true}).first().waitFor();
    if (await compact.isVisible()) await compact.selectOption({label: 'Controller'});
    else await expanded.click();
    const controller = page.locator('[data-bw-stage-dock="controller"]');
    await controller.getByTestId('bw-serial-console').filter({hasText: /SENSOR[ -]OK/})
        .first().waitFor({state: 'visible', timeout: 180_000});
    await page.waitForFunction(() => {
        const board = window.__board;
        return board?.getDeviceState('gas')?._respIdx === 6 &&
            ['A5', 'A4'].every(pin => board.readPin(pin) === 1);
    });
}

const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 980}, serviceWorkers: 'block'});
    page.setDefaultTimeout(60_000);
    await page.route(/.*/, r => new URL(r.request().url()).origin === new URL(url).origin ? r.continue() : r.abort());
    await page.addInitScript(showSerial => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        if (showSerial) localStorage.setItem('bw-right-pane-hidden', '0');
    }, snapshots);
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    for (const language of requested.length ? requested : Object.keys(consumers)) {
        assert.ok(consumers[language], `Unknown consumer ${language}`);
        const id = `crisplib-avr-${scenario}-${language}`;
        const name = `CrispLib AVR ${title} · ${consumers[language]}`;
        for (const profile of ['uno', 'nano']) {
            const card = await findCircuitGalleryExample(page, id, name);
            const artwork = page.locator(`[data-example-id="${id}"] [data-example-artwork]`);
            await artwork.scrollIntoViewIfNeeded();
            await page.waitForFunction(example => {
                const img = document.querySelector(`[data-example-id="${example}"] [data-example-artwork]`);
                return img?.complete && img.naturalWidth > 0;
            }, id);
            await card.click();
            const dialog = page.getByRole('dialog');
            const picker = dialog.getByRole('combobox', {name: 'Chip'});
            assert.deepEqual(await picker.locator('option').evaluateAll(options => options.map(o => o.value)),
                ['arduino-uno', 'arduino-nano']);
            await picker.selectOption(`arduino-${profile}`);
            await dialog.getByRole('button', {name: 'OK', exact: true}).click();
            await page.waitForFunction(({language, profile}) => {
                const pending = window.__bwPendingMedia;
                const media = pending?.detail;
                const board = window.__board;
                return pending?.attached && media?.kind === 'avr8js' && media.firmware.name === `${language}.hex` &&
                    media.firmware.wiredBoard === board &&
                    board?.getParts().some(part => part.id === 'avr' && part.kind === `arduino_${profile}`);
            }, {language, profile});
            await page.getByRole('radio', {name: 'Sim mode', exact: true}).click();
            if (snapshots) {
                await checkSensorConsole(page);
                await page.getByRole('radio', {name: 'Build mode', exact: true}).click();
                console.log(`${name} passed on Arduino ${profile}.`);
                continue;
            }
            try {
                await page.waitForFunction(isI2c => {
                    const board = window.__board;
                    if (isI2c) {
                        const lcd = board?.getDeviceState('lcd');
                        return lcd?.displayOn && lcd.text.map(row => row.trimEnd()).join('|') === 'CRISP|  OK' &&
                            board.getDeviceState('expander').port === 251 && board.getDeviceState('rtc').sec === 12 &&
                            board.getDeviceState('dac').dacCode === 3072 && board.getDeviceState('eeprom').mem[255] === 195 &&
                            board.getDeviceState('protected').mem[255] === 255;
                    }
                    const matrix = board?.getDeviceState('matrix');
                    const oled = board?.getDeviceState('oled');
                    return matrix?.digits?.join(',') === '129,66,36,24,24,36,66,129' && !matrix.shutdown &&
                        oled?.displayOn && oled.fb[1023] === 165 && board.readPin('d9') === 1 && board.readPin('d10') === 1;
                }, i2c, {timeout: i2c ? 120_000 : 60_000});
            } catch (error) {
                if (!i2c) throw error;
                const state = await page.evaluate(() => {
                    const board = window.__board;
                    return {
                        elapsedMs: Number(board?.getTime()) / 1e6,
                        lcd: board?.getDeviceState('lcd')?.text,
                        port: board?.getDeviceState('expander')?.port,
                        second: board?.getDeviceState('rtc')?.sec,
                        dac: board?.getDeviceState('dac')?.dacCode,
                        eeprom: board?.getDeviceState('eeprom')?.mem[255],
                        protectedByte: board?.getDeviceState('protected')?.mem[255]
                    };
                });
                throw new Error(`${name} on Arduino ${profile} did not finish: ${JSON.stringify(state)}`, {cause: error});
            }
            await page.getByRole('radio', {name: 'Build mode', exact: true}).click();
            console.log(`${name} passed on Arduino ${profile}.`);
        }
    }
} finally {
    await browser.close();
}
