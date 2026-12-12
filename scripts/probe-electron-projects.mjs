#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {resolve, join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {ports, check} from './probe-electron-basic-ii.mjs';
import {projectEdition, projectIds} from './lib/electron-basic-ii-projects.mjs';
import {basicTape, dataTape} from './lib/electron-basic-ii-tape.mjs';
import {runPrompts} from './probe-electron-memory.mjs';

const samples = {
    piano: 'ASD GFDSA+', sketch: 'V2RRR++BKKKK\r3EJJMM', solver: '9D ',
    patterns: '12SC', turtle: 'SQUARE\rGRID\rPAINT X;F 3;R 90;F 5\r',
    keyboard: '6aAAAa\tD', dodgems: 'JUT4'
};

// TURTLE reads complete commands. The other editors use single keys.
export const fileKeys = (id, load = false) => id === 'turtle' ?
    (load ? '!\rL ' : '') + '!\rS Q\r' : (load ? '!L ' : '') + '!S Q';

export async function projectRun (checkout, edition, keys, data, invalid = false) {
    const saved = [];
    let opened = 0;
    let closed = 0;
    let index = 0;
    let minimum = Infinity;
    const de = edition.language === 'de';
    function* commands () {
        yield 'MODE 6';
        for (const line of edition.lines) assert.equal((yield line).output, '>', line);
        const {output} = yield 'RUN';
        assert.ok(!/ at line \d+/.test(output), output.slice(-150));
        assert.equal(index, keys.length, output.slice(-150));
        assert.ok(output.includes(de ? 'Fertig' : 'Done'), output.slice(-150));
        assert.equal(output.includes(de ? 'Falsche Daten' : 'Invalid data'), invalid);
    }
    const recorder = {
        // The ROM validates both endpoints for each of up to 512 strokes
        // before returning control. Keep a finite, activity-specific bound.
        frameBudget: edition.id === 'turtle' && data?.length > 1024 ? 8000 : 2500,
        open (name) {
            assert.equal(name, edition.dataName);
            opened++;
        },
        write (byte) { saved.push(byte); },
        close () { closed++; }
    };
    const tape = data && dataTape(edition.dataName.toLowerCase(), data);
    await runPrompts(checkout, commands(), ({stack, free}) => {
        assert.ok(index < keys.length, 'Extra key in ' + edition.name);
        minimum = Math.min(minimum, stack - free);
        return keys.charCodeAt(index++);
    }, null, tape, recorder);
    assert.equal(opened, 1);
    assert.equal(closed, 1);
    assert.ok(minimum > 0);
    const bytes = Buffer.from(saved);
    assert.equal(bytes.length, 6 + bytes.readUInt16LE(2));
    const sum = bytes.subarray(0, -2).reduce((acc, b) => (33 * acc + b) & 65535, 0);
    assert.equal(bytes.readUInt16LE(bytes.length - 2), sum);
    return {bytes, minimum};
}

export async function exchange (checkout, en, de) {
    // Every invocation boots a new Electron. The second and third machines
    // use OPENIN from the tape ROM and then record a new file via OPENOUT.
    const first = await projectRun(checkout, en, samples[en.id] + fileKeys(en.id));
    const second = await projectRun(checkout, de, fileKeys(en.id, true), first.bytes);
    const third = await projectRun(checkout, en, fileKeys(en.id, true), second.bytes);
    assert.deepEqual(second.bytes, first.bytes);
    assert.deepEqual(third.bytes, first.bytes);
    const {bytes} = first;
    if (en.id === 'piano') {
        assert.equal(bytes[4], 160);
        assert.equal(bytes.length, 27);
        assert.equal(bytes[13] & 15, 0);
    } else if (en.id === 'sketch') {
        assert.equal(bytes[4], 1);
        assert.ok(bytes.length >= 37);
    } else if (en.id === 'solver') {
        assert.equal(bytes.length, 652);
        assert.equal(bytes[4], 20);
    } else if (en.id === 'patterns') {
        assert.equal(bytes[10], 13); // fan 12
        assert.equal(bytes[23], 13);
        assert.notEqual(bytes[7], bytes[20]); // live and bookmarked palette
    } else if (en.id === 'turtle') {
        assert.equal(bytes[4], 1);
        assert.equal(bytes.readUInt16LE(6), 4);
        assert.equal(bytes.readUInt16LE(23), 2);
        assert.equal(bytes[27], 88); // X stamp
        assert.equal(bytes.readUInt32LE(28), 6);
        assert.equal(bytes.readUInt32LE(32), 4);
    } else if (en.id === 'keyboard') {
        assert.equal(bytes.readUInt32LE(4), 3);
        assert.equal(bytes.readUInt32LE(8), 1);
        assert.equal(bytes.readUInt32LE(12), 5);
        assert.equal(bytes.readUInt32LE(28), 1);
        assert.equal(bytes.readUInt32LE(1748), 2);
    } else if (en.id === 'dodgems') {
        assert.equal(bytes[4], 1);
        assert.equal(bytes[5], 4);
        assert.equal(bytes.readUInt32LE(6), 0);
        assert.equal(bytes.readUInt32LE(10), 6);
    } else assert.fail('No sample assertions for ' + en.id);
    return {data: bytes, minimumFreeAtKey: Math.min(first.minimum, second.minimum, third.minimum)};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const {values: {out, activity, elkjs}} = parseArgs({options: {
        out: {type: 'string'}, elkjs: {type: 'string'}, activity: {type: 'string'}
    }});
    if (activity && !projectIds.includes(activity)) throw Error('Choose ' + projectIds.join(', '));
    const reports = [];
    if (out) await mkdir(out);
    const write = async (file, data) => {
        if (out) await writeFile(join(out, file), data, {flag: 'wx'});
    };
    for (const id of activity ? [activity] : projectIds) {
        const pair = (await ports(id)).map(projectEdition);
        const report = {id, programs: []};
        for (const edition of pair) {
            const {name, lines} = edition;
            await write(name + '.bas', lines.join('\n') + '\n');
            const listing = {name, lines: lines.length};
            if (elkjs) {
                const {tokenized, report: run} = await check(elkjs, edition);
                const tape = basicTape(id, tokenized);
                const replay = await check(elkjs, edition, tape);
                assert.deepEqual(replay.tokenized, tokenized);
                assert.deepEqual(replay.report.sounds, run.sounds);
                await write(name + '.bbc', tokenized);
                await write(name + '.uef', tape);
                Object.assign(listing, {bytes: tokenized.length, keys: run.screens.length,
                    minimumFreeAtKey: replay.report.minimumFreeAtKey, tapeIdentical: true});
            }
            report.programs.push(listing);
        }
        if (elkjs) {
            const {data, minimumFreeAtKey} = await exchange(elkjs,
                pair.find(e => e.language === 'en'), pair.find(e => e.language === 'de'));
            const name = pair[0].dataName.toLowerCase();
            await write(name + '.uef', dataTape(name, data));
            report.project = {name, bytes: data.length, minimumFreeAtKey, identical: ['en', 'de', 'en']};
        }
        reports.push(report);
    }
    console.log(JSON.stringify(reports, null, 2));
}
