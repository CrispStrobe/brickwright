/* Standalone package editor; source and compiled artifacts stay in memory. */
import {createCompiler, getCompilerCapabilities} from './ack.mjs';
import {createCpmRunner} from './cpm.mjs';
import {getOfflineCompilerStatus, installOfflineCompiler} from './offline.mjs';

const packageURL = new URL('./', import.meta.url);
let compiler = createCompiler({baseURL: packageURL});
const app = document.querySelector('#app');
const form = document.querySelector('#compiler-form');
const language = document.querySelector('#language');
const target = document.querySelector('#target');
const targetHelp = document.querySelector('#target-help');
const filename = document.querySelector('#filename');
const source = document.querySelector('#source');
const compile = document.querySelector('#compile');
const example = document.querySelector('#example');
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
const names = {c: 'C', pascal: 'Pascal', modula2: 'Modula-2', basic: 'ACK BASIC', fortran: 'Fortran 77', occam: 'Occam', algol68: 'Algol 68S'};
const examples = {
    c: ['main.c', '#include <stdio.h>\nint main(void) { puts("ACK wasm C/CPM"); return 0; }\n'],
    pascal: ['main.p', "program hello(output);\nbegin writeln('ACK wasm Pascal/CPM') end.\n"],
    modula2: ['main.mod', 'MODULE hello;\nFROM InOut IMPORT WriteString, WriteLn;\nBEGIN\n  WriteString("ACK wasm Modula-2/CPM"); WriteLn\nEND hello.\n'],
    basic: ['main.bas', '10 PRINT "ACK wasm BASIC/CPM"\n20 END\n'],
    fortran: ['main.f', "      PROGRAM HELLO\n      WRITE (*, '(A)') 'ACK wasm Fortran'\n      END\n"],
    occam: ['main.ocm', "output ! 'A'; 'C'; 'K'; '*n'\n"],
    algol68: ['main.8', '.PR POINT .PR\n.BEGIN PRINT(("ACK Algol 68", NEWLINE)) .END\n'],
};
// Keep these byte-identical to the canonical runtime fixtures checked by the editor gate.
const integerExamples = {
    "c": [
        "main.c",
        "#include <stdlib.h>\n\nstatic int square(int value)\n{\n    return value * value;\n}\n\nstatic void accumulate(int* sum, int value)\n{\n    *sum += square(value);\n}\n\nint main(void)\n{\n    int i, sum = 0, product = 1;\n    for (i = 1; i <= 6; i++)\n    {\n        accumulate(&sum, i);\n        product *= i;\n    }\n    exit(sum == 91 && product == 720 ? 0 : 1);\n}\n"
    ],
    "pascal": [
        "main.p",
        "program arithmetic;\nvar i, sum, product: integer;\nfunction square(x: integer): integer;\nbegin square := x * x end;\nprocedure accumulate(var value: integer; x: integer);\nbegin value := value + square(x) end;\nbegin\n  sum := 0; product := 1;\n  for i := 1 to 6 do begin\n    accumulate(sum, i); product := product * i\n  end;\n  assert((sum = 91) and (product = 720))\nend.\n"
    ],
    "modula2": [
        "main.mod",
        "MODULE m;\nFROM EM IMPORT TRP;\nVAR i,sum,product: INTEGER;\nPROCEDURE square(x: INTEGER): INTEGER;\nBEGIN RETURN x*x END square;\nPROCEDURE add(VAR value: INTEGER; x: INTEGER);\nBEGIN value:=value+square(x) END add;\nBEGIN sum:=0; product:=1;\nFOR i:=1 TO 6 DO add(sum,i); product:=product*i END;\nIF (sum#91) OR (product#720) THEN TRP(123) END\nEND m.\n"
    ],
    "basic": [
        "main.bas",
        "10 S%=0\n20 FOR I%=1 TO 10\n30 S%=S%+I%*I%\n40 NEXT I%\n50 IF S%<>385 THEN ERROR 3\n60 END\n"
    ],
    "fortran": [
        "main.f",
        "      PROGRAM INTEGERCORE\n      INTEGER I, S, A(4), P, E\n      INTEGER*2 H\n      DATA A /3,5,7,9/\n      S=0\n      DO 10 I=1,4\n      S=S+A(I)*I\n   10 CONTINUE\n      IF(S.NE.70) STOP 1\n      I=32767\n      I=I+1\n      IF(I.NE.32768) STOP 2\n      H=-12345\n      I=H\n      IF(I.NE.-12345) STOP 3\n      P=3\n      E=5\n      I=P**E\n      IF(I.NE.243) STOP 4\n      E=-2\n      I=P**E\n      IF(I.NE.0) STOP 5\n      P=-1\n      E=-3\n      I=P**E\n      IF(I.NE.-1) STOP 6\n      END\n"
    ],
    "occam": ["main.ocm", "-- A small UART-free program with observable exit status on 256-byte parts.\nvar num,sum:\nseq\n    num:=65536\n    sum:=0\n    seq i=[0 for 4]\n        sum:=sum+num+i\n    if\n        sum=262150\n            skip\n        true\n            exit(91)\n    num:= -70000\n    if\n        (num / (-10))=7000\n            skip\n        true\n            exit(92)\n    num:=2147483647\n    if\n        (num-65536)=2147418111\n            exit(0)\n        true\n            exit(93)\n"]
};
let active = null;
let artifactURL = null;
let artifact = null;
let artifactTarget = null;
let capabilities = null;
let savingOffline = false;
let offlineSupported = true;

