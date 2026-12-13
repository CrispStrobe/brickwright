// LEGO MINDSTORMS MicroPython over USB, using the same hub.port calls as the
// Brickwright SPIKE extension. The Code tab owns the user gesture and display.
const MOTOR_TYPES = new Set([38, 65, 75, 76]);
export const SPIKE_USB_NAMES = {
    37: 'BOOST color/distance sensor', 38: 'BOOST interactive motor',
    61: 'SPIKE color sensor', 63: 'SPIKE force sensor',
    64: 'SPIKE 3×3 color matrix', 65: 'SPIKE Essential small motor',
    75: 'SPIKE medium angular motor', 76: 'SPIKE large angular motor'
};

const motor = (port, types) => {
    if (!MOTOR_TYPES.has(types[port])) {
        throw new Error(`Port ${port} is ${SPIKE_USB_NAMES[types[port]] || 'empty/unknown'}, not a motor`);
    }
};

export function compileSpikeUsbLine (source, speeds, types) {
    const line = source.trim();
    if (!line || line.startsWith('#') || /^when flag clicked:?$/i.test(line) || /^device spike$/i.test(line)) return null;
    let match;
    if ((match = /^display text "([^"\\]*)"$/i.exec(line))) return [`hub.display.show(${JSON.stringify(match[1])})`, 0];
    if (/^display clear$/i.test(line)) return ['hub.display.clear()', 0];
    if ((match = /^set motor speed ([A-F]) (\d{1,3})$/i.exec(line))) {
        const port = match[1].toUpperCase();
        const speed = Number(match[2]);
        motor(port, types);
        if (speed > 100) throw new Error('Motor speed must be 0–100');
        speeds[port] = speed;
        return [`print('SPEED ${port} ${speed}')`, 0];
    }
    if ((match = /^stop motor ([A-F])$/i.exec(line))) {
        const port = match[1].toUpperCase(); motor(port, types);
        return [`hub.port.${port}.motor.float()`, 0];
    }
    if ((match = /^start motor ([A-F]) (forward|backward|clockwise|counterclockwise)$/i.exec(line))) {
        const port = match[1].toUpperCase(); motor(port, types);
        const sign = /^(backward|counterclockwise)$/i.test(match[2]) ? -1 : 1;
        return [`hub.port.${port}.motor.pwm(${sign * speeds[port]})`, 0];
    }
    if ((match = /^run motor ([A-F]) (forward|backward|clockwise|counterclockwise) (\d+(?:\.\d+)?) seconds?$/i.exec(line))) {
        const port = match[1].toUpperCase(); motor(port, types);
        const seconds = Number(match[3]);
        if (seconds > 10) throw new Error('One motor run may last at most 10 seconds');
        const sign = /^(backward|counterclockwise)$/i.test(match[2]) ? -1 : 1;
        return [`import time; hub.port.${port}.motor.pwm(${sign * speeds[port]}); ` +
            `time.sleep_ms(${Math.round(seconds * 1000)}); hub.port.${port}.motor.float()`, seconds];
    }
    if ((match = /^wait (\d+(?:\.\d+)?) seconds?$/i.exec(line))) {
        const seconds = Number(match[1]);
        if (seconds > 10) throw new Error('One wait may last at most 10 seconds');
        return [`import time; time.sleep_ms(${Math.round(seconds * 1000)})`, seconds];
    }
    throw new Error(`Unsupported SPIKE USB pseudocode: ${line}`);
}

const LEGO_USB_VENDOR = 0x0694;
const MAX_REPL_REPLY_CHARS = 65_536;

const waitForIo = (operation, deadline, signal, message) => {
    let timer;
    let onAbort;
    const remaining = deadline - Date.now();
    if (signal?.aborted) return Promise.reject(signal.reason);
    if (remaining <= 0) return Promise.reject(new Error(message));
    return Promise.race([
        new Promise((resolve, reject) => {
            timer = setTimeout(() => reject(new Error(message)), remaining);
            onAbort = () => reject(signal.reason);
            signal?.addEventListener('abort', onAbort, {once: true});
        }),
        new Promise(resolve => {
            signal?.throwIfAborted();
            resolve(operation());
        })
    ]).finally(() => {
        clearTimeout(timer);
        signal?.removeEventListener('abort', onAbort);
    });
};

const replyText = (output, code) => {
    const lines = output.slice(0, -4).split(/\r?\n/);
    if (lines[0] === code) lines.shift();
    const text = lines.join('\n').trim();
    if (text.includes('Traceback (most recent call last)')) throw new Error(text);
    return text;
};

