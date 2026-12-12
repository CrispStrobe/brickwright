// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {cpcCapacityTape} from './helpers/electron-capacity.mjs';
import {capacityEdit} from './helpers/electron-capacity-edits.mjs';
import {tapeProjects, tapeExport, tapeImport} from '../overlay/scratch-gui/src/lib/bw-basic/electron-tape.js';
import {VduDecoder} from 'bw-board/vdu-decoder.js';
import * as api from '../packages/crisp-basic/examples/electron-starter/web/learning.mjs';
import {createCrispBasicPackage} from '../scripts/package-crispbasic.mjs';
import {picoCatalogue} from '../scripts/package-electron-pico.mjs';
import {openLearnerBook} from '../overlay/scratch-gui/src/lib/bw-basic/z80-work.js';
import {picoFiles} from '../overlay/scratch-gui/src/lib/bw-basic/pico-files.js';
import {decodeBbcNumber} from '../overlay/scratch-gui/src/lib/bw-basic/z80-projects.js';
import {exportPreview, importPreview} from '../overlay/scratch-gui/src/lib/bw-basic/electron-archive.js';
import picoSources from '../overlay/scratch-gui/src/lib/bw-basic/electron-pico.json' with {type: 'json'};
import catalogue from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm.json' with {type: 'json'};
import {loadElectronSource} from '../overlay/scratch-gui/src/lib/bw-basic/electron-wasm.js';
import {picoEdition, picoListing, picoTerminalCommands, picoVdu} from '../overlay/scratch-gui/src/lib/bw-basic/electron-pico.js';
import {LivePicoRunner} from '../overlay/scratch-gui/src/lib/bw-basic/live-pico.js';
import {asciiText, starterEditions} from '../scripts/probe-electron-profiles.mjs';

const profiles = [{dialect: 'bbc'}, {dialect: 'bbc', library: 'crispbasic'}];
const {files, manifest} = await createCrispBasicPackage(undefined, {bundled: true});
const assets = new URL('../overlay/scratch-gui/', import.meta.url);
const source = async entry => picoListing(entry, await loadElectronSource(entry, {
    base: assets, picoSources, fetcher: async url => new Response(url.href.startsWith(assets.href + 'static/crispbasic/') ?
        files.get('electron-pico/' + entry.source) : await readFile(url))
}));
const decode = output => new VduDecoder().pushAll(Array.from(output, ch => ch.charCodeAt(0)));

