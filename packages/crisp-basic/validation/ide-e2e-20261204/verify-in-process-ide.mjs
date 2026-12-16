#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {execFileSync, spawn} from 'node:child_process';
import {createHash} from 'node:crypto';
import {writeFileSync} from 'node:fs';
import {copyFile, cp, mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {basename, dirname, join, resolve} from 'node:path';
import {parseArgs} from 'node:util';
import {observeProcess, stopOwnedProcess} from '../../scripts/ide-process-lifecycle.mjs';
import {runMacOSSigningTool} from '../../src/sdl-macos-signing.mjs';
import {prepareSource} from '../../src/source.mjs';
import {inProcessDispatchSource, inProcessLibraryName} from './in-process-dispatch.mjs';
import {debugInput, debugProcedures, debugSetup, linuxDebugInput, windowsArm64DebugInput} from './sdlide-debug-probe.mjs';
import {addinInput, checkHiddenCocoa, chooserFilename, chooserInput, chooserRemark, chooserSetup, menuTimingInput, menuTimingSetup,
    recoveryInput, recoveryRetry, recoverySetup, summarizeMenuTimes, uiInput, uiMouse, verifyFileMenuColours,
    verifyFileMenuHoverColours, verifyRunMenuColours} from './sdlide-ui-probe.mjs';
import {arm64DesktopDebugger} from './sdl-debug-arm64.mjs';
import {filesSetup, filesInput, filesPointer, filesProcedures, tapPointer} from './touchide-files-probe.mjs';
import {makeHello} from './make-hello.mjs';

const {values, positionals} = parseArgs({allowPositionals: true, options: {
    app: {type: 'string'}, reopen: {type: 'string'}, 'hidden-cocoa': {type: 'boolean'}, 'hidden-windows': {type: 'boolean'},
    'readable-menus': {type: 'boolean'}, wayland: {type: 'boolean'}
}});
const packaged = values.app !== undefined;
const windows = process.platform === 'win32';
const linux = process.platform === 'linux';
const macOS = process.platform === 'darwin';
const wayland = values.wayland === true;
if (wayland && !(linux && packaged)) throw new Error('--wayland requires a packaged Linux IDE preview');
const bundle = packaged ? resolve(values.app) : undefined;
const resources = packaged ? (macOS ? join(bundle, 'Contents', 'Resources') : join(dirname(bundle), 'Resources')) : undefined;
if ((packaged && (!(windows || linux || macOS) || positionals.length !== 1 ||
        (!linux && !bundle.endsWith(windows ? '.exe' : '.app')))) ||
    (!packaged && (positionals.length !== 4 || !['SDLIDE', 'touchide'].includes(positionals[0]) || values.reopen !== undefined)))
    throw new Error('Usage: verify-in-process-ide.mjs SDLIDE|touchide APP_DIR STAGED_RUNTIME NEW_RESULT_DIR\n' +
        'For a relocated desktop preview: verify-in-process-ide.mjs --app LAUNCHER NEW_RESULT_DIR [--reopen SAVED.bbc] [--hidden-cocoa] [--wayland]');

const [, app, pack] = positionals;
const output = positionals.at(-1);
let name = positionals[0], readableMenus = values['readable-menus'] === true;
if (packaged && !macOS) {
    const extension = windows ? '.exe' : '';
    const labels = new Map([['CrispBASIC SDLIDE' + extension, 'SDLIDE'], ['CrispBASIC TouchIDE' + extension, 'touchide']]);
    name = labels.get(basename(bundle));
    assert.ok(name, 'Expected a compiled CrispBASIC editor launcher');
    readableMenus ||= windows;
} else if (packaged) {
    runMacOSSigningTool('/usr/bin/codesign', ['--verify', '--deep', '--strict', bundle]);
    const metadata = JSON.parse(await readFile(join(resources, 'program.json'), 'utf8'));
    assert.ok(metadata.inProcess && ['SDLIDE', 'touchide'].includes(metadata.name), 'Expected a compiled in-process IDE preview');
    name = metadata.name;
    readableMenus ||= metadata.contrast === true;
}
const sdlide = name === 'SDLIDE';
const reopen = values.reopen !== undefined;
const requestedTap = process.env.CRISPBASIC_IDE_TAP === '1';
if (requestedTap && (!packaged || sdlide)) throw new Error('Tap requires --app with the TouchIDE preview');
const tap = requestedTap || (reopen && !sdlide);
const profile = sdlide && process.env.CRISPBASIC_IDE_PROFILE === '1';
const recovery = process.env.CRISPBASIC_IDE_RECOVERY === '1';
if (recovery && (!packaged || !sdlide)) throw new Error('Recovery requires --app with the SDLIDE preview');
const chooser = process.env.CRISPBASIC_IDE_CHOOSER === '1';
if (chooser && (!packaged || !sdlide)) throw new Error('Chooser requires --app with the SDLIDE preview');
const addin = process.env.CRISPBASIC_IDE_ADDIN === '1';
if (addin && (!packaged || !sdlide)) throw new Error('Add-in requires --app with the SDLIDE preview');
const edit = recovery || chooser || process.env.CRISPBASIC_IDE_EDIT === '1';
const newFile = !sdlide && process.env.CRISPBASIC_IDE_NEW_FILE === '1';
const debug = sdlide && process.env.CRISPBASIC_IDE_DEBUG === '1';
const ui = sdlide && process.env.CRISPBASIC_IDE_UI === '1';
const menuTiming = process.env.CRISPBASIC_IDE_MENU_TIMING === '1';
if (menuTiming && !sdlide) throw new Error('Menu timing requires SDLIDE');
const hiddenCocoa = values['hidden-cocoa'] === true;
if (hiddenCocoa && (!(menuTiming || (reopen && sdlide)) || process.platform !== 'darwin'))
    throw new Error('--hidden-cocoa requires macOS SDLIDE menu timing or --reopen');
const hiddenWindows = values['hidden-windows'] === true;
if (hiddenWindows && !(windows && packaged && menuTiming))
    throw new Error('--hidden-windows requires a packaged Windows SDLIDE menu timing run');
const hiddenDriver = hiddenWindows ? 'windows' : hiddenCocoa ? 'cocoa' : undefined;
const files = !sdlide && process.env.CRISPBASIC_IDE_FILES === '1';
const scenarios = [recovery, chooser, addin, requestedTap, reopen, process.env.CRISPBASIC_IDE_EDIT === '1',
    newFile, debug, ui, files, menuTiming];
if (scenarios.filter(Boolean).length > 1) throw new Error('Choose one IDE scenario');
const savedFixture = reopen ? await readFile(values.reopen) : undefined;
const savedRemark = reopen ? ['', chooserRemark].map(remark => remark + ' headless-check')
    .find(remark => savedFixture.equals(makeHello(remark))) : undefined;
if (reopen) assert.ok(savedRemark, 'Reopen requires an exact saved IDE edit fixture');
const scratch = await mkdtemp(windows ? join(tmpdir(), 'cbide-') : '/tmp/crispbasic-ide-in-process-'), result = resolve(output);
const state = join(scratch, 'state');
const inputReady = join(scratch, 'input-ready');
const unbufferedOutput = addin || menuTiming || (reopen && sdlide) ? {NSUnbufferedIO: 'YES'} : {};
// An invisible Cocoa OpenGL drawable may never receive a sync tick.
const hiddenWindowTiming = hiddenDriver ? {SDL_RENDER_VSYNC: '0'} : {};
const directory = packaged ? join(state, macOS ? name + ' In Process' : name, 'Workspace') : join(scratch, 'work');
const home = join(scratch, 'home'), temporary = join(scratch, 'tmp');
const source = inProcessDispatchSource();
const anchor = 'CASE op% OF\nWHEN -1,0';
assert.equal(source.split(anchor).length, 2);
const runProgram = {x: 290, y: 39};
const windowsArm64 = windows && process.arch === 'arm64';
const debugReplay = windowsArm64 ? windowsArm64DebugInput : linux ? linuxDebugInput : debugInput;
// The Linux recovery replay already exercises the Run menu on its first attempt.
const recoveryShortcut = recovery && linux;
const input = tap ? 'REM No keyboard input in the tap scenario' : debug ? debugReplay : ui ? uiInput : menuTiming ? menuTimingInput(inputReady, hiddenDriver, profile) : files ? filesInput : addin ? addinInput(inputReady) : sdlide ? `${recovery ? recoveryInput(linux) + '\n' : ''}${chooser ? chooserInput + '\n' : ''}${edit ? `IF probeStage%=0 AND a%(0)=0 THEN
probeSample%+=1
IF probeSample%=1 THEN PROCprobeEvent(&300,&4000004D,0,"")
IF probeSample%=3 THEN PROCprobeEvent(&303,0,0," headless-check")
IF probeSample%=24 THEN PROCprobeEvent(&300,115,&C0,"")
IF probeSample%<38 THEN ENDPROC
ENDIF` : ''}
IF a%(0)=0 AND probeStage%=0 THEN
${reopen ? `IF probeSample%=0 THEN probeSample%=TIME+35
IF TIME<probeSample% THEN ENDPROC
${hiddenCocoa ? checkHiddenCocoa : ''}OSCLI "SCREENSAVE reopened-editor.bmp"
` : ''}${recovery ? recoveryRetry(linux, makeHello(' headless-check').length) : ''}${recoveryShortcut
        ? 'probeStage%=4:PROCprobeEvent(&300,&40000042,0,"")'
        : 'probeStage%=1\nPROCprobeEvent(&401,251,9,"")'}
ENDPROC
ENDIF
IF a%(0)=4 AND probeStage%=1 THEN
PROCprobeRunMenu
probeStage%=2
ENDPROC
ENDIF
IF a%(0)=4 AND probeStage%=2 THEN
${recovery ? 'probeStage%=4:PROCprobeEvent(&303,0,0,"r")' :
        `probeStage%=3${reopen ? '' : '\nPROCprobeEvent(&300,&40000051,0,"")'}`}
ENDPROC
ENDIF
IF a%(0)=4 AND probeStage%=3 THEN
probeStage%=4
${reopen ? `PROCprobeEvent(&401,${runProgram.x},${runProgram.y},"")` : 'PROCprobeEvent(&300,13,0,"")'}
ENDPROC
ENDIF
REM A tooltip can poll with INKEY(1) while the child is running.
IF probeStage%=4 THEN
probeFile%=OPENIN("chained.bmp")
IF probeFile% CLOSE#probeFile%:probeStage%=5:PROCprobeEvent(&100,0,0,"")
ENDIF` : newFile ? `probeSample%+=1
IF probeStage%=0 OR probeSample%<probeNext% THEN ENDPROC
CASE probeStage% OF
WHEN 1: PROCprobeEvent(&300,&40000051,0,""):probeNext%=probeSample%+2
WHEN 2: PROCprobeEvent(&300,13,0,""):probeNext%=probeSample%+10
WHEN 3: PROCprobeEvent(&303,0,0,"new-check.bbc"):probeNext%=probeSample%+18
WHEN 4: PROCprobeEvent(&300,13,0,""):probeNext%=probeSample%+1
WHEN 5:
probeFile%=OPENIN("new-check.bbc")
IF probeFile% CLOSE#probeFile%:QUIT
ENDPROC
ENDCASE
probeStage%+=1` : edit ? `probeSample%+=1
CASE probeSample% OF
WHEN 1,3,5,7,11,13,67,69,71,73: PROCprobeEvent(&300,&40000051,0,"")
WHEN 9: PROCprobeEvent(&300,9,0,"")
WHEN 15,57,75: PROCprobeEvent(&300,13,0,"")
WHEN 25: PROCprobeEvent(&300,&4000004D,0,"")
WHEN 27: PROCprobeEvent(&303,0,0," headless-check")
WHEN 47: PROCprobeEvent(&300,27,0,"")
ENDCASE` : `probeSample%+=1
IF probeSample%=1 OR probeSample%=3 OR probeSample%=5 OR probeSample%=7 THEN PROCprobeEvent(&300,&40000051,0,"")
IF probeSample%=9 THEN PROCprobeEvent(&300,13,0,"")`;
const driver = `DEF PROCprobeInput
LOCAL probeFile%
${input}
ENDPROC
DEF PROCprobeEvent(et%,ex%,ey%,et$)
LOCAL eb%, eb%%
eb%%=probeEvent%%
SYS "SDL_memset",eb%%,0,56
!eb%%=et%
CASE et% OF
WHEN &401:
eb%%?16=1:eb%%?17=1:eb%%?18=1
eb%%!20=ex%:eb%%!24=ey%
SYS "SDL_GetPerformanceCounter" TO probeStart%%
WHEN &300:
eb%%?12=1:eb%%!20=ex%
eb%%?24=ey% AND 255:eb%%?25=ey% >>> 8
WHEN &303:
FOR eb%=1 TO LEN(et$):eb%%?(11+eb%)=ASC(MID$(et$,eb%,1)):NEXT
ENDCASE
SYS "SDL_PushEvent",eb%%
ENDPROC
DEF PROCprobeRunMenu
LOCAL probeFile%, probeStop%%, probeFrequency%%
SYS "SDL_GetPerformanceCounter" TO probeStop%%
SYS "SDL_GetPerformanceFrequency" TO probeFrequency%%
probeFile%=OPENOUT("menu-ms.txt")
PRINT #probeFile%,STR$(1000*(probeStop%%-probeStart%%)/probeFrequency%%)
CLOSE#probeFile%
${profile ? 'PROCprobeReport' : ''}
OSCLI "SCREENSAVE menu.bmp"
ENDPROC
`;
const profiling = `DEF PROCprobeReport
LOCAL file%, operation%, frequency%%
SYS "SDL_GetPerformanceFrequency" TO frequency%%
file%=OPENOUT("menu-profile.csv")
FOR operation%=0 TO 80
IF probeCalls%(operation%) THEN PRINT #file%,STR$(operation%)+","+STR$(probeCalls%(operation%))+","+STR$(1000*probeElapsed%%(operation%)/frequency%%)
NEXT
CLOSE#file%
file%=OPENOUT("menu-oscli-profile.csv")
FOR operation%=0 TO 3
IF probeOSCalls%(operation%) THEN PRINT #file%,probeOSName$(operation%)+","+STR$(probeOSCalls%(operation%))+","+STR$(1000*probeOSElapsed%%(operation%)/frequency%%)
NEXT
CLOSE#file%
ENDPROC
`;
async function runEditor(executable, commandArgs, cwd, env, timeout = 90000) {
    const child = spawn(executable, commandArgs, {cwd, env, detached: !windows, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe']});
    const owned = linux ? observeProcess(child) : null;
    const killGroup = signal => {
        if (!child.pid) return;
        if (windows) { child.kill(signal); return; }
        try { process.kill(-child.pid, signal); }
        catch (error) { if (error.code !== 'ESRCH') throw error; }
    };
    let stdout = '', stderr = '', recoveryDiagnostic, addinRendered = false, reopenedEditVisible = false;
    let fixtureReady = false;
    child.stdout.on('data', chunk => {
        stdout = (stdout + chunk.toString('latin1')).slice(-16000);
        if (reopen && stdout.includes('IDE e2e runs' + savedRemark)) reopenedEditVisible = true;
        if (menuTiming && !fixtureReady && stdout.includes('IDE e2e runs')) {
            fixtureReady = true;
            writeFileSync(inputReady, '');
        }
        if (recovery && stdout.includes('Cannot run the SDLIDE child interpreter'))
            recoveryDiagnostic = 'Cannot run the SDLIDE child interpreter';
        if (addin && !addinRendered && stdout.includes('Examining line') && stdout.includes('Main program')) {
            addinRendered = true;
            writeFileSync(inputReady, '');
        }
    });
    child.stderr.on('data', chunk => { stderr = (stderr + chunk.toString('utf8')).slice(-16000); });
    let timedOut = false, watchdog, killTimer;
    const completion = owned ? owned.completion.then(({code, signal}) => code ?? signal) :
        new Promise((resolveStatus, reject) => {
            child.once('error', reject);
            child.once('close', (code, signal) => resolveStatus(code ?? signal));
        });
    try {
        const code = await Promise.race([completion, new Promise(resolveTimeout => {
            watchdog = setTimeout(() => {
                timedOut = true;
                if (owned) resolveTimeout('timeout');
                else {
                    killGroup('SIGTERM');
                    killTimer = setTimeout(() => killGroup('SIGKILL'), 5000);
                }
            }, timeout);
        })]);
        if (owned && timedOut) await stopOwnedProcess(owned, {grace: 5000, closeTimeout: 5000});
        return {code: timedOut ? 'timeout' : code, stdout, stderr, recoveryDiagnostic, addinRendered, reopenedEditVisible};
    } finally {
        clearTimeout(watchdog);
        clearTimeout(killTimer);
        if (!packaged) killGroup('SIGKILL');
    }
}
async function diagnoseWindowsArm64Debugger() {
    const moduleProbe = join(scratch, 'debugger-module.bas');
    const moduleTemp = join(scratch, 'debugger-module-temp');
    await mkdir(moduleTemp);
    await writeFile(moduleProbe, prepareSource(`ON ERROR PRINT "Debugger module error ";ERR;" at line ";ERL;": ";REPORT$:QUIT 69
PRINT "Starting the debugger module"
P%=FALSE:CALL @lib$+"sdldebug"
PRINT "Debugger module returned"
WAIT 100:QUIT`, {filename: moduleProbe}).numberedSource, 'latin1');
    const runtime = join(resources, 'runtime', 'bbcsdl.exe');
    const receipt = await runEditor(runtime, [moduleProbe], directory, {
        ...process.env, CRISP_BASIC_SOURCE: moduleProbe, CRISP_BASIC_PROGRAM_PATH: moduleProbe,
        CRISP_BASIC_CWD: directory, CRISP_BASIC_BATCH: '1', CRISP_BASIC_VDU_STDOUT: '1',
        TEMP: moduleTemp, TMP: moduleTemp, SDL_VIDEODRIVER: 'dummy', SDL_RENDER_DRIVER: 'software',
        SDL_AUDIODRIVER: 'dummy'
    }, 10000);
    const diagnostic = {code: receipt.code, stdout: receipt.stdout, stderr: receipt.stderr,
        debuggerFiles: await readdir(moduleTemp)};
    await writeFile(join(result, 'debugger-module.json'), JSON.stringify(diagnostic, null, 2) + '\n');
    console.log(JSON.stringify(diagnostic));
}
let run;
try {
    if (!packaged) {
        await Promise.all([directory, home, temporary].map(path => mkdir(path)));
        for (const file of await readdir(app)) {
            if (file === inProcessLibraryName() || /[.](bbc|bmp)$/.test(file))
                await copyFile(join(app, file), join(directory, file));
        }
    }
    const program = join(packaged ? scratch : directory, 'dispatcher.bas');
    let instrumented = source.replace('\nPROCbridge\n', '\nprobeStage%=0:probeSample%=0:DIM probeEvent%% 55\nPROCbridge\n')
        .replace(anchor, 'IF op%=3 AND a%(0)>=0 THEN PROCprobeInput\n' + anchor) + driver;
    if (hiddenCocoa && reopen) {
        // Keep the Run interpreter headless while the editor uses Cocoa.
        const checkChild = 'IF previewAccess% THEN r%(0)=254:oserr$="Cannot run the SDLIDE child interpreter":ENDPROC';
        assert.equal(instrumented.split(checkChild).length, 2);
        instrumented = instrumented.replace(checkChild, checkChild +
            '\nc$="RUN /usr/bin/env SDL_VIDEODRIVER=dummy SDL_RENDER_DRIVER=software "+MID$(c$,5)');
    }
    if (recovery) instrumented = instrumented.replace('\nPROCbridge\n', '\n' + recoverySetup + '\nPROCbridge\n');
    if (chooser) instrumented = instrumented.replace('\nPROCbridge\n', '\n' + chooserSetup + '\nPROCbridge\n');
    if (debug) {
        const setup = windows ? debugSetup + '\ndebugStageRecorded%=0:debugFrameDue%=0' : debugSetup;
        instrumented = instrumented.replace('\nPROCbridge\n', '\n' + setup + '\nPROCbridge\n') + debugProcedures;
        if (windows) instrumented = instrumented.replace('DEF PROCprobeInput\nLOCAL probeFile%',
            `DEF PROCprobeInput
LOCAL probeFile%
IF probeStage%<>debugStageRecorded% OR (debugFrameDue%>0 AND TIME>=debugFrameDue%) THEN
IF probeStage%=debugStageRecorded% THEN debugFrameDue%=0 ELSE debugFrameDue%=TIME+100
debugStageRecorded%=probeStage%
probeFile%=OPENOUT("debug-stage.txt")
BPUT#probeFile%,STR$probeStage%+CHR$10;
BPUT#probeFile%,@tmp$+CHR$10;
CLOSE#probeFile%
OSCLI "SCREENSAVE debug-stage.bmp"
ENDIF`);
    }
    // A pushed button event does not update the dummy driver's pointer.
    // Move onto Run Program one menu poll before clicking its row.
    if (reopen && sdlide) instrumented = instrumented.replace('WHEN 5:MOUSE r%(0),r%(1),r%(2):rc%=3', `WHEN 5:
IF probeStage%=3 OR probeStage%=4 THEN
r%(0)=2*${runProgram.x}:r%(1)=2*(@vdu%!212-${runProgram.y}):r%(2)=0
ELSE
MOUSE r%(0),r%(1),r%(2)
ENDIF
rc%=3`);
    if (ui) instrumented = instrumented.replace('WHEN 5:MOUSE r%(0),r%(1),r%(2):rc%=3', uiMouse);
    if (tap) {
        instrumented = instrumented.replace('\nPROCbridge\n', '\ntapPolls%=0:tapY%=0\nPROCbridge\n')
            .replace('WHEN 5:MOUSE r%(0),r%(1),r%(2):rc%=3', tapPointer);
    }
    if (menuTiming) instrumented = instrumented.replace('\nPROCbridge\n', '\n' + menuTimingSetup + '\nPROCbridge\n');
    if (files) {
        instrumented = instrumented.replace('\nPROCbridge\n', '\n' + filesSetup + '\nPROCbridge\n')
            .replace('WHEN 5:MOUSE r%(0),r%(1),r%(2):rc%=3', filesPointer) + filesProcedures;
    }
    if (newFile) {
        instrumented = instrumented.replace('\nPROCbridge\n', '\nprobeNext%=0:probeMouse%=0\nPROCbridge\n').replace(
            'WHEN 5:MOUSE r%(0),r%(1),r%(2):rc%=3', `WHEN 5:
IF probeStage%=0 AND probeSample%>0 THEN probeMouse%+=1
IF probeMouse%=2 AND probeStage%=0 THEN
r%(0)=40:r%(1)=100:r%(2)=1
probeStage%=1:probeNext%=probeSample%+3
ELSE
MOUSE r%(0),r%(1),r%(2)
ENDIF
rc%=3`);
    }
    // Pushing a button event leaves the dummy driver's pointer unchanged.
    // SDLIDE also queries that pointer when it hits a top-level menu.
    if ((windows && debug) || (menuTiming && (linux || windows))) {
        const pointer = menuTiming
            ? 'r%(0)=2*menuX%(probeSample% MOD 6):r%(1)=2*(@vdu%!212-9):r%(2)=0'
            : `IF (probeStage%>=2 AND probeStage%<=4) OR (probeStage%>=7 AND probeStage%<=10) OR probeStage%=31 OR probeStage%=32 THEN
r%(0)=502:r%(1)=2*(@vdu%!212-9):r%(2)=0
ELSE
MOUSE r%(0),r%(1),r%(2)
ENDIF`;
        instrumented = instrumented.replace('WHEN 5:MOUSE r%(0),r%(1),r%(2):rc%=3', `WHEN 5:
${pointer}
rc%=3`);
    }
    if (profile) {
        instrumented = instrumented.replace('\nPROCbridge\n',
            `
DIM probeCalls%(80),probeElapsed%%(80),probeOSCalls%(3),probeOSElapsed%%(3),probeOSName$(3)
probeOSName$()="FONT","GSAVE","REFRESH","other"
probeOperationStart%%=0
probeClock%%=SYS("SDL_GetPerformanceCounter")
PROCbridge
`)
            .replace('n%=FNword(f%)\n', 'n%=FNword(f%)\nprobeOperationStart%%=0\nIF probeStage%=1 THEN SYS probeClock%% TO probeOperationStart%%\n')
            .replace('ENDCASE\nphase%=2\nPROCrespond', `ENDCASE
IF probeStage%=1 AND op%>=0 AND op%<=80 THEN
SYS probeClock%% TO probeOperationEnd%%
IF probeOperationStart%%>0 THEN
probeDuration%%=probeOperationEnd%%-probeOperationStart%%
probeElapsed%%(op%)+=probeDuration%%:probeCalls%(op%)+=1
IF op%=40 THEN
CASE TRUE OF
WHEN LEFT$(text$,5)="FONT ":probeOS%=0
WHEN LEFT$(text$,6)="GSAVE ":probeOS%=1
WHEN LEFT$(text$,7)="REFRESH":probeOS%=2
OTHERWISE:probeOS%=3
ENDCASE
probeOSElapsed%%(probeOS%)+=probeDuration%%:probeOSCalls%(probeOS%)+=1
ENDIF
ENDIF
ENDIF
phase%=2
PROCrespond`) + profiling;
    }
    await writeFile(program, prepareSource(instrumented, {filename: program}).numberedSource, 'latin1');
    if (packaged) {
        if (reopen || chooser) {
            await mkdir(directory, {recursive: true});
            if (reopen) await writeFile(join(directory, 'hello.bbc'), savedFixture);
            else await writeFile(join(directory, chooserFilename), makeHello(chooserRemark));
        }
        const dispatcher = macOS ? join(resources, 'program', 'dispatcher.bas') : join(resources, 'program', name, 'dispatcher.bas');
        const expected = prepareSource(source, {filename: dispatcher}).numberedSource;
        assert.ok((await readFile(dispatcher, 'latin1')) === expected, 'Rebuild the preview with the current BASIC dispatcher');
        let launcher;
        if (!macOS) {
            await Promise.all([state, temporary].map(path => mkdir(path, {recursive: true})));
            const copy = join(scratch, 'Relocated IDEs');
            await cp(dirname(bundle), copy, {recursive: true});
            await copyFile(program, join(copy, 'Resources', 'program', name, 'dispatcher.bas'));
            if (linux && recovery)
                await writeFile(join(copy, 'Resources/runtime/bbcsdl.recovery-invalid'),
                    'invalid preview test executable\n', {mode: 0o700});
            launcher = join(copy, basename(bundle));
        } else {
            const copy = join(scratch, 'Relocated ' + name + '.app');
            execFileSync('/usr/bin/ditto', [bundle, copy]);
            await copyFile(program, join(copy, 'Contents/Resources/program/dispatcher.bas'));
            runMacOSSigningTool('/usr/bin/codesign', ['--force', '--sign', '-', '--timestamp=none', copy]);
            runMacOSSigningTool('/usr/bin/codesign', ['--verify', '--deep', '--strict', copy]);
            launcher = join(copy, 'Contents/MacOS/launch');
        }
        run = await runEditor(launcher, [], scratch, {
            ...process.env, ...unbufferedOutput, ...hiddenWindowTiming,
            CRISP_BASIC_VDU_STDOUT: '1', CRISPBASIC_IDE_PREVIEW_HEADLESS: wayland ? '0' : '1',
            CRISPBASIC_IDE_PREVIEW_HEADLESS_COCOA: hiddenCocoa ? '1' : '0',
            CRISPBASIC_IDE_PREVIEW_HEADLESS_WINDOWS: hiddenWindows ? '1' : '0',
            ...(wayland ? {SDL_VIDEODRIVER: 'wayland', SDL_AUDIODRIVER: 'dummy'} : {}),
            ...(windows ? {TMPDIR: temporary} : {}),
            CRISPBASIC_IDE_PREVIEW_HOME: state
        });
    } else {
        const env = {...process.env, ...unbufferedOutput, ...hiddenWindowTiming, CRISP_BASIC_SOURCE: program, CRISP_BASIC_PROGRAM_PATH: program, CRISP_BASIC_BATCH: '1',
            CRISP_BASIC_CWD: directory, CRISP_BASIC_VDU_STDOUT: '1', CFFIXED_USER_HOME: home, TMPDIR: temporary, CRISPBASIC_SDL_TEMP_DIR: temporary,
            ...(linux ? {XDG_DATA_HOME: home} : {}),
            SDL_VIDEODRIVER: 'dummy', SDL_MAC_BACKGROUND_APP: '1', SDL_RENDER_DRIVER: 'software', SDL_AUDIODRIVER: 'dummy'};
        if (hiddenCocoa) {
            env.SDL_VIDEODRIVER = 'cocoa';
            delete env.SDL_RENDER_DRIVER;
        }
        if (sdlide) env.CRISPBASIC_IN_PROCESS_DOCUMENT = join(directory, 'hello.bbc');
        let runtime = resolve(pack);
        if (debug && process.platform === 'darwin' && process.arch === 'arm64') {
            runtime = join(scratch, 'runtime');
            await cp(pack, runtime, {recursive: true});
            const debuggerModule = join(runtime, 'lib/sdldebug.bbc');
            await writeFile(debuggerModule, arm64DesktopDebugger(await readFile(debuggerModule), {macOS: true}));
        }
        run = await runEditor(join(runtime, 'bbcsdl'), [program, '-hidden'], directory, env);
    }
    if (ui) {
        await mkdir(result);
        for (const file of ['light-file-menu.bmp', 'dark-file-menu.bmp', 'dark-mode.bmp', 'keyword-tooltip.bmp',
            'light-title-hover.bmp', 'dark-title-hover.bmp', 'light-row-hover.bmp', 'dark-row-hover.bmp',
            'light-run-menu.bmp', 'dark-run-menu.bmp']) {
            await copyFile(join(directory, file), join(result, file)).catch(error => {
                if (error.code !== 'ENOENT') throw error;
            });
        }
    }
    if (!windows && menuTiming && run.code === 'timeout') {
        await mkdir(result, {recursive: true});
        await copyFile(join(directory, 'menu-timing.csv'), join(result, 'menu-timing.csv')).catch(error => {
            if (error.code !== 'ENOENT') throw error;
        });
    }
    if (windows && (run.code === 'timeout' || (tap && run.code !== 7) || (debug && run.code !== 0))) {
        await mkdir(result, {recursive: true});
        for (const file of ['menu-timing.csv', 'debug-probe.log', 'debug-stage.txt', 'debug-stage.bmp', 'tap-target.bmp',
            'new-check.bbc', 'chained.txt', 'chained.bmp']) {
            await copyFile(join(directory, file), join(result, file)).catch(error => {
                if (error.code !== 'ENOENT') throw error;
            });
        }
        for (const folder of await readdir(temporary, {withFileTypes: true})) {
            if (!folder.isDirectory() || !folder.name.startsWith('crispbasic-sdl')) continue;
            const path = join(temporary, folder.name);
            for (const file of ['sdldebug.dat', 'sdldebug.cmd', 'hello.bbc.tmp']) {
                await copyFile(join(path, file), join(result, file)).catch(error => {
                    if (error.code !== 'ENOENT') throw error;
                });
            }
        }
        if (windowsArm64 && debug) await diagnoseWindowsArm64Debugger();
    }
    const exitCode = run.code;
    const debugEvents = debug ? (await readFile(join(directory, 'debug-probe.log'), 'latin1').catch(() => '')).trim() : undefined;
    const debugInputPosition = debug ? (await readFile(join(directory, 'debug-input.log'), 'latin1').catch(() => '')).trim() : undefined;
    const recoveryFiles = recovery && exitCode !== 0 ? Object.fromEntries(await Promise.all(
        ['first-run-alert.bmp', 'hello.bbc', 'menu.bmp', 'chained.bmp'].map(async file =>
            [file, await stat(join(directory, file)).then(info => info.size, () => null)]))) : undefined;
    const launchesProgram = !sdlide && !newFile && !files;
    assert.equal(exitCode, launchesProgram ? (packaged && macOS ? 1 : 7) : 0,
        JSON.stringify({debugEvents, debugInputPosition, recoveryDiagnostic: run.recoveryDiagnostic, recoveryFiles,
            ...(files ? {fileEvents: await readFile(join(directory, 'file-probe.log'), 'latin1').catch(() => '')} : {}),
            stderr: run.stderr, vduTail: run.stdout.slice(-1600)}));
    if (packaged && macOS && launchesProgram) assert.match(run.stderr, /exited with status 7/);
    if (recovery) assert.ok(run.recoveryDiagnostic, 'Expected the SDLIDE child launch diagnostic in the editor display');
    if (files) {
        const original = await readFile(join(packaged ? resources : app, 'hello.bbc'));
        assert.deepEqual(await readFile(join(directory, 'renamed.bbc')), original);
        assert.ok(!(await readdir(directory)).includes('hello.bbc'));
        assert.deepEqual(await readdir(join(directory, 'check-folder')), []);
        await mkdir(result);
        await writeFile(join(result, 'summary.json'), JSON.stringify({name, exitCode, rename: true, copy: true,
            delete: true, paste: true, newFolder: true}) + '\n');
        console.log('TouchIDE rename, copy, delete, paste and new folder verified');
    } else if (addin) {
        assert.ok(run.addinRendered, 'Cross Reference did not render its results. ' + run.stderr);
        const addinBytes = await readFile(join(resources, 'program', 'crossref.bbc'));
        assert.deepEqual(await readFile(join(directory, 'crossref.bbc')), addinBytes);
        assert.deepEqual(await readFile(join(directory, 'hello.bbc')), await readFile(join(resources, 'hello.bbc')));
        await mkdir(result);
        await copyFile(join(directory, 'utilities.bmp'), join(result, 'utilities.bmp'));
        await copyFile(join(directory, 'addin-quit.bmp'), join(result, 'addin-quit.bmp'));
        const summary = {name, exitCode, addin: 'crossref.bbc', renderedTree: 'Main program', quit: 'File > Exit',
            addinSha256: createHash('sha256').update(addinBytes).digest('hex')};
        await writeFile(join(result, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
        console.log(JSON.stringify(summary));
    } else if (menuTiming) {
        const menus = summarizeMenuTimes(await readFile(join(directory, 'menu-timing.csv'), 'latin1'));
        const summary = {name, exitCode, videoDriver: hiddenDriver ?? (wayland ? 'wayland' : 'dummy'),
            ...(hiddenDriver ? {vsync: false} : {}), menus};
        await mkdir(result);
        if (profile) {
            for (const file of ['menu-profile.csv', 'menu-oscli-profile.csv'])
                await copyFile(join(directory, file), join(result, file));
        }
        await writeFile(join(result, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
        console.log(JSON.stringify(summary));
    } else if (ui) {
        const printable = run.stdout.match(/[ -~]{10,}/g) ?? [];
        assert.ok(run.stdout.includes('A statement to evaluate and print a list of expressions'), printable.slice(-30).join('\n'));
        const screenshot = await readFile(join(directory, 'dark-mode.bmp'));
        const pixelOffset = screenshot.readUInt32LE(10), width = screenshot.readInt32LE(18), height = screenshot.readInt32LE(22);
        const stride = (width * 3 + 3) & ~3;
        const pixel = pixelOffset + (height - 1 - 400) * stride + 50 * 3;
        assert.deepEqual([...screenshot.subarray(pixel, pixel + 3)], [16, 16, 16], 'dark editor background');
        if (readableMenus) {
            for (const theme of ['light', 'dark']) {
                const [menu, title, row, runMenu] = await Promise.all(['file-menu', 'title-hover', 'row-hover', 'run-menu']
                    .map(state => readFile(join(result, `${theme}-${state}.bmp`))));
                verifyFileMenuColours(menu, theme === 'dark');
                verifyFileMenuHoverColours(title, row, theme === 'dark', {windows, linux});
                verifyRunMenuColours(runMenu, theme === 'dark');
            }
        }
        const summary = {name, exitCode, darkMode: true, keywordTooltip: 'PRINT',
            ...(readableMenus ? {fileMenuColours: ['light', 'dark'], fileMenuHover: true, runMenuColours: ['light', 'dark']} : {}),
            ...(readableMenus && linux ? {disabledToolbarIcon: 'Save'} : {})};
        await writeFile(join(result, 'summary.json'), JSON.stringify(summary) + '\n');
        console.log(JSON.stringify(summary));
    } else {
        const artifact = newFile ? 'new-check.bbc' : 'chained.bmp';
        const hash = createHash('sha256').update(await readFile(join(directory, artifact))).digest('hex');
        assert.equal(hash, newFile ? '900ea39045f81ed632a3447bb90b609d8c6fb22c2f56671723f5ad3445c1dfca' :
            'a549acab8c38cb9edbf3b7ff59e13cf3795a4fc0c0cac38eb286863d2abc11dd');
        await mkdir(result);
        const summary = {name, exitCode, ...(newFile ? {starterSha256: hash} : {bmpSha256: hash})};
        if (edit) {
            const saved = await readFile(join(directory, chooser ? chooserFilename : 'hello.bbc'));
            assert.deepEqual(saved, makeHello((chooser ? chooserRemark : '') + ' headless-check'),
                'IDE saved the complete edited tokenized program');
            summary.savedEdit = true;
            summary.savedBytes = saved.length;
            summary.savedSha256 = createHash('sha256').update(saved).digest('hex');
            await writeFile(join(result, 'saved.bbc'), saved);
        }
        if (reopen) {
            if (sdlide) {
                assert.ok(run.reopenedEditVisible, 'The reopened edit did not appear in SDLIDE');
                await copyFile(join(directory, 'reopened-editor.bmp'), join(result, 'reopened-editor.bmp'));
            }
            assert.deepEqual(await readFile(join(directory, 'hello.bbc')), savedFixture);
            summary.reopenedSha256 = createHash('sha256').update(savedFixture).digest('hex');
            if (hiddenCocoa) {
                summary.videoDriver = 'cocoa';
                summary.childVideoDriver = 'dummy';
            }
        }
        if (tap) {
            if (!reopen) assert.deepEqual(await readFile(join(directory, 'hello.bbc')), await readFile(join(resources, 'hello.bbc')));
            summary.tappedFilename = 'hello.bbc';
            await copyFile(join(directory, 'tap-target.bmp'), join(result, 'tap-target.bmp'));
        }
        if (chooser) {
            assert.deepEqual(await readFile(join(directory, 'hello.bbc')), await readFile(join(resources, 'hello.bbc')));
            summary.openedFilename = chooserFilename;
            await copyFile(join(directory, 'load-file.bmp'), join(result, 'load-file.bmp'));
        }
        if (recovery) {
            summary.firstRunDiagnostic = run.recoveryDiagnostic;
            await copyFile(join(directory, 'first-run-alert.bmp'), join(result, 'first-run-alert.bmp'));
        }
        if (debug) {
            assert.match(debugEvents, /^breakpoint \d+\nstep into \d+\nstep over \d+\nstop\nrun$/);
            summary.debugEvents = debugEvents.split('\n');
            if (debugInputPosition) summary.debugInputPosition = Number(debugInputPosition);
        } else if (sdlide) {
            summary.menuMs = Number((await readFile(join(directory, 'menu-ms.txt'), 'latin1')).trim());
            assert.ok(summary.menuMs > 0);
            await copyFile(join(directory, 'menu.bmp'), join(result, 'menu.bmp'));
            if (profile) {
                for (const file of ['menu-profile.csv', 'menu-oscli-profile.csv'])
                    await copyFile(join(directory, file), join(result, file));
            }
        }
        await writeFile(join(result, 'summary.json'), JSON.stringify(summary, null, 2) + '\n');
        console.log(JSON.stringify(summary));
    }
} catch (error) {
    if (linux && packaged && run) {
        try {
            const failure = join(result, 'failure');
            await mkdir(failure, {recursive: true});
            await writeFile(join(failure, 'run.json'), JSON.stringify({...run, error: error.message}, null, 2) + '\n');
            const artifacts = ['debug-probe.log', 'debug-input.log', 'file-probe.log', 'menu-timing.csv',
                'first-run-alert.bmp', 'menu.bmp', 'tap-target.bmp', 'reopened-editor.bmp', 'hello.bbc', 'chained.bmp'];
            for (const file of artifacts) {
                await copyFile(join(directory, file), join(failure, file)).catch(error => {
                    if (error.code !== 'ENOENT') throw error;
                });
            }
        } catch (diagnosticError) {
            console.error('Could not retain IDE failure diagnostics:', diagnosticError.message);
        }
    }
    throw error;
} finally {
    await rm(scratch, {force: true, recursive: true});
}
