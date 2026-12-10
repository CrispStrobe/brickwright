// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {deck, build} from '../scripts/probe-electron-cassette.mjs';
import {ports} from '../scripts/probe-electron-basic-ii.mjs';
import {runPrompts} from '../scripts/probe-electron-memory.mjs';
import {catalogue, visitLines} from '../scripts/lib/electron-basic-ii-intro.mjs';
import {basicTape, collectionTape} from '../scripts/lib/electron-basic-ii-tape.mjs';

const editions = await ports();
const en = deck(editions, 'en');
const de = deck(editions, 'de');

test('Both INTRO listings offer only complete pairs, with stable menu numbers and unique MOS file names', async () => {
    assert.equal(en.visits.length, 13);
    assert.equal(de.visits.length, en.visits.length);
    const names = new Set();
    for (const {visits, menu} of [en, de]) {
        const listing = new URL('../examples/electron-cassette/' + menu.stem + '.bas', import.meta.url);
        assert.equal((await readFile(listing, 'utf8')).replaceAll('\r\n', '\n'), menu.lines.join('\n') + '\n');
        assert.equal(visits[0].item.number, 3);
        assert.equal(visits.at(-1).item.number, 19);
        for (const {id, item, lines, edition} of visits) {
            assert.match(id, /^[a-z]{1,10}$/);
            assert.ok(!names.has(id));
            names.add(id);
            assert.equal(edition.lines[2], '3END');
            assert.ok(lines[2].includes('S%=S% OR ' + (1 << (item.number - 1)) + ':'));
            assert.ok(lines[2].endsWith('MODE 6:CHAIN"INTRO"'));
            assert.equal(lines.length, edition.lines.length);
            assert.ok(item.card.slice(0, 2).every(text => text.length <= 20));
            assert.ok(item.card.slice(2).every(text => text.length <= 37));
            assert.ok(menu.lines.some(line => line.includes('DATA ' + item.number + ',"' + item.id.toUpperCase() + '"')));
            if (edition.id === 'clock') assert.ok(lines.some(line => line.includes('K%=g%:V%=')));
        }
        for (const {lines} of [menu, ...visits]) {
            const numbers = new Set(lines.map(line => line.match(/^\d+/)[0]));
            assert.equal(numbers.size, lines.length);
            for (const line of lines) {
                assert.match(line, /^\d+[ -~]+$/);
                assert.ok(line.length <= 255);
                for (const match of line.replace(/"[^"]*"/g, '').matchAll(/(?:GOTO|THEN) (\d+)\b/g)) {
                    assert.ok(numbers.has(match[1]), line);
                }
            }
        }
    }
    assert.throws(() => catalogue(editions.slice(1)), /Missing/);
    assert.throws(() => catalogue([...editions, editions[0]]), /duplicate/);
    assert.throws(() => catalogue([...editions, {id: 'unknown'}]), /catalogue/);
    assert.throws(() => visitLines({lines: [], id: 'clock'}, []), /exit/);
});

test('Tour leaders and blocks survive the join, with a single UEF header and a fresh INTRO after each activity', () => {
    const files = [en.menu, ...en.visits.flatMap(visit => [visit, en.menu])]
        .map(({id}, i) => ({id, program: Buffer.from([i, 13, 255])}));
    const tape = collectionTape(files);
    assert.equal(tape.indexOf('UEF File!', 1), -1);
    let offset = 12;
    for (const {id, program} of files) {
        const data = basicTape(id, program).subarray(12);
        assert.deepEqual(data, tape.subarray(offset, offset + data.length));
        offset += data.length;
    }
    assert.equal(tape.length, offset);
    assert.throws(() => collectionTape([]), /Empty/);
});

test('Swap UEFs, revisit CLOCK in German and retain the time, visit count and selection across CHAIN',
    {skip: !process.env.ELKJS}, async () => {
        const checkout = process.env.ELKJS;
        // Build just the tapes in this journey using the full menu.
        for (const group of [en, de]) {
            await build(checkout, {...group, visits: group.visits.filter(v => ['piano', 'clock'].includes(v.edition.id))});
        }
        const enClock = en.visits.find(v => v.edition.id === 'clock');
        const deClock = de.visits.find(v => v.edition.id === 'clock');
        const dePiano = de.visits.find(v => v.edition.id === 'piano');
        const steps = [];
        const key = (value, text = '', mount) => steps.push({value, text, mount});
        const enter = (text, mount) => key('\r', text, mount);
        key('h', '* visited 0/13');
        key(' ', 'TWO WAYS TO PLAY');
        key('+'); key('-', 'Return for day 59');
        key('9'); key('9'); enter();
        key('3', 'Choose a listed number.');
        key('\x7f'); key('3'); enter(); key('m', 'visit/PIANO.uef');
        key('1'); enter(); enter('visit/CLOCK.uef', enClock);
        key('Q', '14:23:00');
        key('l', '* visited 1/13');
        key('3', '* besucht 1/13'); enter(); enter('visit/de-PIANO.uef', dePiano);
        key('A', 'PIANO'); key('Q', 'Tonhoehe 53');
        key('1', '* besucht 2/13'); enter(); enter('visit/de-CLOCK.uef', deClock);
        key('Q', 'Folge den Zeigern');
        key('Q', '* besucht 2/13');
        function* commands () {
            yield 'MODE 6';
            assert.match((yield 'LOAD""').output, /INTRO\s+00/);
            let result = yield 'RUN';
            for (const input of ['14', '23', '0']) {
                assert.doesNotMatch(result.output, / at line \d+|>$/);
                result = yield input;
            }
            assert.equal(steps.length, 0, result.output.slice(-180));
            assert.match(result.output, />$/);
            const state = yield 'PRINT S%,T%,Z%,K%,V%';
            assert.deepEqual(state.output.match(/\d+/g), ['0', '0', '0', '0', '0']);
        }
        let offset = 0;
        await runPrompts(checkout, commands(), ({output, mount}) => {
            const step = steps.shift();
            assert.ok(step, output.slice(-100));
            const screen = output.slice(offset);
            assert.ok(screen.includes(step.text), 'Missing ' + step.text + ' in ' + screen.slice(-200));
            if (step.text === 'Folge den Zeigern') {
                const time = screen.slice(screen.lastIndexOf('Folge den Zeigern')).match(/14:(\d\d):(\d\d)/);
                assert.ok(time, 'Expected the original hour after two tape changes');
                const elapsed = (Number(time[1]) - 23) * 60 + Number(time[2]);
                assert.ok(elapsed > 0 && elapsed < 300, 'Expected minutes of tape travel, got ' + elapsed + ' s');
            }
            if (step.mount) mount(step.mount.tape);
            offset = step.mount ? 0 : output.length;
            return step.value.charCodeAt(0);
        }, null, en.menu.tape);
    });
