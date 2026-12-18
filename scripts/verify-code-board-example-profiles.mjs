// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {openCodeInfo, selectCodeLanguage} from './lib-code-actions.mjs';
import {riscvCExamplesFor} from '../overlay/scratch-gui/src/lib/bw-asm/examples.js';
import esp8266C from '../overlay/scratch-gui/src/lib/code-example-esp8266-c.js';
import hardware from '../overlay/scratch-gui/src/lib/code-example-hardware.js';
import stage from '../overlay/scratch-gui/src/lib/code-example-stage.js';
import z80C from '../overlay/scratch-gui/src/lib/code-example-z80-c.js';

const url = process.argv[2];
assert.ok(url, 'Pass the assembled Brickwright URL');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const expectLessons = async (catalog, lessons) => {
    assert.ok(lessons.length > 0, 'The fixture names the profile’s authored lessons');
    assert.ok(await catalog.getByTestId('bw-catalog-item').count() >= 12,
        'Each qualified profile has a full introductory gallery');
    for (const lesson of lessons) {
        const title = lesson.title?.en || lesson.title || lesson.label;
        await catalog.getByTestId('bw-catalog-item').getByText(title, {exact: true}).first().waitFor();
    }
};
const riscvLessons = riscvCExamplesFor('riscv32');
const open = async (target, language) => {
    const page = await browser.newPage({viewport: {width: 1560, height: 960}, locale: 'en-US', serviceWorkers: 'block'});
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-right-pane-hidden', '0');
    });
    page.on('dialog', dialog => dialog.accept());
    await page.goto(url, {waitUntil: 'domcontentloaded'});
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    const machine = page.getByTestId('bw-device-select');
    await machine.selectOption(target);
    await page.waitForFunction(id => document.querySelector('[data-testid=bw-device-select]')?.value === id, target);
    await selectCodeLanguage(page, language);
    return {page, machine};
};

