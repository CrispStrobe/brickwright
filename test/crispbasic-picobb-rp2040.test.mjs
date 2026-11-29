// CrispBASIC on the emulated Raspberry Pi Pico: unmodified pinned PicoBB
// firmware on bw-board's rp2040js RP2040, the CrispBASIC library typed in as
// BASIC, and a wired Circuit. Expectations are the fixed anchors shared with
// the WASM reference leg (packages/crisp-basic/pico/qualification-corpus.mjs).
//
// The firmware is a built Zlib artifact that is not vendored here. Set
// PICOBB_UF2 to bbcbasic_console_pico_filesystem.uf2 (CI uses the image it
// has just rebuilt from source). Without it the suite skips, unless
// CRISPBASIC_PICOBB_REQUIRED=1, in which case the absence is a failure.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync, writeFileSync, existsSync} from 'node:fs';
import {runCrispBasicOnEmulatedPico, collapseTransitions} from '../scripts/lib/crispbasic-picobb-rp2040.mjs';
import {PICOBB_CORPUS, PICOBB_CONSOLE_REFUSAL} from '../packages/crisp-basic/pico/qualification-corpus.mjs';

const lock = JSON.parse(readFileSync(new URL('../packages/crisp-basic/pico/picobb.lock.json', import.meta.url), 'utf8'));
const uf2Path = process.env.PICOBB_UF2;
const required = process.env.CRISPBASIC_PICOBB_REQUIRED === '1';
const present = Boolean(uf2Path && existsSync(uf2Path));
const skip = present || required ? false : 'PICOBB_UF2 unset (built Zlib firmware, never vendored)';
const evidence = [];
const source = file => readFileSync(new URL('../packages/crisp-basic/' + file, import.meta.url), 'utf8');

let firmware;
const loadFirmware = () => {
    if (!firmware) {
        assert.ok(present, 'CRISPBASIC_PICOBB_REQUIRED=1 needs PICOBB_UF2 to name the firmware');
        firmware = new Uint8Array(readFileSync(uf2Path));
        assert.equal(createHash('sha256').update(firmware).digest('hex'), lock.firmware.flash.sha256,
            'the qualified image is the pinned flash image');
    }
    return firmware;
};

const stimuliFor = inputs => inputs.map(({pin, value, atMs}) => ({atMs, button: pin, pressed: value === 0}));

for (const entry of PICOBB_CORPUS) {
    test(`${entry.id}: emulated RP2040 meets the fixed anchors`, {skip}, () => {
        const run = runCrispBasicOnEmulatedPico({uf2: loadFirmware(), source: source(entry.file),
            circuit: entry.circuit, stimuli: stimuliFor(entry.inputs)});
        assert.ok(run.finished, 'the program returned to the PicoBB prompt');
        assert.match(run.banner, /BBC BASIC for Pico Console v0\.50/);
        assert.equal(run.programOutput, entry.emulatedText ?? entry.text);
        assert.notEqual(run.originUs, null, 'the library read the RP2040 timer after initializing its pins');
        assert.ok(Object.values(run.initialStates).every(state => state === 'Input'),
            'every admitted pin starts the run as a released input');
        const observed = collapseTransitions(run.events, run.initialStates);
        assert.deepEqual(observed.map(event => [event.pin, event.state]),
            entry.transitions.map(([, pin, state]) => [pin, state]), 'same ordered pad transitions');
        const lateness = observed.map((event, index) => {
            const [anchor] = entry.transitions[index];
            const next = entry.deadlines.find(deadline => deadline > anchor);
            assert.ok(event.sinceOriginUs >= anchor * 1000,
                `${event.pin} ${event.state} is not early (${event.sinceOriginUs} us, anchor ${anchor} ms)`);
            if (next !== undefined) {
                assert.ok(event.sinceOriginUs < next * 1000,
                    `${event.pin} ${event.state} happens before the next deadline ${next} ms (${event.sinceOriginUs} us)`);
            }
            return Math.round(event.sinceOriginUs - anchor * 1000);
        });
        for (const event of observed) {
            if (!entry.circuit.leds.includes(event.pin)) continue;
            if (event.state === 'High') assert.ok(event.ledMilliamps > 1, 'the wired LED conducts while driven high');
            if (event.state === 'Low') assert.equal(event.ledMilliamps, 0, 'the wired LED is dark while driven low');
        }
        evidence.push({id: entry.id, file: entry.file, output: run.programOutput,
            referenceText: entry.text, emulatorGap: entry.emulatorGap ?? null,
            transitions: observed.map((event, index) => ({anchorMs: entry.transitions[index][0], pin: event.pin,
                state: event.state, sinceOriginUs: Number(event.sinceOriginUs.toFixed(3)), latenessUs: lateness[index],
                volts: Number(event.volts.toFixed(3)), ledMilliamps: event.ledMilliamps === null ? null : Number(event.ledMilliamps.toFixed(3))})),
            runMachineMs: run.runMachineMs});
    });
}

test('console pins GP0/GP1 refuse with ERR201 instead of disturbing UART0', {skip}, () => {
    const run = runCrispBasicOnEmulatedPico({uf2: loadFirmware(), source: source(PICOBB_CONSOLE_REFUSAL.file)});
    assert.ok(run.finished);
    assert.equal(run.programOutput, PICOBB_CONSOLE_REFUSAL.emulatedText);
    assert.deepEqual(collapseTransitions(run.events, run.initialStates), []);
    evidence.push({id: PICOBB_CONSOLE_REFUSAL.id, file: PICOBB_CONSOLE_REFUSAL.file, output: run.programOutput});
});

test.after(() => {
    if (process.env.CRISPBASIC_PICOBB_EVIDENCE && evidence.length) {
        writeFileSync(process.env.CRISPBASIC_PICOBB_EVIDENCE, JSON.stringify({
            firmwareSha256: lock.firmware.flash.sha256, librarySha256: lock.library.sha256,
            emulator: 'bw-board rp2040js adapter (rp2040js core, 125 MHz)', programs: evidence}, null, 2) + '\n');
    }
});
