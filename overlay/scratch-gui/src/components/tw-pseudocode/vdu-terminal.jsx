import React from 'react';
import {VduDecoder} from 'bw-board/vdu-decoder.js';

/**
 * VduTerminal — BBC BASIC VDU terminal with canvas graphics.
 *
 * The BBC's graphics are a BYTE PROTOCOL: MOVE/DRAW/PLOT/COLOUR are
 * VDU control sequences on the same stream as printed text. This
 * component feeds the raw serial output through VduDecoder and renders:
 * - opaque text cells (VDU 4) on a fixed 40-column by 16-row preview grid
 *   until a MODE selects its own grid; transparent text at the graphics
 *   cursor (VDU 5)
 * - relative/absolute lines (solid and dotted), points, filled triangles,
 *   rectangles, circles, ellipses and flood fills (PLOT 72, 88, 128, 136)
 * - GCOL plotting modes 0-4 (plot, OR, AND, EOR, invert) and the inverse
 *   PLOT action, on logical colour numbers as the BBC does
 * - text windows (VDU 28) and graphics windows (VDU 24), reset by VDU 26
 * - palette changes (VDU 19, including split RGB parameters) and VDU 20
 *
 * BBC BASIC screen coordinates: origin at bottom-left, Y increases
 * upward, 1280×1024 logical units in MODE 0-9.
 * The 40x32 MODEs (1, 4, 9) use BBC BASIC for SDL's real 640x512 pixels
 * (16-pixel cells); other MODEs keep the compact 320x256 canvas, and every
 * new run starts again at 320x256. Before any MODE the preview does not
 * scroll; text outside its grid is reported instead of painted off-canvas.
 */

// BBC BASIC 8-colour palette (physical colours 0-7)
const PALETTE = [
    '#000000', '#ff0000', '#00ff00', '#ffff00',
    '#0000ff', '#ff00ff', '#00ffff', '#ffffff'
];

const L10N = {
    en: {vduTitle: 'BBC BASIC screen', unsupported: 'Canvas preview could not render:'},
    de: {vduTitle: 'BBC-BASIC-Bildschirm', unsupported: 'Die Canvas-Vorschau konnte nicht darstellen:'}
};
const pickLocale = () => { try { return /^de/i.test(navigator.language) ? 'de' : 'en'; } catch { return 'en'; } };

class VduTerminal extends React.Component {
    // BBC BASIC for SDL/Windows screen MODEs: text columns, rows and colours.
    // https://www.bbcbasic.co.uk/bbcwin/manual/bbcwin3.html#modes
    // MODEs 0-9 share the 1280x1024 graphics units this preview maps; larger
    // MODEs (10-33) have other unit ranges and are reported, not guessed.
    static MODES = {
        0: [80, 32, 2], 1: [40, 32, 4], 2: [20, 32, 16], 3: [80, 25, 16],
        4: [40, 32, 2], 5: [20, 32, 4], 6: [40, 25, 16], 7: [40, 25, 8],
        8: [80, 32, 16], 9: [40, 32, 16]
    };
    // Physical colours 0-15 (8-15 are the bright set) and each depth's defaults.
    static PHYSICAL = [...PALETTE, '#808080', '#ff8080', '#80ff80', '#ffff80', '#8080ff', '#ff80ff', '#80ffff', '#ffffff'];
    static DEFAULT_LOGICAL = {2: [0, 7], 4: [0, 1, 3, 7], 8: [0, 1, 2, 3, 4, 5, 6, 7],
        16: Array.from({length: 16}, (_, index) => index)};
    // PLOT families drawn: lines 0-56 (solid/dotted, endpoint variants), point 64,
    // row fills 72 and 88, triangle 80, rectangle 96, flood fills 128 and 136,
    // CIRCLE 144, CIRCLE FILL 152, ELLIPSE 192, ELLIPSE FILL 200.
    static PLOT_FAMILIES = [0, 8, 16, 24, 32, 40, 48, 56, 64, 72, 80, 88, 96, 128, 136, 144, 152, 192, 200];

    constructor (props) {
        super(props);
        this._canvasRef = React.createRef();
        this.state = {unsupported: []};
        this._resetState();
    }

