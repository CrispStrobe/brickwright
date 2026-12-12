// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createCrispBasicPackage} from '../scripts/package-crispbasic.mjs';
import {basicIIAssets} from '../scripts/package-electron-basic-ii.mjs';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {activities, trafficProject, trialDeck} from '../scripts/probe-electron-6502-sessions.mjs';
import {deck, replayTour} from '../scripts/probe-electron-cassette.mjs';
import {runPrompts} from '../scripts/probe-electron-memory.mjs';
import {projectIds} from '../scripts/lib/electron-basic-ii-projects.mjs';
import {tokenizeBasicII} from '../overlay/scratch-gui/src/lib/bw-basic/electron-basic-ii-tokenize.js';
import {basicIIEditions, basicIIHelp, basicIIKind, basicIIVisits, loadBasicII, exportBasicII} from '../overlay/scratch-gui/src/lib/bw-basic/electron-basic-ii.js';

const {files} = await createCrispBasicPackage(undefined, {bundled: true});
const options = {
    base: 'https://localhost/brickwright/',
    fetcher: async (url, {signal, redirect}) => {
        assert.equal(redirect, 'error');
        signal.throwIfAborted();
        const prefix = options.base + 'static/crispbasic/';
        assert.ok(url.href.startsWith(prefix));
        const file = files.get(url.href.substring(prefix.length));
        assert.ok(file, url.href);
        return new Response(file);
    }
};
const select = (id, kind, language = 'en') =>
    basicIIEditions.find(e => e.id === id && e.kind === kind && e.language === language);
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');

// Decode the MOS names, addresses, block numbers and payloads independently
// of the browser writer. The learner data tests separately exercise CRCs.
function unpack (bytes) {
    const b = Buffer.from(bytes);
    assert.equal(b.subarray(0, 12).toString('ascii'), 'UEF File!\0\x0a\0');
    const files = [];
    let parts = [];
    for (let cursor = 12; cursor < b.length;) {
        const type = b.readUInt16LE(cursor);
        const length = b.readUInt32LE(cursor + 2);
        const block = b.subarray(cursor + 6, cursor + 6 + length);
        assert.equal(block.length, length);
        cursor += 6 + length;
        if (type === 0x110) continue;
        assert.equal(type, 0x100);
        if (length === 1) {
            assert.equal(block[0], 0xaa);
            continue;
        }
        assert.equal(block[0], 42);
        const at = block.indexOf(0, 1) + 1;
        const name = block.subarray(1, at - 1).toString('ascii');
        assert.equal(block.readUInt32LE(at), 0xffff0e00);
        assert.equal(block.readUInt32LE(at + 4), 0xffff8023);
        assert.equal(block.readUInt16LE(at + 8), parts.length);
        const payload = block.subarray(at + 19, -2);
        assert.equal(payload.length, block.readUInt16LE(at + 10));
        parts.push(payload);
        if (block[at + 12] & 128) {
            files.push({name, program: Uint8Array.from(Buffer.concat(parts))});
            parts = [];
        }
    }
    assert.equal(parts.length, 0);
    return files;
}

test('Package pins every BASIC II listing and each gallery variant exports its own cassette', async () => {
    const target = new URL('../overlay/scratch-gui/src/lib/bw-basic/electron-basic-ii-catalog.js', import.meta.url);
    assert.equal(await readFile(target, 'utf8'), (await basicIIAssets()).catalogue);
    assert.equal(basicIIEditions.length, 38 + 36 + 2 + projectIds.length * 2 + 16);
    const names = new Set();
    for (const language of ['en', 'de']) {
        const rows = basicIIEditions.filter(e => e.language === language);
        const visits = rows.filter(e => e.kind === 'visit');
        assert.equal(visits.length, 18);
        assert.equal(new Set(rows.filter(e => e.kind === 'standalone').map(e => e.id)).size, 19);
        assert.deepEqual(rows.filter(e => e.kind === 'project').map(e => e.id).sort(), [...projectIds].sort());
        for (const entry of rows) {
            const {id, kind} = entry;
            const source = await loadBasicII(entry, options);
            if (kind === 'standalone') {
                const directory = id === 'intro' ? 'electron-cassette' : 'electron-basic-ii';
                const listing = new URL('../examples/' + directory + '/' + entry.filename, import.meta.url);
                assert.equal(source, (await readFile(listing, 'utf8')).replaceAll('\r\n', '\n'));
            }
            const {filename, bytes} = await exportBasicII(entry, source, options);
            assert.ok(!names.has(filename));
            names.add(filename);
            const records = unpack(bytes);
            const expected = [entry.tapeName];
            if (basicIIKind(kind) === 'visit') expected.push('intro');
            if (basicIIKind(kind) === 'tour') {
                for (const visit of visits) expected.push(visit.tapeName, 'intro');
            }
            if (kind === 'tour') {
                assert.equal(sha256(bytes), language === 'de' ?
                    '0bcaa25737b25c2feda3dd6f04dd6e02b75c5c97d38335e1572b825b95941429' :
                    '5fa17be08cb6b728b80bc1d670f02c8956f7d101b26a68f9e28fab35b2ef71d2');
            }
            assert.deepEqual(records.map(r => r.name), expected.map(name => name.toUpperCase()));
            assert.deepEqual(records[0].program, tokenizeBasicII(source, entry.mode));
        }
    }
});

