// SPDX-License-Identifier: BSD-3-Clause
import {kim1T} from './kim1-l10n.js';

function matchesPrompt (pattern, text) {
    return (pattern.global || pattern.sticky ? new RegExp(pattern.source, pattern.flags) : pattern).test(text);
}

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
    let exporting = false;
    let nextStartup = 0;
    let awaitingStartup = false;
    let remaining = 24_000_000;
    let timer = null;
    let closed = false;
    const isOpen = () => !closed;
    const publish = text => {
        if (shown === text) return;
        shown = text;
        for (const listener of [...listeners]) {
            if (!listeners.has(listener)) continue;
            try {
                listener(text);
            } catch (error) {
                listeners.delete(listener);
                console.error('KIM-1 terminal subscriber failed', error);
            }
        }
    };
    const schedule = () => { if (isOpen() && timer === null) timer = setTimeout(pump, 0); };
    const beginCommand = (line, previous = lastTranscript) => {
        control('sendTty', encodeInput(line, previous));
        begin = previous;
        lastActivity = machine.cpu.cycles;
        remaining = 80_000_000;
        phase = 'command';
    };
    const newOutput = transcript => transcript.startsWith(begin) ? transcript.slice(begin.length) : transcript;
    const atCommandPrompt = transcript => {
        if (machine.frontPanel.incoming.length || transcript === begin) return false;
        if (pendingExport) return matchesPrompt(textExport.ready, transcript);
        if (awaitingStartup && startupPrompt) return matchesPrompt(startupPrompt, transcript);
        const output = newOutput(transcript);
        return typeof commandPrompt === 'function' ? commandPrompt(output) : matchesPrompt(commandPrompt, output);
    };
    function submitManual (line) {
        try {
            beginCommand(line);
        } catch (error) {
            publish(lastTranscript + '\n' + error.message);
            return false;
        }
        schedule();
        return true;
    }
    function failSession (error) {
        phase = 'error';
        pendingLine = null;
        pendingStartup?.reject(error);
        pendingStartup = null;
        pendingExport?.reject(error);
        pendingExport = null;
        publish(lastTranscript + '\n' + error.message);
    }
    function pump () {
        timer = null;
        if (!isOpen()) return;
        try {
            let stalled = false;
            const until = machine.cpu.cycles + Math.min(remaining, 100_000);
            while (isOpen() && machine.cpu.cycles < until && machine.running && !machine.error) {
                const before = machine.cpu.cycles;
                const elapsed = stepKim1Machine(machine);
                if (elapsed <= 0 || machine.cpu.cycles <= before) {
                    stalled = true;
                    break;
                }
                remaining -= elapsed;
            }
            if (!isOpen()) return;
            const transcript = machine.ttyOutput.replace(/[^\x20-\x7e\r\n\t\b]/g, '');
            if (transcript !== lastTranscript) lastActivity = machine.cpu.cycles;
            lastTranscript = transcript;
            if (machine.error || !machine.running || stalled) {
                throw new Error(machine.error || kim1T(locale, stalled ? 'ttyStalled' : 'ttyBudget'));
            }
            const inputDrained = !machine.frontPanel.incoming.length;
            if (phase === 'monitor' && inputDrained && /(?:^|[\r\n])KIM>[ \t]*$/.test(transcript)) {
                control('sendTty', boot);
                begin = transcript;
                phase = 'boot';
            } else if (phase === 'boot' && inputDrained && transcript !== begin && matchesPrompt(bootPrompt, transcript)) {
                phase = 'ready';
            } else if (phase === 'command' &&
                (commandPrompt || pendingExport || (awaitingStartup && startupPrompt) ? atCommandPrompt(transcript) :
                    inputDrained && machine.cpu.cycles - lastActivity > 700_000)) {
                phase = 'ready';
            }
            if (remaining <= 0 && phase !== 'ready') throw new Error(kim1T(locale, 'ttyBudget'));
            if (phase === 'ready' && pendingExport) {
                const {resolve} = pendingExport;
                pendingExport = null;
                resolve(transcript);
            }
            if (phase === 'ready' && awaitingStartup) {
                awaitingStartup = false;
                const {check} = startup[nextStartup - 1];
                const failure = check(newOutput(transcript));
                if (!isOpen()) return;
                if (failure) {
                    // A checked command returned to the guest prompt. Report the failed
                    // startup to Code and leave that prompt available in Controller.
                    nextStartup = startup.length;
                    pendingLine = null;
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
                if (!submitManual(line)) return;
            }
            if (phase === 'ready') {
                pendingStartup?.resolve();
                pendingStartup = null;
            } else schedule();
            publish(transcript);
        } catch (error) {
            if (isOpen()) failSession(error);
        }
    }
    async function runExport (save) {
        if (exporting) throw new Error(textExport?.notReady || kim1T(locale, 'ttyExportBusy'));
        exporting = true;
        try {
            return await save();
        } finally {
            exporting = false;
        }
    }
    async function exportText () {
        if (closed || phase !== 'ready' || !matchesPrompt(textExport.ready, lastTranscript)) {
            throw new Error(textExport.notReady);
        }
        beginCommand(textExport.command);
        const transcript = await new Promise((resolve, reject) => {
            pendingExport = {resolve, reject};
            schedule();
        });
        if (isOpen()) return textExport.save(transcript, isOpen);
    }
    const closedReason = () => new DOMException(kim1T(locale, 'ttyClosed'), 'AbortError');
    function close (error) {
        if (closed) return;
        closed = true;
        pendingLine = null;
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
        exportFiles: textExport ? () => runExport(exportText) : exportFiles && (() => {
            if (isOpen()) return runExport(() => exportFiles(machine.corshamDisk.exportFiles(), isOpen));
        }),
        exportImage: exportImage && (() => {
            if (isOpen()) return runExport(() => exportImage(captureImage(machine, phase === 'ready'), isOpen));
        }),
        start,
        async prepare (signal) {
            signal?.throwIfAborted();
            if (closed) throw closedReason();
            if (phase !== 'monitor' || timer !== null) throw new Error(kim1T(locale, 'ttyBudget'));
            const abort = () => close(signal.reason);
            signal?.addEventListener('abort', abort, {once: true});
            try {
                await new Promise((resolve, reject) => {
                    pendingStartup = {resolve, reject};
                    start();
                });
            } finally {
                signal?.removeEventListener('abort', abort);
            }
        },
        subscribe (listener) {
            if (closed) return () => {};
            listeners.add(listener);
            try {
                listener(shown);
            } catch (error) {
                listeners.delete(listener);
                throw error;
            }
            return () => listeners.delete(listener);
        },
        send (line) {
            if (closed || typeof line !== 'string' || line.length > maxInputLength || !/^[\x20-\x7e]*$/.test(line)) return false;
            if (pendingExport || awaitingStartup) return false;
            if (!commandPrompt && phase === 'command' && pendingLine === null) {
                pendingLine = line;
                return true;
            }
            if (phase !== 'ready') return false;
            return submitManual(line);
        },
        dispose () { close(closedReason()); }
    };
}
