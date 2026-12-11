// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {expandedWorkshops} from '../examples/assembler/electron-expanded.mjs';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';
import {createAssemblySession} from '../src/assembler/session.mjs';

const listing = lang => expandedWorkshops.find(w => w.id === 'biorhythms' && w.lang === lang).source;

// Use a full turn of floating-point sine here. Check both the BASIC
// reference and the guest's bounded phase and pixel rounding separately.
function plot(source, input, period, day = 0) {
    const vm = createAssemblyInterpreter(source, {machine: 'electron', input});
    const steps = 4 * period;
    const call = source.split('\n').indexOf('CALL wavePlot%') + 1;
    const increment = Math.round(65536 / steps);
    const start = Math.round(65536 * (day % period) / period);
    const rows = [], ordinates = [], stores = [];
    let count = 0, cycles = 0, misses = 0, max = 0;
    for (const event of vm.events) {
        if (event.kind === 'basic' && event.line === call) {
            const n = rows.length;
            const reference = Math.round(128 + 48 * Math.sin(2 * Math.PI * (day + n / 4) / period));
            const phase = Math.round((start + n * increment) / 256);
            const fixed = Math.round(128 + 48 * Math.sin(2 * Math.PI * phase / 256));
            const {variables, memory} = vm.snapshot();
            assert.equal(variables['waveBasic%'], reference, 'BASIC point ' + n);
            assert.equal(memory[0x75] + 256 * memory[0x76], (start + n * increment) & 65535);
            assert.equal(memory[0x77] + 256 * memory[0x78], increment);
            if (reference !== fixed) misses++;
            max = Math.max(max, Math.abs(reference - fixed));
            rows.push(fixed);
        }
        // Exclude the ordinary chart's period USR calls from the counts.
        if (event.step?.line !== call) continue;
        count++;
        cycles += event.step.after.cycles - event.step.before.cycles;
        for (const write of event.step.writes) {
            if (write.address === 0x74) ordinates.push(write.value);
            if (write.address >= 0x3000) stores.push(write);
        }
    }
    const {variables, electron, screen} = vm.snapshot();
    assert.equal(rows.length, steps + 1);
    assert.deepEqual(ordinates, rows);
    assert.equal(stores.length, rows.length);
    for (const [n, ordinate] of rows.entries()) {
        const x = 160 - steps + 2 * n, y = 255 - ordinate;
        const {address, previous, value} = stores[n];
        assert.equal(address, 0x3000 + 640 * (y >> 3) + 8 * (x >> 2) + (y & 7));
        assert.equal(value, previous | (0x88 >> (x & 3)), 'preserve neighbouring pixels');
        assert.equal(electron.pixels[320 * y + x], electron.palette[3], 'visible dot ' + n);
    }
    assert.equal(variables['waveStart%'], day);
    assert.equal(variables['wavePoint%'], rows.length);
    assert.equal(variables['waveMax%'], max);
    assert.equal(variables['waveMiss%'], misses);
    assert.ok(String.fromCharCode(...screen.cells).includes('Max ' + max + ' px'));
    return {misses, max, count, cycles};
}

test('BIORHYTHMS · compare every sample, MODE 1 store, pixel deviation and guest instruction count', t => {
    for (const [key, period, misses, count, cycles] of [
        ['1', 23, 14, 5803, 15133], ['2', 28, 12, 7053, 18384], ['3', 33, 25, 8303, 21634]
    ]) {
        const points = period * 4 + 1;
        const stats = plot(listing('en'), '\nF' + key + 'NPQ', period);
        assert.deepEqual(stats, {misses, max: 1, count, cycles});
        t.diagnostic(period + ' d, ' + misses + '/' + points + ' dots differ by 1 px, ' + count +
            ' instructions (' + (count / points).toFixed(2) + '/dot), ' + cycles + ' modelled cycles');
    }
});

test('BIORHYTHMS · cursor phase across leap day and the full calendar, with a bounded closing point', () => {
    for (const [dates, key, days] of [
        ['28/02/2024\n01/03/2024\n', 1, 2],
        ['\n', 2, 59],
        ['01/01/0001\n31/12/9999\n', 3, 3652058]
    ]) {
        const stats = plot(listing('de'), dates + key + 'fdpnq', 18 + 5 * key, days);
        assert.equal(stats.max, 1);
    }
});

test('BIORHYTHMS · patch the midpoint, restore in CALL and see two different pixels before resetting', async t => {
    const source = listing('de'), edited = source.replace('ADC #128', 'ADC #136');
    const open = async code => {
        const worker = await createAssemblySession(code, {machine: 'electron', live: true});
        t.after(() => worker.stop());
        return worker;
    };
    const play = async (worker, input, options = {}) => {
        let state = await worker.resume('continue', {input, ...options});
        for (let i = 0; i < 100 && state.reason === 'slice'; i++) state = await worker.resume('continue', options);
        return state;
    };
    const session = await open(source);
    const lines = [source.split('\n').indexOf('CALL wavePlot%') + 1];
    const before = await play(session, '\nFN', {lines});
    assert.equal(before.reason, 'breakpoint');
    assert.equal(before.variables['waveBasic%'], 128);
    assert.equal(before.memory[0x74], 0);
    const first = await session.resume('step');
    assert.equal(first.lastStep.text, 'LDX $76');
    assert.equal((await session.resume('patch', {source: edited})).reason, 'patch');
    const save = await session.resume('checkpoint');
    session.stop();
    const restored = await open(edited);
    assert.deepEqual((await restored.resume('restore', save)).event, first.event);
    const watch = await play(restored, '', {watches: [0x74]});
    assert.equal(watch.reason, 'write');
    assert.equal(watch.memory[0x74], 136);
    assert.equal(watch.variables['waveCpu%'], 0);
    const plotted = await play(restored);
    assert.equal(plotted.reason, 'input');
    assert.equal(plotted.variables['waveCpu%'], 136);
    assert.equal(plotted.variables['waveMax%'], 8);
    assert.equal(plotted.electron.pixels[127 * 320 + 68], plotted.electron.palette[2]);
    assert.equal(plotted.electron.pixels[119 * 320 + 68], plotted.electron.palette[3]);
    const reset = await play(restored, 'R');
    assert.equal(reset.variables['wavePoint%'], 0);
    assert.equal(reset.variables['waveMax%'], 0);
    assert.equal(reset.memory[0x74], 0);
    const returned = await play(restored, '3DF');
    assert.equal(returned.reason, 'input');
    assert.equal(returned.variables['waveActive%'], 0);
    assert.equal(returned.variables['dateFocus%'], 0);
    assert.equal(returned.variables['datePointer%'], returned.variables['dateReference%']);
    assert.equal((await play(restored, 'Q')).reason, 'end');
});
