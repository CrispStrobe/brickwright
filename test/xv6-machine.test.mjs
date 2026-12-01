// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {libraryLicenseUrl, libraryMedia, openLibraryMedia} from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const item = libraryMedia.find(row => row.id === 'xv6-x86');

test('Machines resolves the reviewed xv6 disks together and opens Controller', async () => {
    const config = await openLibraryMedia(item);
    assert.equal(config.machineConfig, 'xv6-4m');
    assert.equal(config.executionMode, 'functional');
    assert.match(libraryLicenseUrl(item), /\/projects\/xv6-x86\/media\/LICENSE$/);
    const bootDisk = Uint8Array.of(1);
    const filesystem = Uint8Array.of(2);
    const fetched = [];
    let dispatched = 0;
    const result = await runMachineConfig(config, {awaitBoot: true,
        fetcher: async ref => {
            fetched.push(ref);
            return {bytes: ref.url.endsWith('/xv6.img') ? bootDisk : filesystem, sha256: ref.sha256};
        },
        dispatch(detail) {
            dispatched++;
            assert.deepEqual(fetched.map(ref => new URL(ref.url).pathname.split('/').at(-1)), ['xv6.img', 'fs.img']);
            assert.equal(detail.kind, 'i80386');
            assert.equal(detail.slotId, 'hdd');
            assert.equal(detail.machinePreset, 'xv6-4m');
            assert.equal(detail.machineView, 'controller');
            assert.equal(detail.bytes, bootDisk);
            assert.equal(detail.i80386Media.filesystem, filesystem);
            detail.bootCompletion.resolve();
        }});
    assert.equal(result.mode, 'functional');
    assert.equal(dispatched, 1);
});

test('a missing or mismatched xv6 filesystem never dispatches a half-built machine', async () => {
    const config = await openLibraryMedia(item);
    const {hdd} = config.slots;
    const dispatch = () => assert.fail('an incomplete disk pair must not launch');
    await assert.rejects(runMachineConfig({...config, slots: {hdd}}, {
        dispatch, fetcher: () => assert.fail('validate the disk pair before fetching')
    }), /needs the functional 386 profile with a boot disk and a filesystem disk/);
    await assert.rejects(runMachineConfig(config, {dispatch, fetcher: async ref => ({
        bytes: Uint8Array.of(1), sha256: ref.url.endsWith('/xv6.img') ? hdd.sha256 : '0'.repeat(64)
    })}), /filesystem: sha256 mismatch/);
});
