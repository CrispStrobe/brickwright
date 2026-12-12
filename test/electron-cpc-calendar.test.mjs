// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {starterEditions} from '../scripts/probe-electron-profiles.mjs';
import {cpcBoot, cpcListing} from '../scripts/lib/electron-cpc.mjs';
import {cpcMachine, cpcRuntime} from '../scripts/lib/electron-cpc-runtime.mjs';
import {cpcRecords} from '../scripts/lib/electron-profile-cpc.mjs';

const [editions, runtime, com] = await Promise.all([
    starterEditions(), cpcRuntime(), readFile(new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url))
]);

// Revisit the supplier's three biorhythms checkpoints through the CPC's
// field-by-field prompts, then continue beyond the original observation.
for (const language of ['en', 'de']) test(language + ' CPC · fields, wave guide, calendar limits and return', async () => {
    const de = language === 'de';
    const name = language + 'biorhythms';
    const listing = cpcListing(editions.find(e => e.id === 'biorhythms' && e.language === language));
    const m = await cpcMachine(runtime, new Map([
        ['BOOT', cpcRecords(com, cpcBoot(name))], [name.toUpperCase(), cpcRecords(com, listing)]
    ]), {trackInput: true});
    const step = (keys, ...labels) => {
        const start = m.text().length;
        m.type(keys);
        assert.ok(m.run(4200, output => m.inputAt() > start &&
            labels.every(label => output.slice(start, m.inputAt()).includes(label))),
        JSON.stringify({keys, labels, tail: m.text().slice(-240)}));
    };
    const fields = (d, month, year, ...labels) => {
        step(d + '\r', de ? 'Monat 1-12' : 'Month 1-12');
        step(month + '\r', de ? 'Jahr 1-9999' : 'Year 1-9999');
        step(year + '\r', ...labels);
    };
    const days = (Date.UTC(1988, 2, 2) - Date.UTC(1980, 1, 1)) / 86400000;
    assert.equal(days, 2952);
    const day = n => (de ? 'Tag ' : 'Day ') + n;
    const last = de ? 'Letzter Tag im Jahr 9999' : 'At last day of year 9999';
    try {
        step('', '1 / Start');
        fields(1, 2, 1980, '2 / ', '01/02/1980');
        fields(2, 3, 1988, de ? 'Vergangene Tage' : 'Elapsed days', String(days), '02/03/1988');
        step(' ', day(days), '02/03/1988', '23d ', '28d ', '33d ');
        step('1', 'Phase ' + days % 23 + '/23');
        step('N', day(days + 23), 'Phase ' + days % 23 + '/23');
        step('J', de ? 'Zu einem Datum springen' : 'Jump to a date');
        fields(29, 2, 1900, de ? 'Ungueltiges Datum' : 'Invalid date');
        fields(29, 2, 2000, '29/02/2000', day((Date.UTC(2000, 1, 29) - Date.UTC(1980, 1, 1)) / 86400000));
        step('J', de ? 'Zu einem Datum springen' : 'Jump to a date');
        fields(31, 12, 9999, last);
        step(['ArrowRight'], last, '31/12/9999');
        step('H', de ? 'Nach 9999' : 'Beyond 9999');
        step(' ', last);
        step('\r', day(days), '02/03/1988');
        m.type('Q');
        assert.ok(m.run(500, text => text.endsWith('\r\n>')), m.text().slice(-160));
    } finally {
        m.stop();
    }
});
