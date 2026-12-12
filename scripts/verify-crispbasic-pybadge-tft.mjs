// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {mkdtemp, readFile, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createDebugTarget} from 'bw-board';
import examples from '../overlay/scratch-gui/src/lib/code-example-pybadge-basic.js';
import {buildPybadgeFirmware} from '../services/pybadge-crispbasic/build.mjs';
import {admitSamdProfile, enablePybadgeIdleSkipping, pybadgeSdkSoftwareProfile}
    from '../overlay/scratch-gui/src/lib/bw-debug/samd-software-profile.js';
import {SAMD_ENGINE_SOURCE, SAMD_PROFILE_SHA256} from '../overlay/scratch-gui/src/lib/bw-debug/samd-release-pins.js';

const assets = resolve(process.argv[2] || 'packages/scratch-gui/static/labwired');
const wasm = await import(pathToFileURL(join(assets, 'labwired_wasm.js')).href);
await wasm.default({module_or_path: await readFile(join(assets, 'labwired_wasm_bg.wasm'))});
const {profile, inputs} = await admitSamdProfile({
    bytes: await readFile(join(assets, 'samd-no-asf-profile.json')),
    expectedSha256: SAMD_PROFILE_SHA256,
    engineSource: SAMD_ENGINE_SOURCE
});
const work = await mkdtemp(join(tmpdir(), 'bw-pybadge-tft-'));
const lesson = examples.find(candidate => candidate.id === 'basic-pybadge-tft-line-rectangle');
assert.ok(lesson, 'the TFT example is in the PyBadge BASIC catalog');
try {
    const firmware = await buildPybadgeFirmware({source: lesson.source, work, tft: true});
    const {adapter, target} = await createDebugTarget('labwired', {wasm, firmware, softwareProfile: {
        ...pybadgeSdkSoftwareProfile(profile, {tft: true}), name: 'pybadge-tft-proof', kind: profile.kind,
        physicalCapture: profile.physical_capture, blobs: inputs, clockHz: 120_000_000,
        displays: [{id: 'controller_memory'}]
    }});
    const {sim} = adapter;
    try {
        enablePybadgeIdleSkipping(sim);
        const serial = [];
        adapter.onSerial(byte => serial.push(byte));
        for (let batch = 0; batch < 900; batch++) {
            sim.step_batch(100_000);
            adapter.pumpSerial();
            if (Buffer.from(serial).includes('TFT READY')) break;
        }
        assert.match(Buffer.from(serial).toString('latin1'), /TFT READY/, 'Guest PC: ' + sim.get_pc().toString(16));
        assert.equal(sim.fault_verdict(), undefined);
        const raw = sim.get_display('controller_memory', true);
        const display = raw instanceof Map ? Object.fromEntries(raw) : raw;
        assert.equal(display.width, 128);
        assert.equal(display.height, 160);
        const pixels = Uint8Array.from(display.bytes);
        assert.equal(pixels.length, 128 * 160 * 3);
        assert.deepEqual([...pixels.slice(0, 3)], [0, 0, 0], "untouched display memory starts black");
        const matches = (r, g, b) => {
            let count = 0;
            for (let i = 0; i < pixels.length; i += 3)
                if (pixels[i] === r && pixels[i + 1] === g && pixels[i + 2] === b) count++;
            return count;
        };
        assert.equal(matches(255, 0, 255), 128, 'horizontal line covers both display edges');
        assert.equal(matches(0, 255, 0), 357, 'VDU rectangle reaches the physical display controller');
        assert.ok(target.video(), 'the debugger exposes the TFT as a Controller video source');
        console.log('Compiled PyBadge BASIC drew magenta and green over SERCOM4 and kept the UART live.');
    } finally {
        target.destroy();
        sim.free();
    }
} finally {
    await rm(work, {recursive: true, force: true});
}
