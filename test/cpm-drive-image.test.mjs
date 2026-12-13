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
    await assert.rejects(read(file(drive.subarray(0, -1), size)), /size changed/);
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
    }), {message: 'Could not read the CP/M disk image file.', cause: failure});
});

test('CP/M refuses byte-shaped arrays in place of a binary file read', async () => {
    await assert.rejects(read({size, arrayBuffer: async () => [...drive]}), /did not return an ArrayBuffer/);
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

test('CP/M owns the checked disk bytes before returning them to the boot path', async () => {
    const supplied = drive.slice();
    const admitted = await read({size, arrayBuffer: async () => supplied.buffer});
    supplied[system.length] = 0xff;
    assert.equal(admitted[system.length], 0);
});

test('changing the system-track reference during a file read cannot admit a foreign image', async () => {
    const reference = system.slice();
    const foreign = drive.slice();
    foreign[0] = 0x11;
    await assert.rejects(readCpmDriveImage({size, async arrayBuffer () {
        reference[0] = 0x11;
        return foreign.buffer;
    }}, size, reference), /different CCP\/BDOS/);
});

test('CP/M refuses an array-like file body that only claims to be an ArrayBuffer', async () => {
    const impostor = Array.from(drive);
    impostor.byteLength = size;
    impostor[Symbol.toStringTag] = 'ArrayBuffer';
    await assert.rejects(read({size, arrayBuffer: async () => impostor}), /did not return an ArrayBuffer/);
});

test('a cancelled CP/M import does not begin a file read', async () => {
    const abort = new AbortController();
    const reason = new Error('Controller closed');
    abort.abort(reason);
    let reads = 0;
    await assert.rejects(readCpmDriveImage({size, async arrayBuffer () {
        reads++;
        return drive.buffer;
    }}, size, system, abort.signal), reason);
    assert.equal(reads, 0);
});

test('a CP/M file read preserves cancellation when a pending file operation fails', async () => {
    const abort = new AbortController();
    const reason = new Error('Replaced console');
    await assert.rejects(readCpmDriveImage({size, async arrayBuffer () {
        abort.abort(reason);
        throw new Error('Disk read failed');
    }}, size, system, abort.signal), reason);
});

test('CP/M reopen gives the reader its own signal and drops the boot if it is cancelled', async () => {
    const abort = new AbortController();
    const result = await reopenCpmDrive(file(drive), {
        signal: abort.signal, isCurrent: () => true,
        async read (_file, signal) {
            assert.equal(signal, abort.signal);
            abort.abort();
            return drive;
        },
        boot: () => assert.fail('Cancelled disk session')
    });
    assert.equal(result, false);
});
