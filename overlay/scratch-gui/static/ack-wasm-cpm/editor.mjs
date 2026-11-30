/* Standalone package editor; source and compiled artifacts stay in memory. */
import {createCompiler} from './ack.mjs';
import {createCpmRunner} from './cpm.mjs';
import {getOfflineCompilerStatus, installOfflineCompiler} from './offline.mjs';

const packageURL = new URL('./', import.meta.url);
let compiler = createCompiler({baseURL: packageURL});
let runner = createCpmRunner({baseURL: packageURL});
const app = document.querySelector('#app');
const form = document.querySelector('#compiler-form');
const language = document.querySelector('#language');
const filename = document.querySelector('#filename');
const source = document.querySelector('#source');
const compile = document.querySelector('#compile');
const run = document.querySelector('#run');
const cancel = document.querySelector('#cancel');
const download = document.querySelector('#download');
const status = document.querySelector('#status');
const progress = document.querySelector('#progress');
const diagnostics = document.querySelector('#diagnostics');
const programConsole = document.querySelector('#console');
const stdin = document.querySelector('#stdin');
const runStatus = document.querySelector('#run-status');
const stdout = document.querySelector('#stdout');
const stderr = document.querySelector('#stderr');
const offlineSave = document.querySelector('#offline-save');
const offlineStatus = document.querySelector('#offline-status');
const names = {c: 'C', pascal: 'Pascal', modula2: 'Modula-2', basic: 'ACK BASIC'};
const examples = {
    c: ['main.c', '#include <stdio.h>\nint main(void) { puts("ACK wasm C/CPM"); return 0; }\n'],
    pascal: ['main.p', "program hello(output);\nbegin writeln('ACK wasm Pascal/CPM') end.\n"],
    modula2: ['main.mod', 'MODULE hello;\nFROM InOut IMPORT WriteString, WriteLn;\nBEGIN\n  WriteString("ACK wasm Modula-2/CPM"); WriteLn\nEND hello.\n'],
    basic: ['main.bas', '10 PRINT "ACK wasm BASIC/CPM"\n20 END\n'],
};
let active = null;
let artifactURL = null;
let artifact = null;
let savingOffline = false;
let offlineSupported = true;

function clearRun() {
    app.dataset.runPhase = 'idle';
    delete app.dataset.runErrorCode;
    delete app.dataset.runExitCode;
    delete app.dataset.runSteps;
    stdout.textContent = '';
    stderr.textContent = '';
    runStatus.textContent = artifact ? 'Ready to run the compiled program.' : 'Compile a program to enable Run.';
    programConsole.setAttribute('aria-busy', 'false');
}

function clearArtifact() {
    if (artifactURL) URL.revokeObjectURL(artifactURL);
    artifactURL = null;
    artifact = null;
    run.disabled = true;
    download.hidden = true;
    download.removeAttribute('href');
    delete app.dataset.resultLanguage;
    delete app.dataset.resultBytes;
    clearRun();
}

function busy(value) {
    for (const input of [language, filename, source]) input.disabled = value;
    compile.disabled = value || savingOffline;
    run.disabled = value || savingOffline || !artifact;
    stdin.disabled = value || savingOffline;
    cancel.disabled = !value;
    offlineSave.disabled = value || savingOffline || !offlineSupported;
    form.setAttribute('aria-busy', String(value));
}

function edited() {
    clearArtifact();
    app.dataset.phase = 'idle';
    delete app.dataset.errorCode;
    diagnostics.textContent = '';
    progress.textContent = '';
    status.textContent = 'Ready to compile.';
}

language.addEventListener('change', () => {
    [filename.value, source.value] = examples[language.value];
    edited();
});
filename.addEventListener('input', edited);
source.addEventListener('input', edited);
stdin.addEventListener('input', clearRun);
cancel.addEventListener('click', () => active?.abort());

form.addEventListener('submit', async event => {
    event.preventDefault();
    if (active || savingOffline) return;
    clearArtifact();
    const selectedLanguage = language.value;
    const controller = new AbortController();
    active = controller;
    busy(true);
    app.dataset.phase = 'running';
    delete app.dataset.errorCode;
    diagnostics.textContent = '';
    progress.textContent = '';
    status.textContent = `Compiling ${names[selectedLanguage]}…`;
    try {
        const result = await compiler.compile({
            language: selectedLanguage,
            files: {[filename.value]: source.value},
            entrypoints: [filename.value],
            output: 'program.com',
            optimize: 0,
        }, {
            signal: controller.signal,
            onProgress(event) {
                // Compiler names, diagnostics and source-derived strings are text.
                progress.textContent = `${event.event}: ${event.stage}`;
            },
        });
        if (result.language !== selectedLanguage || !(result.artifact instanceof Uint8Array)) {
            throw new Error('Compiler returned an unexpected language or artifact type');
        }
        artifact = result.artifact.slice();
        artifactURL = URL.createObjectURL(new Blob([result.artifact], {type: 'application/octet-stream'}));
        download.href = artifactURL;
        download.download = result.filename;
        download.textContent = `Download ${result.filename}`;
        download.hidden = false;
        diagnostics.textContent = result.diagnostics || 'No diagnostics.';
        app.dataset.resultLanguage = result.language;
        app.dataset.resultBytes = String(result.artifact.byteLength);
        app.dataset.phase = 'succeeded';
        status.textContent = `Compiled ${names[result.language]}: ${result.artifact.byteLength} bytes.`;
        clearRun();
    } catch (error) {
        clearArtifact();
        app.dataset.errorCode = error.code || 'ERROR';
        diagnostics.textContent = error.diagnostics || error.message || String(error);
        app.dataset.phase = error.code === 'ABORTED' ? 'cancelled' : 'failed';
        status.textContent = error.code === 'ABORTED' ? 'Compilation cancelled.' : 'Compilation failed.';
    } finally {
        active = null;
        busy(false);
    }
});

