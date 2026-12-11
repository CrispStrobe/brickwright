// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {createAssemblySession} from '../src/assembler/session.mjs';
import {expandedWorkshops} from '../examples/assembler/electron-expanded.mjs';
import {starterWorkshops} from '../examples/assembler/electron-starter.mjs';

const options = {machine: 'electron'};
const byId = (id, lang = 'en') => expandedWorkshops.find(w => w.id === id && w.lang === lang);
const examples = {
    clock: [35, 35, {'clockView%': 2, 'clockSeconds%': 36575}],
    sketch: [2, 2, {'sketchCount%': 3, 'sketchX%': 672}],
    piano: [53, 53, {'pianoTotal%': 3, 'pianoBlind%': -1, 'pianoLength%': 2}],
    marslander: [0, 7, {'expedition%': -1, angle: 7}],
    keyboard: [115, 0, {'typingErrors%': 1, 'reportAction$': 'Q'}],
    dodgems: [1, 1, {'rings%': -1, 'otherBest%': 1, 'shift%': 1, 'score%': 9}],
    biorhythms: [1, 23, {'datePointer%': 738968, 'dateSpan%': 7}],
    gomoku: [10, 10, {'moves%': 2, 'size%': 19}],
    message: [108, 76, {'deckPos%': 40}],
    patterns: [3, 3, {'patternFamily%': 4, 'patternSaved%': -1}],
    bugzap: [156, 156, {'challenge%': -1, 'shots%': 1}],
    island: [4, 4, {'islandLight%': 2, 'islandWind%': -1, 'islandBoatVisible%': -1}],
    planets: [4, 32, {'planetTarget%': 4, 'planetView%': 0}],
    greeter: [97, 65, {'greeterCount%': 1, 'greeterLine%': 1}],
    rivergame: [0, 1, {'riverStatus%': 3, 'riverMoves%': 7}],
    turtle: [2, 2, {'turtleGrid%': -1, turtleX: 6, turtleY: 4, 'otherLines%': 4, 'turtleLines%': 2}],
    solver: [113, 81, {'mazeCursorX%': 2, 'mazeCursorY%': 2, 'mazeVisited%': 1}],
    bye: [81, 81, {'byeWords$': 'Hello!', 'byeInk%': 3}],
    intro: [3, 2, {'starter$': 'piano'}]
};

function run(source, input = '', live = false, extra = {}) {
    const vm = createAssemblyInterpreter(source, {...options, ...extra, live, input: live ? '' : input});
    let index = 0, count = 0, writes = 0;
    for (const e of vm.events) {
        if (e.step?.writes.some(w => w.address === 0x72)) writes++;
        if (++count > 250000) assert.fail('Did not finish within the replay budget');
        if (e.kind !== 'input') continue;
        if (e.mode === 'wait') vm.feed({elapsedCs: e.remainingCs});
        else {
            assert.ok(index < input.length, 'Unexpected input on line ' + e.line);
            vm.feed({input: input[index++], elapsedCs: 1});
        }
    }
    if (live) assert.equal(index, input.length);
    return {...vm.snapshot(), writes};
}

test('two independent English and German sets have distinct gallery titles and the same activity ids', () => {
    assert.equal(expandedWorkshops.length, 38);
    assert.equal(new Set([...starterWorkshops, ...expandedWorkshops].map(w => w.title)).size, 76);
    for (const lang of ['en', 'de']) {
        const ids = rows => rows.filter(w => w.lang === lang).map(w => w.id).sort();
        assert.deepEqual(ids(expandedWorkshops), ids(starterWorkshops));
    }
});

for (const {id, lang, title, input, hint, source} of expandedWorkshops) {
    test(title + ' • scripted and one character at a time', () => {
        assert.match(hint, /&72/);
        assert.doesNotMatch(source, /^\s*(?:CHAIN|ON ERROR|MODE 9)\b/m);
        const [a, b, expected] = examples[id];
        for (const live of [false, true]) {
            const {memory, variables, arrays, electron, screen, writes} = run(source, input, live);
            assert.ok(writes > 0);
            assert.deepEqual([...memory.slice(0x72,0x74)], [a, b]);
            assert.equal(variables['lang%'], Number(lang === 'de'));
            for (const [name, value] of Object.entries(expected)) assert.equal(variables[name], value, name);
            assert.equal(screen.mode, 1);
            assert.ok(electron.pixels.some(Boolean) && electron.pixels.some(c => !c));
            if (id === 'keyboard') assert.deepEqual(arrays['learn%'].values.slice(1, 3), [2, 1]);
            if (id === 'greeter') assert.equal(arrays['visitor$'].values[0], 'Ada');
            if (id === 'piano') {
                assert.ok(electron.sound.notes.some(n => n.pitch === 61));
                assert.ok(String.fromCharCode(...screen.cells).includes(lang === 'de' ? 'NACH GEHÖR' : 'PLAY BY EAR'));
            }
            if (id === 'gomoku') assert.deepEqual(electron.sound.notes.map(n => n.pitch), [140, 116]);
            if (id === 'bugzap') assert.equal(electron.sound.notes[0].pitch, 176);
            if (id === 'intro') assert.deepEqual(electron.sound.notes.map(n => n.pitch), [53, 69, 81]);
            if (id === 'bye') assert.ok(electron.sound.notes.some(n => n.pitch === 81));
        }
    });
}

