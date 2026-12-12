// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import test from 'node:test';
import {CPC_SCREEN_MESSAGE} from '../overlay/scratch-gui/src/lib/bw-asm/examples-cpc.js';
import {assembleCpcProgram} from '../overlay/scratch-gui/src/lib/bw-asm-cpc.js';
import {createCowgolWasmToolchain} from '../overlay/scratch-gui/src/lib/cowgol-wasm/runtime.js';
import {createRetroSession} from '../overlay/scratch-gui/src/lib/retro-chips.js';

const statics = new URL('../overlay/scratch-gui/static/', import.meta.url);
const bytes = async path => new Uint8Array(await readFile(new URL(path, statics)));

test('a Cowgol-assembled Z80 listing runs from CPC RAM on the open firmware', async () => {
    const tools = createCowgolWasmToolchain({
        bundledBase: new URL('../overlay/scratch-gui/src/lib/cowgol-wasm/dist/', import.meta.url).href
    });
    const starter = await assembleCpcProgram(CPC_SCREEN_MESSAGE.source, tools);
    assert.deepEqual([...starter.bytes], [0x3e, 72, 0xcd, 0x5a, 0xbb, 0x3e, 73, 0xcd, 0x5a, 0xbb, 0xc9]);
    const listing = CPC_SCREEN_MESSAGE.source.replace(' RET', ' LD A,66\n LD (&9000),A\n RET');
    const assembled = await assembleCpcProgram(listing, tools);
    assert.deepEqual([...assembled.bytes.slice(-6)], [0x3e, 66, 0x32, 0, 0x90, 0xc9]);

    const {default: create} = await import(new URL('chips/bw-chips.mjs', statics));
    const core = await create();
    const [os, basic, mos, extension] = await Promise.all(['cpc-firmware.rom', 'crispbasic-cpc.rom',
        'crispbasic-cpc-asm.rom', 'cpc-ext.rom'].map(file => bytes(`cpc-open/${file}`)));
    let tick, frames = 0;
    const session = await createRetroSession({
        profile: 'crispbasic-cpc', cpcAssembly: assembled.bytes, core, audio: false,
        roms: {os, basic, upper: [{slot: 1, bytes: mos}, {slot: 7, bytes: extension}]},
        onFrame: () => { frames++; }, schedule: callback => { tick = callback; return 1; }, unschedule: () => {}
    });
    try {
        for (let i = 0; i < 10; i++) tick();
        assert.equal(session.peek(0x9000), 66, 'the Z80 returned from both firmware calls and executed the store');
        assert.ok(frames >= 10);
    } finally {
        session.stop();
    }
    const before = frames;
    tick();
    assert.equal(frames, before);
});

test('the CPC rejects misplaced and oversized images', async () => {
    await assert.rejects(assembleCpcProgram(' ORG &4000\n RET'), /Start the listing at ORG &8000/);
    await assert.rejects(createRetroSession({profile: 'crispbasic-cpc', cpcAssembly: new Uint8Array(8193)}),
        /image that fits/);
    await assert.rejects(createRetroSession({profile: 'c64-basic', cpcAssembly: Uint8Array.of(0xc9)}),
        /open CPC/);
});
