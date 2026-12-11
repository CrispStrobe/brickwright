// Boot the Open CPC firmware with CrispBASIC CPC in upper ROM slot 0 on the
// floooh/chips CPC 6128 core and read the screen back as text.
import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import path from 'node:path';

export async function bootCrispBasic ({chips = process.env.BW_CHIPS, firmware = process.env.CPC_FIRMWARE,
    font = process.env.CPC_FONT, rom = new URL('../build/crispbasic-cpc.rom', import.meta.url), files = null,
    rom1 = new URL('../build/crispbasic-cpc-asm.rom', import.meta.url), capture = false,
    extRom = process.env.CPC_EXT || path.join(path.dirname(firmware), 'cpc-ext.rom')} = {}) {
    const {default: create} = await import(pathToFileURL(path.join(chips, 'bw-chips.mjs')).href);
    const M = await create();
    const put = b => { const p = M._malloc(b.length); M.HEAPU8.set(b, p); return p; };
    const lower = new Uint8Array(await readFile(firmware));
    const basic = new Uint8Array(await readFile(rom));
    const glyphs = new Uint8Array(await readFile(font));
    const ext = extRom ? await readFile(extRom).then(b => new Uint8Array(b), () => null) : null;
    const h = M._bw_create(1, put(lower), lower.length, put(new Uint8Array(0x4000)), 0x4000, 0, 0, 44100);
    if (!h) throw new Error(M.UTF8ToString(M._bw_last_error()));
    M._bw_cpc_set_upper_rom(h, 0, put(basic), basic.length);
    if (rom1) {
        const asm = new Uint8Array(await readFile(rom1));
        M._bw_cpc_set_upper_rom(h, 1, put(asm), asm.length);
    }
    // Open CPC firmware's extension ROM (CPC_EXT, else cpc-ext.rom beside the
    // firmware) in slot 7, where KL ROM WALK finds it
    if (ext) M._bw_cpc_set_upper_rom(h, 7, put(ext), ext.length);
    // A minimal host for CrispBASIC CPC's file doorbell (request block at
    // &AE90, src/layout.inc host_blk; status &FE = pending): LOAD, SAVE and *CAT served from the
    // `files` map (name -> Uint8Array) between frames, as Brickwright does.
    const BLOCK = 0xAE90;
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
    // Output capture: a breakpoint on ROM 1's WRCH entry records every
    // character the interpreter writes (the BBC VDU stream, before the VDU
    // driver maps it to the firmware).
    // Input: KM WAIT CHAR and KM READ CHAR are redirected (in the RAM
    // jumpblock) through a one-character mailbox at &AEF0 that `feed` fills,
    // so programs and INPUT read scripted text at full speed. &AEF1 is set
    // while the interpreter waits for a key the mailbox does not have.
    const out = [];
    const queue = [];
    const MAILBOX = 0xAEF0, WANT = 0xAEF1, STUB = 0xAEC0;   // free static RAM (src/layout.inc)
    // ROM 1's WRCH entry (src/layout.inc R1_WRCH): every character goes through it
    const oswrch = capture ? 0xC006 : -1;
    let pending = -1, fed = -1;                      // in the mailbox / just taken (its echo is dropped)
    const refill = () => {
        if (rd(MAILBOX) !== 0) return;
        if (pending >= 0) { fed = pending; pending = -1; }
        if (queue.length) { pending = queue.shift(); wr(MAILBOX, pending); }
    };
    // Emulated time: the Open CPC firmware's 300 Hz interrupt count (its
    // variable at &B104, in the firmware RAM that starts at &B100).
    // bw_exec does not report how far it got before a breakpoint, so a slice
    // runs until this clock has advanced by its length.
    const elapsed = () => (rd(0xB104) | rd(0xB105) << 8 | rd(0xB106) << 16 | rd(0xB107) << 24) / 300 * 1e6;
    const slice = us => {
        const end = elapsed() + us;
        let left = us;
        for (;;) {
            M._bw_exec(h, left);
            if (M._bw_stopped(h)) {
                if (M._bw_cpu_op_pc(h) === oswrch) {
                    const ch = M._bw_cpu_reg(h, 2) >> 8;
                    if (pending >= 0 && rd(MAILBOX) === 0) { fed = pending; pending = -1; }
                    if (!(ch === fed && ch >= 32)) out.push(ch);   // not the echo of a fed key
                    fed = -1;
                }
                refill();
                left = Math.max(200, Math.min(us, end - elapsed()));
                if (elapsed() >= end) break;
                continue;
            }
            break;
        }
        refill();
    };
    const run = frames => {
        for (let i = 0; i < frames; i++) {
            slice(20000);
            if (files && rd(BLOCK + 1) === 0xFE) serve();
        }
    };
    const installInput = () => {
        // stub: ld a,(MB); or a; jr nz,got; ld a,1; ld (WANT),a; call KM_READ_CHAR; jr nc,stub; ret
        //  got: push af; xor a; ld (MB),a; ld (WANT),a; pop af; ret
        // read: ld a,(MB); or a; jp z,orig; call got; scf; ret
        // orig: the firmware's own KM READ CHAR entry (a LOW JUMP), copied
        const lo = a => a & 0xFF, hi = a => a >> 8;
        const GOT = STUB + 17, ORIG = STUB + 39;
        const code = [0x3A, lo(MAILBOX), hi(MAILBOX), 0xB7, 0x20, 0x0B, 0x3E, 0x01, 0x32, lo(WANT), hi(WANT),
            0xCD, 0x09, 0xBB, 0x30, 0xF0, 0xC9,
            0xF5, 0xAF, 0x32, lo(MAILBOX), hi(MAILBOX), 0x32, lo(WANT), hi(WANT), 0xF1, 0xC9,
            // STUB + 27: KM READ CHAR replacement
            0x3A, lo(MAILBOX), hi(MAILBOX), 0xB7, 0xCA, lo(ORIG), hi(ORIG), 0xCD, lo(GOT), hi(GOT), 0x37, 0xC9,
            rd(0xBB09), rd(0xBB0A), rd(0xBB0B)];
        code.forEach((b, i) => wr(STUB + i, b));
        wr(MAILBOX, 0); wr(WANT, 0);
        [0xC3, lo(STUB), hi(STUB)].forEach((b, i) => wr(0xBB06 + i, b));
        [0xC3, lo(STUB + 27), hi(STUB + 27)].forEach((b, i) => wr(0xBB09 + i, b));
    };
    const feed = str => {
        for (const ch of str) queue.push(ch === '\n' ? 13 : ch.charCodeAt(0) & 0xFF);
        refill();
    };
    // true once the interpreter waits for a key and no scripted input is left
    const idle = () => queue.length === 0 && rd(MAILBOX) === 0 && rd(WANT) === 1;
    const clearOut = () => { out.length = 0; };
    if (capture) {
        // patch the jumpblock as soon as the firmware has written it, before
        // the interpreter first waits for a key
        const unimplemented = () => rd16(0xBB07) === rd16(0xBB01);
        const installed = () => rd(0xBB06) === 0xCF || rd(0xBB06) === 0xC3;   // RST 1 (LOW JUMP) or JP
        // (and complete: stopped part way through writing an entry, the
        // firmware would put the rest of its address over the stub's)
        const entry = () => [0, 1, 2, 3, 4, 5].map(i => rd(0xBB06 + i)).join();
        for (let i = 0, last = ''; i < 4000; i++) {
            const now = installed() && !unimplemented() ? entry() : '';
            if (now && now === last) break;
            last = now;
            M._bw_exec(h, 250);
        }
        installInput();
        M._bw_set_breakpoint(h, oswrch);
    }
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
    return {M, h, run, text, type, press, out, feed, idle, clearOut, elapsed};
}
