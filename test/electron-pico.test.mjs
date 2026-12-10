// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {VduDecoder} from 'bw-board/vdu-decoder.js';
import catalogue from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm.json' with {type: 'json'};
import {loadElectronSource} from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm.js';
import {picoEdition, picoListing, picoTerminalCommands, picoVdu} from '../overlay/scratch-gui/src/lib/bw-basic/electron-pico.js';
import {LivePicoRunner} from '../overlay/scratch-gui/src/lib/bw-basic/live-pico.js';
import {asciiText, starterEditions} from '../scripts/probe-electron-profiles.mjs';

const profiles = [{dialect: 'bbc'}, {dialect: 'bbc', library: 'crispbasic'}];
const assets = new URL('../overlay/scratch-gui/', import.meta.url);
const source = async entry => picoListing(entry, await loadElectronSource(entry, {
    base: assets, fetcher: async url => new Response(await readFile(url))
}));
const decode = output => new VduDecoder().pushAll(Array.from(output, ch => ch.charCodeAt(0)));

test('both PicoBB profiles admit the same 38 editable editions and framed UART services', async () => {
    assert.equal(catalogue.editions.length, 38);
    for (const entry of catalogue.editions) {
        const listing = await source(entry);
        assert.deepEqual(picoEdition(listing), {id: entry.id, language: entry.language});
        const [a, b] = profiles.map(profile => picoTerminalCommands(listing, profile));
        assert.deepEqual(a, b);
        assert.equal(a.at(-1), 'RUN');
        assert.equal(a.at(-3), '65003 SYS "uart_write_blocking",&40034000,bwBuf%,24');
        assert.ok(a.every(line => line.length <= 240 && !/[^ -~]/.test(line)));
        assert.ok(a.some(line => line.includes('PROCbwPico(22,')));
        assert.ok(a.some(line => line.includes('PROCbwPico(19,')));
    }
    const sample = await source(catalogue.editions.find(entry => entry.id === 'piano' && entry.language === 'en'));
    const program = sample + '\n60000 PRINT "SOUND OFF:MOVE 1,2":REM SOUND 1,-2,3,4';
    const commands = picoTerminalCommands(program, profiles[0]);
    assert.ok(commands.includes(program.split('\n').at(-1)));
    assert.ok(commands.includes('25 PROCbwPico(16,0,0,0,0)'));
    assert.throws(() => picoTerminalCommands(program + '\n65001 PRINT 1', profiles[0]), /reserve lines/);
    assert.throws(() => picoTerminalCommands(program + '\n64000 PROCbwPico', profiles[0]), /Reserved/);
    assert.equal(picoEdition('10 PRINT "2 REM BW-PICOBB en intro"'), null);
    assert.equal(picoEdition('2 REM BW-PICOBB en bogus'), null);
    await assert.rejects(loadElectronSource(catalogue.editions[0],
        {base: assets, fetcher: async () => new Response('not a listing')}), /length/);
});

test('the terminal decodes negative coordinates, colour selection and filled plots in order', () => {
    const events = decode(picoVdu(19, 2, 26, 32, 45) + picoVdu(18, 0, 2) +
        picoVdu(8, -3, 70, 17, 21) + picoVdu(10, 400, 500, 7) + picoVdu(14, 500, 600, 20, 11));
    assert.deepEqual(events[0], {type: 'vdu', code: 19, params: [2, 16, 26, 32, 45]});
    assert.deepEqual(events[1], {type: 'gcol', mode: 0, colour: 2});
    assert.deepEqual(events.slice(2).map(({mode, x, y}) => [mode, x, y]), [
        [4, -3, 70], [101, 14, 91], [4, 400, 500], [157, 407, 500],
        [4, 500, 600], [4, 520, 600], [205, 500, 611]
    ]);
});

const skip = !process.env.PICOBB_UF2 && 'Set PICOBB_UF2 to the pinned console image including LittleFS';
const editions = await starterEditions();
let uf2;
if (!skip) {
    const lock = JSON.parse(await readFile(new URL('../scripts/picobb/picobb.lock.json', import.meta.url), 'utf8'));
    uf2 = await readFile(process.env.PICOBB_UF2);
    assert.equal(createHash('sha256').update(uf2).digest('hex'), lock.firmware.flash.sha256);
}

for (const entry of catalogue.editions) {
    test('RP2040 UART graphics, keys and prompt · ' + entry.source, {skip}, async () => {
        globalThis.gc?.();
        const edition = editions.find(e => e.id === entry.id && e.language === entry.language);
        const sounds = [];
        const run = new LivePicoRunner({uf2, profile: profiles[entry.language === 'en' ? 0 : 1],
            onSound: note => sounds.push(note)}).start(await source(entry));
        assert.equal(run.feedKey(13), false);
        const deadline = performance.now() + 60000;
        let started;
        while (!run.done && performance.now() < deadline) {
            run.pump(10);
            if (run.phase === 'running' && !started) started = run.machineMs();
            if (!run.interacted && run.machineMs() - started >= 100) {
                // BYE draws only inside the workshop or after a menu visit.
                const input = entry.id === 'bye' ? 'NLRQ' : edition.input;
                for (const key of input) assert.ok(run.feedKey(key.charCodeAt(0)));
            }
        }
        assert.ok(run.interacted && run.done && run.finished && !run.next, run.output.slice(-200));
        assert.equal(run.feedKey(13), false);
        const events = decode(run.output);
        assert.ok(events.some(e => e.type === 'mode' && [1, 9].includes(e.n)));
        assert.ok(events.some(e => e.type === 'vdu' && e.code === 19));
        assert.ok(events.some(e => ['draw', 'plot'].includes(e.type)));
        const text = events.filter(e => e.type === 'char').map(e => e.char).join('');
        assert.ok(text.includes(asciiText(edition.anchor)), text.slice(-200));
        const notes = sounds.filter(note => note.pitch > 0);
        if (entry.id === 'piano') {
            assert.deepEqual(notes.map(n => [n.pitch, n.amplitude, n.duration]), [[53, -12, 4]]);
            assert.equal(sounds.at(-1).action, 'off');
        }
        if (entry.id === 'bye') assert.deepEqual(notes.map(n => n.pitch), [81, 81, 81]);
        if (entry.id === 'intro') assert.deepEqual(notes.map(n => n.pitch), [53, 69, 81]);
    });
}
