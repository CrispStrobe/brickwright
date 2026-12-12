// SPDX-License-Identifier: BSD-3-Clause
import {picoEdition, picoTerminalCommands, picoVdu} from './electron-pico.js';
import {nextActivity} from './live-electron-activities.js';
import {picoFiles} from './pico-files.js';
import {z80Sound} from './z80-sound.js';

export const outputLimit = 8 * 1024 * 1024;
const cursorPosition = '\x1b[24;80R';
const clock = 0x434c4b;

// The physical and emulated consoles share the prompt, binary records,
// menu transitions, direct keys and sound scheduler. Neither transport
// decodes the interleaved text and graphics stream as UTF-8.

export class PicoTerminal {
    constructor ({profile, audio = false, onSound, now = () => performance.now()}) {
        this.profile = profile;
        this.phase = 'boot';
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
        if (this.done || this.finished || this.files?.restoring || this.phase !== 'running') return false;
        // PicoBB decodes VT100 cursor sequences before GET and INKEY$.
        const encoded = ({136: '\x1b[D', 137: '\x1b[C', 138: '\x1b[B', 139: '\x1b[A'})[byte] || String.fromCharCode(byte);
        if (this.keys.length + encoded.length > 128) return false;
        this.interacted = true;
        this.keys += encoded;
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
            if (this.sent === this.commands.length && this.echo === 'RUN\r\n') {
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
        return performance.now();
    }

    flushNotes () {
        while (this.notes.length) {
            const note = this.notes[0];
            if (note.length) {
                if (!this.sound.scheduler.sound(...note)) return false;
            } else this.sound.scheduler.off();
            this.notes.shift();
        }
        return true;
    }
}
