// SPDX-License-Identifier: BSD-3-Clause
// pcom and pint each execute in their own disposable full ACK EM Wasm worker.
const receiptHash = 'c7ec4a84778720fa2ce0b60d6a3ca2be39d3fabb578b0db9dfb301d9a203c910';
const manifestHash = '8d7d6d85248aabce3f09459a83b9760f589b1c51122d2d69ffe512b111026ee4';
const sourceName = 'main.pas';
const encoder = new TextEncoder();
const runHeader = 'P5 Pascal interpreter vs. 1.4\n\nAssembling/loading program\nRunning program\n\n';
const runFooter = '\nprogram complete\n';

// A P5 output char is one byte. UTF-8 and the browser's Windows-1252
// implementation of "latin1" would both change some guest characters.
function byteText (bytes) {
    return Array.from(bytes, byte => String.fromCharCode(byte)).join('');
}

// pint shares one byte stream between program output and its own framing. A
// possible suffix belongs to the guest as soon as a later byte rules out a
// trailer. Only the exit status can distinguish a literal, complete trailer.
export function createP5OutputStream (onStdout) {
    const fault = '\n*** Runtime error';
    let header = 0;
    let pending = '';
    let delivered = 0;
    let suspended = false;
    const emit = text => {
        if (text) {
            delivered += text.length;
            onStdout(text);
        }
    };
    return {
        write (bytes) {
            if (suspended) return;
            let chunk = byteText(bytes);
            if (header < runHeader.length) {
                const count = Math.min(chunk.length, runHeader.length - header);
                if (chunk.slice(0, count) !== runHeader.slice(header, header + count)) {
                    suspended = true;
                    return;
                }
                header += count;
                chunk = chunk.slice(count);
            }
            const text = pending + chunk;
            // errori writes a fixed-width diagnostic to stdout, then halts.
            // A postmortem dump can follow that line. Keep a possible genuine
            // diagnostic for the return path, which has the interpreter status.
            const faultLine = /\n\*\*\* Runtime error(?: \[\d+\])?: [^\n]{25}\n/g;
            const dumpHeader = '\npc = ###### op = ## sp = ###### mp = ###### np = ###### cp = ######\n';
            for (const match of text.matchAll(faultLine)) {
                const after = text.slice(match.index + match[0].length);
                const prefix = after.slice(0, dumpHeader.length);
                const matches = [...prefix].every((char, index) =>
                    dumpHeader[index] === '#' ? /[0-9A-F]/.test(char) : char === dumpHeader[index]);
                if (matches) {
                    emit(text.slice(0, match.index));
                    suspended = prefix.length === dumpHeader.length;
                    pending = suspended ? '' : text.slice(match.index);
                    return;
                }
            }
            const faultAt = text.lastIndexOf(fault);
            if (faultAt !== -1) {
                const tail = text.slice(faultAt + fault.length);
                if (tail.length <= 42 && !tail.includes('\n')) {
                    emit(text.slice(0, faultAt));
                    pending = text.slice(faultAt);
                    return;
                }
            }
            let keep = Math.min(text.length, Math.max(runFooter.length, fault.length));
            while (keep && ![runFooter, fault].some(marker => marker.startsWith(text.slice(-keep)))) keep--;
            emit(text.slice(0, text.length - keep));
            pending = text.slice(text.length - keep);
        },
        finish (guestText) {
            // Released ACK versions buffer stdout. They never call write().
            // The same final transcript also resolves any held guest lookalike.
            emit(guestText.slice(delivered));
        }
    };
}

async function load (base, name, expectedHash, expectedBytes, signal) {
    const response = await fetch(new URL(name, base), {signal});
    if (!response.ok) throw new Error(`Cannot load ${name} (HTTP ${response.status})`);
    const bytes = new Uint8Array(await response.arrayBuffer());
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    const hex = Array.from(hash, byte => byte.toString(16).padStart(2, '0')).join('');
    if (hex !== expectedHash || (expectedBytes !== undefined && expectedBytes !== bytes.length)) {
        throw new Error(`Package integrity check failed: ${name}`);
    }
    return bytes;
}

