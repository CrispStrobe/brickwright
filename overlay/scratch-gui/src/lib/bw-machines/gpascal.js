// SPDX-License-Identifier: BSD-3-Clause
export const GPASCAL_ROM_SHA256 = '757d4396a25c066d4d1356b3300666bf0fa12ec1cb86a54a66d826c9dde6b89a';
export const GPASCAL_ACTION = 'bw-gpascal-resident-run';
const sourceCapacity = 0x4000 - 0x0300;
const serialGap = 7;

export function gPascalSource (source) {
    if (typeof source !== 'string') throw new Error('Enter a G-Pascal program.');
    const text = source.replace(/\r\n?/g, '\n');
    if (!text.trim()) throw new Error('Enter a G-Pascal program.');
    if (/[^\t\n\x20-\x7e]/.test(text)) throw new Error('G-Pascal accepts ASCII source, tabs and line breaks.');
    const lines = text.endsWith('\n') ? text : text + '\n';
    if (lines.length + 1 > sourceCapacity) throw new Error('The source exceeds the G-Pascal board’s available RAM.');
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
    let lastAttempt = -Infinity;
    let owner = null;
    const prompt = '\n: ';
    const running = 'Running\n';
    const finish = '\nRun finished - press a key ...';
    const sessionChanged = () => new DOMException('G-Pascal session changed.', 'AbortError');
    const serialReady = () => timeMs() >= lastAttempt + serialGap;
    const ownerCurrent = () => !owner || (!owner.signal?.aborted && owner.isCurrent());
    function trySend (byte) {
        lastAttempt = timeMs();
        return sendByte(byte) !== false;
    }

    return {
        receive (byte) {
            if (!Number.isInteger(byte) || byte < 0 || byte > 255) return;
            received = (received + String.fromCharCode(byte)).slice(-4096);
            if (owner?.phase === 'starting' && received.endsWith(running)) owner.started = true;
        },
        reset () {
            const previous = owner;
            epoch++;
            owner = null;
            received = manual = '';
            lastAttempt = -Infinity;
            previous?.wake?.(sessionChanged());
        },
        line (text) {
            if (owner && (owner.phase !== 'running' || !ownerCurrent() || atFinish())) return false;
            if (typeof text !== 'string' || /[^\t\x20-\x7e]/.test(text) ||
                manual.length + text.length + 1 > sourceCapacity) return false;
            manual += text + '\n';
            return true;
        },
        tick () {
            if (!manual || !serialReady() || !ownerCurrent()) return;
            const draining = owner?.phase === 'draining';
            const runningProgram = owner?.phase === 'running';
            if (owner && !draining && !runningProgram) return;
            if (runningProgram && atFinish()) return;
            const currentEpoch = epoch;
            // A monitor prompt already on screen cannot confirm a newly sent command.
            const previous = !runningProgram && received.endsWith(prompt) ? received : '';
            if (previous) received = '';
            const sent = trySend(manual.charCodeAt(0));
            if (epoch !== currentEpoch) return;
            if (sent) manual = manual.slice(1);
            else if (previous) received = (previous + received).slice(-4096);
        },
        async run (source, {signal, isCurrent = () => true} = {}) {
            signal?.throwIfAborted();
            if (!isCurrent()) throw sessionChanged();
            if (owner) throw new Error('The G-Pascal compiler already has a source transfer.');
            const body = gPascalSource(source);
            const task = {phase: 'draining', started: false, wake: null, signal, isCurrent};
            owner = task;

            const abort = () => task.wake?.(signal.reason);
            signal?.addEventListener('abort', abort, {once: true});
            function check () {
                signal?.throwIfAborted();
                if (owner !== task || !isCurrent()) throw sessionChanged();
            }
            async function until (ready, label, bounded = true) {
                const start = timeMs();
                for (;;) {
                    check();
                    const readyNow = ready();
                    check();
                    if (readyNow) return;
                    if (bounded && timeMs() - start > 30000) throw new Error('G-Pascal timed out ' + label + '.');
                    try {
                        await new Promise((resolve, reject) => {
                            task.wake = reject;
                            Promise.resolve(wait()).then(resolve, reject);
                        });
                    } finally {
                        task.wake = null;
                    }
                }
            }
            async function write (data) {
                check();
                received = '';
                for (const ch of data) {
                    await until(() => serialReady() && trySend(ch.charCodeAt(0)), 'waiting for serial input');
                }
            }
            const atPrompt = () => received.endsWith(prompt);
            try {
                await until(() => !manual && atPrompt(), 'waiting for the monitor');
                check();
                task.phase = 'transfer';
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
                task.phase = 'starting';
                await write('RU\n');
                await until(() => task.started, 'starting the program');
                task.phase = 'running';
                await until(() => received.endsWith(finish) && atFinish(), 'running', false);
                check();
                task.phase = 'transfer';
                manual = '';
                await write(' ');
                await until(atPrompt, 'returning to the monitor');
                check();
            } finally {
                signal?.removeEventListener('abort', abort);
                if (owner === task) {
                    if (task.phase === 'running') manual = '';
                    owner = null;
                }
            }
        }
    };
}
