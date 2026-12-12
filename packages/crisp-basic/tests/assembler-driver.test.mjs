// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {createAssemblySession} from '../src/assembler/session.mjs';
import {expandedWorkshops} from '../examples/assembler/electron-expanded.mjs';

const sourceFor = lang => expandedWorkshops.find(w => w.id === 'dodgems' && w.lang === lang).source;
const options = {machine: 'electron'};

function drive(source, input) {
    const lines = source.split('\n');
    const start = lines.indexOf('DEF PROCdriverBasic(command%)') + 1;
    const end = lines.indexOf('DEF FNdriverHit$(hit%)') + 1;
    assert.ok(start > 0 && end > start);
    const vm = createAssemblyInterpreter(source, {...options, input});
    let basic = 0, instructions = 0, cycles = 0;
    for (const event of vm.events) {
        if (event.kind === 'basic' && event.line > start && event.line < end) basic++;
        if (event.step && lines[event.step.line - 1] === 'CALL driver%') {
            instructions++;
            cycles += event.step.after.cycles - event.step.before.cycles;
        }
    }
    return {...vm.snapshot(), counts: [basic, instructions, cycles]};
}

test('DODGEMS · compare both drivers with the exit graph at every street cell', () => {
    // Build undirected edges along each of the eight roads, independently
    // of both the 6502 masks and the BASIC coordinate predicate.
    const graph = new Map();
    for (const [starts, length, direction, stride] of [
        [[0, 76, 152, 228], 18, 0, 1], [[0, 6, 12, 18], 12, 1, 19]
    ]) {
        for (const start of starts) {
            for (let n = 0; n < length; n++) {
                const a = start + n * stride, b = a + stride;
                if (!graph.has(a)) graph.set(a, []);
                if (!graph.has(b)) graph.set(b, []);
                graph.get(a)[direction] = b;
                graph.get(b)[direction + 2] = a;
            }
        }
    }
    assert.equal(graph.size, 112);
    // Inject just the loop into the exported listing. Each tick still
    // runs both real routines and their first-difference check.
    const source = sourceFor('en').replace('PROCmain\nEND', `PROCsetup
PROCnew
mismatches%=0
FOR y%=0 TO 12
  FOR x%=0 TO 18
    IF FNroad(x%,y%) THEN
      FOR heading%=0 TO 3
        FOR queue%=0 TO 3
          PROCdriverReset
          driveCell%=x%+19*y%:?&74=driveCell%
          driveDir%=heading%:?&75=heading%
          PROCdriverPair(MID$("DWAS",queue%+1,1))
          mismatches%+=driveDiff%
        NEXT
      NEXT
    ENDIF
  NEXT
NEXT
END`);
    const vm = createAssemblyInterpreter(source, {...options, maxStatements: 300000, maxInstructions: 150000});
    const cells = [];
    for (const event of vm.events) {
        for (const w of event.step?.writes ?? []) if (w.address === 0x74) cells.push(w.value);
    }
    assert.equal(vm.snapshot().variables['mismatches%'], 0);
    const expected = [];
    for (const cell of [...graph.keys()].sort((a, b) => a - b)) {
        const exits = graph.get(cell);
        for (let heading = 0; heading < 4; heading++) {
            for (let queue = 0; queue < 4; queue++) expected.push(exits[queue] ?? exits[heading] ?? cell);
        }
    }
    assert.deepEqual(cells, expected);
});

test('DODGEMS · same cell, swapped cells and queued turn, in English and German', t => {
    for (const lang of ['en', 'de']) {
        for (const [key, tape, path, patrol, hit, counts] of [
            ['1', 'DNN', [82, 83, 84, 85], 85, 1, [74, 119, 345]],
            ['2', 'WSDNN', [82, 101, 82, 83, 84, 85], 84, 2, [121, 201, 578]],
            ['3', 'WNDNNNNNNN', [82, 101, 120, 139, 158, 159, 160, 161, 162, 163, 164], 80, 0, [234, 394, 1156]]
        ]) {
            const source = sourceFor(lang);
            const frame = drive(source, 'C' + key + 'Q');
            const recorded = drive(source, 'C' + tape.toLowerCase() + 'PQ');
            for (const {variables, arrays, memory} of [frame, recorded]) {
                assert.equal(variables['driveTape$'], tape);
                assert.equal(variables['driveDiff%'], 0);
                assert.equal(variables['driveTick%'], tape.length);
                assert.equal(variables['driveRed%'], patrol);
                assert.equal(variables['driveHit%'], hit);
                assert.deepEqual([...memory.slice(0x77, 0x7a)], [patrol, hit, tape.length]);
                for (const name of ['drivePath%', 'cpuPath%']) {
                    assert.deepEqual(arrays[name].values.slice(0, path.length), path);
                }
            }
            assert.deepEqual(frame.counts, counts);
            assert.deepEqual(recorded.counts, counts.map(n => n * 2));
            if (lang === 'en') t.diagnostic(tape + ' · ' + counts[0] + ' BASIC events, ' +
                counts[1] + ' guest instructions, ' + counts[2] + ' modelled cycles');
        }
    }
});

