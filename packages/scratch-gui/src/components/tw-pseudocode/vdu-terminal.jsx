import React from 'react';
import {VduDecoder} from 'bw-board/vdu-decoder.js';

/**
 * VduTerminal — BBC BASIC VDU terminal with canvas graphics.
 *
 * The BBC's graphics are a BYTE PROTOCOL: MOVE/DRAW/PLOT/COLOUR are
 * VDU control sequences on the same stream as printed text. This
 * component feeds the raw serial output through VduDecoder and renders:
 * - opaque text cells on 40 columns with 32 rows in MODE 1 and 9
 * - lines, points, triangles, rectangles, circles, ellipses and fills
 *
 * BBC BASIC screen coordinates: origin at bottom-left, Y increases
 * upward, 1280×1024 logical units in MODE 0-6.
 * Other modes retain the compact 16-row preview without scrolling;
 * text outside the active grid is reported instead of painted off-canvas.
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
    constructor (props) {
        super(props);
        this._canvasRef = React.createRef();
        this.state = {unsupported: []};
        this._resetState();
    }

    _resetState () {
        this._decoder = new VduDecoder();
        this._setMode(0);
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
    }

    _setMode (mode) {
        this._full = mode === 1 || mode === 9;
        this._palette = PALETTE.concat(PALETTE);
        this._graphicsText = false;
        const canvas = this._canvasRef.current;
        if (canvas) {
            canvas.width = this._full ? 640 : 320;
            canvas.height = this._full ? 512 : 256;
        }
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

    _moveTextCursor (dx, dy = 0) {
        const column = this._cx + dx;
        this._cx = ((column % 40) + 40) % 40;
        this._cy += dy + Math.floor(column / 40);
    }

    _paintTextCell (ctx, char = null) {
        if (this._cx < 0 || this._cx >= 40 || this._cy < 0 || this._cy >= (this._full ? 32 : 16)) {
            this._cannotRender(`text outside 40x${this._full ? 32 : 16} preview (scrolling unavailable)`);
            return;
        }
        const w = this._full ? 16 : 8;
        const x = this._cx * w, y = this._cy * 16;
        // VDU 4 text is opaque, including spaces used to erase old text.
        // Keep graphics background colour independent of these text cells.
        ctx.fillStyle = this._palette[this._bgCol & 15];
        ctx.fillRect(x, y, w, 16);
        if (char === null) return;
        // A glyph must not spill into its neighbour and survive a later erase.
        ctx.save();
        ctx.beginPath(); ctx.rect(x, y, w, 16); ctx.clip();
        ctx.fillStyle = this._palette[this._textCol & 15];
        ctx.font = this._full ? 'bold 16px monospace' : '12px monospace';
        ctx.fillText(char, x + 2, y + 13);
        ctx.restore();
    }

    // Fill one span (PLOT 77) or its four-connected region (133). Read
    // pixels once. A visited mask bounds the stack even for paper-on-paper.
    _fillPaper (ctx, x, y, region) {
        const {width, height} = this._canvasRef.current;
        if (x < 0 || y < 0 || x >= width || y >= height) return;
        const rows = region ? height : 1;
        const offset = region ? 0 : y;
        const pixels = ctx.getImageData(0, offset, width, rows).data;
        const paper = parseInt(this._palette[this._gBgCol].slice(1), 16);
        const seen = new Uint8Array(width * rows);
        const blank = i => !seen[i] && pixels[4 * i] === (paper >> 16) &&
            pixels[(4 * i) + 1] === ((paper >> 8) & 255) && pixels[(4 * i) + 2] === (paper & 255);
        const todo = [x + ((y - offset) * width)];
        while (todo.length) {
            const seed = todo.pop();
            if (!blank(seed)) continue;
            const row = Math.floor(seed / width);
            const start = row * width;
            let lo = seed;
            let hi = seed;
            while (lo > start && blank(lo - 1)) lo--;
            while (hi < start + width - 1 && blank(hi + 1)) hi++;
            seen.fill(1, lo, hi + 1);
            ctx.fillRect(lo - start, offset + row, hi - lo + 1, 1);
            for (const next of [row - 1, row + 1]) {
                if (next < 0 || next >= rows) continue;
                const step = (next - row) * width;
                let inside = false;
                for (let i = lo; i <= hi; i++) {
                    const open = blank(i + step);
                    if (open && !inside) todo.push(i + step);
                    inside = open;
                }
            }
        }
    }

    _handleEvent (ev) {
        const canvas = this._canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const W = canvas.width;
        const H = canvas.height;
        // Map BBC logical coords (1280×1024, origin bottom-left) to canvas
        const mapX = x => (x / 1280) * W;
        const mapY = y => H - 1 - (y / 1024) * H;

        switch (ev.type) {
        case 'char':
            if (this._graphicsText) {
                ctx.fillStyle = this._palette[this._gcol];
                ctx.font = this._full ? 'bold 16px monospace' : '12px monospace';
                ctx.fillText(ev.char, mapX(this._gx) + 2, mapY(this._gy) + 13);
                this._gx += 32;
                break;
            }
            this._paintTextCell(ctx, ev.char);
            this._moveTextCursor(1);
            break;
        case 'delete':
            // DEL is backspace-space-backspace: clear without advancing.
            this._moveTextCursor(-1);
            this._paintTextCell(ctx);
            break;
        case 'newline':
            this._moveTextCursor(0, 1);
            break;
        case 'cr':
            this._cx = 0;
            break;
        case 'cls':
            ctx.fillStyle = this._palette[this._bgCol & 15];
            ctx.fillRect(0, 0, W, H);
            this._cx = 0; this._cy = 0;
            break;
        case 'clg':
            if (this._gBgMode !== 0) { this._cannotRender(`GCOL ${this._gBgMode}`); break; }
            ctx.fillStyle = this._palette[this._gBgCol & 15];
            ctx.fillRect(0, 0, W, H);
            break;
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
            const geometry = [0, 8, 64, 72, 80, 96, 128, 144, 152, 192, 200];
            if (!geometry.includes(family) || action === 2) {
                this._cannotRender(`PLOT ${mode}`); break;
            }
            const gmode = action === 3 ? this._gBgMode : this._gmode;
            if (gmode !== 0) { this._cannotRender(`GCOL ${gmode}`); break; }
            ctx.fillStyle = ctx.strokeStyle = this._palette[(action === 3 ? this._gBgCol : this._gcol) & 15];
            if (family === 0 || family === 8) {
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(mapX(fromX), mapY(fromY));
                ctx.lineTo(mapX(x), mapY(y));
                ctx.stroke();
            } else if (family === 64) {
                ctx.fillRect(Math.floor(mapX(x)), H - 1 - Math.floor((y / 1024) * H), 1, 1);
            } else if (family === 72 || family === 128) {
                this._fillPaper(ctx, Math.floor(mapX(x)), H - 1 - Math.floor(y * H / 1024), family === 128);
            } else if (family >= 144) {
                ctx.beginPath();
                if (family < 192) {
                    ctx.arc(mapX(fromX), mapY(fromY),
                        Math.hypot(mapX(x - fromX), (y - fromY) * H / 1024), 0, 2 * Math.PI);
                } else {
                    ctx.ellipse(mapX(previousX), mapY(previousY), Math.abs(mapX(fromX - previousX)),
                        Math.abs(y - fromY) * H / 1024, 0, 0, 2 * Math.PI);
                }
                if (family & 8) ctx.fill();
                else ctx.stroke();
            } else if (family === 80) {
                ctx.beginPath();
                ctx.moveTo(mapX(previousX), mapY(previousY));
                ctx.lineTo(mapX(fromX), mapY(fromY));
                ctx.lineTo(mapX(x), mapY(y));
                ctx.closePath(); ctx.fill();
            } else {
                const left = Math.floor(mapX(Math.min(fromX, x)));
                const right = Math.floor(mapX(Math.max(fromX, x)));
                const top = H - 1 - Math.floor((Math.max(fromY, y) / 1024) * H);
                const bottom = H - 1 - Math.floor((Math.min(fromY, y) / 1024) * H);
                ctx.fillRect(left, top, right - left + 1, bottom - top + 1);
            }
            break;
        }
        case 'colour':
            if (ev.n >= 128) this._bgCol = ev.n & 15;
            else this._textCol = ev.n & 15;
            break;
        case 'gcol':
            if (ev.colour >= 128) { this._gBgCol = ev.colour & 15; this._gBgMode = ev.mode; }
            else { this._gcol = ev.colour & 15; this._gmode = ev.mode; }
            break;
        case 'mode':
            this._setMode(ev.n);
            ctx.fillStyle = '#000';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            this._cx = 0; this._cy = 0;
            this._gx = 0; this._gy = 0;
            this._previousPoint = [0, 0];
            this._originX = 0; this._originY = 0;
            this._gcol = 7; this._gBgCol = 0; this._gmode = 0; this._gBgMode = 0;
            this._textCol = this._gcol = ev.n === 1 ? 3 : 7;
            this._bgCol = 0;
            break;
        case 'home':
            this._cx = 0; this._cy = 0;
            break;
        case 'origin':
            this._originX = ev.x; this._originY = ev.y;
            break;
        case 'tab':
            this._cx = ev.x; this._cy = ev.y;
            break;
        case 'cursor':
            this._moveTextCursor(ev.dx, ev.dy);
            break;
        case 'vdu': {
            const [index, selector, r, g, b] = ev.params;
            if (ev.code === 19 && index < 16 && selector <= 16) {
                this._palette[index] = selector === 16 ?
                    `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}` : PALETTE[selector & 7];
            } else if (ev.code === 4 || ev.code === 5) {
                this._graphicsText = ev.code === 5;
            } else if (ev.code === 20) {
                this._palette = PALETTE.concat(PALETTE);
            } else if (![0, 1, 6].includes(ev.code) && !(ev.code === 23 && index === 1)) {
                this._cannotRender(`VDU ${ev.code}`);
            }
            break;
        }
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
        return (
            <div style={{background: '#000', borderRadius: 4, overflow: 'hidden',
                border: '1px solid #333', display: 'inline-block', maxWidth: '100%', marginTop: 8}}
                data-testid="bw-vdu-terminal">
                <canvas
                    ref={this._canvasRef}
                    width={320}
                    height={256}
                    title={t.vduTitle}
                    style={{
                        width: 'auto', maxWidth: '100%', height: 'auto',
                        imageRendering: 'pixelated',
                        display: 'block'
                    }}
                />
                {this.state.unsupported.length ? <div role="status" data-testid="bw-vdu-unsupported"
                    style={{color: '#fff', padding: '6px 8px', maxWidth: 304, fontSize: 12}}>
                    {t.unsupported} {this.state.unsupported.join(', ')}
                </div> : null}
            </div>
        );
    }
}

export default VduTerminal;
