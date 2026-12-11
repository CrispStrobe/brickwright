// SPDX-License-Identifier: BSD-3-Clause
import {makeT} from '../bw-i18n.js';
import {PDP11_IMAGE_BYTES, PDP11_LABEL} from '../bw-lang/ack-pdp11.js';
import {saveDiskImage} from './disk-image-download.js';

const t = makeT({
    en: {
        help: 'Try ls, pwd, or echo 42 > /answer. Each line boots UNIX V7 from the current disk. Files survive between commands. Run cd and the command on the same line. Press Esc in the input to cancel. Save image to reopen this disk from Machines.',
        input: 'UNIX V7 command', invalid: 'Enter one command of up to 128 ASCII characters.',
        busy: 'Wait for the current command to finish.', cancelled: 'Command cancelled.', running: 'Running on the PDP-11…',
        timeout: 'The UNIX V7 command did not finish in time.', failure: 'The PDP-11 worker failed.',
        response: 'The PDP-11 worker returned an invalid response.', status: 'Exit status {code}'
    },
    de: {
        help: 'Probiere ls, pwd oder echo 42 > /answer. Jede Zeile startet UNIX V7 vom aktuellen Abbild. Dateien bleiben erhalten. Gib cd und den Befehl in derselben Zeile ein. Mit Esc im Eingabefeld brichst du einen Befehl ab. Gespeicherte Abbilder lassen sich unter Maschinen erneut öffnen.',
        input: 'UNIX-V7-Befehl', invalid: 'Gib einen Befehl mit höchstens 128 ASCII-Zeichen ein.',
        busy: 'Warte, bis der laufende Befehl fertig ist.', cancelled: 'Befehl abgebrochen.', running: 'Läuft auf dem PDP-11…',
        timeout: 'Der UNIX-V7-Befehl hat das Zeitlimit überschritten.', failure: 'Der PDP-11-Worker ist fehlgeschlagen.',
        response: 'Der PDP-11-Worker hat eine ungültige Antwort geliefert.', status: 'Exit-Status {code}'
    }
});

export function runPdp11Command (disk, command, {signal, locale, timeoutMs = 120000} = {}) {
    return new Promise((resolve, reject) => {
        signal?.throwIfAborted();
        const worker = new Worker(new URL('static/pdp11/command-worker.mjs', document.baseURI), {type: 'module'});
        let settled = false;
        const finish = (settle, value) => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
            worker.terminate();
            settle(value);
        };
        const fail = reason => finish(reject, reason);
        const invalid = () => fail(new Error(t(locale, 'response')));
        const abort = () => fail(signal.reason);
        const timer = setTimeout(() => fail(new Error(t(locale, 'timeout'))), timeoutMs);
        signal?.addEventListener('abort', abort, {once: true});
        worker.onerror = event => fail(new Error(event.message || t(locale, 'failure')));
        worker.onmessageerror = invalid;
        worker.onmessage = ({data}) => {
            if (typeof data?.error === 'string') {
                fail(new Error(data.error));
                return;
            }
            const result = data?.result;
            if (typeof result?.stdout !== 'string' || !Number.isInteger(result.exitCode) ||
                result.exitCode < 0 || result.exitCode > 255 || !(result.disk instanceof Uint8Array) ||
                result.disk.byteLength !== PDP11_IMAGE_BYTES) {
                invalid();
                return;
            }
            finish(resolve, result);
        };
        try {
            const image = disk.slice();
            worker.postMessage({disk: image, command}, [image.buffer]);
        } catch (error) {
            fail(error);
        }
    });
}

const transcriptLimit = 64 * 1024;

export function createPdp11Terminal (image, {locale, run = runPdp11Command} = {}) {
    if (!(image instanceof Uint8Array) || image.byteLength !== PDP11_IMAGE_BYTES) {
        throw new Error('Expected a 10 MiB RL02 image.');
    }
    const listeners = new Set();
    let disk = image.slice();
    let request = null;
    let disposed = false;
    let started = false;
    let transcript = '# ';
    const publish = text => {
        transcript = text.slice(-transcriptLimit);
        for (const listener of [...listeners]) {
            if (!listeners.has(listener)) continue;
            try {
                listener(transcript);
            } catch (error) {
                listeners.delete(listener);
                console.error('PDP-11 console subscriber failed', error);
            }
        }
    };

    return {
        title: PDP11_LABEL,
        inputLabel: t(locale, 'input'),
        help: t(locale, 'help'),
        focusOnOpen: true,
        start () {
            if (started || disposed) return;
            started = true;
            this.send('ls');
        },
        subscribe (callback) {
            if (disposed) return () => {};
            listeners.add(callback);
            callback(transcript);
            return () => listeners.delete(callback);
        },
        send (command) {
            if (disposed || request) return false;
            if (typeof command !== 'string' || !command.trim()) return false;
            if (command.length > 128 || /[^\x20-\x7e]/.test(command)) {
                publish(transcript + '\n' + t(locale, 'invalid') + '\n# ');
                return false;
            }
            const owner = new AbortController();
            const entered = transcript + command + '\n';
            request = {owner, entered};
            publish(entered + t(locale, 'running') + '\n');
            (async () => {
                let text;
                try {
                    const result = await run(disk, command, {signal: owner.signal, locale});
                    if (request?.owner !== owner) return;
                    disk = result.disk;
                    text = result.stdout + (result.exitCode ? t(locale, 'status', {code: result.exitCode}) + '\n' : '');
                } catch (error) {
                    if (request?.owner !== owner) return;
                    text = (error?.message || t(locale, 'failure')) + '\n';
                }
                request = null;
                publish(entered + text + '# ');
            })();
            return true;
        },
        interrupt () {
            if (!request) return false;
            const {owner, entered} = request;
            request = null;
            owner.abort();
            publish(entered + t(locale, 'cancelled') + '\n# ');
            return true;
        },
        exportImage (isCurrent = () => true) {
            if (disposed || !isCurrent()) return;
            if (request) throw new Error(t(locale, 'busy'));
            return saveDiskImage('unix-v7-rl02.dsk', disk, () => !disposed && isCurrent());
        },
        dispose () {
            disposed = true;
            request?.owner.abort();
            request = null;
            listeners.clear();
        }
    };
}
