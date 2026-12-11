// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {starterEditions} from '../scripts/probe-electron-profiles.mjs';
import {cpcBoot, cpcListing} from '../scripts/lib/electron-cpc.mjs';
import {cpcMachine, cpcRuntime} from '../scripts/lib/electron-cpc-runtime.mjs';
import {cpcRecords} from '../scripts/lib/electron-profile-cpc.mjs';

const [editions, com] = await Promise.all([
    starterEditions(), readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url))
]);
const programs = new Map(editions.map(edition => [edition.language + edition.id, cpcListing(edition)]));
const optional = {skip: !process.env.CPC_RUNTIME_ROOT && 'Set CPC_RUNTIME_ROOT for the open 6128 firmware'};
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
        assert.ok(tokens(source).length < 0xab80 - 0x4300, key);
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

test('CPC 6128 bank 4 preserves signed values at both ends across a partial clear', optional, async () => {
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

test('CPC matrix arrows select PIANO, Q returns to the marked menu, L changes language and preserves the visit', optional, async () => {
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
        send(['ArrowDown'], 'SKETCH     Tab');
        send(['ArrowDown'], 'PIANO     Tab');
        send('\r', 'P I A N O');
        send('A', 'Note C4   Pitch 53');
        send('Q', 'visited');
        send('L\r', 'besucht');
        send('Q\r', '\r\n>');
        assert.deepEqual(m.loads, ['BOOT', 'ENINTRO', 'ENPIANO', 'ENINTRO', 'DEINTRO']);
    } finally {
        m.stop();
    }
});
