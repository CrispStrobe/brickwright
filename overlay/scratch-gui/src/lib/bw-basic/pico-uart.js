// SPDX-License-Identifier: BSD-3-Clause
import {picoBasicConsoleSpec} from '../bw-machines/pico-basic-source.js';
import {picoEdition} from './electron-pico.js';
import {PicoTerminal, outputLimit} from './pico-terminal.js';

const wait = ms => new Promise(resolve => setTimeout(resolve, ms));

// One physical UART and one Web Serial reader for an entire INTRO visit.
// Only reset at the start. For each subsequent listing the verified prompt
// belongs to this session, so clear RAM with NEW and check its echo again.
export class PicoUart {
    constructor ({port, profile, signal, load, update, audio = false, onSound,
        bootTimeout = 45000, recordTimeout = 2000, pace = () => wait(4)}) {
        this.port = port;
        this.options = {profile, audio, onSound};
        this.signal = signal;
        this.load = load;
        this.update = update;
        this.bootTimeout = bootTimeout;
        this.recordTimeout = recordTimeout;
        this.pace = pace;
    }

    feedKey (byte) {
        return !this.closed && !this.signal.aborted && Boolean(this.terminal?.feedKey(byte));
    }

    prepare (source, activity) {
        const entry = picoEdition(source);
        if (!entry || (activity && (entry.id !== activity.id || entry.language !== activity.language))) {
            throw Error('Unexpected PicoBB activity');
        }
        // Deliberately omit the simulator's learner, filesystem and restore hooks.
        const terminal = new PicoTerminal(this.options).start(source, {activity});
        terminal.commands.unshift('NEW');
        if (activity) {
            terminal.phase = 'typing';
            terminal.pending = terminal.commands[terminal.sent++] + '\r';
            terminal.deadline = performance.now() + 5000;
        }
        this.terminal = terminal;
    }

    async receive () {
        while (!this.closed) {
            const {value, done} = await this.reader.read();
            if (this.closed) return;
            if (done) throw Error('The Pico serial adapter disconnected.');
            if (!(value instanceof Uint8Array)) throw Error('Expected raw PicoBB UART bytes');
            if (!value.length) continue;
            const terminal = this.terminal;
            for (const byte of value) terminal.serial(byte);
            if (terminal.output.length > outputLimit) throw Error('PicoBB output exceeded 8 MiB');
            if (terminal.notes.length > 256) throw Error('PicoBB sound queue overflow');
            if (terminal.pending.length > 1024) throw Error('PicoBB UART reply overflow');
            if (terminal.frameLength) terminal.deadline = performance.now() + this.recordTimeout;
            else if (terminal.finished) terminal.deadline = performance.now() + 5000;
        }
    }

    async exchange (source) {
        const first = this.terminal.activity;
        const collection = new Map([[first.language + '-' + first.id, source]]);
        let transfers = 0;
        let paint = 0;
        while (!this.closed) {
            const t = this.terminal;
            const now = performance.now();
            if (!t.done && (t.phase !== 'running' || t.frameLength || t.finished) && now >= t.deadline) {
                if (t.frameLength) throw Error('Incomplete PicoBB terminal record');
                if (t.phase === 'boot') throw Error('Reset the Pico and check the PicoBB console firmware and UART.');
                throw Error('PicoBB UART timed out at line ' + t.sent);
            }
            if (t.interacted) transfers = 0;
            const drained = t.flushNotes();
            if (t.done && drained) {
                this.update(t);
                if (!t.next) return;
                if (first.id !== 'intro' || ++transfers > 4) throw Error('Unexpected PicoBB program change');
                t.sound.stop();
                const next = t.next;
                const key = next.language + '-' + next.id;
                if (!collection.has(key)) collection.set(key, await this.load(next.id, next.language, this.signal));
                if (this.closed) return;
                this.prepare(collection.get(key), next);
                this.update(this.terminal);
                continue;
            }
            if (now >= paint) {
                this.update(t);
                paint = now + 50;
            }
            // Keep individual writes within the FIFO. Acknowledged lines
            // and cursor replies take priority over bounded keyboard input.
            if (!t.pending && !t.finished && t.keys) {
                t.pending = t.keys;
                t.keys = '';
            }
            if (t.pending && !t.frameLength && !t.finished && !this.signal.aborted && !this.closed) {
                const chunk = Uint8Array.from(t.pending.slice(0, 16), ch => ch.charCodeAt(0));
                t.pending = t.pending.slice(chunk.length);
                await this.writer.write(chunk);
            }
            await this.pace();
        }
    }

    async run (source) {
        this.signal.throwIfAborted();
        if (this.terminal) throw Error('Use a new Pico UART session for each run');
        this.prepare(source);
        const {baudRate} = picoBasicConsoleSpec('bbc');
        await this.port.open({baudRate});
        let stop;
        let completed = false;
        try {
            this.signal.throwIfAborted();
            this.reader = this.port.readable.getReader();
            this.writer = this.port.writable.getWriter();
            const interrupted = new Promise((resolve, reject) => {
                stop = () => reject(this.signal.reason);
                this.signal.addEventListener('abort', stop, {once: true});
            });
            // Open the reader before prompting the user to reset the board.
            this.terminal.deadline = performance.now() + this.bootTimeout;
            this.update(this.terminal);
            await Promise.race([interrupted, this.receive(), this.exchange(source)]);
            completed = true;
        } finally {
            this.closed = true;
            if (stop) this.signal.removeEventListener('abort', stop);
            const terminal = this.terminal;
            terminal.keys = terminal.pending = '';
            terminal.frameLength = terminal.notes.length = 0;
            if (completed) terminal.sound.release();
            else terminal.sound.stop();
            // Never send a control character to an unrecognised device.
            if (this.signal.aborted && terminal.phase !== 'boot' && !terminal.done && this.writer) {
                await Promise.race([this.writer.write(Uint8Array.of(3)).catch(() => {}), wait(100)]);
            }
            await Promise.allSettled([this.reader?.cancel(), this.writer?.abort()]);
            this.reader?.releaseLock();
            this.writer?.releaseLock();
            await this.port.close();
        }
    }
}