try {
    for (const target of ['microbit', 'calliopemini']) {
        const {page, machine} = await open(target, '🐍 Py');
        const trigger = page.getByTestId('bw-code-examples-trigger');
        await trigger.click();
        const quick = page.getByTestId('bw-code-examples-picker');
        const pulse = quick.getByRole('button', {name: 'Pulse a digital output', exact: true});
        await pulse.waitFor();
        const pythonLessons = hardware.filter(item => item.machine === target && item.language === 'micropython');
        await expectLessons(quick, pythonLessons);
        await pulse.click();
        await page.locator('.cm-content').getByText(/Pulse train done/).waitFor();
        assert.equal(await machine.inputValue(), target);
        assert.equal(await page.locator('[data-code-language-tab=python]').getAttribute('aria-pressed'), 'true');
        if (target === 'microbit') {
            await page.getByTestId('bw-code-run').click();
            await page.getByTestId('bw-microbit-serial').getByText('Pulse train done', {exact: false}).first().waitFor();
            await trigger.click();
            await quick.getByTestId('bw-open-full-example-library').click();
            const full = page.getByRole('dialog', {name: 'Examples library'});
            await full.getByTestId('bw-catalog-machine-filter').selectOption(target);
            await full.getByTestId('bw-catalog-language-filter').selectOption('python');
            await expectLessons(full, pythonLessons);
        }
        await page.close();
    }

    const esp = await open('esp8266', '🔧 C');
    await esp.page.getByTestId('bw-code-primary-run-options').selectOption('bw-run-direct-c');
    await esp.page.getByTestId('bw-code-examples-trigger').click();
    const espExamples = esp.page.getByTestId('bw-code-examples-picker');
    const greeting = espExamples.getByRole('button', {name: 'Send a message on ESP8266 UART0', exact: true});
    await greeting.waitFor();
    await expectLessons(espExamples, esp8266C);
    assert.equal(await espExamples.getByRole('button', {name: 'Average decimal readings', exact: true}).count(), 0);
    // Plus 'Turn on ESP8266 GPIO5 from C' (c-direct-esp8266-gpio5 in
    // code-example-board-gaps.js, 046aa6979), also scoped to the direct C route.
    await espExamples.getByRole('button', {name: 'Turn on ESP8266 GPIO5 from C', exact: true}).waitFor();
    await greeting.click();
    await esp.page.locator('.cm-content').getByText(/Hello from ESP8266!/).waitFor();
    await esp.page.getByTestId('bw-run-direct-c').click();
    await esp.page.locator('[data-bw-stage-dock=controller]').getByText('Hello from ESP8266!', {exact: false}).first()
        .waitFor({timeout: 15000}).catch(async error => {
            const panel = await esp.page.locator('[data-debug-panel]:visible').allTextContents();
            const notes = await esp.page.getByTestId('bw-code-editor').getAttribute('data-code-operation-status');
            throw new Error(JSON.stringify({panel, notes}), {cause: error});
        });
    assert.equal(await esp.machine.inputValue(), 'esp8266');
    await esp.page.close();
    console.log('ESP8266 direct C ran from Examples and printed the expected UART text.');

    const {page, machine} = await open('z80', '🔧 C');
    await page.getByTestId('bw-code-primary-run-options').selectOption('bw-ack-run');
    await page.getByTestId('bw-code-examples-trigger').click();
    const quick = page.getByTestId('bw-code-examples-picker');
    const example = quick.getByRole('button', {name: 'A first message', exact: true});
    await example.waitFor();
    await expectLessons(quick, stage.filter(item => item.machine === 'z80' && item.runProfile === 'bw-ack-run'));
    await example.click();
    assert.equal(await machine.inputValue(), 'z80');
    const run = page.getByTestId('bw-ack-run');
    assert.match(await run.getAttribute('aria-label'), /ACK \(in-app WASM\).*CP\/M/);
    await run.click();
    await page.locator('[data-bw-stage-dock=controller]').getByText('Hello, Brickwright!', {exact: true}).first().waitFor();
    const help = (await openCodeInfo(page)).getByTestId('bw-language-profile-help');
    await help.getByText('What is a language profile?', {exact: true}).click();
    await help.getByText(/ACK C uses ANSI C/).waitFor();
    assert.match(await help.innerText(), /__ACK/);
    await page.close();

    const z80Rom = await open('z80', '🔧 C');
    await z80Rom.page.getByTestId('bw-code-primary-run-options').selectOption('bw-ack-z80bench-run');
    await z80Rom.page.getByTestId('bw-code-examples-trigger').click();
    const romExamples = z80Rom.page.getByTestId('bw-code-examples-picker');
    const gcd = romExamples.getByRole('button', {name: 'Find the greatest common divisor', exact: true});
    await gcd.waitFor();
    await expectLessons(romExamples, z80C.filter(item => item.runProfile === 'bw-ack-z80bench-run'));
    assert.equal(await romExamples.getByRole('button', {name: 'A first message', exact: true}).count(), 0);
    // Plus 'Check a product on the console (ACK C)' (c-ack-z80-z80bench, 046aa6979).
    await romExamples.getByRole('button', {name: 'Check a product on the console (ACK C)', exact: true}).waitFor();
    await gcd.click();
    assert.equal(await z80Rom.machine.inputValue(), 'z80');
    await z80Rom.page.getByTestId('bw-ack-z80bench-run').click();
    await z80Rom.page.getByText('GCD = 6', {exact: false}).first().waitFor();
    await z80Rom.page.close();
    console.log('Both ACK Z80 profiles ran examples with the expected console output.');

    const sdcc = await open('z80', '🔧 C');
    await sdcc.page.getByTestId('bw-code-primary-run-options').selectOption('bw-run-c-z80');
    await sdcc.page.getByTestId('bw-code-examples-trigger').click();
    const sdccExamples = sdcc.page.getByTestId('bw-code-examples-picker');
    // Pick the LED lesson by name: the added lesson below can sort before it.
    const led = sdccExamples.getByRole('button', {name: 'Move a dark position along eight LEDs', exact: true});
    await led.waitFor();
    // Twelve SDCC lessons plus 'Send a Z80 arithmetic result with SDCC'
    // (c-sdcc-z80-port-mask in code-example-board-gaps.js, 046aa6979).
    await sdccExamples.getByRole('button', {name: 'Send a Z80 arithmetic result with SDCC', exact: true}).waitFor();
    await expectLessons(sdccExamples, z80C.filter(item => item.runProfile === 'bw-run-c-z80'));
    assert.equal(await sdccExamples.getByRole('button', {name: 'Find the greatest common divisor', exact: true}).count(), 0);
    await led.click();
    await sdcc.page.waitForFunction(() => window.__circuit?.board?.getParts()?.some(part => part.id === 'led0'));
    assert.equal(await sdcc.machine.inputValue(), 'z80');
    // A wired Z80 run keeps the Circuit pane in place and does not open the
    // debugger (keepCircuitView for wiredZ80Board, #2502 / 44a9e62af,
    // docs/CIRCUIT-WORKFLOWS.md "Run a program on the wired Z80 bench").
    // The proof of the run is the compile and the lit LEDs on that bench.
    const designer = sdcc.page.locator('[data-bw-circuit-stage-slot]');
    await designer.waitFor();
    const compile = sdcc.page.waitForResponse(response => response.request().method() === 'POST' &&
        response.url() === 'https://stc-compiler.vercel.app/compile');
    await sdcc.page.getByTestId('bw-run-c-z80').click();
    const compiled = await compile;
    assert.equal(compiled.request().postDataJSON().target, 'z80');
    assert.ok(compiled.ok(), `Z80 compiler returned HTTP ${compiled.status()}`);
    await sdcc.page.waitForFunction(() => {
        const board = window.__circuit?.board;
        return board && [0, 1, 2, 3].some(index => board.ledBrightnessNow(`led${index}`) > 0.01);
    }).catch(async error => {
        const notice = await sdcc.page.getByTestId('bw-code-editor').getAttribute('data-code-operation-status');
        throw new Error(`The SDCC example did not light its wired LEDs. ${notice || ''}`, {cause: error});
    });
    assert.equal(await designer.isVisible(), true);
    await sdcc.page.close();
    console.log('The twelve SDCC lessons are scoped to that profile and one ran on the Z80 bench.');

    const avr = await open('arduino-uno', '🔧 C');
    await avr.page.getByTestId('bw-code-primary-run-options').selectOption('bw-run-arduino-sketch');
    await avr.page.getByTestId('bw-code-examples-trigger').click();
    const avrExamples = avr.page.getByTestId('bw-code-examples-picker');
    await avrExamples.getByRole('button', {name: 'Hello, Serial', exact: true}).click();
    assert.equal(await avr.machine.inputValue(), 'arduino-uno');
    await avr.page.getByTestId('bw-run-arduino-sketch').click();
    await avr.page.getByText('Hello from an Arduino sketch!', {exact: false}).first().waitFor({timeout: 60000});
    await avr.page.close();
    console.log('Uno ran the sketch selected from the standard Examples menu.');

    const riscv = await open('riscv32', '🔧 C');
    await riscv.page.getByTestId('bw-code-examples-trigger').click();
    const riscvExamples = riscv.page.getByTestId('bw-code-examples-picker');
    const subset = riscvExamples.getByRole('button', {name: 'Hello + loop (subset)', exact: true});
    await subset.waitFor();
    await expectLessons(riscvExamples, riscvLessons.filter(item => item.route === 'browser'));
    // Plus 'Sum an array with shecc' (c-shecc-array-sum, 046aa6979). It names no
    // riscvCompiler, so it is listed on both the browser and the server route.
    const shecc = riscvExamples.getByRole('button', {name: 'Sum an array with shecc', exact: true});
    await shecc.waitFor();
    assert.equal(await riscvExamples.getByRole('button', {name: /Floats & qsort/}).count(), 0);
    await subset.click();
    assert.equal(await riscv.machine.inputValue(), 'riscv32');
    await riscv.page.getByTestId('bw-run-c-riscv').click();
    const riscvSerial = riscv.page.locator('[data-bw-stage-dock=controller]').getByTestId('bw-serial-console');
    // The greeting also appears in the C source. Wait for the guest to finish printing
    // before changing compilers, which retires the previous run.
    await riscvSerial.filter({hasText: /Hello from C on RISC-V!\s+sum\(1\.\.10\) = 55/}).waitFor()
        .catch(async error => {
            const output = await riscvSerial.allTextContents();
            const status = await riscv.page.getByTestId('bw-code-editor').getAttribute('data-code-operation-status');
            throw new Error(JSON.stringify({output, status}), {cause: error});
        });
    const compiler = riscv.page.getByTestId('bw-riscv-c-route');
    // The route stays locked while the run is still starting; a learner can choose it once it is enabled.
    await riscv.page.waitForFunction(() => document.querySelector('[data-testid="bw-riscv-c-route"]')?.disabled === false);
    await compiler.selectOption('server');
    await riscv.page.waitForFunction(() => document.querySelector('[data-testid="bw-riscv-c-route"]')?.value === 'server');
    await riscv.page.getByTestId('bw-code-examples-trigger').click();
    const average = riscvExamples.getByRole('button', {name: 'Average decimal readings', exact: true});
    await average.waitFor();
    await expectLessons(riscvExamples, riscvLessons.filter(item => item.route === 'server'));
    await shecc.waitFor();
    assert.equal(await subset.count(), 0);
    await average.click();
    assert.equal(await compiler.inputValue(), 'server');
    assert.equal(await riscv.machine.inputValue(), 'riscv32');
    const hosted = riscv.page.waitForRequest(req => req.method() === 'POST' &&
        req.url() === 'https://stc-compiler.vercel.app/compile');
    await riscv.page.getByTestId('bw-run-c-riscv').click();
    assert.equal((await hosted).postDataJSON().target, 'riscv32-gcc');
    await riscvSerial.filter({hasText: /\b21\.75\b/}).waitFor();
    await riscv.page.close();
    console.log('micro:bit Python, Z80 C (CP/M and ROM), Uno C++ and RISC-V C ran from the shared Examples menu.');
} finally {
    await browser.close();
}
