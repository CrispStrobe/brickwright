// SPDX-License-Identifier: BSD-3-Clause
// Render the VDU subset used by the standalone MODE 1 and 9 activities.
// Retain incomplete opcodes across worker messages, including RGB parameters.
const lengths = [0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,2,5,0,0,1,9,8,5,0,0,4,4,0,2];
const colour = ['#000','#f00','#0f0','#ff0','#00f','#f0f','#0ff','#fff'];
const signed = (lo, hi) => (lo + (hi << 8)) << 16 >> 16;
const px = x => x / 2;
const py = y => 511 - y / 2;

export function createScreen(canvas, printer) {
    const ctx = canvas.getContext('2d', {alpha: false});
    ctx.font = 'bold 16px monospace';
    ctx.textAlign = 'center';
    ctx.lineWidth = 2;
    let opcode = null, args = [];
    let palette, ink, paper, pen, graphics, col, row, gx, gy, prevX, prevY;
    const unsupported = new Set();
    function clear() {
        ctx.fillStyle = palette[paper];
        ctx.fillRect(0, 0, 640, 512);
        col = row = 0;
    }
    function reset(mode) {
        palette = [...colour, ...colour];
        ink = pen = mode === 1 ? 3 : 7;
        paper = gx = gy = prevX = prevY = 0;
        graphics = false;
        clear();
    }
    function glyph(code, x, y) {
        ctx.save();
        ctx.translate(x + 8, y + 13);
        ctx.scale(1.35, 1);
        ctx.fillText(String.fromCharCode(code), 0, 0, 11);
        ctx.restore();
    }
    function print(code) {
        if (graphics) {
            ctx.fillStyle = palette[pen];
            glyph(code, px(gx), py(gy));
            gx += 32;
        } else {
            if (col >= 40) { col = 0; row++; }
            if (row >= 32) {
                ctx.drawImage(canvas, 0, -16);
                ctx.fillStyle = palette[paper];
                ctx.fillRect(0, 496, 640, 16);
                row = 31;
            }
            ctx.fillStyle = palette[paper];
            ctx.fillRect(col * 16, row * 16, 16, 16);
            ctx.fillStyle = palette[ink];
            glyph(code, col * 16, row * 16);
            col++;
        }
    }
    // SKETCH uses PLOT 77 on MODE 9's black canvas. Stop at the
    // nearest ink in each direction and preserve both boundary pixels.
    function span(x, y) {
        if (x < 0 || x >= 640 || y < 0 || y >= 512) return;
        const row = ctx.getImageData(0, y, 640, 1).data;
        const blank = i => !(row[i * 4] || row[i * 4 + 1] || row[i * 4 + 2]);
        if (!blank(x)) return;
        let left = x, right = x;
        while (left > 0 && blank(left - 1)) left--;
        while (right < 639 && blank(right + 1)) right++;
        ctx.fillRect(left, y, right - left + 1, 1);
    }
    // PLOT 133 fills the four-connected background at the seed. As with
    // PLOT 77, SKETCH uses black paper. Mark spans in a private snapshot
    // so revisiting a region never requires another canvas readback.
    function bucket(x, y) {
        if (x < 0 || x >= 640 || y < 0 || y >= 512) return;
        const pixels = ctx.getImageData(0, 0, 640, 512).data;
        const blank = i => !(pixels[4 * i] || pixels[4 * i + 1] || pixels[4 * i + 2]);
        const pending = [640 * y + x];
        while (pending.length) {
            const seed = pending.pop();
            if (!blank(seed)) continue;
            const row = Math.floor(seed / 640), start = row * 640;
            let left = seed, right = seed;
            while (left > start && blank(left - 1)) left--;
            while (right < start + 639 && blank(right + 1)) right++;
            ctx.fillRect(left - start, row, right - left + 1, 1);
            let above = false, below = false;
            for (let i = left; i <= right; i++) {
                pixels[4 * i] = 1;
                // Queue just one seed per adjoining run, including any
                // run that may extend past either end of this span.
                const up = row > 0 && blank(i - 640);
                const down = row < 511 && blank(i + 640);
                if (up && !above) pending.push(i - 640);
                if (down && !below) pending.push(i + 640);
                above = up;
                below = down;
            }
        }
    }
    function plot([op, xl, xh, yl, yh]) {
        const x = signed(xl, xh) + (op & 4 ? 0 : gx);
        const y = signed(yl, yh) + (op & 4 ? 0 : gy);
        const x0 = px(gx), y0 = py(gy), x1 = px(x), y1 = py(y);
        const fill = op & 3;
        ctx.strokeStyle = ctx.fillStyle = palette[pen];
        ctx.beginPath();
        if (fill === 1) {
            switch (op & ~7) {
            case 0: case 8:
                ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke(); break;
            case 64: ctx.fillRect(x1, y1, 2, 2); break;
            case 72: span(Math.floor(x1), Math.floor(y1)); break;
            case 80:
                ctx.moveTo(px(prevX), py(prevY)); ctx.lineTo(x0, y0); ctx.lineTo(x1, y1);
                ctx.closePath(); ctx.fill(); break;
            case 96:
                ctx.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0) + 1, Math.abs(y1 - y0) + 1); break;
            case 128: bucket(Math.floor(x1), Math.floor(y1)); break;
            case 144: case 152:
                ctx.arc(x0, y0, Math.hypot(x1 - x0, y1 - y0), 0, 2 * Math.PI);
                if (op & 8) ctx.fill(); else ctx.stroke();
                break;
            case 192: case 200:
                ctx.ellipse(px(prevX), py(prevY), Math.abs(x0 - px(prevX)), Math.abs(y1 - y0), 0, 0, 2 * Math.PI);
                if (op & 8) ctx.fill(); else ctx.stroke();
                break;
            default: unsupported.add('PLOT ' + op);
            }
        } else if (fill) unsupported.add('PLOT ' + op);
        prevX = gx; prevY = gy;
        gx = x; gy = y;
    }
    function command(code, params) {
        const [n, m, red, green, blue] = params;
        switch (code) {
        case 0: case 6: case 7: break;
        case 1: printer?.(n); break; // VDU 1 leaves the display alone.
        case 4: graphics = false; break;
        case 5: graphics = true; break;
        case 8: col = Math.max(0, col - 1); break;
        case 9: col++; break;
        case 10: row++; break;
        case 11: row--; break;
        case 12: clear(); break;
        case 13: col = 0; break;
        case 17: if (n & 128) paper = n & 15; else ink = n & 15; break;
        case 18:
            if (n !== 0) unsupported.add('GCOL ' + n);
            pen = m & 15; break;
        case 19: palette[n] = m === 16 ? 'rgb(' + [red, green, blue].join(',') + ')' : colour[m & 7]; break;
        case 22: reset(n); break;
        case 23: if (n !== 1) unsupported.add('VDU 23,' + n); break;
        case 25: plot(params); break;
        case 30: col = row = 0; break;
        case 31: col = n; row = m; break;
        default: unsupported.add('VDU ' + code);
        }
    }
    reset(1);
    return {
        unsupported,
        write(bytes) {
            for (const byte of bytes) {
                if (opcode === null) {
                    if (byte >= 32) { print(byte); continue; }
                    opcode = byte;
                } else args.push(byte);
                if (args.length === lengths[opcode]) {
                    command(opcode, args);
                    opcode = null;
                    args = [];
                }
            }
        }
    };
}
