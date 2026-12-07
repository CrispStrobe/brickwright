// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {chromium} from 'playwright';
import {ackActionPrefix, ackAvailableRoutes} from '../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import retroExamples from '../overlay/scratch-gui/src/lib/code-example-ack-frontends.js';
import {guestWebMedia} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';
import {selectCodeLanguage} from './lib-code-actions.mjs';
import {typeIntoEditor} from './lib/type-into-editor.mjs';

const [url, mediaDir, ...filter] = process.argv.slice(2);
const galleryHandoff = mediaDir === '--gallery-handoff';
assert.ok(url, 'Pass a Brickwright preview URL, then optionally a FreeDOS/CWSDPMI media directory or --gallery-handoff');
const browser = await chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const targetFilter = new Set((process.env.BW_ACK_VERIFY_TARGETS || '').split(',').map(id => id.trim()).filter(Boolean));
const catalogMode = process.env.BW_ACK_VERIFY_CATALOG === '1';
const catalog = catalogMode ? await import('../overlay/scratch-gui/src/lib/code-example-library.js') : null;
const verifyX87 = process.env.BW_ACK_VERIFY_DOS386_X87 === '1';
const verified = new Set();
// The in-app compiler probe covers the four original frontends on CP/M and DOS 8086.
// Separate probes also cover the Z80 ROM and the user-supplied V7 disk.
const separateProbes = new Set(['cpm', 'msdos86', 'z80bench', 'pdpv7']);
const languages = {c: '🔧 C', pascal: 'Pascal', modula2: 'Modula-2', 'ack-basic': 'ACK BAS',
    fortran: 'Fortran', occam: 'Occam', algol68: 'Algol 68S'};