test('The 6502 rows reproduce the trial media and retain edited INTRO on all 18 returns', async () => {
    const editions = await ports();
    for (const language of ['en', 'de']) {
        const trial = trialDeck(editions, language);
        const entry = select('intro', 'tour6502', language);
        const source = await loadBasicII(entry, options);
        const tape = await exportBasicII(entry, source, options);
        assert.deepEqual(Buffer.from(tape.bytes), trial.tape);
        assert.equal(sha256(tape.bytes), language === 'de' ?
            '0df625f4ac19b434eb313d2d46528e98b6a55d1f6312665937c324098079a061' :
            '5a6c3c3bae45b38cf08981b99330907ca46822f52b15e5acc65eaf4a2b76df50');
        const edited = source.replace('ELECTRON STARTER', 'MY EDITED INTRO ');
        assert.notEqual(edited, source);
        const records = unpack((await exportBasicII(entry, edited, options)).bytes);
        assert.equal(records.length, 37);
        const changed = tokenizeBasicII(edited, entry.mode);
        for (const [i, record] of records.entries()) {
            assert.deepEqual(record.program, i % 2 ? trial.visits[(i - 1) / 2].program : changed);
        }
        const roster = basicIIVisits(entry).filter(v => v.language === language);
        assert.equal(roster.length, 18);
        for (const [i, visit] of roster.entries()) {
            const fixture = trial.visits[i];
            assert.equal(visit.id, fixture.edition.id);
            const fast = activities.includes(visit.id);
            assert.equal(visit.kind, fast ? 'visit6502' : 'visit');
            if (!fast) continue;
            const listing = await loadBasicII(visit, options);
            assert.deepEqual(Buffer.from((await exportBasicII(visit, listing, options)).bytes), fixture.tape);
            const single = select(visit.id, 'standalone6502', language);
            assert.notEqual(await loadBasicII(single, options),
                await loadBasicII(select(visit.id, 'standalone', language), options));
        }
        const traffic = trafficProject(editions.find(e => e.id === 'dodgems' && e.language === language));
        assert.equal(await loadBasicII(select('dodgems', 'project6502', language), options),
            traffic.lines.join('\n') + '\n');
    }
});

test('The accelerated tour rejects a corrupted visitor without falling back to BASIC', async () => {
    const entry = select('intro', 'tour6502');
    const source = await loadBasicII(entry, options);
    const donor = await loadBasicII(select('dodgems', 'visit6502'), options);
    const fetcher = (url, opts) => url.pathname.endsWith('/visit6502-dodgems.bas') ?
        new Response('x' + donor.slice(1)) : options.fetcher(url, opts);
    await assert.rejects(exportBasicII(entry, source, {...options, fetcher}), /verification/);
    await assert.rejects(loadBasicII({...entry, id: 'piano', kind: 'project6502'}, options), /Unknown/);
});

test('Cassette instructions follow the UI locale and distinguish visit, tour and project', () => {
    assert.match(basicIIHelp(select('intro', 'tour'), 'de-DE'), /Rundgang/);
    assert.match(basicIIHelp(select('intro', 'tour6502'), 'de-DE'), /Rundgang/);
    assert.match(basicIIHelp(select('biorhythms', 'visit6502'), 'en'), /INTRO.*BIORHYTHMS/);
    assert.match(basicIIHelp(select('dodgems', 'project6502'), 'en'), /blank tape/);
    assert.match(basicIIHelp(select('piano', 'visit', 'de'), 'en'), /INTRO.*PIANO/);
    assert.match(basicIIHelp(select('turtle', 'project'), 'de'), /! \+ Enter/);
    assert.match(basicIIHelp(select('piano', 'project'), 'en'), /blank tape/);
    assert.match(basicIIHelp(select('clock', 'standalone')), /MODE 6, LOAD"", RUN/);
});

