// SPDX-License-Identifier: BSD-3-Clause
// The board supplies a bus and logical pixels. This module is the text
// and graphics subset of our ROM-free MOS for that bus.
import {createElectron, electronAddress} from './bw-board/electron.js';
import {checksum, copyStarterData} from './electron-checkpoint.mjs';
import {BbcSoundScheduler} from '../bbc-sound.mjs';

export function assemblyMachine(assembler, machine, keys, starterData) {
    if (machine === undefined && keys === undefined) return;
    if (assembler !== 'nmos6502' || machine !== 'electron')
        throw new TypeError('Expected the Electron machine with nmos6502');
    const board = createElectron({keys});
    // Optional teaching extension for BASIC word transfers only. Byte reads,
    // CPU instructions and debugger memory snapshots still see the real bus.
    if (starterData !== undefined) {
        const words = copyStarterData(starterData);
        const output = [], inputCheck = checksum(words);
        let index = 0;
        board.starter = {
            read() {
                if (index >= words.length) throw new RangeError('Electron Starter input exhausted');
                return words[index++];
            },
            write(value) {
                if (output.length >= 16384) throw new RangeError('Electron Starter output exceeds 16384 words');
                output.push(value);
                return 0;
            },
            snapshot: () => ({inputCheck, index, output: Int32Array.from(output)})
        };
    }
    // Keep BASIC's queue on the same 2 MHz clock as the ULA, independent
    // of wall time, TIME assignments and the presence of an audio device.
    const notes = [], snapshot = board.snapshot;
    let sequence = 0;
    const music = new BbcSoundScheduler({
        now: () => board.cycles / 2000,
        emit(record) {
            if (notes.length === 256) notes.shift();
            notes.push({...record, id: ++sequence});
        }
    });
    board.music = music;
    board.snapshot = () => {
        const frame = snapshot();
        if (board.starter) frame.starter = board.starter.snapshot();
        frame.sound.notes = notes.map(record => record.envelope ?
            {...record, envelope: record.envelope.slice()} : {...record});
        return frame;
    };
    return board;
}

// Original 5×7 designs, in ASCII order. Each pair is one row, centred
// in an eight-pixel cell. No character images are taken from a ROM.
const shapes = [
    '00000000000000','04040404040004','0a0a0a00000000','0a0a1f0a1f0a0a',
    '040f140e051e04','19190204081313','0c12140815120d','04040400000000',
    '02040808080402','08040202020408','0004150e150400','0004041f040400',
    '00000000000408','0000001f000000','00000000000004','01010204081010',
    '0e11131519110e','040c040404040e','0e11010204081f','1e01010e01011e',
    '02060a121f0202','1f101e0101110e','0608101e11110e','1f010204080808',
    '0e11110e11110e','0e11110f01020c','00000400000400','00000400000408',
    '01020408040201','00001f001f0000','10080402040810','0e110102040004',
    '0e11151716100e','0e11111f111111','1e11111e11111e','0f10101010100f',
    '1e11111111111e','1f10101e10101f','1f10101e101010','0f10101711110f',
    '1111111f111111','0e04040404040e','0702020202120c','11121418141211',
    '1010101010101f','111b1515111111','11191513111111','0e11111111110e',
    '1e11111e101010','0e11111115120d','1e11111e141211','0f10100e01011e',
    '1f040404040404','1111111111110e','111111110a0a04','1111111515150a',
    '11110a040a1111','11110a04040404','1f01020408101f','0e08080808080e',
    '10100804020101','0e02020202020e','040a1100000000','0000000000001f',
    '08040000000000','00000e010f110f','10101e1111111e','00000f1010100f',
    '01010f1111110f','00000e111f100e','0608081c080808','00000f110f010e',
    '10101e11111111','04000c0404040e','0200060202120c','101011121c1211',
    '0c04040404040e','00001a15151515','00001e11111111','00000e1111110e',
    '00001e111e1010','00000f110f0101','00001619101010','00000f100e011e',
    '08081c08080906','0000111111110f','00001111110a04','0000111115150a',
    '0000110a040a11','000011110f010e','00001f0204081f','02040408040402',
    '04040404040404','08040402040408','00000815020000'
].map(s => Uint8Array.from([...s.match(/../g), '00'], row => parseInt(row, 16) << 2));
// Additional original glyphs for the German Starter listings. The
// low-byte Latin-1 codes remain available for redefinition via VDU 23.
for (const [letter, bits] of Object.entries({
    Ä: '0a000e111f1111', Ö: '0a0e111111110e', Ü: '0a00111111110e', ß: '0e11121c12111e',
    ä: '0a000e010f110f', ö: '0a000e1111110e', ü: '0a00111111130d'
})) shapes[letter.charCodeAt(0) - 32] = Uint8Array.from([...bits.match(/../g), '00'], row => parseInt(row, 16) << 2);
const signed = (lo, hi) => (lo | hi << 8) << 16 >> 16;
const pitch = b => b.height === 250 ? 10 : 8;

