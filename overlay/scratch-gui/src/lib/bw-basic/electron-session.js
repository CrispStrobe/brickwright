// SPDX-License-Identifier: BSD-3-Clause
// A MOS-level keyboard and virtual filing system for the Starter listings.
// The unmodified BASIC II ROM interprets the tokenized program. MOS still
// handles graphics, text, cursor state, TIME and the real interrupt vectors.
import {createElectronMachine} from './electron-machine.js';
import {basicIIEditions, basicIIKind, basicIIVisits, loadBasicII} from './electron-basic-ii.js';
import {tokenizeBasicII} from './electron-basic-ii-tokenize.js';
import {formats} from './electron-tape-projects.js';
import {z80Sound} from './z80-sound.js';

const PAGE = 0x0e00;
const OSFILE = 0xffdd;
const OSWORD = 0xfff1;
const OSBYTE = 0xfff4;
const OSRDCH = 0xffe0;
const OSFIND = 0xffce;
const OSBPUT = 0xffd4;
const OSBGET = 0xffd7;

export const createElectronSession = ({roms, source, selection, data, onSave, onLoad, onSound, onInput,
    audio = false, now = () => performance.now(), ...options}) => {
    const entry = selection && basicIIEditions.find(e => e.kind === selection.kind && e.id === selection.id &&
        e.language === selection.language);
    if (selection && !entry) throw Error('Unknown BASIC II edition');
    const kind = basicIIKind(entry?.kind);
    const visits = basicIIVisits(entry);
    const main = tokenizeBasicII(source, entry?.mode ?? 6);
    const machine = createElectronMachine(roms);
    const {cpu, ram, read, step} = machine;
    const word = p => read(p) | (read((p + 1) & 65535) << 8);
    const commands = ['MODE 6', 'LOAD""'];
    const menu = entry?.id === 'intro' || kind === 'visit';
    if (kind === 'visit') {
        const index = visits.filter(v => v.language === entry.language).indexOf(entry) + 1;
        commands.push(`Z%=&454C53:R%=${Number(entry.language === 'de')}:U%=${index}`);
    }
    commands.push('RUN');
    const programs = new Map([['', main]]);
    if (menu) programs.set(entry.tapeName.toUpperCase(), main);
    const sound = z80Sound({now, onSound, audio});
    const keys = [];
    const label = kind === 'project' && formats[entry.id].id.toUpperCase();
    let tape = data;
    let channel;
    let line = '';
    let reading = false;
    let output = '';
    let done = false;
    let running = false;
    let wrch;
    let current = '';
    let transfers = 0;

    // Sample BASIC II at actual input deliveries, so timed INKEY loops can
    // be compared at the same point without pausing or patching the guest.
    const sample = type => onInput?.({type, current, output, cycles: cpu.cycles,
        top: word(0x12), free: word(2), stack: word(4), himem: word(6)});

    const nameAt = start => {
        let name = '';
        for (let p = start; p < start + 11 && p < ram.length; p++) {
            if (ram[p] === 13) return name.toUpperCase();
            if (ram[p] < 32 || ram[p] > 126) break;
            name += String.fromCharCode(ram[p]);
        }
        throw Error('Invalid Electron filename');
    };

    // Return to the 6502 caller without patching ROM or installing code in
    // the program's already tight workspace.
    const resume = (carry = false) => {
        const pop = () => {
            cpu.s = (cpu.s + 1) & 255;
            return ram[256 + cpu.s];
        };
        cpu.pc = ((pop() | (pop() << 8)) + 1) & 65535;
        cpu.p = (cpu.p & 254) | Number(carry);
        machine.advance(6);
    };

    const input = block => {
        const dest = word(block);
        const limit = ram[block + 2];
        if (dest + limit >= ram.length) throw Error('Invalid line buffer');
        if (dest === 0x700) {
            // Direct mode and INPUT LINE use different buffers in BASIC II.
            if (!commands.length) {
                done = true;
                sound.stop();
                return;
            }
            wrch = word(0x20e);
            line = commands.shift();
            if (line === 'RUN') {
                if (!current) throw Error('Electron program did not load');
                running = true;
                output = '';
            }
        } else {
            reading = true;
            while (keys.length && keys[0] !== 13) {
                const k = keys.shift();
                if (k === 8 || k === 127) line = line.slice(0, -1);
                else if (line.length < limit && k >= 32 && k < 127) line += String.fromCharCode(k);
            }
            if (!keys.length) return;
            sample('line');
            keys.shift();
            reading = false;
        }
        for (let i = 0; i < line.length; i++) ram[dest + i] = line.charCodeAt(i);
        cpu.y = line.length;
        ram[dest + cpu.y] = 13;
        line = '';
        resume();
    };

    const load = block => {
        if (cpu.a !== 255 || block + 17 >= ram.length || word(block + 2) !== PAGE) {
            throw Error('Only BASIC II program loads at PAGE are supported');
        }
        const name = nameAt(word(block));
        if (!programs.has(name)) {
            const item = menu && (name === 'INTRO' ?
                basicIIEditions.find(e => e.id === 'intro' && e.kind === 'standalone' &&
                    e.language === entry.language) :
                visits.find(v => v.tapeName.toUpperCase() === name));
            if (!item) throw Error('No matching Electron visit tape');
            // Do not advance the guest until the exact asset has been verified.
            return loadBasicII(item, options).then(text => programs.set(name, tokenizeBasicII(text, item.mode)));
        }
        if (++transfers > 4) throw Error('Too many automatic Electron loads');
        const bytes = programs.get(name);
        if (PAGE + bytes.length > Math.min(word(6), 0x6000)) throw Error('Not enough memory for Electron program');
        ram.set(bytes, PAGE);
        new DataView(ram.buffer).setUint32(block + 10, bytes.length, true);
        current = name || entry?.tapeName.toUpperCase() || 'BASIC';
        onLoad?.(current);
        cpu.a = 1;
        resume();
    };

    const sequential = ptr => {
        if (cpu.pc === OSFIND) {
            if (cpu.a === 0) {
                if (channel?.bytes && (!cpu.y || cpu.y === 3)) {
                    tape = Uint8Array.from(channel.bytes);
                    onSave?.(label.toLowerCase(), tape);
                }
                if (!cpu.y || cpu.y === 3) channel = null;
            } else {
                if (!label || nameAt(ptr) !== label || ![64, 128].includes(cpu.a)) {
                    throw Error('Only the selected Electron project tape is available');
                }
                if (cpu.a === 64 && !tape) throw Error('Mount a data UEF or save a project first.');
                channel = cpu.a === 128 ? {bytes: []} : {position: 0};
                cpu.a = 3;
            }
        } else if (cpu.y === 3 && cpu.pc === OSBPUT && channel?.bytes && channel.bytes.length < 20992) {
            channel.bytes.push(cpu.a);
        } else if (cpu.y === 3 && cpu.pc === OSBGET && channel?.position < tape?.length) {
            cpu.a = tape[channel.position++];
        } else throw Error('Invalid Electron data transfer');
        resume();
    };

    const feedKey = key => {
        if (done || !Number.isInteger(key) || key < 1 || key > 255 || keys.length >= 512) return false;
        keys.push(key);
        return true;
    };

    // A bounded slice keeps Stop responsive even for an endless BASIC loop.
    // Let the ROM time out positive INKEY calls when no key is waiting.
    const pump = (steps = 100000, until = Infinity) => {
        let pending;
        let waiting = false;
        while (steps-- > 0 && cpu.cycles < until) {
            if (done) break;
            if (!running && cpu.cycles > 4000000) throw Error('Electron did not reach RUN');
            const pc = cpu.pc;
            if ((pc === wrch || pc >= OSFIND) && machine.interrupt()) continue;
            if (pc === wrch) {
                output += String.fromCharCode(cpu.a);
                if (output.length > 65536) output = output.slice(-32768);
            }
            if (pc >= OSFIND) {
                const ptr = cpu.x | (cpu.y << 8);
                if (pc === OSWORD && !cpu.a) {
                    input(ptr);
                    if (reading) {
                        waiting = true; break;
                    }
                    continue;
                }
                if (pc === OSFILE) {
                    pending = load(ptr);
                    if (pending) break;
                    continue;
                }
                if (running && (pc === OSFIND || pc === OSBPUT || pc === OSBGET)) {
                    sequential(ptr);
                    continue;
                }
                if (running && (pc === OSRDCH || (pc === OSBYTE && cpu.a === 129 && cpu.y === 0))) {
                    if (keys.length) {
                        sample(pc === OSRDCH ? 'get' : 'inkey');
                        transfers = 0;
                        if (pc === OSRDCH) cpu.a = keys.shift();
                        else {
                            cpu.x = keys.shift();
                            cpu.y = 0;
                        }
                        resume();
                        continue;
                    }
                    if (pc === OSRDCH) {
                        waiting = true; break;
                    }
                }
                if (running && pc === OSWORD && cpu.a === 7) {
                    sound.scheduler.sound(...[0, 2, 4, 6].map(i => (word((ptr + i) & 65535) << 16) >> 16));
                }
            }
            step();
        }
        return {done, waiting, pending, output, current, line: reading ? line : null};
    };
    // Pace normal play at the nominal CPU clock, including timed INKEY.
    // Drop time spent in a background tab instead of replaying a long burst.
    // Fast mode still yields after a fixed instruction budget every frame.
    let lastFrame;
    const frame = (timestamp, fast = false) => {
        const ms = typeof lastFrame === 'number' ? Math.max(0, Math.min(50, timestamp - lastFrame)) : 20;
        lastFrame = timestamp;
        return fast ? pump() : pump(100000, cpu.cycles + Math.round(ms * 2000));
    };
    return {feedKey, pump, frame, render: machine.render, sound};
};
