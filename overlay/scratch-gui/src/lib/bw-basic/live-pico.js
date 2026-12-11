// SPDX-License-Identifier: BSD-3-Clause
import {createRp2040jsAdapter} from 'bw-board/rp2040js-adapter.js';
import {parseUF2, FLASH_BASE} from 'bw-board/uf2.js';
import {picoEdition, picoTerminalCommands, picoVdu} from './electron-pico.js';
import {nextActivity} from './live-electron-activities.js';
import {picoFiles} from './pico-files.js';
import {z80Sound} from './z80-sound.js';

const outputLimit = 8 * 1024 * 1024;
const cursorPosition = '\x1b[24;80R';
const clock = 0x434c4b;

// The generic UF2 loader grows an image for each block. Parsing the pinned
// contiguous image in small groups bounds transient allocations even with
// the LittleFS area present. Reuse the flattened bytes during a tour.
const flashImages = new WeakMap();
function picoFlash (uf2) {
    if (flashImages.has(uf2)) return flashImages.get(uf2);
    if (!uf2.length || uf2.length % 512 || uf2.length > 4 * 1024 * 1024) throw Error('Expected PicoBB UF2');
    const flash = new Uint8Array(uf2.length / 2);
    const view = new DataView(uf2.buffer, uf2.byteOffset, uf2.byteLength);
    for (let offset = 0; offset < uf2.length; offset += 512) {
        if (view.getUint32(offset + 12, true) !== FLASH_BASE + offset / 2 ||
            view.getUint32(offset + 16, true) !== 256) throw Error('Unexpected PicoBB flash layout');
    }
    for (let offset = 0; offset < uf2.length; offset += 8192) {
        const {image} = parseUF2(uf2.subarray(offset, offset + 8192));
        flash.set(image, offset / 2);
    }
    flashImages.set(uf2, flash);
    return flash;
}

// No register peeking, monitor trap or patched firmware. The same UART
// carries the REPL, terminal queries, text and the binary drawing records.
// The keyboard is separate from replies until the last RUN echo arrives.
export class LivePicoRunner {
    constructor ({uf2, profile, audio = false, onSound, now = () => performance.now()}) {
        const image = picoFlash(uf2);
        this.profile = profile;
        this.phase = 'boot';
        this.adapter = createRp2040jsAdapter({clockHz: 125000000});
        this.uart = this.adapter.rp2040.uart[0];
        this.sound = z80Sound({now, onSound, audio});
        this.pending = '';
        this.keys = '';
        this.escape = '';
        this.echo = '';
        this.output = '';
        this.frame = new DataView(new ArrayBuffer(24));
        this.frameLength = 0;
        this.notes = [];
        this.sent = 0;
        this.adapter.onSerial(byte => this.serial(byte));
        this.adapter.bootFromFlash(image);
    }

    start (source, {activity, learner} = {}) {
        if (this.commands) throw Error('Use a fresh PicoBB for each listing');
        this.activity = activity || picoEdition(source);
        if (learner) {
            if (learner.id !== picoEdition(source)?.id || learner.id !== this.activity.id) throw Error('Wrong PicoBB lesson');
            this.files = picoFiles(learner);
        }
        this.commands = picoTerminalCommands(source, this.profile, activity?.values, this.files);
        return this;
    }

    feedKey (byte) {
        if (!Number.isInteger(byte) || byte < 1 || byte > 255) throw RangeError('Expected a key byte 1..255');
        if (this.done || this.files?.restoring || this.phase !== 'running' || this.keys.length >= 128) return false;
        this.interacted = true;
        // PicoBB decodes VT100 cursor sequences before GET and INKEY$.
        this.keys += ({136: '\x1b[D', 137: '\x1b[C', 138: '\x1b[B', 139: '\x1b[A'})[byte] || String.fromCharCode(byte);
        return true;
    }

    record () {
        if (this.frame.getUint32(0, true) !== 0x5042ff) throw Error('Invalid PicoBB terminal record');
        const [op, ...args] = [4, 8, 12, 16, 20].map(offset => this.frame.getInt32(offset, true));
        if (this.files && op >= 40 && op <= 42) {
            this.pending += this.files.request(op, ...args);
        } else if (op === 15 || op === 16) {
            this.notes.push(op === 15 ? args : []);
        } else if (op === 30) {
            this.registers = args;
        } else if (op === 31) {
            if (!this.registers) throw Error('Incomplete PicoBB menu transfer');
            const values = [...this.registers, ...args];
            // W was sent relative to TIME. Carry the fractional second across
            // fresh firmware boots without charging the menu for UART entry.
            if (values[3] === clock) {
                const elapsed = -values[4];
                values[5] = (values[5] + Math.floor(elapsed / 100)) % 86400;
                values[4] = -(elapsed % 100);
            }
            this.next = nextActivity(this.activity, values);
            this.finished = true;
        } else if (op === 32) {
            this.finished = true;
        } else this.output += picoVdu(op, ...args);
    }

