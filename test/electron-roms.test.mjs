// SPDX-License-Identifier: BSD-3-Clause
import test from 'node:test';
import assert from 'node:assert/strict';
import {electronRoms} from '../overlay/scratch-gui/src/lib/bw-basic/electron-roms.js';

test('ROM chooser checks size before reading and rejects unfamiliar images regardless of filename', async () => {
    const os = new File([new Uint8Array(16384)], 'os.rom');
    const basic = new File([new Uint8Array(16384)], 'basic.rom');
    const large = {size: 16385, arrayBuffer: assert.fail};
    for (const files of [[], [os], [basic, large], [os, basic, os]]) {
        await assert.rejects(electronRoms(files), /16 KiB/);
    }
    await assert.rejects(electronRoms([os, basic]), /Electron OS and BASIC II/);
    await assert.rejects(electronRoms([os, os]), /Electron OS and BASIC II/);
});
