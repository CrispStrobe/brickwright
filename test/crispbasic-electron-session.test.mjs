// SPDX-License-Identifier: BSD-3-Clause
// ELECTRON_ROMS=/path/to/private/images node --test test/crispbasic-electron-session.test.mjs
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {join} from 'node:path';
import test from 'node:test';
import {createCrispBasicPackage} from '../scripts/package-crispbasic.mjs';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {deck} from '../scripts/probe-electron-cassette.mjs';
import {asciiText} from '../scripts/probe-electron-profiles.mjs';
import {fileKeys} from '../scripts/probe-electron-projects.mjs';
import {basicIIEditions, loadBasicII} from '../overlay/scratch-gui/src/lib/bw-basic/electron-basic-ii.js';
import {electronRoms} from '../overlay/scratch-gui/src/lib/bw-basic/electron-roms.js';
import {createElectronSession} from '../overlay/scratch-gui/src/lib/bw-basic/electron-session.js';
import {decodeProjectTape, tapeProjects} from '../overlay/scratch-gui/src/lib/bw-basic/electron-tape.js';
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
    return async (id, language, kind, {edit = source => source, data} = {}) => {
        const selection = basicIIEditions.find(e => e.id === id && e.language === language && e.kind === kind);
        const source = edit(await loadBasicII(selection, options));
        const loads = [];
        const notes = [];
        const tapes = [];
        const session = createElectronSession({...options, roms, selection, source, data,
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
        return {play, notes, loads, tapes, session};
    };
}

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
        await t.test('37-file guided tour in ' + language, async () => {
            const {visits} = deck(editions, language);
            const de = language === 'de';
            const {play, loads} = await start('intro', language, 'tour');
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
            await play('Q');
        });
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

// Exercise the exact accelerated visit/project text through the editor's
// normal edit path. INTRO and all other companions retain their production
// pins. The external tour replay covers the combined experimental cassette.
test('Integrated Electron runs edited 6502 trial listings', {skip: !process.env.ELECTRON_ROMS}, async t => {
    const [{activities, trafficProject, trialDeck}, {ringKeys}, start, editions] = await Promise.all([
        import('../scripts/probe-electron-6502-sessions.mjs'),
        import('../scripts/probe-electron-historical.mjs'), runner(), ports()
    ]);
    const listing = item => () => item.lines.join('\n') + '\n';
    for (const language of ['en', 'de']) {
        const {visits} = trialDeck(editions, language);
        const selected = visits.filter(v => activities.includes(v.edition.id));
        assert.equal(selected.length, 3);
        for (const visit of selected) {
            await t.test(language + ' ' + visit.edition.id + ' returns to pinned INTRO', async () => {
                const {play, loads} = await start(visit.edition.id, language, 'visit', {edit: listing(visit)});
                const screen = await play(visit.edition.input + 'Q');
                checkActions(screen, visit.edition);
                assert.ok(screen.includes(language === 'de' ? '* besucht 1/18' : '* visited 1/18'));
                assert.equal(loads.length, 2);
                assert.equal(loads[1], 'INTRO');
            });
        }
    }
    await t.test('Board nine BEST survives accelerated DE → accelerated EN → gallery DE', async () => {
        let previous;
        let data;
        for (const [language, trial] of [['de', true], ['en', true], ['de', false]]) {
            const id = 'dodgems';
            const edit = trial ? listing(trafficProject(editions.find(e => e.id === id && e.language === language))) :
                undefined;
            const {play, tapes} = await start(id, language, 'project', {edit, data});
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
