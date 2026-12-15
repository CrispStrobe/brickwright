// SPDX-License-Identifier: BSD-3-Clause
// ELECTRON_ROMS=/path/to/private/images node --test test/crispbasic-electron-session.test.mjs
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import test from 'node:test';
import {cpcCapacityTape} from './helpers/electron-capacity.mjs';
import {biorhythmsInputPixels} from './helpers/electron-wave-frame.mjs';
import {createCrispBasicPackage} from '../scripts/package-crispbasic.mjs';
import {activities, program, trialDeck} from '../scripts/probe-electron-6502-sessions.mjs';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {deck} from '../scripts/probe-electron-cassette.mjs';
import {asciiText} from '../scripts/probe-electron-profiles.mjs';
import {fileKeys} from '../scripts/probe-electron-projects.mjs';
import {basicIIEditions, loadBasicII} from '../overlay/scratch-gui/src/lib/bw-basic/electron-basic-ii.js';
import {electronRoms} from '../overlay/scratch-gui/src/lib/bw-basic/electron-roms.js';
import {createElectronSession} from '../overlay/scratch-gui/src/lib/bw-basic/electron-session.js';
import {decodeProjectTape, tapeExport, tapeProjects} from '../overlay/scratch-gui/src/lib/bw-basic/electron-tape.js';
import {dataTape} from '../overlay/scratch-gui/src/lib/bw-basic/uef.js';

async function runner () {
    const [{files}, ...images] = await Promise.all([
        createCrispBasicPackage(undefined, {bundled: true}),
        ...['os.rom', 'basic.rom'].map(name => readFile(join(process.env.ELECTRON_ROMS, name)))
    ]);
    const roms = await electronRoms(images.map(image => new Blob([image])));
    const base = 'https://localhost/editor/';
    const options = {base, fetcher (url, {signal, redirect}) {
        signal.throwIfAborted();
        assert.equal(redirect, 'error');
        const prefix = base + 'static/crispbasic/';
        assert.ok(url.href.startsWith(prefix + 'electron-basic-ii/'));
        const bytes = files.get(url.href.slice(prefix.length));
        assert.ok(bytes, url.href);
        return new Response(bytes);
    }};
    return async (id, language, kind, {edit = source => source, data, onInput} = {}) => {
        const selection = basicIIEditions.find(e => e.id === id && e.language === language && e.kind === kind);
        const requests = [];
        const fetcher = (url, opts) => {
            requests.push(url.pathname.split('/').pop());
            return options.fetcher(url, opts);
        };
        const source = edit(await loadBasicII(selection, {...options, fetcher}));
        const loads = [];
        const notes = [];
        const tapes = [];
        const session = createElectronSession({...options, fetcher, roms, selection, source, data, onInput,
            onLoad: name => loads.push(name),
            onSound: record => {
                if (record.action === 'note') notes.push(record.pitch);
            },
            onSave: (name, bytes) => tapes.push(dataTape(name, bytes))});
        // Stop at a blocking line input, GET, or the next BASIC prompt.
        // Allow one lesson per batch and limit time even for failed input.
        async function play (keys, done = true, maxSlices = 500) {
            for (const key of keys) assert.ok(session.feedKey(key.charCodeAt(0)));
            let state;
            for (let slice = 0; slice < maxSlices; slice++) {
                state = session.pump(200000);
                if (state.pending) await state.pending;
                if (state.done || state.waiting) break;
            }
            const tail = state.output.slice(-240);
            assert.equal(state.done, done, tail);
            assert.equal(state.waiting, !done, tail);
            assert.doesNotMatch(state.output, / at line \d+/);
            if (done) {
                assert.match(state.output, />$/);
                assert.equal(session.feedKey(65), false);
            }
            return state.output;
        }
        return {play, notes, loads, tapes, session, requests};
    };
}