    _resetState () {
        this._decoder = new VduDecoder();
        this._gx = 0; // graphics cursor x (logical 0-1279)
        this._gy = 0; // graphics cursor y (logical 0-1023)
        this._previousPoint = [0, 0];
        this._originX = 0;
        this._originY = 0;
        this._gcol = 7; // graphics foreground colour
        this._gBgCol = 0;
        this._gmode = 0;
        this._gBgMode = 0;
        this._textCol = 7; // text foreground colour
        this._bgCol = 0; // background colour
        this._cx = 0; // text cursor column
        this._cy = 0; // text cursor row
        this._processed = 0; // bytes already processed from props.output
        this._lastOutput = '';
        this._unsupported = new Set();
        // Before any MODE the preview is the fixed 40x16 grid in eight colours.
        this._mode = null;
        this._cols = 40;
        this._rows = 16;
        this._depth = null;
        this._colours = PALETTE.slice();
        this._textWindow = null; // {left, top, right, bottom} in text cells
        this._graphicsWindow = null; // {left, bottom, right, top} in absolute logical units
        this._dotPhase = 0;
        this._graphicsText = false; // VDU 5: text at the graphics cursor
        // Each run starts on the compact canvas, whatever MODE the last one chose.
        this._resizeCanvas(320, 256);
    }

    _resizeCanvas (width, height) {
        const canvas = this._canvasRef.current;
        if (!canvas) return;
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
    }

    _colour (n) {
        return this._colours[n % this._colours.length];
    }

    _defaultColours () {
        return this._depth === null ? PALETTE.slice() :
            VduTerminal.DEFAULT_LOGICAL[this._depth].map(index => VduTerminal.PHYSICAL[index]);
    }

    _selectMode (n) {
        if (!VduTerminal.MODES[n]) this._cannotRender(`MODE ${n}`);
        const mode = VduTerminal.MODES[n] ? n : n & 7;
        const [cols, rows, depth] = VduTerminal.MODES[mode];
        this._mode = mode;
        this._cols = cols;
        this._rows = rows;
        this._depth = depth;
        this._colours = this._defaultColours();
        // BBC BASIC for SDL draws every MODE 0-9 on 640x512 pixels; the 40x32
        // modes get that real resolution (16-pixel cells), the rest stay compact.
        if (cols === 40 && rows === 32) this._resizeCanvas(640, 512);
        else this._resizeCanvas(320, 256);
    }

    componentDidMount () {
        this._draw();
        // The lazy renderer often mounts after the first worker output (or
        // even completion), so its initial props are part of the stream too.
        this._processNew();
    }

    componentDidUpdate (prevProps) {
        const output = this.props.output || '';
        const reset = this.props.resetKey !== prevProps.resetKey || !output.startsWith(this._lastOutput);
        if (reset) {
            this._resetState();
            this._draw();
        }
        if (reset || this.props.output !== prevProps.output) {
            this._processNew();
        }
    }

    _processNew () {
        const output = this.props.output || '';
        this._lastOutput = output;
        if (output.length <= this._processed) { this._publishUnsupported(); return; }
        const newBytes = output.slice(this._processed);
        this._processed = output.length;

        for (let i = 0; i < newBytes.length; i++) {
            const events = this._decoder.push(newBytes.charCodeAt(i));
            for (const ev of events) this._handleEvent(ev);
        }
        this._publishUnsupported();
    }

    _publishUnsupported () {
        const unsupported = [...this._unsupported];
        if (unsupported.join('\n') !== this.state.unsupported.join('\n')) this.setState({unsupported});
    }

    _cannotRender (operation) {
        // A program cannot grow UI state indefinitely by sending unknown VDUs.
        if (this._unsupported.size < 16) this._unsupported.add(operation);
    }

    // The text window in cells (VDU 28), or the whole grid.
    _textBounds () {
        return this._textWindow || {left: 0, top: 0, right: this._cols - 1, bottom: this._rows - 1};
    }

    // The text window in canvas pixels.
    _textRect (canvas) {
        const {left, top, right, bottom} = this._textBounds();
        const w = canvas.width / this._cols, h = canvas.height / this._rows;
        return {x: left * w, y: top * h, w: (right - left + 1) * w, h: (bottom - top + 1) * h};
    }

    // Before any MODE the fixed preview reports text below the grid; a MODE
    // or an explicit text window scrolls like the BBC.
    _scrolls () {
        return this._mode !== null || this._textWindow !== null;
    }

    _moveTextCursor (dx, dy = 0, pending = false) {
        const {left, top, right, bottom} = this._textBounds();
        const width = right - left + 1;
        const column = this._cx - left + dx;
        this._cx = left + (((column % width) + width) % width);
        this._cy += dy + Math.floor(column / width);
        const scrolls = this._scrolls();
        // BBC BASIC for SDL's default 'pending scroll' (VDU 23,16 bit 0 = 0):
        // a character in the last cell defers the scroll until just before the
        // next character, so the last cell is usable and a reposition cancels it.
        if (scrolls && this._cy > bottom && !pending) this._scroll(this._cy - bottom);
        if (scrolls && this._cy < top) this._cy = top;
    }