function asciiError (text, filename) {
    const index = text.search(/[^\x00-\x7f]/);
    if (index === -1) return null;
    const line = text.slice(0, index).split(/\r\n?|\n/).length;
    const point = text.codePointAt(index).toString(16).toUpperCase().padStart(4, '0');
    return {filename, line, diagnostics: `${filename}:${line}: P5 text input requires ASCII (U+${point})`};
}

export async function createP5Runner ({ackURL, imagesURL, signal: loadSignal}) {
    const [receiptBytes] = await Promise.all([
        load(imagesURL, 'build.json', receiptHash, undefined, loadSignal),
        load(ackURL, 'manifest.json', manifestHash, undefined, loadSignal)
    ]);
    const receipt = JSON.parse(new TextDecoder().decode(receiptBytes));
    const [compiler, interpreter] = await Promise.all(['pcom.em', 'pint.em'].map(name =>
        load(imagesURL, name, receipt.images[name].sha256, receipt.images[name].bytes, loadSignal)));
    const {createEmRunner} = await import(new URL('em.mjs', ackURL).href);

    return async function run (source, {stdin = '', signal, onProgress, timeoutMs, maxOutputChars, onStdout} = {}) {
        if (typeof source !== 'string' || typeof stdin !== 'string') throw new TypeError('Expected text for source and stdin');
        if (onStdout != null && typeof onStdout !== 'function') throw new TypeError('onStdout must be a function');
        const unsupportedSource = asciiError(source, sourceName);
        if (unsupportedSource) return {status: 'compile-error', ...unsupportedSource};
        const unsupportedInput = asciiError(stdin, 'stdin');
        if (unsupportedInput) return {status: 'input-error', ...unsupportedInput};
        // pcom reads a line-oriented text file. Its scanner drops the terminal dot at EOF
        // on an unterminated last line. Normalize only this private compiler input.
        const lines = source.replace(/\r\n?/g, '\n');
        const file = encoder.encode(lines.endsWith('\n') ? lines : lines + '\n');
        const em = createEmRunner({baseURL: ackURL});
        const options = phase => ({
            signal, timeoutMs,
            onProgress: event => onProgress?.({phase, ...event})
        });
        try {
            const compile = await em.run({
                artifact: compiler, files: {[sourceName]: file}, args: [sourceName, 'program.p5']
            }, options('compile'));
            const listing = byteText(compile.stdout);
            const errorCount = /^Errors in program: (\d+)$/m.exec(listing);
            if (compile.exitCode !== 0 || !errorCount || Number(errorCount[1]) !== 0) {
                const marked = /^\s*(\d+) +\*{4} +\^/m.exec(listing);
                return {status: 'compile-error', filename: sourceName, line: marked ? Number(marked[1]) : null,
                    listing, diagnostics: listing + byteText(compile.stderr)};
            }
            const code = compile.files['program.p5'];
            if (!code?.length) throw new Error('P5 compiler returned an empty instruction file');
            const stream = onStdout && createP5OutputStream(onStdout);
            const executeOptions = options('execute');
            if (stream) executeOptions.onStdout = stream.write;
            const execute = await em.run({
                artifact: interpreter, files: {'program.p5': code}, args: ['program.p5', 'aux'],
                stdin: encoder.encode(stdin),
                maxOutputBytes: maxOutputChars === undefined ? undefined : maxOutputChars + runHeader.length + runFooter.length
            }, executeOptions);
            const transcript = byteText(execute.stdout);
            if (execute.exitCode !== 0 || !transcript.startsWith(runHeader) || !transcript.endsWith(runFooter)) {
                const marked = /^\*\*\* Runtime error(?: \[(\d+)\])?: [^\n]*$/gm;
                const last = [...transcript.matchAll(marked)].at(-1);
                const line = last?.[1];
                if (last && transcript.startsWith(runHeader)) {
                    stream?.finish(transcript.slice(runHeader.length, Math.max(runHeader.length, last.index - 1)));
                }
                return {status: 'runtime-error', filename: sourceName, line: line ? Number(line) : null,
                    listing, runtimeDiagnostic: last?.[0], diagnostics: transcript + byteText(execute.stderr)};
            }
            const stdoutBytes = execute.stdout.slice(runHeader.length, -runFooter.length);
            const stdout = transcript.slice(runHeader.length, -runFooter.length);
            stream?.finish(stdout);
            return {status: 'ok', listing, pcode: code, stdoutBytes, stdout};
        } finally {
            em.dispose();
        }
    };
}