export function electronVDU(board) {
    const defined = new Map();
    let ink, paper, pen, background, action, gx, gy, ox, oy, previousX, previousY, graphicsText;
    function colours() {
        ink = pen = Math.min(board.colours - 1, 7);
        paper = background = action = 0;
    }
    function reset() {
        colours();
        gx = gy = ox = oy = previousX = previousY = 0;
        graphicsText = false;
    }
    reset();
    const glyph = c => defined.get(c) ?? shapes[c - 32] ?? shapes[0];
    function draw(x, y, c) {
        const rows = glyph(c);
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++)
            board.plot(x * 8 + i, y * pitch(board) + j, rows[j] & (128 >> i) ? ink : paper);
    }
    function read(x, y) {
        // Look at the bytes actually displayed, including changes from STA.
        const rows = new Uint8Array(8);
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++)
            if (board.point(x * 8 + i, y * pitch(board) + j) !== paper) rows[j] |= 128 >> i;
        for (let c = 32; c <= 255; c++) {
            if ((shapes[c - 32] || defined.has(c)) && rows.every((bits, j) => bits === glyph(c)[j])) return c;
        }
        return 0;
    }
    function scroll() {
        // Move RAM, including raw graphics. Rows can straddle the ULA wrap.
        const pitchY = pitch(board), columns = board.width / 8;
        for (let y = 0; y < board.height - pitchY; y += pitchY) {
            for (let x = 0; x < board.width; x += 8 / Math.log2(board.colours)) {
                const dest = electronAddress(board, x, y), src = electronAddress(board, x, y + pitchY);
                board.memory.copyWithin(dest, src, src + 8);
            }
        }
        for (let x = 0; x < columns; x++) draw(x, board.height / pitchY - 1, 32);
    }
    const px = x => Math.floor(x * board.width / 1280);
    const py = y => 255 - Math.floor(y / 4);
    const point = (x, y) => board.height === 250 ? -1 : board.point(px(x + ox), py(y + oy));
    // VDU 5 writes in the current graphics colour, leaving the text
    // cursor and the graphics underneath the unlit pixels alone.
    function letter(c) {
        if (!graphicsText) return false;
        const rows = glyph(c), x = px(gx), y = py(gy);
        for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++)
            if (rows[j] & (128 >> i)) board.plot(x + i, y + j, pen);
        gx += 8 * 1280 / board.width;
        return true;
    }
    function plot(k, x, y) {
        if (board.height === 250) throw new RangeError('Graphics require Electron mode 0, 1, 2, 4 or 5');
        if (k > 15 && (k < 64 || k > 71) && ![77, 85, 97, 133, 145, 153, 193, 201].includes(k))
            throw new RangeError('Unsupported Electron PLOT ' + k);
        const lastX = px(previousX), lastY = py(previousY);
        let a = px(gx), b = py(gy);
        previousX = gx;
        previousY = gy;
        gx = (k & 4 ? ox : gx) + x;
        gy = (k & 4 ? oy : gy) + y;
        if (!(k & 3)) return;
        const u = px(gx), v = py(gy);
        const colour = (k & 3) === 3 ? background : pen;
        const op = (k & 3) === 2 ? 4 : action;
        const dot = (i, j) => {
            const old = board.point(i, j);
            if (old < 0) return;
            const next = [colour, old | colour, old & colour, old ^ colour, ~old][op];
            board.plot(i, j, next & (board.colours - 1));
        };
        if (k === 77 || k === 133) {
            // Horizontal span and four-connected background fill. Mark on
            // enqueue so even XOR or drawing the background terminates.
            if (board.point(u, v) !== background) return;
            if (k === 77) {
                for (let i = u; i >= 0 && board.point(i, v) === background; i--) dot(i, v);
                for (let i = u + 1; i < board.width && board.point(i, v) === background; i++) dot(i, v);
                return;
            }
            const seen = new Uint8Array(board.width * board.height);
            const queue = new Uint32Array(seen.length);
            let tail = 0;
            const push = (i, j) => {
                const index = i + board.width * j;
                if (!seen[index] && board.point(i, j) === background) {
                    seen[index] = 1;
                    queue[tail++] = index;
                }
            };
            push(u, v);
            for (let head = 0; head < tail; head++) {
                const i = queue[head] % board.width, j = Math.floor(queue[head] / board.width);
                dot(i, j);
                push(i - 1, j); push(i + 1, j); push(i, j - 1); push(i, j + 1);
            }
            return;
        }
        if (k === 85) {
            // Rasterise the last three plot positions, clipped to RAM.
            const left = Math.max(0, Math.min(lastX, a, u)), right = Math.min(board.width - 1, Math.max(lastX, a, u));
            const top = Math.max(0, Math.min(lastY, b, v)), bottom = Math.min(255, Math.max(lastY, b, v));
            for (let j = top; j <= bottom; j++) for (let i = left; i <= right; i++) {
                const p = (a - lastX) * (j - lastY) - (b - lastY) * (i - lastX);
                const q = (u - a) * (j - b) - (v - b) * (i - a);
                const r = (lastX - u) * (j - v) - (lastY - v) * (i - u);
                if (Math.min(p, q, r) >= 0 || Math.max(p, q, r) <= 0) dot(i, j);
            }
            return;
        }
        // Also accept the rectangle and circle commands emitted by
        // CrispBASIC's SDL-style statements. Bound work to visible pixels.
        if (k === 97) {
            const left = Math.max(0, Math.min(a, u)), right = Math.min(board.width - 1, Math.max(a, u));
            const top = Math.max(0, Math.min(b, v)), bottom = Math.min(255, Math.max(b, v));
            for (let row = top; row <= bottom; row++)
                for (let col = left; col <= right; col++) dot(col, row);
            return;
        }
        if (k === 145 || k === 153 || k === 193 || k === 201) {
            const ellipse = k >= 193, filled = k === 153 || k === 201;
            const rx = ellipse ? Math.abs(a - lastX) * 1280 / board.width : Math.hypot(x, y);
            const ry = ellipse ? Math.abs(y) : rx, sx = board.width / 1280;
            if (ellipse) { a = lastX; b = lastY; }
            if (!rx || !ry) { dot(a, b); return; }
            // Outline pixels come from both axes to keep steep arcs connected.
            const edge = new Set();
            for (let j = 0; j < 256; j++) {
                const r2 = ry * ry - ((j - b) * 4) ** 2;
                if (r2 < 0) continue;
                const d = Math.round(Math.sqrt(r2) * (rx / ry) * sx);
                if (filled) {
                    for (let i = Math.max(0, a - d); i <= Math.min(board.width - 1, a + d); i++) dot(i, j);
                } else for (const i of [a - d, a + d]) {
                    if (i >= 0 && i < board.width) edge.add(j * board.width + i);
                }
            }
            if (!filled) {
                for (let i = 0; i < board.width; i++) {
                    const r2 = rx * rx - ((i - a) / sx) ** 2;
                    if (r2 < 0) continue;
                    const d = Math.round(Math.sqrt(r2) * (ry / rx) / 4);
                    for (const j of [b - d, b + d]) if (j >= 0 && j < 256) edge.add(j * board.width + i);
                }
                for (const at of edge) dot(at % board.width, Math.floor(at / board.width));
            }
            return;
        }
        if (k & 64) { dot(u, v); return; }
        const dx = Math.abs(u - a), dy = -Math.abs(v - b);
        let err = dx + dy;
        for (;;) {
            if (a === u && b === v) {
                if (!(k & 8)) dot(a, b);
                return;
            }
            dot(a, b);
            const twice = err * 2;
            if (twice >= dy) { err += dy; a += a < u ? 1 : -1; }
            if (twice <= dx) { err += dx; b += b < v ? 1 : -1; }
        }
    }
    function command(code, args) {
        const [a, b, c, d, e] = args, mask = board.colours - 1;
        switch (code) {
            case 4: graphicsText = false; break;
            case 5: graphicsText = board.height === 256; break;
            case 12: board.clear(paper); break;
            case 16: board.clear(background); break;
            case 17: if (a & 128) paper = a & mask; else ink = a & mask; break;
            case 18:
                if (a > 4) throw new RangeError('Expected Electron GCOL action 0–4');
                action = a;
                if (b & 128) background = b & mask; else pen = b & mask;
                break;
            case 19:
                if (b > 15) throw new RangeError('Expected physical colour 0–15');
                board.setColour(a & mask, b);
                break;
            case 20: board.resetPalette(); colours(); break;
            case 22: board.setMode(a); reset(); break;
            case 23: if (a >= 32) defined.set(a, Uint8Array.from(args.slice(1))); break;
            case 25: plot(a, signed(b, c), signed(d, e)); break;
            case 29: ox = signed(a, b); oy = signed(c, d); break;
        }
    }
    return {draw, read, scroll, command, point, letter};
}