    _scroll (lines) {
        const canvas = this._canvasRef.current;
        const {bottom, top} = this._textBounds();
        this._cy = bottom;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const {x, y, w, h} = this._textRect(canvas);
        const shift = Math.min(lines, bottom - top + 1) * (canvas.height / this._rows);
        if (typeof ctx.drawImage === 'function' && shift < h) ctx.drawImage(canvas, x, y + shift, w, h - shift, x, y, w, h - shift);
        ctx.fillStyle = this._colour(this._bgCol);
        ctx.fillRect(x, y + h - shift, w, shift);
    }

    _paintTextCell (ctx, char = null) {
        const {bottom} = this._textBounds();
        if (char !== null && this._cy > bottom && this._scrolls()) this._scroll(this._cy - bottom);
        if (this._cx < 0 || this._cx >= this._cols || this._cy < 0 || this._cy >= this._rows) {
            this._cannotRender(`text outside ${this._cols}x${this._rows} preview (scrolling unavailable)`);
            return;
        }
        const canvas = this._canvasRef.current;
        const w = canvas.width / this._cols, h = canvas.height / this._rows;
        const x = this._cx * w, y = this._cy * h;
        // VDU 4 text is opaque, including spaces used to erase old text.
        // Keep graphics background colour independent of these text cells.
        ctx.fillStyle = this._colour(this._bgCol);
        ctx.fillRect(x, y, w, h);
        if (char === null) return;
        // A glyph must not spill into its neighbour and survive a later erase.
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
        ctx.fillStyle = this._colour(this._textCol);
        ctx.font = `${Math.round(Math.min(h * 0.75, w * 1.5))}px monospace`;
        ctx.fillText(char, x + Math.min(2, w / 4), y + h * 13 / 16);
        ctx.restore();
    }

    // VDU 5: the glyph's cell has its top-left at the graphics cursor and a
    // transparent background; the cursor then advances one character width.
    _paintGraphicsText (ctx, W, H, char) {
        const w = W / this._cols, h = H / this._rows;
        const x = (((this._gx) / 1280) * W), y = H - 1 - (((this._gy) / 1024) * H);
        this._withGraphicsClip(ctx, W, H, () => {
            if (char === null) {
                ctx.fillStyle = this._colour(this._gBgCol);
                ctx.fillRect(x, y, w, h);
                return;
            }
            ctx.fillStyle = this._colour(this._gcol);
            ctx.font = `${Math.round(Math.min(h * 0.75, w * 1.5))}px monospace`;
            ctx.fillText(char, x + Math.min(2, w / 4), y + h * 13 / 16);
        });
    }

    _setTextWindow ([left, bottom, right, top]) {
        // VDU 28,left,bottom,right,top; an impossible window is ignored.
        if (left > right || top > bottom || right >= this._cols || bottom >= this._rows) return;
        this._textWindow = {left, top, right, bottom};
        if (this._cx < left || this._cx > right || this._cy < top || this._cy > bottom) {
            this._cx = left; this._cy = top;
        }
    }

    _setGraphicsWindow (params) {
        // VDU 24,left;bottom;right;top; relative to the current origin.
        const s16 = (lo, hi) => { const v = lo | (hi << 8); return v >= 0x8000 ? v - 0x10000 : v; };
        const [left, bottom, right, top] = [0, 2, 4, 6].map(i => s16(params[i], params[i + 1]));
        if (left > right || bottom > top) return;
        this._graphicsWindow = {left: left + this._originX, bottom: bottom + this._originY,
            right: right + this._originX, top: top + this._originY};
    }

    // The graphics window as an inclusive canvas pixel rectangle.
    _graphicsClip (W, H) {
        const win = this._graphicsWindow;
        const px = v => Math.floor((v / 1280) * W);
        const py = v => H - 1 - Math.floor((v / 1024) * H);
        if (!win) return {x0: 0, y0: 0, x1: W - 1, y1: H - 1};
        return {x0: Math.max(0, px(win.left)), x1: Math.min(W - 1, px(win.right)),
            y0: Math.max(0, py(win.top)), y1: Math.min(H - 1, py(win.bottom))};
    }