// Minimal original reset code. Issue the same OSWORD, OSRDCH and OSFILE
// calls as a tour and report each transfer length via a stub WRCH vector.
// This tests the CPU, CHAIN routing and pinned assets without distributing
// firmware. The optional ROM tests below execute the BASIC programs.
function driveFixture (names, project, exerciseInput = false) {
    const os = new Uint8Array(16384);
    const code = [];
    const store = (address, value) => code.push(0xa9, value, 0x8d, address & 255, address >> 8);
    const call = (addr, a, page) => code.push(0xa9, a, 0xa2, 0, 0xa0, page, 0x20, addr & 255, addr >> 8);
    const prompt = () => call(0xfff1, 0, 6); // OSWORD 0 at &600
    store(7, 0x60); // HIMEM = &6000
    store(0x601, 7); // direct mode buffer = &700
    store(0x602, 255);
    store(0x501, 4); // OSFILE filename at &400
    store(0x503, 14); // load at PAGE = &E00
    store(0x20f, 0xf0); // WRCH at &F000
    prompt(); // MODE 6
    prompt(); // LOAD""
    for (const [index, name] of names.entries()) {
        if (index) call(0xffe0, 0, 0); // a key between visits
        for (const [i, letter] of [...name, '\r'].entries()) store(0x400 + i, letter.charCodeAt(0));
        call(0xffdd, 255, 5);
        for (const low of [10, 11]) code.push(0xad, low, 5, 0x20, 0, 0xf0);
        if (!index) prompt(); // RUN
    }
    if (exerciseInput) {
        store(0x13, 0x0f); // TOP = &F00
        store(3, 0x10); // free = &1000
        store(5, 0x5f); // stack = &5F00
        store(0x601, 8); // INPUT LINE uses a different buffer from direct mode
        prompt();
        store(0x601, 7);
        call(0xfff4, 129, 0); // timed INKEY
        call(0xffe0, 0, 0); // GET
    }
    if (project) {
        // Copy a record to &6000 and write it back. Each X-indexed loop
        // transfers one page or the remainder. CPX #0 means 256 bytes.
        const transfer = read => {
            call(0xffce, read ? 64 : 128, 4); // OSFIND
            code.push(0xa8); // TAY, use the returned handle
            for (let pos = 0; pos < project.length; pos += 256) {
                const page = 0x60 + (pos >> 8);
                const count = Math.min(256, project.length - pos) & 255;
                code.push(0xa2, 0); // LDX #0
                if (read) code.push(0x20, 0xd7, 0xff, 0x9d, 0, page); // OSBGET, STA abs,X
                else code.push(0xbd, 0, page, 0x20, 0xd4, 0xff); // LDA abs,X, OSBPUT
                code.push(0xe8, 0xe0, count, 0xd0, 0xf5); // INX, CPX, BNE
            }
            call(0xffce, 0, 3); // close
        };
        for (const [i, letter] of [...project.name, '\r'].entries()) store(0x400 + i, letter.charCodeAt(0));
        transfer(true);
        transfer(false);
    }
    prompt(); // back to direct mode
    os.set(code);
    os[0x3000] = 0x60; // RTS
    os.set([0, 0xc0], 0x3ffc);
    return {os, basic: new Uint8Array(16384)};
}

test('Input samples skip direct mode, partial lines and blocked GET requests', () => {
    const events = [];
    const session = createElectronSession({roms: driveFixture([''], null, true), source: '10 END',
        onInput: event => events.push(event)});
    assert.ok(session.feedKey(65));
    assert.equal(session.pump().line, 'A');
    assert.deepEqual(events, []);
    for (const key of [13, 66]) assert.ok(session.feedKey(key));
    assert.ok(session.pump().waiting);
    assert.ok(session.pump().waiting);
    assert.equal(events.length, 2);
    assert.ok(session.feedKey(67));
    assert.ok(session.pump().done);
    assert.deepEqual(events.map(e => e.type), ['line', 'inkey', 'get']);
    let previous = 0;
    for (const {cycles, current, output, top, free, stack, himem} of events) {
        assert.ok(cycles > previous);
        previous = cycles;
        assert.deepEqual([current, output, top, free, stack, himem], ['BASIC', '', 0xf00, 0x1000, 0x5f00, 0x6000]);
    }
});

