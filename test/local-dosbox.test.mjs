import test from 'node:test';
import assert from 'node:assert/strict';
import {localDosboxMachine} from '../overlay/scratch-gui/src/lib/bw-machines/local-dosbox.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const SIZE = 1000 * 4 * 17 * 512;

test('local 386 disk infers 1000/4/17 and boots through the media event', async () => {
    const cfg = localDosboxMachine({fileName: 'win311.img', byteLength: SIZE});
    const bytes = new Uint8Array(SIZE);
    const events = [];
    await runMachineConfig(cfg, {fetcher: async ref => {
        assert.equal(ref.url, 'local-media:disk');
        return {bytes};
    }, dispatch: detail => events.push(detail)});
    assert.equal(events.length, 1);
    assert.strictEqual(events[0].bytes, bytes);
    assert.deepEqual(events[0].geometry, {cylinders: 1000, heads: 4, sectors: 17});
    assert.equal(events[0].widgets[0].source, 'video');
});

test('DOSBox -size must agree with selected image', () => {
    const confText = '[cpu]\ncputype=386\n[autoexec]\nimgmount c disk.img -t hdd -size 512,17,4,615';
    assert.throws(() => localDosboxMachine({confText, fileName: 'disk.img', byteLength: SIZE}),
        /geometry does not match/);
});

test('local DOSBox boot accepts a matching selected image and dispatches its geometry', async () => {
    const confText = '[cpu]\ncputype=386\n[autoexec]\nimgmount 2 "disk/owned.img" -t hdd -size 512,17,4,1\nboot -l c';
    const bytes = new Uint8Array(4 * 17 * 512);
    const cfg = localDosboxMachine({confText, fileName: 'OWNED.IMG', byteLength: bytes.length});
    const events = [];
    await runMachineConfig(cfg, {
        fetcher: async ref => {
            assert.equal(ref.url, 'local-media:disk');
            return {bytes};
        },
        dispatch: detail => events.push(detail)
    });
    assert.equal(events.length, 1);
    assert.strictEqual(events[0].bytes, bytes);
    assert.deepEqual(events[0].geometry, {cylinders: 1, heads: 4, sectors: 17});
    assert.equal(events[0].slotId, 'hdd');
    assert.equal(events[0].widgets[0].source, 'video');
    const windowsPath = confText.replace('disk/owned.img', 'disk\\owned.img');
    assert.deepEqual(localDosboxMachine({
        confText: windowsPath, fileName: 'owned.img', byteLength: bytes.length
    }).slots.hdd.geometry, {cylinders: 1, heads: 4, sectors: 17});
});

test('local 386 hard disk launch waits for the Controller target to attach', async () => {
    const bytes = new Uint8Array(4 * 17 * 512);
    const config = localDosboxMachine({fileName: 'disk.img', byteLength: bytes.length});
    const ready = Promise.withResolvers();
    const won = runMachineConfig(config, {
        fetcher: async () => ({bytes}),
        awaitBoot: true,
        dispatch (detail) {
            assert.equal(detail.slotId, 'hdd');
            assert.ok(detail.bootCompletion);
            ready.resolve(detail);
        }
    });
    const first = await Promise.race([ready.promise, won]);
    assert.ok(first.bootCompletion, 'acknowledgement must be present before launch completes');
    first.bootCompletion.resolve();
    assert.equal((await won).mode, 'functional');

    const failure = new Error('ATA device could not attach');
    await assert.rejects(runMachineConfig(config, {
        fetcher: async () => ({bytes}),
        awaitBoot: true,
        dispatch: detail => detail.bootCompletion.reject(failure)
    }), failure);
});

test('local DOSBox boot rejects the wrong same-size selected image', () => {
    const confText = '[autoexec]\nimgmount 2 "disk/owned.img" -t hdd -size 512,17,4,1\nboot -l c';
    assert.throws(() => localDosboxMachine({
        confText, fileName: 'other.img', byteLength: 4 * 17 * 512
    }), /does not match DOSBox imgmount filename/);
});