export class FriendlyRepl {
    constructor (transport, {signal, timeoutMs = 3000} = {}) {
        this.transport = transport;
        this.buffer = '';
        this.probe = 0;
        this.signal = signal;
        this.timeoutMs = timeoutMs;
        this.reading = null;
        this.writing = null;
    }

    async untilPrompt (timeoutMs = this.timeoutMs, signal = this.signal) {
        const deadline = Date.now() + timeoutMs;
        for (;;) {
            signal?.throwIfAborted();
            const match = /^>>> /m.exec(this.buffer);
            if (match) {
                const end = match.index + match[0].length;
                const result = this.buffer.slice(0, end);
                this.buffer = this.buffer.slice(end);
                return result;
            }
            const chunk = await waitForIo(() => {
                // A timed-out consumer does not start a second read or lose
                // the bytes delivered by the first one.
                if (!this.reading) {
                    const reading = Promise.resolve(this.transport.read());
                    this.reading = reading;
                    reading.catch(() => { if (this.reading === reading) this.reading = null; });
                }
                return this.reading;
            }, deadline, signal, 'SPIKE USB REPL timed out waiting for a reply');
            this.reading = null;
            this.buffer += chunk;
            if (this.buffer.length > MAX_REPL_REPLY_CHARS) {
                this.buffer = '';
                throw new Error('SPIKE USB REPL reply exceeds 64 KiB');
            }
        }
    }

    async write (text, signal) {
        const deadline = Date.now() + this.timeoutMs;
        const message = 'SPIKE USB REPL timed out writing to the hub';
        if (this.writing) await waitForIo(() => this.writing, deadline, signal, message);
        return waitForIo(() => {
            const writing = Promise.resolve(this.transport.write(text));
            this.writing = writing;
            const clear = () => { if (this.writing === writing) this.writing = null; };
            writing.then(clear, clear);
            return writing;
        }, deadline, signal, message);
    }

    async start (signal = this.signal) {
        await this.write('\x03\x02\r\n', signal);
        await this.untilPrompt(this.timeoutMs, signal);
        const marker = `BW_USB_READY_${++this.probe}`;
        const code = `print('${marker}')`;
        await this.write(`${code}\r\n`, signal);
        // Consume any extra prompts before the one containing this probe's
        // reply. Sending the probe again would leave responses for the next command.
        for (let attempt = 0; attempt < 3; attempt++) {
            const output = await this.untilPrompt(this.timeoutMs, signal);
            if (output.split(/\r?\n/).includes(marker)) return;
        }
        throw new Error('SPIKE USB REPL did not synchronize');
    }

    async command (code, delay = 0, signal = this.signal) {
        await this.write(`${code}\r\n`, signal);
        return replyText(await this.untilPrompt(Math.max(this.timeoutMs, delay ? delay * 1000 + 2000 : 0), signal), code);
    }
}

async function openDirect (signal, choosePort) {
    const tauri = await import('./pico-tauri-transport.js');
    signal?.throwIfAborted();
    if (tauri.available()) {
        const ports = await tauri.listPorts(LEGO_USB_VENDOR);
        signal?.throwIfAborted();
        if (!ports.length) throw new Error('No LEGO USB serial hub found on this computer');
        const path = await tauri.selectPort(ports, choosePort);
        signal?.throwIfAborted();
        if (!path) throw new DOMException('No USB hub selected.', 'NotFoundError');
        return tauri.openTransport(path, undefined, {signal, usbVendorId: LEGO_USB_VENDOR});
    }
    if (typeof navigator !== 'undefined' && navigator.serial) {
        const port = await navigator.serial.requestPort({filters: [{usbVendorId: LEGO_USB_VENDOR}]});
        signal?.throwIfAborted();
        const {webSerialTransport} = await import('./pico-repl.js');
        signal?.throwIfAborted();
        await port.open({baudRate: 115200});
        try {
            signal?.throwIfAborted();
            return webSerialTransport(port, {throwOnEof: true});
        } catch (error) {
            await port.close().catch(() => {});
            throw error;
        }
    }
    throw new Error('Direct USB needs the desktop app or a browser with Web Serial');
}

