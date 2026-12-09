import React from 'react';
import {VduDecoder} from 'bw-board/vdu-decoder.js';

/**
 * VduTerminal — BBC BASIC VDU terminal with canvas graphics.
 *
 * The BBC's graphics are a BYTE PROTOCOL: MOVE/DRAW/PLOT/COLOUR are
 * VDU control sequences on the same stream as printed text. This
 * component feeds the raw serial output through VduDecoder and renders:
 * - opaque text cells on a fixed 40-column by 16-row preview grid
 * - relative/absolute lines, points, filled triangles and rectangles
 *
 * BBC BASIC screen coordinates: origin at bottom-left, Y increases
 * upward, 1280×1024 logical units in MODE 0-6.
 * This preview does not resize its text grid for MODE or emulate scrolling;
 * text outside the fixed grid is reported instead of painted off-canvas.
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
    // https://www.bbcbasic.co.uk/bbcwin/manual/bbcwin8.html#mode
    static MODES = {
        0: [80, 32, 2], 1: [40, 32, 4], 2: [20, 32, 16], 3: [80, 25, 16],
        4: [40, 32, 2], 5: [20, 32, 4], 6: [40, 25, 16], 7: [40, 25, 8]
    };
    // Physical colours 0-15 (8-15 are the bright set) and each depth's defaults.
    static PHYSICAL = [...PALETTE, '#808080', '#ff8080', '#80ff80', '#ffff80', '#8080ff', '#ff80ff', '#80ffff', '#ffffff'];
    static DEFAULT_LOGICAL = {2: [0, 7], 4: [0, 1, 3, 7], 8: [0, 1, 2, 3, 4, 5, 6, 7],
        16: Array.from({length: 16}, (_, index) => index)};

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
        this._colours = PALETTE.slice();
    }

    _colour (n) {
        return this._colours[n % this._colours.length];
    }

    _selectMode (n) {
        const [cols, rows, depth] = VduTerminal.MODES[n & 7];
        this._mode = n & 7;
        this._cols = cols;
        this._rows = rows;
        this._colours = VduTerminal.DEFAULT_LOGICAL[depth].map(index => VduTerminal.PHYSICAL[index]);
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
        this._cx = ((column % this._cols) + this._cols) % this._cols;
        this._cy += dy + Math.floor(column / this._cols);
        if (this._mode !== null && this._cy >= this._rows) this._scroll(this._cy - this._rows + 1);
        if (this._mode !== null && this._cy < 0) this._cy = 0;
    }

    _scroll (lines) {
        const canvas = this._canvasRef.current;
        this._cy = this._rows - 1;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const shift = Math.min(lines, this._rows) * (canvas.height / this._rows);
        if (typeof ctx.drawImage === 'function') ctx.drawImage(canvas, 0, -shift);
        ctx.fillStyle = this._colour(this._bgCol);
        ctx.fillRect(0, canvas.height - shift, canvas.width, shift);
    }

    _paintTextCell (ctx, char = null) {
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
        ctx.fillText(char, x + w / 4, y + h * 13 / 16);
        ctx.restore();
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
            ctx.fillStyle = this._colour(this._bgCol);
            ctx.fillRect(0, 0, W, H);
            this._cx = 0; this._cy = 0;
            break;
        case 'clg':
            if (this._gBgMode !== 0) { this._cannotRender(`GCOL ${this._gBgMode}`); break; }
            ctx.fillStyle = this._colour(this._gBgCol);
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
            if (![0, 8, 16, 24, 64, 80, 96, 144, 152].includes(family) || action === 2) {
                this._cannotRender(`PLOT ${mode}`); break;
            }
            const gmode = action === 3 ? this._gBgMode : this._gmode;
            if (gmode !== 0) { this._cannotRender(`GCOL ${gmode}`); break; }
            ctx.fillStyle = ctx.strokeStyle = this._colour(action === 3 ? this._gBgCol : this._gcol);
            if (family === 144 || family === 152) {
                // CIRCLE / CIRCLE FILL: centre at the previous point, the new
                // point on the circumference.
                const radius = Math.hypot(x - fromX, y - fromY);
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.ellipse(mapX(fromX), mapY(fromY), (radius / 1280) * W, (radius / 1024) * H, 0, 0, Math.PI * 2);
                if (family === 152) ctx.fill();
                else ctx.stroke();
                // The graphics cursor stays at the centre.
                this._gx = fromX; this._gy = fromY;
            } else if (family < 64) {
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(mapX(fromX), mapY(fromY));
                ctx.lineTo(mapX(x), mapY(y));
                ctx.stroke();
            } else if (family === 64) {
                ctx.fillRect(Math.floor(mapX(x)), H - 1 - Math.floor((y / 1024) * H), 1, 1);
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
            ctx.fillRect(0, 0, W, H);
            this._cx = 0; this._cy = 0;
            this._gx = 0; this._gy = 0;
            this._previousPoint = [0, 0];
            this._originX = 0; this._originY = 0;
            this._gcol = 7; this._gBgCol = 0; this._gmode = 0; this._gBgMode = 0;
            this._textCol = 7; this._bgCol = 0;
            break;
        case 'bell':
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
        case 'vdu':
            // NUL and text-output enable do not paint anything. Other VDUs
            // must be visible as unsupported instead of silently misdrawing.
            if (ev.code === 19) {
                // VDU 19,l,p,r,g,b: COLOUR l,r,g,b (p = 16) or COLOUR l,p.
                const [logical, physical, r, g, b] = ev.params;
                const index = logical % this._colours.length;
                if (physical === 16) this._colours[index] = `#${[r, g, b].map(value => (value & 255).toString(16).padStart(2, '0')).join('')}`;
                else if (physical < 16) this._colours[index] = VduTerminal.PHYSICAL[physical];
                break;
            }
            // VDU 23,1 is the text cursor (ON/OFF), which this preview never draws.
            if (ev.code === 23 && ev.params[0] === 1) break;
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
                border: '1px solid #333', display: 'inline-block', marginTop: 8}}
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
                        width: 320, height: 256,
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
