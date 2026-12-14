// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {libraryLicenseUrl, libraryMedia, openLibraryMedia}
    from '../overlay/scratch-gui/src/lib/bw-machines/library-media.js';

const entries = libraryMedia.filter(item => item.id.startsWith('steamboat-willie-'));

test('Machines lists the two direct 65C02 playback variants with matching source and license', async context => {
    assert.deepEqual(entries.map(item => item.id), ['steamboat-willie-original', 'steamboat-willie-extra-bw']);
    const base = `https://raw.githubusercontent.com/CrispStrobe/brickwright-media-lab/${entries[0].revision}/projects/steamboat-willie/media/`;
    assert.match(entries[0].revision, /^[0-9a-f]{40}$/);
    const machineConfig = {
        clockHz: 5000000,
        regions: [{kind: 'ram', start: 0, end: 0x3fff}, {kind: 'rom', start: 0x8000, end: 0xffff}],
        chips: [
            {kind: 'via', name: 'via', at: 0x6000},
            {kind: 'sdcard', name: 'sd', via: 'via',
                pins: {cs: 5, sck: 'ca2', mosi: 3, port: 'b', miso: 0, misoPort: 'a'}}
        ]
    };
    const fetch = context.mock.method(globalThis, 'fetch', async url => new Response(JSON.stringify({
        machine: 'eater6502', machineConfig, license: 'GPL-3.0-only', boot: true, slots: {
            rom: {url: 'steamboat.rom', sha256: 'a'.repeat(64)},
            // gate-shapes-allow: the mock names its fixture after the requested file; nothing is tested for membership.
            'sd-image': {url: `https://example.test/${new URL(url).pathname.split('/').at(-1)}.bin`, sha256: 'b'.repeat(64)}
        }
    })));
    const sdUrls = [];
    for (const [index, item] of entries.entries()) {
        const name = ['original', 'extra-bw'][index];
        assert.equal(item.machine, 'eater6502');
        assert.equal(item.license, 'GPL-3.0-only');
        assert.equal(item.localFloppy, undefined);
        assert.equal(libraryLicenseUrl(item), base + 'LICENSE');
        assert.equal(item.supportSource.url, base + 'SOURCE.md');
        const config = await openLibraryMedia(item);
        assert.deepEqual(config.machineConfig, machineConfig);
        assert.equal(config.slots.rom.url, base + 'steamboat.rom');
        assert.equal(config.slots.rom.sha256, 'a'.repeat(64));
        assert.equal(config.slots['sd-image'].sha256, 'b'.repeat(64));
        sdUrls.push(config.slots['sd-image'].url);
        assert.equal(fetch.mock.calls[index].arguments[0], base + name + '.json');
    }
    assert.deepEqual(sdUrls, ['https://example.test/original.json.bin', 'https://example.test/extra-bw.json.bin']);
});
