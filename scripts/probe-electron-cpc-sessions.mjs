#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Long, unmodified CPC Starter sessions. Use the pinned ROMs and keyboard
// matrix. Read the response to each action only after the next input request.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {starterEditions} from './probe-electron-profiles.mjs';
import {cpcBoot, cpcListing} from './lib/electron-cpc.mjs';
import {cpcMachine, cpcRuntime} from './lib/electron-cpc-runtime.mjs';
import {cpcRecords} from './lib/electron-profile-cpc.mjs';

function keyboard ({send, de}) {
    const lesson = de ? 'Q kannst du tippen' : 'You can type Q here';
    const complete = de ? 'Geschafft!' : 'Lesson complete';
    const menu = de ? 'Pos1 zum Menue' : 'Home back to menu';
    const score = de ? 'Treffer 12   Fehler 1' : 'Hits 12   Misses 1';
    send('', menu);
    send('0', de ? 'Bis zu 36' : 'Up to 36');
    send('qwerty\r', lesson);
    send('xqwerty', complete);
    send('r', lesson);
    send('qwerty', complete);
    send(' ', menu);
    const progress = send('9', score);
    assert.ok(progress.includes(de ? 'Uebungen 2   Perfekt 1' : 'Lessons 2   Clean 1'));
    send('H', de ? 'Uebungstage 1/28' : 'Practice days 1/28');
    send('F', de ? 'FINGER ' : 'FINGERS ');
    send('9', score);
    // In the earlier German listing this redraw ran out of space.
    send('S', de ? 'Tagesziel' : 'Daily goal');
    send(['ArrowUp'], de ? '2 Uebungen' : '2 lessons');
    send(['ArrowRight'], de ? '3 Uebungen' : '3 lessons');
    send('\r', score);
    send('S', de ? '3 Uebungen' : '3 lessons');
    send('\r', score);
}

function turtle ({line, de}) {
    const saved = de ? 'Gespeichert. Teste DO ' : 'Saved. Try DO ';
    const strokes = de ? 'Striche ' : 'Lines ';
    const empty = strokes + '0/512';
    const full = strokes + '512/512';
    // Repeated unit strokes never clip on either page. 576 operations
    // reach the 512-stroke boundary and exercise the full-page warning.
    line('TO ROW REPEAT 8 [F 1; B 1]', saved + 'ROW');
    line('TO MANY REPEAT 36 [DO ROW]', saved + 'MANY');
    const limit = de ? '512 Striche voll' : '512 strokes full';
    assert.ok(line('DO MANY', limit).includes(full));
    line('GRID', empty);
    line('PAINT J', empty + '  [J]');
    assert.ok(line('DO MANY', limit).includes(full + '  [J]'));
    const free = line('FREE', full);
    assert.ok(!free.includes('[J]'));
    line('Z', empty);
    line('GRID', full + '  [J]');
    line('Z', empty + '  [J]');
}

function solver ({send, line, de, frames}) {
    const ready = de ? 'T gehen' : 'T turtle';
    const walker = de ? 'Enter Tasten' : 'Enter keys';
    const last = de ? 'Zuletzt ' : 'Last action ';
    send('', ready);
    const start = frames();
    const board = send('8', ready);
    const weirsFrames = frames() - start;
    assert.ok(board.includes(de ? 'Wehre' : 'Weirs'));
    const search = send('\r', walker);
    assert.ok(search.includes(de ? 'Kuerzester Weg 68' : 'Shortest 68'));
    const painted = line('PAINT K:R 90:F 2', walker);
    const glyph = '\x11\x01K\x04'; // VDU 17,1, 'K', VDU 4
    assert.equal(painted.split(glyph).length - 1, 2);
    send('\r', last);
    send('N', de ? 'Besucht 1 ' : 'Explored 1 ');
    const resumed = send('T', last);
    assert.ok(resumed.includes(de ? 'Schritte 2' : 'Steps 2'));
    assert.equal(resumed.split(glyph).length - 1, 2, 'Search erased walker marks');
    const undo = send('U', last + 'UNDO');
    assert.equal(undo.split(glyph).length - 1, 1, 'Undo did not erase exactly one mark');
    return {weirsFrames};
}

const journeys = {keyboard, turtle, solver};

async function play (runtime, com, edition) {
    const {id, language} = edition;
    const key = language + id;
    const records = cpcRecords(com, cpcListing(edition));
    const m = await cpcMachine(runtime, new Map([
        ['BOOT', cpcRecords(com, cpcBoot(key))], [key.toUpperCase(), records]
    ]), {trackInput: true});
    const frames = () => m.report().frames;
    const send = (keys, anchor, limit = 22000) => {
        const from = m.text().length;
        m.type(keys);
        const ok = m.run(limit, text => {
            const found = text.indexOf(anchor, from);
            return found >= 0 && m.inputAt() >= found + anchor.length;
        });
        assert.ok(ok, JSON.stringify({key, keys, anchor, tail: m.text().slice(-240), ...m.report()}));
        return m.text().slice(from);
    };
    // Longer commands can overrun the firmware's type-ahead buffer.
    // Wait for each prefix to appear at the actual editing prompt.
    const line = (command, anchor) => {
        let echo = '>';
        for (const c of command) {
            echo += c;
            send(c, echo, 300);
        }
        return send('\r', anchor);
    };
    try {
        m.run(190);
        assert.deepEqual(m.loads, ['BOOT', key.toUpperCase()]);
        const metrics = journeys[id]({send, line, de: language === 'de', frames});
        m.type(id === 'turtle' ? 'Q\r' : 'Q');
        assert.ok(m.run(500, text => text.endsWith('\r\n>')), 'Missing BASIC prompt');
        const direct = m.text().length;
        m.type('PRINT 6*7\r');
        assert.ok(m.run(160, text => /^ *42\r\n>$/.test(text.slice(direct))),
            JSON.stringify({key, tail: m.text().slice(-200), ...m.report()}));
        const report = m.report();
        assert.ok(report.minGap > 0 && report.minGap < 0x6880);
        return {id, language, tokenBytes: records.length, ...metrics, ...report};
    } finally {
        m.stop();
    }
}

const {values} = parseArgs({options: {activity: {type: 'string'}, language: {type: 'string'}}});
const [editions, runtime, com] = await Promise.all([
    starterEditions(), cpcRuntime(), readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url))
]);
const selected = editions.filter(({id, language}) => journeys[id] &&
    (!values.activity || values.activity === id) && (!values.language || values.language === language));
assert.ok(selected.length, 'Choose keyboard, turtle or solver in en or de');
for (const edition of selected) {
    try {
        console.log(JSON.stringify(await play(runtime, com, edition)));
    } catch (error) {
        console.error(edition.id, edition.language, error);
        process.exitCode = 1;
    }
}
