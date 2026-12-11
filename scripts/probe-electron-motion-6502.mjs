#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir, writeFile} from 'node:fs/promises';
import {join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {tokenizeBasicII} from '../overlay/scratch-gui/src/lib/bw-basic/electron-basic-ii-tokenize.js';
import {motionEdition} from './lib/electron-motion-6502.mjs';
import {basicTape} from './lib/electron-basic-ii-tape.mjs';
import {ports} from './probe-electron-basic-ii.mjs';
import {runPrompts} from './probe-electron-memory.mjs';

const digest = value => createHash('sha256').update(value, 'latin1').digest('hex');
const bytes = (memory, start, size) =>
    Buffer.from(Array.from({length: size}, (_, i) => memory.readmem(start + i, true)));

async function journey (checkout, edition, tape) {
    const lander = edition.id === 'marslander';
    const keys = lander ? 'QZZZR2Q' : 'LVJFLTIJNLFEQ';
    const frames = [];
    const signatures = [];
    const sounds = [];
    let freeAtKey = Infinity;
    let program;
    function* command (line) {
        const state = yield line;
        assert.doesNotMatch(state.output, / at line \d+|No room|No such|Mistake|Syntax error/,
            edition.name + ' ' + program?.length + ' ' + line + ' ' + state.output.slice(-100));
        assert.match(state.output, />$/);
        // Q may cross the five-centisecond redraw threshold after the
        // last input. Compare the initial display at the key request and
        // the complete cursor restore and sign-off after the optional redraw.
        if (lander && line === 'RUN') {
            const end = state.output.lastIndexOf('\x17\x01\x01');
            assert.ok(end >= 0);
            assert.ok(state.output.includes(edition.language === 'de' ? 'Marskurier beendet.' : 'Mars courier signed off.'));
            signatures.push(digest(state.output.slice(end)));
        } else signatures.push(digest(state.output));
        return state;
    }
    function* commands () {
        yield 'MODE 6';
        if (tape) assert.match((yield 'LOAD""').output, new RegExp(edition.id.toUpperCase() + '\\s+00'));
        else for (const line of edition.lines) assert.equal((yield line).output, '>', line);
        const state = yield* command('RUN');
        assert.equal(state.himem, 0x5800);
        assert.equal(frames.length, lander ? 1 : keys.length);
        // After Q, disable the blinking MOS text cursor just as both games do.
        // Otherwise identical frames can differ in one flashing character cell.
        yield* command('VDU 23,1,0;0;0;0;:@%=0');
        if (lander) {
            // Invoke the lab directly so the timer never inserts a variable
            // number of flight updates when returning from it.
            yield* command('bh%=FALSE:PROCbt:PROCfc');
            assert.equal(frames.length, keys.length);
            yield* command('PROCbt:an%=TRUE:cc%=TRUE');
            let batch;
            for (let i = 0; i < 45; i++) {
                batch = yield* command('FOR N%=1 TO 10:PROCfg:NEXT:PROCai:A%=GET:PRINT INT(x);" ";INT(y);" ";e%;" ";aj%;" ";bu%');
            }
            assert.match(batch.output, /315 186 1 1 3192/);
            // Exercise an inclined ascent, wrapped survey coordinates, a ceiling
            // crash and a pad-edge contact. No time sampling between physics steps.
            for (const setup of ['PROCbt:PROCbc("X"):PROCbc("B")', 'PROCbt:af%=1:PROCcw:x=1279',
                'PROCbt:y=939.9:t=20', 'PROCbt:x=220:y=186:t=-1']) {
                yield* command(setup);
                yield* command('FOR N%=1 TO 10:PROCfg:NEXT:A%=GET:PRINT x;" ";y;" ";e%;" ";al%');
            }
        } else {
            const de = edition.language === 'de';
            assert.ok(state.output.includes(de ? 'F Trennung bei 12' : 'F first split 12'));
            // Compare all 51 trajectory samples, cell indices and turn flags,
            // then repeat with a head-on collision on the top road.
            for (const crash of [false, true]) {
                if (crash) {
                    yield* command('CLS:z=FALSE:PROCbp:b=10:c=12:j=12:k=12:ed=2:ready=FALSE:ac=1:PROCar:A%=GET');
                }
                const result = yield* command('PRINT ca:FOR N%=1 TO 3:PRINT an%(N%);" ";cc%(N%);" ";dm%(N%):NEXT');
                if (crash) assert.match(result.output, /\b[12]\s+0\s+1\b/);
                const ptr = yield 'PRINT paths%;" ";bb%;" ";cd%';
                const addresses = ptr.output.match(/\d+/g).map(Number);
                assert.equal(addresses.length, 3);
                addresses.forEach((start, i) => {
                    const table = bytes(ptr.memory, start, [204, 68, 51][i]);
                    // Every fourth slot in bb% is unused. DIM need not initialise it.
                    signatures.push(digest(i === 1 ? table.filter((_, j) => j % 4) : table));
                });
            }
        }
    }
    await runPrompts(checkout, commands(), ({memory, top, stack, free, output, frames: elapsed}) => {
        if (!program) program = Uint8Array.from(bytes(memory, 0xe00, top - 0xe00));
        signatures.push(digest(bytes(memory, 0x5800, 10240)), digest(output));
        freeAtKey = Math.min(freeAtKey, stack - free);
        frames.push(elapsed);
        return keys.charCodeAt(frames.length - 1) || 81;
    }, sound => sounds.push(sound), tape);
    assert.equal(frames.length, keys.length + (lander ? 49 : 1));
    assert.ok(freeAtKey > 0);
    assert.deepEqual(program, tokenizeBasicII(edition.lines.join('\n'), 4));
    const timed = lander ? frames.slice(keys.length, keys.length + 45) : [frames[1], frames[10]];
    return {program, signatures, sounds, stats: {
        bytes: program.length, freeAtKey, startup: frames[0], frames: timed.reduce((a, b) => a + b, 0),
        ...(lander ? {peak: Math.max(...timed)} : {streets: timed[0], rings: timed[1]})
    }};
}

export async function benchmark (checkout, base) {
    const edition = motionEdition(base);
    const before = await journey(checkout, base);
    const packed = await journey(checkout, motionEdition(base, true));
    const after = await journey(checkout, edition);
    const tape = basicTape(base.id, after.program);
    const replay = await journey(checkout, edition, tape);
    for (const trial of [packed, after, replay]) {
        assert.deepEqual(trial.signatures, before.signatures);
        assert.deepEqual(trial.sounds, before.sounds);
    }
    assert.deepEqual(replay.program, after.program);
    assert.ok(after.stats.frames < packed.stats.frames);
    return {edition, tape, report: {name: base.name, before: before.stats, packed: packed.stats,
        after: after.stats, replay: replay.stats}};
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    const {values: {elkjs, out}} = parseArgs({options: {elkjs: {type: 'string'}, out: {type: 'string'}}});
    if (!elkjs) throw Error('Provide --elkjs with the pinned checkout');
    if (out) await mkdir(out);
    for (const original of (await ports()).filter(p => ['marslander', 'dodgems'].includes(p.id))) {
        const {edition, tape, report} = await benchmark(elkjs, original);
        if (out) {
            await writeFile(join(out, edition.name + '.bas'), edition.lines.join('\n') + '\n', {flag: 'wx'});
            await writeFile(join(out, edition.name + '.uef'), tape, {flag: 'wx'});
        }
        console.log(JSON.stringify(report));
    }
}
