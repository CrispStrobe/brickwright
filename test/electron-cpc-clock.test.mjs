// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {starterEditions} from '../scripts/probe-electron-profiles.mjs';
import {cpcBoot, cpcListing} from '../scripts/lib/electron-cpc.mjs';
import {cpcRecords} from '../scripts/lib/electron-profile-cpc.mjs';
import {cpcMachine, cpcRuntime} from '../scripts/lib/electron-cpc-runtime.mjs';

const [editions, runtime, com] = await Promise.all([
    starterEditions(), cpcRuntime(), readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url))
]);

for (const language of ['en', 'de']) test(language + ' CPC CLOCK · redraw through midnight and rebuild after lessons', async () => {
    const de = language === 'de';
    const name = language + 'clock';
    const source = cpcListing(editions.find(e => e.id === 'clock' && e.language === language));
    const create = () => cpcMachine(runtime, new Map([
        ['BOOT', cpcRecords(com, cpcBoot(name))], [name.toUpperCase(), cpcRecords(com, source)]
    ]), {trackInput: true});

    // A full dial drawn from scratch is the reference at 00:00:11.
    // Compare all display RAM at the next input call, after all hands.
    const fresh = await create();
    let reference;
    try {
        fresh.run(190);
        fresh.type('0\r0\r11\r');
        assert.ok(fresh.run(2200, text => text.includes('00:00:11') &&
            fresh.inputAt() > text.indexOf('00:00:11')));
        reference = fresh.screen();
        assert.ok(new Set(reference).size > 10);
    } finally {
        fresh.stop();
    }
    const m = await create();
    const step = (keys, label) => {
        const start = m.text().length;
        m.type(keys);
        assert.ok(m.run(2600, text => m.inputAt() > start && text.slice(start, m.inputAt()).includes(label)),
            JSON.stringify([keys, label, m.text().slice(-140)]));
    };
    try {
        m.run(190);
        step('23\r59\r45\r', '23:59:45');
        const start = m.text().length;
        step('', '00:00:11');
        const display = m.screen();
        assert.equal(Buffer.compare(display, reference), 0, 'previous hands left marks');
        step('', '00:00:21');
        const ticks = m.text().slice(start).match(/\d\d:\d\d:\d\d/g);
        // The first draw builds the dial. Every subsequent second from
        // 23:59:55 to 00:00:21 must appear, including all three archived times.
        const expected = Array.from({length: 27}, (_, i) =>
            new Date(Date.UTC(2026, 0, 1, 23, 59, 55 + i)).toISOString().slice(11, 19));
        assert.deepEqual(ticks.slice(-expected.length), expected);
        step('2', de ? 'STUNDEN' : 'HOURS');
        step('1', 'Minute');
        step('L', de ? 'UHRUeBUNG' : 'CLOCK LAB');
        step('L', 'Minute');
        step('3', 'Minute');
        step('R', de ? 'Stunde (0-23)' : 'Hours (0-23)');
        step('\r', '12:00:00');
        m.type('Q');
        assert.ok(m.run(2200, text => text.endsWith('\r\n>')));
    } finally {
        m.stop();
    }
});
