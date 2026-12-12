// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {expectedOledFrame} from './lib/crisplib-oled-frame.mjs';
import {findCircuitGalleryExample} from './lib/circuit-gallery-example.mjs';

const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const names = {pascal: 'ACK Pascal', 'ack-basic': 'ACK EM BASIC', crispbasic: 'CrispBASIC', logo: 'CrispLogo', cowgol: 'Cowgol'};
const args = process.argv.slice(3);
const benches = {
    '--l293d': ['l293d', 'L293D motor control', 'ran forward, coasted, reversed and braked'],
    '--gpio': ['gpio-motor', 'GPIO, motor and servo', 'exercised the button, motor and servo'],
    '--i2c': ['i2c-peripherals', 'I²C peripherals', 'drove the character display and I²C peripherals'],
    '--snapshots': ['sensor-snapshots', 'sensor snapshots', 'verified all five sensors and reported success'],
    '--color': ['tcs34725', 'TCS34725 clear light', 'verified the clear-light reading'],
    '--sh1106': ['sh1106-text', 'SH1106 OLED text', 'rendered the complete SH1106 frame'],
    '--oled': ['oled-text', 'SSD1306 OLED text', 'rendered the complete OLED frame'],
    '--lcd20': ['lcd20', '20×4 LCD text', 'wrote all four rows of the character display']
};
const pico = args.includes('--pico');
const selection = args.filter(arg => Object.hasOwn(benches, arg));
assert.ok(selection.length <= 1, 'Choose one MCU bench per replay');
assert.ok(!pico || (!args.includes('--g030') && ['--l293d', '--lcd20'].includes(selection[0])), 'Choose a Pico L293D or 20×4 LCD bench');
const [scenario, label, outcome] = benches[selection[0]] || ['spi-sensors', 'SPI and I²C', 'drew both displays'];
const showSensorConsole = scenario === 'sensor-snapshots' || scenario === 'tcs34725';
const g030 = args.includes('--g030');
const targets = args.filter(arg => arg !== '--g030' && arg !== '--pico' && !Object.hasOwn(benches, arg));
const platform = pico ? 'pico' : g030 ? 'stm32g030' : 'stm32';
const titlePrefix = pico ? 'CrispLib Pico' : g030 ? 'CrispLib STM32G030' : 'CrispLib STM32';
const engine = pico ? 'rp2040js' : g030 ? 'stm32g0' : 'stm32f0';