    serial (byte) {
        if (this.done || this.files?.consume(byte)) return;
        if (this.phase === 'running' && (this.frameLength || byte === 255)) {
            this.frame.setUint8(this.frameLength++, byte);
            if (this.frameLength === 24) {
                this.frameLength = 0;
                this.record();
            }
            return;
        }
        const ch = String.fromCharCode(byte);
        if (byte === 27 || this.escape) {
            this.escape += ch;
            if (this.escape.length > 48) throw Error('Invalid PicoBB terminal sequence');
            if (this.escape.length < 3 || !/[A-Za-z]/.test(ch)) return;
            const tab = /^\x1b\[(\d+);(\d+)H$/.exec(this.escape);
            if (this.escape === '\x1b[6n') this.pending += cursorPosition;
            if (this.phase === 'running' && tab) this.output += String.fromCharCode(31, tab[2] - 1, tab[1] - 1);
            this.escape = '';
            return;
        }
        this.echo = (this.echo + ch).slice(-512);
        if (this.phase === 'boot' && this.echo.endsWith('Waiting for connection\r\n')) this.pending += '\r';
        if (this.phase !== 'running') {
            if (this.sent === this.commands.length && this.echo.endsWith('RUN\r\n')) {
                this.phase = 'running';
                this.echo = '';
                return;
            }
            if (!this.echo.endsWith('\n>')) return;
            if (this.phase === 'boot') {
                if (!this.echo.includes('BBC BASIC for Pico Console')) throw Error('Unexpected PicoBB banner');
                this.phase = 'typing';
            } else if (this.echo.replace(/\r\n/g, '') !== this.commands[this.sent - 1] + '>') {
                throw Error('PicoBB rejected line ' + this.sent + ': ' + this.echo);
            }
            this.echo = '';
            this.pending += this.commands[this.sent++] + '\r';
            this.deadline = this.machineMs() + 5000;
        } else if (this.finished) {
            if (ch === '>') this.done = true;
        } else {
            if (/ at line \d+\r\n>$/.test(this.echo)) throw Error(this.echo.trim().split('\n').at(-2));
            this.output += ch;
        }
    }

    machineMs () {
        return Number(this.adapter.timeNs()) / 1e6;
    }

    pump (sliceMs = 9) {
        const until = performance.now() + sliceMs;
        while ((!this.done || this.notes.length) && performance.now() < until) {
            while (this.notes.length) {
                const note = this.notes[0];
                if (note.length) {
                    if (!this.sound.scheduler.sound(...note)) return this.result();
                } else this.sound.scheduler.off();
                this.notes.shift();
            }
            if (this.done) break;
            if (this.adapter.takeResetRequest()) throw Error('PicoBB reset');
            if (this.phase !== 'running' && this.machineMs() >= (this.deadline || 6000)) {
                throw Error('PicoBB timed out at line ' + this.sent + ': ' + this.echo);
            }
            if (this.uart.rxFIFO.empty) {
                if (!this.pending && this.keys) {
                    this.pending = this.keys;
                    this.keys = '';
                }
                for (let i = 0; i < 16 && this.pending; i++) {
                    this.uart.feedByte(this.pending.charCodeAt(0));
                    this.pending = this.pending.slice(1);
                }
            }
            this.adapter.advanceNs(this.phase === 'running' ? 200000 : 75000);
            if (this.output.length > outputLimit) throw Error('PicoBB output exceeded 8 MiB');
        }
        if (this.done && !this.notes.length) {
            if (this.files) {
                this.files.finish();
                this.files = null;
            }
            if (this.next) this.sound.stop();
            else this.sound.release();
        }
        return this.result();
    }

    result () {
        const restoring = this.phase === 'running' && this.files?.restoring;
        return {done: Boolean(this.done && !this.notes.length), phase: restoring ? 'restoring' : this.phase,
            restorePercent: restoring ? this.files.percent : null, output: this.output, live: true,
            reason: this.done ? 'ok' : null, waiting: false};
    }
}