function targetDetail() {
    return capabilities?.targetDetails[target.value];
}

function supportedLanguage() {
    return !!targetDetail()?.languages.includes(language.value);
}

function runnerName() {
    const kind = targetDetail()?.runner;
    if (kind === 'cpm') return 'CP/M';
    if (kind === 'em') return target.value.toUpperCase();
    return null;
}

function runnable() {
    return !!artifact && artifactTarget === target.value && !!runnerName();
}

function clearRun() {
    app.dataset.runPhase = 'idle';
    delete app.dataset.runErrorCode;
    delete app.dataset.runExitCode;
    delete app.dataset.runSteps;
    stdout.textContent = '';
    stderr.textContent = '';
    runStatus.textContent = runnable() ? `Ready to run the compiled ${runnerName()} program.`
        : runnerName() ? 'Compile a program to enable Run.'
        : 'Download this target’s program to run it in its execution environment.';
    programConsole.setAttribute('aria-busy', 'false');
}

function clearArtifact() {
    if (artifactURL) URL.revokeObjectURL(artifactURL);
    artifactURL = null;
    artifact = null;
    artifactTarget = null;
    run.disabled = true;
    download.hidden = true;
    download.removeAttribute('href');
    delete app.dataset.resultLanguage;
    delete app.dataset.resultTarget;
    delete app.dataset.resultBytes;
    clearRun();
}

function busy(value) {
    for (const input of [target, language, filename, source]) input.disabled = value || !capabilities;
    compile.disabled = value || savingOffline || !supportedLanguage();
    example.disabled = value || savingOffline || !supportedLanguage();
    run.disabled = value || savingOffline || !runnable();
    stdin.disabled = value || savingOffline || !runnerName();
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
    status.textContent = !capabilities || supportedLanguage() ? 'Ready to compile.'
        : `Choose a supported language for ${targetDetail().label}; your source has been kept.`;
}

function selectTarget() {
    const detail = targetDetail();
    if (!detail) return;
    for (const option of language.options) option.disabled = !detail.languages.includes(option.value);
    // Choosing a target must not replace the user's source, even when that
    // target lacks the currently selected language. Compile stays disabled
    // until the user selects one of its supported languages.
    const help = runnerName()
        ? 'Download the compiled program or run it in the console below.'
        : 'Download the compiled program for this target.';
    targetHelp.textContent = help + (detail.note ? ' ' + detail.note : '') +
        (Object.values(detail.languageProfiles).includes('integer') ? ' Constrained examples use integer calculations without console output.' : '');
    app.dataset.target = target.value;
    edited();
    busy(false);
}

target.addEventListener('change', selectTarget);
function loadExample() {
    if (!supportedLanguage() || active || savingOffline) return;
    const selected = targetDetail().languageProfiles[language.value] === 'integer'
        ? integerExamples[language.value] : examples[language.value];
    [filename.value, source.value] = selected;
    edited();
    busy(false);
}
language.addEventListener('change', loadExample);
example.addEventListener('click', loadExample);
filename.addEventListener('input', edited);
source.addEventListener('input', edited);
stdin.addEventListener('input', clearRun);
cancel.addEventListener('click', () => active?.abort());