test('expanded INTRO validates each number, replays 18 and honours a language change and return mask', () => {
    const ids = Object.keys(examples).slice(0, 17).concat('', 'bye');
    const {source} = byId('intro');
    for (const [i, id] of ids.entries()) {
        const state = run(source, ' ' + (i + 1) + '\n' + (i === 17 ? 'Q' : ''));
        assert.equal(state.variables['starter$'], id);
    }
    assert.equal(run(source, ' 20\nQ\n').variables['starter$'], '');
    const switched = run(source, 'L piano\n', true);
    assert.equal(switched.variables['lang%'], 1);
    assert.equal(switched.variables['starter$'], 'piano');
    const returning = run(source, '19\n', true, {starterVisits: 4});
    assert.equal(returning.variables['starter$'], 'bye');
    assert.equal(returning.variables['S%'], 4);
    assert.equal(run(source, 'Q\n', true, {starterVisits: 4}).variables['starter$'], '');
});

async function advance(worker, input, watches = []) {
    let state = await worker.resume('continue', {input, watches});
    for (let n = 0; state.reason === 'slice' && n < 150; n++) state = await worker.resume('continue', {watches});
    assert.notEqual(state.reason, 'slice');
    return state;
}

for (const [id, input, before, after, byte] of [
    ['piano', 'A', 'ADC #0', 'ADC #48', 101],
    ['dodgems', 'W', 'EOR #0', 'EOR #2', 3],
    ['keyboard', '1A', 'EOR #0', 'EOR #32', 0],
    ['turtle', 'SQUARE\n', 'EOR #0', 'EOR #1', 3]
]) {
    test(id + ' • restore inside USR, step back, edit the operand and continue without restarting', async t => {
        const {source} = byId(id, 'de');
        const open = async () => {
            const worker = await createAssemblySession(source, {...options, live: true});
            t.after(() => worker.stop());
            return worker;
        };
        const worker = await open();
        assert.equal((await advance(worker)).reason, 'input');
        const stop = await advance(worker, input, [0x72]);
        assert.equal(stop.reason, 'write');
        const {checkpoint} = await worker.resume('checkpoint');
        const reopened = await open();
        const restored = await reopened.resume('restore', {checkpoint});
        assert.deepEqual(restored, {...stop, reason: 'restored'});
        assert.equal((await reopened.resume('back')).reason, 'back');
        assert.equal((await advance(reopened, '', [0x72])).reason, 'write');
        const patched = await reopened.resume('patch', {source: source.replace(before, after)});
        assert.equal(patched.reason, 'patch', patched.message);
        const result = await advance(reopened);
        assert.equal(result.reason, 'input');
        assert.equal(result.memory[0x73], byte);
        if (id === 'piano') assert.ok(result.electron.sound.notes.some(n => n.pitch === 101));
        if (id === 'dodgems') assert.equal(result.variables['want%'], 3);
        if (id === 'keyboard') assert.equal(result.variables['typingGood%'], 1);
        if (id === 'turtle') assert.deepEqual(result.arrays['turtleInk%'].values.slice(0, 4), [3, 3, 3, 3]);
        assert.equal((await advance(reopened, id === 'turtle' ? 'Q\n' : 'Q')).reason, 'end');
    });
}

test('PRIVATE declaration state is per interpreter, WHEN evaluates the full matching list, SWAP preserves bounds', () => {
    const source = `x%=20
a%=FNcounter:b%=FNcounter
CASE a% OF
  WHEN 1,FNcounter:ok%=TRUE
  OTHERWISE:ok%=FALSE
ENDCASE
c%=FNcounter
DIM first%(1),second%(2)
first%()=3,4:second%()=5,6,7
SWAP first%(),second%()
SWAP a%,b%
END
DEF FNcounter
PRIVATE x%
x%+=1
=x%`;
    for (let i = 0; i < 2; i++) {
        const {variables, arrays} = run(source);
        assert.deepEqual(variables, {'x%': 20, 'a%': 2, 'b%': 1, 'ok%': -1, 'c%': 4});
        assert.deepEqual(arrays['first%'], {bounds: [2], values: [5,6,7]});
        assert.deepEqual(arrays['second%'], {bounds: [1], values: [3,4]});
    }
    assert.throws(() => run('DIM a%(1),b$(1):SWAP a%(),b$()'), /Type mismatch/);
    assert.throws(() => run('DIM a%(16384)'), /Array cell limit/);
    assert.throws(() => [...createAssemblyInterpreter('DIM a%(8192)').events], /Array cell limit/);
});

