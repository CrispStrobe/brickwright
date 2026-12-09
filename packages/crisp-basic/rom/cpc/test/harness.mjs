// Boot the Open CPC firmware with CrispBASIC CPC in upper ROM slot 0 on the
// floooh/chips CPC 6128 core and read the screen back as text.
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';

export async function bootCrispBasic ({chips = process.env.BW_CHIPS, firmware = process.env.CPC_FIRMWARE,
    font = process.env.CPC_FONT, rom = new URL('../build/crispbasic-cpc.rom', import.meta.url), files = null,
    rom1 = new URL('../build/crispbasic-cpc-asm.rom', import.meta.url)} = {}) {
    const {default: create} = await import(pathToFileURL(path.join(chips, 'bw-chips.mjs')).href);
    const M = await create();
    const put = b => { const p = M._malloc(b.length); M.HEAPU8.set(b, p); return p; };
    const lower = new Uint8Array(await readFile(firmware));
    const basic = new Uint8Array(await readFile(rom));
    const glyphs = new Uint8Array(await readFile(font));
    const h = M._bw_create(1, put(lower), lower.length, put(new Uint8Array(0x4000)), 0x4000, 0, 0, 44100);
    if (!h) throw new Error(M.UTF8ToString(M._bw_last_error()));
    M._bw_cpc_set_upper_rom(h, 0, put(basic), basic.length);
    if (rom1) {
        const asm = new Uint8Array(await readFile(rom1));
        M._bw_cpc_set_upper_rom(h, 1, put(asm), asm.length);
    }
    // A minimal host for CrispBASIC CPC's file doorbell (request block at
    // &B790, status &FE = pending): LOAD, SAVE and *CAT served from the
    // `files` map (name -> Uint8Array) between frames, as Brickwright does.
    const BLOCK = 0xB790;
    const rd = a => M._bw_mem_read(h, a);
    const rd16 = a => rd(a) | rd(a + 1) << 8;
    const wr = (a, v) => M._bw_mem_write(h, a, v);
    const serve = () => {
        const op = rd(BLOCK), ptr = rd16(BLOCK + 2), addr = rd16(BLOCK + 4), len = rd16(BLOCK + 6);
        let name = '';
        for (let i = 0; i < 64 && rd(ptr + i) !== 13; i++) name += String.fromCharCode(rd(ptr + i));
        name = name.trim().replace(/^"|"$/g, '').toUpperCase();
        let status = 3;
        if (op === 1) {
            const data = files.get(name);
            status = !data ? 1 : data.length > len ? 2 : 0;
            if (status === 0) data.forEach((b, i) => wr(addr + i, b));
        } else if (op === 2) {
            files.set(name, Uint8Array.from({length: len}, (_, i) => rd(addr + i)));
            status = 0;
        } else if (op === 3) {
            const text = [...files.keys()].sort().join('  ').slice(0, len - 1);
            [...text].forEach((ch, i) => wr(addr + i, ch.charCodeAt(0)));
            wr(addr + text.length, 13);
            status = 0;
        }
        wr(BLOCK + 1, status);
    };
    const run = frames => {
        for (let i = 0; i < frames; i++) {
            M._bw_exec(h, 20000);
            if (files && rd(BLOCK + 1) === 0xFE) serve();
        }
    };
    const screenByte = a => M.HEAPU8[M._bw_ram_ptr(h) + 3 * 0x4000 + (a - 0xC000)];
    // glyph rows (pen 1, mode 1) -> character
    const byRows = new Map();
    for (let c = 32; c < 127; c++) {
        const key = Array.from(glyphs.slice(c * 8, c * 8 + 8)).join(',');
        if (!byRows.has(key)) byRows.set(key, String.fromCharCode(c));
    }
    const text = () => Array.from({length: 25}, (_, row) => Array.from({length: 40}, (_, col) => {
        const rows = Array.from({length: 8}, (_, line) => {
            const a = 0xC000 + line * 0x800 + row * 80 + col * 2;
            return (screenByte(a) & 0xF0) | (screenByte(a + 1) >> 4);
        });
        return byRows.get(rows.join(',')) ?? '?';
    }).join('').replace(/\s+$/, '')).join('\n').replace(/\n+$/, '');
    const press = async (code, frames = 3) => { M._bw_key_down(h, code); run(frames); M._bw_key_up(h, code); run(frames); };
    const type = async line => { for (const ch of line) await press(ch.charCodeAt(0)); await press(13); };
    return {M, h, run, text, type, press};
}