test('Only the selected text loads, with independent checks for companions and restored selections', async () => {
    const entry = select('piano', 'visit');
    const folder = options.base + 'static/crispbasic/electron-basic-ii/';
    const seen = [];
    const tracked = {...options, fetcher: (url, opts) => {
        seen.push(url.href);
        return options.fetcher(url, opts);
    }};
    const source = await loadBasicII({...entry, filename: '../wrong.bas', sourceBytes: 1}, tracked);
    assert.deepEqual(seen, [folder + 'visit-piano.bas']);
    const first = await exportBasicII(entry, source, tracked);
    assert.deepEqual(seen, [folder + 'visit-piano.bas', folder + 'intro.bas']);
    const edited = await exportBasicII(entry, source.replace('q%=150', 'q%=123'), tracked);
    const [old, intro] = unpack(first.bytes);
    const [changed, same] = unpack(edited.bytes);
    assert.notDeepEqual(changed, old);
    assert.deepEqual(same, intro);
    const broken = fetcher => ({base: options.base, fetcher});
    await assert.rejects(exportBasicII(entry, source, broken(() => new Response('', {status: 404}))), /load/);
    await assert.rejects(loadBasicII(entry, broken(() => new Response(new Uint8Array(entry.sourceBytes)))), /verification/);
    await assert.rejects(loadBasicII(entry, broken(() => new Response(source + 'x'))), /Oversized/);
    await assert.rejects(loadBasicII({...entry, kind: 'tour'}, tracked), /Unknown/);
    await assert.rejects(loadBasicII(entry, {...options, signal: AbortSignal.abort()}), {name: 'AbortError'});
});

test('Edited programs use BASIC II line, target, string, DATA, assignment and size rules', () => {
    const body = source => [...tokenizeBasicII('10' + source, 4).slice(4, -2)];
    assert.deepEqual(body('GOTO 5000'), [0xe5, 32, 0x8d, 0x74, 0x48, 0x53]);
    assert.deepEqual(body('TIME=TIME'), [0xd1, 61, 0x91]);
    assert.deepEqual(body('PRINT"IF"'), [0xf1, 34, 73, 70, 34]);
    assert.deepEqual(body('DATA IF'), [0xdc, 32, 73, 70]);
    assert.deepEqual(body('REM IF'), [0xf4, 32, 73, 70]);
    assert.deepEqual(tokenizeBasicII('10END\r\n', 1), Uint8Array.of(13, 0, 10, 5, 0xe0, 13, 255));
    for (const bad of ['10END\n10END', '20END\n10END', '10Rück', '10P. 1', '10GOTO 40000', 'PRINT 1',
        '10REM' + 'x'.repeat(251), '', '32768END']) assert.throws(() => tokenizeBasicII(bad, 1), /BASIC II|ASCII/);
    const large = Array.from({length: 40}, (_, i) => (i + 1) + 'REM' + 'x'.repeat(224)).join('\n');
    assert.throws(() => tokenizeBasicII(large, 1), /space/);
    assert.ok(tokenizeBasicII(large, 4).length > 8704);
});

test('External Electron ROM loads the edited PIANO UEF and displays its new tempo',
    {skip: !process.env.ELKJS}, async () => {
        const choice = select('piano', 'standalone');
        const source = (await loadBasicII(choice, options)).replace('q%=150', 'q%=123');
        const cassette = await exportBasicII(choice, source);
        let visits = 0;
        function* commands () {
            yield 'MODE 6';
            assert.match((yield 'LOAD""').output, /PIANO\s+00/);
            assert.match((yield 'RUN').output, />$/);
            assert.equal(visits, 1);
        }
        await runPrompts(process.env.ELKJS, commands(), ({output}) => {
            assert.match(output, /123 BPM/);
            visits++;
            return 81;
        }, null, cassette.bytes);
    });

test('External Electron ROM matches all gallery program bytes and replays four browser-generated tours',
    {skip: !process.env.ELKJS}, async () => {
        const programs = [];
        for (const entry of basicIIEditions.filter(e => basicIIKind(e.kind) !== 'tour')) {
            const source = await loadBasicII(entry, options);
            const tape = await exportBasicII(entry, source, options);
            programs.push({entry, source, bytes: unpack(tape.bytes)[0].program});
        }
        function* compare () {
            yield 'MODE 6';
            for (const {entry, source, bytes} of programs) {
                yield 'NEW';
                for (const line of source.trimEnd().split('\n')) assert.equal((yield line).output, '>', line);
                const {memory, top} = yield 'PRINT TOP';
                const rom = Uint8Array.from({length: top - 3584}, (_, i) => memory.readmem(3584 + i, true));
                assert.deepEqual(bytes, rom, entry.filename);
            }
        }
        await runPrompts(process.env.ELKJS, compare());
        const editions = await ports();
        for (const language of ['en', 'de']) {
            for (const kind of ['tour', 'tour6502']) {
                const group = deck(editions, language);
                const entry = select('intro', kind, language);
                group.tape = (await exportBasicII(entry, await loadBasicII(entry, options), options)).bytes;
                const visits = basicIIVisits(entry);
                for (const file of [group.menu, ...group.visits]) {
                    const item = file === group.menu ? select('intro', 'standalone', language) :
                        visits.find(v => v.tapeName === file.id);
                    file.program = programs.find(p => p.entry === item).bytes;
                }
                const result = await replayTour(process.env.ELKJS, group);
                assert.equal(result.files.length, 37);
                assert.equal(result.files.reduce((n, f) => n + f.keys, 0), 223);
            }
        }
    });
