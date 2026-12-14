// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {asciiText, starterEditions} from '../scripts/probe-electron-profiles.mjs';
import {cpcBoot, cpcListing} from '../scripts/lib/electron-cpc.mjs';
import {cpcMachine, cpcRuntime} from '../scripts/lib/electron-cpc-runtime.mjs';
import {cpcRecords} from '../scripts/lib/electron-profile-cpc.mjs';
import {cpcDisk, editorRecords} from '../overlay/scratch-gui/src/lib/bw-basic/electron-cpc.js';

const [editions, com] = await Promise.all([
    starterEditions(), readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url))
]);
const programs = new Map(editions.map(edition => [edition.language + edition.id, cpcListing(edition)]));
const tokens = source => cpcRecords(com, source);

test('the CPC set contains 38 ASCII programs without private CP/M calls or unavailable SOUND OFF and VDU 5', () => {
    assert.equal(programs.size, 38);
    for (const [key, source] of programs) {
        assert.doesNotMatch(source, /[^ -~\n]|\bCALL 5\b|SOUND OFF|\bVDU 5\b|\bBW-LIVE\b/, key);
        assert.match(source, /DEF FNzk\$\(zk\$\)/);
        const language = key.slice(0, 2);
        if (key.endsWith('intro')) {
            assert.ok(source.includes('CHAIN "' + language + '"+bq$'));
            assert.ok(source.includes('CHAIN "' + (language === 'en' ? 'de' : 'en') + 'intro"'));
            assert.ok(source.includes('r%=((3+c%-o%*9)*32+24) DIV 25'));
        } else assert.ok(source.includes('IF Z%=&454C53 CHAIN "' + language + 'intro"'));
        const data = editorRecords(com, source);
        assert.ok(data.length < 0xab80 - 0x4300, key);
    }
    assert.throws(() => cpcBoot('enintro"\nEND'), /Invalid CPC/);
});