    _rgb (n) {
        const hex = this._colour(n);
        return [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
    }

    // GCOL modes act on logical colour numbers: 0 plot, 1 OR, 2 AND, 3 EOR, 4 invert.
    _logicalOp (mode, old, colour) {
        const mask = this._colours.length - 1;
        const c = colour % this._colours.length;
        switch (mode) {
        case 1: return (old | c) & mask;
        case 2: return old & c & mask;
        case 3: return (old ^ c) & mask;
        case 4: return old ^ mask;
        default: return c;
        }
    }

    // The logical colour nearest to a canvas pixel (anti-aliased edges included).
    _logicalAt (data, i) {
        let best = 0, bestDistance = Infinity;
        for (let n = 0; n < this._colours.length; n++) {
            const [r, g, b] = this._rgb(n);
            const d = ((data[i] - r) ** 2) + ((data[i + 1] - g) ** 2) + ((data[i + 2] - b) ** 2);
            if (d < bestDistance) { bestDistance = d; best = n; }
        }
        return best;
    }

    // Applies a GCOL mode to canvas pixels (flat [x, y, ...]) inside the graphics window.
    _applyPixels (ctx, W, H, pixels, mode, colour) {
        if (typeof ctx.getImageData !== 'function' || typeof ctx.putImageData !== 'function') return false;
        const clip = this._graphicsClip(W, H);
        let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
        for (let i = 0; i < pixels.length; i += 2) {
            const x = pixels[i], y = pixels[i + 1];
            if (x < clip.x0 || x > clip.x1 || y < clip.y0 || y > clip.y1) continue;
            if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        }
        if (x0 > x1) return true;
        const w = x1 - x0 + 1;
        const image = ctx.getImageData(x0, y0, w, y1 - y0 + 1);
        const data = image.data;
        const done = new Uint8Array(w * (y1 - y0 + 1));
        for (let i = 0; i < pixels.length; i += 2) {
            const x = pixels[i], y = pixels[i + 1];
            if (x < clip.x0 || x > clip.x1 || y < clip.y0 || y > clip.y1) continue;
            const cell = ((y - y0) * w) + (x - x0);
            // Each pixel once, so EOR and invert are not undone by an overlap.
            if (done[cell]) continue;
            done[cell] = 1;
            const at = cell * 4;
            const [r, g, b] = this._rgb(this._logicalOp(mode, this._logicalAt(data, at), colour));
            data[at] = r; data[at + 1] = g; data[at + 2] = b; data[at + 3] = 255;
        }
        ctx.putImageData(image, x0, y0);
        return true;
    }

    _linePixels (x0, y0, x1, y1, {dotted, omitFirst, omitLast}, put) {
        const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0);
        const sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1;
        let err = dx + dy, x = x0, y = y0, first = true;
        for (;;) {
            const last = x === x1 && y === y1;
            if (!(first && omitFirst) && !(last && omitLast)) {
                // The dot pattern runs on, on, off, off... per BBC pixel.
                if (!dotted || (this._dotPhase++ & 1) === 0) put(x, y);
            }
            if (last) break;
            first = false;
            const e2 = 2 * err;
            if (e2 >= dy) { err += dy; x += sx; }
            if (e2 <= dx) { err += dx; y += sy; }
        }
    }

