// SPDX-License-Identifier: BSD-3-Clause
// Portable BBC MOS entry points. The guest CPU handles the call stack and
// records service writes. All mutable state, including keyboard and VDU,
// belongs to a single BASIC run. No ROM, host time, files or device access.
import {electronVDU} from './electron-vdu.mjs';
import {GRAPHICS_OPERATIONS as ops} from '../graphics-protocol.mjs';

const modulus = 2 ** 40;
const modes = [[80, 32], [40, 32], [20, 32], [80, 25], [40, 32], [20, 32], [40, 25], [40, 25]];
const argumentsNeeded = [0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,2,5,0,0,1,9,8,5,0,0,4,4,0,2];
const word = (lo, hi) => lo + 256 * hi;
const range = (address, length, what) => {
    if (address < 0 || address + length > 65536 || (address < 512 && address + length > 256))
        throw Object.assign(new Error('OSWORD ' + what + ' crosses a stack or memory boundary'), {code: 'mos-block'});
};
function unsupported(name, reason) {
    throw Object.assign(new Error('Unsupported BBC MOS ' + name + ' ' + reason), {code: 'mos-unsupported'});
}

// Interpret the text subset of the raw output stream, including ordinary
// BASIC PRINT and partial commands split over several OSWRCH calls.
function textScreen(video) {
    let mode, width, height, cells, x, y, command, pending = 0, disabled = false;
    const params = [];
    function reset(n) {
        mode = n;
        [width, height] = modes[n];
        cells = new Uint8Array(width * height).fill(32);
        x = y = 0;
    }
    reset(video ? 0 : 7);
    function down() {
        if (++y < height) return;
        y--;
        video?.scroll();
        cells.copyWithin(0, width);
        cells.fill(32, y * width);
    }
    function right() {
        if (++x === width) { x = 0; down(); }
    }
    function left() {
        if (x) x--;
        else if (y) { y--; x = width - 1; }
    }
    function byte(b) {
        if (pending) {
            params.push(b);
            if (--pending) return;
            video?.command(command, params);
            if (command === 22 && params[0] < 8) reset(params[0]);
            if (command === 31 && params[0] < width && params[1] < height) [x, y] = params;
            return;
        }
        if (disabled && b !== 6) return;
        if (b < 32 && argumentsNeeded[b]) {
            pending = argumentsNeeded[command = b];
            params.length = 0;
            return;
        }
        if (b < 32) video?.command(b, []);
        switch (b) {
            case 6: disabled = false; break;
            case 8: left(); break;
            case 9: right(); break;
            case 10: down(); break;
            case 11: if (y) y--; break;
            case 12: reset(mode); break;
            case 13: x = 0; break;
            case 21: disabled = true; break;
            case 30: x = y = 0; break;
            case 127: left(); video?.draw(x, y, 32); cells[y * width + x] = 32; break;
            default: if (b >= 32 && !video?.letter(b)) { video?.draw(x, y, b); cells[y * width + x] = b; right(); }
        }
    }
    return {
        observe(data) {
            if (typeof data === 'string') {
                for (let i = 0; i < data.length; i++) byte(data.charCodeAt(i) & 255);
            } else for (const b of data) byte(b);
        },
        position: () => ({x, y}),
        character: () => ({x: video ? video.read(x, y) : cells[y * width + x], y: mode}),
        snapshot: () => ({mode, width, height, x, y, cells: cells.slice(), pending})
    };
}