test('The NMOS drive loads 37 pinned programs in order on regular and 6502 tours', async () => {
    const [{files}, editions] = await Promise.all([createCrispBasicPackage(undefined, {bundled: true}), ports()]);
    const base = 'https://localhost/';
    const assets = new Map([...files].map(([path, bytes]) => [base + 'static/crispbasic/' + path, bytes]));
    for (const language of ['en', 'de']) {
        for (const kind of ['tour', 'tour6502']) {
            const fast = kind === 'tour6502';
            const {menu, visits} = fast ? trialDeck(editions, language) : deck(editions, language);
            const main = {...menu, mode: 1};
            const sequence = [main, ...visits.flatMap(v => [{...v, mode: v.edition.mode}, main])];
            const names = sequence.map(v => v.id.toUpperCase());
            const loads = [];
            const requests = [];
            const session = createElectronSession({
                roms: driveFixture(['', ...names.slice(1)]),
                selection: {id: 'intro', language, kind}, source: menu.lines.join('\n'),
                onLoad: name => loads.push(name),
                base,
                fetcher (url) {
                    requests.push(url.href);
                    assert.ok(assets.has(url.href), url.href);
                    return new Response(assets.get(url.href));
                }
            });
            for (let i = 1; i < names.length; i++) assert.ok(session.feedKey(13));
            for (let n = 0; n < 20; n++) {
                const state = session.pump();
                if (!state.pending) {
                    assert.ok(state.done);
                    // RUN clears output, so only the 36 later loads remain.
                    const lengths = Buffer.from(state.output, 'latin1');
                    assert.equal(lengths.length, 72);
                    sequence.slice(1).forEach((item, i) =>
                        assert.equal(lengths.readUInt16LE(2 * i), program(item).length));
                    break;
                }
                await state.pending;
            }
            assert.deepEqual(loads, names);
            assert.deepEqual(requests, visits.map(({edition}) =>
                base + 'static/crispbasic/electron-basic-ii/' +
                (fast && activities.includes(edition.id) ? 'visit6502-' : 'visit-') + edition.name + '.bas'));
        }
    }
});

// Representative export fields. The keyboard and wide maze both cross
// page boundaries. TURTLE includes a free stroke and a stamped grid stroke.
const recipe = stem => Object.fromEntries(Object.entries({
    'Family%': 4, 'Turn%': 20, 'Ripple%': 2, 'Palette%': 1, 'Mirror%': -1, 'Groups%': 10, Outer: 295, Phase: 2
}).map(([key, value]) => [stem + key, value]));
const records = {
    piano: {'pianoTotal%': 3, 'pianoScore%': [321, 323, 324], 'pianoWide%': -1, 'pianoTempo%': 150, 'pianoOctave%': 4},
    sketch: {'sketchCount%': 3, 'sketchLines%': [
        400, 600, 448, 620, 7, 1, 0, 1, 448, 620, 504, 724, 2, 0, 1, 1, 504, 724, 400, 600, 1, 0, 0, 1
    ]},
    dodgems: {'rings%': -1, 'speed%': 4, 'best%': 1120, 'otherBest%': 6},
    keyboard: {scores: [1, 5]},
    patterns: {...recipe('pattern'), ...recipe('saved'), 'livePair%': 13, 'liveBookmark%': 12},
    solver: {'mazeWide%': -1, 'maze%': [4194303, ...Array(30).fill(2097153), 4194303],
        'mazeStartX%': 1, 'mazeStartY%': 1, 'mazeEndX%': 30, 'mazeEndY%': 20},
    turtle: {
        'turtleLines%': 1, 'otherLines%': 1, 'turtleGrid%': 0, 'turtleTarget%': 2,
        'turtlePen%': -1, 'turtleColour%': 2, 'turtleMark%': 0, turtleX: 640, turtleY: 480, turtleAngle: 90,
        'turtleFrom%': [640 + 2048 * 480 + (2 << 21)], 'turtleTo%': [640 + 2048 * 512],
        'otherPen%': -1, 'otherColour%': 1, 'otherMark%': 65, otherX: 5, otherY: 4, otherAngle: 0,
        'otherFrom%': [5 + 2048 * 4 + (1 << 21)], 'otherTo%': [7 + 2048 * 4 + (65 << 21)]
    }
};