    // Draws one PLOT; returns false when the canvas cannot do it.
    _plot (ctx, W, H, family, gmode, colour, {previousX, previousY, fromX, fromY, x, y}) {
        const mapX = v => (v / 1280) * W;
        const mapY = v => H - 1 - ((v / 1024) * H);
        const px = v => Math.floor(mapX(v));
        const py = v => H - 1 - Math.floor((v / 1024) * H);
        const line = family < 64;
        const dotted = line && (family & 16) !== 0;
        if (family === 72 || family === 88 || family === 128 || family === 136) {
            return this._fill(ctx, W, H, family, gmode, colour, px(x), py(y));
        }
        if (gmode === 0 && !dotted) {
            this._withGraphicsClip(ctx, W, H, () => this._drawPath(ctx, W, H, family, colour,
                {mapX, mapY, px, py, previousX, previousY, fromX, fromY, x, y}));
            return true;
        }
        // Raster path: BBC-sized pixels (one per 4 logical units), scaled to the canvas.
        const scale = Math.max(1, Math.round(W / 320));
        const gw = Math.ceil(W / scale), gh = Math.ceil(H / scale);
        const gx = v => Math.floor((v / 1280) * gw);
        const gy = v => gh - 1 - Math.floor((v / 1024) * gh);
        const pixels = [];
        const put = (a, b) => {
            for (let j = 0; j < scale; j++) for (let i = 0; i < scale; i++) pixels.push((a * scale) + i, (b * scale) + j);
        };
        if (line) {
            const omitLast = (family & 8) !== 0;
            // A dotted line that omits its last point continues the pattern.
            if (!omitLast) this._dotPhase = 0;
            this._linePixels(gx(fromX), gy(fromY), gx(x), gy(y), {dotted, omitFirst: (family & 32) !== 0, omitLast}, put);
        } else if (family === 64) {
            put(gx(x), gy(y));
        } else if (family === 96) {
            for (let b = gy(Math.max(fromY, y)); b <= gy(Math.min(fromY, y)); b++) {
                for (let a = gx(Math.min(fromX, x)); a <= gx(Math.max(fromX, x)); a++) put(a, b);
            }
        } else if (family === 80) {
            const pts = [[previousX, previousY], [fromX, fromY], [x, y]].map(([a, b]) => [(a / 1280) * gw, gh - 1 - ((b / 1024) * gh)]);
            const edge = ([ax, ay], [bx, by], cx, cy) => ((bx - ax) * (cy - ay)) - ((by - ay) * (cx - ax));
            const area = edge(pts[0], pts[1], pts[2][0], pts[2][1]);
            const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
            for (let b = Math.floor(Math.min(...ys)); b <= Math.ceil(Math.max(...ys)); b++) {
                for (let a = Math.floor(Math.min(...xs)); a <= Math.ceil(Math.max(...xs)); a++) {
                    const w0 = edge(pts[1], pts[2], a + 0.5, b + 0.5), w1 = edge(pts[2], pts[0], a + 0.5, b + 0.5);
                    const w2 = edge(pts[0], pts[1], a + 0.5, b + 0.5);
                    if (area >= 0 ? (w0 >= 0 && w1 >= 0 && w2 >= 0) : (w0 <= 0 && w1 <= 0 && w2 <= 0)) put(a, b);
                }
            }
        } else {
            // CIRCLE (144) / CIRCLE FILL (152) and ELLIPSE (192) / ELLIPSE FILL (200).
            const [centreX, centreY, radiusX, radiusY] =
                this._ellipseOf(family, {previousX, previousY, fromX, fromY, x, y});
            const cx = (centreX / 1280) * gw, cy = gh - 1 - ((centreY / 1024) * gh);
            const rx = Math.max(0.5, (radiusX / 1280) * gw), ry = Math.max(0.5, (radiusY / 1024) * gh);
            const inside = (a, b) => ((((a + 0.5) - cx) / rx) ** 2) + ((((b + 0.5) - cy) / ry) ** 2) <= 1;
            for (let b = Math.floor(cy - ry) - 1; b <= Math.ceil(cy + ry) + 1; b++) {
                for (let a = Math.floor(cx - rx) - 1; a <= Math.ceil(cx + rx) + 1; a++) {
                    if (!inside(a, b)) continue;
                    const rim = !inside(a - 1, b) || !inside(a + 1, b) || !inside(a, b - 1) || !inside(a, b + 1);
                    if ((family & 8) || rim) put(a, b);
                }
            }
        }
        const visible = [];
        for (let i = 0; i < pixels.length; i += 2) {
            if (pixels[i] >= 0 && pixels[i] < W && pixels[i + 1] >= 0 && pixels[i + 1] < H) visible.push(pixels[i], pixels[i + 1]);
        }
        return this._applyPixels(ctx, W, H, visible, gmode, colour);
    }

    // Centre and radii in logical units. A circle is centred on the previous
    // point with the new point on its circumference; an ellipse is centred two
    // points back, the previous point ends its horizontal axis and the new
    // point gives its height (the BBC's shear from that point's X is not drawn).
    _ellipseOf (family, {previousX, previousY, fromX, fromY, x, y}) {
        if (family < 192) {
            const radius = Math.hypot(x - fromX, y - fromY);
            return [fromX, fromY, radius, radius];
        }
        return [previousX, previousY, Math.abs(fromX - previousX), Math.abs(y - previousY)];
    }

    _withGraphicsClip (ctx, W, H, draw) {
        if (!this._graphicsWindow) { draw(); return; }
        const {x0, y0, x1, y1} = this._graphicsClip(W, H);
        ctx.save();
        ctx.beginPath(); ctx.rect(x0, y0, x1 - x0 + 1, y1 - y0 + 1); ctx.clip();
        draw();
        ctx.restore();
    }

