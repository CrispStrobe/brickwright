import {createTerminalOutput} from '../bw-debug/terminal-output.js';
import {picoBasicConsoleSpec, picoBasicAtPrompt} from './pico-basic-source.js';

let nextSession = 0;
const UART_CHUNK_BYTES = 16;
const MAX_INTERACTIVE_BYTES = 64 * 1024;
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));
const utf8Decoder = () => new TextDecoder('utf-8', {fatal: true, ignoreBOM: true});

// Keep UTF-8 characters intact when splitting a paste for the Pico FIFO.
function* uartChunks (text) {
    let chunk = '';
    let size = 0;
    for (const char of text) {
        const code = char.codePointAt(0);
        const length = code < 0x80 ? 1 : code < 0x800 ? 2 : code < 0x10000 ? 3 : 4;
        if (size + length > UART_CHUNK_BYTES) {
            yield chunk;
            chunk = '';
            size = 0;
        }
        chunk += char;
        size += length;
    }
    if (chunk) yield chunk;
}

/** One serial reader owns startup, prompt pacing and interactive output. */
export function createPicoBasicConsole ({transport, cursor, dialect, openingMessage, onError, bootTimeout = 45000, promptTimeout = 5000}) {
    const spec = picoBasicConsoleSpec(dialect);
    const output = createTerminalOutput();
    const encoder = new TextEncoder();
    let decoder = utf8Decoder();
    if (openingMessage) {
        const bytes = encoder.encode(openingMessage + '\r\n');
        for (const byte of bytes) output.push(byte);
        output.deliver();
        cursor.write(bytes);
    }
    let waiting, closed, failure;
    let sawBanner = false;
    let wakeSent = false;
    let line = '';
    let lines = 0;
    let parsedLines = 0;
    let uploading = false;
    let writeTail = Promise.resolve();
    let interactiveBytes = 0;
    let partialBytes = 0;
    const lifetime = new AbortController();
    const closedError = () => failure || new Error('Pico serial connection closed.');

    function close () {
        if (!closed) {
            const error = closedError();
            closed = Promise.resolve().then(() => transport.close()).finally(() => cursor.dispose());
            lifetime.abort(error);
            waiting?.finish(error);
        }
        return closed;
    }

    function fail (error) {
        if (closed) return;
        failure = error;
        close().catch(() => {});
        onError?.(error);
    }

    async function writeChunk (chunk) {
        const {signal} = lifetime;
        signal.throwIfAborted();
        let onClose;
        try {
            const interrupted = new Promise((resolve, reject) => {
                onClose = () => reject(signal.reason);
                signal.addEventListener('abort', onClose, {once: true});
            });
            await Promise.race([Promise.resolve().then(() => {
                signal.throwIfAborted();
                return transport.write(chunk);
            }), interrupted]);
            signal.throwIfAborted();
        } finally {
            signal.removeEventListener('abort', onClose);
        }
    }

    const write = (text, paced = false) => {
        const result = writeTail.then(async () => {
            let first = true;
            for (const chunk of paced ? uartChunks(text) : [text]) {
                if (!first) await delay(4);
                first = false;
                await writeChunk(chunk);
            }
        });
        // Web Serial and native IPC share this writer. Closing never starts a
        // queued write, and a transport error retires the session before the
        // following write can run.
        writeTail = result.catch(fail);
        return result;
    };
    cursor.onData(reply => {
        if (!closed && /^\x1b\[\d+;\d+R$/.test(reply)) write(reply);
    });

    const atPrompt = () => sawBanner && picoBasicAtPrompt(cursor.buffer.active, spec);
    function waitFor (condition, duration, message) {
        if (closed) return Promise.reject(closedError());
        if (condition()) return Promise.resolve();
        return new Promise((resolve, reject) => {
            const finish = error => {
                clearTimeout(timeout);
                waiting = null;
                if (error) reject(error);
                else resolve();
            };
            waiting = {condition, finish};
            const timeout = setTimeout(() => finish(new Error(message)), duration);
        });
    }

    async function readLoop () {
        let emptyReads = 0;
        while (!closed) {
            const chunk = await transport.read();
            if (closed) return;
            if (chunk == null) throw new Error('The Pico serial adapter disconnected.');
            if (typeof chunk !== 'string') throw new TypeError('The Pico serial adapter returned invalid text.');
            if (!chunk) {
                // Some transports return immediately on an empty poll.
                if (++emptyReads % 32 === 0) await delay(0);
                continue;
            }
            emptyReads = 0;
            for (const ch of chunk) {
                if (ch === '\n') {
                    lines++;
                    if (line.includes(spec.banner)) sawBanner = true;
                    if (spec.wake && !sawBanner && !wakeSent && line.trim() === 'Waiting for connection') {
                        wakeSent = true;
                        await write('\r');
                    }
                    line = '';
                } else if (ch !== '\r') line = (line + ch).slice(-512);
            }
            const bytes = encoder.encode(chunk);
            for (const byte of bytes) output.push(byte);
            output.deliver();
            if (closed) return;
            await new Promise(resolve => cursor.write(bytes, resolve));
            if (closed) return;
            parsedLines = lines;
            if (waiting?.condition()) waiting.finish();
        }
    }
    readLoop().catch(fail);

    return {
        terminal: {id: `pico-serial-${++nextSession}`, kind: 'pico', rows: 24, cols: 80,
            subscribe: output.subscribe,
            send: bytes => {
                if (closed || uploading || (!Array.isArray(bytes) && !(bytes instanceof Uint8Array)) ||
                    bytes.length > MAX_INTERACTIVE_BYTES - interactiveBytes - partialBytes) return false;
                const chunk = Array.from(bytes);
                if (chunk.some(byte => !Number.isInteger(byte) || byte < 0 || byte > 255)) return false;
                let text;
                try {
                    text = decoder.decode(Uint8Array.from(chunk), {stream: true});
                } catch {
                    decoder = utf8Decoder();
                    partialBytes = 0;
                    return false;
                }
                const size = encoder.encode(text).length;
                partialBytes += chunk.length - size;
                if (!text) return true;
                interactiveBytes += size;
                const release = () => { interactiveBytes -= size; };
                write(text, true).then(release, release);
                return true;
            }},
        async run (commands) {
            if (uploading) throw new Error('A BASIC listing is already being sent.');
            if (closed) throw closedError();
            const listing = Array.isArray(commands) ? Array.from(commands) : [];
            if (listing.length < 2 || listing.at(-1) !== 'RUN' || listing.slice(0, -1).some(line =>
                typeof line !== 'string' || !line.trim() || /[^\x20-\x7e]/.test(line) ||
                /^(NEW|RUN|LIST)$/i.test(line.trim()))) {
                throw new Error('A prepared Pico BASIC listing must contain program lines followed by RUN.');
            }
            uploading = true;
            decoder = utf8Decoder();
            partialBytes = 0;
            try {
                await writeTail;
                await waitFor(atPrompt, bootTimeout, 'No matching Pico BASIC prompt. Check the firmware, baud rate and UART wiring, then reset the Pico.');
                for (const command of ['NEW', ...listing.slice(0, -1)]) {
                    const before = parsedLines;
                    await write(command + '\r', true);
                    await waitFor(() => parsedLines > before && atPrompt(), promptTimeout, 'The Pico did not acknowledge a BASIC line.');
                }
                await write('RUN\r');
            } finally {
                uploading = false;
            }
        },
        close
    };
}
