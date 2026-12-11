// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {expandedWorkshops} from '../examples/assembler/electron-expanded.mjs';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {createAssemblySession} from '../src/assembler/session.mjs';

const workshop = lang => expandedWorkshops.find(w => w.id === 'marslander' && w.lang === lang).source;
const options = {machine: 'electron'};
const fields = ['Vx', 'Down', 'X', 'Y', 'Tank', 'Tilt', 'State', 'Floor'];
function comparison(frame) {
    const {variables: v, memory} = frame;
    const view = new DataView(memory.buffer, memory.byteOffset);
    const word = address => view.getInt16(address, true);
    const cpu = [word(0x80), word(0x82), word(0x84), word(0x86), memory[0x88],
        (memory[0x89] - 2) * 30, memory[0x8a], word(0x8c)];
    for (const prefix of ['slope', 'chip']) assert.deepEqual(fields.map(k => v[prefix + k + '%']), cpu);
    assert.equal(v['slopeDiff%'], 0);
    return cpu;
}

function run(source, keys) {
    const vm = createAssemblyInterpreter(source, {...options, input: 'FT' + keys + 'Q'});
    const lines = source.split('\n');
    const begin = lines.indexOf('DEF PROCslopeBasic(burn%)') + 1, end = lines.indexOf('ENDPROC', begin) + 1;
    assert.ok(begin && end > begin);
    let cpu = 0, cycles = 0, basic = 0;
    for (const e of vm.events) {
        if (e.step && lines[e.step.line - 1] === 'CALL terrain%') {
            cpu++;
            cycles += e.step.after.cycles - e.step.before.cycles;
        }
        if (e.kind === 'basic' && e.line > begin && e.line <= end) basic++;
    }
    return {...vm.snapshot(), cost: [basic, cpu, cycles]};
}

test('MARSLANDER terrain · local approach costs and the two edges of the pad', t => {
    const source = workshop('en');
    for (const [key, ticks, state, cost] of [
        ['1', 8, [575, 1296, 4600, 350, 5, 0, 3, 350], [83, 377, 1047]],
        ['2', 9, [420, 1218, 4090, 0, 0, 0, 1, 0], [114, 561, 1536]],
        ['3', 8, [730, 1206, 5530, 1280, 0, 0, 3, 1280], [102, 491, 1360]]
    ]) {
        const frame = run(source, key);
        assert.deepEqual(comparison(frame), state);
        assert.deepEqual(frame.cost, cost);
        assert.equal(frame.variables['slopeTick%'], ticks);
        t.diagnostic('FT' + key + ' · ' + cost[0] + ' BASIC statements, ' + cost[1] + ' instructions, ' + cost[2] + ' cycles');
        const mirrored = run(source.replace('slopeVx%=575', 'slopeVx%=-575'), ({1: '1', 2: '3', 3: '2'})[key]);
        assert.deepEqual(comparison(mirrored), state.map((v, i) => i === 0 || i === 2 ? -v : v));
    }
});

