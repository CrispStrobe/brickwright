#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {parseArgs} from 'node:util';
import {fileURLToPath} from 'node:url';
import {asciiText, starterEditions} from './probe-electron-profiles.mjs';
import {cpcRecords} from './lib/electron-profile-cpc.mjs';
import {cpcBoot, cpcListing} from './lib/electron-cpc.mjs';
import {saveScreens} from './lib/electron-cpc-screens.mjs';
import {cpcMachine, cpcRuntime} from './lib/electron-cpc-runtime.mjs';

const digest = data => createHash('sha256').update(data).digest('hex');
const tokeniser = new URL('../overlay/scratch-gui/static/roms/bbcbasic.com', import.meta.url);

export async function checkEdition (runtime, com, edition, captures) {
    const {id, language, input} = edition;
    const key = language + id;
    const anchor = asciiText(edition.anchor);
    const data = cpcRecords(com, cpcListing(edition));
    const m = await cpcMachine(runtime, new Map([
        ['BOOT', cpcRecords(com, cpcBoot(key))], [key.toUpperCase(), data]
    ]));
    try {
        m.run(190);
        assert.deepEqual(m.loads, ['BOOT', key.toUpperCase()]);
        const before = digest(m.screen());
        assert.ok(!m.text().includes(anchor), 'Already printed before input: ' + anchor);
        const split = input.lastIndexOf('Q');
        m.type(input.slice(0, split));
        assert.ok(m.run(18000, text => text.includes(anchor)), 'Missing response: ' + anchor);
        m.run(10);
        const pixels = m.screen();
        assert.notEqual(digest(pixels), before, 'Unchanged CPC screen');
        assert.ok(new Set(pixels).size > 4, 'No drawn screen');
        const report = m.report();
        if (captures) captures.push({id, language, frame: m.frame()});
        assert.ok(report.minGap > 0 && report.minGap < 0x6880, 'No workspace measurement');
        if (['intro', 'piano'].includes(id)) assert.ok(report.audioSpan > 0.01, 'Missing AY waveform');
        m.type(input.slice(split));
        assert.ok(m.run(12000, text => text.endsWith('\r\n>')), 'Missing final prompt');
        m.type('PRINT 6*7\r');
        assert.ok(m.run(160, text => /\r\n *42\r\n>$/.test(text)), 'BASIC prompt did not answer');
        return {id, language, tokenBytes: data.length, anchor, screenSHA256: digest(pixels), ...m.report()};
    } finally {
        m.stop();
    }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
    const {values} = parseArgs({options: {activity: {type: 'string'}, language: {type: 'string'}, screens: {type: 'string'}}});
    const [editions, runtime, com] = await Promise.all([starterEditions(), cpcRuntime(), readFile(tokeniser)]);
    const selected = editions.filter(({id, language}) =>
        (!values.activity || values.activity === id) && (!values.language || values.language === language));
    assert.ok(selected.length, 'No matching CPC edition');
    const captures = values.screens ? [] : null;
    for (const edition of selected) {
        try {
            console.log(JSON.stringify(await checkEdition(runtime, com, edition, captures)));
        } catch (error) {
            console.error(edition.id, edition.language, error.message);
            process.exitCode = 1;
        }
    }
    if (captures) {
        await saveScreens(values.screens, captures);
        assert.equal(captures.length, selected.length);
    }
}