export function createBBCMos({readKey, output, electron, pendingInput}) {
    const video = electron && electronVDU(electron);
    const screen = textScreen(video), queue = [], services = new Map();
    let escaped = false, cycles = 0, waits = 0, calls = 0;
    const clocks = [0, 0];
    const ticks = cpu => electron ? Math.floor(electron.cycles / 20000) : Math.floor((cycles + cpu.cycles) / 20000) + waits;
    function wait(n) {
        if (pendingInput) return; // Live waits have already advanced the shared clock.
        if (electron) electron.advance(n * 20000);
        else waits += n;
    }
    function entry(pc, name, fn) {
        services.set(pc, {name, invoke(cpu, read) {
            calls++;
            try {
                const {carry, ...result} = fn(cpu, read) ?? {};
                // Clear decimal mode and preserve I. Leave unspecified flags
                // alone except where an operation returns a carry status.
                const p = cpu.p & ~8;
                return {...result, p: carry === undefined ? p : (p & ~1) | Number(carry)};
            } catch (error) {
                error.pc ??= pc;
                throw error;
            }
        }});
    }
    const emit = (...bytes) => output(String.fromCharCode(...bytes));
    const newline = () => emit(10, 13);
    function key() {
        if (escaped) return 27;
        if (queue.length) return queue.shift(); // A software-inserted ESC is literal data.
        const k = readKey();
        if (k === 27) escaped = true;
        return k;
    }
    // Suspend *before* a synchronous service. A resumed OSWORD therefore
    // never echoes a partial line twice or rewrites the JSR return frame.
    function* waitInput(delay, line = false) {
        if (!pendingInput || delay <= 0 || delay > 32767) return;
        const deadline = delay === undefined ? Infinity : electron.cycles + delay * 20000;
        while (!escaped && !(line ? queue.some(k => k === 13 || k === 27) : queue.length) &&
            !pendingInput(line) && electron.cycles < deadline) {
            yield {kind: 'input', mode: line ? 'line' : delay === undefined ? 'key' : 'poll',
                remainingCs: delay === undefined ? null : Math.ceil((deadline - electron.cycles) / 20000)};
        }
    }
    function* beforeService({pc, a, x, y}) {
        if (pc === 0xffe0) yield* waitInput();
        if (pc === 0xfff1 && a === 0) yield* waitInput(undefined, true);
        if (pc === 0xfff4 && a === 129 && y < 128) yield* waitInput(word(x, y));
    }
    function requiredKey() {
        const k = key();
        if (k === undefined) throw Object.assign(new Error('BBC MOS needs more input'), {code: 'mos-input'});
        return k;
    }

    entry(0xffe0, 'OSRDCH', () => ({a: requiredKey(), carry: escaped}));
    entry(0xffe3, 'OSASCI', ({a}) => { if (a === 13) newline(); else emit(a); });
    entry(0xffe7, 'OSNEWL', () => { newline(); return {a: 13}; });
    entry(0xffec, 'OSWRCR', () => { emit(13); return {a: 13}; });
    entry(0xffee, 'OSWRCH', ({a}) => { emit(a); });
    entry(0xfff4, 'OSBYTE', ({a, x, y}) => {
        switch (a) {
            case 15:
                if (x > 1) unsupported('OSBYTE 15 buffer', x);
                queue.length = 0;
                return;
            case 124: escaped = false; return;
            case 125: escaped = true; return;
            case 126: {
                const old = escaped;
                escaped = false;
                if (old) queue.length = 0;
                return {x: old ? 255 : 0};
            }
            case 129: {
                if (electron && y === 255 && x >= 128) {
                    const value = electron.keyDown(x - 256) ? 255 : 0;
                    return {x: value, y: value, carry: false};
                }
                if (y & 128) unsupported('OSBYTE 129 keyboard scan', word(x, y));
                const k = key();
                if (k === undefined) { wait(word(x, y)); return {y: 255, carry: true}; }
                return escaped ? {y: 27, carry: true} : {x: k, y: 0, carry: false};
            }
            case 134: return {...screen.position(), carry: true};
            case 135: return {...screen.character(), carry: false};
            case 138:
                if (x !== 0) unsupported('OSBYTE 138 buffer', x);
                if (queue.length === 31) return {carry: true};
                queue.push(y);
                return {carry: false};
            case 150: case 151:
                if (!electron) unsupported('OSBYTE', a);
                return a === 150 ? {y: electron.read(0xfe00 + x)} :
                    {writes: [{address: 0xfe00 + x, value: y}]};
            default: unsupported('OSBYTE', a);
        }
    });

    function readLine(block, read) {
        const dest = word(read(block), read(block + 1));
        const max = read(block + 2), low = read(block + 3), high = read(block + 4);
        range(dest, max + 1, 'line buffer');
        if (low > high || (dest < block + 5 && dest + max + 1 > block))
            throw Object.assign(new Error('Invalid OSWORD 0 bounds or overlapping buffers'), {code: 'mos-block'});
        const line = [];
        for (;;) {
            const b = requiredKey();
            if (escaped) return {carry: true, y: line.length};
            if (b === 13) {
                newline();
                const writes = [...line, 13].map((value, i) => ({address: dest + i, value}));
                return {carry: false, y: line.length, writes};
            }
            if (b === 127 || b === 21) {
                const n = b === 127 ? Math.min(1, line.length) : line.length;
                for (let i = 0; i < n; i++) { line.pop(); emit(127); }
            } else if (line.length === max) emit(7);
            else {
                emit(b);
                if (b >= low && b <= high) line.push(b);
            }
        }
    }
    entry(0xfff1, 'OSWORD', (cpu, read) => {
        const {a, x, y} = cpu, block = word(x, y);
        if (a > 6) unsupported('OSWORD', a);
        range(block, 5, 'control block');
        if (!a) return readLine(block, read);
        if (a <= 4) {
            const index = (a - 1) >> 1;
            if (!(a & 1)) {
                let n = 0;
                for (let i = 4; i >= 0; --i) n = 256 * n + read(block + i);
                clocks[index] = n - ticks(cpu);
                return;
            }
            let n = (clocks[index] + ticks(cpu)) % modulus;
            const writes = [];
            for (let i = 0; i < 5; ++i) {
                writes.push({address: block + i, value: n & 255});
                n = Math.floor(n / 256);
            }
            return {writes};
        }
        const bank = word(read(block + 2), read(block + 3));
        if (bank !== 0 && bank !== 65535) unsupported('OSWORD address bank', bank);
        const pointer = word(read(block), read(block + 1));
        range(pointer, 1, 'memory access');
        const [address, from] = a === 5 ? [block + 4, pointer] : [pointer, block + 4];
        return {writes: [{address, value: read(from)}]};
    });
    // BASIC expressions and the compiled graphics import see the very
    // same keyboard, cursor and logical pixels as MOS and machine code.
    function graphics(operation, args) {
        if (!electron) unsupported('graphics operation', operation);
        const [a, b] = args;
        switch (operation) {
            case ops.ENVELOPE: electron.music.envelope(args); return [];
            case ops.SOUND_OFF: electron.music.off(); return [];
            case ops.SOUND: {
                if (a !== 1 && a !== 17) unsupported('Electron SOUND channel', a);
                const delay = electron.music.waitForSlot(a);
                if (!Number.isFinite(delay)) unsupported('SOUND queue blocked by indefinite note on channel', a);
                // The note clock consumes ticks strictly in the past. Move
                // one board cycle past the slot boundary, never spin on it.
                if (delay) electron.advance(Math.ceil(delay * 2000) + 1);
                if (!electron.music.sound(...args)) unsupported('SOUND queue full on channel', a);
                return [];
            }
            case ops.POS: return [screen.position().x];
            case ops.VPOS: return [screen.position().y];
            case ops.POINT: return [video.point(a, b)];
            case ops.GET: return [requiredKey()];
            case ops.INKEY: {
                if (a < -128 || a > 32767) unsupported('INKEY delay or scan', a);
                if (a < 0) return [electron.keyDown(a) ? -1 : 0];
                const value = key();
                if (value !== undefined) return [value];
                wait(a);
                return [-1];
            }
            default: unsupported('graphics operation', operation);
        }
    }
    return {services, graphics, ...(pendingInput && {waitInput, beforeService}), observe: screen.observe, position: screen.position, advance(n) { cycles += n; },
        time: () => clocks[0] + ticks({cycles: 0}),
        setTime(n) { clocks[0] = (n >>> 0) - ticks({cycles: 0}); },
        snapshot: () => calls || electron ? {...screen.snapshot(), calls} : undefined};
}