async function runActuators(page) {
    await page.waitForFunction(() => {
        const board = window.__board;
        return board?.getTime() >= 25_000_000n && board.readPin('PA2') === 1;
    });
    const button = page.locator('wokwi-pushbutton:visible').first();
    await button.scrollIntoViewIfNeeded();
    const bounds = await button.boundingBox();
    assert.ok(bounds, 'The wired button is not visible');
    await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
    await page.mouse.down();
    const pressedAt = await page.evaluate(() => Number(window.__board.getTime()));
    await page.waitForFunction(time => {
        const board = window.__board;
        return board.readPin('PA2') === 0 && board.getTime() >= BigInt(time) + 35_000_000n;
    }, pressedAt);
    await page.mouse.up();
    await page.waitForFunction(() => window.__board?.getDeviceState('motor')?.velocity > 1);
    await page.waitForFunction(() => window.__board?.getDeviceState('motor')?.velocity < -1);
    await page.waitForFunction(() => {
        const board = window.__board;
        return board?.getDeviceState('servo')?.targetAngle > 179 && board.readPin('PA6') === 0;
    });
}
try {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1440, height: 980}, serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(showSerial => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        if (showSerial) localStorage.setItem('bw-right-pane-hidden', '0');
    }, showSensorConsole);
    await page.goto(process.argv[2] || 'http://127.0.0.1:8618/', {waitUntil: 'domcontentloaded'});
    for (const language of targets.length ? targets : Object.keys(names)) {
        assert.ok(names[language], `Unknown consumer ${language}`);
        const id = `crisplib-${platform}-${scenario}-${language}`;
        const title = await findCircuitGalleryExample(page, id, `${titlePrefix} ${label} · ${names[language]}`);
        const artwork = page.locator(`[data-example-id="${id}"] [data-example-artwork]`);
        await artwork.scrollIntoViewIfNeeded();
        await page.waitForFunction(example => {
            const element = document.querySelector(`[data-example-id="${example}"] [data-example-artwork]`);
            return element?.complete && element.naturalWidth > 0;
        }, id);
        await title.click();
        await page.getByRole('dialog').getByRole('button', {name: 'OK', exact: true}).click();
        await page.waitForFunction(({variant, kind, isPico}) => {
            const pending = window.__bwPendingMedia;
            const media = pending?.detail;
            if (media?.kind !== kind || !pending.attached) return false;
            return isPico ? media.name === `${variant}.uf2` && media.wiredRp2040Board === window.__board :
                media.firmware?.name === `${variant}.bin` && media.firmware.wiredBoard === window.__board;
        }, {variant: language, kind: engine, isPico: pico});
        if (g030)
            await page.locator('[data-part-face="mcu"]').getByText('STM32G030', {exact: true}).waitFor();
        await page.getByRole('radio', {name: 'Sim mode', exact: true}).click();
        if (scenario === 'gpio-motor') await runActuators(page);
        else if (scenario === 'l293d') {
            for (const [enable, first, second, direction] of
                [[1, 1, 0, 1], [0, 0, 0, 0], [1, 0, 1, -1], [1, 0, 0, 0], [0, 0, 0, 0]]) {
                await page.waitForFunction(([en, in1, in2, sign, isPico]) => {
                    const board = window.__board;
                    const velocity = board?.getDeviceState('motor')?.velocity;
                    const pins = isPico ? ['GP9', 'GP4', 'GP5'] : ['PA6', 'PA4', 'PA5'];
                    return board?.readPin(pins[0]) === en && board.readPin(pins[1]) === in1 &&
                        board.readPin(pins[2]) === in2 && (!sign || velocity * sign > 1);
                }, [enable, first, second, direction, pico], {timeout: 180000});
            }
        } else if (scenario === 'oled-text' || scenario === 'sh1106-text') {
            const sh1106 = scenario === 'sh1106-text';
            const face = `[data-part-face="${sh1106 ? 'sh1106' : 'ssd1306'}"] canvas`;
            const screen = page.locator(face);
            await screen.waitFor({state: 'visible'});
            await page.waitForFunction(({expected, selector}) => {
                const state = window.__board?.getDeviceState('oled');
                const canvas = document.querySelector(selector);
                if (!state?.displayOn || !canvas || !expected.every((byte, i) => byte === state.fb[i]))
                    return false;
                const pixels = canvas.getContext('2d').getImageData(0, 0, 128, 64).data;
                return expected.every((byte, i) => {
                    const x = i % 128, page = Math.floor(i / 128);
                    for (let bit = 0; bit < 8; bit++) {
                        const y = page * 8 + bit;
                        if (pixels[(y * 128 + x) * 4] !== ((byte & (1 << bit)) ? 255 : 0))
                            return false;
                    }
                    return true;
                });
            }, {expected: expectedOledFrame(sh1106), selector: face}, {timeout: 180000});
        } else if (scenario === 'lcd20') {
            await page.locator('wokwi-lcd2004:visible').first().waitFor({state: 'visible'});
            await page.waitForFunction(() => {
                const state = window.__board?.getDeviceState('lcd');
                const screen = document.querySelector('wokwi-lcd2004');
                const text = screen?.text?.split('\n').map(row => row.trimEnd());
                return state?.displayOn && state.contrast > 0 && text?.length === 4 &&
                    text[0] === 'CRISPLIB' && text[1] === '  READY' && text[2] === 'ROW-THREE' &&
                    text[3] === '               EDGE!' && screen.numRows === 4 && screen.numCols === 20;
            }, undefined, {timeout: 180000});
        } else if (scenario === 'i2c-peripherals') {
            const lcd = page.locator('wokwi-lcd1602:visible').first();
            await lcd.waitFor({state: 'visible'});
            await page.waitForFunction(() => {
                const board = window.__board;
                const state = board?.getDeviceState('lcd');
                const screen = document.querySelector('wokwi-lcd1602');
                const rows = screen?.text?.split('\n').map(row => row.trimEnd());
                return state?.displayOn && state.contrast > 0 && rows?.[0] === 'CRISP' && rows[1] === '  OK' &&
                    board.getDeviceState('expander').port === 251 && board.getDeviceState('rtc').sec === 12 &&
                    board.getDeviceState('dac').dacCode === 3072 && board.getDeviceState('eeprom').mem[255] === 195;
            }, undefined, {timeout: 180000});
        } else if (showSensorConsole) {
            const compact = page.getByTestId('bw-right-pane-view');
            const expanded = page.locator('[data-right-pane] button[title="Controller"]');
            await compact.or(expanded).filter({visible: true}).first().waitFor();
            if (await compact.isVisible()) await compact.selectOption({label: 'Controller'});
            else await expanded.click();
            const controller = page.locator('[data-bw-stage-dock="controller"]');
            const serial = controller.getByTestId('bw-serial-console').filter({hasText: /SENSOR[ -]OK/}).first();
            await serial.waitFor({state: 'visible', timeout: 180000});
            await page.waitForFunction(colorOnly => {
                const board = window.__board;
                const readFinished = colorOnly ? board?.getDeviceState('color')?.ptr === 0x1c :
                    board?.getDeviceState('gas')?._respIdx === 6;
                return readFinished && ['PA0', 'PA1'].every(pin => board.readPin(pin) === 1);
            }, scenario === 'tcs34725');
        } else await page.waitForFunction(() => {
            const board = window.__board;
            const display = board?.getDeviceState('oled');
            const matrix = board?.getDeviceState('matrix');
            return display?.displayOn && display.fb[380] === 24 && display.fb[1023] === 165 &&
                matrix?.digits?.join(',') === '129,66,36,24,24,36,66,129';
        }, undefined, {timeout: 180000});
        await page.getByRole('radio', {name: 'Build mode', exact: true}).click();
        await page.getByRole('radio', {name: 'Build mode', exact: true}).evaluate(element => {
            if (element.getAttribute('aria-checked') !== 'true' && !element.checked) {
                throw new Error('Circuit did not switch back to Build mode');
            }
        });
        console.log(`${names[language]} ran the wired ${pico ? 'Pico' : 'STM32'} gallery example and ${outcome}.`);
    }
} finally {
    await browser.close();
}