test('DODGEMS · replay boundaries, blocked exit, patrol reversal and suspended game', () => {
    const source = sourceFor('en');
    const empty = drive(source, 'C1WNPRPQ');
    assert.equal(empty.variables['driveTape$'], '');
    assert.deepEqual(empty.counts, [148, 238, 690]);
    const full = drive(source, 'CW' + 'N'.repeat(23) + 'DPQ');
    assert.equal(full.variables['driveTape$'], 'W' + 'N'.repeat(23));
    assert.equal(full.variables['driveDiff%'], 0);
    assert.equal(full.variables['driveTick%'], 24);
    assert.equal(full.memory[0x74], 234); // blocked at (6,12)
    assert.equal(full.memory[0x77], 82);  // patrol east after reaching (0,4)
    assert.equal(full.memory[0x7d], 1);
    for (const start of ['WN', 'TJ']) {
        const before = drive(source, start + 'Q'), after = drive(source, start + 'c2cQ');
        assert.equal(after.variables['driveActive%'], 0);
        for (const field of ['px%', 'py%', 'pd%', 'want%', 'tick%', 'rings%', 'score%', 'history%', 'ex%', 'ey%']) {
            assert.equal(after.variables[field], before.variables[field], field);
        }
        assert.deepEqual(after.arrays['dot%'], before.arrays['dot%']);
    }
});

test('DODGEMS · patch the turn, restore the paused store and watch the reversed destination', async t => {
    const source = sourceFor('de'), edited = source.replace('EOR #&00', 'EOR #&02');
    const open = async listing => {
        const session = await createAssemblySession(listing, {...options, live: true});
        t.after(() => session.stop());
        return session;
    };
    const advance = async (session, input, stops = {}) => {
        let frame = await session.resume('continue', {input, ...stops});
        for (let i = 0; i < 50 && frame.reason === 'slice'; i++) frame = await session.resume('continue', stops);
        return frame;
    };
    const line = text => source.split('\n').indexOf(text) + 1;
    const session = await open(source);
    const before = await advance(session, 'CW', {lines: [line('CALL driver%')]});
    assert.equal(before.reason, 'breakpoint');
    assert.equal(before.variables['driveCell%'], 101);
    assert.equal(before.variables['cpuCell%'], 82);
    const first = await session.resume('step');
    assert.equal(first.lastStep.text, 'STA $7A');
    assert.equal((await session.resume('patch', {source: edited})).reason, 'patch');
    const saved = await session.resume('checkpoint');
    session.stop();
    const reopened = await open(edited);
    const restored = await reopened.resume('restore', saved);
    assert.equal(restored.reason, 'restored');
    assert.deepEqual(restored.event, first.event);
    const write = await advance(reopened, '', {watches: [0x74]});
    assert.equal(write.reason, 'write');
    assert.equal(write.memory[0x74], 63);
    assert.equal(write.variables['cpuCell%'], 82);
    const after = await advance(reopened, '', {lines: [line('IF driveDiff%=0 THEN')]});
    assert.equal(after.reason, 'breakpoint');
    assert.equal(after.variables['cpuCell%'], 63);
    assert.equal(after.variables['driveCell%'], 101);
    const replayed = await advance(reopened, 'NP');
    assert.equal(replayed.variables['driveDiff%'], 1);
    assert.equal(replayed.variables['driveTape$'], 'WN');
    assert.equal(replayed.variables['cpuCell%'], 44);
    assert.equal(replayed.variables['driveCell%'], 120);
    assert.match(String.fromCharCode(...replayed.screen.cells), /Erster Unterschied in Zug 1/);
    assert.equal((await advance(reopened, 'R')).variables['driveDiff%'], 0);
    assert.equal((await advance(reopened, 'Q')).reason, 'end');
});
