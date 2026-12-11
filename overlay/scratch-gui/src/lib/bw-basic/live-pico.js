// SPDX-License-Identifier: BSD-3-Clause
import {createRp2040jsAdapter} from 'bw-board/rp2040js-adapter.js';
import {parseUF2, FLASH_BASE} from 'bw-board/uf2.js';
import {PicoTerminal, outputLimit} from './pico-terminal.js';

// The generic UF2 loader grows an image for each block. Parsing the pinned
// contiguous image in small groups bounds transient allocations even with
// the LittleFS area present. Reuse the flattened bytes during a tour.
const flashImages = new WeakMap();
export function picoFlash (uf2) {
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
export class LivePicoRunner extends PicoTerminal {
    constructor ({uf2, ...options}) {
        super(options);
        const image = picoFlash(uf2);
        this.adapter = createRp2040jsAdapter({clockHz: 125000000});
        this.uart = this.adapter.rp2040.uart[0];
        this.adapter.onSerial(byte => this.serial(byte));
        this.adapter.bootFromFlash(image);
    }

    machineMs () {
        return Number(this.adapter.timeNs()) / 1e6;
    }

    pump (sliceMs = 9) {
        const until = performance.now() + sliceMs;
        while ((!this.done || this.notes.length) && performance.now() < until) {
            if (!this.flushNotes()) return this.result();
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
