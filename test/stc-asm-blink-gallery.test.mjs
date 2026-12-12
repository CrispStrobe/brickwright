// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {fileURLToPath} from 'node:url';
import {asmPickerExamples, blinkChoices} from '../overlay/scratch-gui/src/lib/bw-asm/blink-machines.js';
import {asmTargetForDevice} from '../overlay/scratch-gui/src/lib/bw-asm/assemble-route.js';
import {isSpectrumAssemblyTarget} from '../overlay/scratch-gui/src/lib/bw-asm/spectrum-assembly.js';
import {STC_ASM_TARGETS} from '../overlay/scratch-gui/src/lib/bw-asm/stc-image.js';
import {driveAndRead, loadCircuitModel} from '../scripts/lib/polarity-oracle.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const {Circuit} = await loadCircuitModel(root);
const examples = new URL('../overlay/scratch-gui/examples/', import.meta.url);

for (const device of STC_ASM_TARGETS) {
    test(`${device} offers a wired Blink 0 on the selected chip`, () => {
        const target = blinkChoices('8051').find(machine => machine.device === device);
        assert.ok(target, 'the picker has a target on this chip');
        const starter = asmPickerExamples(device, asmTargetForDevice, isSpectrumAssemblyTarget)
            .find(example => example.id === 'blink0');
        assert.match(starter.source, /^; BW-BLINK0: 8051\n/);
        assert.match(starter.source, /cpl\s+P1\.0/);
        assert.match(starter.source, device.startsWith('stc89') ? /mov\s+r5, #4\b/ : /mov\s+r5, #48\b/);
        const schematic = JSON.parse(readFileSync(new URL(target.circuit, examples)));
        const circuit = Circuit.fromJSON(schematic);
        assert.equal(circuit.netlistError, null);
        const response = driveAndRead(circuit, 'P1.0', [target.led]);
        assert.equal(response.led, target.led, response.reason);
        assert.equal(response.wiring, 'active-low');
    });
}
