// SPDX-License-Identifier: BSD-3-Clause
export const GPASCAL_ROM_SHA256 = '757d4396a25c066d4d1356b3300666bf0fa12ec1cb86a54a66d826c9dde6b89a';
export const GPASCAL_ACTION = 'bw-gpascal-resident-run';

export function gPascalSource (source) {
    const text = source.replace(/\r\n?/g, '\n');
    if (!text.trim()) throw new Error('Enter a G-Pascal program.');
    if (/[^\t\n\x20-\x7e]/.test(text)) throw new Error('G-Pascal accepts ASCII source, tabs and line breaks.');
    const lines = text.endsWith('\n') ? text : text + '\n';
    if (lines.length + 1 > 0x4000 - 0x0300) throw new Error('The source exceeds the G-Pascal board’s available RAM.');
    return lines;
}

// The v4.07 listing places the finish routine’s JSR GETIN at $9603.
// A program may print the entire completion message itself. Acknowledge only
// when GETIN is polling on behalf of that JSR (6502 stacks return address - 1).
export function gPascalWaitingForAcknowledgement (machine) {
    const {pc, s} = machine.cpu;
    return pc >= 0xcb56 && pc <= 0xcb62 && machine.mem[0x100 + ((s + 1) & 255)] === 0x05 &&
        machine.mem[0x100 + ((s + 2) & 255)] === 0x96;
}

// The installed ROM bit-bangs its serial port at 4800 baud. Wait seven guest
// milliseconds between input bytes and match only output from the current command.
export function createGPascalSerial ({sendByte, timeMs, atFinish, wait = () => new Promise(resolve => setTimeout(resolve, 8))}) {
    let epoch = 0;
    let received = '';
    let manual = '';
    let lastByte = -Infinity;
    let owner = null;
    let typing = true;
    const prompt = '\n: ';
    function send (byte) {
        if (sendByte(byte) === false) throw new Error('The G-Pascal serial port refused a byte.');
        lastByte = timeMs();
    }
    return {
        receive (byte) { received = (received + String.fromCharCode(byte)).slice(-4096); },
        reset () {
            epoch++;
            owner = null;
            received = manual = '';
            typing = true;
            lastByte = -Infinity;
        },
        line (text) {
            if (!typing || /[^\t\x20-\x7e]/.test(text)) return false;
            manual += text + '\n';
            return true;
        },
        tick () {
            if (typing && manual && timeMs() >= lastByte + 7) {
                send(manual.charCodeAt(0));
                manual = manual.slice(1);
            }
        },
        async run (source, {signal, isCurrent = () => true} = {}) {
            const body = gPascalSource(source);
            if (owner) throw new Error('The G-Pascal compiler already has a source transfer.');
            const task = {};
            const startEpoch = epoch;
            owner = task;
            manual = '';
            typing = false;
            function check () {
                signal?.throwIfAborted();
                if (!isCurrent() || epoch !== startEpoch) throw new DOMException('G-Pascal session changed.', 'AbortError');
            }
            async function until (ready, label, bounded = true) {
                const start = timeMs();
                for (;;) {
                    check();
                    if (ready()) return;
                    if (bounded && timeMs() - start > 30000) throw new Error('G-Pascal timed out ' + label + '.');
                    await wait();
                }
            }
            async function write (data) {
                received = '';
                for (const ch of data) {
                    await until(() => timeMs() >= lastByte + 7, 'waiting for serial input');
                    check();
                    send(ch.charCodeAt(0));
                }
            }
            const atPrompt = () => received.endsWith(prompt);
            try {
                await until(atPrompt, 'waiting for the monitor');
                await write('DEL ALL\n');
                await until(atPrompt, 'clearing old source');
                if (!/\b\d+ deleted\.\n: $/.test(received)) throw new Error(received.trim());
                await write('LOAD\n');
                await until(() => received.endsWith('Enter source, terminate with Esc\n'), 'opening the source editor');
                await write(body + '\x1b');
                await until(atPrompt, 'loading the source');
                if (received !== prompt) throw new Error(received.trim());
                await write('C\n');
                await until(atPrompt, 'compiling');
                if (!received.endsWith('\nCompile finished: No errors.' + prompt)) throw new Error(received.trim());
                await write('RU\n');
                await until(() => received.includes('Running\n'), 'starting the program');
                typing = true;
                await until(() => received.endsWith('\nRun finished - press a key ...') && atFinish(), 'running', false);
                typing = false;
                manual = '';
                await write(' ');
                await until(atPrompt, 'returning to the monitor');
            } finally {
                if (owner === task) {
                    owner = null;
                    typing = true;
                }
            }
        }
    };
}
