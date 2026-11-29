// Brickwright's "CrispBASIC (PicoBB)" route: profile, typed listing and the
// mirrored library module. Execution on the emulated chip is qualified by
// test/crispbasic-picobb-rp2040.test.mjs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {basicProfilesFor, standaloneBasicDrafts} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {picoBasicProfileCommands} from '../overlay/scratch-gui/src/lib/bw-machines/pico-basic-source.js';
import {newMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/machine-config.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';
import {PICOBB_LIBRARY_LINES, crispBasicPicoCommands} from '../packages/crisp-basic/pico/picobb-library.mjs';

test('the GUI library module is a byte-identical mirror of the package module', () => {
    assert.equal(readFileSync(new URL('../overlay/scratch-gui/src/lib/bw-machines/crispbasic-picobb-library.js', import.meta.url), 'utf8'),
        readFileSync(new URL('../packages/crisp-basic/pico/picobb-library.mjs', import.meta.url), 'utf8'));
});

test('CrispBASIC (PicoBB) is a standalone Pico profile on the reviewed PicoBB media', () => {
    const profile = basicProfilesFor('pico').find(item => item.id === 'pico-crispbasic');
    assert.deepEqual(profile, {id: 'pico-crispbasic', device: 'pico', dialect: 'bbc', media: 'picobb-rp2040',
        standalone: true, library: 'crispbasic'});
    assert.deepEqual(standaloneBasicDrafts({'pico-crispbasic': 'PROCdelay(1)', basic: 'x'}), {'pico-crispbasic': 'PROCdelay(1)'});
});

test('the profile types the program with CrispBASIC numbering, then the library and RUN', () => {
    const profile = basicProfilesFor('pico').find(item => item.id === 'pico-crispbasic');
    const commands = picoBasicProfileCommands('PROCpinMode(25, "output")\n\nPROCdigitalToggle(25)\n', profile);
    assert.deepEqual(commands.slice(0, 2), ['1 PROCpinMode(25, "output")', '3 PROCdigitalToggle(25)']);
    assert.deepEqual(commands.slice(2, -1), [...PICOBB_LIBRARY_LINES]);
    assert.equal(commands.at(-1), 'RUN');
    assert.throws(() => picoBasicProfileCommands('PRINT 1', {dialect: 'stefan', library: 'crispbasic'}), /PicoBB console/);
    assert.throws(() => picoBasicProfileCommands('PRINT 1', {dialect: 'bbc', library: 'other'}), /Unknown Pico BASIC library/);
    // Without the library the existing PicoBB route is unchanged.
    assert.deepEqual(picoBasicProfileCommands('PRINT 1', {dialect: 'bbc'}), ['10 PRINT 1', 'RUN']);
});

test('the simulator dispatch carries the CrispBASIC listing to the PicoBB console', async () => {
    const events = [];
    const config = program => newMachineConfig({executionMode: 'functional', machine: 'rp2040js',
        slots: {flash: 'console.uf2'}, provenance: {program}});
    const opts = {fetcher: async () => ({bytes: Uint8Array.of(1)}), dispatch: detail => events.push(detail),
        picoBasicSource: 'PROCdelay(5)', picoBasicLibrary: 'crispbasic'};
    await runMachineConfig(config({startKey: '\r'}), opts);
    assert.deepEqual(events[0].picoBasicCommands, crispBasicPicoCommands('PROCdelay(5)'));
    await assert.rejects(runMachineConfig(config({basicConsole: 'piccolo'}), opts), /PicoBB console firmware/);
    assert.equal(events.length, 1);
});
