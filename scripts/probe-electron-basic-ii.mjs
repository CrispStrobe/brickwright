#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Generate readable listings without external dependencies. The optional
// emulator run also exports the exact tokenized programs from PAGE to TOP.
import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {asciiText, starterEditions} from './probe-electron-profiles.mjs';
import {runPrompts} from './probe-electron-memory.mjs';
import {basicII} from './lib/electron-basic-ii.mjs';

export async function ports () {
    const listings = (await starterEditions()).filter(({id}) =>
        ['bye', 'message', 'clock', 'biorhythms'].includes(id));
    assert.equal(listings.length, 8);
    return listings.map(({id, language, input, anchor, slim}) => ({
        id, language, input, anchor, name: (language === 'de' ? 'de-' : '') + id,
        lines: basicII({id, slim: asciiText(slim)})
    }));
}

async function check (checkout, {id, language, input, anchor, lines}) {
    let page;
    let tokenized;
    const screens = [];
    // The existing CLOCK and BIORHYTHMS journeys start with a blank INPUT.
    const keys = input.replace(/^\r/, '');
    function* commands () {
        yield 'MODE 6';
        const start = yield 'PRINT PAGE';
        page = Number(start.output.match(/\d+/)[0]);
        assert.equal(page, 3584);
        for (const line of lines) assert.equal((yield line).output, '>', line);
        let state = yield 'RUN';
        let output = state.output;
        if (input.startsWith('\r')) {
            state = yield '';
            output += state.output;
        }
        assert.ok(output.includes(asciiText(anchor)), id + ' ' + language + ' missing ' + anchor);
        assert.match(output, />$/);
        assert.ok(!/ at line \d+/.test(output), output.slice(-100));
        assert.equal(state.himem, 12288);
        assert.equal(screens.length, keys.length, id);
        return {programBytes: tokenized.length, screens};
    }
    const report = await runPrompts(checkout, commands(), ({memory, top, stack, free, timed, frames}) => {
        assert.ok(screens.length < keys.length, id + ' requested an extra key');
        if (!tokenized) {
            assert.ok(page < top && top <= 12288);
            tokenized = Uint8Array.from({length: top - page}, (_, i) => memory.readmem(page + i, true));
            assert.equal(tokenized.at(-2), 13);
            assert.equal(tokenized.at(-1), 255);
        }
        let nonzero = 0;
        for (let i = 12288; i < 32768; i++) if (memory.readmem(i, true)) nonzero++;
        assert.ok(nonzero > 0 && stack > free);
        const key = keys[screens.length];
        screens.push({key, timed, frames, nonzero, freeAtKey: stack - free});
        return key.charCodeAt(0);
    });
    return {report, tokenized};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const {values} = parseArgs({options: {
        out: {type: 'string'}, elkjs: {type: 'string'}, activity: {type: 'string'}
    }});
    const selected = (await ports()).filter(({id}) => !values.activity || values.activity === id);
    if (!selected.length) throw Error('No BASIC II edition of ' + values.activity);
    if (values.out) await mkdir(values.out);
    const reports = [];
    for (const edition of selected) {
        const {name, lines} = edition;
        const {report, tokenized} = values.elkjs ? await check(values.elkjs, edition) : {};
        if (values.out) {
            const write = (ext, bytes) => writeFile(join(values.out, name + ext), bytes, {flag: 'wx'});
            await write('.bas', lines.join('\n') + '\n');
            if (tokenized) await write('.bbc', tokenized);
        }
        reports.push({name, lines: lines.length, ...report});
    }
    console.log(JSON.stringify(reports, null, 2));
}
