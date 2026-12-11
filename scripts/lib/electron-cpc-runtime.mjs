// SPDX-License-Identifier: BSD-3-Clause
// #2647 owns the new ROM set. Never mix its extension and memory map
// with the older compact/foreground ROMs on the gallery branch.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

export const runtimeRevision = '79c5e0dce6084e05d259682ab23596a24560ccd4';
const hash = bytes => createHash('sha256').update(bytes).digest('hex');

export async function cpcRuntime (root = process.env.CPC_RUNTIME_ROOT) {
    const gui = root ? resolve(root, 'overlay/scratch-gui') :
        fileURLToPath(new URL('../../services/electron-cpc/', import.meta.url));
    const read = async (file, expected) => {
        const bytes = await readFile(resolve(gui, file));
        assert.equal(hash(bytes), expected, 'Unexpected CPC dependency ' + file + ' (use ' + runtimeRevision + ')');
        return bytes;
    };
    const session = 'src/lib/retro-chips.js';
    const [chips, cpc] = await Promise.all([
        read('static/chips/manifest.json', '2eac66a0722649ba1638066a140fa9d60a43a1af6a8f3ba153775e5174fe872a').then(JSON.parse),
        read('static/cpc-open/manifest.json', 'b6bbb568427fab25407d037b1382d31b27927bed8c07f79a7bdb08f950a80951').then(JSON.parse),
        read(session, '06d43bfd1bd436f74b037d15d148d7d17785b7def5d0bfe0b4f20617a68d3364')
    ]);
    const [os, basic, mos, ext, wasmBinary] = await Promise.all([
        ...['cpc-firmware.rom', 'crispbasic-cpc.rom', 'crispbasic-cpc-asm.rom', 'cpc-ext.rom']
            .map(name => read('static/cpc-open/' + name, cpc.sha256[name])),
        ...['bw-chips.wasm', 'bw-chips.mjs'].map(name => read('static/chips/' + name, chips.files[name].sha256))
    ]);
    const [{createRetroSession}, {default: create}] = await Promise.all([
        import(pathToFileURL(resolve(gui, session)).href),
        import(pathToFileURL(resolve(gui, 'static/chips/bw-chips.mjs')).href)
    ]);
    const roms = {os, basic, upper: [{slot: 1, bytes: mos}, {slot: 7, bytes: ext}]};
    const compiled = await WebAssembly.compile(wasmBinary);
    const core = await create({instantiateWasm: (imports, receive) =>
        receive(new WebAssembly.Instance(compiled, imports))});
    return {gui, roms, core, createRetroSession};
}

// Record the bytes sent to BBC OSWRCH, the real screen RAM and the AY
// output. The running machine still reads the ordinary CPC key matrix.
export async function cpcMachine ({core, roms, createRetroSession}, programs, {trackInput = false} = {}) {
    const observed = Object.create(core);
    const loads = [];
    // On the pinned 6128 ROM pair the gate at &AD00 selects a MOS entry
    // by HL. Watching the gate lets a screen probe see the next keyboard
    // request as well as the text, even if both occur within one slice.
    const breakpoint = trackInput ? 0xad00 : 0xc006;
    let inputAt = -1;
    let handle, tick, frames = 0, output = '', peak = 0, maxFree = 0, minGap = Infinity;
    const rd = address => core._bw_mem_read(handle, address);
    const word = address => rd(address) | (rd(address + 1) << 8);
    const sample = () => {
        // BBCZ80 DATA.Z80: FREE is the first unused heap byte. SP is
        // sampled at WRCH calls and at slice boundaries, never inferred
        // from a successful DIM or from the length of the program.
        const free = word(0x42e0), sp = core._bw_cpu_reg(handle, 1);
        if (free < 0x4300 || sp > word(0x42e2) || sp < free) return;
        maxFree = Math.max(maxFree, free);
        minGap = Math.min(minGap, sp - free);
    };
    observed._bw_create = (...args) => (handle = core._bw_create(...args));
    // Avoid allocating a large RGBA copy every 20 ms during a headless run.
    // This does not affect the CRTC, CPU, stored screen bytes or sound chip.
    observed._bw_rgba = () => 0;
    observed._bw_screen_width = () => 0;
    observed._bw_exec = (h, us) => {
        const start = rd(0xb104); // low byte of the 300 Hz firmware clock
        let left = us;
        for (let attempt = 0; attempt < 4096; attempt++) {
            core._bw_exec(h, left);
            programs.poll?.(core, h);
            if (loads.length < 2) return;
            sample();
            if (!core._bw_stopped(h)) return;
            assert.equal(core._bw_cpu_op_pc(h), breakpoint);
            const entry = trackInput ? core._bw_cpu_reg(h, 5) : 0xc006;
            const a = (core._bw_cpu_reg(h, 2) >> 8) & 255;
            if (entry === 0xc006) output += String.fromCharCode(a);
            // OSRDCH, OSLINE or OSBYTE 129 (INKEY).
            if (entry === 0xc009 || entry === 0xc00c || (entry === 0xc00f && a === 129)) inputAt = output.length;
            if (output.length > 500000) throw new Error('CPC output limit');
            left = us - ((rd(0xb104) - start) & 255) * 3333;
            if (left <= 0) return;
        }
        throw new Error('CPC firmware clock stalled');
    };
    observed._bw_audio_clear = h => {
        if (loads.length >= 2) {
            const first = core._bw_audio_ptr(h) >> 2;
            const end = first + core._bw_audio_count(h);
            let low = Infinity, high = -Infinity;
            for (let i = first; i < end; i++) {
                const value = core.HEAPF32[i];
                low = Math.min(low, value);
                high = Math.max(high, value);
            }
            peak = Math.max(peak, high - low);
        }
        core._bw_audio_clear(h);
    };
    const files = {get (name) {
        loads.push(name);
        if (loads.length === 2) core._bw_set_breakpoint(handle, breakpoint);
        return programs.get(name);
    }};
    const session = await createRetroSession({profile: 'crispbasic-cpc', source: '10 CHAIN "BOOT"', files, roms,
        core: observed, audio: false, schedule: fn => { tick = fn; return 1; }, unschedule () {}});
    const run = (limit, condition = () => false) => {
        for (let i = 0; i < limit; i++) {
            tick();
            frames++;
            const error = output.slice(-90).match(/\r\n([^\r\n]+ at line \d+)/);
            if (error) throw new Error(loads.at(-1) + ': ' + error[1]);
            if (condition(output)) return true;
        }
        return false;
    };
    const type = keys => {
        for (const char of keys) {
            const key = char === '\r' ? 'Enter' : char;
            session.keyDown(key);
            session.keyUp(key);
        }
    };
    const screen = () => {
        const first = core._bw_ram_ptr(handle) + 0xc000;
        return core.HEAPU8.slice(first, first + 0x4000);
    };
    return {
        loads, type, run, screen, stop: session.stop,
        frame () {
            // Read the rendered display on demand, with palette and CRTC position.
            const first = core._bw_rgba(handle);
            const width = core._bw_screen_width(handle), height = core._bw_screen_height(handle);
            assert.ok(first && width && height);
            return {width, height, pixels: core.HEAPU8.slice(first, first + width * height * 4)};
        },
        text: () => output,
        inputAt: () => inputAt,
        report: () => ({frames, minGap, peakHeapEnd: maxFree, audioSpan: Number(peak.toFixed(4))})
    };
}
