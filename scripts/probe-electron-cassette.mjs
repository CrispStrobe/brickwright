#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Build two sequential tours and a set of two-file visitor tapes. The
// Electron's ROM carries out every LOAD and CHAIN in the optional replay.
import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {ports} from './probe-electron-basic-ii.mjs';
import {asciiText} from './probe-electron-profiles.mjs';
import {runPrompts} from './probe-electron-memory.mjs';
import {collectionTape} from './lib/electron-basic-ii-tape.mjs';
import {catalogue, introLines, visitLines} from './lib/electron-basic-ii-intro.mjs';

const page = 3584;
const bytes = ({memory, top}) => Uint8Array.from({length: top - page}, (_, i) => memory.readmem(page + i, true));

export function deck (editions, language) {
    const items = catalogue(editions);
    const de = language === 'de';
    const prefix = de ? 'de-' : '';
    const menu = {id: 'intro', stem: prefix + 'intro', lines: introLines(items, language)};
    const visits = items.map(item => {
        const edition = editions.find(e => e.id === item.id && e.language === language);
        return {id: (de ? 'd' : 'e') + item.code, stem: 'visit/' + prefix + item.id.toUpperCase(),
            lines: visitLines(edition, items), item, edition};
    });
    return {language, menu, visits, stem: prefix + 'tour'};
}

function* tokenize (programs) {
    yield 'MODE 6';
    assert.equal(Number((yield 'PRINT PAGE').output.match(/\d+/)[0]), page);
    for (const program of programs) {
        yield 'NEW';
        for (const line of program.lines) assert.equal((yield line).output, '>', line);
        program.program = bytes(yield 'PRINT TOP');
        assert.deepEqual([...program.program.slice(-2)], [13, 255]);
    }
}

export async function build (checkout, group) {
    const {menu, visits} = group;
    await runPrompts(checkout, tokenize([menu, ...visits]));
    menu.tape = collectionTape([menu]);
    for (const visit of visits) visit.tape = collectionTape([visit, menu]);
    group.tape = collectionTape([menu, ...visits.flatMap(visit => [visit, menu])]);
}

function* playback (inputs) {
    yield 'MODE 6';
    yield 'NEW';
    const loaded = yield 'LOAD""';
    assert.match(loaded.output, /INTRO\s+00/);
    let state = yield 'RUN';
    while (inputs.length) {
        assert.equal(inputs[0].line, true, state.output.slice(-180));
        assert.doesNotMatch(state.output, / at line \d+|>$/);
        state = yield inputs.shift().text;
    }
    assert.match(state.output, />$/);
    assert.doesNotMatch(state.output, / at line \d+/);
    const after = yield 'PRINT Z%,S%,T%,U%,V%,K%';
    assert.deepEqual(after.output.match(/\d+/g), Array(6).fill('0'));
    const cursor = yield 'A%=4:X%=0:Y%=0:PRINT (USR(&FFF4) AND &FF00) DIV 256';
    assert.equal(cursor.output.trim().replace(/\s*>$/, ''), '0');
}

export async function replayTour (checkout, {menu, visits, language, tape}, progress = () => {}) {
    const de = language === 'de';
    const inputs = [{key: 'G', file: menu, anchors: [de ? 'KASSETTEN' : 'CASSETTES']}];
    let previous = [];
    for (const [index, visit] of visits.entries()) {
        const {edition, item} = visit;
        inputs.push({key: '\r', file: menu, anchors: [...previous, item.card[de ? 3 : 2],
            (de ? 'RUNDGANG   ' : 'GUIDED TOUR   ') + (index + 1) + '/' + visits.length]});
        // CLOCK and BIORHYTHMS begin with an OSWORD line prompt.
        if (edition.input.startsWith('\r')) inputs.push({line: true, text: ''});
        const keys = edition.input.replace(/^\r/, '');
        for (const [i, key] of [...keys].entries()) inputs.push({key, file: i ? null : visit});
        previous = edition.id === 'bye' ? [
            (de ? 'Programme besucht   ' : 'Activities visited   ') + index + ' / ' + index
        ] : edition.anchors.map(asciiText);
    }
    inputs.push({key: 'Q', file: menu, anchors: [...previous, de ? 'Rundgang beendet!' : 'Tour complete!',
        (de ? '* besucht ' : '* visited ') + visits.length + '/' + visits.length]});
    const files = [];
    const sounds = [];
    let start = 0;
    await runPrompts(checkout, playback(inputs), state => {
        const step = inputs.shift();
        const {stack, free, output} = state;
        assert.ok(step?.key, 'Unexpected key request: ' + output.slice(-160));
        if (step.file) {
            const file = step.file;
            const screen = output.slice(start);
            for (const text of step.anchors || []) {
                assert.ok(screen.includes(text), 'Missing ' + text + ' before ' + file.stem + ' ' + screen.slice(-320));
            }
            assert.equal(state.top - page, file.program.length, 'Unexpected program instead of ' + file.stem);
            assert.deepEqual(bytes(state), file.program, file.stem);
            // G and the first confirmation card belong to the same
            // loaded INTRO. Later cards follow a new CHAIN each time.
            if (files.at(-1)?.file !== file.stem) {
                files.push({file: file.stem, bytes: file.program.length, keys: 0, minimumFreeAtKey: stack - free});
                progress(file.stem);
            }
            start = file === menu ? output.length : 0;
        }
        assert.ok(stack > free && free >= state.top);
        const entry = files.at(-1);
        entry.keys++;
        entry.minimumFreeAtKey = Math.min(entry.minimumFreeAtKey, stack - free);
        return step.key.charCodeAt(0);
    }, sound => sounds.push(sound), tape);
    assert.equal(files.length, visits.length * 2 + 1);
    assert.deepEqual(sounds.slice(0, 2).map(sound => sound[2]), [53, 61]);
    return {language, bytes: tape.length, files, sounds};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const {values} = parseArgs({options: {
        out: {type: 'string'}, elkjs: {type: 'string'}, language: {type: 'string'}
    }});
    if (values.language && !['en', 'de'].includes(values.language)) throw Error('Choose en or de');
    const editions = await ports();
    const reports = [];
    if (values.out) {
        await mkdir(values.out);
        await mkdir(join(values.out, 'visit'));
    }
    for (const language of values.language ? [values.language] : ['en', 'de']) {
        const group = deck(editions, language);
        const {menu, visits, stem} = group;
        if (values.elkjs) await build(values.elkjs, group);
        if (values.out) {
            const write = (name, content) => writeFile(join(values.out, name), content, {flag: 'wx'});
            for (const item of [menu, ...visits]) {
                await write(item.stem + '.bas', item.lines.join('\n') + '\n');
                if (values.elkjs) {
                    await write(item.stem + '.bbc', item.program);
                    await write(item.stem + '.uef', item.tape);
                }
            }
            if (values.elkjs) await write(stem + '.uef', group.tape);
        }
        reports.push(values.elkjs ? await replayTour(values.elkjs, group, name => console.error('Loaded', name)) :
            {language, order: visits.map(v => v.stem)});
    }
    console.log(JSON.stringify(reports, null, 2));
}
