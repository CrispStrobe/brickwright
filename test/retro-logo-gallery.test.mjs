// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {importPackageSource} from './helpers/package-source.mjs';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {examplesForCode, matchesCodeExampleScope} from '../overlay/scratch-gui/src/lib/code-example-library.js';
import {readBerkeleyLogoCode} from '../overlay/scratch-gui/src/lib/bw-machines/berkeley-logo.js';
import {resolveGuestDownloads} from '../overlay/scratch-gui/src/lib/bw-machines/guest-downloads.js';

const logo = examplesForCode.filter(example => matchesCodeExampleScope(example, {machine: 'i8086', language: 'logo'}));
const live = process.env.BW_VERIFY_RETRO_GRAPHICS_GALLERY === '1';

test('The i8086 Logo gallery offers twelve distinct programs in both languages', () => {
    assert.ok(codeLanguageRoutes('logo', 'i8086').some(route => route.id === 'guest-program'));
    assert.equal(new Set(logo.map(example => example.source)).size, 12);
    for (const locale of ['en', 'de']) assert.equal(new Set(logo.map(example => example.title[locale])).size, 12);
});

test('Berkeley Logo on the pinned DOS guest draws the cross and eight dashes', {skip: !live && 'set BW_VERIFY_RETRO_GRAPHICS_GALLERY=1 to run Berkeley Logo on the pinned DOS guest'}, async () => {
    const {runI8086FloppyBundle} = await importPackageSource('bw-board/machine-media-i8086.js');
    const [floppy] = await resolveGuestDownloads('berkeley-logo-dos', [], {web: true});
    const romBytes = readFileSync(new URL('../overlay/scratch-gui/static/roms/i8086-xt-bios.bin', import.meta.url));
    for (const id of ['coordinate-cross', 'dash-pattern']) {
        const source = logo.find(example => example.id === `logo-${id}`).source;
        const {config, fetcher} = await readBerkeleyLogoCode(floppy).rebuild(source);
        const slot = config.slots.floppy;
        const {bytes} = await fetcher(slot);
        const {machine} = runI8086FloppyBundle({machine: 'i8086', machineConfig: 'PCXT8086', slots: {floppy: 'LOGO.IMG'},
            steps: 40_000_000, floppy: {geometry: slot.geometry, quirks: ['at-floppy-drive-type']}},
        {'LOGO.IMG': bytes}, {romBytes});
        assert.equal(machine.mem[0x449], 6, 'Logo selected CGA high-resolution graphics');
        const pixel = (x, y) => Boolean(machine.mem[0xb8000 + ((y & 1) << 13) + ((y >> 1) * 80) + (x >> 3)] & (128 >> (x & 7)));
        for (let x = 280; x <= 425; x++) {
            const expected = id === 'coordinate-cross' ? x >= 285 && x <= 355
                : x >= 320 && x <= 419 && (x - 320) % 13 <= 8;
            assert.equal(pixel(x, 100), expected, `${id}: (${x}, 100)`);
        }
        if (id === 'coordinate-cross') {
            for (let y = 81; y < 120; y++) {
                assert.equal(pixel(320, y), true, `cross: (320, ${y})`);
                if (y !== 100) assert.equal(pixel(321, y), false, `cross: (321, ${y})`);
            }
        }
    }
});