export async function runSpikeUsbDirect (source, {onLine = () => {}, signal, choosePort, timeoutMs} = {}) {
    const transport = await openDirect(signal, choosePort);
    const repl = new FriendlyRepl(transport, {signal, timeoutMs});
    const types = {};
    const driven = new Set();
    let completed = false;
    try {
        signal?.throwIfAborted();
        await repl.start();
        const version = await repl.command("import hub; print('FIRMWARE', hub.__version__)");
        const firmware = /^FIRMWARE ([^\r\n]+)$/m.exec(version)?.[1];
        if (!firmware) throw new Error('This USB port is not a LEGO MicroPython hub');
        for (const port of 'ABCDEF') {
            const answer = await repl.command(`print('PORT ${port}', hub.port.${port}.info().get('type'))`);
            const match = new RegExp(`^PORT ${port} (\\d+|None)$`, 'm').exec(answer);
            if (!match) throw new Error(`The LEGO hub did not report port ${port}`);
            types[port] = match[1] === 'None' ? null : Number(match[1]);
        }
        signal?.throwIfAborted();
        const speeds = Object.fromEntries([... 'ABCDEF'].map(p => [p, 30]));
        const commands = source.split(/\r?\n/).map((line, index) => {
            try { return {line, index: index + 1, command: compileSpikeUsbLine(line, speeds, types)}; }
            catch (error) { throw new Error(`Line ${index + 1}: ${error.message}`); }
        }).filter(item => item.command);
        if (commands.length > 100 || commands.reduce((total, item) => total + item.command[1], 0) > 60) {
            throw new Error('SPIKE USB runs are limited to 100 commands and 60 seconds');
        }
        for (const {line, index, command} of commands) {
            signal?.throwIfAborted();
            const motorAction = /^(start|run|stop) motor ([A-F])\b/i.exec(line.trim());
            const action = motorAction?.[1].toLowerCase();
            const port = motorAction?.[2].toUpperCase();
            if (action === 'start' || action === 'run') driven.add(port);
            await repl.command(...command);
            signal?.throwIfAborted();
            if (action === 'stop' || action === 'run') driven.delete(port);
            onLine(`${index}: ${line.trim()}`);
        }
        completed = true;
        return {firmware, ports: types, lines: commands.map(c => c.line.trim())};
    } finally {
        let cleanupError;
        if (!completed && driven.size) {
            await repl.start(null).catch(error => { cleanupError = error; });
        }
        for (const port of driven) {
            await repl.command(`hub.port.${port}.motor.float()`, 0, null)
                .catch(error => { cleanupError ||= error; });
        }
        await waitForIo(() => transport.close(), Date.now() + repl.timeoutMs, null, 'SPIKE USB port did not close')
            .catch(error => { cleanupError ||= error; });
        if (completed && cleanupError) throw cleanupError;
    }
}

// Same bound as the desktop app's native request (spike_usb.rs): a run may take
// up to 60 s on the hub, so an unanswered bridge fails instead of staying busy.
export const SPIKE_USB_BRIDGE_TIMEOUT_MS = 120000;

const bridgeResult = result => {
    if (typeof result?.error === 'string' && result.error) throw new Error(result.error);
    if (typeof result?.firmware !== 'string' || !result.firmware.trim() ||
        !result.ports || typeof result.ports !== 'object' || Array.isArray(result.ports) ||
        !Array.isArray(result.lines) || result.lines.some(line => typeof line !== 'string')) {
        throw new Error('USB bridge returned an invalid run reply');
    }
    return result;
};

export async function runSpikeUsbBridge (source, url, token, {timeoutMs = SPIKE_USB_BRIDGE_TIMEOUT_MS, signal} = {}) {
    signal?.throwIfAborted();
    let endpoint;
    try {
        const base = new URL(url);
        if (/^https?:$/.test(base.protocol)) endpoint = new URL('/run', base).href;
    } catch { /* Report the same validation message for invalid addresses. */ }
    if (!endpoint) throw new Error('Enter a full bridge URL, for example http://mac.local:8765');
    if (new TextEncoder().encode(source).length > 65_536) throw new Error('SPIKE USB program exceeds 64 KiB');
    if (typeof window !== 'undefined' && typeof window.__TAURI__?.core?.invoke === 'function') {
        const result = await window.__TAURI__.core.invoke('spike_usb_bridge_run', {url, token, source});
        signal?.throwIfAborted();
        return bridgeResult(result);
    }
    const controller = new AbortController();
    try {
        const {ok, status, text} = await waitForIo(async () => {
            const response = await fetch(endpoint, {
                method: 'POST', headers: {'Content-Type': 'application/json', 'X-Brickwright-Token': token},
                body: JSON.stringify({source}), signal: controller.signal
            });
            return {ok: response.ok, status: response.status, text: await response.text()};
        }, Date.now() + timeoutMs, signal, `USB bridge did not answer within ${Math.round(timeoutMs / 1000)} s`);
        let result;
        try {
            result = JSON.parse(text);
        } catch {
            throw new Error(`USB bridge returned ${status} without a JSON reply`);
        }
        if (!ok) {
            const message = typeof result?.error === 'string' && result.error;
            throw new Error(message || `USB bridge returned ${status}`);
        }
        return bridgeResult(result);
    } catch (error) {
        controller.abort(error);
        throw error;
    }
}
