// SPDX-License-Identifier: BSD-3-Clause
// Serve the production build on loopback and pass its URL as the first argument.
import assert from 'node:assert/strict';
import {chromium} from 'playwright';
import {monitorAudio} from '../packages/crisp-basic/tests/helpers/electron-starter-browser.mjs';
import {selectCodeLanguage, selectCodeMachine} from './lib-code-actions.mjs';
import {liveActivities} from '../overlay/scratch-gui/src/lib/bw-basic/live-electron-activities.js';

const url = new URL(process.argv[2]);
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(url.hostname));
const launch = () => chromium.launch({executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH});
const serial = process.env.BW_ELECTRON_SERIAL === '1';
// The production job exercises the entire INTRO → PIANO → INTRO → BYE
// journey in each language. A local run without a flag still checks every
// activity individually. Even a focused run verifies the complete picker.
const activities = process.argv.includes('--intro-only') ? ['intro'] : liveActivities;

async function check(browser, id, lang) {
    const de = lang === 'de';
    const page = await browser.newPage({viewport: {width: 1650, height: 1050}, locale: 'en-US', serviceWorkers: 'block'});
    const errors = [];
    page.setDefaultTimeout(['island', 'planets'].includes(id) ? 75000 : 30000);
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', dialog => dialog.accept());
    await page.route('**/*', route => {
        if (route.request().method() === 'POST') errors.push(route.request().url());
        return new URL(route.request().url()).origin === url.origin ? route.continue() : route.abort();
    });
    await page.addInitScript(monitorAudio);
    // Observe only text actually painted to the terminal. Never drive the
    // runner directly or substitute a test listing, clock or input source.
    await page.addInitScript(() => {
        localStorage.setItem('bw-starter-v1-complete', '1');
        localStorage.setItem('bw-diagnostic-capture', '1');
        // Observe real square-wave oscillators in the running Web Audio
        // context. Never replace the audio graph or supply synthetic notes.
        window.tones = [];
        window.maxPeak = 0;
        const meter = () => {
            if (window.peak) window.maxPeak = Math.max(window.maxPeak, window.peak());
            if (window.maxPeak <= 0.005) requestAnimationFrame(meter);
        };
        const oscillator = AudioContext.prototype.createOscillator;
        AudioContext.prototype.createOscillator = function (...args) {
            const source = oscillator.apply(this, args);
            const start = source.start;
            const notes = [];
            const set = source.frequency.setValueAtTime;
            source.frequency.setValueAtTime = function (hz, ...rest) {
                notes.push(hz);
                return set.call(this, hz, ...rest);
            };
            source.start = function (...times) {
                const result = start.apply(this, times);
                if (this.type === 'square') {
                    if (!window.tones.length) requestAnimationFrame(meter);
                    window.tones.push(...notes);
                }
                return result;
            };
            return source;
        };
        const proto = CanvasRenderingContext2D.prototype;
        const draw = proto.fillText;
        window.terminal = '';
        proto.fillText = function (text, ...args) {
            if (this.canvas.closest('[data-testid="bw-vdu-terminal"]')) window.terminal += text;
            return draw.call(this, text, ...args);
        };
    });
    const test = name => page.getByTestId('bw-' + name);
    const keys = test('crispbasic-direct-keys');
    const canvas = test('vdu-terminal').locator('canvas');
    const see = (en, german = en) => page.waitForFunction(part => window.terminal.includes(part), de ? german : en);
    const hear = pitch => page.waitForFunction(hz => window.maxPeak > 0.005 && window.tones.some(note => Math.abs(note - hz) < 0.01),
        261.6255653005986 * 2 ** ((pitch - 53) / 48));
    const type = async (...names) => {
        await page.evaluate(() => { window.terminal = ''; });
        for (const name of names) await page.keyboard.press(name);
    };
    try {
        await page.goto(url.href, {waitUntil: 'domcontentloaded'});
        await page.getByRole('tab', {name: 'Code', exact: true}).click();
        // Start on BASIC before selecting a machine to avoid racing the
        // asynchronous pseudocode project conversion during initial load.
        await selectCodeLanguage(page, '📺 BAS');
        await test('basic-profile').waitFor();
        await selectCodeMachine(page, 'z80');
        await test('basic-profile').selectOption('bbc');
        await page.waitForFunction(() => document.querySelector('[data-testid=bw-basic-profile]')?.value === 'bbc');
        const selector = test('crispbasic-electron');
        assert.equal(await selector.locator('optgroup option').count(), 2 * liveActivities.length);
        await selector.selectOption(lang + '-' + id);
        await page.locator('.cm-content').filter({hasText: 'REM BW-LIVE'}).first().waitFor();
        await test('basic-run').click();
        await canvas.waitFor();
        await keys.click();
        if (id === 'intro') {
            await see('WELCOME TO ELECTRON STARTER', 'WILLKOMMEN BEI ELECTRON STARTER');
            await hear(53);
            await type('Space');
            await see('CHOOSE AN ACTIVITY', 'PROGRAMM WÄHLEN');
            await type('3', 'Enter');
            await see('P I A N O');
            await type('a');
            await see('Note C4   Pitch 53', 'Ton C4   Tonhöhe 53');
            await type('q');
            await see('PIANOSide Avisited', 'PIANOSeite Abesucht');
            await type('l', 'Enter');
            await see('PIANOSeite Abesucht', 'PIANOSide Avisited');
            await type('1', '9', 'Enter');
            await see('Programme besucht   1 / 17', 'Activities visited   1 / 17');
            await type('q');
            await see('PROGRAMM WÄHLEN', 'CHOOSE AN ACTIVITY');
            assert.ok(await page.locator('.cm-content').filter({hasText: 'REM BW-INTRO ' + lang}).count());
        } else if (id === 'keyboard') {
            await see('Tab back to menu', 'Tab zum Menü');
            await type('1', 'x', 'a');
            await see('Accuracy 50%', 'Treffer 50%');
            await page.waitForFunction(label => new RegExp(label + ' 1   [1-9][0-9]*s').test(window.terminal),
                de ? 'Fehler' : 'Errors');
            await type('Tab', '9');
            await see('Hits 1   Misses 1', 'Treffer 1   Fehler 1');
            await type('s', 'ArrowRight', 'Enter');
            await see('Hits 1   Misses 1', 'Treffer 1   Fehler 1');
            await type('s');
            await see('Review 12 days', 'Stufe 12 Tage');
        } else if (id === 'solver') {
            await see('1 Long corridor', '1 Langer Gang');
            await type('8', 'n');
            await see('Explored 1   Frontier 4', 'Besucht 1   Offen 4');
            await type('p');
            await see('68 steps.Explored 267   Frontier 2', '68 Schritte.Besucht 267   Offen 2');
        } else if (id === 'clock') {
            await see('Hours (0-23)', 'Stunde (0-23)');
            await type('Enter');
            await see('follow the hands', 'Folge den Zeigern');
            await type('l', '0', '9', '1', '5', 'Enter');
            await see('Correct! Enter next', 'Richtig! Enter weiter');
        } else if (id === 'biorhythms') {
            await see('leap day example', 'Schalttag im Beispiel');
            await type('Enter');
            await see('Day 59', 'Tag 59');
            await see('33d -0.97');
            await type('ArrowRight');
            await see('Day 60', 'Tag 60');
        } else if (id === 'sketch') {
            await see('SKETCH -');
            await type('Enter');
            await see('MARKS 1/512', 'ZÜGE 1/512');
            await type('u');
            await see('MARKS 0/512', 'ZÜGE 0/512');
        } else if (id === 'patterns') {
            await see('PATTERNS');
            await type('1', '2', 's');
            await see('Saved. B to compare', 'Gespeichert. B Tausch');
        } else if (id === 'island') {
            await see('ISLAND');
            await type('2', 'w');
            await see('Dusk', 'Abend');
            await see('Amplitude 48');
        } else if (id === 'planets') {
            await see('PLANETS');
            await type('2');
            await see('Hidden behind', 'Ganz verdeckt');
            await see('Overlap 100%', 'Deckung 100%');
        } else if (id === 'message') {
            await see('MESSAGE -');
            await type('Space', 'l', 'p');
            await see('Position 1/40', 'Stelle 1/40');
            await type('s');
            await see('STOP');
        } else if (id === 'greeter') {
            await see('Visitor book', 'Gästebuch');
            await type('M', 'a', 'y', 'a', 'Enter');
            await see('A new visitor', 'Neuer Gast');
            await type('n', 'M', 'a', 'y', 'a', 'Enter');
            await see('I remember you!', 'Ich kenne dich schon!');
        } else if (id === 'rivergame') {
            await see('RIVERGAME');
            await type(...'c0fcg0c');
            await see('SAFE ACROSS! A shortest solution.', 'GESCHAFFT! Das war der kürzeste Weg.');
        } else if (id === 'piano') {
            await see('P I A N O');
            await type('a');
            await see('Note C4   Pitch 53', 'Ton C4   Tonhöhe 53');
            await hear(53);
            await type('s', '3', 'a', 's');
            await see('Phrase complete!', 'Geschafft!');
        } else if (id === 'bye') {
            await see('END OF THE TAPE', 'BANDENDE');
            await type('l', 's');
            await see('I% = 1 / 3');
            await type('r');
            await see('Loop complete.', 'Schleife beendet.');
            await hear(81);
        } else if (id === 'gomoku') {
            await see('WHO GOES FIRST?', 'WER FÄNGT AN?');
            await type('t', 'd', 'w', 'e');
            await see('That move wins now.', 'Dieser Zug gewinnt sofort.');
            await type('Space');
            await see('You win!', 'Du gewinnst!');
            await hear(140);
        } else if (id === 'dodgems') {
            await see('CIRCUIT COURIER', 'KURIER AUF TOUR');
            await type('j', 'w', 'j');
            await see('SCORE 10', 'PUNKTE 10');
            await type('u');
            await see('SCORE 6  BEST 10', 'PUNKTE 6  REKORD 10');
            await type('p');
            await hear(140);
        } else if (id === 'bugzap') {
            await see('BUGZAP');
            await type('t', '3');
            await see('Hit +170 in 360 ms', 'Treffer +170 in 360 ms');
            await type('Space', 'j', 'j');
            await see('Base 125   Drop +45', 'Basis 125   Fall +45');
            await hear(176);
        } else if (id === 'marslander') {
            await see('MARSLANDER');
            await type('m', 'x', 'x', 'x');
            await see('Crash!', 'Absturz!');
            await type('m', 'r', 'b');
            await see('Flight boundary crossed.', 'Fluggebiet verlassen.');
            await hear(28);
            await type('l');
            await see('MARS / FLIGHT LOG', 'MARS / FLUGBUCH');
        } else if (id === 'turtle') {
            await see('TURTLE');
            await type(...'square', 'Enter');
            await see('Lines 4/512', 'Striche 4/512');
            await type(...'grid', 'Enter');
            await see('GRID   30 x 20');
            await type('f', 'Space', '3', ';', 'r', 'Space', '9', '0', ';', 'f', 'Space', '5', 'Enter');
            await see('On target!', 'Im Ziel!');
            await see('At (6,4) East', 'Bei (6,4) Ost');
        } else throw new Error('Add a browser journey for ' + id);
        assert.deepEqual(await canvas.evaluate(el => [el.width, el.height]), [640, 512]);
        assert.equal(await test('vdu-unsupported').count(), 0);
        await type(...(['turtle', 'intro'].includes(id) ? ['q', 'Enter'] : ['q']));
        await test('basic-run').and(page.locator(':enabled')).waitFor();
        assert.equal(await keys.count(), 0);
        assert.doesNotMatch(await page.evaluate(() => window.terminal), / at line \d+/);
        assert.deepEqual(errors, []);
        console.log('PASS', lang, id, 'in Code');
    } catch (error) {
        const text = await page.evaluate(() => window.terminal.slice(-500));
        const tones = await page.evaluate(() => ({hz: window.tones.slice(-12), peak: window.maxPeak}));
        const warnings = await test('vdu-unsupported').allTextContents();
        const device = await test('device-select').inputValue({timeout: 1000}).catch(() => null);
        const profile = await test('basic-profile').inputValue({timeout: 1000}).catch(() => null);
        throw new Error(JSON.stringify({lang, id, device, profile, errors, text, warnings, tones, message: error.message}), {cause: error});
    } finally {
        await page.close();
    }
}
const failures = [];
async function run(browser, id, lang) {
    try { await check(browser, id, lang); }
    catch (error) {
        console.error(lang, id, error.message);
        failures.push(error);
    }
}

// On memory-constrained hosts release all Chromium and GPU processes
// between activities. Keep the same pages, checks and timeouts.
const shared = serial ? null : await launch();
try {
    for (const id of activities) {
        if (shared) await Promise.all(['en', 'de'].map(lang => run(shared, id, lang)));
        else {
            const browser = await launch();
            try {
                await run(browser, id, 'en');
                await run(browser, id, 'de');
            } finally { await browser.close(); }
        }
    }
} finally {
    await shared?.close();
}
if (failures.length) throw new AggregateError(failures, 'Failed interactive Z80 journeys');
