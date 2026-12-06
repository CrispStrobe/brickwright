// SPDX-License-Identifier: BSD-3-Clause
import {createCodeExecutionSession} from '../code-execution-session.js';

const loadP5 = async signal => {
    const assetPath = process.env.BW_PASCAL_P5_PATH;
    if (!assetPath) throw new Error('This build does not include the Pascal-P5 runtime.');
    const imagesURL = new URL(assetPath, globalThis.document?.baseURI || globalThis.location?.href);
    const {createP5Runner} = await import(/* webpackIgnore: true */ new URL('worker.mjs', imagesURL).href);
    return createP5Runner({imagesURL, ackURL: new URL('ack/', imagesURL), signal});
};

const diagnostic = result => {
    const location = [result.filename, result.line].filter(Boolean).join(':');
    const text = result.diagnostics || result.status;
    if (text.startsWith(location + ':')) return text;
    const lines = text.split('\n');
    if (result.status === 'runtime-error') {
        const runtime = result.runtimeDiagnostic || lines.filter(line => /^\*\*\* Runtime error(?: \[\d+\])?: /.test(line)).pop();
        return location + ': ' + (runtime || text).trim();
    }
    const marker = /^\s*\d+ +\*{4} +\^(\d+)/m.exec(text);
    const detail = marker && lines.find(line => line.trimStart().startsWith(marker[1] + '  '));
    return location + ': ' + (detail || text).trim();
};

// ACK creates and terminates a real module worker for each phase. Forward its
// results to the Code session, whose Stop/timeout also aborts asset loading and
// the active worker. P5's standard input is an empty text file in this profile.
export const createP5CodeSession = ({code, onOutput, loadRunner = loadP5}) => createCodeExecutionSession({
    code, onOutput, timeoutMs: 60000, workerSource: 'pascal-p5',
    createWorker: () => {
        const abort = new AbortController();
        const worker = {
            terminate: () => abort.abort(),
            async postMessage ({runId, code: source, maxOutputChars}) {
                const send = (type, text) => {
                    if (!abort.signal.aborted) worker.onmessage?.({data: {runId, type, text}});
                };
                try {
                    const run = await loadRunner(abort.signal);
                    if (abort.signal.aborted) return;
                    let delivered = 0;
                    const onStdout = text => {
                        delivered += text.length;
                        send('out', text);
                    };
                    const result = await run(source, {signal: abort.signal, maxOutputChars, onStdout});
                    if (result.status === 'ok') {
                        if (delivered < result.stdout.length) send('out', result.stdout.slice(delivered));
                        send('done');
                    } else {
                        send('error', diagnostic(result));
                    }
                } catch (error) {
                    if (error.code === 'OUTPUT_LIMIT') send('output-limit');
                    else send('error', error.message || String(error));
                }
            }
        };
        return {worker};
    }
});
