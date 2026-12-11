#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Share the opt-in visitor and project sources with the 6502 gallery rows.
import assert from 'node:assert/strict';
import {mkdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {tokenizeBasicII} from '../overlay/scratch-gui/src/lib/bw-basic/electron-basic-ii-tokenize.js';
import {projectEdition, shortSymbols} from './lib/electron-basic-ii-projects.mjs';
import {basicTape, collectionTape} from './lib/electron-basic-ii-tape.mjs';
import {motionEdition} from './lib/electron-motion-6502.mjs';
import {ports} from './probe-electron-basic-ii.mjs';
import {deck, replayTour} from './probe-electron-cassette.mjs';
import {waveEdition} from './probe-electron-wave-6502.mjs';

export const activities = ['biorhythms', 'marslander', 'dodgems'];
export const program = edition => tokenizeBasicII(edition.lines.join('\n'), edition.mode);

// Apply the cassette editor first, before packing the dispatcher or leaving
// gaps in the line numbers. This preserves its exact jump destinations.
export function trafficProject (base) {
    assert.equal(base.id, 'dodgems');
    // Keep room for the prediction lab after clearing eight boards.
    // Reuse the file editions' renamer after inserting all assembly labels.
    const project = motionEdition(projectEdition(base));
    return {...project, lines: shortSymbols(project.lines)};
}

function visitor (base) {
    if (base.id === 'biorhythms') return waveEdition(base);
    if (!activities.includes(base.id)) return base;
    const edition = motionEdition(base);
    // The standalone speed trials can use all 26 static integer slots.
    // INTRO keeps its clock, language, menu and tour state across CHAIN.
    // BASIC II's LOCAL restores them when PROCmain returns, just before line 3.
    const {lines} = edition;
    assert.equal(lines[3], '4DEF PROCmain');
    assert.match(lines[4], /^5LOCAL/);
    const slots = base.id === 'marslander' ? 'K%,R%,S%,T%,U%,V%,W%,Z%' : 'K%';
    lines[4] = lines[4].replace('5LOCAL', '5LOCAL ' + slots + ',');
    return edition;
}

export function acceleratedDeck (editions, language) {
    return deck(editions.map(visitor), language);
}

export function trialDeck (editions, language) {
    const group = acceleratedDeck(editions, language);
    const {menu, visits} = group;
    menu.program = program({...menu, mode: 1});
    for (const visit of visits) {
        visit.program = program({...visit, mode: visit.edition.mode});
        visit.tape = collectionTape([visit, menu]);
    }
    group.tape = collectionTape([menu, ...visits.flatMap(visit => [visit, menu])]);
    return group;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const {values: {out, elkjs}} = parseArgs({options: {out: {type: 'string'}, elkjs: {type: 'string'}}});
    if (!out && !elkjs) throw Error('Provide --out for trial tapes or --elkjs for the external tour replay');
    const editions = await ports();
    if (out) {
        await mkdir(out);
        await mkdir(join(out, 'visit'));
        await mkdir(join(out, 'project'));
    }
    for (const language of ['en', 'de']) {
        const group = trialDeck(editions, language);
        if (out) {
            const write = (stem, bytes) => writeFile(join(out, stem), bytes, {flag: 'wx'});
            const save = async (stem, lines, tape) => {
                await write(stem + '.bas', lines.join('\n') + '\n');
                await write(stem + '.uef', tape);
            };
            await write(group.stem + '.uef', group.tape);
            for (const {stem, lines, tape} of group.visits) await save(stem, lines, tape);
            await save(group.menu.stem, group.menu.lines, collectionTape([group.menu]));
            const project = trafficProject(editions.find(e => e.id === 'dodgems' && e.language === language));
            await save('project/' + project.name, project.lines, basicTape(project.id, program(project)));
        }
        if (elkjs) console.log(JSON.stringify(await replayTour(elkjs, group)));
    }
}