const source = {
    c: text => `#include <stdio.h>\nint main(void) { puts("${text}"); return 0; }`,
    pascal: text => `program verify(output); begin writeln('${text}') end.`,
    modula2: text => `MODULE Verify; FROM InOut IMPORT WriteString, WriteLn;
BEGIN WriteString('${text}'); WriteLn END Verify.`,
    'ack-basic': text => `10 PRINT "${text}"\n20 END\n`,
    ...Object.fromEntries(retroExamples.filter(example => example.id.endsWith('-linux68k-retro-console-greeting'))
        .map(({language, source: greeting}) => [language, text => language === 'occam' ?
            greeting.replace("'H'; 'E'; 'L'; 'L'; 'O'", Array.from(text, char => `'${char}'`).join('; ')) :
            greeting.replace(/(['"])HELLO\1/, `$1${text}$1`)]))
};
function catalogExample(language, platform, device, runProfile) {
    const candidates = catalog.examplesForCode.filter(example => example.source && example.routes?.includes(`ack:${platform}`) &&
        catalog.matchesCodeExampleScope(example, {machine: device || 'stage', language, runProfile}));
    const samples = [
        ['-check-8052-uart', '8052 UART 42'],
        ['-uart-42', '42'],
        ['-retro-console-greeting', 'HELLO'],
        ['-greeting', 'Hello, Brickwright!'],
        ['-console', `${platform.toUpperCase()} 42`]
    ];
    for (const [suffix, expected] of samples) {
        const example = candidates.find(item => item.id.endsWith(suffix));
        if (example) return {example, expected};
    }
    return null;
}

async function loadCatalogExample(page, example) {
    await page.getByTestId('bw-code-examples-trigger').click();
    const picker = page.getByTestId('bw-code-examples-picker');
    await picker.getByTestId('bw-open-full-example-library').click();
    const library = page.getByRole('dialog', {name: 'Examples library'});
    const title = typeof example.title === 'string' ? example.title : example.title.en;
    await library.getByTestId('bw-catalog-machine-filter').selectOption(example.machine || 'stage');
    await library.getByTestId('bw-catalog-language-filter').selectOption(example.language);
    await library.getByTestId('bw-catalog-search').fill(title);
    const item = library.getByTestId('bw-catalog-item').filter({hasText: title});
    if (await item.getAttribute('aria-expanded') === 'false') {
        await item.click();
        await library.locator(`[data-testid="bw-catalog-variant"][title="${example.id}"]`).click();
    } else {
        assert.equal(await item.getAttribute('title'), example.id);
        await item.click();
    }
    await page.waitForFunction(value => {
        const editor = document.querySelector('[data-testid="bw-code-editor"] .cm-content');
        return editor?.cmTile?.root?.view.state.doc.toString().trim() === value;
    }, example.source.trim());
}

const compactC = text => `#define SCON (*(volatile unsigned char *)0xFF98)
#define SBUF (*(volatile unsigned char *)0xFF99)
static void send(unsigned char b) { while (!(SCON & 2)) {} SCON &= 253; SBUF=b; }
int main(void) {
    unsigned char i;
    for (i=0; i<${text.length}; i++) send("${text}"[i]);
    send(10);
    return 0;
}`;

const verify = async ([language, label]) => {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1650, height: 1050}, serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    if (mediaDir) {
        for (const [file, hash] of [['freedos-1200.img', guestWebMedia.freedos14.sha256], ['cwsdpmi.zip', guestWebMedia.cwsdpmi.sha256]]) {
            await page.route(candidate => candidate.protocol === 'https:' && candidate.pathname.endsWith('/' + file),
                route => route.fulfill({path: `${mediaDir}/${file}`, headers: {
                    'access-control-allow-origin': '*', 'content-type': 'application/octet-stream', 'x-asset-sha256': hash
                }}));
        }
    }
    const compilerRequests = [];
    page.on('request', request => {
        if (request.method() === 'POST' && new URL(request.url()).pathname === '/compile') compilerRequests.push(request.url());
    });
    page.on('dialog', dialog => dialog.accept());
    let last = {};
    try {
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        await selectCodeLanguage(page, label);
        const machine = page.getByTestId('bw-device-select');
        const usesRetroExample = retroExamples.some(example =>
            example.language === language && example.id.endsWith('-retro-console-greeting'));
        const newRoutes = ackAvailableRoutes(language).filter(route => (catalogMode || usesRetroExample || !separateProbes.has(route.platform)) &&
            (!targetFilter.size || targetFilter.has(route.platform)));
        let checkedEmptyEditor = false;
        for (const route of newRoutes) {
            const compact = route.flashBytes && route.flashBytes <= 8192;
            const compactPascal = compact && language === 'pascal';
            const devices = route.requiresMachine ? [route.device] : [...new Set(['', route.device ?? ''])];
            for (const device of devices) {
                last = {language, target: route.platform, device};
                if (await machine.inputValue() !== device) {
                    await machine.selectOption(device);
                    await page.waitForFunction(value =>
                        document.querySelector('[data-testid="bw-device-select"]')?.value === value, device);
                    if (!compactPascal) await selectCodeLanguage(page, label);
                }
                const testId = `${ackActionPrefix(route, device)}-run`;
                const exampleCase = catalogMode ? catalogExample(language, route.platform, device, testId) : null;
                if (catalogMode && !exampleCase) {
                    console.log(JSON.stringify({...last, skipped: 'No catalog example with a registered output assertion'}));
                    continue;
                }
                const marker = exampleCase?.expected || `ACK ${route.platform} ${device ? 'machine' : 'app'}`;
                // A compact Pascal part loads its greeting lesson from the gallery.
                const galleryPascal = !exampleCase && compactPascal;
                const text = galleryPascal ? 'Hello, Brickwright!' : marker;
                const code = exampleCase?.example.source || (compact && language === 'c' ? compactC(text) : source[language](text));
                if (galleryPascal) {
                    const profile = page.getByTestId('bw-pascal-profile');
                    await profile.selectOption(testId);
                    const lessonId = `pascal-ack-${device || 'in-app'}-${route.platform}-greeting`;
                    await page.getByTestId('bw-code-examples-trigger').click();
                    const gallery = page.getByTestId('bw-code-examples-picker');
                    await gallery.getByTestId('bw-catalog-search').fill(lessonId);
                    await gallery.getByTitle(lessonId, {exact: true}).click();
                    await page.waitForFunction(() => document.querySelector('.cm-content')?.textContent
                        .includes("writeln('Hello, Brickwright!')"));
                    assert.equal(await machine.inputValue(), device);
                    assert.equal(await profile.inputValue(), testId);
                    const priorGreeting = page.getByTestId('bw-serial-console').filter({hasText: text});
                    assert.equal(await priorGreeting.count(), 0, 'loading the example clears any previous greeting');
                }
                const runOptions = page.getByTestId('bw-code-primary-run-options');
                if (exampleCase) {
                    await loadCatalogExample(page, exampleCase.example);
                    assert.equal(await machine.inputValue(), device);
                    assert.equal(await runOptions.inputValue(), testId);
                } else {
                    // An ACK Run profile can be chosen before any source is entered.
                    if (!device && !checkedEmptyEditor && !galleryPascal) {
                        await typeIntoEditor(page, '');
                        await runOptions.selectOption(testId);
                        await page.locator(`[data-testid="${testId}"]:disabled`).waitFor();
                        checkedEmptyEditor = true;
                    }
                    if (!galleryPascal) await typeIntoEditor(page, code);
                    if (await runOptions.count()) await runOptions.selectOption(testId);
                }
                const requestsBefore = compilerRequests.length;
                // Require a new guest before accepting any bytes from the old VGA buffer.
                const start = async () => {
                    await page.evaluate(() => { window.__ackPriorBench = window.__benchTarget; });
                    await page.getByTestId(testId).click();
                };
                const waitForVga = expected => page.waitForFunction(value => {
                    const target = window.__benchTarget;
                    if (!target || target === window.__ackPriorBench) return false;
                    const bytes = target.readMem('mem', 0xb8000, 4000);
                    return bytes && String.fromCharCode(...bytes.filter((_, offset) => offset % 2 === 0)).includes(value);
                }, expected, {timeout: 240000, polling: 200});
                await start();
                if (route.guest) {
                    await waitForVga(text);
                    if (verifyX87 && language === 'c' && route.platform === 'msdos386') {
                        await typeIntoEditor(page, '#include <stdio.h>\nvolatile double val = 1.5;\n' +
                            'int main(void) { volatile double sum = val + 2.25;\n' +
                            'puts(sum == 3.75 ? "FLOAT RAN" : "FLOAT CORRUPTED"); return 0; }\n');
                        await start();
                        await page.waitForFunction(() => {
                            const target = window.__benchTarget;
                            const status = document.querySelector('[data-testid="bw-code-editor"]')
                                ?.getAttribute('data-code-operation-status');
                            return target && target !== window.__ackPriorBench && status?.includes('no x87 floating-point coprocessor');
                        }, null, {timeout: 240000, polling: 200});
                        const output = await page.evaluate(() => String.fromCharCode(...window.__benchTarget
                            .readMem('mem', 0xb8000, 4000).filter((_, offset) => offset % 2 === 0)));
                        assert.doesNotMatch(output, /FLOAT (RAN|CORRUPTED)/);
                        await typeIntoEditor(page, code);
                        await start();
                        await waitForVga(text);
                        console.log(JSON.stringify({...last, x87Guard: true, integerRestart: true}));
                    }
                } else {
                    // gate-shapes-allow (EVENT-AS-STATE): each run prints its own text, so only this run's output can satisfy the wait.
                    await page.getByTestId('bw-serial-console').filter({hasText: text}).first().waitFor();
                    if (compactPascal) {
                        await page.getByRole('img', {name: 'Stop', exact: true}).click();
                        const rerun = marker + ' flag';
                        await typeIntoEditor(page, source[language](rerun));
                        await page.getByTitle('Go', {exact: true}).click();
                        const latestOutput = page.getByTestId('bw-serial-console').filter({hasText: rerun}).first();
                        // gate-shapes-allow (EVENT-AS-STATE): the edited marker is unique to this green-flag run.
                        await latestOutput.waitFor();
                        const output = (await latestOutput.innerText()).split(rerun);
                        assert.equal(output.length, 2, 'the edited program prints once');
                        assert.ok(!output.join('').includes(text), 'the previous run output was cleared');
                        console.log(JSON.stringify({...last, greenFlag: true}));
                    }
                }
                assert.equal(compilerRequests.length, requestsBefore);
                assert.equal(await machine.inputValue(), device);
                verified.add(route.platform);
                console.log(JSON.stringify({...last, ...(exampleCase && {example: exampleCase.example.id, output: text})}));
            }
        }
    } catch (error) {
        console.error(last, await page.locator('[data-testid="bw-machine-console"], [data-testid="bw-code-about"]').allTextContents());
        throw error;
    } finally { await page.close(); }
};

// Use one page so a previous language's preferences and Controller session
// are still present at each handoff.
async function verifyGalleryHandoff () {
    const page = await browser.newPage({locale: 'en-US', viewport: {width: 1280, height: 800}, serviceWorkers: 'block'});
    page.setDefaultTimeout(45000);
    await page.addInitScript(() => localStorage.setItem('bw-starter-v1-complete', '1'));
    const dialogs = [];
    page.on('dialog', async dialog => {
        dialogs.push(dialog.message());
        await dialog.dismiss();
    });
    const profile = 'bw-ack-in-app-linux68000-run';
    const options = page.getByTestId('bw-code-primary-run-options');
    const picker = page.getByTestId('bw-code-examples-picker');
    const output = page.getByTestId('bw-serial-console')
        .and(page.getByLabel('Linux Motorola 68000 console', {exact: true}));
    try {
        await page.goto(url, {waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        for (const [language, lessonId, title, expected] of [
            ['c', 'greeting', 'A first message', 'Hello, Brickwright!'],
            ['pascal', 'rectangle-area', 'Area of a rectangle', '42'],
            ['modula2', 'count-up', 'Count from one to five', '1\n2\n3\n4\n5']
        ]) {
            await selectCodeLanguage(page, languages[language]);
            await typeIntoEditor(page, '');
            await options.selectOption(profile);
            assert.equal(await options.inputValue(), profile);
            assert.equal(await page.getByTestId(profile).isDisabled(), true, 'empty source cannot run');
            await page.getByTestId('bw-code-examples-trigger').click();
            await picker.getByRole('button', {name: title, exact: true})
                .and(picker.getByTitle(`${language}-ack-in-app-linux68000-${lessonId}`, {exact: true})).click();
            await picker.waitFor({state: 'hidden'});
            assert.equal(await options.inputValue(), profile);
            assert.equal(await page.getByTestId('bw-device-select').inputValue(), '');
            const greenFlag = language === 'modula2';
            const run = greenFlag ? page.getByTitle('Go', {exact: true}).first() : page.getByTestId(profile);
            await run.click();
            // gate-shapes-allow (EVENT-AS-STATE): each example has unique console text, so a previous run cannot satisfy this wait.
            await output.filter({hasText: expected.replaceAll('\n', ' ')}).waitFor();
            assert.equal((await output.innerText()).trim().split(/\r?\n/).map(line => line.trim()).join('\n'), expected);
            assert.equal(await options.inputValue(), profile);
            assert.deepEqual(dialogs, []);
            await page.getByTestId('bw-code-primary-download-options').selectOption('ack-in-app-linux68000-download');
            const [download] = await Promise.all([page.waitForEvent('download'),
                page.getByTestId('bw-code-primary-download').click()]);
            assert.equal(download.suggestedFilename(), 'ack-linux68000.elf');
            const elf = await readFile(await download.path());
            assert.deepEqual([...elf.subarray(0, 7)], [0x7f, 0x45, 0x4c, 0x46, 1, 2, 1]);
            assert.equal(elf.readUInt16BE(18), 4, 'Motorola 68K ELF machine');
            console.log(JSON.stringify({language, lesson: lessonId, profile, greenFlag, output: expected,
                downloadedElfBytes: elf.length}));
        }
    } finally { await page.close(); }
}

try {
    if (galleryHandoff) {
        await verifyGalleryHandoff();
    } else {
        const entries = Object.entries(languages).filter(([id]) => !filter.length || filter.includes(id));
        assert.ok(entries.length, 'Pass valid language IDs');
        for (const entry of entries) await verify(entry);
        assert.ok(verified.size, 'No ACK targets were exercised');
        for (const target of targetFilter) assert.ok(verified.has(target), `ACK target was not exercised: ${target}`);
    }
} finally { await browser.close(); }
