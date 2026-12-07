// SPDX-License-Identifier: BSD-3-Clause
import {kim1T} from './kim1-l10n.js';
export async function createKim1Tty ({locale = 'en', setup, boot, bootPrompt, commandPrompt, startup = [], startupPrompt, exportFiles, exportImage,
    textExport, captureImage = machine => machine.corshamDisk.exportFiles(), encodeInput = line => line + '\r',
    maxInputLength = 126, title, inputLabel, help}) {
    const {createKim1Machine, controlKim1Machine, stepKim1Machine} =
        await import(/* webpackChunkName: "bw-kim1-tty" */ 'bw-board/kim1-machine.js');
    const machine = createKim1Machine('; KIM-1 expanded RAM\n0200: EA');
    const control = (verb, value) => {
        if (!controlKim1Machine(machine, verb, value)) throw new Error(kim1T(locale, 'ttyRejected', {verb}));
    };
    control('useBrickwrightRom');
    setup(control, machine);
    control('setTty', {enabled: true, baud: 300});

    const listeners = new Set();
    let shown = '';
    let lastTranscript = '';
    let phase = 'monitor';
    let begin = '';
    let lastActivity = 0;
    let pendingLine = null;
    let pendingExport = null;
    let pendingStartup = null;
    let nextStartup = 0;
    let awaitingStartup = false;
    let remaining = 24_000_000;
    let timer = null;
    let closed = false;
    const isOpen = () => !closed;
    const publish = text => {
        if (shown === text) return;
        shown = text;
        for (const listener of listeners) listener(text);
    };
    const schedule = () => { if (!closed) timer = setTimeout(pump, 0); };
    const beginCommand = (line, previous = lastTranscript) => {
        control('sendTty', encodeInput(line, previous));
        begin = previous;
        lastActivity = machine.cpu.cycles;
        remaining = 80_000_000;
        phase = 'command';
    };
    const atCommandPrompt = transcript => {
        if (transcript === begin) return false;
        if (pendingExport) return !machine.frontPanel.incoming.length && textExport.ready.test(transcript);
        if (awaitingStartup && startupPrompt) {
            return !machine.frontPanel.incoming.length && startupPrompt.test(transcript);
        }
        if (typeof commandPrompt !== 'function') return commandPrompt.test(transcript);
        const output = transcript.startsWith(begin) ? transcript.slice(begin.length) : transcript;
        return !machine.frontPanel.incoming.length && commandPrompt(output);
    };
    function pump () {
        timer = null;
        try {
            const until = machine.cpu.cycles + Math.min(remaining, 100_000);
            while (machine.cpu.cycles < until && machine.running && !machine.error) {
                const elapsed = stepKim1Machine(machine);
                if (elapsed <= 0) break;
                remaining -= elapsed;
            }
            const transcript = machine.ttyOutput.replace(/[^\x20-\x7e\r\n\t\b]/g, '');
            if (transcript !== lastTranscript) lastActivity = machine.cpu.cycles;
            lastTranscript = transcript;
            if (machine.error || !machine.running || remaining <= 0) {
                throw new Error(machine.error || kim1T(locale, 'ttyBudget'));
            }
            if (phase === 'monitor' && /KIM>/.test(transcript)) {
                control('sendTty', boot);
                phase = 'boot';
            } else if (phase === 'boot' && bootPrompt.test(transcript)) {
                phase = 'ready';
            } else if (phase === 'command' &&
                (commandPrompt || pendingExport || (awaitingStartup && startupPrompt) ? atCommandPrompt(transcript) :
                    !machine.frontPanel.incoming.length && machine.cpu.cycles - lastActivity > 700_000)) {
                phase = 'ready';
            }
            if (phase === 'ready' && pendingExport) {
                const {resolve} = pendingExport;
                pendingExport = null;
                resolve(transcript);
            }
            if (phase === 'ready' && awaitingStartup) {
                awaitingStartup = false;
                const {check} = startup[nextStartup - 1];
                const response = transcript.startsWith(begin) ? transcript.slice(begin.length) : transcript;
                const failure = check(response);
                if (failure) {
                    nextStartup = startup.length;
                    pendingStartup?.reject(new Error(failure));
                    pendingStartup = null;
                    publish(transcript + '\n' + failure + '\n');
                    return;
                }
            }
            if (phase === 'ready' && nextStartup < startup.length) {
                beginCommand(startup[nextStartup++].line, transcript);
                awaitingStartup = true;
            }
            if (phase === 'ready' && pendingLine !== null) {
                const line = pendingLine;
                pendingLine = null;
                beginCommand(line);
            }
            if (phase === 'ready') {
                pendingStartup?.resolve();
                pendingStartup = null;
            } else schedule();
            publish(transcript);
        } catch (error) {
            phase = 'error';
            pendingStartup?.reject(error);
            pendingStartup = null;
            pendingExport?.reject(error);
            pendingExport = null;
            publish(shown + '\n' + error.message);
        }
    }
    async function exportText () {
        if (closed || phase !== 'ready' || !textExport.ready.test(lastTranscript)) {
            throw new Error(textExport.notReady);
        }
        beginCommand(textExport.command);
        const transcript = await new Promise((resolve, reject) => {
            pendingExport = {resolve, reject};
            schedule();
        });
        if (isOpen()) return textExport.save(transcript, isOpen);
    }
    function dispose () {
        closed = true;
        const error = new DOMException('The terminal closed', 'AbortError');
        pendingStartup?.reject(error);
        pendingStartup = null;
        pendingExport?.reject(error);
        pendingExport = null;
        clearTimeout(timer);
        timer = null;
        listeners.clear();
    }
    function start () {
        if (!closed && timer === null && phase === 'monitor') schedule();
    }
    return {
        title, inputLabel, help, focusOnOpen: true,
        exportFileName: textExport?.label,
        exportFiles: textExport ? exportText : exportFiles && (() => {
            if (isOpen()) return exportFiles(machine.corshamDisk.exportFiles(), isOpen);
        }),
        exportImage: exportImage && (() => {
            if (isOpen()) return exportImage(captureImage(machine, phase === 'ready'), isOpen);
        }),
        start,
        async prepare (signal) {
            signal?.throwIfAborted();
            if (closed || phase !== 'monitor' || timer !== null) throw new Error(kim1T(locale, 'ttyBudget'));
            signal?.addEventListener('abort', dispose, {once: true});
            try {
                await new Promise((resolve, reject) => {
                    pendingStartup = {resolve, reject};
                    start();
                });
            } finally {
                signal?.removeEventListener('abort', dispose);
            }
        },
        subscribe (listener) {
            listeners.add(listener);
            listener(shown);
            return () => listeners.delete(listener);
        },
        send (line) {
            if (closed || typeof line !== 'string' || line.length > maxInputLength || !/^[\x20-\x7e]*$/.test(line)) return false;
            if (pendingExport) return false;
            if (!commandPrompt && phase === 'command' && pendingLine === null) {
                pendingLine = line;
                return true;
            }
            if (phase !== 'ready') return false;
            beginCommand(line);
            schedule();
            return true;
        },
        dispose
    };
}