test('The NMOS drive preserves all seven project formats across languages and both DODGEMS editions', async () => {
    const {files} = await createCrispBasicPackage(undefined, {bundled: true});
    assert.deepEqual(Object.keys(records).sort(), [...tapeProjects].sort());
    for (const id of tapeProjects) {
        const encode = () => JSON.stringify({records: [{value: records[id]}]});
        const sample = tapeExport({encode}, id);
        const {filename} = sample;
        for (const bytes of [sample.bytes, await cpcCapacityTape(id)]) {
            let decoded = await decodeProjectTape(bytes);
            const choices = basicIIEditions.filter(e => e.id === id && e.kind.startsWith('project'));
            assert.equal(choices.length, id === 'dodgems' ? 4 : 2);
            for (const selection of [...choices, choices[0]]) {
                const source = files.get('electron-basic-ii/' + selection.filename).toString('utf8');
                const {data} = decoded;
                const roms = driveFixture([''], {name: filename.slice(0, -4).toUpperCase(), length: data.length});
                let saved;
                const session = createElectronSession({roms, selection, source, data,
                    onSave: (name, record) => { saved = dataTape(name, record); }});
                assert.ok(session.pump().done);
                assert.deepEqual(saved, bytes, selection.filename);
                decoded = await decodeProjectTape(saved);
                assert.equal(decoded.name, id);
                if (id === 'dodgems' && bytes === sample.bytes) assert.equal(decoded.value['best%'], 1120);
            }
        }
    }
});

const checkActions = (output, {id, anchors}) => {
    for (const anchor of anchors) assert.ok(output.includes(asciiText(anchor)), id + ' missing ' + anchor);
};

const samples = {
    piano: ['ASD GFDSA+', 'pianoTotal%', 9],
    sketch: ['V2RRR++BKKKK\r3EJJMM', 'sketchCount%', 5],
    solver: ['9D ', 'mazeWide%', -1],
    patterns: ['12SC', 'livePair%', 13],
    turtle: ['SQUARE\rGRID\rPAINT X;F 3;R 90;F 5\r', 'turtleLines%', 2],
    keyboard: ['6aAAAa\tD', 'scores', [1, 5]],
    dodgems: ['JUT4', 'otherBest%', 6]
};

