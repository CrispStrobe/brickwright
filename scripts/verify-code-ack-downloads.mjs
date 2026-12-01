// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {ackArtifactExportRoutes, compileAck} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import examples from '../overlay/scratch-gui/src/lib/code-example-ack.js';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const [url, ...filter] = process.argv.slice(2);
assert.ok(url, 'Pass the assembled Brickwright URL');
const languageFilter = process.env.BW_ACK_EXPORT_LANGUAGES?.split(',');
const languages = [
    ['c', '🔧 C', '#include <stdio.h>\nint main(void) { puts("Hello, Brickwright!"); return 0; }\n'],
    ['pascal', 'Pascal', "program greeting(output); begin writeln('Hello, Brickwright!') end."],
    ['modula2', 'Modula-2', 'MODULE Greeting; FROM InOut IMPORT WriteString, WriteLn; BEGIN WriteString("Hello, Brickwright!"); WriteLn END Greeting.'],
    ['ack-basic', 'ACK BAS', '10 PRINT "Hello, Brickwright!"\n20 END\n'],
    ...[['fortran', 'Fortran'], ['occam', 'Occam'], ['algol68', 'Algol 68S']].map(([language, label]) =>
        [language, label, examples.find(example => example.language === language && example.routes.includes('ack:em24')).source])
].filter(([language]) => !languageFilter || languageFilter.includes(language));
const loadCompiler = () => import('../overlay/scratch-gui/static/ack-wasm-cpm/ack.mjs');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
try {
    const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    page.setDefaultTimeout(90000);
    const origin = new URL(url).origin;
    await page.route('**/*', route =>
        new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    await page.goto(url);
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
    let passed = 0;
    for (const [language, label, source] of languages) {
        const routes = ackArtifactExportRoutes(language).filter(route => !filter.length || filter.includes(route.platform));
        if (!routes.length) continue;
        await selectCodeLanguage(page, label);
        await typeIntoEditor(page, source);
        const runOptions = page.getByTestId('bw-code-primary-run-options');
        for (const route of routes) {
            const id = `bw-ack-export-${route.platform}`;
            assert.equal(await runOptions.locator(`option[value="${id}"]`).count(), 0, id);
            await page.getByTestId('bw-code-primary-download-options').selectOption(id);
            const [download] = await Promise.all([page.waitForEvent('download'),
                page.getByTestId('bw-code-primary-download').click()]);
            assert.equal(download.suggestedFilename(), `ack-${route.platform}.${route.format}`);
            const expected = await compileAck(source, route, {loadCompiler});
            assert.deepEqual(await readFile(await download.path()), Buffer.from(expected), `${language}/${route.platform}`);
            assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
            console.log(`${language}/${route.platform} · ${expected.length} bytes`);
            passed++;
        }
    }
    assert.ok(passed);
    console.log(`${passed} ACK downloads matched the packaged compiler at -O1 with remote requests blocked.`);
} finally {
    await browser.close();
}