test('local HDD uses the 386 AT with omitted, auto, or older DOSBox CPU settings', () => {
    for (const cpu of ['', '[cpu]\ncputype=auto\n', '[cpu]\ncputype=8086\n']) {
        const confText = `${cpu}[autoexec]\nimgmount c disk.img -t hdd -size 512,17,4,1000`;
        const cfg = localDosboxMachine({confText, fileName: 'disk.img', byteLength: SIZE});
        assert.equal(cfg.machine, 'i80386');
        assert.deepEqual(cfg.slots.hdd.geometry, {cylinders: 1000, heads: 4, sectors: 17});
    }
});

test('local HDD rejects CHS values beyond AT BIOS limits even when byte count matches', () => {
    for (const [sectors, heads, cylinders] of [[17, 4, 1025], [17, 17, 500], [64, 4, 500]]) {
        const confText = `[autoexec]\nimgmount c disk.img -t hdd -size 512,${sectors},${heads},${cylinders}`;
        assert.throws(() => localDosboxMachine({confText, fileName: 'disk.img',
            byteLength: sectors * heads * cylinders * 512}), /AT BIOS disk geometry/);
    }
});


test('local HDD refuses unsupported or malformed explicit DOSBox sector geometry', () => {
    for (const size of [
        '1024,17,4,1', '256,17,4,1', '', '512,17,4',
        '512,17,4,1.5', '512,17,4,1junk', '512,17,4,1,2',
        '512,17,4,1 -size 512,17,4,1', '=512,17,4,1'
    ]) {
        const confText = `[autoexec]\nimgmount c disk.img -t hdd -size ${size}`;
        assert.throws(() => localDosboxMachine({
            confText, fileName: 'disk.img', byteLength: 4 * 17 * 512
        }), /DOSBox imgmount -size/, size);
    }
});

test('local HDD accepts spaced geometry with options before and after -size', () => {
    const confText = '[autoexec]\nimgmount c disk.img -t hdd -size 512, 17, 4, 1 -fs none';
    assert.deepEqual(localDosboxMachine({
        confText, fileName: 'disk.img', byteLength: 4 * 17 * 512
    }).slots.hdd.geometry, {cylinders: 1, heads: 4, sectors: 17});
});

test('local HDD does not reuse an earlier imgmount geometry for the selected image', () => {
    const confText = '[autoexec]\nimgmount c first.img -size 512,17,4,2\nimgmount c disk.img -t hdd';
    assert.deepEqual(localDosboxMachine({
        confText, fileName: 'disk.img', byteLength: 4 * 17 * 512
    }).slots.hdd.geometry, {cylinders: 1, heads: 4, sectors: 17});
});

test('DOSBox filenames containing -size text do not supply geometry options', () => {
    const confText = '[autoexec]\nimgmount c "disk -size 512,17,4,2.img" -t hdd';
    assert.deepEqual(localDosboxMachine({
        confText, fileName: 'disk -size 512,17,4,2.img', byteLength: 4 * 17 * 512
    }).slots.hdd.geometry, {cylinders: 1, heads: 4, sectors: 17});
});

test('local HDD explains why it cannot honor an explicit floppy boot in a DOSBox profile', () => {
    const confText = '[autoexec]\nimgmount c disk.img\nboot disk-a.img';
    assert.throws(() => localDosboxMachine({confText, fileName: 'disk.img', byteLength: SIZE}),
        /profile boots a floppy.*requires a hard-disk boot/);
});

test('local HDD still boots the selected disk when an optional floppy has no explicit BOOT command', () => {
    const confText = '[autoexec]\nimgmount a optional.img\nimgmount c disk.img';
    const cfg = localDosboxMachine({confText, fileName: 'disk.img', byteLength: SIZE});
    assert.deepEqual(cfg.bootOrder, ['hdd']);
    assert.equal(cfg.slots.floppy, undefined);
});