test('Integrated Electron with local OS and BASIC II ROMs', {skip: !process.env.ELECTRON_ROMS}, async t => {
    const [start, editions] = await Promise.all([runner(), ports()]);
    assert.equal(editions.length, 36);
    for (const edition of editions) {
        await t.test('Play ' + edition.name + ' from its packaged source', async () => {
            const {play, notes, loads} = await start(edition.id, edition.language, 'standalone');
            checkActions(await play(edition.input), edition);
            assert.deepEqual(loads, [edition.id.toUpperCase()]);
            if (edition.id === 'piano') assert.deepEqual(notes.slice(0, 4), [53, 61, 53, 61]);
            if (edition.id === 'bugzap') assert.deepEqual(notes, [176, 0]);
            if (edition.id === 'gomoku') assert.ok(notes.includes(140));
        });
    }

    for (const language of ['en', 'de']) {
        for (const kind of ['tour', 'tour6502']) {
            await t.test('37-file ' + kind + ' in ' + language, async () => {
                const {visits} = deck(editions, language);
                const de = language === 'de';
                const {play, loads, requests} = await start('intro', language, kind);
                let screen = await play('G', false);
                for (const [i, {item, edition}] of visits.entries()) {
                    assert.ok(screen.includes(item.card[de ? 3 : 2]));
                    assert.ok(screen.includes((de ? 'RUNDGANG   ' : 'GUIDED TOUR   ') + (i + 1) + '/18'));
                    screen = await play('\r' + edition.input, false);
                    if (edition.id !== 'bye') checkActions(screen, edition);
                    else assert.ok(screen.includes((de ? 'Programme besucht   ' : 'Activities visited   ') + '17 / 17'));
                }
                assert.ok(screen.includes(de ? 'Rundgang beendet!' : 'Tour complete!'));
                assert.ok(screen.includes((de ? '* besucht ' : '* visited ') + '18/18'));
                assert.deepEqual(loads, ['INTRO', ...visits.flatMap(v => [v.id.toUpperCase(), 'INTRO'])]);
                const expected = visits.map(({edition}) => {
                    const fast = kind === 'tour6502' && ['biorhythms', 'marslander', 'dodgems'].includes(edition.id);
                    return (fast ? 'visit6502-' : 'visit-') + edition.name + '.bas';
                });
                assert.deepEqual(requests.slice(1), expected);
                await play('Q');
            });
        }
    }

    await t.test('Language switch and CHAIN return to an edited INTRO', async () => {
        const {play, loads} = await start('intro', 'en', 'standalone', {
            edit: text => text.replace('ELECTRON STARTER', 'MY EDITED INTRO ')
        });
        const screen = await play('L3\r\rAQQ');
        assert.deepEqual(loads, ['INTRO', 'DPIANO', 'INTRO']);
        assert.ok(screen.includes('* besucht 1/18'));
        assert.ok(screen.split('MY EDITED INTRO').length >= 5);
    });

    await t.test('Visit boots directly and passes the language and visit count to INTRO', async () => {
        const {play, loads, notes} = await start('piano', 'de', 'visit');
        const screen = await play('AQQ');
        assert.deepEqual(loads, ['DPIANO', 'INTRO']);
        assert.ok(screen.includes('* besucht 1/18'));
        assert.equal(notes[0], 53);
    });

    await t.test('Edited INPUT LINE waits for Return and supports correction', async () => {
        const {play, session} = await start('message', 'en', 'standalone', {
            edit: () => '10 INPUT LINE A$\n20 PRINT "TYPED ";A$\n30 END'
        });
        assert.equal(session.feedKey(256), false);
        await play('ABC', false);
        assert.equal(session.pump(1).line, 'ABC');
        assert.match(await play('\x7fD\r'), /TYPED ABD/);
    });

    await t.test('Unknown CHAIN, repeated automatic loads and absent data fail explicitly', async () => {
        const missing = await start('intro', 'en', 'standalone', {edit: () => '10 CHAIN "MISSING"'});
        await assert.rejects(missing.play(''), /No matching Electron visit tape/);
        const loop = await start('intro', 'en', 'standalone', {edit: () => '10 CHAIN "INTRO"'});
        await assert.rejects(loop.play(''), /Too many automatic Electron loads/);
        const piano = await start('piano', 'en', 'project');
        await assert.rejects(piano.play('!L'), /Mount a data UEF/);
        assert.deepEqual(piano.tapes, []);
    });

    assert.deepEqual(Object.keys(samples).sort(), [...tapeProjects].sort());
    for (const [id, [keys, field, expected]] of Object.entries(samples)) {
        await t.test(id + ' save on EN → open and save on DE → open and save on EN', async () => {
            let original;
            let data;
            for (const language of ['en', 'de', 'en']) {
                const {play, tapes} = await start(id, language, 'project', {data});
                const screen = await play((data ? '' : keys) + fileKeys(id, Boolean(data)));
                assert.ok(screen.includes(language === 'de' ? 'Fertig' : 'Done'));
                assert.doesNotMatch(screen, /Falsche Daten|Invalid data/);
                assert.equal(tapes.length, 1);
                const decoded = await decodeProjectTape(tapes[0]);
                assert.equal(decoded.name, id);
                const value = decoded.value[field];
                assert.deepEqual(id === 'keyboard' ? value.slice(0, 2) : value, expected);
                if (original) assert.deepEqual(tapes[0], original);
                else original = tapes[0];
                data = decoded.data;
            }
        });
    }
});