test('banked editions preserve both turtle pages, 512 marks, queue bounds and guarded SOLVER writes', () => {
    for (const language of ['en', 'de']) {
        for (const [id, words] of Object.entries({sketch: 4096, turtle: 3275, dodgems: 774, solver: 2443})) {
            const code = programs.get(language + id);
            assert.ok(code.includes('PROCzy(0,' + words + ')'), id);
            assert.doesNotMatch(code, /FNzz\([^:]*?\)[+-]=/);
        }
        assert.match(programs.get(language + 'turtle'), /zx%=1024-zx%/);
        assert.match(programs.get(language + 'solver'), /IF by%>0 PROCzz\(m%\+32\*\(o%\),FNzz/);
    }
});

test('CPC 6128 bank 4 preserves signed values at both ends across a partial clear', async () => {
    const code = programs.get('ensketch');
    const tail = code.slice(code.indexOf('DEF FNzz('), code.indexOf('DEF FNzk$(')).trim().split('\n')
        .map(line => line.replace(/^\d+ /, ''));
    const control = [
        'PROCzz(4095,-999999):PROCzz(0,123456):PROCzz(1000,567)',
        'PROCzy(1,4094)', 'PRINT FNzz(4095),FNzz(0),FNzz(1000)', 'END', ...tail
    ].map((line, i) => i + 1 + ' ' + line).join('\n');
    const m = await cpcMachine(await cpcRuntime(), new Map([
        ['BOOT', tokens(cpcBoot('entest'))], ['ENTEST', tokens(control)]
    ]));
    try {
        assert.ok(m.run(350, text => /-999999 +123456 +0\r\n>$/.test(text)), m.text());
    } finally {
        m.stop();
    }
});

test('CPC matrix arrows select PIANO, Q returns to the marked menu, L changes language and preserves the visit', async () => {
    const files = new Map([['BOOT', tokens(cpcBoot('enintro'))]]);
    for (const key of ['enintro', 'enpiano', 'deintro']) files.set(key.toUpperCase(), tokens(programs.get(key)));
    const m = await cpcMachine(await cpcRuntime(), files);
    try {
        const send = (keys, response) => {
            const offset = m.text().length;
            m.type(keys);
            assert.ok(m.run(1600, text => text.indexOf(response, offset) >= 0),
                JSON.stringify([keys, response, m.loads, m.text().slice(-180)]));
        };
        m.run(190);
        send(' ', 'Type name, number');
        send(['ArrowDown'], 'SKETCH    Home');
        send(['ArrowDown'], 'PIANO    Home');
        send('\r', 'P I A N O');
        send('A', 'Note C4   Pitch 53');
        send(['Home'], 'P I A N O     Electron');
        send('C', '2/96');
        assert.ok(m.run(1600, text => text.split('Note C4   Pitch 53').length === 3));
        send('Q', 'visited');
        send('L\r', 'besucht');
        send('Q\r', '\r\n>');
        assert.deepEqual(m.loads, ['BOOT', 'ENINTRO', 'ENPIANO', 'ENINTRO', 'DEINTRO']);
    } finally {
        m.stop();
    }
});

const local = {
    base: 'https://gallery.invalid/',
    fetcher: async url => {
        const [, id, language] = /\/([a-z]+)-(en|de)\.bas$/.exec(url.pathname);
        return new Response(programs.get(language + id));
    }
};

test('editor disk scopes CHAIN, rejects bad records and refuses changed companions', async () => {
    const entry = {id: 'piano', language: 'de'};
    const source = '1 PRINT "MY EDIT"\r\n2 END\r\n';
    const disk = await cpcDisk(entry, source, com, {base: local.base, fetcher: assert.fail});
    assert.deepEqual(disk.names(), ['BOOT', 'DEPIANO']);
    assert.deepEqual(disk.get('DEPIANO'), tokens(source.replaceAll('\r', '')));
    assert.equal(disk.get('ENINTRO'), null);
    assert.equal(disk.get('../x'), null);
    assert.equal(disk.set, undefined);
    for (const bad of ['RUN', '1 END\n1 PRINT 2', '2 END\n1 END', '1 PRINT "ä"', '1 REM ' + 'A'.repeat(240)]) {
        assert.throws(() => editorRecords(com, bad), /CPC line/);
    }
    await assert.rejects(cpcDisk({id: 'intro', language: 'en'}, programs.get('enintro'), com,
        {...local, fetcher: async () => new Response('1 END')}), /asset length/);
});

// Follow the cassette and book cards in sequence on the same 6128.
// Match new OSWRCH output and every CHAIN, including the actual return
// after BYE. Only type an answer after the selected file has loaded.
const tours = [
    ['G', ['keyboard', 'sketch', 'piano', 'dodgems', 'biorhythms', 'clock', 'gomoku', 'message',
        'patterns', 'marslander', 'bugzap', 'island', 'planets', 'bye']],
    ['B\r', ['greeter', 'rivergame', 'turtle', 'solver']]
];
for (const language of ['en', 'de']) test(language + ' CPC guided cassette and book tours, all 18 visits', async t => {
    const de = language === 'de';
    const runtime = await cpcRuntime();
    const complete = de ? 'Tour beendet' : 'Tour complete';
    const marker = de ? 'EDIT beendet' : 'EDIT complete';
    const source = programs.get(language + 'intro').replace(complete, marker);
    assert.ok(source.includes(marker));
    const disk = await cpcDisk({id: 'intro', language}, source, com, local);
    assert.equal(disk.names().length, 39);
    const m = await cpcMachine(runtime, disk);
    const intro = language.toUpperCase() + 'INTRO';
    const loads = ['BOOT', intro];
    const send = (keys, anchor, limit = 18000) => {
        const from = m.text().length;
        m.type(keys);
        assert.ok(m.run(limit, output => output.includes(anchor, from)),
            JSON.stringify({keys, anchor, loads: m.loads, tail: m.text().slice(-260)}));
    };
    try {
        m.run(190);
        for (const [key, ids] of tours) {
            send(key, key === 'G' ? (de ? 'KASSETTEN-TOUR' : 'CASSETTE TOUR') : (de ? 'BUCH-TOUR' : 'BOOK TOUR'));
            m.run(80);
            const card = de ? 'Enter/Leer zum Start' : 'Return or Space to start';
            send(' ', card);
            for (const [i, id] of ids.entries()) {
                const {input, anchor} = editions.find(row => row.language === language && row.id === id);
                const quit = input.lastIndexOf('Q');
                assert.ok(quit > 0);
                m.run(20);
                m.type(' ');
                assert.ok(m.run(600, () => m.loads.length > loads.length), id + ' did not load');
                loads.push((language + id).toUpperCase());
                assert.deepEqual(m.loads, loads);
                m.run(190);
                // The cassette opens PIANO on its wide layout. In the
                // book, GREETER asks about mood and a custom greeting
                // and RIVERGAME boards, predicts and crosses in stages.
                const guided = {piano: 'C', greeter: '0Alex\r\r', rivergame: 'C   '};
                // BYE rotates its suggestions by visit count. After 13
                // visits N advances from CLOCK to SKETCH.
                const response = id === 'bye' ? (de ? 'SKETCH: Aendere =16' : 'SKETCH: change =16') : asciiText(anchor);
                send(guided[id] ?? input.slice(0, quit), response);
                m.run(10);
                send(input.slice(quit), i + 1 < ids.length ? card : marker);
                loads.push(intro);
                assert.deepEqual(m.loads, loads);
                t.diagnostic(`${language} ${id} answered and returned ${JSON.stringify(m.report())}`);
            }
            m.run(40);
        }
        send('Q\r', '\r\n>');
        send('PRINT 6*7\r', '42\r\n>');
        assert.equal(loads.length, 38);
    } finally {
        m.stop();
    }
});
