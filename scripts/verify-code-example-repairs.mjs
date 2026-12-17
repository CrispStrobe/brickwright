// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {
    closeCodeActions, openCodeActions, openCodeAfterProjectLoad, selectCodeLanguage, selectCodeMachine
} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';
import {clickGreenFlag} from './lib/right-pane-view.mjs';

const [url, ...requested] = process.argv.slice(2);
assert.ok(url, 'Pass the assembled Brickwright URL.');
const code = page => page.getByTestId('bw-code-editor').locator('.cm-content');
const dock = (page, name) => page.locator(`[data-bw-stage-dock=${name}]:visible`);
const chooseMachine = (page, machine) => selectCodeMachine(page, machine, {allowOtherMachines: true});
const examples = async (page, search) => {
    await page.getByTestId('bw-code-examples-trigger').click();
    const picker = page.getByTestId('bw-code-examples-picker');
    await picker.locator('[data-catalog=ready]').waitFor();
    await picker.getByTestId('bw-catalog-search').fill(search);
    return picker;
};
const itemNamed = (page, catalog, title) => catalog.getByTestId('bw-catalog-item')
    .filter({has: page.getByText(title, {exact: true})});
const activeCatalog = async (page, language) => {
    const machine = await page.getByTestId('bw-device-select').inputValue() || 'stage';
    language ||= await page.locator('[data-code-language-tab][aria-pressed=true]').first()
        .getAttribute('data-code-language-tab');
    await page.getByTestId('bw-code-examples-trigger').click();
    await page.getByTestId('bw-open-full-example-library').click();
    const catalog = page.getByTestId('bw-catalog-panel');
    await catalog.getByTestId('bw-catalog-machine-filter').selectOption(machine);
    await catalog.getByTestId('bw-catalog-language-filter').selectOption(language);
    return catalog;
};
const load = async (page, title, {language, variant} = {}) => {
    const catalog = await activeCatalog(page, language);
    await catalog.getByTestId('bw-catalog-search').fill(title);
    const item = itemNamed(page, catalog, title);
    await item.waitFor();
    const expands = await item.getAttribute('aria-expanded') !== null;
    await item.click();
    if (expands) {
        const choices = catalog.getByTestId('bw-catalog-variant');
        await (variant ? choices.and(page.locator(`[title="${variant}"]`)) : choices).click();
    }
    await catalog.waitFor({state: 'hidden'});
};
const circuit = page => page.locator('[data-bw-circuit-stage-slot]:visible');
async function checkHeaderWires (page, partId, terminals) {
    const canvas = circuit(page).locator('[data-canvas-svg]');
    await canvas.locator(`[data-terminal-dot="${partId}:${terminals[0]}"] circle`).first().waitFor();
    const ends = await canvas.evaluate((svg, {id, pins}) => {
        const endpoint = (wire, side) => typeof wire[side] === 'string' ?
            {part: wire[side], terminal: wire[`${side}Terminal`]} : wire[side];
        return pins.map(pin => {
            const dot = svg.querySelector(`[data-terminal-dot="${id}:${pin}"] circle`);
            const errors = [];
            for (const wire of window.__circuit.wires) {
                for (const side of ['from', 'to']) {
                    const end = endpoint(wire, side);
                    if (end?.part !== id || end.terminal.toLowerCase() !== pin) continue;
                    const path = svg.querySelector(`[data-wire="${wire.id}"] path`);
                    const point = path?.getPointAtLength(side === 'from' ? 0 : path.getTotalLength());
                    errors.push(dot && point ? Math.hypot(point.x - dot.cx.baseVal.value, point.y - dot.cy.baseVal.value) : null);
                }
            }
            return {pin, errors};
        });
    }, {id: partId, pins: terminals});
    for (const {pin, errors} of ends) {
        assert.ok(errors.length && errors.every(distance => distance !== null && distance < 1),
            `${partId}.${pin} wire end(s) miss the rendered header: ${JSON.stringify(errors)}`);
    }
}
const selectRun = async (page, id) => {
    const choices = page.getByTestId('bw-code-primary-run-options');
    if (await choices.inputValue() !== id) await choices.selectOption(id);
    await page.getByTestId(id).filter({visible: true}).first().click();
};
const cases = {
    async pico (page) {
        await chooseMachine(page, 'pico');
        const title = 'Area of a rectangle';
        const picker = await examples(page, title);
        await itemNamed(page, picker, title).waitFor();
        await page.keyboard.press('Escape');
        await selectCodeLanguage(page, '🐍 Py');
        await load(page, title);
        await code(page).getByText(/print\(width \* height\)/).waitFor();
        await page.setViewportSize({width: 820, height: 600});
        const run = page.getByTestId('bw-code-run');
        const bounds = await run.boundingBox();
        assert.ok(bounds && bounds.x + bounds.width <= 820, JSON.stringify(bounds));
        assert.equal(await page.getByTestId('bw-python-options-row').count(), 0);
        await run.click();
        const terminal = dock(page, 'controller').getByTestId('bw-serial-console');
        await terminal.waitFor();
        await page.waitForFunction(() => /^42\s*$/m.test(
            document.querySelector('[data-testid=bw-serial-console]')?.textContent || ''));
    },
    async scratch (page) {
        await page.evaluate(() => window.dispatchEvent(new CustomEvent('bw-settings-change', {
            detail: {key: 'bw-debug-dock', value: 'controller'}
        })));
        await dock(page, 'controller').waitFor();
        await load(page, 'Area of a rectangle');
        await code(page).getByText(/say .*6 \* 7/).waitFor();
        await dock(page, 'controller').waitFor({state: 'hidden'});
        await page.getByTestId('bw-code-primary-run').click();
        await page.waitForFunction(() => {
            const runtime = window.__brickwrightStore?.getState().scratchGui.vm.runtime;
            return runtime?.targets.some(target => target.getCustomState('Scratch.looks')?.text === '42');
        });
    },
    async uno (page) {
        await chooseMachine(page, 'arduino-uno');
        await selectCodeLanguage(page, '🔧 C');
        const face = circuit(page).locator('wokwi-arduino-uno');
        const sim = circuit(page).getByRole('radio', {name: 'Sim mode'});
        const stop = page.getByRole('img', {name: 'Stop', exact: true});
        const observe = async extraLed => {
            await face.waitFor();
            const states = await face.evaluate((boardFace, checkExternal) => new Promise(resolve => {
                const seen = new Set();
                const deadline = performance.now() + 4200;
                let litTransitions = 0;
                let wasLit = false;
                const sample = () => {
                    const led = Boolean(boardFace.led13);
                    if (led && !wasLit) litTransitions++;
                    wasLit = led;
                    const runBoard = window.__brickwrightStore?.getState().scratchGui.vm.runtime.bwRunBoard;
                    const external = checkExternal && runBoard?.ledBrightnessNow('output-led') > 0.02;
                    seen.add(Number(led) + 2 * Number(external));
                    if ((litTransitions >= 2 && seen.has(0) && (!checkExternal || seen.has(2) || seen.has(3))) ||
                        performance.now() > deadline) resolve({seen: [...seen], litTransitions});
                    else requestAnimationFrame(sample);
                };
                sample();
            }), extraLed);
            assert.ok(states.litTransitions >= 2 && states.seen.includes(0),
                JSON.stringify(states));
            if (extraLed) assert.ok(states.seen.some(value => value >= 2), JSON.stringify(states));
            assert.equal(await dock(page, 'controller').count(), 0);
        };
        await load(page, 'Send a two-pulse heartbeat');
        await face.waitFor();
        await sim.click();
        await page.waitForFunction(() => Boolean(window.__brickwrightStore?.getState().scratchGui.vm.runtime.bwRunBoard));
        await observe(false);
        await stop.click();
        await page.waitForFunction(() => document.querySelector('wokwi-arduino-uno')?.led13 === false);
        await load(page, 'A class: two blinkers, no delay()');
        await face.waitFor();
        await page.getByTestId('bw-run-arduino-sketch').filter({visible: true}).first().click();
        await page.waitForFunction(() => Boolean(window.__brickwrightStore?.getState().scratchGui.vm.runtime.bwRunBoard));
        await observe(true);
    },
    async mega (page) {
        await chooseMachine(page, 'arduino-mega');
        await load(page, 'Blink an LED (Arduino Mega)');
        await code(page).getByText(/PIN led1 = D13 OUTPUT/).waitFor();
        await checkHeaderWires(page, 'mega1', ['d13']);
        await page.getByTestId('bw-code-primary-run').click();
        const face = circuit(page).locator('wokwi-arduino-mega');
        const levels = await face.evaluate(boardFace => new Promise(resolve => {
            let on = false;
            let offAfterOn = false;
            let onboard = false;
            const deadline = performance.now() + 7000;
            const sample = () => {
                const brightness = window.__circuit?.board?.ledBrightnessNow('led1') || 0;
                if (brightness > 0.02) on = true;
                else if (on) offAfterOn = true;
                onboard ||= on && boardFace.led13 === true;
                if ((on && offAfterOn && onboard) || performance.now() >= deadline) {
                    resolve({on, offAfterOn, onboard});
                } else requestAnimationFrame(sample);
            };
            sample();
        }));
        assert.deepEqual(levels, {on: true, offAfterOn: true, onboard: true});
    },
    async 'mega-headers' (page) {
        await chooseMachine(page, 'arduino-mega');
        for (const [id, title, pins] of [
            ['mega01-blink', 'Blink an LED (Arduino Mega)', ['d13']],
            ['mega02-adc-print', '16-channel ADC print (Arduino Mega)', ['a9']],
            ['mega03-port-current', '8-LED port walker (Arduino Mega)', Array.from({length: 8}, (_, i) => `d${22 + i}`)]
        ]) {
            await load(page, title);
            await checkHeaderWires(page, 'mega1', pins);
            await page.evaluate(async exampleId => {
                const response = await fetch(`examples/${exampleId}/circuit-flat.json`);
                if (!response.ok) throw new Error(`Flat circuit could not load: ${response.status}`);
                const data = await response.json();
                await new Promise((resolve, reject) => {
                    const timer = setTimeout(() => reject(new Error('Flat circuit did not mount')), 10000);
                    window.dispatchEvent(new CustomEvent('bw-load-firmware-circuit', {detail: {
                        data, onLoaded: () => {clearTimeout(timer); resolve();},
                        onError: error => {clearTimeout(timer); reject(error);}
                    }}));
                });
            }, id);
            await checkHeaderWires(page, 'mega1', pins);
        }
    },
    async reaction (page) {
        await chooseMachine(page, 'arduino-uno');
        await selectCodeLanguage(page, '🔧 C');
        await load(page, 'Wire: find the I2C parts');
        await page.getByTestId('bw-run-arduino-sketch').filter({visible: true}).first().click();
        await dock(page, 'controller').getByText(/0 part\(s\) found/).waitFor();
        await page.getByRole('tab', {name: 'Circuit', exact: true}).click();
        const search = page.getByPlaceholder(/Search \d+ examples/);
        if (!await search.isVisible()) {
            const selectors = page.locator('[data-selectors-toggle][aria-expanded=false]:visible');
            if (await selectors.count()) await selectors.first().click();
            const examplesRail = page.getByRole('button', {name: 'Expand Examples', exact: true}).filter({visible: true});
            if (await examplesRail.count()) await examplesRail.first().click();
        }
        await search.fill('Reaction timer');
        await page.locator('[data-example-list]').getByText('Reaction timer', {exact: true}).click();
        const dialog = page.getByRole('dialog', {name: /Reaction timer/});
        await dialog.getByLabel('Chip').selectOption('stc12c5a60s2');
        await dialog.getByRole('button', {name: 'OK', exact: true}).click();
        await page.waitForFunction(() => window.__bwActiveExample?.id === '25-reaction-timer');
        const sim = page.getByRole('radio', {name: 'Sim mode'}).filter({visible: true});
        await sim.click();
        await page.waitForFunction(() => {
            const runtime = window.__brickwrightStore?.getState().scratchGui.vm.runtime;
            return runtime?.circuitBoard?.ledBrightnessNow('LED_led1') > 0.02;
        });
        assert.equal(await page.getByText(/0 part\(s\) found/).count(), 0);
        const stop = page.getByRole('img', {name: 'Stop', exact: true});
        await stop.click();
        await page.waitForFunction(() => {
            const runtime = window.__brickwrightStore?.getState().scratchGui.vm.runtime;
            return runtime?.circuitBoard?.ledBrightnessNow('LED_led1') < 0.02;
        });
        await page.evaluate(() => window.dispatchEvent(new CustomEvent('bw-settings-change', {
            detail: {key: 'bw-debug-dock', value: 'top'}
        })));
        await page.getByTitle('Build, load and run', {exact: true}).click();
        const pinValues = page.locator('[data-debug-pin-value]:visible');
        await pinValues.first().waitFor();
        assert.ok((await pinValues.allTextContents()).some(value => value === 'on'));
        await stop.click();
        await page.waitForFunction(() => {
            const pins = [...document.querySelectorAll('[data-debug-pin-value]')];
            return pins.every(pin => pin.textContent === '—');
        });
    },
    async esp8266 (page) {
        await chooseMachine(page, 'esp8266');
        await load(page, '8-LED chaser with shift register');
        await code(page).getByText(/GP5 clock GP4 latch GP14/).waitFor();
        await circuit(page).waitFor();
        await circuit(page).locator('[data-selectors-toggle][aria-expanded=false]').waitFor();
        await circuit(page).getByRole('button', {name: 'Expand instruments panel', exact: true}).waitFor();
        const observe = () => page.evaluate(() => {
            const board = window.__circuit?.board;
            return new Promise(resolve => {
                const seen = new Set();
                let next;
                const end = setTimeout(() => {clearInterval(next); resolve([...seen]);}, 6000);
                next = setInterval(() => {
                    const lit = board?.getLeds().filter(id => board.ledBrightnessNow(id) > 0.02);
                    if (lit?.length === 1) seen.add(lit[0]);
                    if (seen.size === 8) {clearTimeout(end); clearInterval(next); resolve([...seen]);}
                }, 12);
            });
        });
        await page.getByTestId('bw-code-primary-run').click();
        assert.equal((await observe()).length, 8, 'Blue Run advances all eight physical LEDs');
        await page.getByRole('img', {name: 'Stop', exact: true}).click();
        await page.getByTitle('Go', {exact: true}).click();
        assert.equal((await observe()).length, 8, 'The green flag starts the same wired program');
        await circuit(page).waitFor();
        assert.equal(await dock(page, 'controller').count(), 0);
    },
    async tiny (page) {
        await chooseMachine(page, 'attiny85');
        await selectCodeLanguage(page, '🔧 C');
        await load(page, 'Dim an LED with Timer0 PWM');
        await code(page).getByText(/OCR0A = 63/).waitFor();
        await circuit(page).waitFor();
        await page.waitForFunction(() => window.__circuit?.board?.getLeds().includes('LED_led1'));
        await page.getByTestId('bw-run-arduino-sketch').filter({visible: true}).first().click();
        await page.waitForFunction(() => {
            const runtime = window.__brickwrightStore?.getState().scratchGui.vm.runtime;
            return runtime.bwRunBoard?.ledBrightnessNow('LED_led1') > 0.02;
        });
        await circuit(page).waitFor();
    },
    async stc (page) {
        await chooseMachine(page, 'stc89c52rc');
        await selectCodeLanguage(page, '🔧 C');
        const choices = page.getByTestId('bw-code-primary-run-options');
        await choices.selectOption('bw-run-direct-c');
        await load(page, 'Classify a temperature reading');
        await code(page).getByText(/Comfortable/).waitFor();
        await selectRun(page, 'bw-run-direct-c');
        await dock(page, 'controller').getByText('Comfortable', {exact: true}).first().waitFor();
    },
    async riscv (page) {
        await chooseMachine(page, 'riscv32');
        await selectCodeLanguage(page, '🔧 C');
        await page.getByTestId('bw-riscv-c-route').selectOption('server');
        await load(page, 'Average decimal readings');
        await selectRun(page, 'bw-debug-c-riscv');
        const ide = page.getByTestId('bw-code-ide').filter({visible: true});
        await ide.locator('button[data-testid=bw-code-ide-step]:enabled').waitFor();
        await ide.getByTestId('bw-code-ide-step').click();
        await ide.getByTestId('bw-code-ide-stop-reason').getByText(/Ln \d+/).waitFor();
        await ide.getByTestId('bw-code-ide-continue').click();
        await dock(page, 'controller').getByTestId('bw-serial-console').getByText('21.75', {exact: false}).first().waitFor();
        await ide.getByTestId('bw-code-ide-state').getByText(/Program exited/).waitFor();
        assert.equal(await ide.getByTestId('bw-code-ide-step').isDisabled(), true);
    },
    async eater (page) {
        await chooseMachine(page, 'eater6502');
        for (const [title, expected] of [
            ['Use a subroutine for a warning light', ['led0']],
            ['Alternate two LEDs', ['led0', 'led1']]
        ]) {
            await load(page, title);
            await circuit(page).waitFor();
            await page.getByTestId('bw-run-pseudocode-eater6502').filter({visible: true}).first().click();
            const lit = await page.evaluate(async () => {
                const state = window.__brickwrightStore.getState().scratchGui.vm.runtime;
                const masks = new Set();
                await new Promise(resolve => {
                    const timer = setInterval(() => {
                        const board = state.bwRunBoard || state.circuitBoard;
                        for (const id of board?.getLeds() || []) if (board.ledBrightnessNow(id) > 0.02) masks.add(id);
                    }, 10);
                    setTimeout(() => {clearInterval(timer); resolve();}, 2500);
                });
                return [...masks].sort();
            });
            assert.deepEqual(lit, expected, title);
        }
    },
    async arduboy (page) {
        await chooseMachine(page, 'arduboy');
        await selectCodeLanguage(page, '🔧 C');
        await load(page, 'Show a greeting');
        await code(page).getByText(/Hello, Arduboy/).waitFor();
        await page.getByTestId('bw-run-arduino-sketch').filter({visible: true}).first().click();
        await page.getByTestId('bw-arduboy-screen').waitFor();
        await page.waitForFunction(() => {
            const screen = document.querySelector('[data-testid=bw-arduboy-screen]');
            const canvas = screen?.matches('canvas') ? screen : screen?.querySelector('canvas');
            const context = canvas?.getContext('2d');
            return context && context.getImageData(0, 0, canvas.width, canvas.height).data.some(
                (value, index) => index % 4 !== 3 && value > 150);
        });
    },
    async calliope (page) {
        await chooseMachine(page, 'kosmos-cp1');
        await load(page, 'Double a number by adding it to itself', {language: 'cp1'});
        await page.getByTestId('bw-code-primary-run').click();
        await page.locator('[data-cp1-widget-slot]').waitFor();
        await chooseMachine(page, 'calliopemini');
        await selectCodeLanguage(page, '🧩 Pseudo');
        await load(page, 'Animate a traffic signal');
        await page.getByTestId('bw-microbit-pseudocode-run').filter({visible: true}).first().click();
        const face = page.getByTestId('bw-ctl-widget-microbit-sim');
        const serial = page.getByTestId('bw-ctl-widget-serial');
        await face.getByTestId('bw-controller-microbit-widget').waitFor();
        await serial.getByTestId('bw-serial-console').waitFor();
        assert.equal(await page.getByTestId('bw-ctl-widget-cp1').count(), 0);
        await page.getByTestId('bw-ctl-mode-edit').click();
        for (const widget of [face, serial]) {
            const start = await widget.evaluate(node => node.style.left);
            await widget.focus();
            await widget.press('ArrowRight');
            assert.ok(parseFloat(await widget.evaluate(node => node.style.left)) > parseFloat(start));
            const width = await widget.evaluate(node => node.offsetWidth);
            await widget.getByRole('button', {name: /Resize/}).press('ArrowRight');
            assert.ok(await widget.evaluate(node => node.offsetWidth) > width);
        }
        assert.equal(await page.getByTestId('bw-ctl-widget-cp1').count(), 0, 'edit mode also excludes the retired trainer');
    },
    async kim1 (page) {
        await selectCodeLanguage(page, '📺 BAS');
        await chooseMachine(page, 'kim1');
        const profile = page.getByTestId('bw-basic-profile');
        await profile.locator('option[value="source:kim1"]:checked').waitFor({state: 'attached'});
        await load(page, 'Count down in steps of two');
        assert.equal(await profile.inputValue(), 'source:kim1');
        await page.getByTestId('bw-basic-run-kim1').filter({visible: true}).first().click();
        const terminal = dock(page, 'controller').getByTestId('bw-serial-console');
        await terminal.waitFor();
        await page.waitForFunction(() => /6\s+4\s+2\s+0/.test(
            document.querySelector('[data-testid=bw-serial-console]')?.textContent || ''));
        await typeIntoEditor(page, 'PRINT 1.25');
        await page.getByTestId('bw-basic-run-kim1').filter({visible: true}).first().click();
        const diagnostic = page.getByTestId('bw-crispbasic-diagnostic');
        await diagnostic.waitFor();
        await diagnostic.getByRole('button', {name: 'Dismiss warning'}).click();
        await diagnostic.waitFor({state: 'hidden'});
    },
    async retro (page) {
        await selectCodeLanguage(page, '📺 BAS');
        const profile = page.getByTestId('bw-basic-profile');
        for (const [machine, id] of [['c64', 'c64-basic'], ['cpc6128', 'crispbasic-cpc'],
            ['cpc6128', 'cpc6128-basic']]) {
            await chooseMachine(page, machine);
            await profile.selectOption(id);
            const option = profile.locator(`option[value="${id}"]:checked`);
            await option.waitFor({state: 'attached'});
            await load(page, 'Write a first message', {variant: `basic-${id}-first-message`});
            await code(page).getByText(/OUT=HELLO/).waitFor();
            assert.equal(await profile.inputValue(), id);
            await page.getByTestId('bw-basic-run').filter({visible: true}).first().click();
            if (id === 'cpc6128-basic') {
                const roms = page.getByTestId('bw-cpc-rom-dialog');
                await roms.waitFor();
                await page.keyboard.press('Escape');
            } else {
                const canvas = dock(page, 'controller').getByTestId('bw-screen-face-canvas');
                await canvas.waitFor();
                const screen = await canvas.elementHandle();
                try {
                    await page.waitForFunction(node => {
                        const pixels = node.getContext('2d').getImageData(0, 0, node.width, node.height).data;
                        return pixels.some((value, index) => index % 4 === 3 && value === 255);
                    }, screen);
                } finally {
                    await screen.dispose();
                }
                await page.getByRole('img', {name: 'Stop', exact: true}).click();
            }
        }
    },
    async cpcAsm (page) {
        const origin = new URL(url).origin;
        await page.route('**/*', route =>
            new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
        await chooseMachine(page, 'cpc6128');
        await selectCodeLanguage(page, '🔩 ASM');
        await load(page, 'Print on the CPC screen');
        const source = code(page);
        await source.filter({hasText: 'CALL &BB5A'}).waitFor();
        const listing = await source.innerText();
        assert.match(listing, /ORG &8000/);
        const title = 'Amstrad CPC 6128 · Z80';
        const canvas = dock(page, 'controller').getByTestId('bw-screen-face-canvas').and(page.getByLabel(title, {exact: true}));
        const editor = page.getByTestId('bw-code-editor');
        const verifyRun = async () => {
            await canvas.waitFor();
            await page.waitForFunction(() => {
                const status = document.querySelector('[data-testid="bw-code-editor"]')?.dataset.codeOperationStatus;
                const visible = document.querySelector('[data-bw-stage-dock="controller"] [data-testid="bw-screen-face-canvas"]');
                if (!visible || !status?.startsWith('Running.')) return false;
                const {width, height} = visible;
                const pixels = visible.getContext('2d').getImageData(0, 0, width, height).data;
                for (let i = 4; i < pixels.length; i += 4) {
                    if (pixels[i + 3] && (pixels[i] !== pixels[0] || pixels[i + 1] !== pixels[1] ||
                        pixels[i + 2] !== pixels[2])) return true;
                }
                return false;
            });
            assert.equal(await source.innerText(), listing);
        };

        await page.getByTestId('bw-asm-assemble').click();
        await verifyRun();
        await page.getByTitle('Stop', {exact: true}).click();
        await canvas.waitFor({state: 'detached'});
        await editor.and(page.locator(':not([data-code-operation-status])')).waitFor();

        await clickGreenFlag(page);
        await verifyRun();
        await chooseMachine(page, 'microbit');
        await canvas.waitFor({state: 'detached'});
        assert.doesNotMatch(await editor.getAttribute('data-code-operation-status') || '', /Starting the machine|^Running\./);
    },
    async profiles (page) {
        await chooseMachine(page, 'generic-8052');
        await selectCodeLanguage(page, '🔧 C');
        const recipe = await examples(page, '');
        await recipe.getByTestId('bw-catalog-item').first().click();
        await recipe.waitFor({state: 'hidden'});
        assert.equal(await page.getByTestId('bw-c-options-row').count(), 0);
        await openCodeActions(page);
        await page.getByText('C options', {exact: true}).click();
        await page.getByTestId('bw-c-profile').locator('option[value=__all_profiles__]').waitFor({state: 'attached'});
        await closeCodeActions(page);
    },
    async 'device-only-gallery' (page) {
        await chooseMachine(page, 'atmega168p');
        const quick = await examples(page, 'micro:bit First Lesson');
        assert.equal(await quick.getByTestId('bw-catalog-item').count(), 0);
        await page.keyboard.press('Escape');
        const robots = await examples(page, 'Obstacle Avoidance');
        assert.equal(await robots.getByTestId('bw-catalog-item').count(), 0);
        await page.keyboard.press('Escape');
        await chooseMachine(page, 'microbit');
        await load(page, 'micro:bit First Lesson');
        await code(page).getByText(/show pattern/).first().waitFor();
    },
    async 'calliope-touch' (page) {
        await chooseMachine(page, 'calliopemini');
        await selectCodeLanguage(page, '🐍 Py');
        await load(page, 'Light a pixel by touching P0');
        await page.getByTestId('bw-code-run').click();
        const sim = page.locator('iframe[src*="microbit-sim"]').first();
        const frame = sim.contentFrame();
        const center = frame.locator('#LEDsOn > *').nth(12);
        const assertCenter = async lit => {
            await center.waitFor({state: 'attached'});
            const iframe = await sim.elementHandle();
            const child = await iframe.contentFrame();
            await child.waitForFunction(expected => {
                const pixel = document.querySelectorAll('#LEDsOn > *')[12];
                if (!pixel) return false;
                const style = getComputedStyle(pixel);
                return (style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0.05) === expected;
            }, lit);
        };
        const touch = value => sim.evaluate((element, level) =>
            element.contentWindow.postMessage({kind: 'set_value', id: 'pin0', value: level}, '*'), value);
        await assertCenter(false);
        await touch(1);
        await assertCenter(true);
        await touch(0);
        await assertCenter(false);
    },
    async 'eater-via-mask' (page) {
        await chooseMachine(page, 'eater6502');
        await selectCodeLanguage(page, '🔧 C');
        await load(page, 'Drive a 6502 VIA port from C');
        await circuit(page).waitFor();
        await page.getByTestId('bw-run-direct-c').filter({visible: true}).first().click();
        await page.waitForFunction(() => {
            const board = window.__circuit?.board;
            return board?.getLeds().filter(id => board.ledBrightnessNow(id) > 0.02).sort().join() === 'led1,led3,led5';
        });
    }
};
for (const name of requested) {
    assert.ok(Object.hasOwn(cases, name), `Unknown example check "${name}". Choose from: ${Object.keys(cases).join(', ')}`);
}
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
let failures = 0;
try {
    for (const [name, run] of Object.entries(cases)) {
        if (requested.length && !requested.includes(name)) continue;
        const page = await browser.newPage({viewport: {width: 1560, height: 960}, locale: 'en-US', serviceWorkers: 'block'});
        page.setDefaultTimeout(18000);
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        page.on('dialog', dialog => dialog.accept());
        await page.addInitScript(() => {
            localStorage.setItem('bw-starter-v1-complete', '1');
            localStorage.setItem('bw-right-pane-hidden', '0');
            Object.defineProperty(navigator, 'serial', {configurable: true, value: undefined});
        });
        try {
            await page.goto(url, {waitUntil: 'domcontentloaded'});
            await openCodeAfterProjectLoad(page);
            await run(page);
            assert.deepEqual(errors, []);
            console.log(`PASS ${name}`);
        } catch (error) {
            failures++;
            console.error(`FAIL ${name}`, error.stack, errors, await page.getByTestId('bw-code-editor')
                .getAttribute('data-code-operation-status', {timeout: 1000}).catch(() => null), await page.evaluate(() => {
                    const state = window.__brickwrightStore?.getState()?.scratchGui?.vm?.runtime;
                    return {
                        dock: [...document.querySelectorAll('[data-bw-stage-dock]')].map(node => node.getAttribute('data-bw-stage-dock')),
                        terminal: document.querySelector('[data-testid=bw-serial-console]')?.textContent?.slice(-250),
                        codeOutput: document.querySelector('[data-testid=bw-code-output]')?.textContent?.slice(-250),
                        runLeds: state?.bwRunBoard?.getLeds().map(id => [id, state.bwRunBoard.ledBrightnessNow(id)]),
                        debug: document.querySelector('[data-testid=bw-code-ide-state]')?.textContent
                    };
                }).catch(() => null));
        } finally {
            await page.close();
        }
    }
} finally {
    await browser.close();
}
process.exitCode = failures ? 1 : 0;