// These must load the gallery pins directly, without passing in trial text.
test('Integrated Electron runs the opt-in 6502 gallery rows', {skip: !process.env.ELECTRON_ROMS}, async t => {
    const [{ringKeys}, start, editions] = await Promise.all([
        import('../scripts/probe-electron-historical.mjs'), runner(), ports()
    ]);
    for (const language of ['en', 'de']) {
        const {visits} = trialDeck(editions, language);
        const selected = visits.filter(v => activities.includes(v.edition.id));
        assert.equal(selected.length, 3);
        for (const visit of selected) {
            await t.test(language + ' ' + visit.edition.id + ' standalone and return to INTRO', async () => {
                const single = await start(visit.edition.id, language, 'standalone6502');
                checkActions(await single.play(visit.edition.input), visit.edition);
                const {play, loads} = await start(visit.edition.id, language, 'visit6502');
                const screen = await play(visit.edition.input + 'Q');
                checkActions(screen, visit.edition);
                assert.ok(screen.includes(language === 'de' ? '* besucht 1/18' : '* visited 1/18'));
                assert.equal(loads.length, 2);
                assert.equal(loads[1], 'INTRO');
            });
        }
    }
    await t.test('Edited 6502 INTRO retains the accelerated roster after changing language', async () => {
        const {play, requests} = await start('intro', 'en', 'tour6502', {
            edit: text => text.replace('ELECTRON STARTER', 'MY EDITED INTRO ')
        });
        const screen = await play('L6\r\rQQ');
        assert.ok(screen.includes('* besucht 1/18'));
        assert.ok(screen.split('MY EDITED INTRO').length >= 5);
        assert.deepEqual(requests, ['intro.bas', 'visit6502-de-dodgems.bas']);
    });
    await t.test('Board nine BEST survives accelerated DE → accelerated EN → gallery DE', async () => {
        let previous;
        let data;
        for (const [language, trial] of [['de', true], ['en', true], ['de', false]]) {
            const id = 'dodgems';
            const {play, tapes} = await start(id, language, trial ? 'project6502' : 'project', {data});
            // Paused DODGEMS polls INKEY, so queue the entire route and
            // budget a lesson for each board, plus the lab and file menu.
            const route = data ? '' : 'T' + ringKeys.join('') + 'HHLJFL';
            const screen = await play(route + fileKeys(id, Boolean(data)), true, data ? 500 : 5000);
            assert.ok(screen.includes(language === 'de' ? 'Fertig' : 'Done'));
            assert.equal(tapes.length, 1);
            const decoded = await decodeProjectTape(tapes[0]);
            assert.equal(decoded.value['best%'], 1120);
            if (previous) assert.deepEqual(tapes[0], previous);
            previous = tapes[0];
            data = decoded.data;
        }
    });
});