test('both PicoBB profiles admit the same 38 editable editions and framed UART services', async () => {
    assert.equal(catalogue.editions.length, 38);
    assert.deepEqual(picoSources, picoCatalogue(manifest));
    assert.equal(Object.keys(picoSources).length, 24);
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
    const literal = '60000 PRINT "SOUND OFF:MOVE 1,2":REM SOUND 1,-2,3,4';
    const program = sample + '\n' + literal;
    const commands = picoTerminalCommands(program, profiles[0]);
    assert.ok(commands.includes(literal));
    assert.ok(commands.includes('6 A%=FALSE'));
    assert.ok(commands.some(line => line.endsWith('PROCbwPico(16,0,0,0,0)')));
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

const learner = (id, book = openLearnerBook(() => null, api)) => ({
    id, slot: '1', book, api, current: () => true, remember: id === 'greeter', today: new Date(2026, 11, 10)
});

test('PicoBB accepts bounded, ordered file traffic only and rejects stale or incomplete saves', () => {
    const lesson = learner('piano');
    const link = picoFiles(lesson);
    assert.throws(() => link.request(40, 2, 0, 4), /request/);
    assert.throws(() => link.request(41, 1, 505), /request/);
    assert.throws(() => link.finish(), /Incomplete/);
    link.request(42);
    for (const [index, length] of [[2, 1], [0, -1], [1, 0], [1, 32769]]) {
        assert.throws(() => link.request(41, index, length), /request/);
    }
    link.request(41, 1, 2);
    assert.equal(link.consume(255), true);
    assert.throws(() => link.finish(), /Incomplete/);
    assert.equal(link.consume(27), true);
    assert.equal(link.consume(65), false);
    assert.throws(() => link.request(41, 1, 2), /request/);
    assert.throws(() => link.finish(), /Incomplete/);
    assert.equal(lesson.book.read('piano', '1'), null);

    const work = learner('rivergame');
    let current = true;
    const stale = picoFiles({...work, current: () => current});
    assert.throws(() => stale.request(42), /request/);
    assert.throws(() => stale.request(40, 0, 1, 3), /request/);
    assert.equal(stale.percent, 0);
    assert.equal(stale.request(40, 0, 0, 4), 'AAAE');
    assert.equal(stale.percent, 100);
    stale.request(42);
    stale.request(41, 0, 40);
    for (let i = 0; i < 40; i++) stale.consume(0);
    current = false;
    stale.finish();
    assert.equal(work.book.progress.read(work.id, work.slot), undefined);
    assert.throws(() => picoFiles({...work, current: () => false}), /changed/);
});

test('GREETER only requests consented data and never puts names or replies in a listing', async () => {
    const work = learner('greeter');
    const listing = await source(catalogue.editions.find(e => e.id === 'greeter'));
    const regular = picoTerminalCommands(listing, profiles[0]);
    assert.ok(regular.includes('6 A%=FALSE'));
    assert.ok(!regular.some(line => line.includes('PROCbwReceive')));
    const guest = picoFiles({...work, remember: false});
    assert.ok(!guest.commands.some(line => line.includes('remember.in')));
    const authorized = picoFiles(work);
    assert.ok(authorized.commands.some(line => line.includes('remember.in')));
    assert.ok(!authorized.commands.some(line => line.includes('project.in')));
    assert.throws(() => picoTerminalCommands(listing.replace('6 A%=FALSE', '6 A%=TRUE'), profiles[0], null, guest),
        /learner entry/);
});

const journeys = {
    piano: ['asQ', ' d+Q'],
    sketch: ['D\rUQ', 'YQ'],
    solver: ['2DW \rPAINT X;R 90;F 2\rRULE RFLB\rQ\r', 'Z\rQ\r'],
    turtle: ['F 0.75\rF 4\rGRID\rPAINT X; F 3\rINK 3; R 90; F 5\rQ\r', 'Z\rFREE\rZ\rQ\r'],
    greeter: ['Jane\rTHello "Q":END\rQ', 'Jane\rQ'],
    keyboard: ['1xa\t9Q', '1xa\t9Q'],
    rivergame: ['C0FCG0CQ', 'C0FCG0CQ'],
    dodgems: ['JTN9Q', 'TQ'],
    patterns: ['00S12  Q', 'BQ'],
    bugzap: [' RQ', ' RQ'],
    marslander: ['B', 'B'],
    gomoku: ['TH Q', 'TH Q']
};

async function visit (work, language, keys) {
    globalThis.gc?.();
    const {id} = work;
    const entry = catalogue.editions.find(e => e.id === id && e.language === language);
    const profile = profiles[language === 'en' ? 0 : 1];
    const run = new LivePicoRunner({uf2, profile}).start(await source(entry), {learner: work});
    // The pinned image places its 128 KiB volume at flash + 0x50000.
    const volume = run.adapter.rp2040.flash.subarray(0x50000, 0x70000);
    const before = volume.slice();
    assert.ok(run.commands.includes('6 A%=TRUE'));
    assert.ok(!run.commands.some(line => /Jane|Hello "Q":END/.test(line)));
    const deadline = performance.now() + 90000;
    let quit = false;
    while (!run.done && performance.now() < deadline) {
        const result = run.pump(10);
        if (result.phase === 'restoring') assert.equal(run.feedKey(81), false);
        if (!run.interacted && result.phase === 'running') {
            for (const key of keys) assert.ok(run.feedKey(key.charCodeAt(0)));
        }
        if (id === 'marslander' && !quit && run.output.includes(language === 'en' ?
            'Flight boundary crossed.' : 'Fluggebiet verlassen.')) {
            assert.ok(run.feedKey(81));
            quit = true;
        }
    }
    assert.ok(run.interacted && run.done && run.finished && !run.next, run.output.slice(-200));
    assert.ok(volume.some((byte, index) => byte !== before[index]), 'PicoBB wrote the emulated LittleFS volume');
}

// Two fresh copies of the UF2, two independent stores, opposite languages
// and different profile adapters. Only the classroom JSON crosses the gap.
for (const [id, [english, german]] of Object.entries(journeys)) {
    test('LittleFS and learner transfer · ' + id, {skip}, async () => {
        const first = learner(id);
        await visit(first, 'en', english);
        const plan = exportPreview(first);
        const choices = plan.rows.map(row => row.name);
        assert.ok(choices.includes(id));
        const second = {...learner(id), slot: '3'};
        importPreview(second, plan.encode(choices)).apply(choices);
        await visit(second, 'de', german);
        const data = second.book.read(id, '3');
        const score = second.book.progress.read(id, '3');
        assert.equal(second.book.results(id, '1'), null);
        if (id === 'piano') {
            assert.deepEqual(data['pianoScore%'], [321, 323, 320, 325]);
            assert.equal(data['pianoTempo%'], 160);
        }
        if (id === 'sketch') assert.equal(data['sketchCount%'], 2);
        if (id === 'solver') {
            assert.equal(data['walkSteps%'], 1);
            assert.equal(data['robotRule$'], 'RFLB');
            assert.equal(data['maze%'][2], 1029);
            assert.equal(data['memory%'][23], 89 * 8192);
        }
        if (id === 'turtle') {
            assert.equal(decodeBbcNumber(data.turtleX), 640.75);
            assert.equal(data['otherLines%'], 1);
        }
        if (id === 'greeter') {
            assert.deepEqual(score.slice(0, 3), [2, 1, 1]);
            assert.equal(data['visits%'][0], 2);
            assert.equal(data['phrase$'][0], 'Hello "Q":END');
        }
        if (id === 'keyboard') {
            assert.deepEqual(score.slice(1, 3), [2, 2]);
            assert.equal(score.length, 582);
            assert.deepEqual(second.book.progress.days('3')[0].slice(1, 3), [2, 2]);
        }
        if (id === 'rivergame') assert.deepEqual(score.slice(0, 3), [2, 2, 14]);
        if (id === 'dodgems') assert.deepEqual(data, {'rings%': 0, 'best%': 6, 'otherBest%': 1, 'speed%': 9});
        if (id === 'patterns') {
            assert.equal(data['livePair%'], 1);
            assert.equal(data['liveBookmark%'], 13);
            assert.equal(data.patternPhase, first.book.read(id, '1').savedPhase);
        }
        if (id === 'bugzap') assert.deepEqual(data['tryRun%'], [1, 3]);
        if (id === 'marslander') assert.deepEqual(data['flightReason%'], [2, 2]);
        if (id === 'gomoku') assert.equal(data['completed%'], 1);
    });
}

// Start with the two CPC edits and continue in both profiles. Each hop
// actually restores and saves a new LittleFS volume over the emulated UART.
for (const id of tapeProjects) {
    test('Full tape · PicoBB → German CrispBASIC PicoBB · ' + id, {skip}, async () => {
        let bytes = await cpcCapacityTape(id);
        for (const language of ['en', 'de']) {
            const work = learner(id);
            (await tapeImport(work, bytes)).apply([id]);
            const {keys, verify} = capacityEdit(id, bytes);
            await visit(work, language, keys + (id === 'turtle' ? 'Q\r' : 'Q'));
            bytes = tapeExport(exportPreview(work), id).bytes;
            verify(bytes);
        }
    });
}