test('VDU 5 advances across two glyphs without moving the text cursor and VDU 4 restores text', () => {
    const {screen, variables} = run(`MODE 1:VDU 23,224,128,0,0,0,0,0,0,0
GCOL 0,2:MOVE 128,512:VDU 5,224,224,4
left%=POINT(128,512):right%=POINT(160,512)
PRINT "ÄÖÜäöüß";
VDU 30:A%=135:letter%=(USR(&FFF4) DIV 256) AND 255`);
    assert.equal(variables['left%'], 2);
    assert.equal(variables['right%'], 2);
    assert.equal(variables['letter%'], 196);
    assert.equal(String.fromCharCode(...screen.cells.slice(0, 7)), 'ÄÖÜäöüß');
});

test('filled triangles, ellipses, horizontal spans and four-neighbour fills are clipped to the mapped screen', () => {
    const {variables} = run(`MODE 1
GCOL 0,1:MOVE -8,20:MOVE 56,20:PLOT 85,56,84
a%=POINT(28,32):b%=POINT(4,80)
GCOL 0,3:ELLIPSE FILL 160,120,32,12
c%=POINT(184,120):d%=POINT(160,136)
GCOL 0,2:RECTANGLE 200,100,100,100
GCOL 0,1:PLOT 77,232,132
e%=POINT(204,132):f%=POINT(232,128)
GCOL 0,3:PLOT 133,240,160
g%=POINT(208,144):h%=POINT(288,128):i%=POINT(304,160)
GCOL 0,0:PLOT 133,480,240`);
    assert.deepEqual(variables, {'a%': 1, 'b%': 0, 'c%': 3, 'd%': 0, 'e%': 1, 'f%': 0, 'g%': 3, 'h%': 0, 'i%': 0});
});

test('PIANO preserves the rest when the ear exercise is answered and DODGEMS finds the split', () => {
    const music = run(byId('piano').source, 'A S3A SQ', true);
    assert.equal(music.variables['pianoTry%'], 3);
    assert.equal(music.variables['pianoMiss%'], 0);
    assert.deepEqual(music.arrays['pianoScore%'].values.slice(0, 3), [321, 320, 323]);
    const driving = run(byId('dodgems').source, 'WTJILFVQ', true);
    assert.equal(driving.variables['split%'], 13);
    assert.equal(driving.variables['frame%'], 13);
    assert.equal(driving.variables['shown%'], 2);
});

test('KEYBOARD completes a drill with history, TURTLE reuses a saved recipe after undo', () => {
    const lesson = run(byId('keyboard').source, '1asdfjkl;1234567890\t9FHQ', true);
    assert.deepEqual(lesson.arrays['learn%'].values.slice(0, 3), [1, 18, 0]);
    assert.match(lesson.text, /HISTORY +Practice days 1\/28/);
    const recipe = run(byId('turtle', 'de').source, 'TO BOX REPEAT 4 [F N; L 90]\nDO BOX 80\nZ\nDO BOX 60\nQ\n', true);
    assert.equal(recipe.arrays['turtleNames$'].values[0], 'BOX');
    assert.equal(recipe.variables['turtleLines%'], 4);
    assert.equal(recipe.arrays.turtleToX.values[0], 700);
    assert.equal(recipe.variables['turtleHistoryCount%'], 1);
});

// Independent vertical model in SI units. Round only for comparison to
// guest storage, never between physics steps.
function approach(commands) {
    let down = 48, height = 8, fuel = 1;
    const frames = [];
    for (const key of commands) {
        const dt = 0.02;
        const active = key === 'B' && fuel > 1e-9;
        down += (24 - (active ? 72 : 0)) * dt;
        height = Math.max(0, height - down * dt);
        if (active) fuel -= 10 * dt;
        frames.push([Math.round(25 * down), Math.round(1250 * height), Math.round(5 * fuel),
            height > 0 ? 0 : down < 50 ? 1 : 2]);
        if (!height) break;
    }
    return frames;
}

function flightState({variables, memory}) {
    const view = new DataView(memory.buffer, memory.byteOffset, memory.byteLength);
    const cpu = [view.getInt16(0x74, true), view.getInt16(0x76, true), memory[0x78], memory[0x79]];
    assert.deepEqual(cpu, ['Down', 'Height', 'Fuel', 'Result'].map(name => variables['lab' + name + '%']));
    assert.equal(variables['labDiff%'], 0);
    return cpu;
}

