// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import test from 'node:test';
import {projectEdition} from '../scripts/lib/electron-basic-ii-projects.mjs';
import {basicTape, collectionTape} from '../scripts/lib/electron-basic-ii-tape.mjs';
import {activities, program, trafficProject, trialDeck} from '../scripts/probe-electron-6502-sessions.mjs';
import {check, ports} from '../scripts/probe-electron-basic-ii.mjs';
import {build, deck, replayTour} from '../scripts/probe-electron-cassette.mjs';
import {ringKeys, runEdition} from '../scripts/probe-electron-historical.mjs';
import {runPrompts} from '../scripts/probe-electron-memory.mjs';
import {fileKeys, projectRun} from '../scripts/probe-electron-projects.mjs';

const editions = await ports();
const checkout = process.env.ELKJS;
const optional = {skip: !checkout};
const hash = bytes => createHash('sha256').update(bytes, 'latin1').digest('hex');
const memoryBytes = (memory, start, end) =>
    Uint8Array.from({length: end - start}, (_, i) => memory.readmem(start + i, true));

// One script for the ordinary and accelerated visitors. Boot a visitor
// directly from its two-file UEF, so the CHAIN guard leaves variables live
// for inspection after Q. The full tour checks the other exit path.
async function session ({edition, lines, tape}) {
    const {id, language, mode} = edition;
    const de = language === 'de';
    const wave = id === 'biorhythms';
    const flight = id === 'marslander';
    const himem = wave ? 0x3000 : 0x5800;
    const keys = wave ? 'H Z1N2N3N0ZJ\x89\rRZQ' : flight ? 'QXZZZR2M\x88\x88\x89LX' : 'HHJULVJFLTIJNLFEUVVVVQ';
    const screens = [];
    const responses = [];
    const sounds = [];
    const bytes = program({lines, mode});
    let minimum = Infinity;
    function* prompt (line) {
        const {output} = yield line;
        assert.ok(!/ at line \d+|No room|No such|Mistake|Syntax error/.test(output), line + ' ' + output.slice(-120));
        responses.push(hash(output));
        return output;
    }
    function* commands () {
        yield 'MODE 6';
        assert.match((yield 'LOAD""').output, new RegExp(id.toUpperCase().slice(0, 9) + '\\s+00'));
        let end;
        if (wave) {
            yield* prompt('RUN');
            const error = yield* prompt('29/02/1900');
            assert.ok(error.includes(de ? 'Ungueltiges Datum' : 'Invalid date'));
            const first = yield* prompt('');
            assert.ok(first.includes(de ? 'SO LIEST DU DIE KURVEN' : 'HOW TO READ THE WAVES'));
            const last = yield* prompt('31/12/9999');
            assert.ok(last.includes(de ? 'Letzter Tag' : 'At last day'));
            yield* prompt('01/01/0001');
            end = yield* prompt('01/01/0001');
            assert.ok(end.includes(de ? 'Am Start.' : 'At start.'));
        } else if (flight) {
            // Use a fixed step count between redraws. A time-driven exit can
            // issue one extra redraw, so compare only the initial key there.
            const startup = yield 'RUN';
            assert.match(startup.output, />$/);
            assert.equal(screens.length, 1);
            yield* prompt('VDU 23,1,0;0;0;0;:@%=0:bh%=FALSE:PROCbt:PROCfr:A%=GET:PROCfc');
            yield* prompt('PROCbt:an%=TRUE:cc%=TRUE');
            let score;
            for (let n = 0; n < 28; n++) {
                score = yield* prompt('FOR N%=1 TO 100:PROCfg:NEXT:PRINT e%;" ";aj%;" ";bu%');
                if (score.includes('1 3 6783')) break;
            }
            assert.match(score, /1 3 6783/);
            const log = yield* prompt('PROCai:PROCfd');
            assert.ok(log.includes(de ? 'Gesamt 6783' : 'Total 6783'));
            yield* prompt('PROCbt:af%=1:PROCcw:x=1279');
            end = yield* prompt('FOR N%=1 TO 10:PROCfg:NEXT:PROCai:A%=GET:PRINT x,y,e%,al%');
        } else {
            end = yield* prompt('RUN');
            for (const anchor of de ? ['FAHRSCHULE', 'REKORD 6', 'F Trennung bei 12', 'Training ', 'Turnier '] :
                ['DRIVE SCHOOL', 'BEST 6', 'F first split 12', 'Practice ', 'Campaign ']) {
                assert.ok(end.includes(anchor), anchor);
            }
            end = yield* prompt('@%=0:PRINT bj,bq,dp,aa,af,ao,bt');
        }
        assert.equal(screens.length, keys.length, end.slice(-120));
        assert.match(end, />$/);
    }
    await runPrompts(checkout, commands(), ({memory, top, output, stack, free}) => {
        assert.ok(screens.length < keys.length, output.slice(-180));
        if (!screens.length) assert.deepEqual(memoryBytes(memory, 0xe00, top), bytes);
        assert.ok(top <= free && free < stack && stack <= himem);
        minimum = Math.min(minimum, stack - free);
        screens.push([hash(memoryBytes(memory, himem, 0x8000)), hash(output)]);
        return keys.charCodeAt(screens.length - 1);
    }, sound => sounds.push(sound), tape);
    return {minimum, bytes: bytes.length, trace: {screens, responses, sounds}};
}

