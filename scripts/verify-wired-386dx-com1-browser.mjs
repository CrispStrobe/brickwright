// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {chromium} from 'playwright';

const url = process.argv[2];
assert.ok(url, 'Pass the URL of the built Brickwright application.');
const browser = await chromium.launch({
    headless: true,
    ...(process.platform === 'linux' ? {args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']} : {}),
    executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH
});
try {
    const page = await browser.newPage({viewport: {width: 1600, height: 1000}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(30000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const manifestResponse = await page.request.get(new URL('brickwright-build.json', url).href);
    assert.ok(manifestResponse.ok(), 'Could not read the app build manifest.');
    const {schema, product, commit} = await manifestResponse.json();
    assert.equal(schema, 2);
    assert.equal(product, 'Brickwright');
    if (process.env.GITHUB_SHA) assert.equal(commit, process.env.GITHUB_SHA.slice(0, 7));

    await page.goto(url, {waitUntil: 'domcontentloaded'});
    const library = page.getByTestId('bw-machine-manager');
    const paths = library.getByTestId('bw-mm-path-i80386');
    const bios = library.getByTestId('bw-mm-at-bios-run');
    const memory = library.getByTestId('bw-mm-wired-386dx-open');
    const com1 = library.getByTestId('bw-mm-wired-386dx-com1-open');
    async function openMachines () {
        await page.getByTestId('bw-file-menu-trigger').click();
        await page.getByRole('menuitem', {name: 'Machines…', exact: true}).click();
        await library.getByRole('combobox', {name: 'Machine type'}).selectOption('i80386');
    }

    await openMachines();
    await paths.selectOption('functional');
    await bios.waitFor();
    assert.equal(await com1.count(), 0);
    await paths.selectOption('circuit');
    await memory.waitFor();
    await com1.waitFor();
    assert.equal(await bios.count(), 0);
    await com1.click();
    await library.waitFor({state: 'hidden'});

    const circuitStatus = page.locator('[data-wired-386dx-status]:visible');
    const run = circuitStatus.getByRole('button', {name: 'Run', exact: true});
    const stop = circuitStatus.getByRole('button', {name: 'Stop', exact: true});
    const controller = page.locator('[data-bw-stage-dock="controller"]');
    const terminal = controller.getByRole('region', {name: 'Intel386 DX COM1', exact: true});
    const input = terminal.getByTestId('bw-serial-input');
    const output = terminal.getByTestId('bw-serial-console');
    const send = async line => {
        await input.fill(line);
        await terminal.getByTestId('bw-serial-send').click();
    };
    const waitForEcho = async text => {
        await page.waitForFunction(expected => {
            const pane = document.querySelector('[data-bw-stage-dock="controller"]');
            return pane?.querySelector('[data-testid="bw-serial-console"]')?.textContent === expected;
        }, text);
    };

    await terminal.waitFor();
    await run.click();
    await stop.waitFor();
    await send('Grüße vom COM1');
    await waitForEcho('Grüße vom COM1\n');

    await terminal.getByTestId('bw-machine-fullscreen').click();
    await terminal.getByRole('button', {name: 'Exit full screen', exact: true}).waitFor();
    await send('COM1 full screen');
    await waitForEcho('Grüße vom COM1\nCOM1 full screen\n');
    await terminal.getByRole('button', {name: 'Exit full screen', exact: true}).click();

    await stop.click();
    await run.waitFor();
    await send('must stay in input after Stop');
    await terminal.getByText('The console could not send that line. Try again.', {exact: true}).waitFor();
    assert.equal(await input.inputValue(), 'must stay in input after Stop');
    assert.equal(await output.textContent(), 'Grüße vom COM1\nCOM1 full screen\n');
    console.log('The wired COM1 lesson echoes UTF-8 in Controller, stays live in full screen, and rejects input after Stop.');

    const cut = await page.evaluate(() => {
        const circuit = window.__circuit;
        const link = circuit?.wires.find(wire => wire.to.part === 'com1' && wire.to.terminal === 'd0');
        const removed = link && circuit.removeWire(link.id);
        return removed ? {part: link.to.part, terminal: link.to.terminal} : null;
    });
    assert.deepEqual(cut, {part: 'com1', terminal: 'd0'});
    await run.click();
    await stop.waitFor();
    await send('must not cross the cut wire');
    await circuitStatus.getByRole('alert').filter({hasText: /FLOATING: com1\.d0/}).waitFor();
    assert.doesNotMatch(await output.textContent(), /must not cross the cut wire/);

    await openMachines();
    await paths.selectOption('circuit');
    await memory.click();
    await library.waitFor({state: 'hidden'});
    await terminal.waitFor({state: 'hidden'});
    await run.click();
    await circuitStatus.getByRole('status').filter({hasText: 'POST 0x5A'}).waitFor();
    console.log('A disconnected COM1 wire faults, and replacing the circuit removes its terminal and preserves the POST lesson.');

    if (process.argv.includes('--irq')) {
        await openMachines();
        const irq = library.getByTestId('bw-mm-wired-386dx-irq-open');
        await paths.selectOption('functional');
        assert.equal(await irq.count(), 0);
        await paths.selectOption('circuit');
        await irq.click();
        await library.waitFor({state: 'hidden'});
        await run.click();
        const completed = circuitStatus.getByRole('status').filter({hasText: /POST 0x86.*Vector 0x08/});
        await completed.waitFor();
        const cut = await page.evaluate(() => {
            const circuit = window.__circuit;
            const wire = circuit?.wires.find(link => link.to.part === 'pic' && link.to.terminal === 'inta_n');
            return Boolean(wire && circuit.removeWire(wire.id));
        });
        assert.equal(cut, true);
        await run.click();
        await circuitStatus.getByRole('alert').filter({hasText: /FLOATING: pic\.inta_n/}).waitFor();
        console.log('The wired timer invokes vector 8, returns to POST 0x86, and faults with INTA# disconnected.');
    }
    assert.deepEqual(errors, [], 'Unexpected browser errors');
} finally {
    await browser.close();
}