test('MARSLANDER · compare every tick against SI physics including the last available thrust', () => {
    for (const lang of ['en', 'de']) {
        const {source} = byId('marslander', lang);
        for (const keys of ['NNNNNNNN', 'BBBBBBBBB', 'NBBNBNBNB']) {
            const expected = approach(keys);
            // Re-enter the prompt one key at a time so each display is observable.
            const vm = createAssemblyInterpreter(source, {...options, live: true});
            let tick = -1;
            for (const event of vm.events) {
                if (event.kind !== 'input') continue;
                if (tick < 0) vm.feed({input: 'F'});
                else {
                    const frame = vm.snapshot();
                    assert.equal(frame.variables['labTick%'], tick);
                    if (tick > 0) assert.deepEqual(flightState(frame), expected[tick - 1]);
                    vm.feed({input: tick < expected.length ? keys[tick] : 'Q'});
                }
                tick++;
            }
            assert.equal(tick, expected.length + 1);
        }
        // The comparison does not spend the pilot's fuel, award points or reset the route.
        const returned = run(source, 'EXf2fQ', true).variables;
        assert.equal(returned['expedition%'], -1);
        assert.equal(returned.angle, 7);
        assert.equal(returned.fuel, 100);
        assert.equal(returned['score%'], 0);
        assert.equal(returned['historyCount%'], 0);
    }
});

test('MARSLANDER · exact contact, strict 50 m/s cut-off and signed upward velocity', () => {
    const {source} = byId('marslander');
    for (const speed of [1249, 1250, 1251]) {
        const edited = source.replace('labDown%=1200:labHeight%=10000', 'labDown%=' + (speed - 12) + ':labHeight%=' + speed);
        assert.deepEqual(flightState(run(edited, 'FNQ')), [speed, 0, 5, speed < 1250 ? 1 : 2]);
    }
    const upward = source.replace('labDown%=1200', 'labDown%=8');
    assert.deepEqual(flightState(run(upward, 'FBQ')), [-16, 10016, 4, 0]);
    assert.deepEqual(flightState(run(upward, 'FBNNQ')), [8, 10012, 4, 0]);
});

test('MARSLANDER · measure BASIC statements and guest instructions separately for the same controls', t => {
    const {source} = byId('marslander');
    const lines = source.split('\n');
    const begin = lines.indexOf('DEF PROCflightBasic(burn%)') + 1, end = lines.indexOf('ENDPROC', begin) + 1;
    assert.ok(begin > 0 && end > begin);
    for (const [key, steps, instructions, cycles] of [
        ['N', 5, 26, 72], ['B', 7, 36, 95], ['1', 42, 211, 584], ['2', 58, 298, 796]
    ]) {
        const vm = createAssemblyInterpreter(source, {...options, input: 'F' + key + 'Q'});
        let basic = 0, cpu = 0, clocks = 0;
        for (const event of vm.events) {
            if (event.kind === 'basic' && event.line > begin && event.line <= end) basic++;
            if (event.step) {
                assert.equal(lines[event.step.line - 1], 'CALL flight%');
                cpu++;
                clocks += event.step.after.cycles - event.step.before.cycles;
            }
        }
        const wanted = approach(key === '1' ? 'N'.repeat(12) : key === '2' ? 'B'.repeat(12) : key);
        const frame = vm.snapshot();
        assert.deepEqual(flightState(frame), wanted.at(-1));
        assert.equal(frame.variables['labTick%'], wanted.length);
        // Different units. These counts do not measure a hardware speedup.
        t.diagnostic('F' + key + ': ' + basic + ' BASIC statements, ' + cpu + ' guest instructions, ' + clocks + ' modelled cycles');
        assert.deepEqual([basic, cpu, clocks], [steps, instructions, cycles]);
    }
});

test('MARSLANDER · live gravity edit records the first difference until reset', async t => {
    const {source} = byId('marslander');
    const session = await createAssemblySession(source, {...options, live: true});
    t.after(() => session.stop());
    const entered = await advance(session, 'FN', [0x7a]);
    assert.equal(entered.reason, 'write');
    assert.equal(entered.lastStep.text, 'STA $7A');
    const patch = await session.resume('patch', {source: source.replace('ADC #12', 'ADC #6')});
    assert.equal(patch.reason, 'patch', patch.message);
    const frame = await advance(session, '', [0x79]);
    assert.equal(frame.reason, 'write');
    assert.equal(frame.memory[0x74], 1206 & 255);
    const next = await advance(session, 'N');
    assert.equal(next.variables['labDown%'], 1224);
    assert.equal(next.variables['cpuDown%'], 1212);
    assert.equal(next.variables['labDiff%'], 1);
    assert.deepEqual(flightState(await advance(session, 'R')), [1200, 10000, 5, 0]);
    assert.equal((await advance(session, 'Q')).reason, 'end');
});
