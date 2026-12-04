// Exact program-name delta from Brickwright 9cf06d9b98ba7fd26a55ae870a2f7571250b3c48
// (699 programs, 336 lab programs) to 3f1f9a41d6d986027b41bcec9eb29e55ac1d8331.
// All original program names remain. Those 29 additions are analog-only benches.
// Main 5183862e5faccb0a64a8172650a9513db569f53b restored another 13 from the
// pinned supplier gallery: all 728 prior program paths/bytes remain unchanged,
// and each new program is only "# Pure circuit — no MCU". Both named cohorts
// must remain retarget refusals in each i8086 census.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';

export const addedAnalogPrograms = Object.freeze([
    "lab-cap-two-way-leds",
    "lab-chopper-tacho",
    "lab-comp-monoflop",
    "lab-darlington-delay-on",
    "lab-fibre-bend-meter",
    "lab-fibre-pll-music",
    "lab-hum-counter",
    "lab-ir-photo-darlington",
    "lab-knock-flicker",
    "lab-led-amp-switch",
    "lab-led-reference-switch",
    "lab-monoflop-diode-edge",
    "lab-npn-warm-on",
    "lab-opamp-chirp",
    "lab-opamp-key-finder-leds",
    "lab-pair-heat-balance",
    "lab-pll-jar-level",
    "lab-ptc-fibre-pll",
    "lab-ptc-fibre-tone",
    "lab-ptc-window-blink",
    "lab-relax-metronome",
    "lab-relay-hysteresis",
    "lab-rf-preamp-radio",
    "lab-salt-water-probe",
    "lab-skywave",
    "lab-torch-toggle",
    "lab-transistor-and-or",
    "lab-vhf-superhet",
    "lab-voice-motor",
    // The exact 13 restored at 5183862e; no generated i8086 program was added.
    "lab-amp-timbre",
    "lab-coil-audio-link",
    "lab-depletion-touch",
    "lab-dual-gate-pinch",
    "lab-magnet-monostable",
    "lab-magnet-speed",
    "lab-mic-preamp",
    "lab-preamp-howl",
    "lab-pulse-flipflop",
    "lab-rod-pickup",
    "lab-speaker-click",
    "lab-threshold-tester",
    "lab-vhf-tracking-superhet",
    // 487493523 (live Meissner quenching): one more "# Pure circuit — no MCU" bench.
    "lab-meissner-comparator-quench"
]);

export function assertAddedAnalogPrograms (examples, retargetRefused) {
    const names = new Set(retargetRefused);
    for (const name of addedAnalogPrograms) {
        const statements = readFileSync(join(examples, name, 'program.bw'), 'utf8')
            .split(/\r?\n/).map(line => line.trim()).filter(line => line && !line.startsWith('#'));
        assert.deepEqual(statements, [], name + ': the new analog bench must not contain a hidden MCU program');
        assert.ok(names.has(name), name + ': the new analog bench must retain its named retarget refusal');
    }
}