    // GCOL 0 shapes as canvas paths (anti-aliased, the shape the tests pin).
    _drawPath (ctx, W, H, family, colour, {mapX, mapY, px, py, previousX, previousY, fromX, fromY, x, y}) {
        ctx.fillStyle = ctx.strokeStyle = this._colour(colour);
        if (family >= 144) {
            // CIRCLE / CIRCLE FILL and ELLIPSE / ELLIPSE FILL (see _ellipseOf).
            const [cx, cy, radiusX, radiusY] = this._ellipseOf(family, {previousX, previousY, fromX, fromY, x, y});
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.ellipse(mapX(cx), mapY(cy), (radiusX / 1280) * W, (radiusY / 1024) * H, 0, 0, Math.PI * 2);
            if (family & 8) ctx.fill();
            else ctx.stroke();
        } else if (family < 64) {
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(mapX(fromX), mapY(fromY));
            ctx.lineTo(mapX(x), mapY(y));
            ctx.stroke();
        } else if (family === 64) {
            ctx.fillRect(px(x), py(y), 1, 1);
        } else if (family === 80) {
            ctx.beginPath();
            ctx.moveTo(mapX(previousX), mapY(previousY));
            ctx.lineTo(mapX(fromX), mapY(fromY));
            ctx.lineTo(mapX(x), mapY(y));
            ctx.closePath(); ctx.fill();
        } else {
            const left = px(Math.min(fromX, x));
            const right = px(Math.max(fromX, x));
            const top = py(Math.max(fromY, y));
            const bottom = py(Math.min(fromY, y));
            ctx.fillRect(left, top, right - left + 1, bottom - top + 1);
        }
    }

    // PLOT 72 fills left and right to non-background, 88 right to background,
    // 128 floods to non-background, 136 floods to the foreground colour.
    _fill (ctx, W, H, family, gmode, colour, sx, sy) {
        if (typeof ctx.getImageData !== 'function') return false;
        const clip = this._graphicsClip(W, H);
        if (sx < clip.x0 || sx > clip.x1 || sy < clip.y0 || sy > clip.y1) return true;
        const w = clip.x1 - clip.x0 + 1, h = clip.y1 - clip.y0 + 1;
        const data = ctx.getImageData(clip.x0, clip.y0, w, h).data;
        const logical = new Int8Array(w * h).fill(-1);
        const at = cell => {
            if (logical[cell] < 0) logical[cell] = this._logicalAt(data, cell * 4);
            return logical[cell];
        };
        const background = this._gBgCol % this._colours.length;
        const foreground = this._gcol % this._colours.length;
        const fillable = family === 136 ? (cell => at(cell) !== foreground) :
            (family === 88 ? (cell => at(cell) !== background) : (cell => at(cell) === background));
        const start = ((sy - clip.y0) * w) + (sx - clip.x0);
        if (!fillable(start)) return true;
        const pixels = [];
        const take = cell => pixels.push(clip.x0 + (cell % w), clip.y0 + Math.floor(cell / w));
        if (family === 72 || family === 88) {
            const row = start - (start % w);
            let left = start, right = start;
            if (family === 72) while (left > row && fillable(left - 1)) left--;
            while (right < row + w - 1 && fillable(right + 1)) right++;
            for (let cell = left; cell <= right; cell++) take(cell);
        } else {
            // Four-connected: pixels touching only diagonally are not reached.
            const seen = new Uint8Array(w * h);
            const stack = [start];
            seen[start] = 1;
            while (stack.length) {
                const cell = stack.pop();
                take(cell);
                const cx = cell % w;
                for (const next of [cx > 0 ? cell - 1 : -1, cx < w - 1 ? cell + 1 : -1, cell - w, cell + w]) {
                    if (next < 0 || next >= w * h || seen[next]) continue;
                    seen[next] = 1;
                    if (fillable(next)) stack.push(next);
                }
            }
        }
        if (gmode === 0) {
            this._fillSpans(ctx, pixels, colour);
            return true;
        }
        return this._applyPixels(ctx, W, H, pixels, gmode, colour);
    }

    // Plain (GCOL 0) fills paint whole row runs, top row first, so no pixel
    // read-back or putImageData is needed and every run is one fillRect.
    _fillSpans (ctx, pixels, colour) {
        const cells = [];
        for (let i = 0; i < pixels.length; i += 2) cells.push([pixels[i + 1], pixels[i]]);
        cells.sort((a, b) => (a[0] - b[0]) || (a[1] - b[1]));
        ctx.fillStyle = this._colour(colour);
        for (let i = 0; i < cells.length;) {
            const [y, x] = cells[i];
            let end = i + 1;
            while (end < cells.length && cells[end][0] === y && cells[end][1] === x + (end - i)) end++;
            ctx.fillRect(x, y, end - i, 1);
            i = end;
        }
    }

