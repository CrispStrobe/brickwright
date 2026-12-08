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
        cpmLaunch: 'BBCBASIC', cpmFiles: {}, launchControl: {}, codeRoute: {}, bootCompletion: {},
        url: 'old-program.com', romDebugInfo: {}, sourceBreakpoints: [10], startPaused: true};
    await reopenCpmDrive(file(drive), {
        read, isCurrent: () => true, detail,
        boot: result => {
            assert.deepEqual(result, {...detail, bytes: drive, cpmDiskImage: true,
                cpmLaunch: null, cpmFiles: null, launchControl: null, codeRoute: null, bootCompletion: null,
                url: null, romDebugInfo: null, sourceBreakpoints: null, startPaused: false});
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

test('an unreadable CP/M selection gets a disk diagnostic before contacting the guest', async () => {
    await assert.rejects(read({size}), /Choose a readable CP\/M disk image/);
});

test('CP/M surfaces an I/O failure with the source error and keeps the current guest', async () => {
    const failure = new Error('device ejected');
    await assert.rejects(reopenCpmDrive({size, arrayBuffer: async () => { throw failure; }}, {
        read, isCurrent: () => true, boot: () => assert.fail('Failed read cannot boot')
    }), {message: 'Could not read the selected CP/M disk image.', cause: failure});
});

test('CP/M refuses byte-shaped arrays in place of a binary file read', async () => {
    await assert.rejects(read({size, arrayBuffer: async () => [...drive]}), /returned no binary data/);
});

test('missing CP/M system tracks cannot make a same-size foreign disk pass validation', async () => {
    await assert.rejects(readCpmDriveImage(file(drive), size, new Uint8Array()), /no valid system tracks/);
});

test('invalid CP/M geometry fails before touching the selected file', async () => {
    await assert.rejects(readCpmDriveImage({size: 0, arrayBuffer: () => assert.fail('Invalid geometry')},
        0, Uint8Array.of(0)), /no valid system tracks/);
});

test('a retired CP/M console does not start another read', async () => {
    assert.equal(await reopenCpmDrive(file(drive), {
        read: () => assert.fail('Retired disk session read'), isCurrent: () => false,
        boot: () => assert.fail('Retired disk session boot')
    }), false);
});

test('a CP/M I/O error arriving after a machine switch cannot surface for the new guest', async () => {
    let rejectRead;
    let current = true;
    const result = reopenCpmDrive(file(drive), {
        read: () => new Promise((resolve, reject) => { rejectRead = reject; }), isCurrent: () => current,
        boot: () => assert.fail('Retired disk session boot')
    });
    current = false;
    rejectRead(new Error('device ejected'));
    assert.equal(await result, false);
});
