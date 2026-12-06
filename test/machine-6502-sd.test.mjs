// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {createDebugRunner} from '../overlay/scratch-gui/src/lib/bw-debug/debug-runner.js';
import {sha256Hex} from '../overlay/scratch-gui/src/lib/bw-machines/activate.js';
import {fromMediaManifest} from '../overlay/scratch-gui/src/lib/bw-machines/importers.js';
import {runMachineConfig} from '../overlay/scratch-gui/src/lib/bw-machines/run-machine.js';

const baseUrl = 'https://example.test/6502/';
const rom = new Uint8Array(32768);
rom.set([0xea, 0x4c, 0, 0x80]);
rom.set([0, 0x80], 0x7ffc);
const sd = new Uint8Array(512);
sd.set([0x3a, 42]);

async function machineConfig(image = sd) {
    return fromMediaManifest({
        title: '65C02 SD fixture',
        machine: 'eater6502',
        machineConfig: {
            clockHz: 5000000,
            regions: [{kind: 'ram', start: 0, end: 0x3fff}, {kind: 'rom', start: 0x8000, end: 0xffff}],
            chips: [
                {kind: 'via', name: 'via', at: 0x6000},
                {kind: 'sdcard', name: 'sd', via: 'via', pins: {cs: 5, sck: 'ca2', mosi: 3, port: 'b', miso: 0, misoPort: 'a'}},
                {kind: 'framebuffer', name: 'video', at: 0x2000, size: 8192}
            ]
        },
        program: {framebuffer: {chip: 'video', at: 0x2000, width: 100, height: 64, stride: 128, format: 'gray6'}},
        slots: {
            'sd-image': {url: 'card.img', sha256: await sha256Hex(image)},
            rom: {url: 'boot.rom', sha256: await sha256Hex(rom)}
        }
    }, {baseUrl});
}

test('6502 Machines launches its ROM with checksum-verified raw SD bytes and a Controller screen', async context => {
    const fetch = context.mock.method(globalThis, 'fetch', async url => new Response(url.endsWith('/card.img') ? sd : rom));
    const config = await machineConfig();
    await runMachineConfig(config, {
        awaitBoot: true,
        dispatch: detail => {
            assert.equal(detail.slotId, 'rom');
            assert.deepEqual(detail.bytes, rom);
            assert.deepEqual(detail.sdImage, sd);
            assert.equal(detail.machineConfig6502.chips.find(chip => chip.kind === 'sdcard').name, 'sd');
            assert.equal(detail.machineView, 'controller');
            assert.equal(detail.widgets[0].name, '100 × 64');
            detail.bootCompletion.resolve();
        }
    });
    assert.deepEqual(fetch.mock.calls.map(call => call.arguments[0]), [baseUrl + 'boot.rom', baseUrl + 'card.img']);
});

test('missing ROM or SD controller refuses the declared companion before downloading', async () => {
    const config = await machineConfig();
    const noRom = {...config, slots: {'sd-image': config.slots['sd-image']}};
    const noController = {...config, machineConfig: {...config.machineConfig,
        chips: config.machineConfig.chips.filter(chip => chip.kind !== 'sdcard')}};
    for (const invalid of [noRom, noController]) {
        await assert.rejects(runMachineConfig(invalid, {
            fetcher: () => assert.fail('invalid configuration began to download media'),
            dispatch: () => assert.fail('invalid configuration dispatched a launch')
        }), /sd-image: a 65C02 ROM and an SD card/);
    }
});

test('a tampered or empty 6502 SD image fails before dispatch', async context => {
    const invalid = Uint8Array.of(42);
    const fetch = context.mock.method(globalThis, 'fetch', async url =>
        new Response(url.endsWith('/card.img') ? invalid : rom));
    const options = {dispatch: () => assert.fail('invalid SD image reached the runner')};
    await assert.rejects(runMachineConfig(await machineConfig(), options), /sd-image: sha256 mismatch/);
    const empty = new Uint8Array();
    fetch.mock.mockImplementation(async url => new Response(url.endsWith('/card.img') ? empty : rom));
    await assert.rejects(runMachineConfig(await machineConfig(empty), options), /sd-image: image is empty/);
});

test('6502 runner mounts the raw card before it exposes the paused session', async context => {
    const {SDCardSPI} = await import(new URL('sdcard-spi.js', import.meta.resolve('bw-board')));
    const mount = context.mock.method(SDCardSPI.prototype, 'setImage');
    const config = await machineConfig();
    let detail;
    await runMachineConfig(config, {
        fetcher: ref => ({bytes: ref.url.endsWith('/card.img') ? sd : rom}),
        dispatch: media => { detail = media; }
    });
    const runner = createDebugRunner({targetKind: detail.kind, bootMedia: detail});
    context.after(() => runner.destroy());
    await runner.start({paused: true});
    assert.equal(runner.state().phase, 'paused', runner.state().message);
    assert.equal(mount.mock.callCount(), 1);
    assert.deepEqual(mount.mock.calls[0].arguments[0], sd);
    assert.deepEqual(mount.mock.calls[0].this.image, sd);
});