    _handleEvent (ev) {
        const canvas = this._canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;

        switch (ev.type) {
        case 'char':
            if (this._graphicsText) {
                this._paintGraphicsText(ctx, W, H, ev.char);
                this._gx += 1280 / this._cols;
                break;
            }
            this._paintTextCell(ctx, ev.char);
            this._moveTextCursor(1, 0, true);
            break;
        case 'delete':
            // DEL is backspace-space-backspace: clear without advancing.
            if (this._graphicsText) {
                // VDU 5 DEL erases in the graphics background colour.
                this._gx -= 1280 / this._cols;
                this._paintGraphicsText(ctx, W, H, null);
                break;
            }
            this._moveTextCursor(-1);
            this._paintTextCell(ctx);
            break;
        case 'newline':
            this._moveTextCursor(0, 1);
            break;
        case 'cr': {
            // CR cancels a pending scroll: back to the start of the last row.
            const {left, bottom} = this._textBounds();
            this._cx = left;
            if (this._cy > bottom && this._scrolls()) this._cy = bottom;
            break;
        }
        case 'cls': {
            // CLS clears the text window only.
            const {x, y, w, h} = this._textRect(canvas);
            ctx.fillStyle = this._colour(this._bgCol);
            ctx.fillRect(x, y, w, h);
            const {left, top} = this._textBounds();
            this._cx = left; this._cy = top;
            break;
        }
        case 'clg': {
            // CLG clears the graphics window, with the background GCOL mode.
            if (this._gBgMode > 4) { this._cannotRender(`GCOL ${this._gBgMode}`); break; }
            const clip = this._graphicsClip(W, H);
            if (this._gBgMode === 0) {
                ctx.fillStyle = this._colour(this._gBgCol);
                if (this._graphicsWindow) ctx.fillRect(clip.x0, clip.y0, clip.x1 - clip.x0 + 1, clip.y1 - clip.y0 + 1);
                else ctx.fillRect(0, 0, W, H);
                break;
            }
            const pixels = [];
            for (let py = clip.y0; py <= clip.y1; py++) for (let px = clip.x0; px <= clip.x1; px++) pixels.push(px, py);
            if (!this._applyPixels(ctx, W, H, pixels, this._gBgMode, this._gBgCol)) this._cannotRender(`GCOL ${this._gBgMode}`);
            break;
        }
        case 'move':
        case 'draw':
        case 'plot': {
            // BBC's low three PLOT bits choose relative/absolute and
            // move/foreground/inverse/background; the family chooses geometry.
            // https://www.bbcbasic.co.uk/bbcwin/manual/bbcwin3.html
            const mode = ev.mode;
            const family = mode & ~7;
            const action = mode & 3;
            const x = ev.x + (mode & 4 ? this._originX : this._gx);
            const y = ev.y + (mode & 4 ? this._originY : this._gy);
            const [previousX, previousY] = this._previousPoint;
            const fromX = this._gx, fromY = this._gy;
            this._previousPoint = [fromX, fromY];
            this._gx = x; this._gy = y;
            if (!action) break;
            if (!VduTerminal.PLOT_FAMILIES.includes(family)) { this._cannotRender(`PLOT ${mode}`); break; }
            // Action 1 plots with the foreground GCOL, 3 with the background
            // GCOL, 2 inverts the logical colour already there.
            const gmode = action === 2 ? 4 : (action === 3 ? this._gBgMode : this._gmode);
            const colour = action === 3 ? this._gBgCol : this._gcol;
            if (gmode > 4) { this._cannotRender(`GCOL ${gmode}`); break; }
            // CIRCLE / CIRCLE FILL keep the graphics cursor at the centre.
            if (family === 144 || family === 152) { this._gx = fromX; this._gy = fromY; }
            if (!this._plot(ctx, W, H, family, gmode, colour, {previousX, previousY, fromX, fromY, x, y})) {
                this._cannotRender(gmode === 0 ? `PLOT ${mode}` : `GCOL ${gmode}`);
            }
            break;
        }
        case 'colour':
            if (ev.n >= 128) this._bgCol = ev.n & 127;
            else this._textCol = ev.n;
            break;
        case 'gcol':
            if (ev.colour >= 128) { this._gBgCol = ev.colour & 127; this._gBgMode = ev.mode; }
            else { this._gcol = ev.colour; this._gmode = ev.mode; }
            break;
        case 'mode':
            this._selectMode(ev.n);
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            this._cx = 0; this._cy = 0;
            this._gx = 0; this._gy = 0;
            this._previousPoint = [0, 0];
            this._originX = 0; this._originY = 0;
            this._gcol = 7; this._gBgCol = 0; this._gmode = 0; this._gBgMode = 0;
            this._textCol = 7; this._bgCol = 0;
            this._textWindow = null; this._graphicsWindow = null; this._dotPhase = 0;
            this._graphicsText = false;
            break;
        case 'bell':
            break;
        case 'home': {
            const {left, top} = this._textBounds();
            this._cx = left; this._cy = top;
            break;
        }
        case 'origin':
            this._originX = ev.x; this._originY = ev.y;
            break;
        case 'tab':
            if (this._textWindow) {
                // TAB is relative to the text window and ignored outside it.
                const {left, top, right, bottom} = this._textWindow;
                if (left + ev.x > right || top + ev.y > bottom) break;
                this._cx = left + ev.x; this._cy = top + ev.y;
                break;
            }
            this._cx = ev.x; this._cy = ev.y;
            break;
        case 'cursor':
            this._moveTextCursor(ev.dx, ev.dy);
            break;
        case 'vdu':
            // The decoder consumes the next byte for the printer (VDU 1).
            // Electron Starter uses these bytes to pass state between lessons.
            if (ev.code === 1) break;
            if (ev.code === 19) {
                // VDU 19,l,p,r,g,b: COLOUR l,r,g,b (p = 16) or COLOUR l,p.
                // Physical 255 (-1) takes 6-bit RGB (0-63).
                const [logical, physical, r, g, b] = ev.params;
                const index = logical % this._colours.length;
                const hex = values => `#${values.map(value => (value & 255).toString(16).padStart(2, '0')).join('')}`;
                if (physical === 16) this._colours[index] = hex([r, g, b]);
                else if (physical === 255) {
                    this._colours[index] = hex([r, g, b].map(value => Math.round(((value & 63) * 255) / 63)));
                }
                else if (physical < 16) this._colours[index] = VduTerminal.PHYSICAL[physical];
                break;
            }
            if (ev.code === 20) { this._colours = this._defaultColours(); break; }
            // VDU 4 writes text at the text cursor, VDU 5 at the graphics cursor.
            if (ev.code === 4 || ev.code === 5) { this._graphicsText = ev.code === 5; break; }
            // VDU 23,1 is the text cursor (ON/OFF), which this preview never draws.
            if (ev.code === 23 && ev.params[0] === 1) break;
            if (ev.code === 24) { this._setGraphicsWindow(ev.params); break; }
            if (ev.code === 26) {
                // VDU 26: default windows, origin 0,0, both cursors home.
                this._textWindow = null; this._graphicsWindow = null;
                this._originX = 0; this._originY = 0;
                this._gx = 0; this._gy = 0;
                this._cx = 0; this._cy = 0;
                break;
            }
            if (ev.code === 28) { this._setTextWindow(ev.params); break; }
            if (![0, 4, 5, 6].includes(ev.code)) this._cannotRender(`VDU ${ev.code}`);
            break;
        }
    }

