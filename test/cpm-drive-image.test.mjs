// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {readCpmDriveImage, reopenCpmDrive} from '../overlay/scratch-gui/src/lib/bw-machines/cpm-drive-image.js';

const size = 256256;
const system = Uint8Array.of(0xc3, 0x5c, 0xe4);
const drive = new Uint8Array(size);
drive.set(system);
const file = (bytes, length = bytes.length) => ({
    size: length,
    async arrayBuffer () { return bytes.slice().buffer; }
});
const read = input => readCpmDriveImage(input, size, system);

test('a CP/M drive import rejects wrong size or system tracks before restart', async () => {
    await assert.rejects(read({size: size + 1, arrayBuffer: () => assert.fail('Reject before reading')}), /256256 bytes/);
    await assert.rejects(read(file(drive.subarray(0, -1), size)), /256256 bytes/);
    await assert.rejects(reopenCpmDrive(file(new Uint8Array(size)), {
        read, isCurrent: () => true, boot: () => assert.fail('Invalid disk cannot replace a running guest')
    }), /different CCP\/BDOS/);
});

test('a validated export boots the same CP/M video preset without starter data or a retired launch', async () => {
    const detail = {kind: 'z80', profile: 'cpm-system', machinePreset: 'CPM64K_TMS9918',
        cpmLaunch: 'BBCBASIC', cpmFiles: {}, launchControl: {}, codeRoute: {}, bootCompletion: {}};
    await reopenCpmDrive(file(drive), {
        read, isCurrent: () => true, detail,
        boot: result => {
            assert.deepEqual(result, {...detail, bytes: drive, cpmDiskImage: true,
                cpmLaunch: null, cpmFiles: null, launchControl: null, codeRoute: null, bootCompletion: null});
            assert.notEqual(result.bytes, drive);
        }
    });
    assert.equal(detail.cpmLaunch, 'BBCBASIC');
});

test('a file read from a retired Controller cannot replace the new machine', async () => {
    let release;
    const pending = new Promise(resolve => { release = resolve; });
    let active = true;
    const result = reopenCpmDrive(file(drive), {
        read: () => pending, isCurrent: () => active, boot: () => assert.fail('Retired disk session')
    });
    active = false;
    release(drive);
    assert.equal(await result, false);
});