for (const language of ['en', 'de']) {
    const trial = trialDeck(editions, language);
    const original = deck(editions, language);
    const project = trafficProject(editions.find(e => e.id === 'dodgems' && e.language === language));
    test(language + ' trial deck changes only three visitors and saves all INTRO registers', () => {
        assert.deepEqual(trial.menu.lines, original.menu.lines);
        assert.equal(trial.visits.length, 18);
        for (const [index, visit] of trial.visits.entries()) {
            const before = original.visits[index];
            assert.equal(visit.id, before.id);
            if (!activities.includes(visit.edition.id)) {
                assert.deepEqual(visit.lines, before.lines);
                continue;
            }
            assert.notDeepEqual(visit.lines, before.lines);
            assert.equal(visit.lines[2], before.lines[2]);
            const code = visit.lines.slice(3).join('\n').replace(/"[^"\n]*"/g, '');
            const used = new Set(code.match(/[KRSTUVWZ]%/g));
            for (const slot of used) assert.ok(visit.lines[4].split(':')[0].includes(slot), slot);
        }
        assert.equal(project.dataName, 'BEST');
        assert.ok(project.lines.some(line => line.includes('STA &70:STX &71:STY &72')));
        assert.ok(project.lines.some(line => line.includes('OPENOUT(')));
        assert.ok(program(project).length <= 14231);
    });
    for (const id of activities) {
        test(language + ' ' + id + ' longer visit matches BASIC displays, output and sound', optional, async t => {
            const find = group => group.visits.find(visit => visit.edition.id === id);
            const before = find(original);
            const visitor = {...before, program: program({...before, mode: before.edition.mode})};
            const control = await session({...before, tape: collectionTape([visitor, trial.menu])});
            const after = await session(find(trial));
            t.diagnostic(JSON.stringify({control: [control.bytes, control.minimum],
                trial: [after.bytes, after.minimum]}));
            assert.deepEqual(after.trace, control.trace);
        });
    }
    test(language + ' uninterrupted flight keeps the lab and all three deliveries in the log', optional, async t => {
        // Keep the live PROCmain stack, including saved INTRO registers,
        // through every leg of the flight and each visit to the log.
        const visitor = trial.visits.find(v => v.edition.id === 'marslander');
        const flight = await runEdition(checkout, 'marslander', language, visitor.lines);
        assert.deepEqual(flight.totals, [3192, 6030, 6783]);
        t.diagnostic(JSON.stringify(flight));
    });
    test(language + ' trial tour plays all 37 files and returns 18/18', optional, async t => {
        // Tokenize all six changed visitors afresh on the ROM before
        // asking it to LOAD/CHAIN the browser-generated bytes.
        const changed = trial.visits.filter(v => activities.includes(v.edition.id));
        const rom = structuredClone({menu: trial.menu, visits: changed});
        await build(checkout, rom);
        assert.deepEqual(rom.menu.program, trial.menu.program);
        for (const [i, visit] of changed.entries()) assert.deepEqual(rom.visits[i].tape, visit.tape, visit.stem);
        const report = await replayTour(checkout, trial);
        assert.equal(report.files.length, 37);
        assert.equal(report.files.reduce((n, f) => n + f.keys, 0), 223);
        t.diagnostic(JSON.stringify(report.files.filter(f => activities.some(id => f.file.endsWith(id.toUpperCase())))));
    });
    test(language + ' DODGEMS project tape matches the ROM tokenizer and loads through the ROM', optional, async t => {
        const bytes = program(project);
        const replay = await check(checkout, project, basicTape(project.id, bytes));
        const entered = await check(checkout, project);
        assert.deepEqual(entered.tokenized, bytes);
        assert.deepEqual(replay.tokenized, bytes);
        assert.deepEqual(replay.report.sounds, entered.report.sounds);
        t.diagnostic(JSON.stringify({bytes: bytes.length, minimum: replay.report.minimumFreeAtKey}));
    });
}

test('DODGEMS high scores survive lab, rewind, course change and mixed English/German cassette exchange',
    optional, async t => {
        const pair = ['en', 'de'].map(language => editions.find(e => e.id === 'dodgems' && e.language === language));
        const [base, other] = pair.map(projectEdition);
        const [en, de] = pair.map(trafficProject);
        const keys = 'HHJULVJFLT4' + fileKeys('dodgems');
        const control = await projectRun(checkout, base, keys);
        const first = await projectRun(checkout, en, keys);
        const gaps = [first.minimum];
        assert.deepEqual(first.bytes, control.bytes);
        assert.equal(first.bytes.length, 16);
        assert.equal(first.bytes[4], 1);
        assert.equal(first.bytes[5], 4);
        assert.equal(first.bytes.readUInt32LE(6), 0);
        assert.equal(first.bytes.readUInt32LE(10), 6);
        let previous = first;
        for (const listing of [de, en, other, en]) {
            previous = await projectRun(checkout, listing, fileKeys('dodgems', true), previous.bytes);
            assert.deepEqual(previous.bytes, first.bytes);
            gaps.push(previous.minimum);
        }
        t.diagnostic(JSON.stringify({control: control.minimum, trialExchange: gaps}));
    });

test('Open the lab after eight complete boards, then save the ring record in German and load it in English',
    optional, async t => {
        const project = language => trafficProject(editions.find(e => e.id === 'dodgems' && e.language === language));
        const route = ringKeys.join('');
        const saved = await projectRun(checkout, project('de'), 'T' + route + 'HHLJFL' + fileKeys('dodgems'));
        assert.equal(saved.bytes[4], 1);
        assert.equal(saved.bytes.readUInt32LE(6), 1120);
        const loaded = await projectRun(checkout, project('en'), fileKeys('dodgems', true), saved.bytes);
        assert.deepEqual(loaded.bytes, saved.bytes);
        t.diagnostic(JSON.stringify({save: saved.minimum, load: loaded.minimum}));
    });