form.addEventListener('submit', async event => {
    event.preventDefault();
    if (active || savingOffline || !supportedLanguage()) return;
    clearArtifact();
    const selectedLanguage = language.value;
    const selectedTarget = target.value;
    const controller = new AbortController();
    active = controller;
    busy(true);
    app.dataset.phase = 'running';
    delete app.dataset.errorCode;
    diagnostics.textContent = '';
    progress.textContent = '';
    status.textContent = `Compiling ${names[selectedLanguage]} for ${targetDetail().label}…`;
    try {
        const result = await compiler.compile({
            language: selectedLanguage,
            target: selectedTarget,
            files: {[filename.value]: source.value},
            entrypoints: [filename.value],
            optimize: 0,
        }, {
            signal: controller.signal,
            onProgress(event) {
                // Compiler names, diagnostics and source-derived strings are text.
                if (active === controller) progress.textContent = `${event.event}: ${event.stage}`;
            },
        });
        if (active !== controller) return;
        if (result.language !== selectedLanguage || result.target !== selectedTarget ||
                !(result.artifact instanceof Uint8Array)) {
            throw new Error('Compiler returned an unexpected language or artifact type');
        }
        artifact = result.artifact.slice();
        artifactTarget = result.target;
        artifactURL = URL.createObjectURL(new Blob([result.artifact], {type: 'application/octet-stream'}));
        download.href = artifactURL;
        download.download = result.filename;
        download.textContent = `Download ${result.filename}`;
        download.hidden = false;
        diagnostics.textContent = result.diagnostics || 'No diagnostics.';
        app.dataset.resultLanguage = result.language;
        app.dataset.resultTarget = result.target;
        app.dataset.resultBytes = String(result.artifact.byteLength);
        app.dataset.phase = 'succeeded';
        status.textContent = `Compiled ${names[result.language]} for ${targetDetail().label}: ${result.artifact.byteLength} bytes.`;
        clearRun();
    } catch (error) {
        if (active !== controller) return;
        clearArtifact();
        app.dataset.errorCode = error.code || 'ERROR';
        diagnostics.textContent = error.diagnostics || error.message || String(error);
        app.dataset.phase = error.code === 'ABORTED' ? 'cancelled' : 'failed';
        status.textContent = error.code === 'ABORTED' ? 'Compilation cancelled.' : 'Compilation failed.';
    } finally {
        if (active === controller) {
            active = null;
            busy(false);
        }
    }
});

run.addEventListener('click', async () => {
    if (active || savingOffline || !runnable()) return;
    clearRun();
    const controller = new AbortController();
    active = controller;
    busy(true);
    app.dataset.runPhase = 'running';
    programConsole.setAttribute('aria-busy', 'true');
    runStatus.textContent = `Running the compiled ${runnerName()} program…`;
    let runner;
    try {
        if (targetDetail().runner === 'em') {
            // Keep compiler-only and CP/M packages independent of the EM worker.
            const {createEmRunner, emLoadImageModel} = await import('./em.mjs');
            if (active !== controller) return;
            const model = emLoadImageModel(artifact);
            if (!model || `em${model.word}${model.pointer}` !== artifactTarget) {
                throw Object.assign(new Error('EM image header disagrees with the compiled target'), {code: 'INVALID_ARTIFACT'});
            }
            runner = createEmRunner({baseURL: packageURL});
        } else {
            runner = createCpmRunner({baseURL: packageURL});
        }
        const result = await runner.run({artifact, stdin: stdin.value}, {signal: controller.signal});
        if (active !== controller) return;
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
        if (active !== controller) return;
        if (error.stdout instanceof Uint8Array) stdout.textContent = new TextDecoder().decode(error.stdout);
        if (error.stderr instanceof Uint8Array) stderr.textContent = new TextDecoder().decode(error.stderr);
        if (Number.isSafeInteger(error.steps)) app.dataset.runSteps = String(error.steps);
        app.dataset.runErrorCode = error.code || 'ERROR';
        app.dataset.runPhase = error.code === 'ABORTED' ? 'cancelled' : 'failed';
        runStatus.textContent = error.code === 'ABORTED' ? 'Execution cancelled.'
            : `Execution stopped: ${error.message || String(error)}`;
        // A failed or cancelled run does not invalidate the compiled artifact.
    } finally {
        runner?.dispose();
        if (active === controller) {
            active = null;
            programConsole.setAttribute('aria-busy', 'false');
            busy(false);
        }
    }
});

window.addEventListener('pagehide', () => {
    active?.abort();
    active = null;
    compiler.dispose();
    clearArtifact();
});
[filename.value, source.value] = examples.c;
busy(false);

async function loadCapabilities() {
    try {
        capabilities = await getCompilerCapabilities({baseURL: packageURL});
        target.replaceChildren(...capabilities.targets.map(id => {
            const option = document.createElement('option');
            option.value = id;
            option.textContent = capabilities.targetDetails[id].label;
            return option;
        }));
        target.value = capabilities.defaultTarget;
        selectTarget();
    } catch (error) {
        capabilities = null;
        app.dataset.phase = 'failed';
        app.dataset.errorCode = error.code || 'PACKAGE_ERROR';
        status.textContent = 'Cannot load the compiler’s target platforms.';
        targetHelp.textContent = error.message || String(error);
        busy(false);
    }
}
void loadCapabilities();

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
        active = null;
        busy(false);
        edited();
        void inspectOffline();
    }
});
void inspectOffline();