run.addEventListener('click', async () => {
    if (active || savingOffline || !artifact) return;
    clearRun();
    const controller = new AbortController();
    active = controller;
    busy(true);
    app.dataset.runPhase = 'running';
    programConsole.setAttribute('aria-busy', 'true');
    runStatus.textContent = 'Running the compiled CP/M program…';
    try {
        const result = await runner.run({artifact, stdin: stdin.value}, {signal: controller.signal});
        if (!Number.isInteger(result.exitCode) || !(result.stdout instanceof Uint8Array)
                || !(result.stderr instanceof Uint8Array)) {
            throw new Error('Runner returned an unexpected result');
        }
        // Console data is always text, including markup emitted by the program.
        // The API keeps the original byte arrays for non-text consumers.
        stdout.textContent = new TextDecoder().decode(result.stdout);
        stderr.textContent = new TextDecoder().decode(result.stderr);
        app.dataset.runExitCode = String(result.exitCode);
        if (Number.isSafeInteger(result.steps)) app.dataset.runSteps = String(result.steps);
        app.dataset.runPhase = result.exitCode === 0 ? 'succeeded' : 'failed';
        runStatus.textContent = `Program finished with exit code ${result.exitCode}.`;
    } catch (error) {
        if (error.stdout instanceof Uint8Array) stdout.textContent = new TextDecoder().decode(error.stdout);
        if (error.stderr instanceof Uint8Array) stderr.textContent = new TextDecoder().decode(error.stderr);
        if (Number.isSafeInteger(error.steps)) app.dataset.runSteps = String(error.steps);
        app.dataset.runErrorCode = error.code || 'ERROR';
        app.dataset.runPhase = error.code === 'ABORTED' ? 'cancelled' : 'failed';
        runStatus.textContent = error.code === 'ABORTED' ? 'Execution cancelled.'
            : `Execution stopped: ${error.message || String(error)}`;
        // A failed or cancelled run does not invalidate the compiled artifact.
    } finally {
        active = null;
        programConsole.setAttribute('aria-busy', 'false');
        busy(false);
    }
});

window.addEventListener('pagehide', () => {
    compiler.dispose();
    runner.dispose();
    clearArtifact();
});
[filename.value, source.value] = examples.c;
busy(false);
edited();

function showOffline(result) {
    app.dataset.offline = result.state;
    delete app.dataset.offlineVersion;
    if (result.manifestSha256) app.dataset.offlineVersion = result.manifestSha256;
    offlineSupported = result.state !== 'unsupported';
    offlineSave.disabled = !!active || savingOffline || !offlineSupported;
    offlineSave.textContent = result.state === 'ready' || result.state === 'update-ready'
        ? 'Check for compiler updates' : 'Save compiler offline';
    if (result.state === 'ready') {
        offlineStatus.textContent = 'Compiler saved. Reopen this page to compile without a connection.';
    } else if (result.state === 'update-ready') {
        offlineStatus.textContent = 'Updated compiler saved. Close all pages using this compiler, then reopen it to use the update.';
    } else if (result.state === 'available') {
        offlineStatus.textContent = 'The compiler is not saved for offline use on this browser.';
    } else {
        offlineStatus.textContent = result.message || 'Offline compiler is unavailable. Reconnect and retry.';
    }
}

async function inspectOffline() {
    try { showOffline(await getOfflineCompilerStatus({baseURL: packageURL})); }
    catch (error) { showOffline({state: 'failed', message: error.message}); }
}

offlineSave.addEventListener('click', async () => {
    if (active || savingOffline || !offlineSupported) return;
    savingOffline = true;
    busy(false);
    app.dataset.offline = 'saving';
    offlineStatus.textContent = 'Downloading and checking the compiler…';
    try {
        const result = await installOfflineCompiler({baseURL: packageURL, onProgress(event) {
            if (event.phase === 'saving') {
                offlineStatus.textContent = `Saving compiler: ${event.completed} of ${event.total} files checked.`;
            }
        }});
        showOffline(result);
    } catch (error) {
        showOffline({state: error.code === 'OFFLINE_UNSUPPORTED' ? 'unsupported' : 'failed',
            message: error.message + ' Reconnect and retry.'});
    } finally {
        savingOffline = false;
        busy(false);
    }
});

window.addEventListener('pageshow', event => {
    if (event.persisted) {
        compiler = createCompiler({baseURL: packageURL});
        runner = createCpmRunner({baseURL: packageURL});
        active = null;
        busy(false);
        edited();
        void inspectOffline();
    }
});
void inspectOffline();