    _draw () {
        const canvas = this._canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#000';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
    }

    render () {
        const t = L10N[pickLocale()];
        const fit = Boolean(this.props.fit);
        return (
            <div style={fit ? {background: '#000', overflow: 'hidden', display: 'flex', flexDirection: 'column',
                alignItems: 'center'} : {background: '#000', borderRadius: 4, overflow: 'hidden',
                border: '1px solid #333', display: 'inline-block', maxWidth: '100%', marginTop: 8}}
                data-testid="bw-vdu-terminal">
                <canvas
                    ref={this._canvasRef}
                    width={fit ? 640 : 320}
                    height={fit ? 512 : 256}
                    title={t.vduTitle}
                    style={fit ? {
                        // Fill the screen face at the BBC's 5:4 aspect.
                        width: 'min(100cqw, calc(100cqh * 1.25))', aspectRatio: '5 / 4', height: 'auto',
                        display: 'block'
                    } : {
                        // The intrinsic size: 320x256, or 640x512 in the 40x32 MODEs.
                        width: 'auto', maxWidth: '100%', height: 'auto',
                        imageRendering: 'pixelated',
                        display: 'block'
                    }}
                />
                {this.state.unsupported.length ? <div role="status" data-testid="bw-vdu-unsupported"
                    title={`${t.unsupported} ${this.state.unsupported.join(', ')}`}
                    style={fit ? {position: 'absolute', left: 4, bottom: 4, color: '#fbbf24', fontSize: 11,
                        background: 'rgba(0,0,0,.6)', padding: '1px 6px', borderRadius: 3} :
                        {color: '#fff', padding: '6px 8px', maxWidth: 304, fontSize: 12}}>
                    {fit ? `⚠ ${this.state.unsupported.length}` : `${t.unsupported} ${this.state.unsupported.join(', ')}`}
                </div> : null}
            </div>
        );
    }
}

export default VduTerminal;
