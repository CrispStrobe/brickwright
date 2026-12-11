// SPDX-License-Identifier: BSD-3-Clause
// Live teaching model. CPU cycles remain the core's instruction costs. Device
// ticks additionally include RAM synchronisation and video fetch stalls.
// See examples/assembler/ELECTRON.md for the scope of the reference capture.
import {electronAddress} from './bw-board/electron.js';

export function observeElectron(board) {
    const heat = new Uint32Array(80); // &3000 to &7FFF, one byte page per cell
    const history = [], flashes = new Map();
    let stalls = 0, phase = 0;
    function log(kind, data) {
        if (history.length === 128) history.shift();
        history.push({kind, cycles: board.cycles, ...data});
    }
    function mark(address) {
        const page = (address >>> 8) - 0x30;
        if (page >= 0 && page < heat.length && heat[page] < 0xffffffff) heat[page]++;
    }
    const {write, plot, setMode, setColour, resetPalette, advance} = board;
    board.plot = (x, y, n) => {
        if (!plot(x, y, n)) return false;
        mark(electronAddress(board, x, y));
        return true;
    };
    board.write = (address, value) => {
        write(address, value);
        if (address < 0x8000) mark(address);
        if (address >>> 8 !== 0xfe) return;
        log('ULA', {address, value: value & 255});
        // Raw palette stores take ownership away from MOS. Do not overwrite
        // register edits on the next flash.
        if ((address & 15) >= 8 || (address & 15) === 7) flashes.clear();
    };
    function defaults() {
        flashes.clear();
        if (board.colours === 16) for (let c = 8; c < 16; c++) board.setColour(c, c);
    }
    board.setMode = mode => { setMode(mode); defaults(); };
    board.resetPalette = () => { resetPalette(); defaults(); };
    board.setColour = (logical, colour) => {
        if (colour & 8) flashes.set(logical, colour & 7);
        else flashes.delete(logical);
        setColour(logical, (colour & 7) ^ (colour & 8 && phase ? 7 : 0));
    };
    board.advance = n => {
        const old = board.read(0xfe00);
        advance(n);
        const next = board.read(0xfe00);
        if (old !== next) log('Latch', {status: next});
        const now = Math.floor(board.cycles / 1000000) & 1;
        if (now !== phase) {
            phase = now;
            for (const [logical, colour] of flashes) setColour(logical, colour ^ (phase ? 7 : 0));
        }
    };
    function retire(step) {
        if (step.service) return;
        // All code executes from the DIM arena. Approximate internal cycles
        // as RAM accesses. A final ULA store uses 2 MHz. IRQ entry synchronises the three stack writes.
        const cost = step.after.cycles - step.before.cycles;
        const fast = step.interrupt ? 4 : Number(step.writes.at(-1)?.address >= 0x8000);
        let tick = board.cycles - cost;
        for (let i = 0; i < cost - fast; i++) {
            const line = Math.floor((tick % 40000) / 128), slot = tick % 128;
            const active = board.mode === 3 ? line < 250 && line % 10 < 8 : line < 256;
            if (board.mode < 4 && active && slot > 24 && slot < 96) tick += 96 - slot;
            tick += 2 + (tick & 1);
        }
        const extra = tick + fast - board.cycles;
        stalls += extra;
        board.advance(extra);
        if (step.interrupt || step.text === 'RTI')
            log(step.interrupt ?? 'RTI', {pc: step.after.pc, status: board.read(0xfe00)});
    }
    return {retire, snapshot: () => ({...board.snapshot(), stalls, flashPhase: phase,
        heat: heat.slice(), history: history.map(row => ({...row}))})};
}