// Evaluate the point model in metres. Quantise the two *impulses* to the
// velocity resolution of the guest once. Integration remains in SI units.
test('MARSLANDER terrain · every turn and tick, all five thrust vectors, dry tank and return', () => {
    for (const lang of ['en', 'de']) {
        const vm = createAssemblyInterpreter(workshop(lang), {...options, live: true});
        const keys = 'FTAAABDBDBDBDBBNNNTFQ';
        let index = 0, tick = 0, angle = 0, tank = 5, vx = 23, down = 48, x = 0, y = 8, result = 0;
        let previous;
        for (const e of vm.events) {
            if (e.kind !== 'input') continue;
            const frame = vm.snapshot();
            if (index === 1) previous = frame.memory.slice(0x74, 0x7b);
            if (index >= 2 && index < keys.indexOf('T', 2) + 1) {
                const ground = Math.max(0, Math.abs(x) - 3.4);
                assert.deepEqual(comparison(frame), [Math.round(vx * 25), Math.round(down * 25),
                    Math.round(x * 1250), Math.round(y * 1250), tank, angle, result, Math.round(ground * 1250)]);
                assert.equal(frame.variables['slopeTick%'], tick);
                assert.equal(frame.variables['slopeActive%'], -1);
                if (index === 2) assert.ok(String.fromCharCode(...frame.screen.cells).includes(lang === 'de' ? 'GELÄNDE' : 'TERRAIN'));
            }
            const key = keys[index++];
            if (key === 'A') angle = Math.max(-60, angle - 30);
            if (key === 'D') angle = Math.min(60, angle + 30);
            if (!result && (key === 'B' || key === 'N')) {
                tick++;
                down += 24 * 0.02;
                if (key === 'B' && tank > 0) {
                    tank--;
                    const quantised = v => Math.round(25 * 72 * 0.02 * v) / 25;
                    vx += quantised(Math.sin(angle * Math.PI / 180));
                    down -= quantised(Math.cos(angle * Math.PI / 180));
                }
                x += vx * 0.02;
                y -= down * 0.02;
                const ground = Math.max(0, Math.abs(x) - 3.4);
                if (y <= ground) {
                    y = ground;
                    result = ground > 0 ? 3 : 2;
                }
            }
            if (index === keys.length) {
                assert.deepEqual(frame.memory.slice(0x74, 0x7b), previous);
                assert.equal(frame.variables['slopeActive%'], 0);
                assert.equal(frame.variables.fuel, 100);
                assert.equal(frame.variables['historyCount%'], 0);
            }
            assert.ok(key);
            vm.feed({input: key});
        }
        assert.equal(index, keys.length);
        assert.equal(result, 3);
    }
});

test('MARSLANDER terrain · exact contact, side and descent limits, nonzero tilt and one unit beyond each edge', () => {
    for (const [vx, down, x, turn, result] of [
        [550, 1249, 4250, '', 1], [-550, 1249, -4250, '', 1],
        [551, 1249, 4250, '', 2], [-551, 1249, -4250, '', 2],
        [0, 1250, 0, '', 2], [0, 900, 0, 'A', 2],
        [0, 900, 4251, '', 3], [0, 900, -4251, '', 3]
    ]) {
        const source = workshop('en').replace('slopeVx%=575:slopeDown%=1200:slopeX%=0:slopeY%=10000',
            'slopeVx%=' + vx + ':slopeDown%=' + (down - 12) + ':slopeX%=' + (x - vx) + ':slopeY%=' + down);
        assert.equal(comparison(run(source, turn + 'N'))[6], result);
    }
});

test('MARSLANDER terrain · a live lateral bias survives replay and changes touchdown', async t => {
    const source = workshop('en');
    async function open(listing) {
        const session = await createAssemblySession(listing, {...options, live: true});
        t.after(() => session.stop());
        return session;
    }
    async function play(session, input, watches = []) {
        let frame = await session.resume('continue', {input, watches});
        for (let i = 0; i < 100 && frame.reason === 'slice'; i++) frame = await session.resume('continue', {watches});
        return frame;
    }
    const session = await open(source);
    const stop = await play(session, 'FTAAB', [0x8b]);
    assert.equal(stop.reason, 'write');
    assert.equal(stop.variables['slopeVx%'], 544);
    assert.equal(stop.variables['chipVx%'], 575);
    const edited = source.replace('ADC #&00', 'ADC #&08');
    const patch = await session.resume('patch', {source: edited});
    assert.equal(patch.reason, 'patch', patch.message);
    const {checkpoint} = await session.resume('checkpoint');
    session.stop();
    const reopened = await open(edited);
    assert.equal((await reopened.resume('restore', {checkpoint})).reason, 'restored');
    const store = await play(reopened, '', [0x80]);
    assert.equal(store.reason, 'write');
    assert.equal(store.memory[0x80], 0x28);
    const shown = await play(reopened, '');
    assert.equal(shown.variables['chipVx%'], 552);
    assert.equal(shown.variables['slopeDiff%'], 1);
    const end = await play(reopened, '2');
    for (const [prefix, x, status] of [['slope', 4090, 1], ['chip', 4370, 3]]) {
        assert.equal(end.variables[prefix + 'X%'], x);
        assert.equal(end.variables[prefix + 'State%'], status);
    }
    assert.deepEqual(comparison(await play(reopened, 'R')), [575, 1200, 0, 10000, 5, 0, 0, 0]);
    assert.equal((await play(reopened, 'Q')).reason, 'end');
});