// Every row describes the next input and the text expected immediately
// before delivery. Queue it all, since a timed INKEY is not a blocking GET.
async function waveRun (start, language, kind) {
    const de = language === 'de';
    const first = de ? 'Am Start.' : 'At start.';
    const last = de ? 'Letzter Tag' : 'At last day';
    const line = (text, anchor) => [text + '\r', anchor, 'line'];
    const route = [
        line('29/02/1900', '1 / Start'), line('', de ? 'Ungueltiges Datum' : 'Invalid date'),
        ['H', '29/02/2000'], [' ', de ? 'SO LIEST DU DIE KURVEN' : 'HOW TO READ THE WAVES'],
        ['Z', '+/-15 '], ['1', '+/-7 '],
        ['N', 'Phase 13/23'], ['2', 'Phase 13/23'],
        ['N', 'Phase 26/28'], ['3', 'Phase 26/28'],
        ['N', 'Phase 11/33'], ['0', 'Phase 11/33'],
        ['Z', '+/-7 '], ['J', '+/-30 '],
        line('31/12/1999', de ? 'Zu einem Datum springen' : 'Jump to a date'),
        line('31/12/9999', de ? 'Datum ab dem Starttag' : 'start date or a later date'),
        ['\x89', last], ['H', last], [' ', de ? 'Nach 9999' : 'Beyond 9999'],
        ['\r', '31/12/9999'], ['R', '29/02/2000'],
        line('01/01/0001', '1 / Start'), line('01/01/0001', '2 / '),
        ['\x88', first], ['Z', first], ['Q', first]
    ];
    const trace = [];
    let previous = '';
    let clock = 0;
    const stats = {freeAtKey: Infinity};
    const hash = bytes => createHash('sha256').update(bytes, 'latin1').digest('hex');
    const {play, session, loads} = await start('biorhythms', language, kind, {
        onInput ({type, current, cycles, top, free, stack, himem, output}) {
            if (current === 'INTRO') return;
            assert.ok(trace.length < route.length, output.slice(-120));
            const [input, anchor, expected = 'inkey'] = route[trace.length];
            assert.equal(type, expected);
            assert.ok(output.startsWith(previous));
            const delta = output.slice(previous.length);
            assert.ok(delta.includes(anchor),
                anchor + ' missing before ' + JSON.stringify(input) + ' ' + delta.slice(-160));
            if (type === 'inkey') {
                assert.ok(top <= free && free < stack && stack <= himem && himem === 0x3000);
                stats.freeAtKey = Math.min(stats.freeAtKey, stack - free);
            }
            if (trace.length === 2) stats.firstPlotCycles = cycles - clock;
            if (input === 'J') stats.widePlotCycles = cycles - clock;
            trace.push([type, hash(delta), hash(biorhythmsInputPixels(session.render(), type))]);
            clock = cycles;
            previous = output;
        }
    });
    const visit = kind.startsWith('visit');
    const result = await play(route.map(([input]) => input).join('') + (visit ? 'Q' : ''), true, 3000);
    assert.equal(trace.length, route.length);
    if (visit) {
        assert.deepEqual(loads, [de ? 'DBIORHYTHM' : 'EBIORHYTHM', 'INTRO']);
        assert.ok(result.includes(de ? '* besucht 1/18' : '* visited 1/18'));
    } else assert.deepEqual(loads, ['BIORHYTHMS']);
    return {trace, stats};
}

test('Packaged BIORHYTHMS preserves calendar limits and improves plot cycles and workspace',
    {skip: !process.env.ELECTRON_ROMS}, async t => {
        const start = await runner();
        for (const language of ['en', 'de']) {
            for (const kind of ['standalone', 'visit']) {
                await t.test(language + ' ' + kind, async t => {
                    const basic = await waveRun(start, language, kind);
                    const trial = await waveRun(start, language, kind + '6502');
                    t.diagnostic(JSON.stringify({basic: basic.stats, trial: trial.stats}));
                    assert.deepEqual(trial.trace, basic.trace);
                    assert.ok(trial.stats.freeAtKey > basic.stats.freeAtKey);
                    assert.ok(trial.stats.firstPlotCycles < basic.stats.firstPlotCycles);
                    assert.ok(trial.stats.widePlotCycles < basic.stats.widePlotCycles);
                });
            }
        }
    });
