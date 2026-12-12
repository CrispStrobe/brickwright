// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import test from 'node:test';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {chromium} from 'playwright';
import {createAssemblyInterpreter} from '../src/assembler/interpreter.mjs';

test('Electron audio renders timed tones, rests, envelopes, flush and OFF in Chromium', async t => {
    const browser = await chromium.launch({executablePath: process.env.CRISP_BASIC_CHROMIUM || undefined});
    t.after(() => browser.close());
    const page = await browser.newPage({offline: true});
    const {outputFiles} = await build({
        entryPoints: [fileURLToPath(new URL('../src/assembler/electron-audio.mjs', import.meta.url))],
        bundle: true, platform: 'browser', format: 'iife', write: false, globalName: 'player'
    });
    await page.addScriptTag({content: outputFiles[0].text});
    const queue = 'SOUND 1,-12,89,4:SOUND 1,-12,65,4:SOUND 1,-12,101,4:WAIT 20:';
    for (const [source, expected] of [
        [`DIM code% 15:P%=code%
[OPT 2:LDA #70:STA &FE06:LDA #2:STA &FE07:RTS]
CALL code%:WAIT 20:?&FE06=141:WAIT 20:?&FE07=0`, [440,220,0,0]],
        ['SOUND 1,-12,89,4:SOUND 1,0,0,4:SOUND 1,-12,41,4', [440,0,220,0]],
        ['ENVELOPE 1,1,0,0,0,0,0,0,63,0,0,-63,126,126:SOUND 1,1,89,4', [440,0,0,0]],
        [queue + 'SOUND OFF', [440,0,0,0]],
        [queue + 'SOUND 17,-10,41,4', [440,220,0,0]]
    ]) {
        const vm = createAssemblyInterpreter(source, {machine: 'electron'});
        function frame() {
            const {cycles, sound} = vm.snapshot().electron;
            return {cycles, sound};
        }
        const frames = Array.from(vm.events, frame);
        frames.push(frame());
        const samples = await page.evaluate(async frames => {
            // Render actual PCM. Sample 100 ms in the middle of each
            // 200 ms interval, away from the attack and release edges.
            const ctx = new OfflineAudioContext(1, 48000, 48000);
            const audio = player.createElectronAudio({audioContext: ctx});
            if (!audio.start()) throw new Error('Could not start Electron audio');
            for (const state of frames) audio.update(state);
            audio.finish(frames.at(-1));
            const pcm = (await ctx.startRendering()).getChannelData(0);
            audio.stop();
            return [0.07, 0.27, 0.47, 0.67].map(seconds => {
                const start = Math.round(seconds * 48000);
                let energy = 0, edges = 0;
                for (let i = start; i < start + 4800; i++) {
                    energy += pcm[i] ** 2;
                    if (pcm[i] > 0 && pcm[i - 1] <= 0) edges++;
                }
                return {rms: Math.sqrt(energy / 4800), hz: edges * 10};
            });
        }, frames);
        samples.forEach(({rms, hz}, i) => {
            const label = source + ' slot ' + i + ' measured ' + hz + ' Hz at RMS ' + rms;
            if (!expected[i]) assert.ok(rms < 0.0001, label);
            else assert.ok(rms > 0.01 && Math.abs(hz - expected[i]) <= 10, label);
        });
    }
});
