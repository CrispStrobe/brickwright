import React from 'react';
import {kim1T} from '../../lib/bw-machines/kim1-l10n.js';
import {KIM1_PASCAL_TARGET} from '../../lib/bw-machines/kim1-pascal-worksheet.js';
import {diagnosticErrorFields, recordDiagnostic} from '../../lib/bw-diagnostic-log.js';
import {remoteMachineImagesAllowed, remoteToolchainsAllowed} from '../../lib/distribution-policy.js';
import {createPortal} from 'react-dom';
import {showDebuggerOnStage} from '../../lib/bw-debug/show-debugger-on-stage.js';
import {usesScratchStage} from './code-example-view.js';
import {isMachinePickerBackdrop} from './machine-picker-view.js';
import {collectCodeNotices} from './code-notices.js';
import {collectCodeToolbarActions, runCodeActionFromFlag, selectCodeAction} from './code-toolbar-options.js';
import CodeIdeDebugControls, {CodeIdeEditMenuItems, CodeIdeEditTools, CodeIdeStyle, CodeIdeTargets} from './code-ide-toolbar.jsx';
import {codeIdeOwnsRoute, codeIdeSessionFor} from '../../lib/code-ide-session.js';
import {codeIdeRouteSummary} from '../../lib/code-ide-routes.js';
import {firmwareLineDebugInfo, sdccSourceDebugInfo, sdccDataSymbols, sdccLocalSymbols, sourceDigest}
    from '../../lib/code-debug-info.js';
import {editBasicLineNumbers} from '../../lib/basic-line-numbers.js';
import {Icon, Popup, toolStyles} from './sim-lab-toolbar.jsx';
import ScrollRow from './toolbar-scroll-row.jsx';
import {codeExportMenuScopes, toolbarActionApplies} from '../../lib/code-toolbar-actions.js';
import {notifyEditorMenuActions, registerEditorMenuActions} from '../../lib/editor-menu-actions.js';
import {hasCardiacFace} from '../../lib/controller-machine-faces.js';
import {CARDIAC_WORKSPACE_KEY, createCardiacWorkspace, serializeCardiacWorkspace}
    from '../../lib/cardiac-project.js';
import {CP1_WORKSPACE_KEY, cp1WorkspaceWithSource, readCp1Workspace} from '../../lib/cp1-project.js';
import {confirmTrainerDraftReplacement} from '../../lib/trainer-draft-replacement.js';
import {clearControllerPanel, serializeControllerPanel} from '../../lib/controller-inputs.js';
import PropTypes from 'prop-types';
import {connect} from 'react-redux';
import {setProjectTitle} from '../../reducers/project-title';
import {closeAlertWithId, showStandardAlert} from '../../reducers/alerts';
import {DEVICE_CHIP_LABELS} from '../../lib/device-labels.js';
import {normalizeDeviceId, resolveExampleBench} from '../../lib/example-bench.js';
import brickRobot from './brick-robot.svg';
import {IMPORT_ACCEPT, isImportableArtefact} from '../../lib/bw-makecode/accept.js';
// Static, not lazy: `_asmExamples()` is read during render, so it has to be
// synchronous — and the module is a few KB of strings, not a chunk worth
// splitting.
import {asmExamplesFor} from '../../lib/bw-asm/examples.js';
import {isSpectrumAssemblyTarget, spectrumAssemblyMedia, SPECTRUM_C_PROFILE} from '../../lib/bw-asm/spectrum-assembly.js';
import {M68K_SERIAL_LABEL, M68K_SERIAL_MACHINE} from '../../lib/bw-machines/m68k-terminal.js';
import {buildKim1BasicHex, createKim1BasicTerminal, kim1BasicRunAvailable,
    KIM1_BASIC_PROFILE, KIM1_BASIC_RUN_ACTION} from '../../lib/bw-machines/kim1-basic.js';
import {blinkChoices, blinkMachineLabel, blinkFamily, blinkMachines, blinkProgramSource, blinkSource, blinkStarter} from '../../lib/bw-asm/blink-machines.js';
import {hasArduinoEntryPoint, isArduboySketch, requestSketchBuild, sketchBoardFor, sketchFirmware} from '../../lib/bw-debug/arduino-sketch.js';
import {prepareCompiledBasic, compiledBasicTarget, basicCompilerTarget, assertCompiledBasicRoute,
    requestCompiledBasicBuild, crispBasicAvrAvailable, crispBasicAvrEndpoint, crispBasicSourceTargets,
    crispBasicStcAvailable, requestCompiledBasicStcBuild,
    crispBasicCpmAvailable, CRISPBASIC_CPM_PROFILE, crispBasicEmAvailable, crispBasicEmTargets, crispBasicConsoleRoute,
    crispBasicConsoleLabel, isCrispBasicConsoleRunProfile, CRISPBASIC_RISCV_PROFILE, prepareCrispBasicRiscv,
    crispBasicSpectrumProfile, CRISPBASIC_SPECTRUM_TARGET, buildCrispBasicSpectrumImage} from '../../lib/crispbasic-compiler.js';
import {buildEsp8266BasicFirmware, esp8266BasicRunAvailable, ESP8266_BASIC_PROFILE, ESP8266_BASIC_RUN_ACTION}
    from '../../lib/bw-debug/esp8266-basic-firmware.js';
import {AVR_BASIC_RUN_ACTION, avrBasicRunAvailable, buildAvrBasicFirmware} from '../../lib/bw-debug/avr-basic-firmware.js';
import {buildPybadgeBasic, pybadgeBasicRunAvailable, PYBADGE_BASIC_PROFILE, PYBADGE_UART_SIM}
    from '../../lib/bw-debug/pybadge-compile.js';
import {buildCalliopeBasicFirmware, calliopeBasicRunAvailable, CALLIOPE_BASIC_BOARD, CALLIOPE_BASIC_PROFILE,
    CALLIOPE_BASIC_RUN_ACTION} from '../../lib/bw-debug/calliope-basic-firmware.js';
import {buildMicrobitBasicFirmware, microbitV2HexToElf, microbitBasicFirmwareAvailable, microbitBasicRunAvailable,
    MICROBIT_BASIC_SOURCE_PROFILE, MICROBIT_BASIC_FIRMWARE_ACTION, MICROBIT_BASIC_RUN_ACTION, MICROBIT_V2_LABWIRED_BOARD}
    from '../../lib/bw-debug/microbit-basic-firmware.js';
import {loadLabwired} from '../../lib/labwired-engine.js';
import {armRunFor, imageFromIntelHex} from '../../lib/bw-asm/arm-image.js';
import {asmEditorProfiles, selectedAsmEditorProfile, asmProfileEnabled, asmAvrFirmware}
    from '../../lib/bw-asm/editor-profiles.js';
import {stcRunFor, stcAssemblyFirmware} from '../../lib/bw-asm/stc-image.js';
import {STC_FIRMWARE_EXAMPLES, STC_FIRMWARE_ASSET_ROOT, loadStcFirmwareExample}
    from '../../lib/bw-asm/stc-firmware-examples.js';
import {
    requestAssembly, requestCBuild, asmRouteFor, cRouteFor, requestRiscvCBuild, requestBasicBuild, asmTargetForDevice, ASM_DIALECTS,
    RISCV_CC_ENDPOINT,
    runDosToolchain
} from '../../lib/bw-asm/assemble-route.js';
import {
    summarize as matrixSummary, explain as matrixExplain, DEVICE_GROUPS
} from '../../lib/bw-matrix/capabilities.js';
import {basicProfileFor, basicProfilesFor, basicProfileChoices, basicProfileCompatible, codeLanguageAvailable, hiddenCodeDrafts,
    picoBasicProfileForDialect, standaloneBasicDrafts, codeRunsInApp, gwBasicProfile, basicProfileName, basicProfileAvailable,
    codeProfileLanguages, codeProfileMachines, codeProfileMatrixMachines, codeProfileMachineOptions, codeLanguageRoutes, compiledWasmDisplayFor,
    directCProfile, asmBenchLabel, javascriptProfiles, retroCodeTarget, ACK_BASIC_PROFILE, ackBasicAvailable, basicEditorLanguage,
    isSpectrumDevice} from '../../lib/bw-matrix/code-languages.js';
import {lowerMachineBlockProject, lowerMachinePseudocode, machinePseudocodeProfileFor, nativeBenchBlocksDevice} from '../../lib/machine-pseudocode.js';
import {readLocalCodeProgram} from '../../lib/bw-machines/local-code-program.js';
import {libraryMedia, loadLibraryFloppy, loadPicoBasicFirmware, openLibraryMedia} from '../../lib/bw-machines/library-media.js';
import {GPASCAL_ACTION, GPASCAL_ROM_SHA256, gPascalSource} from '../../lib/bw-machines/gpascal.js';
import {getMachineStore} from '../../lib/bw-machines/machine-store-instance.js';
import {runCpmForth, runMachineConfig} from '../../lib/bw-machines/run-machine.js';
import {compileOpenSeBasic, OPENSE_BASIC_PROFILE} from '../../lib/bw-machines/opense-code.js';
import {readOpenSeMedia} from '../../lib/bw-machines/opense-basic.js';

import {resolveGuestDownloads} from '../../lib/bw-machines/guest-downloads.js';
import {logoStarter, readBerkeleyLogoCode} from '../../lib/bw-machines/berkeley-logo.js';
import {LOGO_BERKELEY_PROFILE, logoDiagnostic, logoEmAvailable, logoEmLabel, logoEmProfile, logoEmRoute, logoEmTargetFor,
    logoEmTargets, prepareCompactLogo} from '../../lib/logo-compact-compiler.js';
import {readSqliteCode, sqliteSandboxWorksheet, sqliteWorksheet} from '../../lib/bw-machines/sqlite-dos.js';
import {recordProjectEdit} from '../../lib/bw-undo-coordinator.js';
import {loadProjectPreservingHistory} from '../../lib/bw-project-history.js';
import {planCircuitMachineSwitch} from '../../lib/circuit-machine-switch.js';
import {ACK_PASCAL_C89_PROVIDER, ackPascalC89Available, ACK_SOURCE_LANGUAGES, ackRouteAvailable, ackRouteFor, ackInAppRoutes, ackAvailableRoutes, ackArtifactExportRoutes, ackArtifactFormat, ackProfileLabel, compileAck, ackMachineConfig,
    ackDiskImage, ackFirmware, ackActionPrefix, ackExternalEmSourceLanguage,
    ackUsesPackagedCompiler, isAckEm, isAckSourceLanguage, ackEntryFile, ackEmSourceDebuggable,
    ackLineStopAuthored} from '../../lib/bw-lang/ack.js';
import {createAckEmDebugSession, runAckEmWorker, runAckExternalEm} from '../../lib/bw-lang/ack-em-console.js';
import {ACK_EM_MAX_IMAGE_BYTES, readAckEmImagePlatform} from '../../../static/ack-em22/runtime.mjs';
import {PDP11_DEVICE, PDP11_LICENSE, downloadPdp11Disk, readPdp11Disk, runAckPdp11} from '../../lib/bw-lang/ack-pdp11.js';
import {ACK_8052_DEVICE, runAck8052Worker} from '../../lib/bw-lang/ack-8052.js';
import {runLinux68kWorker} from '../../lib/bw-lang/musashi.js';
import {
    cowgolCompilerAvailable, cowgolTargetForDevice, cowgolInAppAvailable, cowgolRunProfileFor,
    cowgolExampleRunProfile, cowgolCompilerLabel, cowgolApplicationAvailable, isCowgolEmTarget,
    cowgolEmExportRoute, cowgolEm22BootRoutes,
    COWGOL_APPLICATION_TARGETS, COWGOL_IN_APP_TARGETS, COWGOL_DOS_PROFILE
} from '../../lib/bw-lang/cowgol-compile.js';
import {picoBasicProfileCommands, picoBasicConsoleSpec} from '../../lib/bw-machines/pico-basic-source.js';
import {feProgramToC} from '../../lib/bw-lang/fe-target-c.js';
import {forthProgramToC} from '../../lib/bw-lang/forth-target-c.js';
import {fetchTclProgramC} from '../../lib/bw-lang/tcl-target-c.js';
import {setCircuitView, showCircuitDebugger} from '../../lib/bw-debug/debug-view.js';
import downloadBlob from '../../lib/download-blob.js';
import animationResourceMenuItems from 'scratch-vm/src/util/bw-animation-resource-menu.js';
import {conversionFailure} from '../../lib/bw-conversion-error.js';
import {isCrispBasicPseudocode, validateCrispBasicPseudocode, crispBasicModeError} from '../../lib/sb3-creator-crispbasic-mode.js';
import {portableBasicConsoleSource} from '../../lib/crispbasic-console-source.js';
import {pythonCodeProfiles, pythonCodeProfileAlternatives, selectedPythonCodeProfile,
    usesMicrobitPythonSimulator} from '../../lib/python-code-profiles.js';
import {CODE_AUTOSAVE_KEY as BW_AUTOSAVE_KEY} from '../../lib/hard-reload.js';
import {PORTABLE_GPIO_PROFILES} from 'bw-board/portable-gpio.js';
import {getCostumeDocument, inspectArtwork, applyArtwork, syncAnimationResources} from '../../lib/bw-artwork-bundle.js';
import {captureCodeArtwork, codeArtworkMatches, retainCodeArtwork,
    captureCodeArtworkRevision, codeArtworkRevisionMatches} from '../../lib/bw-code-artwork.js';

// The example sources — upstream's and the locally-authored games, kept in
// separate files so the upstream one stays synchronizable — are 266 KiB raw
// (51 KiB compressed) that the entry bundle carried for a picker on one tab.
// They are fetched when the no-device Tools menu opens (or when restored game
// controls need to identify their source). `loadExample` awaits the load
// itself, so a click that races the fetch still works.
let examples = {};
let examplesPending = null;
let examplesReady = false;
const loadExamples = () => {
    if (!examplesPending) {
        const pending = Promise.all([
            import(/* webpackChunkName: "pseudocode-examples" */ '../../lib/sb3-creator-examples.js'),
            import(/* webpackChunkName: "pseudocode-examples" */ '../../lib/sb3-creator-game-examples.js')
        ]).then(([upstreamExamples, gameExamples]) => {
            // Keep locally-authored games outside the upstream-synchronized examples file.
            examples = {...upstreamExamples.default, ...gameExamples.default};
            examplesReady = true;
            return examples;
        }).catch(error => {
            // A transient offline/cache miss must not poison every later Tools
            // open. Only clear the promise that actually failed: a future
            // retry may already have installed a new one.
            if (examplesPending === pending) examplesPending = null;
            throw error;
        });
        examplesPending = pending;
    }
    return examplesPending;
};

const DEVICE_BY_ID = {};
for (const g of DEVICE_GROUPS) for (const d of g.devices) DEVICE_BY_ID[d.id] = { ...d, core: g.core, group: g.label };

// i18n for the Code tab's own strings. The editor already exposes the current locale in redux
// (state.locales.locale); we pick en/de from this table (falling back to English). Values may be
// functions for interpolation. To add a language, add its column.
import {lowerableLines} from '../../lib/bw-fpga/pseudocode-expr.js';
import {getFpgaEnabled} from '../../lib/bw-fpga-preferences.js';
import {isSpike3Program, runSpike3OnVirtualHub} from '../../lib/spike3-python-run.js';
import {isSpikeExtensionLoaded, snapshotSpikePorts} from '../../lib/spike-port-snapshot.js';
import {createCodeRunFeedback} from '../../lib/spike-arena/code-run-feedback.js';
// Every yes/no question is awaited: `window.confirm` cannot block in the desktop/iOS app.
import {confirmAsync, promptAsync} from '../../lib/native-dialog.js';
import {mathWithRandom, runWithReplayedInput} from '../../lib/replay-input.js';
import {mountCrispBasicSdl} from '../../lib/crispbasic-sdl-session.js';
import {mountCompiledWasiDisplay} from '../../lib/compiled-wasi-display.js';
import {createCodeExecutionSession} from '../../lib/code-execution-session.js';
import {createP5CodeSession} from '../../lib/bw-lang/pascal-p5.js';
import {PASCUAL_EXPORT_ACTION, exportPascalDesktopC, pascualExportSummary, pascualTranslatorPath}
    from '../../lib/bw-lang/pascual-export.js';
import {JAVASCRIPT_WORKER_SOURCE, createPythonWorkerSource} from '../../lib/code-execution-workers.js';
import {announceMachineChange} from '../../lib/project-stop.js';
import AcademyPanel from './academy-panel.jsx';
import {academyLocale, academyUI} from '../../lib/academy-ui-text.mjs';
import {createAcademyAttempt, gradeAcademyOutput, gradeAcademyPrediction, academyRuntimeIdentity,
    normalizeAcademyAssistance}
    from '../../lib/academy-assessment.mjs';
import {loadAcademyProgress, saveAcademyProgress, appendAcademyAttempt, exportAcademyProgress}
    from '../../lib/academy-progress.mjs';
import {academyDisplaySource, exportAcademySource} from '../../lib/academy-export.mjs';
import {ACADEMY_RECOVERY_MAX_BYTES, parseAcademyRecovery, prepareAcademyRecoveryImport}
    from '../../lib/academy-recovery.mjs';
import {
    createCodeDocument, readCodeDocument, editCodeDocument, selectCodeDocumentLanguage,
    addCodeProjection, restoreCodeDocumentState, serializeCodeDocument,
    codeDocumentConversionRefusal, codeTargetFromSource, resolveCodeTarget, OWNED_CONSOLE_EXECUTION,
    PASCAL_P5_ACTION, pascalEditorText, applyPascalEditorText, adoptLegacyPascalProfile, pascalRunProfile, selectPascalRunProfile, selectPascalEngine, pascalRouteRefusal, savedPascalRunRoute, retainPascalExampleDrafts,
    selectPascalCrcProvider, DOS_SOURCE_LANGUAGES, isDosSourceLanguage
} from '../../lib/code-source-document.js';
// F10: an imported MakeCode project's own files, kept in the .sb3 and marked stale once the program changes.
import makeCodeOriginal from 'scratch-vm/src/serialization/bw-makecode-original.js';

// gui.jsx's tab order: the FPGA tab follows Circuit. Stated here because the
// handoff has to name a tab index and a wrong one silently switches to Sounds.
const FPGA_TAB_INDEX = 5;

// The upstream locale-keyed IntlProvider remounts the GUI when its language
// changes. Keep only an owned in-memory Academy handoff for that same VM; a
// page reload has no such handoff and uses the explicit saved-progress entry.
const academyWorkspaceHandoffs = new WeakMap();

const L10N = {
    en: {
        runSql: 'Run SQL',
        runLogo: 'Run Logo',
        logoEmCompiling: model => `Compiling Logo for ${model}…`,
        smallCRunHint: 'Build and run this source with Small-C on 8086 DOS.',
        tpasmAssemble: 'Assemble (TPASM)',
        tpasmRunHint: 'Cross-assemble this source in FreeDOS. Download PROG.HEX in Controller.',
        tinyasmAssemble: 'Assemble & Run (TinyASM)',
        tinyasmRunHint: 'Assemble this source inside FreeDOS on the 8086 XT. Output and assembler errors appear in Controller.',
        closeNotice: 'Close',
        cpmRunHint: 'Run the CP/M program. Edits build with hosted SDCC.',
        actionFiles: 'Files', actionPrograms: 'Program and export', actionExamples: 'Examples',
        fileMenuTitle: 'More Code controls',
        makeCircuit: '⚙ Make this a circuit',
        makeCircuitTitle: e => `Build "${e}" as logic gates in the FPGA tab — it is a boolean expression over 1-bit pins, so it needs no program to run`,
        makeCircuitWhy: 'This line is a boolean expression over 1-bit input pins, which is a circuit: no time, no variables, nothing to run.',
        loadExample: '📚 Load example…', loadExampleTitle: 'Load a built-in example',
        examplesLoading: 'Loading built-in examples…',
        examplesRetry: 'Built-in examples unavailable — retry',
        openFile: 'Open', openFileTitle: t => `Open a source file (${t})`,
        saveFile: 'Save', saveFileTitle: n => `Save this tab as ${n}`,
        exportMakeCode: '📦 MakeCode source',
        exportMakeCodeTitle: 'Download the original recovered MakeCode project files for the official editor or PXT CLI',
        openBad: e => `Don't know that file type (${e}).`,
        openDone: (f, t) => `Loaded ${f} into the ${t} tab`,
        mcReading: f => `Reading ${f}…`,
        downloadHex: 'Export firmware (.hex)…',
        microbitNeedFirmware: 'Pick a MicroPython .hex once (from python.microbit.org, or the one that came with the board) — it is kept for this session.',
        microbitFirmwareBad: f => `${f} is not an Intel HEX file.`,
        microbitHexReady: f => `${f} saved. Copy it onto the MICROBIT drive.`,
        microbitFlash: '⚡ flash the micro:bit',
        microbitFlashTitle: 'Program the board directly over WebUSB (micro:bit V2 only) — no drag-and-drop.',
        microbitFlashPrep: 'Building the .hex to flash…',
        microbitFlashPick: 'Pick your micro:bit in the browser prompt…',
        microbitFlashing: 'Flashing the micro:bit — leave it plugged in…',
        microbitFlashDone: n => `Flashed ${n} bytes. The micro:bit has reset and is running your program.`,
        arduboyRunning: f => `Running ${f} on the Arduboy console. Arrow keys move, Z is A, X is B.`,
        mcPython: (f, n) => `${f} carried a MicroPython program (${n}) — loaded, and the simulator can run it.`,
        mcMicrobit: (f, n) => `Imported "${n}" from ${f} — MakeCode micro:bit, translated to blocks.`,
        mcEv3: (f, n) => `Imported "${n}" from ${f} — MakeCode LEGO EV3, translated to EV3 blocks.`,
        mcCpx: (f, n) => `Imported "${n}" from ${f} — MakeCode Circuit Playground Express, translated to CPX blocks.`,
        mcPartial: (f, n, k) => `Imported "${n}" from ${f}. ${k} thing(s) from MakeCode have no equivalent here; each is marked "# unsupported" in the code.`,
        mcArcade: (f, n, s, c, button) => `Imported the Arcade game "${n}" from ${f}: ${s} sprite(s), ${c} costume(s). Press ${button} to build it.`,
        mcNoSource: (f, k) => `${f} is a ${k} file with no project source embedded in it — nothing to import.`,
        mcFailed: (f, e) => `Could not read ${f}: ${e}`,
        mcShare: '🔗 MakeCode…',
        mcShareTitle: 'Import a project from a MakeCode share link (arcade.makecode.com or makecode.microbit.org)',
        mcSharePrompt: 'Paste a MakeCode share link:',
        mcShareLoading: 'Fetching the shared project…',
        mcExport: '⬆ To MakeCode',
        mcExportTitle: 'Save this project as a native MakeCode project (.mkcd)',
        mcExportDone: (f, u, editor) => (u ?
            `Saved ${f} — drop it on ${editor} to open it there. ${u} block(s) had no MakeCode equivalent.` :
            `Saved ${f} — drop it on ${editor} to open it there.`),
        mcExportEmpty: 'Nothing to export — write some blocks first.',
        mcRun: '▶ Run in MakeCode simulator',
        mcRunTitle: 'Compile this MakeCode project with MakeCode\'s own compiler and run it in MakeCode\'s simulator — nothing is translated, so nothing is lost',
        mcRunCompiling: n => `Compiling ${n} with MakeCode…`,
        toolbarLanguages: 'Languages', moreLanguages: 'More languages',
        cardiacLanguage: 'CARDIAC decimal computer',
        cp1Language: 'Kosmos CP1 teaching language…',
        cp1Open: 'Open the Kosmos CP1 starter? This replaces the current circuit and CP1 source.',
        mcRunStarted: (n, t) => `${n} is running in MakeCode's ${({arcade: 'Arcade', calliopemini: 'Calliope mini', ev3: 'EV3', adafruit: 'Circuit Playground'})[t] || 'micro:bit'} simulator.`,
        mcFetched: list => ` Extensions fetched from GitHub for this build: ${list}.`,
        mcLicenceUnknown: 'licence not recognised',
        mcEmulate: '▶ Run on the emulated micro:bit V2',
        mcEmulateTitle: 'Compile this micro:bit project with MakeCode\'s own compiler onto the Bluetooth-free firmware bases and run the real image on LabWired\'s micro:bit V2 (nRF52833) in the Debug pane — the official base carries Nordic\'s SoftDevice, which the emulator never runs',
        mcEmulateBuilding: n => `Building ${n} for the emulated micro:bit V2…`,
        mcEmulateStarted: n => `${n} is running on the emulated micro:bit V2. See the LED matrix in Widgets and serial output in the Debug pane.`,
        mcEmulateNoBases: 'This build does not serve the micro:bit V2 emulator bases (npm run sync:makecode fetches them), or this project needs a package set they do not cover; the emulator never falls back to the official base.',
        mcEmulateRefused: m => `The emulator refused this firmware base: ${m}`,
        mcFirmware: '⤓ Firmware for the board',
        mcFirmwareTitle: 'Build the real firmware for this project\'s board (micro:bit or Calliope .hex, EV3, Circuit Playground or the chosen Arcade board .uf2), with the project inside so MakeCode can reopen it',
        mcFirmwareBuilding: n => `Building firmware for ${n}…`,
        mcFirmwareDone: f => `Saved ${f} — copy it onto the board's USB drive (MICROBIT, MINI, CPLAYBOOT, EV3) to flash it. MakeCode also opens it as a project.`,
        mcNoRuntime: 'MakeCode runtime files are unavailable in this build.',
        mcNoBase: u => `This project uses a C++ extension outside MakeCode's default set, and building its firmware needs MakeCode's cloud compiler. It still runs in the simulator; to flash it, open it on ${u}.`,
        mcBoardPick: 'Arcade board…',
        mcBoardTitle: 'The board to build this Arcade game\'s firmware for — MakeCode Arcade\'s own list of boards',
        mcBoardByChip: 'Other boards, by chip',
        mcBoardNone: 'Choose the Arcade board first: MakeCode Arcade builds firmware for one board at a time, and there is no firmware for "no board".',
        mcBoardFirmwareDone: (f, b) => `Saved ${f} for ${b} — put the board into its bootloader (usually: press reset twice) and copy the file onto the USB drive that appears. MakeCode also opens it as a project.`,
        cowgolRunBlocks: 'Run Cowgol on Scratch stage',
        cowgolRunBlocksTitle: 'Check Cowgol source and run it as Blocks on the Scratch stage',
        cowgolNoNativeRunner: 'Native Cowgol unavailable',
        cowgolNoNativeRunnerHint: 'This machine has no native Cowgol runner in this build. Select Scratch stage to run checked Cowgol.',
        cowgolRequiresStageSource: 'Scratch stage needs Cowgol source without hardware declarations.',
        mcUnsupportedTarget: t => `MakeCode ${t} projects are not something this build can compile (micro:bit and Arcade are).`,
        mcCompileErrors: (n, first) => `MakeCode found ${n} error(s): ${first}`,
        mcNothingToRun: 'Nothing to run — import a MakeCode project, or write blocks for a micro:bit.',
        mcBoardsCompiling: n => `Compiling ${n} boards with MakeCode…`,
        mcBoardsFirmwareBuilding: n => `Building firmware for ${n} boards…`,
        mcBoardsFirmwareDone: files => `Saved ${files.join(' and ')}: one file per board. Copy each onto its own board's USB drive (MICROBIT, MINI) to flash it.`,
        mcBoardsExportDone: files => `Saved ${files.join(' and ')}: one MakeCode project per board.`,
        mcBoardsStarted: names => `${names.join(' + ')} are running side by side in MakeCode's simulators, sharing one radio.`,
        mcBoardNotMakeCode: (board, device) => `Board "${board}" is a ${device || 'board with no device'}: only micro:bit and Calliope mini boards run together in MakeCode's simulators.`,
        mcBoardCompileErrors: (board, n, first) => `Board "${board}": MakeCode found ${n} error(s). ${first}`,
        arcRun: '▶ Run as MakeCode Arcade',
        arcRunTitle: 'Turn this Scratch project into a MakeCode Arcade game (sprites from their costumes, scripts as code) and run it in MakeCode\'s Arcade simulator',
        arcExport: '⬆ To MakeCode Arcade',
        arcExportTitle: 'Save this project as a MakeCode Arcade game that arcade.makecode.com opens',
        gameWeb: '⬆ Playable web game (.zip)',
        gameWebTitle: 'Export this project as an editable JavaScript game: open play.html in any browser',
        gamePy: '⬆ Python + pygame game (.zip)',
        gamePyTitle: 'Export this project as an editable Python game: pip install pygame, then python main.py',
        gameDone: (f, a) => `Saved ${f}.${a ? ` ${a} block kind(s) run approximately — see README.md in the zip.` : ''}`,
        gameRefused: r => `Not exported: these blocks have no game-runtime equivalent yet — ${r}`,
        arcDone: (f, u) => `Saved ${f} — drop it on arcade.makecode.com.${u ? ` ${u} block kind(s) have no Arcade counterpart (commented where they stood).` : ''}`,
        arcStarted: u => `Running as a MakeCode Arcade game.${u ? ` ${u} block kind(s) have no Arcade counterpart.` : ''}`,
        saveEmpty: 'Nothing to save — this tab is empty.',
        restored: t => `Restored your unsaved ${t}.`,
        loadCatalogTitle: 'Load a catalog example for this device',
        noChips: 'Scratch stage',
        codeInAppTarget: 'None / In-app (Scratch stage)',
        codeInAppCircuitSource: 'Opened the in-app editor. The original circuit source is still in Pseudocode.',
        searchExamples: 'Search examples…',
        catalogLoading: 'Loading example catalog…',
        catalogEmpty: 'No catalog examples for this device.',
        catalogNoMatch: 'No examples match that search.',
        catalogNoExamples: 'No examples for this machine and language.',
        catalogUnavailable: e => `Example catalog unavailable (${e})`,
        infoTitle: 'Click for info', infoAria: 'About the Code tab',
        matrixTitle: 'What runs where: every language on every chip, native or lowered, simulator or silicon',
        matrixAria: 'Show the language and device matrix', matrixInfoAria: 'Reach of this language on this board',
        matrixHeading: 'What runs where',
        matrixLegend: 'native = the language itself runs on the chip · lowered = read into the dialect and re-emitted as something the chip runs · sim / silicon = where the result can go · open = a named task, not yet',
        matrixCurrent: 'current choice',
        reference: 'reference', referenceTitle: l => `Reference for ${l}`,
        customArt: 'Custom sprite art', customArtTitle: 'Upload SVGs and bake them in as sprite costumes',
        toBlocks: '⇦ To blocks', toBlocksTitle: l => `Compile this ${l} into blocks`,
        fromBlocks: 'From blocks ⇨', fromBlocksTitle: 'Read the current blocks back into all languages',
        compactToBlocks: '⇦ Blocks', compactFromBlocks: 'Blocks ⇨',
        run: 'Run', runBasic: '▶ Run BASIC', runFe: '▶ Run fe', runTcl: '▶ Run Tcl', runForth: '▶ Run Forth', animationLabel: 'Animation', runViaBlocks: d => `▶ ${d} via blocks`,
        basicC99Compile: 'Compile BASIC', basicC99Compiling: 'Compiling BASIC to C99…',
        basicC99Emulate: 'Build C and emulate',
        basicEmCompiling: model => `Compiling BASIC for ${model}…`,
        basicEmDownload: model => `CrispBASIC · ${model} image`,
        basicC99Native: 'Native C99 source is ready. Save the C file for gcc, or use crispbasic compile to build a native executable.',
        basicC99Ready: 'C99 source is ready. The original BASIC is retained. Use the C build, flash or firmware actions for the selected target.',
        basicKim1ExportReady: 'KIM-1 C89 source downloaded. To build an Intel HEX image from the BASIC file, use crispbasic compile --target kim1.',
        basicC99Pico: 'Pico C99 source is ready. Build with crispbasic compile --target pico, then import its UF2/ELF. This requires the Pico SDK; the hosted SRAM compiler cannot build it.',
        runFeRiscv: '▶ fe on RISC-V', runTclRiscv: '▶ Tcl on RISC-V',
        runTclRiscvTitle: 'Build Jim Tcl with this program as C and run it on the RISC-V board', runForthRiscv: '▶ Forth on RISC-V',
        runForthRiscvTitle: 'Build zForth with this program as C and run it on the RISC-V board', runFeRiscvTitle: 'Build the fe interpreter with this program as C and run it on the RISC-V board',
        runViaBlocksTitle: 'Convert to blocks, then build them as C for the selected board in the debugger',
        nqcCompile: '⚙ Compile .rcx', nqcSend: '🧱 Send to RCX',
        nqcEmpty: 'Type some NQC first.',
        nqcNoCompiler: 'This build has no local NQC compiler.',
        nqcNoTower: 'No tower support here — the .rcx was saved instead. Send it with NQC, ' +
            'Bricx Command Center or firmdl3.',
        nqcSent: 'Sent to the brick.',
        nqcNote: 'NQC (Not Quite C) for the LEGO RCX, compiled in your browser — no network. ' +
            'Two units are easy to get silently wrong: motor power is 0-7, NOT a percentage ' +
            '(OUT_LOW is 1, OUT_HALF 3, OUT_FULL 7), and Wait() and PlayTone() take ' +
            'CENTISECONDS, so Wait(100) is one second. The brick needs LEGO firmware already ' +
            'loaded; nobody may redistribute it, so this app cannot supply it. A brick without ' +
            'firmware answers exactly like a brick that is switched off.',
        basicBudget: ms => `Stopped after ${(ms / 1000).toFixed(0)}s simulated time (endless loop?).`,
        basicInputExhausted: 'Program asked for INPUT but no more answers were provided.',
        basicNoPrompt: 'BASIC did not reach its ready prompt — the ROM may not have loaded.',
        basicLoading: 'Loading BASIC machine…',
        basicEngine: 'Engine', basicCrispEngine: 'CrispBASIC (in app)', basicZ80Engine: 'BBC BASIC Z80 (retro)',
        basicZ80Numbering: line => `BBC BASIC Z80 needs unique, increasing, unsigned whole-number line numbers on every statement (editor line ${line}). Enable Line numbers and regenerate the BASIC, or choose CrispBASIC.`,
        basicCrispLoading: 'Loading CrispBASIC…', basicCrispRunning: 'CrispBASIC is running.',
        basicCrispStopped: 'CrispBASIC stopped.', basicCrispStopping: 'Stopping CrispBASIC…',
        basicCrispReset: 'Reset', basicCrispResetDone: 'CrispBASIC reset.',
        basicCrispCompleted: code => code ? `Completed (exit ${code}).` : 'Completed.',
        basicCrispTimeout: 'CrispBASIC reached the 60-second run limit.',
        basicCrispOutputLimit: 'CrispBASIC reached the output limit.',
        basicCrispSimulationLimit: 'CrispBASIC reached a circuit simulation limit.',
        basicConnectCircuit: 'Connect Circuit',
        basicConnectCad: 'Connect CAD motors',
        basicConnectCadHint: 'Use the saved circuit–CAD motor connections. BASIC delays advance the circuit and CAD world together. Stop preserves the last completed physical state.',
        basicCircuitControllers: count => `Supported Circuit controllers (${count})`,
        basicCircuitHost: 'CrispBASIC runs in this browser and controls the simulated pins. Use the logical pin numbers below; only pins exposed by the loaded circuit are available.',
        basicCircuitBenchVoltage: 'bench voltage',
        basicPortableLibrary: 'Portable BASIC ↔ pseudocode',
        basicPortableHint: 'Use the qualified portable subset when switching between BASIC and pseudocode. Regenerate from blocks to apply this choice to generated BASIC. Circuit calls need Connect Circuit to run. Portable pseudocode retains its CrispBASIC requirement when saved; To blocks and other runtimes refuse it. Toggle reverses the requested output level. Unsupported operations are reported as conversion errors.',
        basicCrispError: 'CrispBASIC could not finish this program.',
        basicInputLine: 'Program input', basicInputKey: 'One character (empty for Enter)',
        basicInputSend: 'Send', basicInputEnd: 'End input',
        basicInputKeyError: 'Enter one Latin-1 character, or leave the field empty for Enter.',
        basicCrispScope: 'Text, input and basic VDU drawing. Connect Circuit enables digital pins and simulated time on the current circuit; Connect CAD motors also drives its connected mechanical joints. Physical hardware, files, graphics queries, sound and source debugging are unavailable. Runs stop after 60 seconds.',
        basic8086Building: 'Compiling BASIC for the 8086 in this browser…',
        basicRealDosBuilding: 'Compiling BASIC and preparing a real MS-DOS 2.0 boot disk…',
        basicRealDosFailed: (m) => `Could not prepare the MS-DOS boot disk: ${m}`,
        basicRealDosBooted: (n) => `Built ${n} bytes and booting real MS-DOS 2.0 — it runs PROG.COM at the A> prompt.`,
        basicEmpty: 'Enter a BASIC program to run.',
        basicUbasicRunning: 'Running your BASIC on the libre uBASIC interpreter on the DOS bench…',
        basicUbasicFailed: (m) => `The uBASIC (on DOS) route could not run: ${m}`,
        feRunning: 'Running your fe (Lisp) on the libre fe interpreter on the DOS bench…',
        feFailed: (m) => `The fe (Lisp on DOS) route could not run: ${m}`,
        forthCpmRunning: 'Starting zForth on CP/M…',
        forthCpmFailed: m => `Could not run zForth on CP/M: ${m}`,
        forthRunning: 'Running your Forth on zForth, a libre interpreter, on the DOS bench…',
        forthFailed: (m) => `The Forth (zForth on DOS) route could not run: ${m}`,
        tclRunning: 'Running your Tcl on Jim Tcl, a libre interpreter, on the DOS bench…',
        tclFailed: (m) => `The Tcl (Jim Tcl on DOS) route could not run: ${m}`,
        basic8086Refused: (m) => `The BASIC compiler refused this program: ${m}`,
        basic8086Failed: (m) => `The 8086 BASIC route could not run: ${m}`,
        apply: '✓ Apply art & convert to blocks', done: 'Done',
        applyTitle: n => `Assign a sprite to ${n} more file(s) first`,
        applyReady: 'Bake these costumes in and convert your code to blocks',
        doneTitle: 'Keep these costumes; they apply on the next ⇦ To blocks',
        needSprite: n => `${n} file(s) still need a sprite.`,
        svgFile: 'SVG file', sprite: 'Sprite', mode: 'Mode', chooseSprite: '— choose sprite —',
        notInCode: 'not in code', replaceCostume: 'replace costume', addFrame: 'add as frame',
        driverShim: 'driver: shim', driverRemote: 'driver: remote (bridge)', driverOnbrick: 'driver: on-brick',
        driverSim: 'driver: simulated board',
        driverTitle: 'Hardware-extension driver: shim (neutral) · remote (bridge over WebSocket) · on-brick (device transpiler). The program is driver-agnostic; this only swaps the driver.',
        asyncLabel: 'async', asyncTitle: 'await hardware calls (BLE is async) and make functions async',
        eventsLabel: 'events', eventsTitle: 'turn extension event hats (when button pressed …) into driver callbacks',
        stConverting: to => `Converting to ${to}…`, stCantShow: (to, e) => `Can't show as ${to}: ${e}`,
        stOpenUnconvertedTab: to => `Opened ${to} as a separate draft. The conversion report has the details.`,
        openEmptyTab: to => `Open an empty ${to} editor`,
        ackLoading: 'Preparing the compiler…',
        ackOpenLinked: 'Run linked EM image…',
        openNativeDos: 'Run DOS .COM…',
        openNativeCpm: 'Run CP/M .COM…',
        openNativePcXt: 'Boot PC/XT .IMG…',
        readingNativeProgram: 'Reading the program file…',
        ackReadingLinked: 'Reading the EM image…',
        ackLinkedExited: (label, status) => `${label} exited with status ${status}.`,
        stRegen: 'Regenerating…', stCompiling: 'Compiling…', stReading: 'Reading current project…',
        stLoadingPy: 'Loading Python (Skulpt)…', stError: e => `Error: ${e}`,
        deployPico: '🔌 Deploy to Pico',
        deployPicoTitle: 'Send this program to a real Raspberry Pi Pico over USB (MicroPython)',
        deployPicoDone: 'Deployed to the Pico — main.py is running (and survives reboot).',
        deployPicoSaved: 'This browser cannot talk to USB serial (Chrome or Edge can). Saved main.py instead — copy it to the Pico with Thonny, or `bw flash` from the sb3-creator CLI.',
        deployPicoFail: e => `Pico deploy failed: ${e}`,
        deployPicoNoPort: 'No Pico found on USB. Plug it in (a normal boot, not BOOTSEL) and try again.',
        picoSimNoFirmware: 'The Pico simulator firmware is not in this build. Run `npm run sync:picomicropython` and rebuild, then ▶ Run again.',
        picoSimStopped: 'Simulator stopped.',
        stop: 'Stop',
        codeInput: 'Program input', codeInputSend: 'Send',
        codeConsolePython: 'Python console · Skulpt', codeConsoleJs: 'JavaScript console',
        jsProgram: 'JavaScript generation', jsClassic: 'Classic source', jsConsole: 'Console program',
        jsGenerationHint: 'Choose the JavaScript generated from blocks or Pseudo. This setting preserves authored JavaScript.',
        jsConsoleHint: 'Console programs support input and waits. Keep editing and running this JavaScript; conversion back to blocks is unavailable.',
        codeStopped: 'Stopped.', codeNoOutput: '(no output)',
        cpmOutputTruncated: 'The console output was truncated.',
        codeTimeout: 'Stopped after 4 seconds of execution. Time spent waiting for input does not count.',
        codeOutputLimit: 'Stopped: the console output limit (65,536 characters) was reached.',
        codeLegacySimulator: 'Legacy simulator preview; worker Stop is not available for this route.',
        deployPicoBootsel: 'The Pico is in BOOTSEL mode — it needs MicroPython first. Flash a MicroPython UF2 onto the RPI-RP2 volume, then deploy again.',
        deployPicoNoC: 'Write or import C in the C tab first, then deploy.',
        deployPicoUf2Done: 'firmware.uf2 downloaded. Hold BOOTSEL, plug the Pico into USB (it mounts as the RPI-RP2 drive), and drag firmware.uf2 onto it — it flashes and reboots into your program.',
        deployPicoUf2Fail: e => `Pico UF2 build failed: ${e}`,
        flashBoard: '⚡ Flash to board',
        flashBoardTitle: 'Compile and write this program to a real board over USB serial',
        flashCompiling: 'compiling for the board…',
        flashing: 'flashing…',
        flashDone: n => `flashed ${n} bytes — the board is running it`,
        flashNoSerial: 'This browser cannot flash over USB (Chrome or Edge can). The compiled image was downloaded instead.',
        flashNoPort: 'No port chosen.',
        flashFail: e => `flashing failed: ${e}`,
        flashColdBoot: 'PULL THE POWER AND REAPPLY IT — a reset button will not do; the STC bootloader only answers after a cold power-on.',
        flashStm32Boot: 'Set BOOT0 HIGH and reset the board (the F030 breakout has a jumper), then pick the port — the ROM bootloader only listens then.',
        flashEepromHint: 'Pick the Ben Eater EEPROM programmer (running bweep.ino) — this burns the CHIP, not the 6502/Z80; move the chip to the board after.',
        flashIspHint: 'Pick the USBasp/USBISP programmer wired to the chip\'s 6-pin ICSP header (MOSI/MISO/SCK/RST/VCC/GND).',
        flashSwd: '⚡ Flash via SWD',
        flashSwdTitle: 'Flash over the debug port using a CMSIS-DAP probe (DAPLink, or a Pico running picoprobe) — no BOOT0, no reset',
        flashSwdHint: 'Pick the CMSIS-DAP probe wired to SWDIO/SWCLK/GND (a DAPLink board, or a Pico running picoprobe).',
        flashNoWebUsb: 'This browser cannot do WebUSB (Chrome or Edge can — they flash the USBasp directly, here, no extra software). The compiled .hex was downloaded so you can use any external programmer you already have.',
        flashNeedsProgrammer: d => `${d} has no serial bootloader — it needs an ISP/SPI programmer (or, for a 6502/Z80 breadboard, an EEPROM burner). Compiled image downloaded so you can use your own tool.`,
        stLoaded: 'Blocks loaded.',
        stWarn: w => `Loaded with warnings — ${w}`,
        foreverLoop: 'This project has a forever (game) loop, so it runs in the blocks — press the green flag to play it. For a text run, try an algorithmic example (quiz, operators, 2048, …).',
        cNote: 'C for the STC12 / 8051. Paste your own firmware and press ⇦ To blocks, or compile it to a .hex with stc-compiler.vercel.app. One 8051 gap to know: tone (set <buzzer> to N hz) has no STC12 driver yet — it compiles to a SILENT no-op on the 8051 (and on the Pico), with no error; only the Arduino/AVR build makes sound. On the 8086 the C compiles and runs locally (SmallerC + the in-browser assembler); drive the 8255’s pins with the port-I/O primitives bw_outb(port, value) and bw_inb(port) — cdecl, 16-bit args, caller cleans — the same ones the generated C uses. Keep scalar variables and parameters unsigned (word-wide), not unsigned char: reading a byte value makes SmallerC emit MOVZX, an 80386 instruction the 8086 assembler refuses.',
        basicNote: 'BBC BASIC runs in CrispBASIC, the restricted browser build of R.T. Russell’s BBCSDL interpreter. Choose BBC BASIC Z80 for the retro machine, or the 6502/8086 profiles for those targets. VDU rendering supports text and basic drawing; full graphics compatibility, graphics queries, files, sound and source debugging are unavailable in CrispBASIC. Connect Circuit exposes digital GPIO, simulated time, and bounded I²C and SPI on supported circuits. CrispLib examples use these operations for timed pulses and external analog converters. Conversion to blocks still supports only the reader’s documented subset. Multi-WHEN programs cannot be shown (BASIC is single-threaded).',
        asmNote: 'Write assembly or view the compiled listing. Source mode: write per-device assembly and assemble+run — the 6502/Z80/8086 benches boot the image directly. TWO ASSEMBLERS, and which one runs is always in the status line: 8086 assembly is built IN THIS BROWSER (no network, MASM syntax), while 8051/6502/Z80/AVR go to the hosted toolchain. Listing mode: generated read-only evidence, linked locally for bundled 8051 targets and explicitly hosted for unsupported targets. To blocks: 8086 assembly that ▶ Run on 8086 produced reads back; anything else is refused by name, with a count.',
        asmLifted: n => `${n} assembly statement(s) read back into the dialect`,
        asmLiftRefused: (why, n) => `Not read back: ${why}${n ? ` (${n} statement(s) before it were)` : ''}`,
        stCOneWay: 'That language cannot be compiled back to blocks.',
        // BASIC / ASM mode bar
        profile: 'Profile:', lineNumbers: 'Line numbers', alwaysOn6502: '(always on for 6502)',
        asmModeLabel: 'Mode:', asmSource: 'Source (editable)', asmListing: 'Listing (from compiler)',
        asmBlinkRunning: (machine, route) => `Blink 0 is running on ${machine} · ${route}`,
        asmExampleLabel: 'Example:', asmExamplePick: 'choose…',
        stcFirmwareLabel: 'Prebuilt firmware',
        stcFirmwareReplace: name => `Open "${name}"? This replaces the current project and circuit. Your ASM draft stays in Code.`,
        stcFirmwareLoading: 'Loading firmware and circuit…',
        stcFirmwareSources: 'Sources, patches and licences',
        asmExampleReplace: 'Replace what is in the assembly editor?',
        asmExampleLoaded: n => `Loaded "${n}". Press Assemble & Run to build it.`,
        assembleAndRun: '🔩 Assemble & Run',
        // WHICH ROUTE RAN is part of the answer, not a detail. One tab has
        // two assemblers (see lib/bw-asm/assemble-route.js) and a user who
        // cannot tell which one refused their program cannot act on the
        // refusal — a ca65 diagnostic and an 8086 AsmError read nothing
        // alike, and only one of the two needs the network.
        asmRouteLocal: 'in this browser', asmRouteHosted: 'by the hosted assembler',
        asmDialectLabel: 'Dialect:',
        asmDialectTitle: 'MASM or NASM syntax for the 8086 assembler. Auto reads the source and refuses when it sees both.',
        asmDialectNames: {auto: 'auto (detect)', masm: 'MASM', nasm: 'NASM'},
        asmDialectUsed: d => ` — ${d.toUpperCase()} syntax`,
        asmAssembling: r => `Assembling ${r}…`,
        asmBuiltBench: (n, r, m) => `Assembled ${n} bytes ${r} — booting the ${m} bench…`,
        asmBuiltOnly: (n, r, t) => `Assembled OK (${n} bytes, ${r}). Auto-run from ASM is wired for the 6502/Z80/8086 benches; for ${t} use the compile path.`,
        asmBuiltArm: (n, r, t) => `Assembled ${n} bytes of Intel HEX ${r} — running it on the ${t} simulator.`,
        arduboySourceTarget: 'This sketch uses Arduboy2. Select Arduboy to run it, or open a C example for the selected machine.',
        runCSpectrum: '▶ Run C on Spectrum',
        runCSpectrumTitle: 'Compile a standalone ROM with hosted SDCC and run it on the selected ZX Spectrum. Video and keyboard use the ULA. Standard output has no screen driver.',
        runCZ80: '▶ Run C on Z80',
        runCZ80Title: 'Compile this C for the Z80 bench (sdcc -mz80 on the hosted service) and boot it: ROM at $0000, RAM at $8000, the OUT latch and IN buffer on port 0.',
        runCZ80Building: 'Compiling C for the Z80 (hosted sdcc -mz80)…',
        runCZ80Built: (n) => `Built a ${n}-byte Z80 ROM — booting the Z80 bench…`,
        runCZ80Refused: (m) => `The Z80 C compiler refused this program: ${m}`,
        runCZ80Unavailable: (m) => `The Z80 C compiler is unavailable (it runs on the hosted service): ${m}`,
        asmSourceError: (r, m) => `Assembly errors (${r}): ${m}`,
        asmTransportError: (r, m) => `Assembler unreachable (${r}): ${m}`,
        asmWarnings: w => ` — ${w.length} warning(s): ${w.join('; ')}`,
        // The licence is the condition these examples ship under, so it is
        // rendered next to the picker and not buried in a notices file.
        asmCredit: a => `${a.author} · ${a.licence}`,
        asmCreditTitle: a => `Example programs by ${a.author}, ${a.licence}-licensed. Source: ${a.repo}`,
        basicInfoTitle: 'BASIC info', asmInfoTitle: 'ASM info',
        // micro:bit bar
        micropythonReadonly: 'Read-only — generated from your blocks for the micro:bit.',
        micropythonImported: 'Imported from a .hex — the simulator runs this as it is.',
        runOnSimulator: '▶ Run',
        toolbarLabel: 'Code editor toolbar (scrolls sideways)',
        openSpikeArena: '🪐 SPIKE arena',
        openSpikeArenaTitle: 'Explore a free virtual SPIKE sandbox or run a program in the arena challenges',
        spikeFirmwareRunTitle: 'Run the supported code subset in our simulation-only ARM firmware',
        runOnSpike3: '▶ Run on SPIKE 3 (Python)',
        runOnSpike3Title: 'Read this LEGO SPIKE App 3 Python program into SPIKE blocks and run them on the virtual SPIKE hub (and in the arena, when it is open)',
        spike3Console: 'SPIKE 3 Python console',
        spike3Stop: '■ Stop',
        spike3Running: 'Running on the virtual SPIKE hub…',
        spike3Stopped: 'Stopped.',
        spike3NoHub: 'The virtual SPIKE hub is not available in this build.',
        spike3NoConnect: 'Could not connect the SPIKE extension to the virtual hub.',
        spike3Unsupported: n => `${n} call(s) have no SPIKE block and were left out; each is marked "# unsupported" in the blocks' source.`,
        spike3Note: 'Note',
        spike3Error: 'Error',
        spike3Out: 'print',
        spike3Clear: 'Clear',
        runSpikeUsb: '▶ Run on SPIKE USB',
        probeSpikeUsb: 'Read USB ports',
        probeSpikeUsbTitle: 'Connect a physical LEGO USB hub and read which motors and sensors are attached to ports A–F. This does not inspect the virtual hub.',
        spikeUsbDirect: 'USB on this computer', spikeUsbBridge: 'USB via Mac on WLAN',
        spikeUsbRouteLabel: 'SPIKE USB route', dismissNotice: 'Dismiss notice',
        spikeUsbUrl: 'Mac bridge URL', spikeUsbToken: 'Bridge token',
        spikeUsbRunning: 'Streaming to the USB hub…',
        spikeUsbProbing: 'Reading USB hub ports…',
        spikeUsbDone: (firmware, ports) => `USB run complete (${firmware}). Ports: ${ports}`,
        spikeUsbFail: message => `SPIKE USB: ${message}`,
        debugOnSimulator: '🐞 Debug',
        debugLevelBlock: 'Block',
        debugLevelLine: 'Line',
        debugBlockHint: 'Block-level: steps block-by-block on the standard firmware — no extra download.',
        debugLineHint: 'Line-level: steps by source line with real variables & call stack (loads the settrace debug firmware, +6KB).',
        // device selector / maximize
        devicePlaceholder: 'Device…', deviceTitle: 'Target device — sets pin names, compile target and emulator',
        maximizeTitle: 'Maximize editor', restoreTitle: 'Restore panels',
        asmWriteFirst: 'Write assembly source first.',
        // Pseudocode → 8086, the offline path. The status line says where the
        // program was built as well as that it was, because "built" and
        // "built here, without the network" are different sentences and this
        // button's whole claim is the second one.
        run8086: '▶ Run on 8086',
        run8086Title: 'Turn these blocks into 8086 assembly in this browser and run it on the DOS bench — no network, no toolchain.',
        export8086Com: '⬇ .COM',
        export8086ComTitle: 'Download the assembled .COM — the exact assembler bytes (org 100h), to run under DOS or another 8086 emulator.',
        export8086Img: '⬇ .img',
        export8086ImgTitle: 'Download a bootable 1.44 MB floppy image that boots this program on real PC/XT hardware or another emulator.',
        export8086ComDone: n => `Saved the .COM (${n} bytes).`,
        export8086ImgDone: n => `Saved the bootable floppy image (${n} bytes).`,
        run8086Building: 'Lowering the blocks to 8086 assembly…',
        run8086Built: (n, b) => `Built ${n} bytes from ${b} block(s) in this browser — booting the 8086 DOS bench…`,
        run8086Refused: m => `The 8086 back end refused this program: ${m}`,
        run8086Failed: m => `Could not build for the 8086: ${m}`,
        run8086Empty: 'Write some pseudocode first.',
        runC8086: '▶ Run C on 8086',
        runC8086Title: 'Compile this C with SmallerC in this browser, assemble it here too, and run it on the DOS bench — no network, no toolchain.',
        runC8086Building: 'Compiling C for the 8086 in this browser…',
        runC8086Built: (n, r) => `Built ${n} bytes ${r} — booting the 8086 DOS bench…`,
        runC8086Refused: (r, m) => `The C compiler ${r} refused this program: ${m}`,
        runC8086Failed: (r, m) => `The 8086 C route (${r}) could not run: ${m}`,
        runC8086Empty: 'Write some C first.',
        runC8086Route: 'in this browser',
        runCRiscv: '▶ Run C on RISC-V',
        runCRiscvTitle: 'Compile this C and run it on the RV32IMA console. Pick the route: in the browser (a C subset, no server) or on the hosted service (full C).',
        runCRiscvRouteTitle: 'Where the C compiles: in the browser (shecc → wasm, a C subset, nothing leaves the page) or on the hosted service (a native gcc + picolibc — full C: floats, malloc, the standard library).',
        runCRiscvRouteBrowser: 'Browser · shecc (subset)',
        runCRiscvRouteServer: 'Server · gcc (full C)',
        runCRiscvBuilding: 'Compiling C for RISC-V…',
        runCRiscvBuilt: (n, segs, entry, compiler) =>
            `Built a ${n}-byte RISC-V image (${segs} segment${segs === 1 ? '' : 's'}, `
            + `entry 0x${entry.toString(16)}) with ${compiler} — booting the RV32IMA console…`,
        runCRiscvRefused: (m) => `The RISC-V C compiler refused this program: ${m}`,
        runCRiscvUnavailable: (m) => `The RISC-V C compiler is unavailable: ${m}`,
        runCRiscvEmpty: 'Write some C first.',
        runCRiscvTryServer: '▶ Try the full compiler (server)',
        runCRiscvTryServerTitle: 'The in-browser shecc compiles a subset of C. This program uses something it does not support — compile it on the hosted service (full gcc + picolibc) instead.',
        runSketch: '▶ Run sketch',
        runSketchTitle: 'Compile this C tab as an Arduino sketch — real C++: Serial, String, classes, the core\'s Wire/SPI/EEPROM/SoftwareSerial — on the hosted compiler, then run it on this board\'s simulator. Serial output appears in the debugger\'s serial console.',
        runSketchBuilding: 'Compiling the sketch with the Arduino core (hosted avr-gcc)…',
        runSketchBuilt: (n, libs, protos) =>
            `Built a ${n}-byte sketch with the Arduino core`
            + (libs.length ? ` and ${libs.join(', ')}` : '')
            + (protos ? ` (${protos} prototype${protos === 1 ? '' : 's'} generated, listed below)` : '')
            + ' — running it on the simulator.',
        runSketchRefused: (m) => `The Arduino compiler refused this sketch: ${m}`,
        runSketchUnavailable: (m) => `The Arduino compiler is unavailable (it runs on the hosted service): ${m}`,
        runSketchEmpty: 'Write a sketch first — setup() and loop().',
        runSketchBuiltArduboy: (n, libs) => `Built a ${n}-byte Arduboy sketch`
            + (libs.length ? ` with ${libs.join(', ')}` : '')
            + ' — running it on the Arduboy console. Arrow keys move, Z is A, X is B.',
        runSketchClockMismatch: (built, board) =>
            ` Note: the image was built for ${built} Hz but this board runs at ${board} Hz, so its timing will be off.`,
        // reference section headers
        h: {
            Structure: 'Structure', EventsHats: 'Events (hats)', Control: 'Control',
            ClonesBroadcasts: 'Clones & broadcasts', MotionLooks: 'Motion & Looks',
            DataLists: 'Data & lists', Expressions: 'Expressions', Conditions: 'Conditions',
            CustomBlocks: 'Custom blocks', PlaneteMaths: 'Planète Maths (extension)',
            ArraysVectors: 'Arrays & Vectors (extension)', SensingMore: 'Sensing & more',
            Statements: 'Statements', Declare: 'Declare (pseudocode tab)', Pins: 'Pins',
            Notes: 'Notes', Profiles: 'Profiles', LineNumbers: 'Line numbers', IO: 'I/O',
            Overview: 'Overview', Verbs: 'Verbs',
            Registers: 'Registers', Workflow: 'Workflow', Addressing: 'Addressing',
            I8086: '8086 (MASM, assembled here)'
        }
    },
    de: {
        cowgolRunBlocks: 'Cowgol auf Scratch-Bühne ausführen',
        cowgolRunBlocksTitle: 'Cowgol-Quelltext prüfen und als Blöcke auf der Scratch-Bühne ausführen',
        cowgolNoNativeRunner: 'Native Cowgol-Ausführung nicht verfügbar',
        cowgolNoNativeRunnerHint: 'Dieses Ziel hat in diesem Build keine native Cowgol-Ausführung. Wähle die Scratch-Bühne für geprüftes Cowgol.',
        cowgolRequiresStageSource: 'Die Scratch-Bühne benötigt Cowgol-Quelltext ohne Hardware-Deklarationen.',
        runSql: 'SQL ausführen',
        runLogo: 'Logo ausführen',
        logoEmCompiling: model => `Logo wird für ${model} kompiliert…`,
        smallCRunHint: 'Kompiliere und starte den Quelltext mit Small-C unter 8086-DOS.',
        tpasmAssemble: 'Assemblieren (TPASM)',
        tpasmRunHint: 'Assembliere diesen Quelltext in FreeDOS. Lade PROG.HEX im Controller herunter.',
        tinyasmAssemble: 'Assemblieren & starten (TinyASM)',
        tinyasmRunHint: 'Assembliere den Quelltext in FreeDOS auf dem 8086 XT. Die Ausgabe und Fehler erscheinen im Controller.',
        closeNotice: 'Schließen',
        cpmRunHint: 'Führe das CP/M-Programm aus. Änderungen werden mit dem SDCC-Dienst kompiliert.',
        actionFiles: 'Dateien', actionPrograms: 'Programm und Export', actionExamples: 'Beispiele',
        fileMenuTitle: 'Weitere Code-Bedienelemente',
        makeCircuit: '⚙ Daraus eine Schaltung bauen',
        makeCircuitTitle: e => `„${e}" im FPGA-Tab als Logikgatter bauen — ein boolescher Ausdruck über 1-Bit-Pins, der kein Programm zum Laufen braucht`,
        makeCircuitWhy: 'Diese Zeile ist ein boolescher Ausdruck über 1-Bit-Eingangspins, und das ist eine Schaltung: keine Zeit, keine Variablen, nichts auszuführen.',
        loadExample: '📚 Beispiel laden…', loadExampleTitle: 'Ein eingebautes Beispiel laden',
        examplesLoading: 'Eingebaute Beispiele werden geladen…',
        examplesRetry: 'Eingebaute Beispiele nicht verfügbar — erneut versuchen',
        openFile: 'Öffnen', openFileTitle: t => `Eine Quelldatei öffnen (${t})`,
        saveFile: 'Speichern', saveFileTitle: n => `Diesen Tab als ${n} speichern`,
        exportMakeCode: '📦 MakeCode-Quellcode',
        exportMakeCodeTitle: 'Die unveränderten, wiederhergestellten MakeCode-Projektdateien für den offiziellen Editor oder die PXT-CLI laden',
        openBad: e => `Unbekannter Dateityp (${e}).`,
        openDone: (f, t) => `${f} in den ${t}-Tab geladen`,
        mcReading: f => `${f} wird gelesen…`,
        downloadHex: 'Firmware exportieren (.hex)…',
        microbitNeedFirmware: 'Einmal eine MicroPython-.hex wählen (von python.microbit.org oder die vom Board) — sie bleibt für diese Sitzung gespeichert.',
        microbitFirmwareBad: f => `${f} ist keine Intel-HEX-Datei.`,
        microbitHexReady: f => `${f} gespeichert. Auf das MICROBIT-Laufwerk kopieren.`,
        microbitFlash: '⚡ micro:bit flashen',
        microbitFlashTitle: 'Das Board direkt über WebUSB programmieren (nur micro:bit V2) — kein Ziehen und Ablegen.',
        microbitFlashPrep: 'Die .hex zum Flashen wird erstellt…',
        microbitFlashPick: 'micro:bit in der Browser-Abfrage auswählen…',
        microbitFlashing: 'micro:bit wird geflasht — eingesteckt lassen…',
        microbitFlashDone: n => `${n} Bytes geflasht. Der micro:bit wurde zurückgesetzt und führt dein Programm aus.`,
        arduboyRunning: f => `${f} läuft auf der Arduboy-Konsole. Pfeiltasten bewegen, Z ist A, X ist B.`,
        mcPython: (f, n) => `${f} enthielt ein MicroPython-Programm (${n}) — geladen, der Simulator kann es ausführen.`,
        mcMicrobit: (f, n) => `„${n}" aus ${f} importiert — MakeCode micro:bit, in Blöcke übersetzt.`,
        mcEv3: (f, n) => `„${n}" aus ${f} importiert — MakeCode LEGO EV3, in EV3-Blöcke übersetzt.`,
        mcCpx: (f, n) => `„${n}" aus ${f} importiert — MakeCode Circuit Playground Express, in CPX-Blöcke übersetzt.`,
        mcPartial: (f, n, k) => `„${n}" aus ${f} importiert. Für ${k} Element(e) aus MakeCode gibt es hier keine Entsprechung; jede ist im Code mit „# unsupported" markiert.`,
        mcArcade: (f, n, s, c, button) => `Arcade-Spiel „${n}" aus ${f} importiert: ${s} Sprite(s), ${c} Kostüm(e). Mit „${button}" bauen.`,
        mcNoSource: (f, k) => `${f} ist eine ${k}-Datei ohne eingebetteten Projekt-Quelltext — nichts zu importieren.`,
        mcFailed: (f, e) => `${f} konnte nicht gelesen werden: ${e}`,
        mcShare: '🔗 MakeCode…',
        mcShareTitle: 'Ein Projekt über einen MakeCode-Freigabelink importieren (arcade.makecode.com oder makecode.microbit.org)',
        mcSharePrompt: 'MakeCode-Freigabelink einfügen:',
        mcShareLoading: 'Geteiltes Projekt wird geladen…',
        mcExport: '⬆ Zu MakeCode',
        mcExportTitle: 'Dieses Projekt als natives MakeCode-Projekt (.mkcd) speichern',
        mcExportDone: (f, u, editor) => (u ?
            `${f} gespeichert — auf ${editor} ablegen, um es dort zu öffnen. Für ${u} Block/Blöcke gibt es in MakeCode keine Entsprechung.` :
            `${f} gespeichert — auf ${editor} ablegen, um es dort zu öffnen.`),
        mcExportEmpty: 'Nichts zu exportieren — zuerst Blöcke schreiben.',
        mcRun: '▶ Im MakeCode-Simulator ausführen',
        mcRunTitle: 'Dieses MakeCode-Projekt mit dem MakeCode-eigenen Compiler übersetzen und im MakeCode-Simulator ausführen — es wird nichts umgewandelt, also geht nichts verloren',
        mcRunCompiling: n => `${n} wird mit MakeCode übersetzt…`,
        toolbarLanguages: 'Sprachen', moreLanguages: 'Weitere Sprachen',
        cardiacLanguage: 'CARDIAC-Dezimalrechner',
        cp1Language: 'Kosmos-CP1-Lernsprache…',
        cp1Open: 'Kosmos-CP1-Einstieg öffnen? Die aktuelle Schaltung und der CP1-Quelltext werden ersetzt.',
        mcRunStarted: (n, t) => `${n} läuft im MakeCode-Simulator (${({arcade: 'Arcade', calliopemini: 'Calliope mini', ev3: 'EV3', adafruit: 'Circuit Playground'})[t] || 'micro:bit'}).`,
        mcFetched: list => ` Für diesen Build von GitHub geladene Erweiterungen: ${list}.`,
        mcLicenceUnknown: 'Lizenz nicht erkannt',
        mcEmulate: '▶ Auf dem emulierten micro:bit V2 ausführen',
        mcEmulateTitle: 'Dieses micro:bit-Projekt mit dem MakeCode-eigenen Compiler auf die Bluetooth-freien Firmware-Basen übersetzen und das echte Image auf LabWireds micro:bit V2 (nRF52833) im Debug-Bereich ausführen — die offizielle Basis enthält Nordics SoftDevice, die der Emulator nie ausführt',
        mcEmulateBuilding: n => `${n} wird für den emulierten micro:bit V2 gebaut…`,
        mcEmulateStarted: n => `${n} läuft auf dem emulierten micro:bit V2. Die LED-Matrix ist in Widgets, die serielle Ausgabe im Debug-Bereich.`,
        mcEmulateNoBases: 'Dieser Build stellt die micro:bit-V2-Emulator-Basen nicht bereit (npm run sync:makecode lädt sie), oder das Projekt braucht einen Paketsatz, den sie nicht abdecken; der Emulator weicht nie auf die offizielle Basis aus.',
        mcEmulateRefused: m => `Der Emulator hat diese Firmware-Basis abgelehnt: ${m}`,
        mcFirmware: '⤓ Firmware für das Board',
        mcFirmwareTitle: 'Die echte Firmware für das Board dieses Projekts bauen (micro:bit oder Calliope .hex, EV3, Circuit Playground oder das gewählte Arcade-Board .uf2), mit dem Projekt darin, damit MakeCode es wieder öffnen kann',
        mcFirmwareBuilding: n => `Firmware für ${n} wird gebaut…`,
        mcFirmwareDone: f => `${f} gespeichert — auf das USB-Laufwerk des Boards kopieren (MICROBIT, MINI, CPLAYBOOT, EV3), um es zu flashen. MakeCode öffnet die Datei auch als Projekt.`,
        mcNoRuntime: 'Die MakeCode-Laufzeitdateien sind in diesem Build nicht verfügbar.',
        mcNoBase: u => `Dieses Projekt nutzt eine C++-Erweiterung außerhalb des MakeCode-Standardsatzes; seine Firmware braucht den Cloud-Compiler von MakeCode. Im Simulator läuft es trotzdem; zum Flashen auf ${u} öffnen.`,
        mcBoardPick: 'Arcade-Board…',
        mcBoardTitle: 'Das Board, für das die Firmware dieses Arcade-Spiels gebaut wird — die Board-Liste von MakeCode Arcade selbst',
        mcBoardByChip: 'Andere Boards, nach Chip',
        mcBoardNone: 'Zuerst das Arcade-Board wählen: MakeCode Arcade baut Firmware immer für ein bestimmtes Board, und für „kein Board“ gibt es keine Firmware.',
        mcBoardFirmwareDone: (f, b) => `${f} für ${b} gespeichert — das Board in seinen Bootloader bringen (meist: zweimal Reset drücken) und die Datei auf das erscheinende USB-Laufwerk kopieren. MakeCode öffnet die Datei auch als Projekt.`,
        mcUnsupportedTarget: t => `MakeCode-${t}-Projekte kann dieser Build nicht übersetzen (micro:bit und Arcade schon).`,
        mcCompileErrors: (n, first) => `MakeCode meldet ${n} Fehler: ${first}`,
        mcNothingToRun: 'Nichts auszuführen — ein MakeCode-Projekt importieren oder Blöcke für einen micro:bit schreiben.',
        mcBoardsCompiling: n => `${n} Boards werden mit MakeCode kompiliert…`,
        mcBoardsFirmwareBuilding: n => `Firmware für ${n} Boards wird gebaut…`,
        mcBoardsFirmwareDone: files => `${files.join(' und ')} gespeichert: eine Datei je Board. Jede auf das USB-Laufwerk ihres eigenen Boards kopieren (MICROBIT, MINI), um es zu flashen.`,
        mcBoardsExportDone: files => `${files.join(' und ')} gespeichert: ein MakeCode-Projekt je Board.`,
        mcBoardsStarted: names => `${names.join(' + ')} laufen nebeneinander in den MakeCode-Simulatoren und teilen sich einen Funkkanal.`,
        mcBoardNotMakeCode: (board, device) => `Board „${board}“ ist ein ${device || 'Board ohne Gerät'}: nur micro:bit und Calliope mini laufen gemeinsam in den MakeCode-Simulatoren.`,
        mcBoardCompileErrors: (board, n, first) => `Board „${board}“: MakeCode meldet ${n} Fehler. ${first}`,
        arcRun: '▶ Als MakeCode Arcade ausführen',
        arcRunTitle: 'Dieses Scratch-Projekt in ein MakeCode-Arcade-Spiel umwandeln (Figuren aus ihren Kostümen, Skripte als Code) und im MakeCode-Arcade-Simulator ausführen',
        arcExport: '⬆ Zu MakeCode Arcade',
        arcExportTitle: 'Dieses Projekt als MakeCode-Arcade-Spiel speichern, das arcade.makecode.com öffnet',
        gameWeb: '⬆ Spielbares Web-Spiel (.zip)',
        gameWebTitle: 'Dieses Projekt als bearbeitbares JavaScript-Spiel exportieren: play.html in jedem Browser öffnen',
        gamePy: '⬆ Python-+-pygame-Spiel (.zip)',
        gamePyTitle: 'Dieses Projekt als bearbeitbares Python-Spiel exportieren: pip install pygame, dann python main.py',
        gameDone: (f, a) => `${f} gespeichert.${a ? ` ${a} Blockart(en) laufen nur näherungsweise — siehe README.md im Zip.` : ''}`,
        gameRefused: r => `Nicht exportiert: Für diese Blöcke gibt es noch keine Spiel-Laufzeit — ${r}`,
        arcDone: (f, u) => `${f} gespeichert — auf arcade.makecode.com ablegen.${u ? ` Für ${u} Blockart(en) gibt es in Arcade keine Entsprechung (als Kommentar markiert).` : ''}`,
        arcStarted: u => `Läuft als MakeCode-Arcade-Spiel.${u ? ` Für ${u} Blockart(en) gibt es in Arcade keine Entsprechung.` : ''}`,
        saveEmpty: 'Nichts zu speichern — dieser Tab ist leer.',
        restored: t => `Nicht gespeicherter ${t} wiederhergestellt.`,
        loadCatalogTitle: 'Ein Katalog-Beispiel für dieses Gerät laden',
        noChips: 'Scratch-Bühne',
        codeInAppTarget: 'Ohne Maschine / In der App (Scratch-Bühne)',
        codeInAppCircuitSource: 'Der Editor läuft in der App. Der ursprüngliche Schaltungsquelltext bleibt im Pseudocode-Tab.',
        searchExamples: 'Beispiele suchen…',
        catalogLoading: 'Beispiel-Katalog wird geladen…',
        catalogEmpty: 'Keine Katalog-Beispiele für dieses Gerät.',
        catalogNoMatch: 'Keine Beispiele passen zur Suche.',
        catalogNoExamples: 'Keine Beispiele für diese Maschine und Sprache.',
        catalogUnavailable: e => `Beispiel-Katalog nicht verfügbar (${e})`,
        infoTitle: 'Für Infos klicken', infoAria: 'Über den Code-Tab',
        matrixTitle: 'Was läuft wo: jede Sprache auf jedem Chip, nativ oder übersetzt, Simulator oder Hardware',
        matrixAria: 'Sprach- und Geräte-Matrix anzeigen', matrixInfoAria: 'Reichweite dieser Sprache auf diesem Board',
        matrixHeading: 'Was läuft wo',
        matrixLegend: 'nativ = die Sprache selbst läuft auf dem Chip · übersetzt = in den Dialekt gelesen und als etwas ausgegeben, das der Chip nativ ausführt · Sim / Hardware = wohin das Ergebnis kann · offen = eine benannte Aufgabe, noch nicht',
        matrixCurrent: 'aktuelle Wahl',
        reference: 'Referenz', referenceTitle: l => `Referenz für ${l}`,
        customArt: 'Eigene Sprite-Grafik', customArtTitle: 'SVGs hochladen und als Sprite-Kostüme einbacken',
        toBlocks: '⇦ Zu Blöcken', toBlocksTitle: l => `Diesen ${l}-Code zu Blöcken kompilieren`,
        fromBlocks: 'Von Blöcken ⇨', fromBlocksTitle: 'Das aktuelle Projekt in alle Sprachen einlesen',
        compactToBlocks: '⇦ Blöcke', compactFromBlocks: 'Blöcke ⇨',
        run: 'Ausführen', runBasic: '▶ BASIC ausführen', runFe: '▶ fe ausführen', runTcl: '▶ Tcl ausführen', runForth: '▶ Forth ausführen', animationLabel: 'Animation', runViaBlocks: d => `▶ ${d} über Blöcke`,
        basicC99Compile: 'BASIC kompilieren', basicC99Compiling: 'BASIC wird nach C99 übersetzt…',
        basicC99Emulate: 'C bauen und emulieren',
        basicEmCompiling: model => `BASIC wird für ${model} kompiliert…`,
        basicEmDownload: model => `CrispBASIC · ${model}-Abbild`,
        basicC99Native: 'Nativer C99-Quelltext ist bereit. Als C-Datei für gcc speichern oder mit crispbasic compile eine ausführbare Datei bauen.',
        basicC99Ready: 'C99-Quelltext ist bereit. Das ursprüngliche BASIC bleibt erhalten. Die C-Aktionen zum Bauen, Flashen oder Laden der Firmware verwenden das gewählte Ziel.',
        basicKim1ExportReady: 'KIM-1-C89-Quelltext heruntergeladen. Mit crispbasic compile --target kim1 lässt sich aus der BASIC-Datei ein Intel-HEX-Abbild erzeugen.',
        basicC99Pico: 'Pico-C99-Quelltext ist bereit. Mit crispbasic compile --target pico bauen und UF2/ELF importieren. Dafür ist das Pico SDK nötig; der gehostete SRAM-Compiler kann es nicht bauen.',
        runFeRiscv: '▶ fe auf RISC-V', runTclRiscv: '▶ Tcl auf RISC-V',
        runTclRiscvTitle: 'Jim Tcl mit diesem Programm als C bauen und auf dem RISC-V-Board ausführen', runForthRiscv: '▶ Forth auf RISC-V',
        runForthRiscvTitle: 'zForth mit diesem Programm als C bauen und auf dem RISC-V-Board ausführen', runFeRiscvTitle: 'Den fe-Interpreter mit diesem Programm als C bauen und auf dem RISC-V-Board ausführen',
        runViaBlocksTitle: 'In Blöcke umwandeln und sie im Debugger als C für das gewählte Board bauen',
        nqcCompile: '⚙ .rcx kompilieren', nqcSend: '🧱 An RCX senden',
        nqcEmpty: 'Zuerst NQC eingeben.',
        nqcNoCompiler: 'Dieser Build hat keinen lokalen NQC-Compiler.',
        nqcNoTower: 'Hier gibt es keine Turm-Unterstützung — die .rcx wurde stattdessen ' +
            'gespeichert. Mit NQC, Bricx Command Center oder firmdl3 senden.',
        nqcSent: 'An den Baustein gesendet.',
        nqcNote: 'NQC (Not Quite C) für den LEGO RCX, im Browser kompiliert — ohne Netz. ' +
            'Zwei Einheiten werden leicht unbemerkt falsch: Motorleistung ist 0-7, KEIN ' +
            'Prozentwert (OUT_LOW ist 1, OUT_HALF 3, OUT_FULL 7), und Wait() und PlayTone() ' +
            'nehmen HUNDERTSTELSEKUNDEN, Wait(100) ist also eine Sekunde. Der Baustein braucht ' +
            'bereits geladene LEGO-Firmware; sie darf nicht weitergegeben werden, diese App ' +
            'kann sie also nicht liefern. Ein Baustein ohne Firmware antwortet genau wie ein ' +
            'ausgeschalteter.',
        basicBudget: ms => `Nach ${(ms / 1000).toFixed(0)}s simulierter Zeit angehalten (Endlosschleife?).`,
        basicInputExhausted: 'Programm hat INPUT erwartet, aber es waren keine weiteren Antworten vorhanden.',
        basicNoPrompt: 'BASIC hat seine Bereit-Eingabeaufforderung nicht erreicht — das ROM wurde möglicherweise nicht geladen.',
        basicLoading: 'BASIC-Maschine wird geladen…',
        basicEngine: 'Engine', basicCrispEngine: 'CrispBASIC (in der App)', basicZ80Engine: 'BBC BASIC Z80 (Retro)',
        basicZ80Numbering: line => `BBC BASIC Z80 benötigt für jede Anweisung eindeutige, aufsteigende, ganzzahlige Zeilennummern ohne Vorzeichen (Editorzeile ${line}). Zeilennummern aktivieren und BASIC neu erzeugen oder CrispBASIC wählen.`,
        basicCrispLoading: 'CrispBASIC wird geladen…', basicCrispRunning: 'CrispBASIC läuft.',
        basicCrispStopped: 'CrispBASIC gestoppt.', basicCrispStopping: 'CrispBASIC wird gestoppt…',
        basicCrispReset: 'Zurücksetzen', basicCrispResetDone: 'CrispBASIC zurückgesetzt.',
        basicCrispCompleted: code => code ? `Beendet (Exit ${code}).` : 'Beendet.',
        basicCrispTimeout: 'CrispBASIC hat die Laufzeitgrenze von 60 Sekunden erreicht.',
        basicCrispOutputLimit: 'CrispBASIC hat die Ausgabegrenze erreicht.',
        basicCrispSimulationLimit: 'CrispBASIC hat eine Grenze der Schaltungssimulation erreicht.',
        basicConnectCircuit: 'Schaltung verbinden',
        basicConnectCad: 'CAD-Motoren verbinden',
        basicConnectCadHint: 'Die gespeicherten Motorverbindungen zwischen Schaltung und CAD verwenden. BASIC-Wartezeiten treiben Schaltung und CAD-Welt gemeinsam voran. Stopp erhält den letzten abgeschlossenen physikalischen Zustand.',
        basicCircuitControllers: count => `Unterstützte Schaltungscontroller (${count})`,
        basicCircuitHost: 'CrispBASIC läuft in diesem Browser und steuert die simulierten Pins. Verwende die logischen Pinnummern unten; verfügbar sind nur die Pins der geladenen Schaltung.',
        basicCircuitBenchVoltage: 'Spannung der Schaltung',
        basicPortableLibrary: 'Portables BASIC ↔ Pseudocode',
        basicPortableHint: 'Beim Wechsel zwischen BASIC und Pseudocode die geprüfte portable Teilmenge verwenden. Für erzeugtes BASIC diese Auswahl mit „Aus Blöcken“ anwenden. Schaltungsaufrufe benötigen „Schaltung verbinden“. Portabler Pseudocode behält beim Speichern seine CrispBASIC-Anforderung; „Zu Blöcken“ und andere Laufzeiten lehnen ihn ab. Umschalten kehrt den angeforderten Ausgangspegel um. Nicht unterstützte Operationen werden als Konvertierungsfehler gemeldet.',
        basicCrispError: 'CrispBASIC konnte dieses Programm nicht beenden.',
        basicInputLine: 'Programmeingabe', basicInputKey: 'Ein Zeichen (leer für Eingabetaste)',
        basicInputSend: 'Senden', basicInputEnd: 'Eingabe beenden',
        basicInputKeyError: 'Ein Latin-1-Zeichen eingeben oder das Feld für die Eingabetaste leer lassen.',
        basicCrispScope: 'Text, Eingabe und einfache VDU-Zeichnungen. Schaltung verbinden aktiviert digitale Pins und simulierte Zeit; CAD-Motoren verbinden treibt zusätzlich die verbundenen mechanischen Gelenke an. Physische Hardware, Dateien, Grafikabfragen, Ton und Quelltext-Debugging sind nicht verfügbar. Läufe enden nach 60 Sekunden.',
        basic8086Building: 'Übersetze BASIC für den 8086 in diesem Browser…',
        basicRealDosBuilding: 'Übersetze BASIC und bereite eine echte MS-DOS-2.0-Bootdiskette vor…',
        basicRealDosFailed: (m) => `Die MS-DOS-Bootdiskette konnte nicht vorbereitet werden: ${m}`,
        basicRealDosBooted: (n) => `${n} Bytes erzeugt — starte echtes MS-DOS 2.0; es führt PROG.COM am A>-Prompt aus.`,
        basicEmpty: 'Gib ein BASIC-Programm zum Ausführen ein.',
        basicUbasicRunning: 'Führe dein BASIC mit dem freien uBASIC-Interpreter auf der DOS-Werkbank aus…',
        basicUbasicFailed: (m) => `Die uBASIC-(auf-DOS)-Route lief nicht: ${m}`,
        feRunning: 'Führe dein fe (Lisp) mit dem freien fe-Interpreter auf der DOS-Werkbank aus…',
        feFailed: (m) => `Die fe-(Lisp-auf-DOS)-Route lief nicht: ${m}`,
        forthCpmRunning: 'Starte zForth unter CP/M…',
        forthCpmFailed: m => `zForth unter CP/M konnte nicht ausgeführt werden: ${m}`,
        forthRunning: 'Führe dein Forth mit dem freien zForth-Interpreter auf der DOS-Werkbank aus…',
        forthFailed: (m) => `Die Forth-(zForth-auf-DOS)-Route lief nicht: ${m}`,
        tclRunning: 'Führe dein Tcl mit dem freien Jim-Tcl-Interpreter auf der DOS-Werkbank aus…',
        tclFailed: (m) => `Die Tcl-(Jim-Tcl-auf-DOS)-Route lief nicht: ${m}`,
        basic8086Refused: (m) => `Der BASIC-Compiler hat dieses Programm abgelehnt: ${m}`,
        basic8086Failed: (m) => `Die 8086-BASIC-Route lief nicht: ${m}`,
        apply: '✓ Grafik übernehmen & zu Blöcken', done: 'Fertig',
        applyTitle: n => `Weise erst ${n} weiteren Datei(en) ein Sprite zu`,
        applyReady: 'Diese Kostüme einbacken und den Code zu Blöcken umwandeln',
        doneTitle: 'Kostüme behalten; sie werden beim nächsten „⇦ Zu Blöcken” angewendet',
        needSprite: n => `${n} Datei(en) brauchen noch ein Sprite.`,
        svgFile: 'SVG-Datei', sprite: 'Sprite', mode: 'Modus', chooseSprite: '— Sprite wählen —',
        notInCode: 'nicht im Code', replaceCostume: 'Kostüm ersetzen', addFrame: 'als Bild hinzufügen',
        driverShim: 'Treiber: Shim', driverRemote: 'Treiber: Remote (Bridge)', driverOnbrick: 'Treiber: auf dem Stein',
        driverSim: 'Treiber: simuliertes Board',
        driverTitle: 'Hardware-Extension-Treiber: Shim (neutral) · Remote (Bridge über WebSocket) · auf dem Stein (Geräte-Transpiler). Das Programm ist treiberunabhängig; dies wechselt nur den Treiber.',
        asyncLabel: 'async', asyncTitle: 'Hardware-Aufrufe awaiten (BLE ist async) und Funktionen async machen',
        eventsLabel: 'events', eventsTitle: 'Extension-Event-Hats (wenn Knopf gedrückt …) in Treiber-Callbacks umwandeln',
        stConverting: to => `Wird zu ${to} umgewandelt…`, stCantShow: (to, e) => `Kann nicht als ${to} angezeigt werden: ${e}`,
        stOpenUnconvertedTab: to => `${to} wurde als separater Entwurf geöffnet. Details stehen im Umwandlungsbericht.`,
        openEmptyTab: to => `Leeren ${to}-Editor öffnen`,
        ackLoading: 'Compiler wird vorbereitet…',
        ackOpenLinked: 'Verknüpftes EM-Abbild ausführen…',
        openNativeDos: 'DOS-.COM ausführen…',
        openNativeCpm: 'CP/M-.COM ausführen…',
        openNativePcXt: 'PC/XT-.IMG starten…',
        readingNativeProgram: 'Programmdatei wird gelesen…',
        ackReadingLinked: 'EM-Abbild wird gelesen…',
        ackLinkedExited: (label, status) => `${label} wurde mit Status ${status} beendet.`,
        stRegen: 'Wird neu erzeugt…', stCompiling: 'Wird kompiliert…', stReading: 'Aktuelles Projekt wird gelesen…',
        stLoadingPy: 'Python wird geladen (Skulpt)…', stError: e => `Fehler: ${e}`,
        deployPico: '🔌 Auf Pico übertragen',
        deployPicoTitle: 'Dieses Programm per USB auf einen echten Raspberry Pi Pico übertragen (MicroPython)',
        deployPicoDone: 'Auf den Pico übertragen — main.py läuft (auch nach Neustart).',
        deployPicoSaved: 'Dieser Browser kann kein USB-Serial (Chrome oder Edge können es). main.py wurde stattdessen gespeichert — mit Thonny auf den Pico kopieren, oder `bw flash` aus der sb3-creator-CLI.',
        deployPicoFail: e => `Pico-Übertragung fehlgeschlagen: ${e}`,
        deployPicoNoPort: 'Kein Pico am USB gefunden. Anstecken (normaler Start, nicht BOOTSEL) und erneut versuchen.',
        picoSimNoFirmware: 'Die Pico-Simulator-Firmware fehlt in diesem Build. `npm run sync:picomicropython` ausführen und neu bauen, dann erneut ▶ ausführen.',
        picoSimStopped: 'Simulator gestoppt.',
        stop: 'Stopp',
        codeInput: 'Programmeingabe', codeInputSend: 'Senden',
        codeConsolePython: 'Python-Konsole · Skulpt', codeConsoleJs: 'JavaScript-Konsole',
        jsProgram: 'JavaScript-Erzeugung', jsClassic: 'Klassischer Quelltext', jsConsole: 'Konsolenprogramm',
        jsGenerationHint: 'Wählt die JavaScript-Erzeugung aus Blöcken oder Pseudo. Selbst bearbeitetes JavaScript bleibt erhalten.',
        jsConsoleHint: 'Konsolenprogramme unterstützen Eingaben und Wartezeiten. JavaScript kann bearbeitet und ausgeführt, aber nicht zurück in Blöcke umgewandelt werden.',
        codeStopped: 'Gestoppt.', codeNoOutput: '(keine Ausgabe)',
        cpmOutputTruncated: 'Die Konsolenausgabe wurde gekürzt.',
        codeTimeout: 'Nach 4 Sekunden Ausführung gestoppt. Wartezeit auf Eingaben zählt nicht mit.',
        codeOutputLimit: 'Gestoppt: Das Ausgabelimit der Konsole (65.536 Zeichen) wurde erreicht.',
        codeLegacySimulator: 'Bisherige Simulator-Vorschau; Worker-Stopp ist für diesen Weg nicht verfügbar.',
        deployPicoBootsel: 'Der Pico ist im BOOTSEL-Modus — er braucht zuerst MicroPython. Ein MicroPython-UF2 auf das RPI-RP2-Laufwerk kopieren, dann erneut übertragen.',
        deployPicoNoC: 'Zuerst C im C-Tab schreiben oder importieren, dann übertragen.',
        deployPicoUf2Done: 'firmware.uf2 heruntergeladen. BOOTSEL gedrückt halten, den Pico per USB anstecken (er erscheint als Laufwerk RPI-RP2) und firmware.uf2 darauf ziehen — er flasht und startet in dein Programm.',
        deployPicoUf2Fail: e => `Pico-UF2-Erstellung fehlgeschlagen: ${e}`,
        flashBoard: '⚡ Auf Platine flashen',
        flashBoardTitle: 'Dieses Programm kompilieren und per USB auf eine echte Platine schreiben',
        flashCompiling: 'wird für die Platine kompiliert…',
        flashing: 'wird geflasht…',
        flashDone: n => `${n} Bytes geflasht — die Platine führt es aus`,
        flashNoSerial: 'Dieser Browser kann nicht per USB flashen (Chrome oder Edge können es). Das kompilierte Abbild wurde stattdessen heruntergeladen.',
        flashNoPort: 'Kein Port gewählt.',
        flashFail: e => `Flashen fehlgeschlagen: ${e}`,
        flashColdBoot: 'STROM ZIEHEN UND WIEDER ANLEGEN — eine Reset-Taste genügt nicht; der STC-Bootloader antwortet nur nach einem Kaltstart.',
        flashStm32Boot: 'BOOT0 auf HIGH setzen und die Platine zurücksetzen (das F030-Board hat einen Jumper), dann den Port wählen — nur dann lauscht der ROM-Bootloader.',
        flashEepromHint: 'Den Ben-Eater-EEPROM-Programmer (mit bweep.ino) wählen — das brennt den CHIP, nicht den 6502/Z80; den Chip danach auf die Platine setzen.',
        flashIspHint: 'Den USBasp/USBISP-Programmer wählen, der am 6-poligen ICSP-Header des Chips hängt (MOSI/MISO/SCK/RST/VCC/GND).',
        flashSwd: '⚡ Über SWD flashen',
        flashSwdTitle: 'Über den Debug-Port mit einem CMSIS-DAP-Adapter flashen (DAPLink oder ein Pico mit picoprobe) — ohne BOOT0, ohne Reset',
        flashSwdHint: 'Den CMSIS-DAP-Adapter wählen, der an SWDIO/SWCLK/GND hängt (ein DAPLink-Board oder ein Pico mit picoprobe).',
        flashNoWebUsb: 'Dieser Browser kann kein WebUSB (Chrome oder Edge können es — sie flashen den USBasp direkt, hier, ohne Zusatzsoftware). Die kompilierte .hex wurde heruntergeladen, damit ein bereits vorhandenes externes Programmiergerät genutzt werden kann.',
        flashNeedsProgrammer: d => `${d} hat keinen seriellen Bootloader — es braucht einen ISP/SPI-Programmer (oder, für ein 6502/Z80-Steckbrett, ein EEPROM-Brenngerät). Kompiliertes Abbild heruntergeladen.`,
        stLoaded: 'Blöcke geladen.',
        stWarn: w => `Mit Warnungen geladen — ${w}`,
        foreverLoop: 'Dieses Projekt hat eine Endlosschleife (Spiel), es läuft daher in den Blöcken — klicke die grüne Flagge zum Spielen. Für einen Text-Lauf nimm ein algorithmisches Beispiel (Quiz, Operatoren, 2048, …).',
        cNote: 'C für den STC12 / 8051. Eigene Firmware einfügen und „⇦ Zu Blöcken” drücken, oder auf stc-compiler.vercel.app zu .hex kompilieren. Eine 8051-Lücke: tone (set <buzzer> to N hz) hat noch keinen STC12-Treiber — es kompiliert auf dem 8051 (und dem Pico) zu einem STILLEN No-op, ohne Fehler; nur der Arduino/AVR-Build erzeugt Ton. Auf dem 8086 wird das C lokal kompiliert und ausgeführt (SmallerC + der In-Browser-Assembler); die Pins des 8255 werden mit den Port-I/O-Primitiven bw_outb(port, value) und bw_inb(port) angesteuert — cdecl, 16-Bit-Argumente, der Aufrufer räumt auf — dieselben, die das erzeugte C nutzt. Skalare Variablen und Parameter unsigned (wortbreit) halten, nicht unsigned char: das Lesen eines Byte-Werts lässt SmallerC MOVZX erzeugen, eine 80386-Instruktion, die der 8086-Assembler ablehnt.',
        basicNote: 'BBC BASIC läuft in CrispBASIC, der eingeschränkten Browser-Version von R.T. Russells BBCSDL-Interpreter. Für die Retro-Maschine BBC BASIC Z80 wählen; 6502/8086 haben eigene Profile. Die VDU-Anzeige unterstützt Text und einfache Zeichnungen. Vollständige Grafikkompatibilität, Grafikabfragen, Dateien, Ton und Quelltext-Debugging sind in CrispBASIC nicht verfügbar. Schaltung verbinden stellt in unterstützten Schaltungen digitale GPIOs, simulierte Zeit sowie begrenzte I²C- und SPI-Übertragungen bereit. Die CrispLib-Beispiele verwenden diese Funktionen für zeitgesteuerte Impulse und externe Analogwandler. Die Umwandlung in Blöcke unterstützt weiterhin nur die dokumentierte Teilmenge des Readers. Multi-WHEN-Programme werden nicht dargestellt (BASIC ist einzel-threaded).',
        asmNote: 'Assembler schreiben oder kompiliertes Listing ansehen. Source-Modus: gerätespezifischen Assembler schreiben und assemblieren+ausführen — die 6502-/Z80-/8086-Werkbänke booten das Image direkt. ZWEI ASSEMBLER, und welcher lief, steht immer in der Statuszeile: 8086-Assembler wird IN DIESEM BROWSER gebaut (ohne Netz, MASM-Syntax), 8051/6502/Z80/AVR gehen an den gehosteten Dienst. Listing-Modus: erzeugter, schreibgeschützter Beleg, für gebündelte 8051-Ziele lokal gelinkt und für nicht unterstützte Ziele ausdrücklich gehostet. Zu Blöcken: 8086-Assembler, den ▶ Auf 8086 ausführen erzeugt hat, wird zurückgelesen; alles andere wird namentlich und gezählt abgelehnt.',
        asmLifted: n => `${n} Assembler-Anweisung(en) in den Dialekt zurückgelesen`,
        asmLiftRefused: (why, n) => `Nicht zurückgelesen: ${why}${n ? ` (${n} Anweisung(en) davor schon)` : ''}`,
        stCOneWay: 'Diese Sprache lässt sich nicht zu Blöcken zurückführen.',
        // BASIC / ASM mode bar
        profile: 'Profil:', lineNumbers: 'Zeilennummern', alwaysOn6502: '(immer an bei 6502)',
        asmModeLabel: 'Modus:', asmSource: 'Source (editierbar)', asmListing: 'Listing (vom Compiler)',
        asmBlinkRunning: (machine, route) => `LED 0 blinkt auf ${machine} · ${route}`,
        asmExampleLabel: 'Beispiel:', asmExamplePick: 'wählen…',
        stcFirmwareLabel: 'Fertige Firmware',
        stcFirmwareReplace: name => `„${name}“ öffnen? Dies ersetzt Projekt und Schaltung. Dein ASM-Entwurf bleibt im Code-Editor.`,
        stcFirmwareLoading: 'Firmware und Schaltung werden geladen…',
        stcFirmwareSources: 'Quellen, Änderungen und Lizenzen',
        asmExampleReplace: 'Inhalt des Assembler-Editors ersetzen?',
        asmExampleLoaded: n => `„${n}" geladen. Mit Assemblieren & Ausführen bauen.`,
        assembleAndRun: '🔩 Assemblieren & Ausführen',
        asmRouteLocal: 'in diesem Browser', asmRouteHosted: 'vom gehosteten Assembler',
        asmDialectLabel: 'Dialekt:',
        asmDialectTitle: 'MASM- oder NASM-Syntax für den 8086-Assembler. Auto liest die Quelle und lehnt ab, wenn beides vorkommt.',
        asmDialectNames: {auto: 'auto (erkennen)', masm: 'MASM', nasm: 'NASM'},
        asmDialectUsed: d => ` — ${d.toUpperCase()}-Syntax`,
        asmAssembling: r => `Assembliere ${r}…`,
        asmBuiltBench: (n, r, m) => `${n} Bytes assembliert ${r} — starte die ${m}-Werkbank…`,
        asmBuiltOnly: (n, r, t) => `Assembliert (${n} Bytes, ${r}). Auto-Start aus ASM ist für die 6502-/Z80-/8086-Werkbänke verdrahtet; für ${t} den Compile-Pfad nutzen.`,
        asmBuiltArm: (n, r, t) => `${n} Bytes Intel-HEX assembliert ${r} — läuft jetzt auf dem ${t}-Simulator.`,
        arduboySourceTarget: 'Dieser Sketch verwendet Arduboy2. Wähle Arduboy zum Ausführen oder öffne ein C-Beispiel für das gewählte System.',
        runCSpectrum: '▶ C auf dem Spectrum ausführen',
        runCSpectrumTitle: 'Eigenständiges ROM mit gehostetem SDCC kompilieren und auf dem gewählten ZX Spectrum ausführen. Grafik und Tastatur nutzen die ULA. Die Standardausgabe hat keinen Bildschirmtreiber.',
        runCZ80: '▶ C auf Z80 ausführen',
        runCZ80Title: 'Dieses C für die Z80-Werkbank übersetzen (sdcc -mz80 auf dem gehosteten Dienst) und starten: ROM ab $0000, RAM ab $8000, OUT-Latch und IN-Puffer auf Port 0.',
        runCZ80Building: 'C wird für den Z80 übersetzt (gehosteter sdcc -mz80)…',
        runCZ80Built: (n) => `Z80-ROM mit ${n} Byte gebaut — starte die Z80-Werkbank…`,
        runCZ80Refused: (m) => `Der Z80-C-Compiler hat dieses Programm abgelehnt: ${m}`,
        runCZ80Unavailable: (m) => `Der Z80-C-Compiler ist nicht erreichbar (er läuft auf dem gehosteten Dienst): ${m}`,
        asmSourceError: (r, m) => `Assembler-Fehler (${r}): ${m}`,
        asmTransportError: (r, m) => `Assembler nicht erreichbar (${r}): ${m}`,
        asmWarnings: w => ` — ${w.length} Warnung(en): ${w.join('; ')}`,
        asmCredit: a => `${a.author} · ${a.licence}`,
        asmCreditTitle: a => `Beispielprogramme von ${a.author}, Lizenz ${a.licence}. Quelle: ${a.repo}`,
        basicInfoTitle: 'BASIC-Info', asmInfoTitle: 'ASM-Info',
        // micro:bit bar
        micropythonReadonly: 'Nur-Lesen — aus deinen Blöcken für den micro:bit generiert.',
        micropythonImported: 'Aus einer .hex importiert — der Simulator führt das direkt aus.',
        runOnSimulator: '▶ Ausführen',
        toolbarLabel: 'Code-Editor-Werkzeugleiste (seitlich scrollbar)',
        openSpikeArena: '🪐 SPIKE-Arena',
        openSpikeArenaTitle: 'Eine freie virtuelle SPIKE-Arena erkunden oder ein Programm in den Arena-Aufgaben ausführen',
        spikeFirmwareRunTitle: 'Unterstützten Code in unserer ARM-Firmware für die Simulation ausführen',
        runOnSpike3: '▶ Auf SPIKE 3 ausführen (Python)',
        runOnSpike3Title: 'Dieses LEGO-SPIKE-App-3-Python-Programm in SPIKE-Blöcke übersetzen und auf dem virtuellen SPIKE-Hub ausführen (und in der Arena, wenn sie offen ist)',
        spike3Console: 'SPIKE-3-Python-Konsole',
        spike3Stop: '■ Stopp',
        spike3Running: 'Läuft auf dem virtuellen SPIKE-Hub …',
        spike3Stopped: 'Gestoppt.',
        spike3NoHub: 'Der virtuelle SPIKE-Hub ist in diesem Build nicht verfügbar.',
        spike3NoConnect: 'Die SPIKE-Erweiterung konnte sich nicht mit dem virtuellen Hub verbinden.',
        spike3Unsupported: n => `${n} Aufruf(e) haben keinen SPIKE-Block und wurden weggelassen; jeder ist im Blockquelltext mit „# unsupported“ markiert.`,
        spike3Note: 'Hinweis',
        spike3Error: 'Fehler',
        spike3Out: 'print',
        spike3Clear: 'Leeren',
        runSpikeUsb: '▶ Auf SPIKE über USB ausführen',
        probeSpikeUsb: 'USB-Ports lesen',
        probeSpikeUsbTitle: 'Einen physischen LEGO-USB-Hub verbinden und Motoren und Sensoren an A–F lesen. Dies prüft nicht den virtuellen Hub.',
        spikeUsbDirect: 'USB an diesem Computer', spikeUsbBridge: 'USB über Mac im WLAN',
        spikeUsbRouteLabel: 'SPIKE-USB-Verbindung', dismissNotice: 'Hinweis schließen',
        spikeUsbUrl: 'Mac-Bridge-URL', spikeUsbToken: 'Bridge-Token',
        spikeUsbRunning: 'Programm wird per USB übertragen…',
        spikeUsbProbing: 'USB-Hub-Ports werden gelesen…',
        spikeUsbDone: (firmware, ports) => `USB-Programm beendet (${firmware}). Ports: ${ports}`,
        spikeUsbFail: message => `SPIKE USB: ${message}`,
        debugOnSimulator: '🐞 Debuggen',
        debugLevelBlock: 'Block',
        debugLevelLine: 'Zeile',
        debugBlockHint: 'Block-Ebene: Schritt für Block auf der Standard-Firmware — kein Extra-Download.',
        debugLineHint: 'Zeilen-Ebene: Schritt für Quellzeile mit echten Variablen & Aufrufstapel (lädt die settrace-Debug-Firmware, +6KB).',
        // device selector / maximize
        devicePlaceholder: 'Gerät…', deviceTitle: 'Zielgerät — bestimmt Pinbenennung, Compile-Ziel und Emulator',
        maximizeTitle: 'Editor maximieren', restoreTitle: 'Panels wiederherstellen',
        asmWriteFirst: 'Schreibe zuerst Assembler-Quellcode.',
        run8086: '▶ Auf 8086 ausführen',
        run8086Title: 'Diese Blöcke in diesem Browser in 8086-Assembler übersetzen und auf der DOS-Werkbank ausführen — ohne Netz, ohne Toolchain.',
        export8086Com: '⬇ .COM',
        export8086ComTitle: 'Die assemblierte .COM herunterladen — die exakten Assembler-Bytes (org 100h), zum Ausführen unter DOS oder einem anderen 8086-Emulator.',
        export8086Img: '⬇ .img',
        export8086ImgTitle: 'Ein bootfähiges 1,44-MB-Diskettenabbild herunterladen, das dieses Programm auf echter PC/XT-Hardware oder einem anderen Emulator startet.',
        export8086ComDone: n => `.COM gespeichert (${n} Bytes).`,
        export8086ImgDone: n => `Bootfähiges Diskettenabbild gespeichert (${n} Bytes).`,
        run8086Building: 'Übersetze die Blöcke in 8086-Assembler…',
        run8086Built: (n, b) => `${n} Bytes aus ${b} Block/Blöcken in diesem Browser erzeugt — starte die 8086-DOS-Werkbank…`,
        run8086Refused: m => `Das 8086-Backend hat dieses Programm abgelehnt: ${m}`,
        run8086Failed: m => `Build für den 8086 fehlgeschlagen: ${m}`,
        run8086Empty: 'Schreibe zuerst Pseudocode.',
        runC8086: '▶ C auf 8086 ausführen',
        runC8086Title: 'Dieses C mit SmallerC in diesem Browser übersetzen, hier auch assemblieren und auf der DOS-Werkbank ausführen — ohne Netz, ohne Toolchain.',
        runC8086Building: 'Übersetze C für den 8086 in diesem Browser…',
        runC8086Built: (n, r) => `${n} Bytes ${r} erzeugt — starte die 8086-DOS-Werkbank…`,
        runC8086Refused: (r, m) => `Der C-Compiler ${r} hat dieses Programm abgelehnt: ${m}`,
        runC8086Failed: (r, m) => `Die 8086-C-Route (${r}) lief nicht: ${m}`,
        runC8086Empty: 'Schreibe zuerst C.',
        runC8086Route: 'in diesem Browser',
        runCRiscv: '▶ C auf RISC-V ausführen',
        runCRiscvTitle: 'Dieses C übersetzen und auf der RV32IMA-Konsole ausführen. Route wählen: im Browser (eine C-Teilmenge, ohne Dienst) oder auf dem gehosteten Dienst (vollständiges C).',
        runCRiscvRouteTitle: 'Wo das C übersetzt wird: im Browser (shecc → WASM, eine C-Teilmenge, nichts verlässt die Seite) oder auf dem gehosteten Dienst (natives gcc + picolibc — vollständiges C: Gleitkomma, malloc, die Standardbibliothek).',
        runCRiscvRouteBrowser: 'Browser · shecc (Teilmenge)',
        runCRiscvRouteServer: 'Server · gcc (voll. C)',
        runCRiscvBuilding: 'Übersetze C für RISC-V…',
        runCRiscvBuilt: (n, segs, entry, compiler) =>
            `${n}-Byte-RISC-V-Abbild erzeugt (${segs} Segment${segs === 1 ? '' : 'e'}, `
            + `Einsprung 0x${entry.toString(16)}) mit ${compiler} — starte die RV32IMA-Konsole…`,
        runCRiscvRefused: (m) => `Der RISC-V-C-Compiler hat dieses Programm abgelehnt: ${m}`,
        runCRiscvUnavailable: (m) => `Der RISC-V-C-Compiler ist nicht verfügbar: ${m}`,
        runCRiscvEmpty: 'Schreibe zuerst C.',
        runCRiscvTryServer: '▶ Vollen Compiler versuchen (Server)',
        runCRiscvTryServerTitle: 'Das eingebaute shecc übersetzt eine Teilmenge von C. Dieses Programm nutzt etwas, das es nicht unterstützt — übersetze es stattdessen auf dem gehosteten Dienst (volles gcc + picolibc).',
        runSketch: '▶ Sketch ausführen',
        runSketchTitle: 'Diesen C-Tab als Arduino-Sketch übersetzen — echtes C++: Serial, String, Klassen, die Wire/SPI/EEPROM/SoftwareSerial-Bibliotheken des Cores — auf dem gehosteten Compiler, dann auf dem Simulator dieses Boards ausführen. Serielle Ausgaben erscheinen in der seriellen Konsole des Debuggers.',
        runSketchBuilding: 'Sketch wird mit dem Arduino-Core übersetzt (gehosteter avr-gcc)…',
        runSketchBuilt: (n, libs, protos) =>
            `Sketch mit ${n} Byte mit dem Arduino-Core gebaut`
            + (libs.length ? ` und ${libs.join(', ')}` : '')
            + (protos ? ` (${protos} Prototyp${protos === 1 ? '' : 'en'} erzeugt, unten aufgeführt)` : '')
            + ' — er läuft jetzt auf dem Simulator.',
        runSketchRefused: (m) => `Der Arduino-Compiler hat diesen Sketch abgelehnt: ${m}`,
        runSketchUnavailable: (m) => `Der Arduino-Compiler ist nicht erreichbar (er läuft auf dem gehosteten Dienst): ${m}`,
        runSketchEmpty: 'Schreibe zuerst einen Sketch — setup() und loop().',
        runSketchBuiltArduboy: (n, libs) => `Arduboy-Sketch mit ${n} Byte gebaut`
            + (libs.length ? ` mit ${libs.join(', ')}` : '')
            + ' — er läuft jetzt auf der Arduboy-Konsole. Pfeiltasten bewegen, Z ist A, X ist B.',
        runSketchClockMismatch: (built, board) =>
            ` Hinweis: Das Abbild wurde für ${built} Hz gebaut, dieses Board läuft aber mit ${board} Hz — das Timing stimmt daher nicht.`,
        // reference section headers
        h: {
            Structure: 'Struktur', EventsHats: 'Events (Hats)', Control: 'Steuerung',
            ClonesBroadcasts: 'Klone & Nachrichten', MotionLooks: 'Bewegung & Aussehen',
            DataLists: 'Daten & Listen', Expressions: 'Ausdrücke', Conditions: 'Bedingungen',
            CustomBlocks: 'Eigene Blöcke', PlaneteMaths: 'Planète Maths (Extension)',
            ArraysVectors: 'Arrays & Vektoren (Extension)', SensingMore: 'Fühlen & mehr',
            Statements: 'Anweisungen', Declare: 'Deklarieren (Pseudocode-Tab)', Pins: 'Pins',
            Notes: 'Hinweise', Profiles: 'Profile', LineNumbers: 'Zeilennummern', IO: 'Ein/Ausgabe',
            Overview: 'Übersicht', Verbs: 'Verben',
            Registers: 'Register', Workflow: 'Arbeitsablauf', Addressing: 'Adressierung',
            I8086: '8086 (MASM, hier assembliert)'
        }
    }
};
const pickLocale = loc => (loc && L10N[String(loc).slice(0, 2)] ? String(loc).slice(0, 2) : 'en');

const CATALOG_BATCH_SIZE = 48;
const CATALOG_PREFETCH_PX = 120;

const CatalogScrollEnd = ({onReach}) => {
    const sentinel = React.useRef(null);
    React.useLayoutEffect(() => {
        const node = sentinel.current;
        const root = node.parentElement;
        if (typeof IntersectionObserver !== 'function') {
            const check = () => {
                if (root.scrollHeight - root.clientHeight - root.scrollTop <= CATALOG_PREFETCH_PX) onReach();
            };
            root.addEventListener('scroll', check, {passive: true});
            window.addEventListener('resize', check);
            check();
            return () => {
                root.removeEventListener('scroll', check);
                window.removeEventListener('resize', check);
            };
        }
        let active = true;
        const observer = new IntersectionObserver(entries => {
            if (active && entries.some(entry => entry.isIntersecting)) onReach();
        }, {root, rootMargin: `0px 0px ${CATALOG_PREFETCH_PX}px 0px`});
        observer.observe(node);
        return () => {
            active = false;
            observer.disconnect();
        };
    }, [onReach]);
    return <div ref={sentinel} aria-hidden="true" style={{gridColumn: '1 / -1', height: 1}} />;
};

/**
 * "Pseudocode" editor tab: the full SB3 Creator tool inside the editor.
 *  - load a built-in example
 *  - a collapsible syntax reference
 *  - upload SVGs and bake them in as sprite costumes
 *  - compile pseudocode into blocks and load it into the running VM
 *  - "From blocks": decompile the running project back into pseudocode (two-way)
 */

// Grouped catalogue of built-in examples (mirrors the standalone app).
const GROUPS = [
    {label: 'Games', items: [
        // The old shape-only Snake/Pong/Tetris/etc. mechanics remain available
        // in sb3-creator-examples.js for compiler regression coverage, but they
        // are not finished games and therefore do not belong in this gallery.
        // A game enters here only after an authored-art, onboarding, objective,
        // feedback, touch-control and live-VM audit.
        ['g2048', '✨ Nova Grid'],
        ['sigil_grid', '☀️ Sigil Grid'],
        ['vector_seven', '🏓 Vector Seven'],
        ['reactor_ricochet', '⚡ Reactor Ricochet'],
        ['flux_vault', '🔷 Flux Vault'],
        ['neon_circuit', '💡 Neon Circuit'],
        ['canal_command', '🚢 Canal Command'],
        ['sky_skim', '🪽 Skyline Swoop'],
        ['missile_ballet', '✈️ Contrail Panic'],
        ['orbit_ward', '🛡️ Aegis Arc'],
        ['chroma_code', '💎 Prism Lock'],
        ['fusion_foundry', '☄️ Core Cascade'],
        ['rooftop_relay', '🏃 Neon Relay'],
        ['twinwall', '🪩 Rift Rally'],
        ['turbo_chicane', '🏁 Slipstream Circuit'],
        ['abyss_rescue', '🤿 Abyss Lift'],
        ['specter_sweep', '🔮 Wardlight'],
        ['moonlight_heist', '🐭 Pantry Prowl'],
        ['cloud_court', '🏐 Nimbus Volley'],
        ['ember_dojo', '⚔️ Ember Parry'],
        ['lockstep_lagoon', '🌊 Tidegate Rush'],
        ['rink_riot', '🏒 Blue-Line Breaker'],
        ['rim_reactor', '🏀 Orbit Hoops'],
        ['comet_cup', '☄️ Comet Strikers'],
        ['trench_signal', '🛸 Echo Trench'],
        ['whisker_switch', '🐭 Whisker Relay'],
        ['spiral_circuit', '🌀 Helix Rush'],
        ['lilyway_rescue', '🐸 Moonbank Hop'],
        ['rotor_rogue', '🏍️ Crosswind Courier'],
        ['prism_spire', '🏗️ Lumen Stack'],
        ['shard_sheriff', '🩸 Plasma Posse'],
        ['halo_foundry', '🛡️ Halo Lockdown'],
        ['corridor_kestrel', '🛸 Carrier Kestrel'],
        ['thunder_volley', '⚡ Skycourt Surge'],
        ['cascade_pair', '🌈 Chromafall Reactor'],
        ['mooncoil_odyssey', '🌙 Cratercoil'],
        ['cinder_thrust', '🚀 Magma Lift'],
        ['triple_bingo', '🎲 Triple Bingo']
    ]},
    {label: 'Demos', items: [
        ['game', '🎯 Complete Game'], ['art', '🎨 Digital Art'], ['physics', '⚡ Physics Demo'],
        ['animation', '🎞️ Animation & Sound'], ['educational', '📚 Educational Tool']
    ]},
    {label: 'Language basics', items: [
        ['motion', 'Motion'], ['looks', 'Looks'], ['sound', 'Sound'], ['pen', 'Pen'],
        ['sensing', 'Sensing'], ['control', 'Control'], ['operators', 'Operators']
    ]},
    {label: 'Extensions', items: [
        ['planetemaths', '🧮 Planète Maths'], ['arrays', '📐 Arrays & Vectors']
    ]},
    // The examples for the C target. Everything above is a Scratch program and compiles to
    // C only as "no equivalent" warnings; these declare real pins and build on SDCC.
    {label: 'Hardware (STC12 / 8051)', items: [
        ['stc_blink', '💡 Blink two LEDs'], ['stc_button', '🔘 Button'],
        ['stc_potentiometer', '🎛️ Potentiometer (ADC)'],
        ['stc_two_scripts', '⏱️ Two scripts at once'], ['stc_pwm_fade', '🌗 PWM fade']
    ]},
    // The 8086 examples compile to ASSEMBLY through our own assembler rather
    // than to C — there is no ia16 compiler in the service and this tier does
    // not need one. `i8086_blink` is deliberately the STC blink with its
    // DEVICE line changed and its two 8051-only lines removed, because that
    // is the claim the whole tier rests on.
    {label: 'Hardware (8086)', items: [
        ['i8086_blink', '💡 Blink, reseated from the 8051'],
        ['i8086_keypad', '⌨️ Keypad on an 8255'],
        ['i8086_events', '⏱️ Four scripts, preemptive'],
        ['i8086_analog', '🎛️ Analog in (ADC0809)'],
        ['i8086_counter', '🔢 Eight-digit display']
    ]}
];

// Section header keys map to L10N.h — the code snippet items stay English (they ARE code).
const SYNTAX = [
    ['Structure', ['SPRITE Name:', 'STAGE:', 'GLOBAL score / LOCAL hp', 'LIST inventory',
        'SHAPE rect 16 90 / circle 18', 'SHAPE art skyline-swoop/bird',
        'SHAPE polygon 20 0 40 40 0 40 #f53',
        'COSTUME walk2 / BACKDROP night', 'SOUND jump 660', '# comment']],
    ['EventsHats', ['WHEN flag clicked:', 'WHEN space key pressed:', 'WHEN sprite clicked:',
        'WHEN I receive "go":', 'WHEN I start as a clone:']],
    ['Control', ['FOREVER:', 'REPEAT 10:', 'REPEAT UNTIL x > 5:', 'IF cond THEN: / ELSE:',
        'wait until cond', 'stop all / stop this script']],
    ['ClonesBroadcasts', ['create clone of myself', 'create clone of Bullet', 'delete this clone',
        'broadcast "go"', 'broadcast "go" and wait']],
    ['MotionLooks', ['move 10 steps', 'go to x: 0 y: 0', 'glide 1 secs to x: 50 y: 0',
        'point towards mouse-pointer', 'set size to 80 / set ghost effect to 50']],
    ['DataLists', ['set score to 0', 'change score by 1', 'add 5 to nums',
        'delete all of nums', 'replace item 1 of nums with 9']],
    ['Expressions', ['(a + b) * c, 7 mod 3', 'pick random 1 to 10', 'round x, sqrt of x',
        '"Score: " join score', 'x position, size, timer, answer']],
    ['Conditions', ['a > b, a <= b, a = b', 'cond and cond / or / not cond',
        'touching Sprite / touching color #ff0000', 'key space pressed? / mouse down?', 'nums contains 3']],
    ['CustomBlocks', ['DEFINE draw box (col) (row):', 'DEFINE FAST render: (warp)',
        '<flag> = boolean parameter', 'call: draw box 3 4', 'params in body: go to x: col y: row']],
    ['PlaneteMaths', ['factorial of 5', 'sum of digits of 123', 'min of a and b / max of a and b',
        '2 to the power of 8', 'pi, euler', 'x is multiple of 3']],
    ['ArraysVectors', ['new array "v" = [1,2,3]  (0-based)', 'new array "v" = range 1 to 5',
        'push x to array "v" / set item i of array "v" to x', 'item i of array "v" / sum of array "v"',
        'largest / smallest / length / mean of array "v"', 'array "v" contains x / array "v" as text']],
    ['SensingMore', ['x position of Player', 'current year, day of week',
        'distance to mouse-pointer', 'set drag mode draggable', 'play note 60 for 0.5 beats, set tempo to 120']]
];

// What each tab is, as a FILE. Every tab can now be opened from and saved to
// disk, so each needs an extension, a MIME type and a default basename.
// `.py` is claimed by two tabs; openBwFile resolves that in favour of the tab
// you are already on, else the first match here (python).
/**
 * The MakeCode boards this build runs (their runtime is served under
 * static/makecode/<pxt target id>/ by sync-makecode-runtime), and the firmware a
 * native build writes. Kept here rather than imported, because the runtime
 * module is loaded on demand only (test/makecode-ui-contract); the lists must
 * agree with pxt-runtime.js MAKECODE_BOARDS, which a test checks.
 */
const MAKECODE_RUNNABLE = ['microbit', 'calliopemini', 'ev3', 'adafruit', 'arcade'];
const MAKECODE_FIRMWARE = {microbit: 'hex', calliopemini: 'hex', ev3: 'uf2', adafruit: 'uf2', arcade: 'uf2'};
// Arcade firmware is per BOARD (pxt-runtime.js arcadeBoards): the picker's value.
const arcadeBoardKey = b => `${b.variant}:${b.name}`;
const MAKECODE_EDITOR = {microbit: 'https://makecode.microbit.org/', calliopemini: 'https://makecode.calliope.cc/',
    ev3: 'https://makecode.mindstorms.com/', adafruit: 'https://makecode.adafruit.com/', arcade: 'https://arcade.makecode.com/'};

const CODE_FILES = {
    logo: {ext: 'lgo', mime: 'text/plain', base: 'square'},
    sql: {ext: 'sql', mime: 'text/plain', base: 'query'},
    pseudocode:  {ext: 'bw',  mime: 'text/plain',      base: 'program'},
    python:      {ext: 'py',  mime: 'text/x-python',   base: 'program'},
    javascript:  {ext: 'js',  mime: 'text/javascript', base: 'program'},
    c:           {ext: 'c',   mime: 'text/x-csrc',     base: 'program'},
    basic:       {ext: 'bas', mime: 'text/plain',      base: 'program'},
    asm:         {ext: 'asm', mime: 'text/plain',      base: 'program'},
    // main.py is not a preference: it is the name the Pico and the micro:bit
    // boot, and what deployToPico already hands over on non-Chromium.
    micropython: {ext: 'py',  mime: 'text/x-python',   base: 'main'},
    // NQC's own extension. The MIME is C's because NQC is a C dialect and
    // every editor on earth already highlights it that way; the EXTENSION is
    // not, because `nqc` is what the compiler, Bricx Command Center and
    // twenty-five years of example code expect to see.
    nqc:         {ext: 'nqc', mime: 'text/x-csrc',     base: 'program'},
    // fe (rxi), a tiny Lisp run as fe.exe on the DOS bench (DOS_TOOLCHAINS 'fe').
    fe:          {ext: 'fe',  mime: 'text/plain',      base: 'program'},
    forth:       {ext: 'fth', mime: 'text/plain',      base: 'program'},
    pascal:      {ext: 'pas', mime: 'text/plain', base: 'program'},
    'pascal-m':  {ext: 'pas', mime: 'text/plain', base: 'program'},
    modula2:     {ext: 'mod', mime: 'text/plain', base: 'program'},
    'ack-basic': {ext: 'bas', mime: 'text/plain', base: 'program'},
    fortran:     {ext: 'f',   mime: 'text/plain', base: 'program'},
    occam:       {ext: 'ocm', mime: 'text/plain', base: 'program'},
    algol68:     {ext: 'a68', mime: 'text/plain', base: 'program'},
    'ack-em44':  {ext: 'e',   mime: 'text/plain', base: 'program'},
    'ack-em22':  {ext: 'e',   mime: 'text/plain', base: 'program'},
    cowgol:      {ext: 'cow', mime: 'text/plain',      base: 'program'},
    tcl:         {ext: 'tcl', mime: 'text/plain',      base: 'program'}
};
const CODE_ACCEPT = [...new Set(Object.values(CODE_FILES).map(f => `.${f.ext}`)), '.s', '.lst', '.lg'].join(',');

// The pseudocode buffer used to be the only thing kept across reloads, and it
// was kept wrong: the editor's onChange (setActiveCode) CLEARS every buffer
// except the one being typed in, so editing any other tab drove pseudocode to
// '' and wiped the save. Track the ACTIVE buffer instead — that is the one the
// user is actually working in, and it is never emptied by that rule.
// Code-tab languages most people never need: they stay out of the language row
// until chosen from its "+" menu (remembered per browser), opened, or written in.
const BW_OPTIONAL_LANGS = [['fe', 'λ fe', 'Lisp (fe: DOS, or any board via blocks)'], ['tcl', '○ Tcl', 'Tcl (Jim: DOS, or any board via blocks)'], ['forth', '🔺 Forth', 'Forth (zForth: DOS or CP/M, or via Blocks)'], ['cowgol', '🐄 Cowgol', 'Cowgol'],
    ['pascal', 'Pascal', 'ACK Pascal'], ['modula2', 'Modula-2', 'ACK Modula-2'],
    ['fortran', 'Fortran', 'ACK Fortran'], ['occam', 'Occam', 'ACK Occam'], ['algol68', 'Algol 68S', 'ACK Algol 68S'],
    ['ack-em22', 'EM22', 'ACK EM22 modules'], ['ack-em44', 'EM44', 'ACK EM44 modules'],
    ['nqc', 'NQC', 'NQC · LEGO RCX'], ['sql', 'SQL', 'SQLite (DOS)'], ['logo', 'Logo', 'Berkeley Logo (DOS)']];
const BW_EXTRA_LANGS_KEY = 'bw-code-extra-languages';
const readExtraLangs = () => {
    try {
        const saved = JSON.parse(localStorage.getItem(BW_EXTRA_LANGS_KEY) || '[]');
        return Array.isArray(saved) ? saved.filter(l => BW_OPTIONAL_LANGS.some(([id]) => id === l)) : [];
    } catch { return []; }
};

const LANG_LABEL = {'pascal-m': 'Pascal-M', ...Object.fromEntries(Object.entries(ACK_SOURCE_LANGUAGES).map(([id, meta]) => [id, meta.label])), logo: 'Logo', sql: 'SQL', pseudocode: 'Pseudocode', python: 'Python', javascript: 'JavaScript', c: 'C', basic: 'BASIC', asm: 'ASM', micropython: 'micro:bit', nqc: 'NQC', fe: 'fe (Lisp)', tcl: 'Tcl', forth: 'Forth', cowgol: 'Cowgol'};

const DEVICE_HELP = {
    microbit: 'Run MicroPython in the right-hand micro:bit simulator, use its A/B buttons and sensor sliders, or download a .hex for a real board.',
    calliopemini: 'Uses the micro:bit-compatible MicroPython editor and simulator. P0–P20 programs retarget directly; MakeCode Calliope imports keep the Calliope device identity.',
    arcade: 'Runs games on the 160×120 console in the right pane. Arrow keys and the on-screen pad move; Space/Z are A/B.',
    pybadge: 'Runs the Arcade game on a PyBadge-shaped 160×128 console with A/B, D-pad, NeoPixels, light and tilt controls.',
    'pybadge-lc': 'Runs the Arcade game on the compact PyBadge LC console. Its virtual GPIO keeps code runnable without inventing physical breakout pins.',
    samd51: 'Targets the generic ATSAMD51J19 pin vocabulary. It has no invented board peripherals; choose PyBadge for its screen, controls and sensors.',
    arduboy: 'Runs games on the Arduboy console: open an existing ATmega32U4 .hex, or write an Arduboy2 sketch in the C tab and press ▶ Run sketch (compiled as C++ on the hosted service).',
    pico: 'Compiles bare-metal RP2040 code for the emulator, or deploys MicroPython main.py to a mounted Pico.',
    eater6502: 'Builds for the breadboard 6502 workstation: W65C22 VIA, ACIA serial, keyboard, OLED or VGA circuits and debugger.',
    z80: 'Builds for the Z80 bench with OUT0–OUT7 and IN0–IN7 latch/buffer pins and its machine debugger.',
    stm32f030: 'Compiles and emulates the light-tier STM32F030 target. Serial bootloader and SWD flashing actions appear for pseudocode.',
    esp8266: 'Writes C for the ESP8266 (GP0–GP5, GP12–GP15) against the blob-free esp8266js runtime and runs its flash image in the ESP8266 emulator: pins, waits, print, PWM and tone; no analog input.',
    default: 'Choose examples written for this exact board, edit code, convert supported constructs to Blocks, then run, emulate or flash using the actions shown for the target.'
};

const hasArcadeConsole = device => ['arcade', 'pybadge', 'pybadge-lc', 'samd51'].includes(device);

const deviceHelp = id => DEVICE_HELP[id] || (/^(arduino|atmega|attiny)/.test(id || '') ?
    'Uses the AVR pin vocabulary and emulator. Open an example for this exact board; serial-bootloader targets also offer Flash to board.' :
    (/^stc/.test(id || '') ?
        'Compiles 8051/STC pseudocode, runs it in the chip emulator and offers the STC serial ISP flashing path.' : DEVICE_HELP.default));

// Languages you can compile back INTO blocks. C joined them once cToPseudocode landed:
// it reads both our own emitted C (which carries an `@bw` marker header, so the round-trip
// is exact) and hand-written firmware (pins from `#define LED1 P1_0`, polarity from the
// `LED_ON 0` idiom — every inference reported as a warning, never guessed silently).
// The one thing it will not do is invert the cooperative-scheduler form; it says so.
// DEVICE_CHIP_LABELS imported from ../../lib/device-labels.js
// fe and Tcl read and write through bw-lang/fe.js and bw-lang/tcl.js (Tcl
// keeps what blocks cannot say as raw blocks; fe refuses it by name).
const loadPascalCrcSources = () => import(
    /* webpackChunkName: "bw-pascal-crc-providers" */ '../../lib/pascal-crc-provider-source.js');
const TWO_WAY = new Set(['pseudocode', 'python', 'javascript', 'c', 'basic', 'fe', 'tcl', 'forth', 'cowgol']);

/**
 * The DOS-interpreter languages' halves, loaded on demand: the module's
 * default export reads the tab's text into pseudocode; `generate` turns a
 * project into the tab's text,
 * or into a comment block naming why it cannot (each language's own comment
 * syntax, so the refusal is still a valid file to open).
 */
const DOS_LANG = {
    cowgol: {
        load: () => import(/* webpackChunkName: "bw-lang-cowgol" */ '../../lib/bw-lang/cowgol.js'),
        generate: (m, proj) => {
            const r = m.generateCowgol(proj);
            // A comment-only refusal is a valid empty Cowgol program. Keep the
            // source buffer on failure so To blocks cannot replace it with PASS.
            if (!r.ok) throw new Error((r.reasons || []).join(' · ') || 'Cowgol generation was refused.');
            // The producer includes its signed-int32 range qualification in the
            // generated header, so that advice travels with copied source too.
            return r.cowgol;
        }
    },
    fe: {
        load: () => import(/* webpackChunkName: "bw-lang-fe" */ '../../lib/bw-lang/fe.js'),
        generate: (m, proj) => {
            const r = m.generateFe(proj);
            return r.ok ? r.fe : `; === Cannot show as fe ===\n${r.reasons.map(s => '; ' + s).join('\n')}\n`;
        }
    },
    tcl: {
        load: () => import(/* webpackChunkName: "bw-lang-tcl" */ '../../lib/bw-lang/tcl.js'),
        generate: (m, proj) => {
            const r = m.generateTcl(proj);
            return r.ok ? r.tcl : `# === Cannot show as Tcl ===\n${r.reasons.map(s => '# ' + s).join('\n')}\n`;
        }
    },
    forth: {
        load: () => import(/* webpackChunkName: "bw-lang-forth" */ '../../lib/bw-lang/forth.js'),
        generate: (m, proj) => {
            const r = m.generateForth(proj);
            return r.ok ? r.forth : `( === Cannot show as Forth === )\n${r.reasons.map(s => `( ${s} )`).join('\n')}\n`;
        }
    }
};
/** The fe/Tcl buffers for From blocks: the open tab's text if it is one, the
 * others empty (they re-derive when opened, as after ⇦ To blocks). */
const dosLangBuffersFor = async (proj, openLang) => {
    const out = {};
    for (const [lang, d] of Object.entries(DOS_LANG)) out[lang] = lang === openLang ? d.generate(await d.load(), proj) : '';
    return out;
};

/**
 * ONE-WAY IS NOT THE SAME AS READ-ONLY, and the two were conflated because
 * every one-way tab so far happened to be generated output: the MicroPython
 * preview and the ASM listing are things the app WROTE, so making them
 * read-only was right by accident.
 *
 * NQC is one-way — there is no NQC-to-blocks front end — and yet it is the
 * tab you are meant to TYPE in. So the question the editor asks is no longer
 * "can this round-trip" but "is this mine to edit", which is what it should
 * have been asking all along.
 */
const EDITABLE_ONE_WAY = (lang, asmMode) =>
    lang === 'nqc' || lang === 'pascal-m' || isDosSourceLanguage(lang) || isAckSourceLanguage(lang) ||
    (lang === 'asm' && asmMode === 'source');

const representationNotice = (lang, asmMode, locale) => {
    const de = /^de/i.test(locale || '');
    if (lang === 'nqc') return de ?
        'Editierbarer NQC-Quelltext • lokal kompilieren und an den RCX senden • kein Rückweg zu Blöcken' :
        'Editable NQC source • compile locally and send to an RCX • no reverse conversion to Blocks';
    if (ACK_SOURCE_LANGUAGES[lang]?.model) return de ?
        `Editierbares ${LANG_LABEL[lang]}-Modul • ACK-C-Laufzeit` :
        `Editable ${LANG_LABEL[lang]} module • ACK C runtime`;
    if (lang === 'micropython') return de ?
        'Generierte schreibgeschützte Vorschau • Blöcke → micro:bit Python • kein Rückweg' :
        'Generated read-only preview • Blocks → micro:bit Python • no reverse conversion';
    if (lang === 'asm') {
        if (asmMode === 'listing') return de ?
            'Generiertes schreibgeschütztes Listing • Compiler → ASM • kein Rückweg zu Blöcken' :
            'Generated read-only listing • compiler → ASM • no reverse conversion to Blocks';
        return de ?
            'Editierbarer ASM-Quelltext • assemblieren und ausführen • kein Rückweg zu Blöcken' :
            'Editable ASM source • assemble and run • no reverse conversion to Blocks';
    }
    const name = LANG_LABEL[lang] || lang;
    return de ?
        `Editierbarer ${name}-Quelltext • Umwandlung zu/von Blöcken nur für die unterstützte Teilmenge • Warnungen prüfen` :
        `Editable ${name} source • converts to/from Blocks only for the supported subset • review warnings`;
};

const classifyConversionWarnings = warnings => {
    const unsupported = [];
    const changed = [];
    for (const warning of warnings || []) {
        const text = String(warning);
        if (/unsupported|not represent|cannot|could not|no sprite named/i.test(text)) unsupported.push(text);
        else changed.push(text);
    }
    return {unsupported, changed};
};

// What the Python / JavaScript front-ends actually support (shown as the reference
// when those tabs are active, so you know what round-trips to blocks).
// Section header keys map to L10N.h — code snippets stay English (they ARE code).
const SUPPORTED = {
    python: [
        ['Structure', ['def when_flag_clicked():', 'def do_myblock(a, b):', 'x = 0 / xs = []  (module state)', 'when_flag_clicked()  (run)']],
        ['Control', ['if / elif / else:', 'while cond:  →  repeat until', 'while True:  →  forever', 'for _ in range(n):', 'return  →  stop this script']],
        ['Statements', ['x = expr  /  x += expr', 'print(x)  →  say', 'x = input(p)  →  ask', 'xs.append/insert/clear', 'del xs[i-1]  /  xs[i-1] = v']],
        ['Expressions', ['+ - * / %,  a == b → =', 'and / or / not', '_eq(a, b) (loose =)', 'random.randint(a, b)', 'len(x), math.floor(x), str()/int()']]
    ],
    javascript: [
        ['Structure', ['function when_flag_clicked() {}', 'function do_myblock(a, b) {}', 'let x = 0;  let xs = [];', 'when_flag_clicked();  // run']],
        ['Control', ['if / else', 'while (cond)  →  repeat until', 'while (true)  →  forever', 'for (let i=0; i<n; i++)', 'return;  →  stop this script']],
        ['Statements', ['x = expr;  /  x += expr;', 'console.log(x)  →  say', 'prompt(p)  →  ask', 'xs.push/splice, xs.length', 'xs[i-1] = v']],
        ['Expressions', ['+ - * / %,  === → =', '&& / || / !', '_eq(a, b), _rand(a, b)', 'String()/Number()', 'Math.floor(x), arr[i-1]']]
    ],
    c: [
        ['Declare', ['DEVICE STC12C5A60S2', 'CLOCK 11059200  /  CLOCK 12 MHz',
            'PIN led = P1.0 OUTPUT ACTIVE LOW', 'PIN pot = P1.3 ANALOG   (ADC n is on P1.n)', 'PIN btn = P3.2 INPUT']],
        ['Pins', ['turn on led / turn off led', 'set led high / set led low', 'toggle led', 'read pot   (reporter or condition)']],
        ['Control', ['WHEN flag clicked:  → one script, or', 'several → cooperative tasks',
            'FOREVER / REPEAT n / REPEAT UNTIL', 'IF … THEN / ELSE', 'wait n seconds, wait until, stop']],
        ['Notes', ['Timer 0 at FOSC/12 — never a cycle-counted delay',
            'ACTIVE LOW: “turn on” writes a 0', 'variables are 16-bit ints',
            'motion/looks/sound → /* comments */', 'chips: stc12c5a60s2 · stc12c5a16s2 · stc89c52(rc) · stc15f2k60s2']]
    ],
    basic: [
        ['Profiles', ['BBC BASIC (default): REPEAT/UNTIL, PROC, TIME',
            '6502 BASIC: GOTO, PEEK/POKE, two-char names']],
        ['LineNumbers', ['On (default): 10 REM … / 20 LET … / 30 GOTO',
            'Off (BBC structured): no numbers, IF/ENDIF, WHILE/ENDWHILE',
            '6502 BASIC always uses line numbers']],
        ['Control', ['FOR/NEXT, REPEAT/UNTIL (BBC), WHILE/WEND (6502)',
            'IF/THEN/ELSE/ENDIF (structured) or IF … GOTO (numbered)',
            'PROC/ENDPROC (BBC custom blocks)']],
        ['IO', ['PRINT, INPUT (ask)', 'REM (comments)',
            'Refusals: multi-WHEN, pen, clones → shown as reasons']]
    ],
    asm: [
        ['Workflow', ['Source mode: write, assemble, run',
            'Listing mode: view compiled disassembly',
            'Hosted: 8051 (sdas8051), 6502 (ca65), Z80 (sdasz80), AVR (avr-as)',
            'In this browser: 8086/8088 (MASM subset) — no network']],
        ['Registers', ['A, B, DPTR, SP, PSW (8051)',
            'R0–R7 (register bank), SFRs',
            'Carry (C), Overflow (OV), Parity (P)']],
        ['Addressing', ['MOV A, #imm / MOV A, addr',
            'MOV @R0, A (indirect)', 'MOVC A, @A+DPTR (code memory)',
            'SJMP / LJMP / AJMP, LCALL / ACALL']],
        // The 8086 is a different assembler, a different syntax and a
        // different machine underneath; folding it into the 8051 rows above
        // would have made a reference that is wrong for both.
        ['I8086', ['.MODEL SMALL / .STACK / .DATA / .CODE',
            'PROC … ENDP, MACRO … ENDM, END <entry>',
            'MOV AX, @DATA / MOV DS, AX  (an .EXE needs it)',
            'INT 21h: AH=02h char, 09h string ($-ended), 4Ch exit',
            'INT 10h: AH=0Eh teletype, 09h char+attribute, 02h cursor',
            'Output is the CGA text page — no serial console here',
            'No 80186+: SHL AX,4 is expanded and warns; no 8087',
            'No keyboard yet: a program that waits for one will sit there']]
    ],
    // What generateTcl writes and tclToPseudocode reads: partcl, measured.
    tcl: [
        ['Overview', ['Jim Tcl (Tcl 8 compatible) on the DOS bench',
            'One WHEN flag clicked script + custom blocks (proc)',
            'Tcl blocks cannot say is kept as a grey raw block and written back as is']],
        ['Statements', ['set n 5  /  incr n  /  set n [expr {$n + x}] → change n by', 'puts $n  →  say',
            'after 1000  →  wait 1 secs', 'return / exit  →  stop this script / stop all']],
        ['Control', ['if {…} {…} elseif {…} {…} else {…}', 'while 1 {…}  →  forever',
            'while {!(…)} {…}  →  repeat until', 'for {set _r1 0} {$_r1 < N} {incr _r1} {…}  →  repeat N',
            'foreach x $L {…}  →  a counter walking the list']],
        ['Expressions', ['expr {…}: + - * / % ** == != < > <= >= && || !', 'abs sqrt floor ceil exp log log10 round rand',
            '[string length s] [string index s i] [string first a b]', '"text ${n} more"  →  join']],
        ['Lists', ['lappend L x  →  add x to L', '[lindex $L i] [llength $L]  (Tcl counts from 0)',
            'lset / linsert / lreplace  →  replace / insert / delete', '{x in $L}  →  L contains x']],
        ['Notes', ['A proc\'s variables are its own (they show as proc_name); global shares one',
            'A value from a proc comes back in proc_result',
            'Integers divide as integers (7 / 2 is 3); the DOS heap is about 12 KB']]
    ],
    // What generateFe writes and feToPseudocode reads.
    fe: [
        ['Overview', ['fe (rxi), a tiny Lisp on the DOS bench', 'Numbers are floats: (/ 7 2) is 3.5',
            'One WHEN flag clicked script + custom blocks (fn)']],
        ['Statements', ['(= n 5)  /  (= n (+ n 1)) → change n by 1', '(print n)  →  say',
            '(wait 1)  →  wait (no clock: a no-op)', '(= greet (fn (who) …))  →  DEFINE greet (who)']],
        ['Control', ['(if c (do …) (do …))', '(while t …)  →  forever', '(while (not c) …)  →  repeat until',
            '(= _r1 0) (while (< _r1 N) (= _r1 (+ _r1 1)) …)  →  repeat N']],
        ['Expressions', ['(+ a b) (- a b) (* a b) (/ a b) (mod a b)', '(< a b), (< b a) for a > b, (is a b) for =',
            '(and a b) (or a b) (not a)', 'true/false print as t/nil']],
        ['Notes', ['No join (fe cannot build text), no stop, no lists',
            'Custom blocks see and change globals']]
    ],
    micropython: [
        ['Overview', ['MicroPython for micro:bit v2',
            'from microbit import * (auto-generated)',
            'Generators as cooperative scheduler (yield ms)']],
        ['Verbs', ['display.scroll() — show text on LEDs',
            'print() — serial output',
            'say/think → stage speech (degraded)']],
        ['Pins', ['PIN led = P0 OUTPUT → pin0.write_digital()',
            'ACTIVE LOW inverts on/off',
            'read pin → pin0.read_digital/read_analog()']],
        ['Control', ['Multi-WHEN → generator tasks + round-robin driver',
            'yield ms at every wait/loop back-edge',
            'button_a / button_b (key a/b → micro:bit buttons)']]
    ]
};

// ── CodeMirror 6 editor (lazy-loaded) ──────────────────────────────
// The CM chunk (~600 KB) loads when this tab is first SHOWN — not when it
// mounts. gui.jsx force-renders every TabPanel, so this component mounts on
// every first paint; `isVisible` (the tab is selected) is what gates the
// editor and the example sources. Until then the FallbackEditor textarea
// stands in, so the tab's DOM exists for anything that looks for it.
// Blocks-only users never download either chunk.
const CMEditor = React.lazy(() =>
    import(/* webpackChunkName: "bw-codemirror" */ '../../lib/codemirror-editor.jsx')
);

const MicrotronicSurface = React.lazy(() => import(/* webpackChunkName: "bw-microtronic-surface" */ './microtronic-surface.jsx'));
const Kim1Surface = React.lazy(() => import(/* webpackChunkName: "bw-kim1-surface" */ './kim1-surface.jsx'));

// ── VDU terminal for BBC BASIC graphics (lazy-loaded) ──────────────
const VduTerminal = React.lazy(() =>
    import(/* webpackChunkName: "bw-vdu-terminal" */ './vdu-terminal.jsx')
);

// Fallback while the CM chunk loads — a plain textarea that matches the old editor
// closely enough to prevent layout jump. Also used if CM fails to load.
const FallbackEditor = ({value, onChange, readOnly}) => (
    <textarea
        value={value}
        onChange={e => onChange(e.target.value)}
        readOnly={readOnly}
        spellCheck={false}
        style={{
            flex: '1 1 0', minHeight: 0, width: '100%', resize: 'none',
            fontFamily: 'ui-monospace,SFMono-Regular,Menlo,monospace',
            fontSize: 13, lineHeight: '1.5', padding: 12,
            border: '1px solid #cbd5e1', borderRadius: 8,
            boxSizing: 'border-box'
        }}
    />
);

class PseudocodeImporter extends React.Component {
    constructor (props) {
        super(props);
        // One buffer per language tab. Editing the active tab clears the others so
        // switching tabs always re-derives them from the latest edit — you can never
        // end up with (say) pseudocode sitting in the Python tab.
        this.state = {revealed: props.isVisible !== false, lang: 'pseudocode', importedPython: false,
            extraLangs: readExtraLangs(), langMenuOpen: false,
            kim1PartId: typeof window !== 'undefined' && window.__bwMachineExtracted?.kind === 'kim1'
                ? window.__bwMachineExtracted.config.partId : null,
            kim1Active: typeof window !== 'undefined' && window.__bwMachineExtracted?.kind === 'kim1',
            cardiacActive: typeof window !== 'undefined' && window.__bwMachineExtracted?.kind === 'cardiac',
            cp1Active: typeof window !== 'undefined' && window.__bwMachineExtracted?.kind === 'cp1',
            // The Arcade board picker: the boards (null until loaded) and the one chosen.
            arcadeBoards: null, arcadeBoard: '',
            // One empty buffer per tab, from LANG_LABEL (the list of tabs);
            // every buffer reset is built the same way, so no language is
            // ever left without one — a missing buffer made activeCode()
            // undefined and crashed the tab on open.
            buffers: Object.fromEntries(Object.keys(LANG_LABEL).map(l => [l, ''])),
            basicProfile: 'crispbasic', basicEngine: 'crispbasic', basicLineNumbers: false, basicConnectCircuit: false, basicConnectCad: false,
            basicPortableLibrary: false,
            basicFilename: 'editor.bas', basicOutputRunId: 0,
            basicWarnings: [], basicGenerationFailed: false,
            basicInputMethod: null, basicInputValue: '', basicInputError: '', basicDiagnostic: null,
            crispBasicActive: false, basicResetting: false,
            uploads: [], status: '', conversionReport: null, busy: false, showInfo: false, showMatrix: false,
            codeNotices: [], codeNoticeId: 0,
            showArt: false, output: null, running: false, picoSimRunning: false,
            codeSessionRunning: false, codeInput: null, codeInputValue: '', codeRunLabel: '',
            ideSnapshot: null, ideAttachedGeneration: null, ideAttachedRoute: null, ideAttachedVm: null,
            ideCursor: null, ideEditorReady: false, ideStepKind: null,
            ideInspection: null, ideInspectionIdentity: null, ideError: '', ideHighlightedLine: null, ideHighlightIdentity: null,
            // Source breakpoint lines requested in the C editor; the running
            // image's answer (bound/adjusted/unbound) arrives in ideSnapshot.
            ideBreakpoints: [],
            // Hardware-extension codegen options (see reference/runtime-drivers.md): the emitted
            // driver (shim / remote / on-brick), plus async/await and event-hat switches.
            driverMode: 'shim', asyncMode: false, eventsMode: false, jsExecution: 'classic',
            codeDocument: null, codeTarget: null, codeRuntime: null,
            academy: null,
            spikeUsbRoute: typeof navigator !== 'undefined' &&
                (/iPad|iPhone|Android/i.test(navigator.userAgent) ||
                    (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)) ? 'bridge' : 'direct',
            spikeUsbBridgeUrl: '', spikeUsbBridgeToken: '',
            // The RISC-V C route the user picks: 'browser' (shecc.wasm, a C
            // subset, no server) or 'server' (the hosted service — full C via
            // native gcc+picolibc). Default keeps the no-server path.
            riscvCRoute: 'browser',
            // Set when the browser (subset) compiler rejects a program the full
            // server compiler might still accept — offers a one-click retry.
            riscvCanRetryServer: false,
            // Editor maximize: collapses reference/art panels and hides the right stage pane
            maximized: false,
            compactChrome: false,
            codeBarTier: 0,
            basicOptionsCollapsed: false,
            basicProfileOverride: false, machineModeOverride: false, languageModeOverride: false,
            pythonOptionsCollapsed: false, profileMachineOverride: null,
            pythonProfileOverride: false,
            pythonRunProfile: (() => {
                try { return localStorage.getItem('bw-python-run-profile'); } catch { return null; }
            })(),
            // micro:bit debug granularity: 'block' (marker debugger on stock firmware,
            // the lightweight default) or 'line' (settrace line-level on the debug firmware).
            debugLevel: (() => { try { return localStorage.getItem('bw-microbit-debug-level') === 'line' ? 'line' : 'block'; } catch { return 'block'; } })(),
            // ASM tab mode: 'source' = editable author buffer, 'listing' = read-only disassembly
            asmMode: 'source',
            asmProfileOverride: false,
            asmDialect: 'auto',
            // ASM listing line map from the compile service (addr/file/line triples).
            // Future current-PC highlight will drive setHighlightedLine via this.
            asmLineMap: null,
            // ASM listing buffer (separate from the editable asm buffer)
            asmListing: '',
            // Catalog examples (examples/index.json — same file the Circuit tab's
            // gallery loads). Fetched once, on demand, when a chip is selected:
            // the "Load example…" control then lists catalog programs for that
            // device instead of the built-in stage games.
            catalog: null, catalogError: null, showCatalog: false, exampleFilter: '', actionsOpen: false,
            bundledExamplesStatus: 'idle'};
        this._cmEditor = null;
        this._codeFileInput = React.createRef();
        // Cache compiled ASM by source hash so tab switching doesn't recompile.
        this._asmCache = {hash: null, asm: '', lineMap: null};
        this.handleFiles = this.handleFiles.bind(this);
        this.openMakeCodeShare = this.openMakeCodeShare.bind(this);
        this.exportMakeCode = this.exportMakeCode.bind(this);
        this.compile = this.compile.bind(this);
        this.fromBlocks = this.fromBlocks.bind(this);
        this.loadExample = this.loadExample.bind(this);
        this._loadBundledExamples = this._loadBundledExamples.bind(this);
        this.run = this.run.bind(this);
        this.submitCodeInput = this.submitCodeInput.bind(this);
        this._onStopCodeRun = () => this.stopCodeRun();
        this.switchTab = this.switchTab.bind(this);
        this.flashMicrobitSim = this.flashMicrobitSim.bind(this);
        this._onMicrobitRunRequest = this._onMicrobitRunRequest.bind(this);
        this.flashMicrobitSimDebug = this.flashMicrobitSimDebug.bind(this);
        this.deployToPico = this.deployToPico.bind(this);
        this.runSpikeUsb = this.runSpikeUsb.bind(this);
        this.deployPicoUf2 = this.deployPicoUf2.bind(this);
        this.flashToBoard = this.flashToBoard.bind(this);
        this.flashStm32ViaSwd = this.flashStm32ViaSwd.bind(this);
        this.flashMicrobitViaSwd = this.flashMicrobitViaSwd.bind(this);
        this.runPseudocodeOn8086 = this.runPseudocodeOn8086.bind(this);
        this.runCOn8086 = this.runCOn8086.bind(this);
        this.runCOnRiscv = this.runCOnRiscv.bind(this);
        this.runSketchOnAvr = this.runSketchOnAvr.bind(this);
        this.runCOnZ80 = this.runCOnZ80.bind(this);
        this.openCodeFile = this.openCodeFile.bind(this);
        this.saveCodeFile = this.saveCodeFile.bind(this);
        this._autosaveTimer = null;
        this._academyRequestSerial = 0;
        this._onAcademyBeforeUnload = event => this.onAcademyBeforeUnload(event);
    }

    onHardwareState = () => this.forceUpdate();

    openLibraryCode = event => {
        const program = event.detail;
        if (!program) return;
        this.cancelLibraryBuild();
        this.cancelLibraryProgramRun();
        const runtime = this.props.vm?.runtime;
        if (runtime?.bwLibraryCode === program) delete runtime.bwLibraryCode;
        const pascalWorksheet = program.compilerTarget === KIM1_PASCAL_TARGET;
        const virtualOnly = pascalWorksheet || program.machine === 'i80386' || program.compilerTarget === 'kim1-cpm65' || program.taliWorksheet;
        const authored = (program.language === 'c' && program.rebuild) || program.taliWorksheet
            ? this.authoredCodeState(program.language, program.text, program.machine) : null;
        this.setState(state => ({
            ...authored,
            lang: program.language, libraryProgram: program, picoBasicMachine: null,
            ...(program.language === 'sql' && {sqlProfile: 'sqlite-dos'}),
            ...(program.language === 'logo' && {logoProfile: null}),
            libraryTarget: program.basicProfile || virtualOnly ? program.machine : null,
            status: '', output: null,
            ...(program.language === 'asm' ? {asmMode: 'source', asmRunDevice: null, blinkChoice: null} : {}),
            ...(program.dosSourceName ? {basicProfile: 'i8086-ubasic'} : {}),
            ...(program.basicProfile ? {basicFilename: 'editor.bas', basicWarnings: [], basicGenerationFailed: false} : {}),
            cardiacActive: false, cp1Active: false, kim1Active: false, microtronicActive: false,
            buffers: {...state.buffers,
                [program.basicProfile?.id || program.language]: isDosSourceLanguage(program.language) && state.buffers[program.language]
                    ? state.buffers[program.language] : program.text,
                ...(pascalWorksheet ? {} : {pseudocode: (program.basicProfile || virtualOnly ? '' : `DEVICE ${program.machine}\n`) +
                    (state.buffers.pseudocode || '').replace(/^DEVICE[^\n]*\n?/im, '')})}
        }));
    };

    onLibraryMachineSelected = event => {
        const selection = event.detail;
        const runtime = this.props.vm?.runtime;
        if (selection && runtime?.bwLibraryMachineSelection === selection) delete runtime.bwLibraryMachineSelection;
        const kind = selection?.kind;
        const spectrum = [selection?.config?.machine, kind].find(isSpectrumDevice);
        const device = spectrum || (kind === 'rp2040js' ? 'pico' : kind);
        if (!spectrum && device !== 'i80386' && !DEVICE_BY_ID[device]) return;
        this.cancelLibraryBuild();
        this.cancelLibraryProgramRun();
        const picoProfile = picoBasicProfileForDialect(selection.picoBasicConsole);
        this.leaveCardiac();
        this.leaveCp1();
        if (spectrum) {
            // ROM, tape and snapshot sessions keep their own machine identity.
            // The authored Code document and any drafts still belong to the editor.
            this.disposeCodeRun();
            this.setState({libraryTarget: device, libraryProgram: null, picoBasicMachine: null,
                asmRunDevice: null, kim1Active: false, microtronicActive: false,
                basicProfileDevice: null, basicProfileOverride: false, basicDiagnostic: null,
                quickExamplesOpen: false, catalogVariantKey: null, langMenuOpen: false, output: null, status: ''});
            return;
        }
        if (picoProfile) {
            this.setState({
                basicProfile: picoProfile.id,
                picoBasicMachine: {profile: picoProfile, title: libraryMedia.find(media => media.id === picoProfile.media)?.title || selection.title,
                    config: selection.config},
                libraryProgram: null, libraryTarget: device, asmRunDevice: null, output: null, status: '',
                kim1Active: false, microtronicActive: false, langMenuOpen: false
            }, () => {
                if (this.state.lang !== 'basic') this.switchTab('basic');
            });
            return;
        }
        this.setState(state => ({
            ...((isDosSourceLanguage(state.lang) || state.lang === 'pascal-m') && {lang: 'pseudocode'}),
            asmRunDevice: null, libraryProgram: null, libraryTarget: device, picoBasicMachine: null,
            kim1Active: false, microtronicActive: false, langMenuOpen: false,
            buffers: {...state.buffers, pseudocode: (device === 'i80386' ? '' : `DEVICE ${device.toUpperCase()}
`) +
                (state.buffers.pseudocode || '').replace(/^DEVICE[^\n]*\n?/im, '')}
        }));
    };

    selectedSqlProfile () {
        const {sqlProfile, libraryTarget, libraryProgram, codeDocument} = this.state;
        return sqlProfile || (libraryTarget === 'i80386' || libraryProgram?.language === 'sql' ||
            (codeDocument?.lang === 'sql' && codeDocument.target === 'i80386') ? 'sqlite-dos' : 'sqlite-in-app');
    }

    runActiveSql = () => this.selectedSqlProfile() === 'sqlite-in-app' ?
        this.executeInAppSql('run') : this.runSqlWorksheet();

    stopInAppSql = () => {
        const request = this._sqliteRequest;
        this._sqliteRequest = null;
        request?.abort();
        if (request && !this._unmounted) this.setState({busy: false});
    };

    clearInAppSql = () => {
        this.stopInAppSql();
        this._sqliteDatabase = null;
        if (!this._unmounted) this.setState({sqliteResult: null, sqliteHasDatabase: false});
    };

    executeInAppSql = async (operation, file) => {
        if (this.state.busy || this.state.lang !== 'sql' || this.selectedSqlProfile() !== 'sqlite-in-app') return;
        const source = this.activeCode();
        const vm = this.props.vm;
        const request = this._sqliteRequest = new AbortController();
        const {signal} = request;
        const owns = () => this._sqliteRequest === request && !signal.aborted && !this._unmounted &&
            this.props.vm === vm && this.state.lang === 'sql' && this.selectedSqlProfile() === 'sqlite-in-app';
        this.setState({busy: true, output: null, status: ''});
        try {
            const {requestSqlite, SQLITE_DB_BYTES} = await import('../../lib/bw-lang/sqlite-in-app.js');
            if (!owns()) return;
            if (file && (file.size < 512 || file.size > SQLITE_DB_BYTES)) {
                throw new Error('Choose a SQLite database up to 512 KiB.');
            }
            const database = file ? new Uint8Array(await file.arrayBuffer()) : this._sqliteDatabase;
            if (!owns()) return;
            const result = await requestSqlite({operation, source, database}, {signal});
            if (!owns() || (operation === 'run' && this.activeCode() !== source)) return;
            this._sqliteDatabase = result.database;
            this.setState({sqliteResult: operation === 'run' ? result : null, sqliteHasDatabase: true});
        } catch (error) {
            if (owns()) this.setState({status: error.message});
        } finally {
            if (this._sqliteRequest === request) {
                this._sqliteRequest = null;
                if (!this._unmounted) this.setState({busy: false});
            }
        }
    };

    saveInAppSql = () => {
        if (this._sqliteDatabase) this.saveBlob(this._sqliteDatabase, 'LAB.DB', 'application/vnd.sqlite3');
    };

    canRunSqlWorksheet () {
        return this.state.lang === 'sql' && this.codeDevice() === 'i80386' &&
            !this.state.busy && !this.state.running && Boolean(this.activeCode().trim()) &&
            (Boolean(this.props.vm?.runtime?.bwSqliteSession) ||
                this.state.libraryProgram?.language === 'sql' || remoteMachineImagesAllowed());
    }

    runSqlWorksheet = async () => {
        if (!this.canRunSqlWorksheet()) return;
        const source = this.activeCode();
        const vm = this.props.vm;
        const live = vm?.runtime?.bwSqliteSession;
        if (!live && this.state.libraryProgram?.language === 'sql') return this.runLibraryProgram();
        const codeRoute = this._codeRunRoute;
        const controller = new AbortController();
        const {signal} = controller;
        const matchesSource = () => this.state.lang === 'sql' && this.activeCode() === source;
        const build = {signal, matchesSource, stopOnCodeStop: true, abort: () => controller.abort()};
        this._libraryBuild = build;
        const isCurrent = () => !this._unmounted && !signal.aborted && this.props.vm === vm &&
            this._codeRunRoute === codeRoute && this.codeDevice() === 'i80386' && matchesSource();
        this.setState({busy: true, output: null});
        try {
            if (live) {
                setCircuitView({fullWidth: false, dock: 'controller'});
                await live.run(source, isCurrent);
            } else {
                const files = await resolveGuestDownloads('sqlite-dos', [], {signal, web: true});
                if (!isCurrent()) return;
                const program = readSqliteCode(...files);
                const {config, fetcher} = await program.rebuild(source, signal);
                if (!isCurrent()) return;
                setCircuitView({fullWidth: false, dock: 'controller'});
                await runMachineConfig(config, {fetcher, isCurrent, signal, codeRoute, awaitBoot: true});
            }
            if (isCurrent()) this.setState({status: ''});
        } catch (error) {
            if (isCurrent()) this.setState({status: error.message});
        } finally {
            this.finishLibraryBuild(build, isCurrent);
        }
    };

    selectedLogoProfile () {
        const {logoProfile, libraryProgram} = this.state;
        if (libraryProgram?.language === 'logo') return LOGO_BERKELEY_PROFILE;
        const target = logoEmTargetFor(logoProfile);
        if (target) return logoEmAvailable(null, target) ? logoProfile : LOGO_BERKELEY_PROFILE;
        // Without downloadable machine images, the offline EM44 route is the default.
        return !logoProfile && !remoteMachineImagesAllowed() && logoEmAvailable(null, 'em44') ?
            logoEmProfile('em44') : LOGO_BERKELEY_PROFILE;
    }

    async runCompactLogo (target, download = false) {
        const {lang, buffers, logoProfile} = this.state;
        const route = logoEmRoute(null, target);
        if (lang !== 'logo' || this.selectedLogoProfile() !== logoEmProfile(target) || !route ||
            this._unmounted || this.state.busy || this.state.running) return;
        const source = this.activeCode();
        if (!source.trim()) return;
        const label = logoEmLabel(target);
        const codeRoute = this._codeRunRoute;
        const vm = this.props.vm;
        const controller = new AbortController();
        const matchesSource = (state = this.state) => state.lang === lang && state.buffers === buffers &&
            state.logoProfile === logoProfile && this.props.vm === vm;
        const build = {signal: controller.signal, abort: () => controller.abort(), matchesSource, stopOnCodeStop: !download};
        this._libraryBuild = build;
        const current = (state = this.state) => !this._unmounted && !build.signal.aborted &&
            this._libraryBuild === build && this._codeRunRoute === codeRoute && !this.codeDevice() && matchesSource(state);
        const filename = 'editor.lgo';
        this.setState({busy: true, status: this.L.logoEmCompiling(target.toUpperCase()), output: null});
        try {
            const {c} = await prepareCompactLogo({source, filename, signal: build.signal});
            if (!current()) return;
            const image = await compileAck(c, route, {signal: build.signal});
            if (!current()) return;
            if (download) {
                await downloadBlob(`logo-${target}.em`, new Blob([image], {type: 'application/octet-stream'}));
            } else {
                this._ackConsoleUnmirror?.();
                await this.runAckConsole({...route, label, fullEm: true}, image, build.signal, current);
            }
            if (current()) this.setState({status: ''});
        } catch (error) {
            if (current()) {
                // logoc and the compiled program both report FILE:LINE:COLUMN.
                const diagnostic = logoDiagnostic(error.message) || logoDiagnostic(this.state.output);
                this.setState({status: diagnostic && !String(error.message).includes(diagnostic.message) ?
                    `${diagnostic.message}\n${error.message}` : String(error.message || error)});
                if (diagnostic?.line && current()) this.setHighlightedLine(diagnostic.line);
            }
        } finally {
            this.finishLibraryBuild(build, current);
        }
    }

    runHostedLogo = async () => {
        const source = this.activeCode();
        if (this.state.lang !== 'logo' || this.codeDevice() !== 'i8086' || this.state.busy || this.state.running ||
            !source.trim() || !remoteMachineImagesAllowed()) return;
        const vm = this.props.vm;
        const codeRoute = this._codeRunRoute;
        const controller = new AbortController();
        const {signal} = controller;
        const matchesSource = () => this.state.lang === 'logo' && this.activeCode() === source;
        const build = {signal, matchesSource, stopOnCodeStop: true, abort: () => controller.abort()};
        this._libraryBuild = build;
        const isCurrent = () => !this._unmounted && !signal.aborted && this.props.vm === vm &&
            this._codeRunRoute === codeRoute && this.codeDevice() === 'i8086' && matchesSource();
        this.setState({busy: true, status: '', output: null});
        try {
            const [floppy] = await resolveGuestDownloads('berkeley-logo-dos', [], {signal, web: true});
            if (!isCurrent()) return;
            const {config, fetcher} = await readBerkeleyLogoCode(floppy).rebuild(source, signal);
            if (!isCurrent()) return;
            setCircuitView({fullWidth: false, dock: 'controller'});
            await runMachineConfig(config, {fetcher, isCurrent, signal, codeRoute, awaitBoot: true});
        } catch (error) {
            if (isCurrent()) this.setState({status: error.message});
        } finally {
            this.finishLibraryBuild(build, isCurrent);
        }
    };

    runLibraryProgram = async () => {
        const program = this.state.libraryProgram;
        if (!program || this.state.busy) return;
        const source = this.activeCode();
        if (program.language === 'pascal-m' && !source.trim()) return;
        const smallC = program.compilerTarget === 'i8086-smallc';
        const vm = this.props.vm;
        const codeRoute = this._codeRunRoute;
        const build = this._libraryProgramRun = new AbortController();
        const isCurrent = () => !this._unmounted && !build.signal.aborted && this.props.vm === vm &&
            this._codeRunRoute === codeRoute && this.state.libraryProgram === program && this.activeCode() === source;
        const options = {signal: build.signal, codeRoute, isCurrent};
        const pascalWorksheet = program.language === 'pascal-m';
        if (pascalWorksheet || program.basicProfile?.dialect === 'tiny-basic') {
            options.publishTerminal = attach => {
                // startKim1Terminal stops the previous VM synchronously at handoff.
                build.publishingTerminal = true;
                try {
                    attach();
                } finally {
                    build.publishingTerminal = false;
                }
            };
        }
        this.setState({busy: true, status: smallC ? this.L.smallCRunHint : ''});
        try {
            if (smallC || pascalWorksheet || program.rebuild || program.compilerTarget === 'kim1-cpm65') {
                await program.run(source, options);
                if (isCurrent()) this.setState({status: ''});
                return;
            }
            if (program.dosSourceName) {
                if (!source.trim()) {
                    this.setState({status: this.L.basicEmpty});
                    return;
                }
                this.setState({status: this.L.basicUbasicRunning});
                await program.run(source, options);
                if (isCurrent()) this.setState({status: ''});
                return;
            }
            if (source === program.text) {
                await program.run(undefined, options);
                return;
            }
            if (program.compilerTarget !== 'z80-cpm' || !remoteToolchainsAllowed()) {
                throw new Error('The CP/M compiler is unavailable in this build.');
            }
            this.setState({status: 'Compiling C for CP/M…'});
            const {runCpmCom} = await import('../../lib/bw-machines/run-machine.js');
            if (!isCurrent()) return;
            // SDCC's line records (an older service ignores the key) let the
            // program's C lines carry breakpoints once CP/M loads it at 0100h.
            const out = await this.hostedCompileC(source, program.compilerTarget, 'bin', 'c', {lines: true});
            const bytes = Uint8Array.from(atob(out.base64 || ''), char => char.charCodeAt(0));
            if (out.origin !== 0x100 || !bytes.length || bytes.length > 0xcf00 || bytes.length !== out.bytes) {
                throw new Error('The compiler returned an invalid CP/M image.');
            }
            const romDebugInfo = await this.z80SourceDebugInfo(out, bytes, source, 'c', 0x100);
            if (!isCurrent()) return;
            await runCpmCom(program.config, bytes, romDebugInfo
                ? {...options, romDebugInfo, sourceBreakpoints: [...(this.state.ideBreakpoints || [])]} : options);
            if (isCurrent()) this.setState({status: ''});
        } catch (error) {
            if (isCurrent()) this.setState({status: error.message});
        } finally {
            if (!this._unmounted && this._libraryProgramRun === build) {
                this._libraryProgramRun = null;
                this.setState({busy: false, ...(!isCurrent() && {status: ''})});
            }
        }
    };

    cancelLibraryBuild () {
        const build = this._libraryBuild;
        if (!build) return;
        this._libraryBuild = null;
        build.abort();
        if (!this._unmounted) this.setState({busy: false, status: ''});
    }

    finishLibraryBuild (build, isCurrent) {
        if (this._libraryBuild !== build) return;
        const current = isCurrent();
        this._libraryBuild = null;
        if (!this._unmounted) this.setState({busy: false, ...(!current && {status: ''})});
    }

    cancelLibraryProgramRun () {
        const run = this._libraryProgramRun;
        if (!run) return;
        this._libraryProgramRun = null;
        run.abort();
        if (!this._unmounted) this.setState({busy: false, status: ''});
    }

    runActiveCode = event => {
        if (event.detail.editor === 'blocks') {
            const vm = this.props.vm;
            const runtime = vm?.runtime;
            const stc = runtime?.stc;
            const device = nativeBenchBlocksDevice(runtime);
            if (!device) return;
            const profile = machinePseudocodeProfileFor(device);
            event.preventDefault();
            if (this.state.busy) return;
            this.publishBlocksRunError('');
            if (!codeLanguageRoutes('pseudocode', device, this.codeProfileEnvironment())
                .some(route => route.id === profile.id && route.available !== false)) {
                this.publishBlocksRunError(pickLocale(this.props.locale) === 'de' ?
                    'Der Compiler für diese Maschine ist nicht verfügbar.' :
                    'The compiler for this machine is unavailable.');
                return;
            }
            const readBlocks = () => this.props.vm === vm && runtime.stc === stc ? vm.toJSON() : '';
            return device === 'z80' ? this.runCOnZ80(readBlocks) : this.runCOnRiscv('server', async snapshot =>
                this.lowerBenchBlocks(snapshot, stc, device), readBlocks);
        }
        const {codeDocument} = this.state;
        const board = this.props.vm?.runtime?.circuitBoard;
        const circuitIntent = event.detail.editor === 'circuit';
        const circuitSource = codeDocument?.runtime === 'crisplib-circuit' &&
            codeDocument.lang === this.state.lang &&
            (this.state.lang !== 'basic' || this.selectedBasicProfile()?.sourceTarget !== 'cpm8080');
        if (!this.state.microtronicActive && circuitSource && board && (circuitIntent ? this._ownsCrispLibCircuit?.() : this.props.isVisible)) {
            event.preventDefault();
            return this.runCrispLibCircuit();
        }
        if (circuitIntent || !this.props.isVisible || this.state.cardiacActive || this.state.cp1Active ||
            this.state.kim1Active) return;
        event.detail.editor = 'code';
        if (this.state.microtronicActive) {
            event.preventDefault();
            return this.microtronicCodeControl('run');
        }
        const {lang, busy, running} = this.state;
        const device = this.codeDevice();
        const committed = this._committedCodeRun;
        const current = committed?.language === lang && committed.device === device;
        const request = this._codeExampleSelection;
        if (busy && !running && request?.busy && this.ownsCodeExampleSelection(request) &&
            current && committed.choice && !committed.choice.explicit) {
            event.preventDefault();
            request.runAfterLoad = true;
            recordDiagnostic('code', 'green flag waiting for example', {language: lang, machine: device || 'scratch-stage'});
            return;
        }
        const consumed = current && runCodeActionFromFlag(committed.choice, event, {
            busy, running,
            onResolve: choice => recordDiagnostic('code', 'green flag resolved', {
                language: lang, machine: device || 'scratch-stage', action: choice.id, busy, running
            })
        });
        if (!consumed) {
            event.preventDefault();
            recordDiagnostic('code', 'green flag has no code route', {language: lang, machine: device || 'scratch-stage'});
        }
    };

    publishBlocksRunError (message) {
        window.dispatchEvent(new CustomEvent('bw-blocks-run-error', {detail: {vm: this.props.vm, message}}));
    }

    updateCompactChrome = () => this.setState({compactChrome: document.body.classList.contains('bw-compact-chrome')});

    probePascalProvider () {
        if (this._pascalC89Probe) return;
        this._pascalC89Probe = ackPascalC89Available().then(available => {
            if (!this._unmounted) this.setState({pascalC89Available: available});
        }).catch(() => {
            // A later visit can retry a transient package read. Run checks the installed compiler again.
            this._pascalC89Probe = null;
        });
    }

    async changePascalCrcProvider (provider, loadSources = loadPascalCrcSources) {
        const previous = this.state.codeDocument;
        const current = () => !this._unmounted && this.state.codeDocument === previous &&
            this.state.lang === 'pascal' && !this.state.busy && !this.state.running;
        if (!current() || previous?.pascal?.provider === provider ||
            (provider === ACK_PASCAL_C89_PROVIDER && !this.state.pascalC89Available)) return;
        const document = this.codeDocumentSnapshot();
        const saved = document.pascal.providerDrafts;
        let draft = {code: ''};
        try {
            if (!saved || !Object.hasOwn(saved, provider)) {
                const {pascalCrcProviderSource} = await loadSources();
                if (!current()) return;
                const source = document.lang === 'pascal' ? document.code : document.projections.pascal?.code || '';
                draft = pascalCrcProviderSource(source, provider);
            }
            const changed = selectPascalCrcProvider(document, provider, draft.code);
            this.disposeCodeRun();
            const german = /^de/i.test(this.props.locale || '');
            const status = draft.freshTemplate ? (german ?
                'Neue Providervorlage geöffnet. Der vorherige Quelltext bleibt im anderen Provider erhalten.' :
                'Opened a fresh provider template. Your previous source is saved in the other provider.') :
                draft.switchedDeclarations ? (german ?
                    'Providerdeklarationen gewechselt. Eigene Deklarationen bleiben im anderen Provider erhalten.' :
                    'Switched provider declarations. Your custom declarations are saved in the other provider.') : '';
            this.setState({...this.codeDocumentState(changed), output: null, status});
        } catch (error) {
            if (current()) this.setState({status: this.L.stError(error.message)});
        }
    }

    componentDidMount () {
        // The Debugger pane announces its Code slot; it may already be mounted.
        window.addEventListener('bw-code-debug-slot', this.onCodeDebugSlot);
        this.onCodeDebugSlot();
        this.bindCodeIde();
        if (this.state.lang === 'pascal' && this.state.codeDocument?.pascal?.engine === 'ack' &&
            this.state.codeDocument.pascal.provider) this.probePascalProvider();
        window.addEventListener('bw-project-ribbon-changed', this.updateCompactChrome);
        this.updateCompactChrome();
        window.addEventListener('beforeunload', this._onAcademyBeforeUnload);
        window.addEventListener('bw-stop-all', this._onExplicitStopCodeRun);
        this.bindCodeStopRuntime();
        this._unmounted = false;
        this.syncCodeRunRoute();
        this.syncMicrobitSensorSource();
        window.addEventListener('bw-hardware-state', this.onHardwareState);
        window.addEventListener('bw-library-code', this.openLibraryCode);
        window.addEventListener('bw-code-machine-selected', this.onLibraryMachineSelected);
        window.addEventListener('bw-run-active-code', this.runActiveCode);
        this.onLibraryMachineSelected({detail: this.props.vm?.runtime?.bwLibraryMachineSelection});
        const parkedLibraryCode = this.props.vm?.runtime?.bwLibraryCode;
        this.openLibraryCode({detail: parkedLibraryCode});
        window.addEventListener('bw-read-blocks-into-code', this.fromBlocks);
        this._unregisterCodeMenu = registerEditorMenuActions('code', () => this.codeMenuActions());
        window.addEventListener('bw-microbit-run-request', this._onMicrobitRunRequest);
        window.addEventListener('bw-cp1-source-load', this.selectCp1);
        window.addEventListener('bw-cp1-code-notice', this.onCp1CodeNotice);
        window.addEventListener('bw-kim1-selection', this.selectKim1);
        window.addEventListener('bw-microtronic-selected', this.selectMicrotronic);
        window.addEventListener('bw-board-ready', this.updateMicrotronicPart);
        this.updateMicrotronicPart();
        window.addEventListener('bw-cardiac-selected', this.selectCardiac);
        window.addEventListener('bw-machine-extracted', this.onCardiacMachineSelection);
        window.addEventListener('bw-cardiac-detached', this.detachCardiac);
        window.addEventListener('bw-cp1-circuit-detached', this.detachCp1);
        // CodeMirror arrives when the tab is first shown (_reveal), not now:
        // every TabPanel is force-rendered, so "mounted" is every first paint.
        // Bundled examples wait for the no-device Tools menu or a real source
        // consumer such as restored-game control discovery.
        if (this.state.revealed) this._reveal();
        // Pick up pseudocode from an example loaded via the Circuit tab.
        // loadExampleProgram stores the source on vm.runtime.bwPseudocodeSource
        // and emits PROJECT_CHANGED; we read it here so the Code tab fills.
        const vm = this.props.vm;
        let consumedParkedSource = false;
        if (vm && vm.runtime) {
            this._onProjectChanged = () => {
                this.invalidateArcadeReport();
                const src = vm.runtime.bwPseudocodeSource;
                if (src) {
                    if (src !== this.state.buffers.pseudocode) {
                        this._publishControlsFor(src);
                        this.setState(this.authoredCodeState('pseudocode', src));
                    }
                    delete vm.runtime.bwPseudocodeSource;
                    return true;
                }
                return false;
            };
            vm.runtime.on('PROJECT_CHANGED', this._onProjectChanged);
            // The lazy host may have consumed the event to activate this
            // component. Read the parked source once after binding so the
            // handoff survives that asynchronous mount boundary.
            consumedParkedSource = this._onProjectChanged();
        }
        // Bring back whatever was in the editor when the tab was last closed.
        // A source handed off from Machines or Circuit can still be queued
        // when this mount reads the buffers. Restore autosave only without a handoff.
        if (!consumedParkedSource && !Object.values(this.state.buffers).some(b => b && b.trim()) && !parkedLibraryCode) {
            const saved = this.readAutosave();
            if (saved) {
                this._publishControlsFor(saved.code);
                const restored = this.codeDocumentState(saved);
                this.setState({
                    ...restored,
                    ...this.restoreStandaloneBasic({...this.state, ...restored}, saved),
                    status: this.L.restored(LANG_LABEL[saved.lang] || saved.lang)
                });
            } else if (this._codeRestoreError) {
                this.setState({status: this._codeRestoreError});
            }
        }
        // If a device is already set (e.g. from a loaded project), fetch the
        // lightweight catalog metadata used to filter the device picker.
        const device = this.currentDevice();
        if (device) {
            this.loadCatalog();
        }
        // Project save/load (lib/bw-project-bundle.js). COLLECT: the autosave
        // is debounced 600 ms, so a save right after typing would carry the
        // buffer minus the last keystrokes — flush synchronously. LOADED: the
        // restored autosave is in localStorage but this mounted editor still
        // shows the old buffer; a loaded PROJECT wins over anything unsaved.
        this._onBundleCollect = event => {
            if (this._autosaveTimer) {
                clearTimeout(this._autosaveTimer);
                this._autosaveTimer = null;
            }
            if (!this.writeAutosave()) {
                event?.detail?.refuseCodeSave?.(this._codeSaveError || this._codeRestoreError ||
                    'Current Code source could not be saved.');
            }
        };
        window.addEventListener('bw-project-bundle-collect', this._onBundleCollect);

        // AN EXAMPLE LOADED FROM THE CIRCUIT TAB'S BROWSER IS STILL AN EXAMPLE.
        // setDevice below already resolves the matching bench and refuses a
        // device the example has no circuit for — but it reads
        // `this._lastCatalogExample`, which only loadCatalogExample sets. So the
        // Examples browser's path left it null and a later device pick skipped
        // the check entirely, retargeting the program while the authored board
        // stayed put. Recording it here makes ONE correct implementation serve
        // both paths rather than growing a second one beside it.
        this._onExampleLoaded = event => {
            const detail = event && event.detail;
            if (detail && detail.id) this._lastCatalogExample = detail;
        };
        window.addEventListener('bw-example-loaded', this._onExampleLoaded);
        // The SPIKE arena's "load reference solution" (spike-arena-pane.jsx):
        // the code replaces the pseudocode buffer and is built into blocks,
        // exactly as loading a gallery example does.
        this._onLoadPseudocode = event => {
            const detail = event?.detail;
            if (typeof detail?.code !== 'string') return;
            const {code, signal} = detail;
            const complete = typeof detail.onComplete === 'function' ? detail.onComplete : null;
            const cancelled = () => complete?.({ok: false, cancelled: true, message: 'The example is no longer selected.'});
            const sourceIsCurrent = () => !signal?.aborted && detail.isCurrent?.() !== false;
            if (!sourceIsCurrent()) { cancelled(); return; }
            const {vm} = this.props;
            const request = this._pseudocodeHandoff = {};
            const isCurrent = () => !this._unmounted && this.props.vm === vm && this._pseudocodeHandoff === request &&
                sourceIsCurrent();
            const lang = detail.lang === 'nqc' ? 'nqc' : 'pseudocode';
            const next = {...this.authoredCodeState(lang, code), output: null, status: ''};
            this.setState(() => isCurrent() ? next : null, async () => {
                if (!isCurrent() || this.state.buffers !== next.buffers || this.state.lang !== lang) { cancelled(); return; }
                // The Robot Lab's RCX path compiles and downloads NQC itself.
                if (lang === 'nqc') { complete?.({ok: true}); return; }
                this._animationImport = null;
                this._makeCodeRequest = null;
                this._codeArtwork = null;
                let receipt;
                try {
                    receipt = await this.compile({strict: Boolean(complete), sourceIsCurrent: isCurrent});
                } catch (error) {
                    if (isCurrent()) complete?.({ok: false, message: error.message});
                    else cancelled();
                    return;
                }
                if (isCurrent() && receipt?.isCurrent?.()) complete?.({ok: true});
                else cancelled();
            });
        };
        window.addEventListener('bw-load-pseudocode', this._onLoadPseudocode);
        // A browser load can land before this component mounts (the Circuit tab
        // is the entry point for a journey). The publisher stashes the last one,
        // so replay it rather than starting blind.
        if (typeof window !== 'undefined' && window.__bwActiveExample) {
            this._lastCatalogExample = window.__bwActiveExample;
        }
        this._onBundleLoaded = event => {
            // A REFUSED sidecar is the case that PRESERVES what was already
            // here, so readAutosave() succeeds precisely when the refusal
            // notice matters most. Computing it after `if (saved)` therefore
            // made the notice unreachable for every learner who had anything
            // to preserve: the buffers came back and nothing said the file had
            // not been applied. Refusal wins the status line; the restore
            // still happens.
            const outcome = event?.detail?.outcome;
            const refused = outcome === 'future' || outcome === 'invalid' ||
                outcome === 'storage-failed';
            // This event follows a successful external project load. A refused
            // sidecar leaves the current authoring transaction untouched.
            if (outcome === 'legacy' || outcome === 'loaded') {
                this._codeArtwork = null;
                this._animationImport = null;
                this._makeCodeRequest = null;
                this.setState({uploads: []});
            }
            // The status line below is the Code tab's own surface, and opening a
            // project changes the active tab — so on its own the notice is
            // written where the learner is no longer looking (measured: the text
            // was present and HIDDEN). Raise it on the app-level alert surface
            // too, which gui.jsx mounts outside the tab strip; the status line
            // stays for anyone who IS on this tab.
            const REFUSAL_ALERTS = ['bwBundleRefusedFuture', 'bwBundleRefusedInvalid',
                'bwBundleRefusedStorage'];
            if (refused && this.props.dispatch) {
                const alertId = outcome === 'future' ? 'bwBundleRefusedFuture' :
                    outcome === 'storage-failed' ? 'bwBundleRefusedStorage' : 'bwBundleRefusedInvalid';
                try { this.props.dispatch(showStandardAlert(alertId)); } catch (e) { /* never break the load */ }
            } else if (this.props.dispatch) {
                // A refusal notice must not outlive the refusal. Each alert's clearList retires
                // the OTHER two, so a second bad file replaces the first notice — but a good load
                // raises nothing and so cleared nothing, and the stale banner then said "what you
                // had is still here" over a project whose surfaces had just been replaced. Seen in
                // the CP6 vanilla-cleared screenshot: empty Code, no widgets, no chip, and a notice
                // claiming everything had been preserved.
                for (const alertId of REFUSAL_ALERTS) {
                    try { this.props.dispatch(closeAlertWithId(alertId)); } catch (e) { /* never break the load */ }
                }
            }
            const refusal = () => {
                const version = event.detail.version ? ` v${event.detail.version}` : '';
                const reason = event.detail.reason || event.detail.report?.action || outcome;
                return `Brickwright project state${version} was not applied: ${reason}`;
            };
            if (refused) {
                // A rejected sidecar must preserve the live document, including
                // edits that have not reached the debounced autosave yet.
                this.setState({status: refusal()});
                return;
            }
            const saved = this.readAutosave();
            if (saved) {
                this._publishControlsFor(saved.code);
                const restored = this.codeDocumentState(saved);
                this.setState({
                    ...restored,
                    ...this.restoreStandaloneBasic({...this.state, ...restored}, saved),
                    status: refused
                        ? refusal()
                        : this.L.restored(LANG_LABEL[saved.lang] || saved.lang)
                });
            } else if (outcome === 'legacy' || outcome === 'loaded') {
                this._codeRestoreError = null;
                this.publishGameControls(null);
                this.setState({
                    ...this.codeDocumentState(createCodeDocument()),
                    status: ''
                });
            } else if (refused) {
                this.setState({status: refusal()});
            }
        };
        window.addEventListener('bw-project-bundle-loaded', this._onBundleLoaded);
        // A lazy host can observe a bundle event before this module finishes
        // loading. Replay only that captured detail here; events after mount
        // reach the ordinary listener above exactly once.
        if (this.props.pendingBundleDetail) {
            this._onBundleLoaded({detail: this.props.pendingBundleDetail});
            this.props.onPendingBundleHandled();
        }
        this.props.onReady();
        this.restoreAcademyWorkspace();
        if (this.props.academyRequest) this.openAcademyRequest(this.props.academyRequest);
        this.openRequestedCircuitExample();
    }

    /**
     * Publish game controls for a source once the example sources it is matched
     * against exist. Publishes null for a non-game, as the synchronous version
     * did, so loading a plain program after a game still clears the controls.
     * @param {string} source - pseudocode
     */
    _publishControlsFor (source) {
        if (!source) return;
        loadExamples().then(() => {
            if (this._unmounted) return;
            this.publishGameControls(this.gameKeyForSource(source));
        }).catch(() => {
            if (!this._unmounted) this.publishGameControls(null);
        });
    }

    /** Load the no-device picker on demand, with retry and stale-request guards. */
    _loadBundledExamples () {
        if (examplesReady) {
            if (!this._unmounted && this.state.bundledExamplesStatus !== 'ready') {
                this.setState({bundledExamplesStatus: 'ready'});
            }
            return Promise.resolve(examples);
        }
        const request = loadExamples();
        this._examplesLoadRequest = request;
        if (this.state.bundledExamplesStatus !== 'loading') {
            this.setState({bundledExamplesStatus: 'loading'});
        }
        return request.then(loaded => {
            if (!this._unmounted && this._examplesLoadRequest === request) {
                this.setState({bundledExamplesStatus: 'ready'});
            }
            return loaded;
        }, () => {
            if (!this._unmounted && this._examplesLoadRequest === request) {
                this.setState({bundledExamplesStatus: 'error'});
            }
            return null;
        });
    }

    /** The tab is (or has been) shown: reveal the editor, not its Tools payload. */
    _reveal () {
        if (this._revealing) return;
        this._revealing = true;
        if (!this.state.revealed) this.setState({revealed: true});
    }

    static getDerivedStateFromProps (props, state) {
        return collectCodeNotices(state, props.isVisible !== false);
    }

    syncCodeRunRoute () {
        const {lang, basicProfile, pythonRunProfile} = this.state;
        const device = this.codeDevice();
        const trainer = this.activeTrainer();
        const machine = trainer || device;
        const action = trainer ? null : this.codeActionPreference(`run:${lang}:${device || ''}`);
        const pascalEngine = lang === 'pascal' ? this.state.codeDocument?.pascal?.engine || 'ack' : null;
        const profile = lang === 'basic' ? basicProfile : ['python', 'micropython'].includes(lang) ? pythonRunProfile :
            lang === 'asm' ? this.state.asmDialect || 'auto' : lang === 'javascript' ? this.state.jsExecution : action;
        const cToolchain = lang === 'c' && device === 'riscv32' ? this.state.riscvCRoute : null;
        const usbTransport = lang === 'pseudocode' && device === 'spike' ? this.state.spikeUsbRoute : null;
        const picoBasicMachine = lang === 'basic' && device === 'pico' ? this.selectedPicoBasicMachine() : null;
        const vm = this.props.vm;
        const before = this._codeRunRoute;
        if (this._libraryBuild?.matchesSource?.() === false) this.cancelLibraryBuild();
        if (this._basicCompileRequest?.matchesSource?.() === false) this.cancelBasicCompilation();
        if (before && before.machine === machine && before.lang === lang && before.profile === profile &&
            before.action === action && before.cToolchain === cToolchain && before.usbTransport === usbTransport &&
            before.pascalEngine === pascalEngine && before.picoBasicMachine === picoBasicMachine && before.vm === vm) {
            if (this._retroBasicRun?.matchesSource?.() === false) this.disposeCodeRun();
            return;
        }
        this._codeRunRoute = {device, machine, lang, profile, action, cToolchain, usbTransport, pascalEngine, picoBasicMachine, vm};
        recordDiagnostic('code', 'route selected', {machine: machine || 'scratch-stage', language: trainer || lang, profile});
        if (vm?.runtime) vm.runtime.bwCodeRunRoute = this._codeRunRoute;
        if (!before) return;
        const exampleSelection = this._codeExampleSelection;
        if (exampleSelection && !this.ownsCodeExampleSelection(exampleSelection)) this.cancelCodeExampleSelection();
        else if (exampleSelection?.trainerMachine) {
            exampleSelection.route = this._codeRunRoute;
            if (trainer === exampleSelection.trainerMachine) exampleSelection.trainerMachine = null;
        }
        if (this._activeMakeCodeProgram) this.clearCodeMakeCodeProgram();
        if (this._activeMicrobitFlash) this.clearCodeMicrobitFlash();
        if (this._spikeCodeRun) this.cancelSpikeCodeRun();
        if (this._basicCompileRequest) this.cancelBasicCompilation();
        this.disposeCodeRun();
        this.cancelLibraryBuild();
        this.cancelLibraryProgramRun();
        const blinkBoot = this._asmBlinkBoot;
        blinkBoot?.bootCompletion.cancel();
        const build = this._codeBuild;
        this._codeBuild = null;
        build?.controller?.abort();
        const hardware = this._picoBasicHardware;
        if (hardware && (before.vm !== vm || lang !== 'basic' || before.machine !== machine ||
            this.selectedBasicProfile()?.id !== hardware.profile.id)) this.closePicoBasicHardware();
        if (this._picoSimRequest || this._picoSimStop) this.stopPicoSim();
        const cProfileChanged = before.lang === 'c' && lang === 'c' &&
            (profile !== before.profile || cToolchain !== before.cToolchain);
        this.setState(state => {
            const patch = {};
            if (state.output != null || state.basicRawOutput) Object.assign(patch, {output: null, basicRawOutput: ''});
            if (cProfileChanged || build || blinkBoot) patch.status = '';
            if (build || blinkBoot) patch.busy = false;
            if (build?.running) patch.running = false;
            if (state.riscvCanRetryServer) patch.riscvCanRetryServer = false;
            if (state.blinkChoice) patch.blinkChoice = null;
            return Object.keys(patch).length ? patch : null;
        });
        if (this._crispBasicRun) this.disposeCrispBasic().catch(error => console.warn(error));
        if (this.props.isVisible === false || !vm?.runtime || typeof window === 'undefined') return;
        const deviceChanged = before.machine !== machine || before.vm !== vm;
        if (deviceChanged) {
            vm.runtime.bwCodeDebuggerTarget = {device: machine, core: DEVICE_BY_ID[machine]?.core || null};
        }
        if (window.__bwPendingMedia?.detail?.codeRoute) delete window.__bwPendingMedia;
        if (machine !== 'arduboy' && (deviceChanged || cProfileChanged)) {
            delete window.__bwArduboyPending;
            let dock;
            try {
                dock = localStorage.getItem('bw-debug-dock');
                if (dock === 'arduboy') localStorage.setItem('bw-debug-dock', 'right');
            } catch { /* use the current pane without storage */ }
            if (dock === 'arduboy') window.dispatchEvent(new CustomEvent('bw-settings-change', {
                detail: {key: 'bw-debug-dock', value: 'right'}
            }));
        }
        window.dispatchEvent(new CustomEvent('bw-code-run-route-change', {detail: {vm, deviceChanged, trainer}}));
    }

    componentDidUpdate (prevProps, prevState) {
        if (this.props.circuitCodeExample !== prevProps.circuitCodeExample) this.openRequestedCircuitExample();
        if (this.state.lang === 'pascal' && this.state.codeDocument?.pascal?.engine === 'ack' &&
            this.state.codeDocument.pascal.provider && (prevState.lang !== 'pascal' ||
                prevState.codeDocument?.pascal?.engine !== 'ack' ||
                prevState.codeDocument.pascal.provider !== this.state.codeDocument.pascal.provider)) {
            this.probePascalProvider();
        }
        this.updateAcademyOwnership(prevProps, prevState);
        if (prevState.lang !== this.state.lang && ['basic', ACK_BASIC_PROFILE].includes(this.state.lang)) {
            this._lastBasicEditor = this.state.lang;
        }
        this.syncCodeRunRoute();
        if (this.state.codeTargetDialog?.isCurrent() === false) this._cancelCodeTarget?.();
        this.syncMicrobitSensorSource();
        if (this.props.academyRequest && this.props.academyRequest !== prevProps.academyRequest) {
            this.openAcademyRequest(this.props.academyRequest);
        }
        if ((prevState.lang !== this.state.lang || prevState.libraryTarget !== this.state.libraryTarget ||
            prevState.buffers.pseudocode !== this.state.buffers.pseudocode || prevState.codeDocument !== this.state.codeDocument) &&
            !this.activeTrainer() && !this.allowsCodeLanguage(this.state.lang)) {
            const lang = this.fallbackEditorLanguage(this.codeDevice());
            if (lang) this.setState({lang, output: null, emptyTabOffer: null, langMenuOpen: false});
        }
        if (prevProps.vm !== this.props.vm || prevState.codeTarget !== this.state.codeTarget ||
            (this._codeSession && this._codeRunRequest?.pascalDocument &&
                this._codeRunRequest.pascalDocument !== this.state.codeDocument)) {
            this.disposeCodeRun();
            if (this._picoSimRequest || this._picoSimStop) this.stopPicoSim();
        }
        if (prevProps.vm !== this.props.vm) {
            if (this._sqliteDatabase || this._sqliteRequest) this.clearInAppSql();
            this.bindCodeStopRuntime();
            this.bindCodeIde();
        }
        if (prevState.lang !== this.state.lang || prevProps.isVisible !== this.props.isVisible && this.props.isVisible === false) {
            this.stopInAppSql();
        }
        if (prevProps.vm !== this.props.vm || prevState.lang !== this.state.lang ||
            prevState.buffers[this.state.lang] !== this.state.buffers[this.state.lang]) this.invalidateArcadeReport();
        if (prevProps.isVisible !== this.props.isVisible || prevState.busy !== this.state.busy ||
            prevState.revealed !== this.state.revealed || prevState.buffers !== this.state.buffers ||
            prevState.lang !== this.state.lang || prevState.basicProfile !== this.state.basicProfile ||
            prevState.basicConnectCircuit !== this.state.basicConnectCircuit ||
            prevState.basicConnectCad !== this.state.basicConnectCad ||
            prevState.basicPortableLibrary !== this.state.basicPortableLibrary ||
            prevState.codeDocument !== this.state.codeDocument ||
            prevState.asmMode !== this.state.asmMode) notifyEditorMenuActions();
        if (prevProps.isVisible !== this.props.isVisible) {
            this.setMaximizedChrome(this.props.isVisible !== false && this.state.maximized);
        }
        if (this.props.isVisible && !this.state.revealed) this._reveal();
        // Tools may have opened while a hardware device was selected. If the
        // user then chooses "none" without closing it, onToggle does not fire
        // again; this transition still has to wake the bundled picker.
        if (this.state.actionsOpen && !this.currentDevice() &&
            this.state.bundledExamplesStatus === 'idle') {
            this._loadBundledExamples();
        }
        // Debounced so a fast typist writes localStorage once per pause, not
        // once per keystroke. Watches the ACTIVE tab, both its language and
        // its text, so switching tabs re-saves under the new language.
        const activeBuffer = this.state.lang === 'basic' ? this.standaloneBasicProfile()?.id || 'basic' : this.state.lang;
        if (!this.academyOwnsDocument() && (prevState.codeDocument !== this.state.codeDocument || prevState.lang !== this.state.lang ||
            prevState.basicProfile !== this.state.basicProfile ||
            prevState.buffers[activeBuffer] !== this.state.buffers[activeBuffer])) {
            if (this._autosaveTimer) clearTimeout(this._autosaveTimer);
            this._autosaveTimer = setTimeout(() => {
                this._autosaveTimer = null;
                this.writeAutosave();
            }, 600);
        }
    }

    readAutosave () {
        try {
            const raw = localStorage.getItem(BW_AUTOSAVE_KEY);
            if (!raw) return null;
            const document = readCodeDocument(JSON.parse(raw));
            this._codeRestoreError = null;
            return document;
        } catch (error) {
            this._codeRestoreError = `Could not restore Code: ${error.message}. The saved source is retained.`;
            return null;
        }
    }

    /**
     * Drafts that live beside the authored document: ASM/NQC and standalone
     * BASIC profile buffers are edited independently, and a machine that hides
     * a language keeps its authored text (hiddenCodeDrafts). A document state
     * rebuilds every view buffer, so carry these across it.
     */
    withRetainedDrafts (next, state, lang = state.lang, target = this.codeDevice()) {
        const own = next.codeDocument && next.codeDocument.lang;
        const independent = {asm: state.buffers.asm ?? '', nqc: state.buffers.nqc ?? '',
            sql: state.buffers.sql ?? '', logo: state.buffers.logo ?? '', ...standaloneBasicDrafts(state.buffers),
            ...Object.fromEntries(Object.keys(ACK_SOURCE_LANGUAGES).map(id => [id, state.buffers[id]]))};
        const keep = Object.fromEntries(Object.entries(independent).filter(([key, value]) =>
            key !== own && value && !next.codeDocument?.projections[key]?.options?.inAppDraft));
        return {...next, buffers: {...next.buffers, ...keep,
            ...hiddenCodeDrafts(state.authoredSources, state.buffers, target, lang)}};
    }

    /** A restored document whose generation options name a standalone BASIC profile. */
    restoreStandaloneBasic (state, document) {
        const profile = document.lang === 'basic' && document.generationOptions &&
            document.generationOptions.basicProfile;
        if (!profile) return {};
        const restored = this.restoreCodeBuffer(state, {lang: 'basic', code: document.code, profile});
        return restored.basicProfile ? restored : {};
    }

    restoreCodeBuffer (state, saved) {
        const profile = saved.lang === 'basic' && basicProfileChoices(null).find(item => item.id === saved.profile && item.standalone);
        if (profile && remoteMachineImagesAllowed()) {
            return {basicProfile: profile.id, libraryTarget: null, buffers: {...state.buffers,
                [profile.id]: saved.code, pseudocode: `DEVICE ${profile.device.toUpperCase()}\n` +
                    (state.buffers.pseudocode || '').replace(/^DEVICE[^\n]*\n?/im, '')}};
        }
        return {buffers: {...state.buffers, [saved.lang]: saved.code}};
    }

    async loadAcademyPack () {
        const module = await import(/* webpackChunkName: "academy-python-trial" */ '../../lib/academy/pack.json');
        return module.default || module;
    }

    onAcademyBeforeUnload (event) {
        // The platform cannot promise to finish asynchronous storage work while
        // unloading. Warn only while this session has work that is not durable.
        if (!this._academyRestoring && (!this._academyRecord ||
            !(this._academyDirty || this._academyDraftTimer || this._academySaveTask ||
            this._academySaveError || Object.keys(this._academyTransientDrafts || {}).length))) return;
        event.preventDefault();
        event.returnValue = '';
    }

    retainAcademyWorkspace () {
        // A failed project commit can replace the VM's project without a
        // bundle-loaded event. Preserve the draft, but never hand its retired
        // document back to the replacement project during a locale remount.
        if (this.state.codeDocument === this._academyOwnedDocument) this.captureAcademyDraft();
        const saved = this._academyRecord ? this.persistAcademyProgress() : Promise.resolve(false);
        if (!this.academyOwnsDocument() || !this._academyPrevious) return;
        const handoff = {vm: this.props.vm, stage: this._academyStage,
            previous: this._academyPrevious, pack: this._academyPack,
            sourceState: this.codeDocumentState(this.codeDocumentSnapshot()),
            lessonId: this.state.academy.lessonId, activityId: this.state.academy.activityId,
            transientDrafts: this._academyTransientDrafts, storage: this._academyStorage,
            requestSerial: this._academyRequestSerial};
        // The old owner may still be writing the last draft. The replacement
        // must receive its acknowledged revision before attempting another save.
        handoff.ready = Promise.resolve(saved).then(() => ({record: this._academyRecord,
            writable: this._academyWritable, error: this._academySaveError}));
        academyWorkspaceHandoffs.set(this.props.vm, handoff);
    }

    restoreAcademyWorkspace () {
        const handoff = academyWorkspaceHandoffs.get(this.props.vm);
        if (!handoff) return Promise.resolve(false);
        academyWorkspaceHandoffs.delete(this.props.vm);
        const restoring = (async () => {
            const saved = await handoff.ready;
            if (this._unmounted || this.props.vm !== handoff.vm ||
                !handoff.stage?.isStage || handoff.stage.isOriginal === false ||
                this.props.vm.runtime?.getTargetForStage?.() !== handoff.stage ||
                this.state.academy || this._academyOpening) return false;
            // A project/bundle/source loaded during the remount takes priority.
            // Reopen only over the exact retained ordinary Code document.
            const previousDocument = handoff.previous.state.codeDocument;
            try {
                if (serializeCodeDocument(this.codeDocumentSnapshot()) !== serializeCodeDocument(previousDocument)) return false;
            } catch { return false; }
            this._academyPack = handoff.pack;
            this._academyRecord = saved.record;
            this._academyWritable = saved.writable;
            this._academySaveError = saved.error;
            this._academyStorage = handoff.storage;
            this._academyTransientDrafts = handoff.transientDrafts;
            this._academyPrevious = handoff.previous;
            this._academyRequestSerial = handoff.requestSerial;
            this._academyVm = this.props.vm;
            this._academyStage = handoff.stage;
            this._academyOwnedDocument = handoff.sourceState.codeDocument;
            this._academyRetiredDocument = null;
            this._academyCheckRequestId = null;
            this._academyNextCheck = null;
            this.setState({...handoff.sourceState,
                academy: {lessonId: handoff.lessonId, activityId: handoff.activityId, record: saved.record,
                    result: null, choiceId: '', detached: false, notice: '', saveError: saved.error,
                    saveStatus: saved.error || Object.keys(handoff.transientDrafts || {}).length ? 'unsaved' : 'saved'},
                libraryProgram: null, libraryTarget: null, cp1Active: false, cardiacActive: false,
                kim1Active: false, microtronicActive: false, asmRunDevice: null, importedPython: true,
                authoredSources: {python: handoff.sourceState.buffers.python}, output: null, status: '',
                busy: false, running: false, codeSessionRunning: false, codeInput: null, codeInputValue: '',
                codeRunLabel: '', conversionReport: null}, () => {
                this.captureAcademyDraft();
                this.persistAcademyProgress();
            });
            return true;
        })();
        this._academyRestoring = restoring;
        return restoring.finally(() => {
            if (this._academyRestoring === restoring) this._academyRestoring = null;
        });
    }

    academyContext (state = this.state) {
        const academy = state.academy;
        const pack = this._academyPack;
        if (!academy || !pack) return null;
        const lesson = pack.lessons.find(item => item.id === academy.lessonId);
        const activity = lesson?.activities.find(item => item.id === academy.activityId);
        if (!lesson || !activity) return null;
        return {pack, lesson, activity, locale: academyLocale(this.props.locale),
            source: state.buffers.python || '', sourceRevision: state.codeDocument?.revision,
            assistance: normalizeAcademyAssistance(this._academyRecord?.assistance[activity.id])};
    }

    academyOwnsDocument (state = this.state) {
        // Stop and sprite reordering rebuild runtime.targets without loading a
        // project. The original Stage object survives those operations; an
        // accepted replacement creates another Stage, even with the same ID.
        // No Stage means that project ownership cannot safely be established.
        return Boolean(state.academy && !state.academy.detached && this._academyVm === this.props.vm &&
            this._academyStage && this._academyStage.isStage && this._academyStage.isOriginal !== false &&
            this._academyStage === this.props.vm.runtime?.getTargetForStage?.() &&
            state.codeDocument === this._academyOwnedDocument && state.lang === 'python' &&
            state.codeDocument?.runtime === 'skulpt' && state.codeDocument?.target === null &&
            state.buffers.python === state.codeDocument.code && !state.libraryProgram && !state.libraryTarget &&
            !state.cp1Active && !state.cardiacActive && !state.kim1Active && !state.microtronicActive);
    }

    async openAcademyRequest (request) {
        if (!request || typeof request.lessonId !== 'string') return;
        if (this._academyRestoring) await this._academyRestoring;
        if (this._unmounted) return;
        const opening = {request, vm: this.props.vm, document: this.state.codeDocument,
            stage: this.props.vm.runtime?.getTargetForStage?.(), lang: this.state.lang, source: this.activeCode()};
        this._academyOpening = opening;
        try {
            const pack = await this.loadAcademyPack();
            if (this._unmounted || this._academyOpening !== opening || this.props.vm !== opening.vm ||
                !opening.stage?.isStage || opening.stage.isOriginal === false ||
                this.props.vm.runtime?.getTargetForStage?.() !== opening.stage) return;
            const requestedLesson = pack.lessons.find(item => item.id === request.lessonId);
            if (!requestedLesson) throw new Error('unknown-lesson');
            if (!this.academyOwnsDocument()) {
                if (opening.source.trim() && !(await confirmAsync(academyUI(this.props.locale).openConfirm))) return;
                if (this._unmounted || this._academyOpening !== opening || this.props.vm !== opening.vm ||
                    !opening.stage?.isStage || opening.stage.isOriginal === false ||
                    this.props.vm.runtime?.getTargetForStage?.() !== opening.stage) return;
                if (this.state.codeDocument !== opening.document || this.state.lang !== opening.lang ||
                    this.activeCode() !== opening.source) {
                    this.setState({status: academyUI(this.props.locale).changedWhileOpening});
                    return;
                }
                if (this._autosaveTimer) clearTimeout(this._autosaveTimer);
                this._autosaveTimer = null;
                const saved = this.writeAutosave();
                if (!saved && opening.source.length) {
                    this.setState({status: this._codeSaveError || this._codeRestoreError ||
                        academyUI(this.props.locale).storageError});
                    return;
                }
                const state = this.state;
                // Keep the prior source owner and independent machine drafts,
                // without reviving an old run or its output on return.
                const retained = this.codeDocumentState(this.codeDocumentSnapshot());
                for (const key of ['lang', 'buffers', 'authoredSources', 'importedPython', 'libraryProgram',
                    'libraryTarget', 'cp1Active', 'cardiacActive', 'kim1Active', 'microtronicActive',
                    'asmRunDevice', 'asmMode', 'asmDialect', 'asmListing', 'basicProfile', 'basicEngine',
                    'basicLineNumbers', 'basicPortableLibrary', 'basicFilename']) retained[key] = state[key];
                this._academyPrevious = {vm: this.props.vm, stage: opening.stage, state: retained,
                    restoreError: this._codeRestoreError, saveError: this._codeSaveError};
            }
            this._academyPack = pack;
            if (!this._academyRecord || this._academyRecord.packId !== pack.id) {
                try { this._academyStorage = localStorage; } catch { this._academyStorage = null; }
                const restored = loadAcademyProgress(this._academyStorage, pack);
                this._academyRecord = restored.record;
                this._academyWritable = restored.writable;
                this._academySaveError = restored.error;
            }
            const selection = this._academyRecord.selection;
            const lesson = request.resume === true && selection ?
                pack.lessons.find(item => item.id === selection.lessonId) || requestedLesson : requestedLesson;
            const activityId = request.activityId || (selection?.lessonId === lesson.id && selection.activityId);
            this.selectAcademyActivity(lesson.id,
                lesson.activities.find(item => item.id === activityId)?.id || lesson.activities[0].id);
        } catch (error) {
            if (!this._unmounted && this._academyOpening === opening) {
                this.setState({status: academyUI(this.props.locale).loadFailed});
            }
        } finally {
            if (this._academyOpening === opening) {
                this._academyOpening = null;
                this.props.onAcademyRequestHandled(request.requestId);
            }
        }
    }

    selectAcademyActivity (lessonId, activityId, {reset = false} = {}) {
        if (!this._academyPrevious || this._academyPrevious.vm !== this.props.vm ||
            !this._academyPrevious.stage?.isStage || this._academyPrevious.stage.isOriginal === false ||
            this._academyPrevious.stage !== this.props.vm.runtime?.getTargetForStage?.()) return false;
        const pack = this._academyPack;
        const lesson = pack?.lessons.find(item => item.id === lessonId);
        const activity = lesson?.activities.find(item => item.id === activityId);
        const asset = pack?.codeAssets.find(item => item.id === (activity?.starterRef || activity?.exampleRef));
        if (!lesson || !activity || !asset || typeof asset.source !== 'string') return false;
        if (!reset && this.academyOwnsDocument()) this.captureAcademyDraft();
        this._academyCheckRequestId = null;
        this.disposeCodeRun();
        const draft = activity.kind === 'code' &&
            (this._academyTransientDrafts?.[activity.id] || this._academyRecord.drafts[activity.id]);
        const source = academyDisplaySource(pack, asset, draft?.source);
        const document = createCodeDocument({lang: 'python', code: source, target: null, runtime: 'skulpt'});
        if (draft) document.revision = draft.sourceRevision + 1;
        const sourceState = this.codeDocumentState(document);
        this._academyOwnedDocument = sourceState.codeDocument;
        this._academyVm = this.props.vm;
        this._academyStage = this._academyPrevious.stage;
        this._academyRetiredDocument = null;
        const record = {...this._academyRecord, selection: {lessonId, activityId}};
        // Revisiting a prediction after its worked example cannot be presented
        // as an unseen prediction. Locale switches retain the same assistance.
        if (activity.kind === 'workedExample') {
            const prediction = lesson.activities.find(item => item.kind === 'prediction');
            if (prediction) record.assistance = {...record.assistance, [prediction.id]:
                normalizeAcademyAssistance({...record.assistance[prediction.id], workedExampleRevealed: true})};
        }
        this._academyRecord = record;
        this.setState({...sourceState, academy: {lessonId, activityId, record,
            result: null, choiceId: '', detached: false, notice: '', saveStatus: 'unsaved',
            saveError: this._academySaveError || null},
        libraryProgram: null, libraryTarget: null, cp1Active: false, cardiacActive: false,
        kim1Active: false, microtronicActive: false, asmRunDevice: null, importedPython: true,
        authoredSources: {python: source}, output: null, status: '', langMenuOpen: false,
        busy: false, running: false, conversionReport: null}, () => {
            this.captureAcademyDraft();
            this.persistAcademyProgress();
        });
        return true;
    }

    captureAcademyDraft (state = this.state) {
        const context = this.academyContext(state);
        if (!context || context.activity.kind !== 'code' || state.lang !== 'python') return;
        const draft = {source: context.source, sourceRevision: context.sourceRevision,
            locale: context.locale, semanticRevision: context.lesson.semanticRevision,
            translationVersion: context.lesson.localeRevisions[context.locale].revision};
        if (context.source.length > 65536) {
            this._academyTransientDrafts = {...this._academyTransientDrafts, [context.activity.id]: draft};
            if (!this._unmounted) this.setState(current => current.academy ? {
                academy: {...current.academy, saveStatus: 'unsaved'}} : null);
            return;
        }
        if (this._academyTransientDrafts) delete this._academyTransientDrafts[context.activity.id];
        this._academyRecord = {...this._academyRecord, drafts: {...this._academyRecord.drafts,
            [context.activity.id]: draft}};
        this._academyDirty = true;
    }

    updateAcademyOwnership (prevProps, prevState) {
        if (!this.state.academy) return;
        if (!this.academyOwnsDocument() && !this.state.academy.detached) {
            const previousOwned = prevState.codeDocument === this._academyOwnedDocument;
            if (this.state.codeDocument === this._academyOwnedDocument) {
                this._academyRetiredDocument = this._academyOwnedDocument;
            }
            this._academyOwnedDocument = null;
            this._academyVm = null;
            this._academyStage = null;
            this._academyPrevious = null;
            this._academyCheckRequestId = null;
            if (previousOwned) this.captureAcademyDraft(prevState);
            this.disposeCodeRun();
            this.setState(state => ({academy: {...state.academy, detached: true, result: null,
                record: this._academyRecord}}));
            this.persistAcademyProgress();
        } else if (prevProps.locale !== this.props.locale) {
            this._academyCheckRequestId = null;
            this.setState(state => ({academy: {...state.academy, result: null, choiceId: ''}}));
        }
    }

    persistAcademyProgress () {
        this._academyDirty = true;
        if (this._academyDraftTimer) clearTimeout(this._academyDraftTimer);
        this._academyDraftTimer = null;
        if (this._academySaveTask) return this._academySaveTask;
        if (!this._academyWritable) {
            if (!this._unmounted) this.setState(state => state.academy ? {academy: {...state.academy,
                record: this._academyRecord, saveStatus: 'unsaved', saveError: this._academySaveError}} : null);
            return Promise.resolve(false);
        }
        const task = async () => {
            while (this._academyDirty) {
                this._academyDirty = false;
                const snapshot = this._academyRecord;
                if (!this._unmounted) this.setState(state => state.academy ? {academy: {...state.academy,
                    record: this._academyRecord, saveStatus: 'saving'}} : null);
                const saved = await saveAcademyProgress(this._academyStorage, snapshot);
                if (!saved.ok) {
                    this._academySaveError = saved.error;
                    this._academyWritable = false;
                    if (!this._unmounted) this.setState(state => state.academy ? {academy: {...state.academy,
                        record: this._academyRecord, saveStatus: 'unsaved', saveError: saved.error}} : null);
                    return false;
                }
                const changed = this._academyRecord !== snapshot;
                this._academyRecord = changed ? {...this._academyRecord, revision: saved.record.revision} : saved.record;
                this._academyDirty = changed;
                this._academySaveError = null;
                if (!this._unmounted) this.setState(state => state.academy ? {academy: {...state.academy,
                    record: this._academyRecord, saveStatus: Object.keys(this._academyTransientDrafts || {}).length ? 'unsaved' :
                        changed ? 'saving' : 'saved', saveError: null}} : null);
            }
            return true;
        };
        this._academySaveTask = task().finally(() => { this._academySaveTask = null; });
        return this._academySaveTask;
    }

    academyCurrentAttempt (requestId = this._academyCheckRequestId) {
        const context = this.academyContext();
        if (!context || !this.academyOwnsDocument() || context.activity.kind !== 'code' || !requestId) return null;
        try { return createAcademyAttempt({...context, requestId}); } catch { return null; }
    }

    async checkAcademyActivity () {
        if (!this.academyOwnsDocument() || this.state.running) return;
        const requestId = `academy-${Date.now()}-${++this._academyRequestSerial}`;
        this._academyCheckRequestId = requestId;
        const attempt = this.academyCurrentAttempt(requestId);
        if (!attempt) {
            this.setState(state => ({academy: {...state.academy, result: {status: 'unsupported'}}}));
            return;
        }
        this.captureAcademyDraft();
        this.setState(state => ({academy: {...state.academy, result: null}}));
        // One-shot internal handoff: React's ordinary onClick event is never
        // interpreted as a grading request by run().
        this._academyNextCheck = attempt;
        await this.run();
    }

    finishAcademyCheck (attempt, execution) {
        if (this._unmounted || this._academyRecord?.packId !== attempt.packId) return;
        const result = gradeAcademyOutput(attempt, execution, this.academyCurrentAttempt());
        this._academyRecord = appendAcademyAttempt(this._academyRecord, attempt.activityId, result);
        this.setState(state => state.academy ? {academy: {...state.academy, record: this._academyRecord,
            ...(state.academy.activityId === attempt.activityId && this._academyCheckRequestId === attempt.requestId
                ? {result} : {})}} : null);
        this.persistAcademyProgress();
    }

    chooseAcademyPrediction (choiceId) {
        const context = this.academyContext();
        if (!this.academyOwnsDocument() || context?.activity.kind !== 'prediction' ||
            !context.activity.choices.some(choice => choice.id === choiceId)) return;
        this.setState(state => ({academy: {...state.academy, choiceId, result: null}}));
    }

    checkAcademyPrediction () {
        const context = this.academyContext();
        if (!context || !this.academyOwnsDocument() || context.activity.kind !== 'prediction') return;
        const choiceId = this.state.academy.choiceId;
        if (!context.activity.choices.some(choice => choice.id === choiceId)) return;
        const grade = gradeAcademyPrediction({activity: context.activity, choiceId, assistance: context.assistance});
        const result = {...grade, packId: context.pack.id, packVersion: context.pack.contentVersion,
            packDigest: context.pack.packDigest,
            lessonId: context.lesson.id, activityId: context.activity.id, semanticRevision: context.lesson.semanticRevision,
            locale: context.locale, translationVersion: context.lesson.localeRevisions[context.locale].revision,
            source: context.source, sourceRevision: context.sourceRevision,
            graderVersion: 'academy-prediction-v1', requestId: `prediction-${Date.now()}-${++this._academyRequestSerial}`,
            runtimeIdentity: academyRuntimeIdentity(context.pack)};
        this._academyRecord = appendAcademyAttempt(this._academyRecord, context.activity.id, result);
        this._academyRecord = {...this._academyRecord, assistance: {...this._academyRecord.assistance,
            [context.activity.id]: {...context.assistance, workedExampleRevealed: true}}};
        this.setState(state => ({academy: {...state.academy, result, record: this._academyRecord}}));
        this.persistAcademyProgress();
    }

    revealAcademyAssistance (hintId, solution = false) {
        const context = this.academyContext();
        if (!context || !this.academyOwnsDocument() || context.activity.kind !== 'code') return;
        if (!solution && !context.activity.hints.some(hint => hint.id === hintId)) return;
        const assistance = {...context.assistance,
            hintIds: solution ? context.assistance.hintIds || [] :
                [...new Set([...(context.assistance.hintIds || []), hintId])],
            solutionRevealed: Boolean(solution || context.assistance.solutionRevealed)};
        this._academyRecord = {...this._academyRecord, assistance: {...this._academyRecord.assistance,
            [context.activity.id]: assistance}};
        this.setState(state => ({academy: {...state.academy, record: this._academyRecord}}));
        this.persistAcademyProgress();
    }

    async resetAcademyActivity () {
        const academy = this.state.academy;
        const document = this.state.codeDocument;
        if (!this.academyOwnsDocument() || !(await confirmAsync(academyUI(this.props.locale).resetConfirm))) return;
        if (this._unmounted || this.state.academy?.activityId !== academy.activityId ||
            this.state.codeDocument !== document || !this.academyOwnsDocument()) return;
        const record = {...this._academyRecord};
        for (const field of ['drafts', 'attempts', 'assistance', 'historyOmitted']) {
            record[field] = {...record[field]};
            delete record[field][academy.activityId];
        }
        this._academyRecord = record;
        if (this._academyTransientDrafts) delete this._academyTransientDrafts[academy.activityId];
        this.selectAcademyActivity(academy.lessonId, academy.activityId, {reset: true});
    }

    closeAcademy () {
        if (!this.state.academy) return;
        const owns = this.academyOwnsDocument();
        const retainedDocument = this._academyOwnedDocument;
        const retainedSource = this.state.codeDocument === retainedDocument;
        if (retainedSource) this.captureAcademyDraft();
        const previous = this._academyPrevious;
        this._academyCheckRequestId = null;
        if (retainedSource) this.disposeCodeRun();
        if (!owns && retainedSource) this._academyRetiredDocument = retainedDocument;
        this._academyOwnedDocument = null;
        this._academyVm = null;
        this._academyStage = null;
        this._academyPrevious = null;
        this.persistAcademyProgress();
        const restore = owns && previous && previous.vm === this.props.vm &&
            previous.stage === this.props.vm.runtime?.getTargetForStage?.();
        if (restore) {
            this._codeRestoreError = previous.restoreError;
            this._codeSaveError = previous.saveError;
        }
        this.setState({...(restore ? previous.state : {}), academy: null,
            ...(restore ? {status: '', output: null, running: false} : {})});
    }

    async exportAcademyCode (copy = false) {
        const context = this.academyContext();
        if (!context || !this.academyOwnsDocument()) return;
        const activityId = context.activity.id;
        let notice;
        try {
            const exported = exportAcademySource(context.pack, context.activity, context.source);
            if (copy) {
                if (!navigator.clipboard?.writeText) throw new Error('clipboard-unavailable');
                await navigator.clipboard.writeText(exported.text);
            } else await downloadBlob(exported.filename, new Blob([exported.text], {type: 'text/x-python;charset=utf-8'}));
            notice = copy ? 'copied' : 'exported';
        } catch { notice = copy ? 'copy-failed' : 'export-failed'; }
        if (!this._unmounted) this.setState(state => state.academy?.activityId === activityId ? {
            academy: {...state.academy, notice}} : null);
    }

    async exportAcademyRecovery () {
        if (!this._academyRecord) return;
        // Build the exact export below without changing the live record. This
        // lets a learner download current work while reviewing an import.
        try {
            let record = {...this._academyRecord,
                drafts: {...this._academyRecord.drafts, ...this._academyTransientDrafts}};
            const context = this.academyOwnsDocument() && this.academyContext();
            if (context?.activity?.kind === 'code') record = {...record, drafts: {...record.drafts,
                [context.activity.id]: {source: context.source, sourceRevision: context.sourceRevision,
                    locale: context.locale, semanticRevision: context.lesson.semanticRevision,
                    translationVersion: context.lesson.localeRevisions[context.locale].revision}}};
            const text = exportAcademyProgress(record, this._academyPack);
            await downloadBlob('brickwright-academy-progress.json', new Blob([text], {type: 'application/json'}));
        } catch {
            if (!this._unmounted) this.setState(state => state.academy ? {
                academy: {...state.academy, notice: 'export-failed'}} : null);
        }
    }

    academyRecoveryIsCurrent (request) {
        const academy = this.state.academy;
        return Boolean(request && this._academyRecoveryRequest === request && !this._unmounted &&
            this.academyOwnsDocument() && !this.state.running && !this.state.busy && !this.state.codeSessionRunning &&
            this.props.vm === request.vm && this._academyStage === request.stage &&
            this._academyPack === request.pack && this._academyPrevious === request.previous &&
            this.state.codeDocument === request.document && academyLocale(this.props.locale) === request.locale &&
            academy.lessonId === request.lessonId && academy.activityId === request.activityId &&
            academy.choiceId === request.choiceId && academy.result === request.result &&
            this._codeSession === request.session &&
            this._academyRecord.attempts === request.attempts && this._academyRecord.assistance === request.assistance &&
            (!request.record || this._academyRecord === request.record) &&
            (!request.record || this._academyTransientDrafts === request.transientDrafts));
    }

    async previewAcademyRecovery (file) {
        if (!file || this._academyRecoverySaving || !this.academyOwnsDocument()) return false;
        if (this.state.running || this.state.busy || this.state.codeSessionRunning) {
            this.setState(state => ({academy: {...state.academy, notice: 'recovery-running'}}));
            return false;
        }
        const academy = this.state.academy;
        const request = {vm: this.props.vm, stage: this._academyStage, pack: this._academyPack,
            previous: this._academyPrevious, document: this.state.codeDocument,
            locale: academyLocale(this.props.locale), lessonId: academy.lessonId, activityId: academy.activityId,
            choiceId: academy.choiceId, result: academy.result, session: this._codeSession,
            attempts: this._academyRecord.attempts, assistance: this._academyRecord.assistance};
        this._academyRecoveryRequest = request;
        this.setState(state => ({academy: {...state.academy, recoveryPreview: null, recoveryBusy: true,
            notice: 'recovery-reading'}}));
        try {
            if (!Number.isSafeInteger(file.size) || file.size < 0 || file.size > ACADEMY_RECOVERY_MAX_BYTES) {
                throw new Error('recovery-too-large');
            }
            if (typeof file.arrayBuffer !== 'function') throw new Error('recovery-read-failed');
            let bytes;
            try { bytes = await file.arrayBuffer(); } catch { throw new Error('recovery-read-failed'); }
            if (!Number.isSafeInteger(bytes?.byteLength) || bytes.byteLength > ACADEMY_RECOVERY_MAX_BYTES) {
                throw new Error('recovery-too-large');
            }
            let text;
            try { text = new TextDecoder('utf-8', {fatal: true}).decode(bytes); }
            catch { throw new Error('recovery-invalid'); }
            if (!this.academyRecoveryIsCurrent(request)) throw new Error('recovery-stale');
            const recovery = parseAcademyRecovery(text, request.pack);
            // A preview is based on the acknowledged local record, never the
            // backup's browser revision or an older in-flight save snapshot.
            this.captureAcademyDraft();
            const saved = await this.persistAcademyProgress();
            if (!this.academyRecoveryIsCurrent(request)) throw new Error('recovery-stale');
            if (!saved || !this._academyWritable) throw new Error('recovery-storage-blocked');
            request.record = this._academyRecord;
            request.transientDrafts = this._academyTransientDrafts;
            request.prepared = prepareAcademyRecoveryImport(request.record, recovery, request.pack,
                {transientDrafts: request.transientDrafts || {}});
            this.setState(state => ({academy: {...state.academy, recoveryPreview: request.prepared.summary,
                recoveryBusy: false, notice: ''}}));
            return true;
        } catch (error) {
            if (this._academyRecoveryRequest === request) {
                this._academyRecoveryRequest = null;
                if (!this._unmounted) this.setState(state => state.academy ? {academy: {...state.academy,
                    recoveryPreview: null, recoveryBusy: false,
                    notice: /^recovery-/.test(error.message) ? error.message : 'recovery-invalid'}} : null);
            }
            return false;
        }
    }

    cancelAcademyRecovery () {
        if (this._academyRecoverySaving) return;
        this._academyRecoveryRequest = null;
        if (!this._unmounted) this.setState(state => state.academy ? {academy: {...state.academy,
            recoveryPreview: null, recoveryBusy: false, notice: ''}} : null);
    }

    applyAcademyRecovery () {
        const request = this._academyRecoveryRequest;
        if (this._academyRecoverySaving) return this._academySaveTask || Promise.resolve(false);
        if (!request?.prepared || !this.academyRecoveryIsCurrent(request) || this._academySaveTask) {
            this._academyRecoveryRequest = null;
            if (!this._unmounted) this.setState(state => state.academy ? {academy: {...state.academy,
                recoveryPreview: null, recoveryBusy: false, notice: 'recovery-stale'}} : null);
            return Promise.resolve(false);
        }
        if (!this._academyWritable) {
            this.setState(state => ({academy: {...state.academy, notice: 'recovery-storage-blocked'}}));
            return Promise.resolve(false);
        }
        this._academyRecoverySaving = true;
        this._academyDirty = false;
        this.setState(state => ({academy: {...state.academy, recoveryBusy: true}}));
        // Assign the shared save task before a synchronous test lock or a queued
        // browser lock can publish. Normal draft saves wait behind this task.
        const task = Promise.resolve().then(async () => {
            const prepared = request.prepared;
            const saved = await saveAcademyProgress(this._academyStorage, prepared.record, {
                canCommit: () => this.academyRecoveryIsCurrent(request),
                onCommit: record => {
                    this._academyRecord = record;
                    this._academyTransientDrafts = prepared.transientDrafts;
                    this._academySaveError = null;
                    this._academyCheckRequestId = null;
                    this._academyNextCheck = null;
                    this._academyRecoveryRequest = null;
                    const selection = record.selection || {lessonId: request.lessonId, activityId: request.activityId};
                    // reset skips capturing the pre-import source back over the
                    // acknowledged restored draft. It does not erase history.
                    this.selectAcademyActivity(selection.lessonId, selection.activityId, {reset: true});
                    if (!this._unmounted) this.setState(state => state.academy ? {academy: {...state.academy,
                        recoveryBusy: false, recoveryPreview: null, notice: 'recovery-restored'}} : null);
                }
            });
            if (!saved.ok) {
                if (saved.error !== 'recovery-stale') {
                    this._academySaveError = saved.error;
                    this._academyWritable = false;
                }
                if (this._academyRecoveryRequest === request) {
                    this._academyRecoveryRequest = null;
                    if (!this._unmounted) this.setState(state => state.academy ? {academy: {...state.academy,
                        recoveryPreview: null, recoveryBusy: false,
                        notice: saved.error === 'recovery-stale' ? 'recovery-stale' : 'recovery-save-failed',
                        ...(saved.error === 'recovery-stale' ? {} : {saveStatus: 'unsaved', saveError: saved.error})}} : null);
                }
                return false;
            }
            return true;
        });
        this._academySaveTask = task.finally(() => {
            this._academySaveTask = null;
            this._academyRecoverySaving = false;
            // Selection captures a fresh source revision; edits/locale teardown
            // during a refused import may also have queued a normal draft save.
            // Waiting for this flush keeps the existing locale handoff contract.
            if (this._academyDirty) return this.persistAcademyProgress();
        });
        return this._academySaveTask;
    }

    renderAcademyPanel () {
        const context = this.academyContext();
        if (!context) return null;
        const academy = this.state.academy;
        return <AcademyPanel {...context} record={academy.record} result={academy.result}
            choiceId={academy.choiceId} running={this.state.running} owned={this.academyOwnsDocument()}
            unsavedDrafts={Object.keys(this._academyTransientDrafts || {}).length}
            saveStatus={academy.saveStatus} saveError={academy.saveError} notice={academy.notice}
            recoveryPreview={academy.recoveryPreview} recoveryBusy={Boolean(academy.recoveryBusy)}
            onImportRecovery={file => this.previewAcademyRecovery(file)}
            onApplyRecovery={() => this.applyAcademyRecovery()} onCancelRecovery={() => this.cancelAcademyRecovery()}
            onLesson={lessonId => {
                const lesson = context.pack.lessons.find(item => item.id === lessonId);
                if (lesson) this.selectAcademyActivity(lessonId, lesson.activities[0].id);
            }}
            onActivity={activityId => this.selectAcademyActivity(context.lesson.id, activityId)}
            onChoice={choiceId => this.chooseAcademyPrediction(choiceId)}
            onPrediction={() => this.checkAcademyPrediction()} onRun={() => this.run()}
            onCheck={() => this.checkAcademyActivity()} onStop={this._onExplicitStopCodeRun}
            onHint={hintId => this.revealAcademyAssistance(hintId)}
            onSolution={() => this.revealAcademyAssistance(null, true)}
            onClose={() => this.closeAcademy()}
            onResume={() => this.openAcademyRequest({lessonId: context.lesson.id, activityId: context.activity.id})}
            onReset={() => this.resetAcademyActivity()} onExport={() => this.exportAcademyCode()}
            onCopy={() => this.exportAcademyCode(true)} onRecovery={() => this.exportAcademyRecovery()} />;
    }

    writeAutosave () {
        // Academy drafts have their own versioned record. Project exports and
        // ordinary Code autosave keep the document retained before the trial.
        if (this.academyOwnsDocument()) return !(this._academyPrevious?.restoreError || this._academyPrevious?.saveError);
        // Ownership can expire before the loader publishes a replacement Code
        // document. Do not promote the still-visible Academy source into the
        // newly accepted project's autosave, including after the panel closes.
        if (this.state.codeDocument && (this.state.codeDocument === this._academyOwnedDocument ||
            this.state.codeDocument === this._academyRetiredDocument)) return false;
        // An unreadable/future record is retained until an explicit new edit or
        // source load. Merely opening a tab must not overwrite it with emptiness.
        if (this._codeRestoreError) return false;
        try {
            // DOS worksheets keep an independent in-session draft. Persist
            // the active draft as a Code document without replacing the
            // source that owns the in-memory conversion buffers.
            const {lang, buffers} = this.state;
            const document = isDosSourceLanguage(lang) ? retainPascalExampleDrafts(createCodeDocument({
                lang, code: buffers[lang] || '',
                target: (lang === 'sql' && this.selectedSqlProfile() === 'sqlite-in-app') ||
                    (lang === 'logo' && this.selectedLogoProfile() !== LOGO_BERKELEY_PROFILE) ? null : DOS_SOURCE_LANGUAGES[lang]
            }), this.state.codeDocument) : this.codeDocumentSnapshot();
            const saved = lang === 'pascal' && !document.pascal ?
                adoptLegacyPascalProfile(document, this.codeActionPreference(`run:pascal:${document.target || ''}`)) : document;
            localStorage.setItem(BW_AUTOSAVE_KEY, serializeCodeDocument(saved));
            this._codeSaveError = null;
            return true;
        } catch (error) {
            this._codeSaveError = `Code remains in the editor, but could not be saved: ${error.message}`;
            if (!this._unmounted) this.setState({status: this._codeSaveError});
            return false;
        }
    }

    /** Which tab owns a filename, preferring the one already open (.py is shared). */
    langForFile (name) {
        const ext = (String(name).match(/\.([^.]+)$/) || [])[1];
        if (!ext) return null;
        const e = ext.toLowerCase();
        if (e === 's') return 'asm';           // gas-style suffix
        if (e === 'lst') return 'asm';
        if (e === 'lg') return 'logo';
        if (CODE_FILES[this.state.lang] && CODE_FILES[this.state.lang].ext === e) return this.state.lang;
        return Object.keys(CODE_FILES).find(k => CODE_FILES[k].ext === e) || null;
    }

    // Open a source file from disk into the tab that owns its extension. A
    // plain file input rather than showOpenFilePicker: that API is
    // Chromium-only and this has to work in Safari too, which is the same
    // reason deployToPico falls back to downloading main.py.
    openCodeFile (e) {
        const file = (e.target.files || [])[0];
        e.target.value = '';           // so re-opening the same file fires again
        if (!file || this.state.busy) return;
        this.publishGameControls(null);
        this._makeCodeProject = null;
        this._makeCodeImportedCode = null;
        // A compiled artefact from ANOTHER editor — a MakeCode .hex/.uf2/.png
        // cartridge, or a MicroPython .hex — is not source we can read as
        // text, but it is not opaque either: both formats carry the project
        // inside them. That import is its own path.
        if (isImportableArtefact(file.name)) {
            this.openArtefactFile(file);
            return;
        }
        const lang = this.langForFile(file.name);
        if (!lang) {
            this.setState({status: this.L.openBad(file.name)});
            return;
        }
        if (CODE_FILES[lang].ext === 'e') return this.openAckEmSource(file);
        const reader = new FileReader();
        reader.onload = () => {
            this._codeRestoreError = null;
            this._codeArtwork = null;
            this._animationImport = null;
            this._makeCodeRequest = null;
            const profile = lang === 'basic' && this.standaloneBasicProfile(lang);
            if (profile || isDosSourceLanguage(lang) || lang === 'pascal-m') {
                this.setState(st => ({lang, output: null, buffers: {...st.buffers, [profile?.id || lang]: String(reader.result)},
                    status: this.L.openDone(file.name, LANG_LABEL[lang])}));
                return;
            }
            this.setState(st => ({
            ...this.codeDocumentState(createCodeDocument({lang, code: String(reader.result)})), uploads: [],
            basicFilename: lang === 'basic' ? file.name : 'editor.bas',
            basicWarnings: [], basicGenerationFailed: false,
            // Same exclusivity the editor's own onChange uses: one authored
            // buffer at a time, so a stale translation of the PREVIOUS source
            // cannot sit in another tab pretending to match.
            asmMode: lang === 'asm' ? 'source' : st.asmMode,
            output: null,
            status: this.L.openDone(file.name, LANG_LABEL[lang] || lang)
            }));
        };
        reader.onerror = () => this.setState({status: this.L.stError(`Could not read ${file.name}`)});
        reader.readAsText(file);
    }

    async openAckEmSource (file) {
        const request = this.beginCodeExampleSelection();
        try {
            if (file.size > 512 * 1024) throw new Error('ACK source exceeds 512 KiB.');
            const code = await file.text();
            if (!this.ownsCodeExampleSelection(request)) return;
            const lang = ackExternalEmSourceLanguage(code);
            if (!lang) throw new Error('Open a readable EM22 or EM44 module starting with mes 2,2,2 or mes 2,4,4.');
            this._codeArtwork = null;
            this._animationImport = null;
            this._makeCodeRequest = null;
            this.leaveCp1();
            this.leaveCardiac();
            await this.applyCodeExamplePatch(request, {
                ...this.authoredCodeState(lang, code, null),
                authoredSources: {[lang]: code}, uploads: [], output: null, codeExampleTitle: null,
                libraryTarget: null, libraryProgram: null, picoBasicMachine: null, basicProfileDevice: null,
                asmRunDevice: null, cp1Active: false, cardiacActive: false, kim1Active: false, microtronicActive: false,
                status: this.L.openDone(file.name, LANG_LABEL[lang])
            });
        } catch (error) {
            if (this.ownsCodeExampleSelection(request)) this.setState({status: this.L.stError(error.message)});
        }
    }

    /**
     * Import a compiled artefact from another editor.
     *
     * Three outcomes, and the status line tells the user which one they
     * got, because the difference matters to what they can do next:
     * a MicroPython hex is a program our simulator RUNS; a MakeCode
     * micro:bit project is source we can read and translate; a MakeCode
     * Arcade game is translated into sprites and opens on the 160x120
     * console surface; unsupported engine features remain explicitly listed.
     *
     * The importer is loaded on demand: it carries an LZMA decoder and a
     * PNG decoder that no other part of the app needs, and nobody should
     * pay for them until they open a .hex.
     */
    /**
     * Hand a compiled AVR program to the Arduboy pane and show it.
     *
     * The pane may not be mounted yet — switching the dock and loading the
     * program are one gesture — so the program is parked on the window for
     * the pane to collect on mount, as well as announced for a pane that
     * is already there.
     */
    runArduboyProgram (hex, label) {
        try {
            window.__bwArduboyPending = {hex, name: label};
            localStorage.setItem('bw-stage-circuit', '1');
            localStorage.setItem('bw-debug-dock', 'arduboy');
            // The right pane must be OPEN, not merely mounted, or the
            // console is in the DOM and invisible — the same trap the
            // controller dock documents.
            localStorage.setItem('bw-right-pane-hidden', '0');
            window.dispatchEvent(new CustomEvent('bw-settings-change', {
                detail: {key: 'bw-right-pane-hidden', value: '0'}
            }));
            window.dispatchEvent(new CustomEvent('bw-settings-change', {
                detail: {key: 'bw-debug-dock', value: 'arduboy'}
            }));
            window.dispatchEvent(new CustomEvent('bw-arduboy-load', {detail: {hex, name: label}}));
            this.setState({status: this.L.arduboyRunning(label)});
        } catch (e) {
            this.setState({status: this.L.mcFailed(label, (e && e.message) || String(e))});
        }
    }

    /**
     * Build a .hex a real micro:bit or Calliope will run, and download it.
     *
     * MicroPython is interpreted, so there is nothing to compile and no
     * server to ask: a flashable image is the RUNTIME with the script
     * appended at 0x3E000. The only thing we do not have is the runtime,
     * and it is 1.8 MB — too big to bundle into an app whose whole first
     * paint is 3.8 MB, and not ours to fetch by name at click time.
     *
     * So it is asked for once and kept for the session. Two ways to
     * supply it, and the second is why this is not a nuisance:
     *
     *   - pick a MicroPython .hex (python.microbit.org, uflash, or the
     *     one that came with the board), or
     *   - simply IMPORT one first — a downloaded MicroPython hex is
     *     runtime + script, so opening one to read its Python already
     *     hands us the runtime, and this button then needs nothing.
     */
    async downloadMicrobitHex () {
        const readSource = () => this.state.buffers.micropython || '';
        const script = readSource();
        if (this.state.busy) return;
        if (!script.trim()) { this.setState({status: this.L.mcExportEmpty}); return; }
        const build = this.beginCodeBuild(readSource);
        if (!build) return;
        const device = this.codeDevice() || 'microbit';
        this.setState({busy: true, status: ''});
        let status;
        try {
            const hex = await this.prepareMicrobitHex(script, device, build);
            if (!hex || !build.current()) return;
            const name = `${device.toLowerCase()}-program.hex`;
            await this._download(name, hex, 'application/octet-stream', {isCurrent: build.current});
            status = this.L.microbitHexReady(name);
        } catch (error) {
            status = this.L.mcFailed('hex', error.message);
        } finally {
            if (build.finish()) this.setState({busy: false, ...(status !== undefined && {status})});
        }
    }

    /** Flash a micro:bit V2 over its DAPLink WebUSB interface. */
    async flashMicrobitViaSwd () {
        const readSource = () => this.state.buffers.micropython || '';
        const script = readSource();
        if (this.state.busy) return;
        if (!script.trim()) { this.setState({status: this.L.mcExportEmpty}); return; }
        if (typeof navigator === 'undefined' || !navigator.usb) {
            this.setState({status: this.L.flashNoWebUsb});
            return;
        }
        const build = this.beginCodeBuild(readSource);
        if (!build) return;
        this.setState({busy: true, status: this.L.microbitFlashPick});
        let status;
        try {
            // Invoke the WebUSB chooser on the click, before a firmware prompt.
            const device = await navigator.usb.requestDevice({filters: [{vendorId: 0x0d28}]});
            if (!build.current()) return;
            const hex = await this.prepareMicrobitHex(script, 'microbit', build);
            if (!hex || !build.current()) return;
            this.setState({status: this.L.microbitFlashPrep});
            const flasher = await import(/* webpackChunkName: "bw-flasher" */ '../../lib/flasher.js');
            if (!build.current()) return;
            const done = await this.writeFirmwareWhenAvailable(build, () => {
                this.setState({status: this.L.microbitFlashing});
                return flasher.flashDaplinkMicrobit(device, hex, {log: () => {}});
            });
            if (done) status = this.L.microbitFlashDone(done.bytes);
        } catch (error) {
            status = error.name === 'NotFoundError' ? this.L.flashNoPort : this.L.flashFail(error.message);
        } finally {
            if (build.finish()) this.setState({busy: false, ...(status !== undefined && {status})});
        }
    }

    async prepareMicrobitHex (script, device, build) {
        let firmware = this._microbitFirmwareDevice === device ? this._microbitFirmwareHex : null;
        if (!firmware) {
            firmware = await this._askForFirmware(build);
            if (!firmware || !build.current()) return null;
            this._microbitFirmwareDevice = device;
            this._microbitFirmwareHex = firmware;
        }
        const {appendScript} = await import(
            /* webpackChunkName: "bw-makecode" */ '../../lib/bw-makecode/micropython-hex.js');
        return build.current() ? appendScript(firmware, script) : null;
    }

    /** Pick runtime firmware. Closing the chooser or switching routes releases the build. */
    _askForFirmware (build) {
        if (!build.current()) return Promise.resolve(null);
        return new Promise((resolve, reject) => {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.hex';
            const finish = (text, error) => {
                input.onchange = input.oncancel = null;
                build.signal.removeEventListener('abort', cancel);
                if (error) reject(error);
                else resolve(text);
            };
            const cancel = () => finish(null);
            input.oncancel = cancel;
            input.onchange = () => {
                const file = input.files?.[0];
                if (!file || !build.current()) { cancel(); return; }
                const reader = new FileReader();
                reader.onload = () => {
                    if (!build.current()) { cancel(); return; }
                    const text = String(reader.result || '');
                    if (!/^\s*:[0-9A-Fa-f]{8}/.test(text)) {
                        this.setState({status: this.L.microbitFirmwareBad(file.name)});
                        cancel();
                        return;
                    }
                    finish(text);
                };
                reader.onerror = cancel;
                try { reader.readAsText(file); } catch (error) { finish(null, error); }
            };
            build.signal.addEventListener('abort', cancel, {once: true});
            this.setState({status: this.L.microbitNeedFirmware});
            if (!build.current()) { cancel(); return; }
            try { input.click(); } catch (error) { finish(null, error); }
        });
    }

    /** Hand the browser a file. */
    _download (name, text, type, options) {
        return downloadBlob(name, new Blob([text], {type: type || 'text/plain'}), options);
    }

    /**
     * WHICH DEVICE THE ASM TAB IS WRITING FOR.
     *
     * This used to read `currentStc().device` alone, and that is only ever
     * populated by a COMPILE — so a device the user had just chosen from the
     * picker did not reach this tab until they had also compiled something,
     * and for the 8086 (no blocks path, so nothing to compile) it would never
     * have arrived at all. The DEVICE line in the pseudocode buffer is what
     * `setDevice` writes immediately, so it is asked first; `stc.device` is
     * the fallback for a project that arrived without one (an imported .sb3,
     * a machine-class example), and the runtime's published id/core after
     * that, which is how a CPU seated on the circuit board reaches here.
     *
     * One resolution, used by BOTH the example list and the ▶ button: two
     * different answers in one tab is how a program gets assembled for a
     * device the examples were not written for.
     */
    _asmDevice () {
        const stc = this.currentStc();
        const rt = this.props.vm && this.props.vm.runtime;
        return this.state.asmRunDevice || this.state.libraryTarget || this.currentDevice() ||
            (stc && stc.device) ||
            (rt && (rt.bwDeviceId || rt.bwDeviceCore)) || '';
    }

    selectAsmRunProfile (id) {
        if (this.state.busy || this.state.running || this.state.libraryProgram?.language === 'asm') return;
        if (id === '__all_profiles__') {
            this.setState(state => ({asmProfileOverride: !state.asmProfileOverride}));
            return;
        }
        if (id === 'machine') {
            this.setState({asmRunDevice: null, asmDialect: 'auto', asmProfileOverride: false});
            return;
        }
        const profile = asmEditorProfiles.find(option => option.id === id);
        if (!profile || !asmProfileEnabled(profile, this._asmDevice(), {
            override: this.state.asmProfileOverride, remote: remoteToolchainsAllowed()
        })) return;
        const device = this.codeDevice();
        if (!device || !asmProfileEnabled(profile, device)) return this.setDevice(profile.device);
        this.setState({asmRunDevice: device, asmMode: 'source', asmDialect: 'auto', asmProfileOverride: false,
            output: null, status: ''});
    }

    /** Starter programs for the selected device, or none. */
    _asmExamples (device = this.codeDevice()) {
        const examples = asmExamplesFor(device);
        if (isSpectrumDevice(device)) return examples;
        const target = device && asmTargetForDevice(device);
        const machine = blinkMachines.find(item => item.device === device || item.device === target);
        const blink = examples.find(item => item.id === 'blink');
        const source = machine ? blinkSource(machine.family) : blink?.source;
        const starter = {id: 'blink0', label: 'Blink 0', labelDe: 'LED 0 blinken', source: source || blinkStarter};
        return !device || source ? [starter, ...examples.filter(item => item !== blink)] : examples;
    }

    /**
     * The attribution the shipped examples travel under, or null when the
     * current device's examples were written here.
     *
     * Rendered beside the picker rather than kept in a notices file: MIT asks
     * for the notice to accompany the code, and a learner who never opens
     * THIRD-PARTY-NOTICES.md has still been shown who wrote the program they
     * are reading.
     */
    _asmCredit () {
        const source = (this.state.buffers.asm || '').trim();
        const ex = this._asmExamples().find(e => e.attribution && e.source.trim() === source);
        return ex ? ex.attribution : null;
    }

    async loadStcFirmwareCircuit (id) {
        const example = STC_FIRMWARE_EXAMPLES.find(item => item.id === id);
        if (!example || this.state.busy) return;
        const german = pickLocale(this.props.locale) === 'de';
        const name = german ? example.labelDe : example.label;
        if (!(await confirmAsync(this.L.stcFirmwareReplace(`${name} · ${example.device.toUpperCase()}`)))) return;
        this.setState({busy: true, status: this.L.stcFirmwareLoading});
        let conversionRequest = null;
        try {
            const {circuit, detail} = await loadStcFirmwareExample(id);
            if (this.props.vm.stopAll) this.props.vm.stopAll();
            const stc = {device: detail.firmware.device, clock: detail.firmware.fCpu, pins: []};
            // Use the normal project-loading path so an earlier project's
            // blocks cannot continue driving this firmware's circuit.
            const compiling = this.compile({strict: true,
                pseudocode: `DEVICE ${stc.device.toUpperCase()}\nCLOCK ${stc.clock}\n`});
            conversionRequest = this._conversionRequest;
            const applied = await compiling;
            // A superseded conversion returns without throwing. An earlier
            // project may even have the same DEVICE, so metadata equality is
            // not proof that this particular replacement was applied.
            if (!applied || !applied.isCurrent() ||
                String(applied.stc?.device || '').toLowerCase() !== stc.device) {
                throw new Error('The project changed while loading this firmware example');
            }
            this.setState({busy: true, status: this.L.stcFirmwareLoading});
            await new Promise((resolve, reject) => {
                let timedOut = false;
                const timeout = setTimeout(() => {
                    timedOut = true;
                    reject(new Error('Circuit loading timed out'));
                }, 15000);
                window.dispatchEvent(new CustomEvent('bw-load-firmware-circuit', {detail: {
                    data: circuit,
                    isCurrent: () => !timedOut && applied.isCurrent(),
                    onLoaded: () => { clearTimeout(timeout); resolve(); },
                    onError: error => { clearTimeout(timeout); reject(error); }
                }}));
            });
            if (!applied.isCurrent()) {
                throw new Error('The project changed while loading this firmware example');
            }
            this._asmBlinkSelection = null;
            await new Promise(resolve => this.setState({
                activeStcFirmware: id,
                asmRunDevice: stc.device, libraryTarget: null, libraryProgram: null,
                asmListing: '', asmMode: 'source'
            }, resolve));
            this.props.dispatch(setProjectTitle(name));
            this.publishAppliedDevice(stc);
            try { localStorage.setItem('bw-right-pane-hidden', '0'); } catch { /* private mode */ }
            window.dispatchEvent(new CustomEvent('bw-settings-change', {
                detail: {key: 'bw-right-pane-hidden', value: '0'}
            }));
            window.__bwPendingMedia = {type: 'asm', detail};
            window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
            this.setState({busy: false,
                status: german ? example.descriptionDe : example.description});
        } catch (error) {
            // A newer conversion owns its own busy state and feedback. This
            // cancelled loader must not mark that newer operation finished.
            if (conversionRequest && this._conversionRequest !== conversionRequest) return;
            this.setState({busy: false, status: error.message});
        }
    }

    /**
     * Load a starter program into the ASM editor.
     *
     * It replaces the buffer rather than appending, and asks first when
     * there is work there — an example that silently eats what someone
     * typed is worse than no example.
     */
    async loadAsmExample (id) {
        if (!id) return;
        const example = this._asmExamples().find(e => e.id === id);
        if (!example) return;
        const original = this.state.buffers.asm || '';
        const family = blinkFamily(example.source || '');
        const device = this.codeDevice();
        if (family === 'any') {
            this.chooseBlinkMachine(family, original, example);
            return;
        }
        let blinkMachine = null;
        if (id === 'blink0' && family) {
            blinkMachine = blinkChoices(family).find(machine => machine.device === device);
            if (!blinkMachine) {
                this.chooseBlinkMachine(family, original, example);
                return;
            }
            if (blinkMachine.circuit && this.props.vm?.runtime?.circuitBoard?.getParts?.().length) {
                try {
                    const active = await this.activeBlinkMachine(family);
                    if ((this.state.buffers.asm || '') !== original || this.state.lang !== 'asm' || this.codeDevice() !== device) return;
                    if (active?.machine.device !== device) {
                        this.chooseBlinkMachine(family, original, example);
                        return;
                    }
                    // Run should reuse the existing compatible circuit.
                    blinkMachine = null;
                } catch (error) {
                    this.setState({status: this.L.stError(error.message)});
                    return;
                }
            }
        }
        if (original.trim() && !(await confirmAsync(this.L.asmExampleReplace))) return;
        if ((this.state.buffers.asm || '') !== original || this.state.lang !== 'asm') return;
        this.applyAsmExample(example, family ? blinkSource(family) : example.source, blinkMachine);
    }

    applyAsmExample (example, source, blinkMachine = null) {
        const device = blinkMachine?.device;
        const title = pickLocale(this.props.locale) === 'de' ? example.labelDe : example.label;
        this._asmBlinkSelection = blinkMachine && {machine: blinkMachine, source,
            board: this.props.vm?.runtime?.circuitBoard};
        // When ASM is the authored program, an example replaces that program (and
        // drops projections that described the old one). Beside a document in
        // another language, ASM is an independent draft and only the draft changes.
        const document = this.state.codeDocument;
        this.setState({
            ...(document && document.lang !== 'asm' ? {buffers: {...this.state.buffers, asm: source}} :
                this.authoredCodeState('asm', source, device || this.currentDevice())),
            ...(device && {asmRunDevice: device}),
            libraryProgram: this.state.libraryProgram?.language === 'asm' ? null : this.state.libraryProgram,
            asmMode: 'source',
            status: this.L.asmExampleLoaded(title)
        });
        this.props.dispatch(setProjectTitle(title));
    }

    makeCodeImportModule () {
        return import(/* webpackChunkName: "bw-makecode" */ '../../lib/bw-makecode/index.js');
    }

    currentMakeCodeRequest (request) {
        return !!request && !this._unmounted && this._makeCodeRequest === request &&
            this.props.vm.runtime.getTargetForStage() === request.stage;
    }

    openArtefactFile (file) {
        if (this._unmounted) return;
        const request = this._makeCodeRequest = {stage:this.props.vm.runtime.getTargetForStage()};
        this.setState({status:this.L.mcReading(file.name)});
        const reader = new FileReader();
        reader.onload = async () => {
            if (!this.currentMakeCodeRequest(request)) return;
            let res;
            try {
                const module = await this.makeCodeImportModule();
                if (!this.currentMakeCodeRequest(request)) return;
                res = await module.importArtefact(new Uint8Array(reader.result),
                    {name:file.name,animationResources:true,prepareDependencies:true});
            } catch (err) {
                if (!this.currentMakeCodeRequest(request)) return;
                this.setState({status:err && err.code === 'NO_EMBEDDED_SOURCE' ?
                    this.L.mcNoSource(file.name,err.format) :
                    this.L.mcFailed(file.name,(err && err.message) || String(err))});
                return;
            }
            if (!this.currentMakeCodeRequest(request)) return;
            if (res && res.kind === 'micropython') {
                try {
                    this._microbitFirmwareHex = new TextDecoder().decode(new Uint8Array(reader.result));
                    this._microbitFirmwareDevice = res.project?.target || 'microbit';
                } catch (error) { /* The flash button can ask for non-text firmware. */ }
            }
            this.applyMakeCodeImport(res,file.name);
        };
        reader.onerror = () => {
            if (this.currentMakeCodeRequest(request)) this.setState({status:this.L.mcFailed(file.name,'read error')});
        };
        reader.readAsArrayBuffer(file);
    }

    /**
     * Land an imported MakeCode project in the editor.
     *
     * Shared by the file importer and the share-link importer, because a
     * project is a project however it arrived — and because the status
     * line has to say which of three things happened, which is exactly
     * the part worth having in one place.
     */
    applyMakeCodeImport (res, label) {
        // Whatever arrived, the previous project's touch controls are gone.
        this.publishGameControls(null);

        // An AVR hex is not a project to translate — it is a program to
        // RUN. Nothing in it can become blocks (it is compiled C++), so it
        // goes straight to the console pane rather than through any of the
        // machinery below.
        if (res.kind === 'avr-hex') {
            this.runArduboyProgram(res.hex, label);
            return;
        }
        this._codeArtwork = null;
        this._animationImport = null;
        this._makeCodeRequest = null;

        // What the "MakeCode source" download hands back: the recovered
        // files themselves, untouched by any translation.
        this._makeCodeProject = res.kind === 'makecode' ? {
            files: res.files,
            name: res.project.name || String(label).replace(/\.[^.]+$/, ''),
            target: res.project.target,
            dependencyInputs: res.dependencyInputs || null
        } : null;
        // F10: the translation as it arrived. A build of exactly this code keeps
        // the original files in the project (bw-makecode-original.js); an edited
        // one does not, since the files would describe a different program.
        this._makeCodeImportedCode = res.kind === 'makecode' && res.lang === 'pseudocode' ? res.code : null;
        const unsupported = (res.unsupported || []).length;
        const arcade = res.project.target === 'arcade';
        if (arcade && res.kind === 'makecode') this.loadArcadeBoards();
        let status;
        if (res.kind === 'micropython') {
            status = this.L.mcPython(label, Object.keys(res.files).join(', '));
        } else if (arcade) {
            // The button's own label, not a copy of it: a glyph typed here
            // drifts the moment the button changes — and this call went out
            // one argument short, which is how "Press undefined to build"
            // reached a green build.
            status = this.L.mcArcade(label, res.project.name,
                (res.sprites || []).length, (res.costumes || []).length, this.L.toBlocks);
        } else {
            status = unsupported ?
                this.L.mcPartial(label, res.project.name, unsupported) :
                res.note === 'ev3' ? this.L.mcEv3(label, res.project.name) :
                    res.note === 'adafruit' ? this.L.mcCpx(label, res.project.name) :
                    this.L.mcMicrobit(label, res.project.name);
        }
        this._animationImport = res.animationResources?.length ?
            {resources: res.animationResources, stage: this.props.vm.runtime.getTargetForStage()} : null;
        if (res.warnings?.length) status += ` · ${res.warnings.join(' · ')}`;
        if (res.dependencyMessages?.length) status += ` · ${res.dependencyMessages.join(' · ')}`;
        this.setState({
            ...this.authoredCodeState(res.lang, res.code, res.project.target),
            importedPython: res.kind === 'micropython',
            // Same exclusivity openCodeFile keeps: one authored buffer, so
            // no stale translation of a previous source can masquerade.
            // The game's artwork rides the same route as an SVG the user
            // drops in themselves: compile() applies `uploads` to the
            // sprites it just parsed, so the costumes land with the code.
            uploads: (res.costumes || []).map(costume => ({
                sprite: costume.sprite,
                filename: `${costume.name}.svg`,
                svg: costume.svg,
                mode: costume.mode || 'replace',
                costumeName: costume.name
            })),
            output: null,
            status
        });
    }

    /**
     * Import from a MakeCode share link — the same project, without the
     * binary. Needs the network, which is why it sits BESIDE the file
     * importer rather than replacing it: the packaged app and a school
     * laptop with no internet still have the .hex.
     */
    async openMakeCodeShare () {
        if (this._unmounted) return;
        // The prompt is asynchronous too: reserve this intent against the
        // current stage before another file/share action can supersede it.
        const request = this._makeCodeRequest = {stage: this.props.vm.runtime.getTargetForStage()};
        const current = () => !this._unmounted && this._makeCodeRequest === request &&
            this.props.vm.runtime.getTargetForStage() === request.stage;
        let shown = '';
        try {
            const url = await promptAsync(this.L.mcSharePrompt, '');
            if (!current()) return;
            if (!url || !url.trim()) {
                this._makeCodeRequest = null;
                return;
            }
            shown = url.trim();
            this.setState({status: this.L.mcShareLoading});
            // The component's shared loader keeps one chunk; a bare receiver
            // loads the same chunk directly.
            const module = this.makeCodeImportModule ? await this.makeCodeImportModule() : await import(
                /* webpackChunkName: "bw-makecode" */ '../../lib/bw-makecode/index.js');
            if (!current()) return;
            const res = await module.importShareLink(shown, {animationResources: true, prepareDependencies: true});
            if (!current()) return;
            this.applyMakeCodeImport(res, res.project.name || shown);
        } catch (err) {
            if (current()) this.setState({status: this.L.mcFailed(shown || this.L.mcSharePrompt, (err && err.message) || String(err))});
        }
    }

    /** Save the single-board program for its own MakeCode editor. */
    async exportMakeCode () {
        const source = this.state.buffers.pseudocode || '';
        if (!source.trim()) { this.setState({status: this.L.mcExportEmpty}); return; }
        if (this.hasBoards(source)) { await this.exportBoardsMakeCode(source); return; }
        const target = this.currentDevice();
        this.setState({busy: true});
        try {
            const SB3Creator = (await this.lib()).default;
            const creator = new SB3Creator();
            const project = creator.parse(source);
            const {exportToMakeCode, exportToMakeCodeCalliope, exportToMakeCodeEv3, makeCodeProjectFile} = await import(
                /* webpackChunkName: "bw-makecode" */ '../../lib/bw-makecode/index.js');
            const exporter = {microbit: exportToMakeCode, calliopemini: exportToMakeCodeCalliope,
                ev3: exportToMakeCodeEv3}[target];
            if (!exporter) throw new Error(`MakeCode export is not available for ${target || 'this device'}.`);
            const name = (source.match(/^#\s*(.+)$/m) || [])[1] || 'brickwright';
            const original = this.makeCodeOriginalStatus();
            // F10: unchanged imported projects retain their own target's files.
            const keepOriginal = original.status === 'current' && original.target === target;
            const exportName = String(keepOriginal && original.name || name).trim().slice(0, 40);
            const out = keepOriginal ? {files: original.files, unsupported: []} : exporter(project, {name: exportName});
            const basename = keepOriginal ? exportName : String(exportName).replace(/[^A-Za-z0-9_-]+/g, '-').toLowerCase() || 'project';
            const filename = `${basename}.mkcd`;
            await downloadBlob(filename, new Blob([makeCodeProjectFile(out.files, {name: exportName, target})],
                {type: 'application/octet-stream'}));
            this.setState({busy: false, status: this.L.mcExportDone(filename, out.unsupported.length, MAKECODE_EDITOR[target])});
        } catch (err) {
            this.setState({busy: false, status: this.L.mcFailed('MakeCode export', (err && err.message) || String(err))});
        }
    }

    /** What `Save` would call this tab's file. */
    saveFileName () {
        const lang = this.state.lang;
        if (lang === 'asm' && this.state.asmMode === 'listing') return 'program.lst';
        const f = CODE_FILES[lang] || CODE_FILES.pseudocode;
        // The pseudocode names itself after its target, which is the one piece
        // of identity a .bw always carries.
        const dev = lang === 'pseudocode' &&
            (this.state.buffers.pseudocode || '').match(/^DEVICE\s+([\w-]+)/im);
        return `${(dev ? dev[1].toLowerCase() : f.base)}.${f.ext}`;
    }

    canCompileToBlocks () {
        return !this.state.busy && (this.state.lang !== 'basic' || !this.standaloneBasicProfile()) && !!this.activeCode().trim() &&
            (TWO_WAY.has(this.state.lang) || this.canLiftAsm());
    }

    supportsBlockConversion (direction) {
        const {lang, codeDocument, basicConnectCircuit, basicConnectCad, basicPortableLibrary} = this.state;
        const source = this.activeCode();
        if (codeDocument?.runtime === 'crisplib-circuit' ||
            codeDocumentConversionRefusal(codeDocument, lang, source)) return false;
        if (lang === 'basic' && (this.standaloneBasicProfile() || basicConnectCircuit || basicConnectCad ||
            basicPortableLibrary)) return false;
        if (lang === 'pseudocode' && isCrispBasicPseudocode(source)) return false;
        if (direction === 'to') return TWO_WAY.has(lang) || this.canLiftAsm();
        return (TWO_WAY.has(lang) || lang === 'micropython') &&
            !isDosSourceLanguage(lang) && !isAckSourceLanguage(lang);
    }

    codeMenuActions () {
        if (this._unmounted || !this.props.isVisible || !this.state.revealed) return null;
        if (this.state.microtronicActive) return {
            open: {label: this.L.openFile, location: 'file', enabled: Boolean(this.machineCodeRoot),
                run: () => this.microtronicCodeControl('open')}
        };
        return {
            open: {label:'Open code file…',location:'file',
                enabled: !this.state.busy && !!this._codeFileInput.current,
                run: () => this._codeFileInput.current.click()
            },
            // Match the toolbar: saving a snapshot is allowed while compiling.
            save: {label:'Save code as…',location:'file',enabled: true, run: this.saveCodeFile},
            ...(this.supportsBlockConversion('to') && {
                'to-blocks': {label:'Convert code to blocks',location:'edit',enabled: this.canCompileToBlocks(), run: this.compile}
            }),
            ...(this.supportsBlockConversion('from') && {
                'from-blocks': {label:'Generate code from blocks',location:'edit',enabled: !this.state.busy, run: this.fromBlocks}
            })
        };
    }

    // Save the code ITSELF, comments and all. The .sb3 round-trip preserves a
    // program but not a single comment — blocks carry no file-level text — so
    // a documented source can only survive as its own file.
    async saveCodeFile () {
        if (this.state.academy && this.academyOwnsDocument()) return this.exportAcademyCode();
        const code = this.activeCode() || '';
        if (!code.trim()) { this.setState({status: this.L.saveEmpty}); return; }
        const name = this.saveFileName();
        const mime = (CODE_FILES[this.state.lang] || CODE_FILES.pseudocode).mime;
        const vm = this.props.vm;
        const route = this._codeRunRoute;
        const request = this._codeSaveRequest = {};
        const isCurrent = () => !this._unmounted && this._codeSaveRequest === request &&
            this.props.vm === vm && this._codeRunRoute === route && this.activeCode() === code;
        try {
            await downloadBlob(name, new Blob([code], {type: mime}), {isCurrent});
        } catch (error) {
            if (isCurrent()) this.setState({status: this.L.stError(error.message)});
        } finally {
            if (this._codeSaveRequest === request) this._codeSaveRequest = null;
        }
    }

    /**
     * The MakeCode project the ▶/⤓ actions work on: the imported one, exactly
     * as MakeCode wrote it — or, on a micro:bit, this tab's blocks exported to
     * MakeCode TypeScript (export.js, the same files ⬆ To MakeCode saves).
     */
    /**
     * F10: the imported MakeCode original the loaded project carries, and
     * whether it still describes the program ('current' | 'stale' |
     * 'unsettled' | 'none'; files only when current).
     */
    makeCodeOriginalStatus () {
        const vm = this.props.vm;
        if (!vm || !vm.runtime || !vm.runtime.bwMakeCode) return {status: 'none'};
        try {
            return makeCodeOriginal.original(JSON.parse(vm.toJSON()));
        } catch (e) {
            return {status: 'none'};
        }
    }

    async makeCodeSubject () {
        const original = this.makeCodeOriginalStatus();
        const imported = this._makeCodeProject;
        // A fresh import in this tab is the subject, unless it is the very import
        // the loaded project was built from and the program has changed since.
        const builtFromImport = imported && original.target === imported.target && original.name === imported.name;
        if (imported && imported.files && !(builtFromImport && original.status === 'stale')) return imported;
        if (original.status === 'current') return {files: original.files, name: original.name, target: original.target};
        const source = this.state.buffers.pseudocode || '';
        const device = this.currentDevice();
        if (!['microbit', 'calliopemini'].includes(device) || !source.trim()) return null;
        const SB3Creator = (await this.lib()).default;
        const project = new SB3Creator().parse(source);
        const {exportToMakeCode} = await import(
            /* webpackChunkName: "bw-makecode" */ '../../lib/bw-makecode/index.js');
        const name = ((source.match(/^#\s*(.+)$/m) || [])[1] || 'brickwright').trim().slice(0, 40);
        const files = exportToMakeCode(project, {name}).files;
        if (device === 'calliopemini') {
            // The Calliope's API is the micro:bit's for everything the export
            // writes; its firmware base is for MakeCode's Calliope default set.
            const cfg = JSON.parse(files['pxt.json']);
            cfg.dependencies = {core: '*', radio: '*'};
            return {files: {...files, 'pxt.json': `${JSON.stringify(cfg, null, 4)}\n`}, name, target: 'calliopemini'};
        }
        return {files, name, target: 'microbit'};
    }

    /**
     * Whether to offer ▶ Run in MakeCode for `target`: not when this build
     * does not serve that target's runtime (made without npm run
     * sync:makecode) — the button could only fail. Unknown until the probe
     * answers (one HEAD request, cached), and offered meanwhile.
     */
    makeCodeRunOffered (target) {
        const known = (this.state.mcRuntime || {})[target];
        if (known === undefined) {
            this._mcProbes = this._mcProbes || new Set();
            if (!this._mcProbes.has(target)) {
                this._mcProbes.add(target);
                // A HEAD request for the file the compiler loads first (served
                // under static/makecode/<target>/ by sync:makecode), made here
                // rather than through pxt-runtime.js so that showing a button
                // never loads the compiler's chunk.
                fetch(`static/makecode/${target}/target.json`, {method: 'HEAD'})
                    .then(r => r.ok, () => false)
                    .then(ok => { if (!this._unmounted) this.setState(st => ({mcRuntime: {...st.mcRuntime, [target]: ok}})); });
            }
            return true;
        }
        return known;
    }

    /** A MakeCode failure in words: the runtime, the firmware base, or the program. */
    makeCodeFailure (err, target) {
        const code = err && err.code;
        if (code === 'NO_RUNTIME' || /target\.json: HTTP 404/.test(String(err && err.message))) return this.L.mcNoRuntime;
        if (code === 'NO_BASE_HEX') return this.L.mcNoBase(MAKECODE_EDITOR[target] || MAKECODE_EDITOR.microbit);
        if (code === 'UNSUPPORTED_TARGET') return err.message;
        return this.L.mcFailed('MakeCode', (err && err.message) || String(err));
    }

    /**
     * Compile with MakeCode's own compiler and run in MakeCode's simulator
     * (lib/bw-makecode/pxt-runtime.js, makecode-sim-pane.jsx). The pane may not
     * be mounted yet, so the program is parked on the window as well as
     * announced — the Arduboy console's contract.
     */
    /** Name the extensions a compile fetched on demand (pxt-runtime.js fetchedExtensions), with their licences. */
    fetchedNote (out) {
        const list = (out && out.fetchedExtensions) || [];
        if (!list.length) return '';
        return this.L.mcFetched(list.map(e => `${e.id} (${e.repo}${e.ref ? '#' + e.ref : ''}, ${e.licence || this.L.mcLicenceUnknown})`).join(', '));
    }
    /**
     * Several boards in one program (`DEVICE <id> AS <Name>:` sections): every
     * board is compiled for its own MakeCode target and the whole set goes to
     * the simulator pane, which frames one simulator per board and relays radio
     * between them. All boards or none: a pair with one half missing would
     * look like a broken radio.
     */
    /** Whether a program holds several boards (`DEVICE <id> AS <Name>:` sections). */
    hasBoards (source) {
        return /^DEVICE\s+[\w-]+\s+AS\s+\S/im.test(source || '');
    }

    /**
     * The boards of a multi-board program as MakeCode projects, one per board:
     * `[{name, device, target, files}]` (lib/bw-boards/makecode-boards.js).
     * Throws NOT_MAKECODE_BOARD, naming the board, when one is not a MakeCode board.
     */
    async boardSubjects (source) {
        const SB3Creator = (await this.lib()).default;
        const project = new SB3Creator().parse(source);
        const {exportToMakeCode} = await import(
            /* webpackChunkName: "bw-makecode" */ '../../lib/bw-makecode/index.js');
        const {boardMakeCodeProjects} = await import(
            /* webpackChunkName: "bw-makecode" */ '../../lib/bw-boards/makecode-boards.js');
        const name = ((source.match(/^#\s*(.+)$/m) || [])[1] || 'brickwright').trim().slice(0, 40);
        return {name, subjects: boardMakeCodeProjects(project, {exportToMakeCode, name})};
    }

    /** The status line for a failed multi-board MakeCode action. */
    boardsFailure (err) {
        return err && err.code === 'NOT_MAKECODE_BOARD' ?
            this.L.mcBoardNotMakeCode(err.board, err.device) :
            this.L.mcFailed('MakeCode', (err && err.message) || String(err));
    }

    /**
     * Several boards, several firmware files: each board is built for its own
     * target and saved under its own name. All boards are built before any file
     * is saved, so a failing board leaves no half set to flash.
     */
    async downloadBoardsFirmware (source) {
        const build = this.beginMakeCodeBuild();
        if (!build) return;
        let status;
        this.setState({busy: true, status: this.L.mcBoardsFirmwareBuilding((source.match(/^DEVICE\s+[\w-]+\s+AS\s+/gim) || []).length)});
        try {
            const {name, subjects} = await this.boardSubjects(source);
            if (!build.current()) return;
            const {compileMakeCode, firmwareFile} = await import(
                /* webpackChunkName: "bw-makecode-pxt" */ '../../lib/bw-makecode/pxt-runtime.js');
            if (!build.current()) return;
            const slug = t => String(t).replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase();
            const built = [];
            for (const subject of subjects) {
                const ext = MAKECODE_FIRMWARE[subject.target];
                const title = `${name} — ${subject.name}`;
                const out = await compileMakeCode({target: subject.target, files: subject.files, native: true, signal: build.signal, hwVariant: '',
                    embedSource: {files: subject.files, name: title, editorUrl: MAKECODE_EDITOR[subject.target]}});
                if (!build.current()) return;
                const fw = out.success ? firmwareFile({[`binary.${ext}`]: out.outfiles[`binary.${ext}`]}) : null;
                if (!fw) {
                    const d = out.diagnostics[0];
                    status = this.L.mcBoardCompileErrors(subject.name, out.diagnostics.length,
                        (d && `${d.file}:${d.line + 1} ${d.message}`) || '');
                    return;
                }
                built.push({filename: `${[subject.target, slug(name) || 'program', slug(subject.name) || 'board'].join('-')}.${ext}`, bytes: fw.bytes});
            }
            for (const file of built) {
                if (!build.current()) return;
                await downloadBlob(file.filename, new Blob([file.bytes], {type: 'application/octet-stream'}));
            }
            status = this.L.mcBoardsFirmwareDone(built.map(f => f.filename));
        } catch (err) {
            status = this.boardsFailure(err);
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    }

    /** Several boards, several MakeCode projects: one .mkcd per board, for its own editor. */
    async exportBoardsMakeCode (source) {
        this.setState({busy: true});
        try {
            const {name, subjects} = await this.boardSubjects(source);
            const {makeCodeProjectFile} = await import(
                /* webpackChunkName: "bw-makecode" */ '../../lib/bw-makecode/index.js');
            const slug = t => String(t).replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase();
            const saved = [];
            for (const subject of subjects) {
                const filename = `${[slug(name) || 'program', slug(subject.name) || 'board'].join('-')}.mkcd`;
                await downloadBlob(filename, new Blob([makeCodeProjectFile(subject.files,
                    {name: `${name} — ${subject.name}`.slice(0, 40), target: subject.target})], {type: 'application/octet-stream'}));
                saved.push(filename);
            }
            this.setState({busy: false, status: this.L.mcBoardsExportDone(saved)});
        } catch (err) {
            this.setState({busy: false, status: this.boardsFailure(err)});
        }
    }

    beginMakeCodeBuild (readSource = () => this.state.buffers.pseudocode || '') {
        if (this.state.busy) return null;
        const project = this._makeCodeProject;
        return this.beginCodeBuild(() => this._makeCodeProject === project ? readSource() : null);
    }

    publishMakeCodeProgram (program) {
        program = {...program, codeRoute: this._codeRunRoute};
        this._activeMakeCodeProgram = program;
        window.__bwMakeCodePending = program;
        try {
            localStorage.setItem('bw-stage-circuit', '1');
            localStorage.setItem('bw-debug-dock', 'makecode');
            localStorage.setItem('bw-right-pane-hidden', '0');
        } catch { /* the dock also receives settings events */ }
        window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key: 'bw-right-pane-hidden', value: '0'}}));
        window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key: 'bw-debug-dock', value: 'makecode'}}));
        window.dispatchEvent(new CustomEvent('bw-makecode-load', {detail: program}));
    }

    clearCodeMakeCodeProgram () {
        const program = this._activeMakeCodeProgram;
        this._activeMakeCodeProgram = null;
        if (!this._unmounted && this.state.conversionReport?.operation === 'run') this.setState({conversionReport: null});
        if (window.__bwMakeCodePending === program) delete window.__bwMakeCodePending;
        window.dispatchEvent(new CustomEvent('bw-makecode-unload', {detail: program}));
        let dock;
        try {
            dock = localStorage.getItem('bw-debug-dock');
            if (dock === 'makecode') localStorage.setItem('bw-debug-dock', 'right');
        } catch { /* use the current dock when storage is unavailable */ }
        if (dock === 'makecode') window.dispatchEvent(new CustomEvent('bw-settings-change', {
            detail: {key: 'bw-debug-dock', value: 'right'}
        }));
    }

    async runBoardsInMakeCode (source) {
        const build = this.beginMakeCodeBuild();
        if (!build) return;
        this.setState({busy: true, status: this.L.mcBoardsCompiling((source.match(/^DEVICE\s+[\w-]+\s+AS\s+/gim) || []).length)});
        let status;
        try {
            const {name, subjects} = await this.boardSubjects(source);
            if (!build.current()) return;
            const {compileMakeCode} = await import(
                /* webpackChunkName: "bw-makecode-pxt" */ '../../lib/bw-makecode/pxt-runtime.js');
            if (!build.current()) return;
            const boards = [];
            for (const subject of subjects) {
                const out = await compileMakeCode({target: subject.target, files: subject.files, signal: build.signal});
                if (!build.current()) return;
                if (!out.success) {
                    const d = out.diagnostics[0];
                    status = this.L.mcBoardCompileErrors(subject.name, out.diagnostics.length,
                        (d && `${d.file}:${d.line + 1} ${d.message}`) || '');
                    return;
                }
                boards.push({name: subject.name, target: subject.target, js: out.outfiles['binary.js']});
            }
            this.publishMakeCodeProgram({boards, name});
            status = this.L.mcBoardsStarted(boards.map(b => b.name));
        } catch (err) {
            status = this.boardsFailure(err);
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    }

    async runInMakeCode () {
        const boardSource = this.state.buffers.pseudocode || '';
        if (this.hasBoards(boardSource)) { await this.runBoardsInMakeCode(boardSource); return; }
        const build = this.beginMakeCodeBuild();
        if (!build) return;
        this.setState({busy: true, status: ''});
        let target, status;
        try {
            const subject = await this.makeCodeSubject().catch(() => null);
            if (!build.current()) return;
            if (!subject) { status = this.L.mcNothingToRun; return; }
            target = subject.target;
            this.setState({status: this.L.mcRunCompiling(subject.name)});
            const {compileMakeCode} = await import(
                /* webpackChunkName: "bw-makecode-pxt" */ '../../lib/bw-makecode/pxt-runtime.js');
            if (!build.current()) return;
            const out = await compileMakeCode({target, files: subject.files, signal: build.signal});
            if (!build.current()) return;
            if (!out.success) {
                const first = (out.diagnostics[0] && `${out.diagnostics[0].file}:${out.diagnostics[0].line + 1} ${out.diagnostics[0].message}`) || '';
                status = this.L.mcCompileErrors(out.diagnostics.length, first);
                return;
            }
            this.publishMakeCodeProgram({target, js: out.outfiles['binary.js'], name: subject.name});
            status = this.L.mcRunStarted(subject.name, target) + this.fetchedNote(out);
        } catch (err) {
            status = err && err.code === 'UNSUPPORTED_TARGET' ?
                this.L.mcUnsupportedTarget(target) : this.makeCodeFailure(err, target);
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    }

    /**
     * ▶ Run on the emulated micro:bit V2 (task A8): MakeCode's own compiler links
     * the program onto a Bluetooth-free base (compileMakeCodeForEmulator — never
     * the official base, whose Nordic SoftDevice the emulator does not run), and
     * the image goes to the Debug pane on LabWired's micro:bit V2 board, through
     * the same firmware hand-off a compiled sketch takes. The engine loads an
     * ELF, so the plain V2 .hex becomes one where its records say (vector table at 0).
     */
    async runOnEmulatedMicrobit () {
        const build = this.beginMakeCodeBuild();
        if (!build) return;
        this.setState({busy: true, status: ''});
        let status;
        try {
            const subject = await this.makeCodeSubject().catch(() => null);
            if (!build.current()) return;
            if (!subject || subject.target !== 'microbit') { status = this.L.mcNothingToRun; return; }
            this.setState({status: this.L.mcEmulateBuilding(subject.name)});
            const {compileMakeCodeForEmulator, firmwareFile} = await import(
                /* webpackChunkName: "bw-makecode-pxt" */ '../../lib/bw-makecode/pxt-runtime.js');
            if (!build.current()) return;
            const out = await compileMakeCodeForEmulator({target: 'microbit', files: subject.files, signal: build.signal});
            if (!build.current()) return;
            const fw = out.success ? firmwareFile({'binary.hex': out.outfiles['binary.hex']}) : null;
            if (!out.success || !fw) {
                const first = (out.diagnostics[0] && `${out.diagnostics[0].file}:${out.diagnostics[0].line + 1} ${out.diagnostics[0].message}`) || '';
                status = out.success ? this.L.mcEmulateNoBases : this.L.mcCompileErrors(out.diagnostics.length, first);
                return;
            }
            const elf = await microbitV2HexToElf(new TextDecoder().decode(fw.bytes));
            if (!build.current()) return;
            const slug = String(subject.name).replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'program';
            const detail = {format: 'firmware', kind: 'labwired', labwiredChip: 'board:microbit-v2', target: 'microbit',
                firmware: {name: `${slug}-microbit-v2-emu.elf`, bytes: elf, text: null, fCpu: null},
                rom: null, image: null, listing: null, codeRoute: this._codeRunRoute};
            // The Debug pane must be on screen to receive the image: a 'top' or
            // device dock, or a hidden stage circuit, leaves it in the Circuit tab.
            showDebuggerOnStage({storage: localStorage, dispatch: (key, value) =>
                window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
            if (!build.current()) return;
            window.__bwPendingMedia = {type: 'asm', detail};
            window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
            status = this.L.mcEmulateStarted(subject.name) + this.fetchedNote(out);
        } catch (err) {
            status = err?.code === 'NO_BASE_HEX' ? this.L.mcEmulateNoBases : /BASE$/.test(String(err?.code || '')) ?
                this.L.mcEmulateRefused(err.message) : this.makeCodeFailure(err, 'microbit');
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    }

    /**
     * The Arcade boards the firmware download can build for: pxt-arcade's own
     * list, as the sync served it (pxt-runtime.js arcadeBoards). Loaded once,
     * when an Arcade project arrives; absent runtime, an empty list.
     */
    async loadArcadeBoards () {
        if (this.state.arcadeBoards && this.state.arcadeBoards.length) return;
        const {arcadeBoards} = await import(
            /* webpackChunkName: "bw-makecode-pxt" */ '../../lib/bw-makecode/pxt-runtime.js');
        const boards = await arcadeBoards().catch(() => []);
        this.setState({arcadeBoards: boards});
    }

    /**
     * The real firmware: MakeCode's compiler links the program onto the
     * precompiled base and embeds the project, so the file both flashes a board
     * and opens in MakeCode as this project. An Arcade game is built for the
     * board chosen in the picker; with none chosen there is no base to link onto,
     * and the download says so rather than building (NO_BASE_HEX by name).
     */
    async downloadMakeCodeFirmware () {
        const boardSource = this.state.buffers.pseudocode || '';
        if (this.hasBoards(boardSource)) { await this.downloadBoardsFirmware(boardSource); return; }
        const boardKey = this.state.arcadeBoard;
        const build = this.beginMakeCodeBuild(() => this.state.arcadeBoard === boardKey ?
            (this.state.buffers.pseudocode || '') : null);
        if (!build) return;
        this.setState({busy: true, status: ''});
        let target, status;
        try {
            const subject = await this.makeCodeSubject().catch(() => null);
            if (!build.current()) return;
            target = subject?.target;
            const board = target === 'arcade' ?
                (this.state.arcadeBoards || []).find(item => arcadeBoardKey(item) === boardKey) : null;
            if (target === 'arcade' && !board) { status = this.L.mcBoardNone; return; }
            const ext = board ? board.ext : MAKECODE_FIRMWARE[target];
            if (!ext) { status = this.L.mcNothingToRun; return; }
            this.setState({status: this.L.mcFirmwareBuilding(subject.name)});
            const {compileMakeCode, firmwareFile} = await import(
                /* webpackChunkName: "bw-makecode-pxt" */ '../../lib/bw-makecode/pxt-runtime.js');
            if (!build.current()) return;
            const out = await compileMakeCode({target, files: subject.files, native: true, signal: build.signal,
                hwVariant: board ? board.variant : '',
                embedSource: {files: subject.files, name: subject.name, editorUrl: MAKECODE_EDITOR[subject.target]}});
            if (!build.current()) return;
            // pxt returns a .uf2 as BASE64 (measured: 'VUYyCl…' = "UF2\n"), a .hex as
            // text; firmwareFile gives the bytes either way. Decoding a .uf2 as a
            // binary string would write a corrupt file.
            const fw = out.success ? firmwareFile({[`binary.${ext}`]: out.outfiles[`binary.${ext}`]}) : null;
            if (!fw) {
                const first = (out.diagnostics[0] && `${out.diagnostics[0].file}:${out.diagnostics[0].line + 1} ${out.diagnostics[0].message}`) || '';
                status = this.L.mcCompileErrors(out.diagnostics.length, first);
                return;
            }
            const slug = t => String(t).replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase();
            const filename = `${[subject.target, slug(subject.name) || 'program', board && slug(board.name)].filter(Boolean).join('-')}.${ext}`;
            await downloadBlob(filename, new Blob([fw.bytes], {type: 'application/octet-stream'}));
            status = (board ? this.L.mcBoardFirmwareDone(filename, board.name) : this.L.mcFirmwareDone(filename)) + this.fetchedNote(out);
        } catch (err) {
            status = this.makeCodeFailure(err, target);
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    }

    /**
     * This Scratch project as a MakeCode Arcade game (lib/bw-makecode/export-arcade.js),
     * read from the LIVE project so costume edits count. Every costume is drawn
     * once up front: pixel-art costumes are read exactly from their SVG, anything
     * else is palette-matched from these pixels.
     */
    async arcadeFromStage () {
        const vm = this.props.vm;
        const {assetLibraryRecords, withoutAssetLibraries} = await import('../../lib/bw-asset-library.js');
        const savedProject = JSON.parse(vm.toJSON());
        const project = withoutAssetLibraries(savedProject, assetLibraryRecords(vm, savedProject));
        const draw = asset => new Promise(resolve => {
            const img = new Image();
            img.onload = () => {
                const width = Math.max(1, img.naturalWidth);
                const height = Math.max(1, img.naturalHeight);
                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(img, 0, 0, width, height);
                resolve({rgba: ctx.getImageData(0, 0, width, height).data, width, height});
            };
            img.onerror = () => resolve(null);
            img.src = asset.encodeDataURI();
        });
        const svgs = new Map();
        const rasters = new Map();
        const palettes = new Map();
        const sounds = new Map();
        const animationDocuments = [];
        for (const target of vm.runtime.targets) {
            if (!target.isOriginal) continue;
            // Sound bytes, for the export's tone check (a steady tone plays; sampled audio is named).
            for (const sound of target.sprite.sounds || []) if (sound.asset) sounds.set(sound.assetId, sound.asset.data);
            for (const costume of target.sprite.costumes) {
                if (costume.asset.dataFormat === 'svg') svgs.set(costume.assetId, costume.asset.decodeText());
                rasters.set(costume.assetId, await draw(costume.asset));
                const artwork = getCostumeDocument(costume);
                if (artwork?.palette) palettes.set(costume.assetId, artwork.palette);
                if (artwork?.animation?.resource) animationDocuments.push(artwork);
            }
        }
        const {projectJsonToArcade} = await import(
            /* webpackChunkName: "bw-makecode" */ '../../lib/bw-makecode/export-arcade.js');
        return projectJsonToArcade(JSON.stringify(project), {
            captureObservation: true,
            browserPointer: true,
            name: 'brickwright-game',
            animationDocuments,
            costumeSvg: (t, c) => svgs.get(c.assetId) || null,
            costumeRgba: (t, c) => rasters.get(c.assetId) || null,
            costumePalette: (t, c) => palettes.get(c.assetId) || null,
            soundData: (t, s) => sounds.get(s.assetId) || null
        });
    }

    insertAnimationResource (kind, id) {
        try {
            const resources = syncAnimationResources(this.props.vm);
            if (!resources.has(id)) throw new Error('Choose an available published animation.');
            const word = {frames: 'frames', fresh: 'fresh frames', interval: 'interval'}[kind];
            if (!word) throw new Error('Unknown animation resource operation.');
            const text = `(arcade animation ${word} resource ${JSON.stringify(id)})`;
            if (!this._cmEditor?.insertText?.(text)) this.setActiveCode(`${this.activeCode()}${text}`);
        } catch (error) { this.setState({status: error.message}); }
    }

    invalidateArcadeReport () {
        this._arcadeReportRevision = (this._arcadeReportRevision || 0) + 1;
        this._arcadeReportRequest = null;
        const revision = this._arcadeReportRevision;
        if (this.state.conversionReport?.operation) {
            try {
                this.setState(state => this._arcadeReportRevision === revision && this._arcadeReportRequest === null &&
                    state.conversionReport?.operation ? {conversionReport: null} : null);
            } catch { /* Clearing a report must not prevent the original edit/project handoff. */ }
        }
    }

    beginArcadeReport () {
        const request = {vm: this.props.vm, route: this._codeRunRoute, revision: this._arcadeReportRevision || 0};
        this._arcadeReportRequest = request;
        return request;
    }

    publishArcadeReport (request, out, operation, outcome) {
        // Report ownership only. This does not alter download, compilation,
        // player publication, asset collection or their original errors.
        const current = () => !this._unmounted && this._arcadeReportRequest === request && request.vm === this.props.vm &&
            request.route === this._codeRunRoute && request.revision === (this._arcadeReportRevision || 0);
        if (!current()) return;
        try {
            this.setState(() => {
                if (!current()) return null;
                try {
                    let observation=null;
                    try {
                        const evidence=Object.getOwnPropertyDescriptor(out,'refusalEvidence')?.value;
                        observation=evidence&&typeof evidence==='object'?
                            Object.getOwnPropertyDescriptor(evidence,'ownedJsonObservation')?.value:null;
                    } catch { /* Missing evidence cannot hide the original unsupported report. */ }
                    return {conversionReport: {direction: operation === 'export' ? 'Blocks → Arcade export' : 'Blocks → Arcade run',
                        operation, outcome, preserved: false, changed: [...(out.warnings || [])], unsupported: [...out.unsupported],
                        details: out.unsupportedDetails || [], observation: observation || null}};
                } catch { return null; }
            });
        } catch { /* Reporting must not replace the original export/run outcome. */ }
    }

    async runAsArcade () {
        const build = this.beginMakeCodeBuild(() => this._arcadeReportRevision || 0);
        if (!build) return;
        const request = this.beginArcadeReport();
        this.setState({busy: true, status: this.L.mcRunCompiling('Arcade'), conversionReport: null});
        let out, status;
        try {
            out = await this.arcadeFromStage();
            if (!build.current()) return;
            const {compileMakeCode} = await import(
                /* webpackChunkName: "bw-makecode-pxt" */ '../../lib/bw-makecode/pxt-runtime.js');
            if (!build.current()) return;
            const built = await compileMakeCode({target: 'arcade', files: out.files, signal: build.signal});
            if (!build.current()) return;
            if (!built.success) {
                this.publishArcadeReport(request, out, 'run', 'The compiler rejected the generated Arcade source.');
                const d = built.diagnostics[0] || {};
                status = this.L.mcCompileErrors(built.diagnostics.length, `${d.file}:${(d.line || 0) + 1} ${d.message || ''}`);
                return;
            }
            this.publishMakeCodeProgram({target: 'arcade', js: built.outfiles['binary.js'], name: 'Arcade'});
            this.publishArcadeReport(request, out, 'run', 'Arcade source compiled and sent to the player; behavior is not verified.');
            status = this.L.arcStarted(out.unsupported.length);
        } catch (err) {
            if (out && build.current()) this.publishArcadeReport(request, out, 'run',
                'Arcade run failed; the original error is shown in the status.');
            status = this.makeCodeFailure(err, 'arcade');
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    }

    async exportArcade () {
        const request = this.beginArcadeReport();
        this.setState({busy: true, conversionReport: null});
        try {
            const original = this.makeCodeOriginalStatus();
            const out = original.status === 'current' && original.target === 'arcade' ?
                {files: original.files, unsupported: [], warnings: [], refusalEvidence: {ownedJsonObservation: {
                    schema: 'arcade-clean-export-observation-v1', origin: 'original-source-passthrough',
                    captureStatus: 'UNAVAILABLE_ORIGINAL_SOURCE_BRANCH'}}} : await this.arcadeFromStage();
            const {makeCodeProjectFile} = await import(
                /* webpackChunkName: "bw-makecode" */ '../../lib/bw-makecode/index.js');
            const name = JSON.parse(out.files['pxt.json']).name;
            const filename = `arcade-${String(name).replace(/[^a-z0-9_-]+/gi, '-').toLowerCase()}.mkcd`;
            const projectFile = makeCodeProjectFile(out.files, {name, target: 'arcade'});
            await downloadBlob(filename, new Blob([projectFile], {type: 'application/octet-stream'}),
                {allowBrowserShare: false});
            this.publishArcadeReport(request, out, 'export', original.status === 'current' && original.target === 'arcade' ?
                'Recovered original Arcade source saved; later behavior is not verified.' :
                'Arcade source saved, including all reported unsupported operations; it has not been compiled or run.');
            this.setState({busy: false, status: this.L.arcDone(filename, out.unsupported.length)});
        } catch (err) {
            this.setState({busy: false, status: this.L.mcFailed('MakeCode Arcade', (err && err.message) || String(err))});
        }
    }

    // The current project as a playable, editable game outside the editor:
    // target 'web' (JavaScript, play.html) or 'pygame' (Python). The exporter
    // (sb3-creator src/game, vendored) reads the saved .sb3 — the same bytes
    // File > Save writes — and refuses blocks its runtime cannot reproduce.
    async exportPlayableGame (target) {
        this.setState({busy: true, conversionReport: null});
        try {
            const blob = await this.props.vm.saveProjectSb3();
            const [{exportGame, loadSb3, zipExport}, {rasterizeInPage}] = await Promise.all([
                import(/* webpackChunkName: "bw-game-export" */ '../../lib/sb3-creator-game-export.js'),
                import(/* webpackChunkName: "bw-game-export" */ '../../lib/sb3-creator-game-raster.js')]);
            const title = (this.props && this.props.projectTitle) || 'brickwright-game';
            // Costumes are rasterized with this page's own canvas: pixel collisions and
            // touching colour in the exported game, with no extra dependency.
            const out = await exportGame(await loadSb3(await blob.arrayBuffer()), {target, title, rasterize: rasterizeInPage});
            if (!out.ok) {
                this.setState({busy: false, status: this.L.gameRefused(out.reasons.join('; '))});
                return;
            }
            const filename = `${out.name}-${target === 'pygame' ? 'pygame' : 'web'}.zip`;
            const zip = await zipExport(out.files, out.name);
            await downloadBlob(filename, new Blob([zip], {type: 'application/zip'}));
            this.setState({busy: false, status: this.L.gameDone(filename, Object.keys(out.report.approximate).length)});
        } catch (err) {
            this.setState({busy: false, status: this.L.mcFailed('game export', (err && err.message) || String(err))});
        }
    }

    // Export the exact source recovered from an imported MakeCode artefact.
    // This is deliberately not labelled as a BrickWright->UF2 compiler: edits
    // made after translation are not reverse-translated into these files.
    async exportMakeCodeSource () {
        const project = this._makeCodeProject;
        if (!project || !project.files) return;
        const imported = await import(/* webpackChunkName: "jszip" */ 'jszip');
        const JSZip = imported.default || imported;
        const zip = new JSZip();
        Object.entries(project.files).forEach(([name, source]) => zip.file(name, source));
        zip.file('BRICKWRIGHT-IMPORT.txt',
            `Recovered ${project.target} source from an imported MakeCode artefact.\n` +
            'These are the original files, not a reverse translation of later BrickWright edits.\n' +
            (this.makeCodeOriginalStatus().status === 'stale' ?
                'The program has been changed since it was imported, so these files no longer describe it.\n' : '') +
            'Open the folder with the MakeCode Asset Explorer/PXT toolchain and compile for your exact board.\n');
        const blob = await zip.generateAsync({type: 'blob'});
        await downloadBlob(`${String(project.name || 'makecode-project').replace(/[^a-z0-9_-]+/gi, '-')}.zip`, blob);
    }

    componentWillUnmount () {
        window.removeEventListener('bw-code-debug-slot', this.onCodeDebugSlot);
        this._codeBarObserver?.disconnect();
        this._ideSlotObserver?.disconnect();
        window.removeEventListener('beforeunload', this._onAcademyBeforeUnload);
        this._unmounted = true;
        if (this._basicCompileRequest) this.cancelBasicCompilation();
        if (this._sqliteDatabase || this._sqliteRequest) this.clearInAppSql();
        this._pdp11DiskRequest?.controller?.abort();
        if (this._codeExampleSelection) this.cancelCodeExampleSelection();
        if (this._activeMakeCodeProgram) this.clearCodeMakeCodeProgram();
        if (this._activeMicrobitFlash) this.clearCodeMicrobitFlash();
        if (this._spikeCodeRun) this.cancelSpikeCodeRun();
        this._codeBuild?.controller?.abort();
        this._unsubscribeCodeIde?.();
        this._unsubscribeCodeIde = null;
        if (this._academyRecord) this.retainAcademyWorkspace();
        if (this._academyDraftTimer) clearTimeout(this._academyDraftTimer);
        window.removeEventListener('bw-hardware-state', this.onHardwareState);
        window.removeEventListener('bw-library-code', this.openLibraryCode);
        window.removeEventListener('bw-code-machine-selected', this.onLibraryMachineSelected);
        window.removeEventListener('bw-run-active-code', this.runActiveCode);
        window.removeEventListener('bw-project-ribbon-changed', this.updateCompactChrome);
        this._cancelCodeTarget?.();
        this.cancelLibraryBuild();
        this.cancelLibraryProgramRun();
        this._asmBlinkBoot?.bootCompletion.reject(new Error('Code editor closed'));
        window.removeEventListener('bw-read-blocks-into-code', this.fromBlocks);
        this.setMaximizedChrome(false);
        this.disposeCodeRun();
        if (this._picoSimRequest || this._picoSimStop) this.stopPicoSim();
        if (this._picoBasicHardware) this.closePicoBasicHardware();
        window.removeEventListener('bw-stop-all', this._onExplicitStopCodeRun);
        if (this.clearInAppSql) this._codeStopRuntime?.removeListener('PROJECT_LOADED', this.clearInAppSql);
        if (this._codeStopRuntime) this._codeStopRuntime.removeListener('PROJECT_STOP_ALL', this._onStopCodeRun);
        this._codeStopRuntime = null;
        this.disposeCrispBasic().catch(() => {});
        if (this._unregisterCodeMenu) this._unregisterCodeMenu();
        this._makeCodeRequest = null;
        const vm = this.props.vm;
        if (vm && vm.runtime && this._onProjectChanged) {
            vm.runtime.removeListener('PROJECT_CHANGED', this._onProjectChanged);
        }
        window.removeEventListener('bw-project-bundle-collect', this._onBundleCollect);
        window.removeEventListener('bw-example-loaded', this._onExampleLoaded);
        window.removeEventListener('bw-load-pseudocode', this._onLoadPseudocode);
        window.removeEventListener('bw-project-bundle-loaded', this._onBundleLoaded);
        window.removeEventListener('bw-microbit-run-request', this._onMicrobitRunRequest);
        window.removeEventListener('bw-cp1-source-load', this.selectCp1);
        window.removeEventListener('bw-cp1-code-notice', this.onCp1CodeNotice);
        window.removeEventListener('bw-kim1-selection', this.selectKim1);
        window.removeEventListener('bw-microtronic-selected', this.selectMicrotronic);
        window.removeEventListener('bw-board-ready', this.updateMicrotronicPart);
        window.removeEventListener('bw-cardiac-selected', this.selectCardiac);
        window.removeEventListener('bw-machine-extracted', this.onCardiacMachineSelection);
        window.removeEventListener('bw-cardiac-detached', this.detachCardiac);
        window.removeEventListener('bw-cp1-circuit-detached', this.detachCp1);
        // A pending debounce would otherwise lose the last edits on unmount.
        if (this._autosaveTimer) {
            clearTimeout(this._autosaveTimer);
            this._autosaveTimer = null;
            this.writeAutosave();
        }
    }

    // Current-locale string table for this tab's own UI (see L10N above).
    get L () { return L10N[pickLocale(this.props.locale)]; }

    /**
     * "⚙ Make this a circuit" — option C from docs/PSEUDOCODE-TO-VERILOG.md.
     *
     * OFFERED ONLY WHERE IT APPLIES, which is the whole design. The measured
     * answer is that 0 of 282 shipped example programs contain an expression
     * this accepts, so an affordance that were always visible would be an
     * affordance that always refuses — that measurement is why this is an
     * action and not a Code-tab subtab.
     *
     * Gated exactly as the FPGA surface itself is: the build flag AND the
     * per-user opt-in. The Code tab is not flagged, so without this check a
     * flag-off build would offer a handoff to a tab that is not there.
     */
    renderCircuitOffer () {
        if (!process.env.BW_ENABLE_FPGA) return null;
        let enabled = false;
        try { enabled = getFpgaEnabled(); } catch (e) { enabled = false; }
        if (!enabled) return null;
        if (this.state.lang !== 'pseudocode') return null;
        let found = [];
        try { found = lowerableLines(this.activeCode()); } catch (e) { return null; }
        if (!found.length) return null;
        const L = this.L;
        return (
            <div
                data-testid="bw-pseudocode-circuit-offer"
                style={{margin: '8px 0 0', padding: 10, borderRadius: 8,
                    background: '#f0fdf4', border: '1px solid #16a34a'}}
            >
                <div style={{fontSize: 11, lineHeight: 1.4, marginBottom: 6, color: '#166534'}}>
                    {L.makeCircuitWhy}
                </div>
                {found.map(f => (
                    <button
                        key={f.lineNo}
                        type="button"
                        data-testid={`bw-pseudocode-make-circuit-${f.lineNo}`}
                        title={L.makeCircuitTitle(f.expr)}
                        onClick={() => this.handoffCircuit(f)}
                        style={{marginRight: 6, marginBottom: 4, padding: '4px 10px', borderRadius: 6,
                            border: '1px solid #16a34a', background: '#fff', color: '#166534',
                            cursor: 'pointer', fontWeight: 600, fontSize: 12}}
                    >{`${L.makeCircuit} — ${f.expr}`}</button>
                ))}
            </div>
        );
    }

    /** Hand the model to the FPGA tab and go there. */
    handoffCircuit (found) {
        try {
            window.dispatchEvent(new CustomEvent('bw-fpga-seed-model', {detail: {model: found.model, expr: found.expr}}));
            window.dispatchEvent(new CustomEvent('bw-activate-tab', {detail: {index: FPGA_TAB_INDEX}}));
        } catch (e) { /* a browser that refuses CustomEvent cannot be helped here */ }
    }

    codeRuntimeFor (lang, target) {
        if (lang === 'javascript') return 'javascript';
        if (lang === 'python' || lang === 'micropython') {
            if (usesMicrobitPythonSimulator(target)) return 'microbit-micropython';
            return target === 'pico' ? 'pico-micropython' : 'skulpt';
        }
        return null;
    }

    codeGenerationOptions (state = this.state) {
        const basicTarget = state.libraryTarget || resolveCodeTarget(state.codeDocument?.target) ||
            codeTargetFromSource('pseudocode', state.buffers?.pseudocode || '');
        const basicProfile = basicProfileFor(basicTarget, state.basicProfile);
        // An absent profile must not invoke the default lookup. That lookup
        // reads the current device through the snapshot being constructed.
        // A Spectrum has no host BASIC: its BASIC is the compiled ROM route.
        const portableBasic = state.basicPortableLibrary && basicProfile && !isSpectrumDevice(basicTarget) &&
            this.usesCrispBasicInterpreter(basicProfile, state);
        return {driver: state.driverMode || 'shim', async: Boolean(state.asyncMode),
            events: Boolean(state.eventsMode),
            basicProfile: state.basicProfile || 'crispbasic', basicLineNumbers: state.basicLineNumbers !== false,
            ...(portableBasic ? {basicMode: 'crispbasic'} : {}),
            ...(state.jsExecution === OWNED_CONSOLE_EXECUTION ? {execution: OWNED_CONSOLE_EXECUTION} : {})};
    }

    /** Bridge older source-loading routes to the same authored-document owner. */
    codeDocumentSnapshot (state = this.state) {
        // Guest worksheets are session drafts outside the authored Code model.
        // Keep the existing document as the source for conversions and saves.
        const circuitSource = state.codeDocument?.runtime === 'crisplib-circuit' && state.codeDocument.lang === state.lang;
        const guestDraft = state.lang === 'pascal-m' || (isDosSourceLanguage(state.lang) && !circuitSource) ||
            (state.lang === 'basic' && state.libraryProgram?.basicProfile?.standalone);
        if (guestDraft && state.codeDocument) return state.codeDocument;
        const lang = guestDraft ? 'pseudocode' : state.lang;
        // Resolve the BASIC profile's machine from state, not currentDevice():
        // currentDevice() reads the target through this snapshot.
        const machine = lang === 'basic' && (state.libraryTarget || resolveCodeTarget(state.codeDocument?.target) ||
            codeTargetFromSource('pseudocode', state.buffers.pseudocode || ''));
        const standalone = lang === 'basic' && basicProfileFor(machine, state.basicProfile);
        const code = state.buffers[standalone && standalone.standalone ? standalone.id : lang] || '';
        const document = state.codeDocument;
        if (document) {
            const expected = document.lang === lang ? document.code : document.projections[lang]?.code;
            if (expected === code || (expected === undefined && !code)) {
                return document.selectedLang === lang ? document : selectCodeDocumentLanguage(document, lang,
                    {runtime: circuitSource ? document.runtime : this.codeRuntimeFor(lang, document.target)});
            }
            return editCodeDocument(document, {lang, code,
                runtime: circuitSource ? document.runtime : this.codeRuntimeFor(lang,
                    lang === 'pseudocode' ? codeTargetFromSource(lang, code) : document.target),
                generationOptions: this.codeGenerationOptions(state)});
        }
        const target = codeTargetFromSource('pseudocode', state.buffers.pseudocode || '');
        return createCodeDocument({lang, code, target, runtime: this.codeRuntimeFor(lang, target),
            generationOptions: this.codeGenerationOptions(state)});
    }

    codeDocumentState (document) {
        if (document.selectedLang === 'pascal' && !pascalRunProfile(document, document.target)) {
            // Old projects carried the device but stored the ACK action in the
            // browser. Capture its qualified selection when opening this project.
            let legacy = null;
            try { legacy = localStorage.getItem(`bw-run:pascal:${document.target || ''}`); } catch { /* no preference */ }
            document = adoptLegacyPascalProfile(document, legacy);
        }
        let options = document.generationOptions;
        // A bare portable .bw file has its runtime marker, but no editor profile.
        // Resolve that requirement before BASIC conversion can choose a target's
        // default (which may be a compiler or a native interpreter). A saved
        // explicit profile remains authoritative and is still checked on convert.
        if (document.lang === 'pseudocode' && !options.basicProfile) {
            let portableSource = false;
            try { portableSource = validateCrispBasicPseudocode(document.code); }
            catch (e) { /* Retain invalid source for editing; conversion reports the marker diagnostic. */ }
            if (portableSource) {
                const profile = basicProfileFor(null, 'crispbasic');
                if (profile) {
                    options = {...options, basicProfile: profile.id, basicMode: 'crispbasic'};
                    document = {...document, generationOptions: options};
                }
            }
        }
        const legacyBrowser = options.basicProfile === 'bbc' &&
            (options.basicMode === 'crispbasic' || !document.target);
        const basicProfile = legacyBrowser ? 'crispbasic' : options.basicProfile || 'crispbasic';
        const portable = options.basicMode === 'crispbasic' && (basicProfile === 'crispbasic' || basicProfile === 'crispbasic-circuit');
        return {...restoreCodeDocumentState(document, Object.keys(LANG_LABEL)),
            driverMode: options.driver || 'shim', asyncMode: Boolean(options.async), eventsMode: Boolean(options.events),
            basicProfile, basicEngine: basicProfile === 'bbc' ? 'z80' : 'crispbasic',
            basicLineNumbers: options.basicLineNumbers !== false, basicPortableLibrary: portable,
            jsExecution: options.execution === OWNED_CONSOLE_EXECUTION || document.execution === OWNED_CONSOLE_EXECUTION ||
                document.projections.javascript?.execution === OWNED_CONSOLE_EXECUTION ? OWNED_CONSOLE_EXECUTION : 'classic'};
    }

    /** An explicit file/example/import replaces the authored program, not a view. */
    authoredCodeState (lang, code, target = undefined) {
        this._codeRestoreError = null;
        const resolvedTarget = target === undefined ? codeTargetFromSource(lang, code) : target;
        return this.codeDocumentState(createCodeDocument({lang, code, target: resolvedTarget,
            runtime: this.codeRuntimeFor(lang, resolvedTarget), generationOptions: this.codeGenerationOptions()}));
    }

    codeDocumentForRetarget () {
        const document = this.codeDocumentSnapshot();
        const drafts = hiddenCodeDrafts(this.state.authoredSources, this.state.buffers,
            document.target, document.selectedLang);
        let retained = document;
        // A machine switch can reveal a hidden authored buffer. Store it as an
        // independent draft so changing target invalidates only generated views.
        for (const [lang, code] of Object.entries(drafts)) {
            if (lang === document.lang || document.projections[lang]?.options.inAppDraft) continue;
            retained = addCodeProjection(retained, {lang, code, sourceRevision: document.revision,
                options: {inAppDraft: true}});
        }
        return retained === document ? document :
            selectCodeDocumentLanguage(retained, document.selectedLang, {runtime: document.runtime});
    }

    retargetCodeState (source, selectedLang = this.state.lang) {
        const document = editCodeDocument(this.codeDocumentForRetarget(), {lang: 'pseudocode', code: source,
            runtime: null, generationOptions: this.codeGenerationOptions()});
        this._codeRestoreError = null;
        return this.codeDocumentState(selectCodeDocumentLanguage(document, selectedLang,
            {runtime: this.codeRuntimeFor(selectedLang, document.target)}));
    }

    /** Machine build output is a view of the captured editor revision. */
    codeProjectionState (state, document, buffers, lang, code) {
        if (state.buffers !== buffers || !code || document.lang === lang) return {};
        const next = addCodeProjection(document, {lang, code, sourceRevision: document.revision,
            options: this.genOpts(lang), runtime: this.codeRuntimeFor(lang, document.target)});
        return this.codeDocumentState(selectCodeDocumentLanguage(next, state.lang,
            {runtime: this.codeRuntimeFor(state.lang, document.target)}));
    }

    /** Keep generated buffers tied to the source and options that produced them. */
    codeDocumentWithBuffers (buffers, sourceLang, selectedLang = this.state.lang, diagnostics = null,
        authoredDocument = null) {
        const previous = authoredDocument || this.codeDocumentSnapshot();
        const code = buffers[sourceLang] || '';
        const target = sourceLang === 'pseudocode' ? codeTargetFromSource(sourceLang, code) : previous.target;
        let document = authoredDocument || createCodeDocument({lang: sourceLang, code, target,
            runtime: this.codeRuntimeFor(sourceLang, target), generationOptions: this.codeGenerationOptions()});
        // Only generated views get rebuilt. Independent drafts keep their source,
        // including an intentionally empty buffer.
        const drafts = Object.fromEntries(Object.entries(previous.projections)
            .filter(([lang, projection]) => lang !== document.lang && projection.options.inAppDraft)
            .map(([lang, projection]) => [lang, {...projection, sourceRevision: document.revision}]));
        document = {...document, projections: drafts,
            ...(drafts.pascal && previous.pascal && {pascal: previous.pascal})};
        for (const [lang, text] of Object.entries(buffers)) {
            if (lang !== document.lang && text && !Object.hasOwn(drafts, lang)) document = addCodeProjection(document, {lang, code: text,
                sourceRevision: document.revision, options: this.genOpts(lang), diagnostics,
                runtime: this.codeRuntimeFor(lang, document.target)});
        }
        return selectCodeDocumentLanguage(document, selectedLang,
            {runtime: this.codeRuntimeFor(selectedLang, document.target)});
    }

    /** Show or hide the on-request tabs (fe, Tcl); remembered per browser. */
    activeCode () {
        const profile = this.state.lang === 'basic' && this.standaloneBasicProfile();
        if (profile) return this.state.buffers[profile.id] || '';
        if (this.state.lang === 'asm' && this.state.asmMode === 'listing') return this.state.asmListing;
        // A tab with no buffer yet (fe and Tcl were missing from the initial set and
        // crashed the editor when opened on an empty project) reads as empty.
        return this.state.buffers[this.state.lang] ?? '';
    }
    setActiveCode (text, onChange) {
        if (this._sqliteRequest) this.stopInAppSql();
        if (this.academyOwnsDocument() && this.academyContext()?.activity.kind !== 'code') return;
        if (this.state.lang === 'asm' && this.state.asmMode === 'listing') return;
        if (this.state.lang === 'cowgol' && this._crispSdlRun?.source !== undefined &&
            this._crispSdlRun.source !== text) this.disposeCodeRun();
        this.invalidateArcadeReport();
        // A standalone BASIC profile edits its own draft beside the authored
        // document; ASM and NQC drafts are edited independently as well.
        const profile = this.state.lang === 'basic' && this.standaloneBasicProfile();
        if (profile) {
            if (profile.dialect === 'tiny-basic' && text !== this.activeCode()) this.cancelLibraryProgramRun();
            this.setState(state => ({buffers: {...state.buffers, [profile.id]: text}}));
            return;
        }
        if (this.state.lang === 'pascal-m') {
            if (text !== this.activeCode()) this.cancelLibraryProgramRun();
            this.setState(state => ({buffers: {...state.buffers, 'pascal-m': text}}));
            return;
        }
        this._codeRestoreError = null;
        this.setState(s => {
            const generationFailed = s.lang === 'basic' && this.basicGenerationPlaceholder(text);
            const basicState = {basicFilename: s.lang === 'basic' ? s.basicFilename : 'editor.bas',
                basicWarnings: generationFailed ? (s.basicWarnings.length ? s.basicWarnings :
                    ['Remove or replace the generation-error banner before running or converting BASIC.']) : [],
                basicGenerationFailed: generationFailed};
            // An independent draft beside a document of another language stays a
            // draft; when ASM/NQC IS the authored document, the edit revises it.
            const circuitSource = s.codeDocument?.runtime === 'crisplib-circuit' && s.codeDocument.lang === s.lang;
            if ((isDosSourceLanguage(s.lang) && !circuitSource) ||
                ((s.lang === 'asm' || s.lang === 'nqc') && s.codeDocument && s.codeDocument.lang !== s.lang)) {
                return {buffers: {...s.buffers, [s.lang]: text}, ...basicState};
            }
            const document = s.codeDocument;
            const draft = document?.projections[s.lang];
            if (draft?.options?.inAppDraft) {
                const next = editCodeDocument(document, {lang: s.lang, code: text});
                return {...this.withRetainedDrafts(this.codeDocumentState(next), s, s.lang, null), ...basicState};
            }
            const edited = editCodeDocument(this.codeDocumentSnapshot(s),
                {lang: s.lang, code: text, generationOptions: this.codeGenerationOptions(s)});
            const declaredTarget = s.lang === 'pseudocode' ? edited.target : null;
            const target = declaredTarget || s.libraryTarget || edited.target;
            const next = this.withRetainedDrafts(this.codeDocumentState(edited), s, s.lang, target);
            const academy = this.academyOwnsDocument(s) ? {...s.academy, saveStatus: 'unsaved',
                result: s.academy.result ? {...s.academy.result, status: 'stale'} : null} : null;
            if (academy) this._academyOwnedDocument = next.codeDocument;
            return {...next, ...basicState, ...(declaredTarget && {libraryTarget: null}),
                ...(academy ? {academy} : {}),
                authoredSources: {...hiddenCodeDrafts(s.authoredSources, s.buffers, target, s.lang), [s.lang]: text}};
        }, () => {
            if (onChange) onChange();
            if (!this.academyOwnsDocument()) return;
            this.captureAcademyDraft();
            if (this._academyDraftTimer) clearTimeout(this._academyDraftTimer);
            this._academyDraftTimer = setTimeout(() => this.persistAcademyProgress(), 600);
        });
    }

    // Lazily import the compiler through the registering door, which injects this
    // app's authored vector assets before handing the class over. The SHAPE art
    // dialect lives upstream; the artwork deliberately does not.
    async lib () {
        return await import(
            /* webpackChunkName: "sb3-creator" */ '../../lib/sb3-creator-register-art.js');
    }

    // Convert one language's source to another by going through blocks:
    // Two kinds of C arrive here and they need different readers. Host C is what
    // generateC now emits for a Scratch project — machine written, carrying its
    // own structure, and marked with @bw-program. Everything else is 8051 C,
    // possibly hand written, which sb3-creator-c.js infers pins from. Guessing
    // wrong means reading a sprite program as firmware, so the marker decides.
    async readC (text) {
        if (/@bw-program/.test(text)) {
            const host = (await import(/* webpackChunkName: "sb3-creator-chost" */ '../../lib/sb3-creator-chost.js')).default;
            return { pseudocode: host(text), warnings: [] };
        }
        const device = (await import(/* webpackChunkName: "sb3-creator-c" */ '../../lib/sb3-creator-c.js')).default;
        return device(text);
    }

    convertedSource ({pseudocode, warnings = []}) {
        if (pseudocode?.trim() || !warnings.length) return pseudocode;
        throw new Error(warnings.join(' · '));
    }

    // source → pseudocode → parse() → project → generate(to). Returns {code} or {error}.
    async deriveBuffer (src, from, to) {
        try {
            const refusal = codeDocumentConversionRefusal(this.state.codeDocument, from, src);
            if (refusal) throw new Error(refusal);
            const crispEngine = this.usesCrispBasicInterpreter();
            const portableRead = crispEngine && this.state.basicPortableLibrary;
            // A saved portable source carries its runtime requirement with it.
            // Check it before loading a compiler or touching a destination buffer.
            if (from === 'pseudocode' && validateCrispBasicPseudocode(src) &&
                to !== 'pseudocode' && !(to === 'basic' && crispEngine) &&
                !(['python', 'javascript'].includes(to) && portableBasicConsoleSource(src))) {
                throw crispBasicModeError(to);
            }
            let read = null;
            if (from === 'c') read = await this.readC(src);
            else if (from === 'python' || from === 'javascript') {
                const readers = await import(/* webpackChunkName: "sb3-creator-readers" */ '../../lib/robot-lab-pseudocode.js');
                read = from === 'python' ? readers.readPython(src) : readers.readJavaScript(src);
            } else if (from === 'basic') {
                if (this.state.basicGenerationFailed || this.basicGenerationPlaceholder(src)) {
                    throw new Error((this.state.basicWarnings || []).join('\n') || 'BASIC generation was refused. Remove or replace the generation-error banner.');
                }
                read = (await import(/* webpackChunkName: "sb3-creator-basic" */ '../../lib/sb3-creator-basic.js')).default(
                    src, portableRead ? {mode: 'crispbasic'} : undefined);
                if (read.ok === false) throw new Error((read.reasons || []).join('\n') || 'BASIC conversion refused.');
            }
            else if (DOS_LANG[from]) read = (await DOS_LANG[from].load()).default(src);
            if (from === 'cowgol' && read?.ok === false) {
                throw new Error((read.reasons || []).join('\n') || 'Cowgol conversion refused.');
            }
            let pseudo = read ? this.convertedSource(read) : src;
            if (to === 'basic' && this.selectedPicoBasicMachine() && !codeTargetFromSource('pseudocode', pseudo) &&
                !/^\s*(PIN|PART)\s/im.test(pseudo)) {
                // A stage-only program does not need hardware declarations.
                // Its BASIC projection uses the selected interpreter dialect.
                pseudo = `DEVICE PICO
${pseudo}`;
            }
            if (!codeTargetFromSource('pseudocode', pseudo) && /^\s*(PIN|PART)\s/im.test(pseudo)) {
                throw new Error(pickLocale(this.props.locale) === 'de' ?
                    'Wähle eine Maschine für dieses Schaltungsprogramm.' : 'Choose a machine for this circuit program.');
            }
            const prints = ['python', 'javascript'].includes(to) &&
                portableBasicConsoleSource(pseudo, {allowUnmarked: !this.codeDevice()});
            if (prints) {
                const print = text => to === 'python' ? `print(${JSON.stringify(text)})` :
                    `console.log(${JSON.stringify(text)});`;
                return {code: prints.map(print).join('\n') + '\n', options: this.genOpts(to),
                    diagnostics: {direction: `${LANG_LABEL[from]} → ${LANG_LABEL[to]}`,
                        preserved: true, changed: [], unsupported: []}};
            }
            const portableSource = validateCrispBasicPseudocode(pseudo);
            if (portableSource) {
                if (to === 'pseudocode') {
                    return {code: pseudo, diagnostics: {direction: `${LANG_LABEL[from] || from} → ${LANG_LABEL[to] || to}`,
                        preserved: true, changed: [], unsupported: []}, options: this.genOpts(to)};
                }
                if (to !== 'basic' || !crispEngine) throw crispBasicModeError(to);
            }
            // A portable source keeps portable generation even with the toggle off;
            // the conversion turns the toggle on with it (basicPortableLibrary below).
            const portableGeneration = Boolean(crispEngine && (this.state.basicPortableLibrary || portableSource));
            const SB3 = (await this.lib()).default;
            const creator = new SB3();
            creator.parse(pseudo);
            const proj = creator.project;
            let code;
            let basicWarnings = [];
            let basicGenerationFailed = false;
            if (to === 'pseudocode') code = new SB3().decompile(proj);
            else if (to === 'python') {
                const generator = new SB3();
                if (proj.stc?.device === 'pico') {
                    const result = generator.generateMicroPython(proj);
                    if (!result.ok) throw new Error(result.reasons.join(' · '));
                    code = result.py;
                } else {
                    code = generator.generatePython(proj, this.genOpts(to));
                }
            }
            else if (to === 'c') code = new SB3().generateC(proj);
            else if (to === 'basic') {
                const r = new SB3().generateBASIC(proj, {...this.basicGenerationOptions(),
                    ...(portableGeneration ? {mode: 'crispbasic'} : {})});
                if (!r.ok) throw new Error(r.reasons.join('; '));
                code = r.basic;
                basicWarnings = r.warnings || [];
            } else if (to === 'micropython') {
                const r = new SB3().generateMicroPython(proj);
                if (!r.ok) throw new Error(r.reasons.join('; '));
                code = r.py;
            } else if (DOS_LANG[to]) {
                code = DOS_LANG[to].generate(await DOS_LANG[to].load(), proj);
            } else code = new SB3().generateJavaScript(proj, this.genOpts(to));
            if (to === 'javascript' && this.state.jsExecution === OWNED_CONSOLE_EXECUTION &&
                !/^\/\/ owned-console-v1:/m.test(code)) throw new Error('This compiler revision does not support console programs.');
            const classified = classifyConversionWarnings([...(read?.warnings || []), ...(creator.warnings || [])]);
            const diagnostics = {direction: `${LANG_LABEL[from] || from} → ${LANG_LABEL[to] || to}`,
                preserved: true, changed: classified.changed, unsupported: [...classified.unsupported, ...(read?.unsupported || [])]};
            return {code, diagnostics, options: this.genOpts(to), ...(to === 'basic' ? {basicWarnings, basicGenerationFailed,
                basicPortableLibrary: portableGeneration} : {})};
        } catch (e) {
            const failure = conversionFailure(e);
            return {error: failure.message, diagnostics: {direction: `${LANG_LABEL[from] || from} → ${LANG_LABEL[to] || to}`,
                preserved: false, changed: [], unsupported: failure.issues,
                ...(failure.diagnostics ? {diagnostics: failure.diagnostics, sourceSpan: failure.sourceSpan,
                    code: failure.code} : {})}};
        }
    }

    /**
     * Is the RCX extension loaded? That is what decides whether the NQC tab
     * is offered, since the RCX has no DEVICE line of its own.
     *
     * Read defensively: this runs on every render, and an extension manager
     * that has not finished loading — or a host that has none — must not take
     * the Code tab down with it.
     */
    rcxLoaded () {
        try {
            const vm = this.props.vm;
            const ids = vm && vm.extensionManager && vm.extensionManager.getLoadedExtensionURLs ?
                Object.keys(vm.extensionManager.getLoadedExtensionURLs()) : [];
            if (ids.includes('legorcx')) return true;
            const loaded = vm && vm.extensionManager && vm.extensionManager._loadedExtensions;
            return Boolean(loaded && typeof loaded.has === 'function' && loaded.has('legorcx'));
        } catch (e) {
            return false;
        }
    }

    // Switch language tab. If the target buffer is empty, derive it from the active
    // buffer so the tab shows the same project in the new language.
    /** The optional languages the row shows: active, written in, or added from "+". */
    visibleOptionalLangs () {
        return BW_OPTIONAL_LANGS.filter(([l]) => this.state.lang === l ||
            (this.state.buffers[l] || '').trim() || this.state.extraLangs.includes(l) || (l === 'nqc' && this.rcxLoaded()));
    }
    /** Add an optional language to the row (remembered per browser) and open it. */
    addOptionalLang (l) {
        const extraLangs = this.state.extraLangs.includes(l) ? this.state.extraLangs : [...this.state.extraLangs, l];
        try { localStorage.setItem(BW_EXTRA_LANGS_KEY, JSON.stringify(extraLangs)); } catch { /* per-browser convenience only */ }
        this.setState(state => ({
            extraLangs, langMenuOpen: false,
            ...(l === 'sql' && !state.buffers.sql?.trim() && {
                buffers: {...state.buffers, sql: this.selectedSqlProfile() === 'sqlite-in-app' ? sqliteSandboxWorksheet : sqliteWorksheet}
            }),
            ...(l === 'logo' && !state.buffers.logo?.trim() && {buffers: {...state.buffers, logo: logoStarter}})
        }), () => this.switchTab(l));
    }
    selectKim1 = event => {
        const kim1PartId = event.detail?.partId || null;
        this.setState({kim1PartId, kim1Active: !!kim1PartId,
            ...(kim1PartId ? {cp1Active: false, cardiacActive: false} : {})});
    };
    onCp1CodeNotice = ({detail}) => {
        if (this.state.cp1Active && typeof detail?.message === 'string') this.setState({status: detail.message});
    };
    detachCp1 = () => this.setState({cp1Active: false});
    selectCp1 = () => {
        this.leaveCardiac();
        this.setState({cp1Active: true, cardiacActive: false, kim1Active: false, microtronicActive: false});
    };
    detachCardiac = () => this.setState({cardiacActive: false});
    selectCardiac = () => this.setState({cardiacActive: true, cp1Active: false, kim1Active: false, microtronicActive: false});
    onCardiacMachineSelection = event => {
        if (event.detail?.kind !== 'kim1' && this.state.kim1PartId) this.selectKim1({});
        if (event.detail?.kind !== 'cardiac' && this.state.cardiacActive) this.detachCardiac();
    };
    leaveCardiac () {
        const panel = this.props.vm?.runtime?.controllerPanel;
        if (window.__bwMachineExtracted?.kind === 'cardiac' || this.state.cardiacActive || (panel && hasCardiacFace(panel))) {
            window.dispatchEvent(new CustomEvent('bw-cardiac-code-selection', {detail: {active: false}}));
        }
        if (this.state.cardiacActive) this.detachCardiac();
    }
    openCardiacLanguage () {
        this.leaveCp1();
        this.setState({langMenuOpen: false});
        window.dispatchEvent(new CustomEvent('bw-cardiac-code-selection', {detail: {active: true}}));
        return new Promise(resolve => this.setState({cardiacActive: true, cp1Active: false, kim1Active: false,
            microtronicActive: false}, resolve));
    }
    leaveCp1 () {
        if (window.__bwMachineExtracted?.kind === 'cp1') {
            window.dispatchEvent(new CustomEvent('bw-cp1-code-selection', {detail: {active: false}}));
        }
        if (this.state.cp1Active) this.detachCp1();
    }

    async openCp1Language () {
        const alreadyOpen = window.__bwMachineExtracted?.kind === 'cp1';
        if (!alreadyOpen && (!(await confirmAsync(this.L.cp1Open)) || this._unmounted)) return;
        this.leaveCardiac();
        this.setState({langMenuOpen: false});
        window.dispatchEvent(new CustomEvent('bw-cp1-code-selection', {detail: {active: true}}));
        if (window.__bwMachineExtracted?.kind === 'cp1') {
            this.selectCp1();
            return;
        }
        await new Promise(resolve => window.dispatchEvent(new CustomEvent('bw-start-journey', {detail: {
            id: 'code:kosmos-cp1',
            exampleId: 'cp1-first-display',
            mode: 'circuit-only',
            onResult: result => {
                if (this._unmounted) { resolve(); return; }
                if (result.ok) this.setState({cp1Active: true, cardiacActive: false, kim1Active: false,
                    microtronicActive: false}, resolve);
                else {
                    if (result.error) this.setState({status: result.error});
                    resolve();
                }
            }
        }})));
    }

    selectMicrotronic = event => {
        const runtime = this.props.vm?.runtime;
        const selection = event?.detail;
        const partId = selection?.partId || this.state.microtronicPartId;
        const board = runtime?.circuitBoard;
        const part = runtime?.circuitModel?.getPart?.(partId);
        if (!partId || part?.kind !== 'busch-microtronic' || !board?.getDeviceState?.(partId) ||
            (selection?.board && (selection.board !== board || selection.part !== part))) return false;
        if (runtime.bwMicrotronicSelection === selection) delete runtime.bwMicrotronicSelection;
        this.setState({microtronicPartId: partId, microtronicActive: true,
            cp1Active: false, cardiacActive: false, kim1Active: false});
        return true;
    };

    microtronicCodeControl (action) {
        const selector = {open: 'input[type="file"]', load: '[data-microtronic-load]',
            run: '[data-microtronic-run-source]'}[action];
        const control = this.machineCodeRoot?.querySelector(`[data-microtronic-view="code"] ${selector}`);
        if (control && !control.disabled) control.click();
    }

    updateMicrotronicPart = () => {
        const runtime = this.props.vm?.runtime;
        const selection = runtime?.bwMicrotronicSelection;
        if (selection) {
            if (this.selectMicrotronic({detail: selection})) return;
            delete runtime.bwMicrotronicSelection;
        }
        const parts = runtime?.circuitBoard?.getParts?.() || [];
        const current = this.state.microtronicPartId;
        if (!parts.some(part => part.kind === 'busch-microtronic' && part.id === current)) {
            const partId = parts.find(part => part.kind === 'busch-microtronic')?.id || null;
            if (current !== partId || this.state.microtronicActive) {
                this.setState({microtronicPartId: partId, microtronicActive: false});
            }
        }
        // A machine switch or example that removes the KIM-1 from the circuit
        // also retires its Code tab (the tab is keyed to that part).
        const kim1PartId = this.state.kim1PartId;
        if (kim1PartId && runtime?.circuitBoard && !parts.some(part => part.id === kim1PartId && part.kind === 'kim-1')) {
            this.selectKim1({});
        }
    };

    async switchTab (to) {
        if (to === this.state.lang) return;
        if (this.state.busy && this._libraryBuild?.allowLanguageSwitch) {
            this.cancelLibraryBuild();
        } else if (this.state.busy && this._basicCompileRequest) {
            this.cancelBasicCompilation();
        } else if (this.state.busy) {
            const build = this._codeBuild;
            if (!build?.allowLanguageSwitch) return;
            this._codeBuild = null;
            build.controller.abort();
            this.setState({busy: false, status: ''});
        }
        this.detachCardiac();
        this.leaveCp1();
        this.setState({kim1Active: false, microtronicActive: false});
        const from = this.state.lang;
        if (to === from) return;
        if (to === 'pascal-m') {
            if (this.allowsCodeLanguage(to)) this.setState({lang: to, output: null, status: '', emptyTabOffer: null});
            return;
        }
        const standalone = (from === 'basic' || to === 'basic') && this.standaloneBasicProfile('basic');
        if (to === 'basic' && standalone) {
            this.setState({lang: 'basic', output: null, status: '', emptyTabOffer: null});
            return;
        }
        let document = this.codeDocumentSnapshot();
        if (document.projections[to]?.options?.inAppDraft) {
            this.setState({...this.codeDocumentState(selectCodeDocumentLanguage(document, to,
                {runtime: this.codeRuntimeFor(to, document.target)})), output: null, status: '', emptyTabOffer: null});
            return;
        }
        if (!this.selectedPicoBasicMachine() && document.lang === 'pseudocode' && to !== document.lang &&
            !document.target && /^\s*(PIN|PART)\s/im.test(document.code) && (TWO_WAY.has(to) || to === 'micropython')) {
            const selection = await this.ensurePseudocodeMachine(document, to, {allowInApp: codeRunsInApp(to)});
            if (selection === 'in-app') {
                const runtime = this.codeRuntimeFor(to, null);
                const draft = addCodeProjection(document, {lang: to, code: '', sourceRevision: document.revision,
                    options: {inAppDraft: true}, runtime});
                const next = selectCodeDocumentLanguage(draft, to, {runtime});
                const before = this.machineHistorySnapshot();
                this.setState(state => ({
                    ...this.withRetainedDrafts(this.codeDocumentState(next), state, to, null),
                    output: null, status: this.L.codeInAppCircuitSource, emptyTabOffer: null
                }), () => this.recordMachineHistory(`Code: ${LANG_LABEL[to]} · ${this.L.codeInAppTarget}`,
                    before, this.machineHistorySnapshot()));
                return;
            }
            if (!selection) return;
            document = this.codeDocumentSnapshot();
        }
        if (from === 'c' && document.lang !== 'c' && compiledBasicTarget(document.projections.c?.code)) {
            const projections = {...document.projections};
            delete projections.c;
            document = {...document, projections};
        }
        // ASM tab: author mode just switches. Listing mode must RE-DERIVE: the
        // listing belongs to the program as it is now, and the program may have
        // changed since the listing was built (To blocks, an edit in another
        // tab). fetchAsmListing() hashes the derived C and serves the cache when
        // nothing changed, so this costs nothing for an unchanged program.
        // Measured before this branch existed: a changed program re-entered the
        // tab and downloaded the OLD 37,410-char listing for 120 s
        // (verify-local-asm-listing, run 33984595568).
        if (to === 'asm') {
            if (this.state.asmMode === 'listing') { this.fetchAsmListing(); return; }
            this.setState({...this.codeDocumentState(selectCodeDocumentLanguage(document, 'asm')),
                output: null, status: ''});
            return;
        }
        const projection = document.projections[to];
        const picoShim = to === 'python' && document.target === 'pico' &&
            /^class _Scratch:/m.test(projection?.code || '');
        const existing = to === document.lang || (projection && !picoShim &&
            JSON.stringify(projection.options) === JSON.stringify(this.genOpts(to)));
        // A generated tab is a view of the authored document. Derive another
        // view from that document instead of roundtripping generated async JS.
        const src = document.code;
        const sourceLang = document.lang;
        // ASM source and NQC are edited independently. MicroPython has a
        // generated preview, but switching away does not reparse it as Pseudocode.
        // Leaving the ASM tab is not a conversion either: assembly is not a source
        // the other languages are derived from.
        const independent = !TWO_WAY.has(from) || to === 'nqc' || isDosSourceLanguage(to) || isAckSourceLanguage(to) || (from === 'basic' && standalone);
        const hasSource = (buffer, language) => Boolean(buffer && (language === 'pseudocode' ?
            buffer.replace(/^DEVICE\s+[^\n]*(?:\n|$)/im, '') : buffer).trim());
        if ((isAckSourceLanguage(from) || isAckSourceLanguage(to)) && to !== document.lang) {
            // BASIC dialects are independent authored editors. Keep both in the
            // existing persisted draft envelope, including across autosave/reload.
            const runtime = this.codeRuntimeFor(to, document.target);
            const next = addCodeProjection(document, {lang: to, code: this.state.buffers[to] || '',
                sourceRevision: document.revision, options: {inAppDraft: true}, runtime});
            this.setState({...this.withRetainedDrafts(this.codeDocumentState(next), this.state, to),
                output: null, status: '', emptyTabOffer: null});
            return;
        }
        if (independent || (!TWO_WAY.has(to) && hasSource(this.state.buffers[to], to))) {
            this.setState({lang: to, output: null, status: '', emptyTabOffer: null});
            return;
        }
        if (existing || !hasSource(src, sourceLang)) {
            this.setState({...this.withRetainedDrafts(this.codeDocumentState(selectCodeDocumentLanguage(document, to,
                {runtime: this.codeRuntimeFor(to, document.target)})), this.state, to),
                output: null, status: '', emptyTabOffer: null});
            return;
        }
        const request = {};
        this._deriveRequest = request;
        const buffers = this.state.buffers;
        const vm = this.props.vm;
        const ownsRequest = () => !this._unmounted && this._deriveRequest === request;
        const ownsEditor = state => ownsRequest() && state.lang === from &&
            state.buffers === buffers && this.props.vm === vm;
        this.setState({busy: true, status: this.L.stConverting(to), emptyTabOffer: null});
        const conversion = this.deriveBuffer(src, sourceLang, to).catch(error => ({error: error?.message || String(error)}));
        conversion.then(({code, error, diagnostics, options, basicWarnings = [], basicGenerationFailed = false,
            basicPortableLibrary = false}) => {
            // Only the active conversion may update the editor or clear its busy state.
            if (!ownsRequest()) return;
            this.setState(state => {
                if (!ownsRequest()) return null;
                // An edit/revert is a new revision even when its text matches.
                // Only this request's busy state may outlive editor ownership.
                if (!ownsEditor(state)) return {busy: false};
                if (error) {
                    if (sourceLang === 'cowgol') {
                        const runtime = this.codeRuntimeFor(to, document.target);
                        const draft = state.authoredSources?.[to] ?? (projection ? '' : state.buffers[to] || '');
                        const next = addCodeProjection(document, {lang: to, code: draft, sourceRevision: document.revision,
                            options: {inAppDraft: true}, runtime});
                        const selected = this.codeDocumentState(selectCodeDocumentLanguage(next, to, {runtime}));
                        return {...this.withRetainedDrafts(selected, state, to), busy: false, output: null,
                            status: this.L.stOpenUnconvertedTab(LANG_LABEL[to] || to), emptyTabOffer: null,
                            conversionReport: diagnostics || {direction: `${LANG_LABEL[sourceLang]} → ${LANG_LABEL[to] || to}`,
                                preserved: false, changed: [], unsupported: [error]}};
                    }
                    const consoleTarget = to === 'basic' && this.selectedPicoBasicMachine();
                    const enterBasic = consoleTarget ? this.withRetainedDrafts(this.codeDocumentState(
                        selectCodeDocumentLanguage(document, 'basic')), state, 'basic') : {};
                    return {...enterBasic, busy: false, status: this.L.stCantShow(to, error),
                        emptyTabOffer: consoleTarget ? null : to, conversionReport: diagnostics || null};
                }
                // A portable conversion turns the portable toggle on; the document's
                // generation options follow it so the stale-conversion fence agrees.
                const portableOn = to === 'basic' && basicPortableLibrary && !state.basicPortableLibrary;
                const owner = portableOn ? {...document,
                    generationOptions: this.codeGenerationOptions({...state, basicPortableLibrary: true})} : document;
                const next = addCodeProjection(owner, {lang: to, code, sourceRevision: document.revision,
                    options: options || this.genOpts(to), diagnostics: diagnostics || null,
                    runtime: this.codeRuntimeFor(to, document.target)});
                return {...this.withRetainedDrafts(this.codeDocumentState(next), state, to), busy: false, output: null, status: '', emptyTabOffer: null,
                    ...(to === 'basic' ? {basicWarnings, basicGenerationFailed, basicFilename: 'editor.bas',
                        ...(portableOn ? {basicPortableLibrary: true} : {})} : {}),
                    conversionReport: diagnostics || null};
            });
        });
    }

    openEmptyTab (to) {
        if (this.state.busy || this.state.emptyTabOffer !== to) return;
        // The source buffer is kept; only the requested tab opens, empty.
        const device = this.currentDevice();
        this.setState(state => {
            const document = this.codeDocumentSnapshot(state);
            const projections = {...document.projections};
            delete projections[to];
            const next = this.withRetainedDrafts(this.codeDocumentState(selectCodeDocumentLanguage({...document, projections}, to,
                {runtime: this.codeRuntimeFor(to, document.target)})), state, to);
            if (to === 'pseudocode' && device && !next.buffers.pseudocode) next.buffers = {...next.buffers, pseudocode: `DEVICE ${device}\n`};
            return {...next, output: null, status: '', statusExpanded: false, emptyTabOffer: null};
        });
    }

    /** Simple hash for cache key — FNV-1a 32-bit on the source string. */
    _hashSource (str) {
        let h = 0x811c9dc5;
        for (let i = 0; i < str.length; i++) {
            h ^= str.charCodeAt(i);
            h = (h * 0x01000193) >>> 0;
        }
        return h.toString(16);
    }

    /** Fetch the ASM listing (compile with disassemble=true) for the listing mode. */
    async fetchAsmListing () {
        // Need C source to compile. Derive it from whatever is active.
        let cSrc = this.state.buffers.c;
        if (!cSrc || !cSrc.trim()) {
            // Derive C from the current active buffer first
            const src = this.state.buffers[this.state.lang] || this.state.buffers.pseudocode;
            if (!src || !src.trim()) {
                this.setState({lang: 'asm', output: null, status: 'No source to compile — write code in another tab first.'});
                return;
            }
            this.setState({busy: true, status: this.L.stCompiling});
            const result = await this.deriveBuffer(src, this.state.lang === 'asm' ? 'pseudocode' : this.state.lang, 'c');
            if (result.error) {
                this.setState({busy: false, lang: 'asm', status: `Cannot derive C: ${result.error}`});
                return;
            }
            cSrc = result.code;
        }

        const stc = this.currentStc();
        const deviceId = (stc && stc.device || 'stc12c5a60s2').toLowerCase();
        const fosc = Number(stc && (stc.clock || stc.fosc)) || 11059200;
        // A listing belongs to a particular image, not merely to source text.
        // Include every option that can change code generation and the listing
        // schema version so another device/clock cannot borrow stale addresses.
        const hash = this._hashSource(JSON.stringify({cSrc, deviceId, fosc, listingVersion: 1}));
        if (this._asmCache.hash === hash && this._asmCache.asm) {
            this.setState({
                lang: 'asm', asmMode: 'listing', busy: false, output: null, status: '',
                asmListing: this._asmCache.asm,
                asmLineMap: this._asmCache.lineMap
            });
            return;
        }

        this.setState({busy: true, status: this.L.stCompiling, conversionReport: null});
        try {
            const {requestGeneratedListing} = await import(
                /* webpackChunkName: "sdcc-listing-route" */ '../../lib/sdcc-wasm/listing-route.js');
            const out = await requestGeneratedListing({code: cSrc, deviceId, fosc}, {
                compileLocal: async (...args) => {
                    const {compile} = await import(
                        /* webpackChunkName: "sdcc-wasm" */ '../../lib/sdcc-wasm/compiler.js');
                    return compile(...args);
                },
                hostedFetch: globalThis.fetch
            });
            // v1 listing shape: {asm, lineMap, format, v}
            // Fallback: old response.disassembly string
            let asmText = '';
            let lineMap = null;
            if (out.listing && out.listing.asm) {
                asmText = out.listing.asm;
                lineMap = out.listing.lineMap || null;
            } else if (out.disassembly) {
                asmText = out.disassembly;
            } else {
                asmText = '; (no disassembly returned by the compiler service)';
            }
            // Cache it
            this._asmCache = {hash, asm: asmText, lineMap};
            this.setState({
                lang: 'asm', asmMode: 'listing', busy: false, output: null,
                status: lineMap ? `${lineMap.length} source mapping(s)` : '',
                asmListing: asmText,
                asmLineMap: lineMap
            });
        } catch (e) {
            this.setState({busy: false, lang: 'asm', asmMode: 'listing',
                status: this.L.stError(e.message),
                asmListing: `; Compile error: ${e.message}`});
        }
    }

    /**
     * Assemble and run.
     *
     * ONE TAB, TWO ASSEMBLERS, AND THE CHOICE IS NOT MADE HERE. The 8086 is
     * assembled IN THE BROWSER by the vendored MASM-subset assembler;
     * everything else is posted to the hosted service (stc-compiler
     * /assemble — sdas8051, ca65+ld65, sdasz80, avr-gcc). That is a real
     * inconsistency and `lib/bw-asm/assemble-route.js` is where it is argued
     * for; the short version is that neither ca65 nor sdasz80 knows the 8086,
     * so the alternative was not one route, it was no 8086 ASM tab.
     *
     * What this method owes the user is that the choice is never silent.
     * `requestAssembly` returns the route it took and the status line says
     * so — "assembled 384 bytes in this browser" is a different sentence from
     * "assembled by the hosted assembler", and a refusal names which of the
     * two assemblers refused, because their diagnostics read nothing alike.
     *
     * The image then travels the SAME path a hosted build's does:
     * `bw-asm-rom-ready` → circuit-tab stashes it → debug-panel boots it.
     * The detail grew `slotId`/`profile` because a .COM is not a ROM — see
     * `lib/bw-debug/i8086-dos-bench.js`. Auto-run is wired for the 6502, Z80
     * and 8086 benches, and STC firmware; other targets assemble (errors surface here) and say
     * so rather than pretending to have run.
     */
    chooseBlinkMachine (family, source, example = null) {
        const choices = blinkChoices(family);
        const selected = choices.find(choice => choice.device === this.codeDevice());
        this.setState({actionsOpen: false, blinkChoice: {choices, source, example, id: selected?.id || '',
            vm: this.props.vm, route: this._codeRunRoute, checkDrawing: this.captureBlinkCircuitDrawing()}});
    }

    submitBlinkMachine (request) {
        const machine = request.choices.find(option => option.id === request.id);
        if (!machine || this.state.blinkChoice !== request) return;
        this.setState({blinkChoice: null}, () => {
            if (this._unmounted || this.state.blinkChoice || this.props.vm !== request.vm || this._codeRunRoute !== request.route ||
                (this.state.buffers.asm || '') !== request.source || this.state.lang !== 'asm') return;
            try {
                request.checkDrawing();
            } catch (error) {
                this.setState({status: this.L.stError(error.message)});
                return;
            }
            if (request.example) this.applyAsmExample(request.example, blinkSource(machine.family), machine);
            else this.assembleAndRun(machine);
        });
    }

    renderBlinkMachinePicker () {
        const request = this.state.blinkChoice;
        if (!request) return null;
        const de = pickLocale(this.props.locale) === 'de';
        const close = () => this.setState(state => state.blinkChoice === request ? {blinkChoice: null} : null);
        return createPortal(
            <dialog data-testid="bw-blink-machine-dialog"
                ref={node => { if (node && !node.open) node.showModal(); }}
                aria-label={de ? 'Zielsystem für LED 0' : 'Machine for Blink 0'}
                onCancel={close}
                style={{width: 330, maxWidth: 'calc(100vw - 32px)', padding: 14,
                    border: '1px solid #94a3b8', borderRadius: 8, color: '#1e293b'}}>
                <form onSubmit={event => {
                    event.preventDefault();
                    this.submitBlinkMachine(request);
                }} style={{display: 'grid', gap: 10}}>
                    <label htmlFor="bw-blink-machine">{de ? 'Zielsystem für LED 0' : 'Machine for Blink 0'}</label>
                    <select id="bw-blink-machine" autoFocus value={request.id}
                        onChange={event => {
                            const id = event.target.value;
                            this.setState(state => state.blinkChoice === request ? {blinkChoice: {...request, id}} : null);
                        }}>
                        <option value="" disabled>{de ? 'Maschine wählen…' : 'Choose a machine…'}</option>
                        {request.choices.map(machine => <option key={machine.id} value={machine.id}>
                            {blinkMachineLabel(machine, this.props.locale)}
                        </option>)}
                    </select>
                    {request.example && request.source.trim() && <small>{this.L.asmExampleReplace}</small>}
                    {request.choices.find(option => option.id === request.id)?.circuit &&
                        this.props.vm?.runtime?.circuitBoard?.getParts?.().length > 0 &&
                        <small>{de ? 'Beim Start ersetzt die Beispielschaltung die aktuelle Schaltung.' :
                            'Running the example replaces the current circuit.'}</small>}
                    <div style={{display: 'flex', justifyContent: 'flex-end', gap: 6}}>
                        <button type="button" onClick={close}>{de ? 'Abbrechen' : 'Cancel'}</button>
                        <button type="submit" disabled={!request.id}>
                            {request.example ? (de ? 'Beispiel laden' : 'Load example') :
                                (de ? 'Erstellen und starten' : 'Create and run')}
                        </button>
                    </div>
                </form>
            </dialog>, document.body);
    }

    async activeBlinkMachine (family) {
        const runtime = this.props.vm?.runtime;
        const board = runtime?.circuitBoard;
        const parts = board?.getParts?.() || [];
        const previous = window.__bwPendingMedia?.detail?.asmBlink;
        const previousMachine = blinkMachines.find(machine => machine.id === previous?.id);
        if (previousMachine && (family === 'any' || previousMachine.family === family) &&
            (!previous.board || (previous.board === board &&
                (!previous.led || parts.some(part => part.id === previous.led))))) {
            return {machine: previousMachine, board: previous.board, config: previous.config, led: previous.led};
        }
        const model = runtime?.circuitModel;
        if (!model) return null;
        if ((family === 'any' || family === '8051') && parts.some(part => part.id === 'LED_led1')) {
            const device = (runtime.stc?.device || this._asmDevice()).toLowerCase();
            const machine = blinkMachines.find(item => item.family === '8051' && item.device === device);
            const wired = board.getNets().some(net => net.terminals.some(end =>
                end.part === 'LED_led1' && end.terminal === 'cathode') &&
                net.terminals.some(end => String(end.terminal).toLowerCase() === 'p1.0'));
            if (machine && wired) return {machine, board, led: 'LED_led1'};
        }
        if ((family === 'any' || family === '6502') && parts.some(part => part.kind === 'w65c02')) {
            const config = await this.blinkCircuitConfig('6502', model);
            if (config) return {machine: blinkMachines.find(machine => machine.id === '6502-wired'),
                board, config};
        }
        if ((family === 'any' || family === 'z80') && parts.some(part => part.kind === 'z80')) {
            const config = await this.blinkCircuitConfig('z80', model);
            if (config && parts.some(part => part.id === 'led0')) {
                return {machine: blinkMachines.find(machine => machine.id === 'z80-wired'), board, config, led: 'led0'};
            }
        }
        return null;
    }

    captureWiredCodeCircuit (kind) {
        const runtime = this.props.vm?.runtime;
        const board = runtime?.circuitBoard;
        const model = runtime?.circuitModel;
        if (!model || !board || (kind && !board.getParts?.().some(part => part.kind === kind))) return null;
        const parts = board.parts;
        const nets = board.getNets?.();
        const isCurrent = () => runtime === this.props.vm?.runtime && runtime.circuitBoard === board &&
            runtime.circuitModel === model && board.parts === parts && board.getNets?.() === nets;
        return {board, model, isCurrent, check: (expectedBoard = board) => {
            if (board === expectedBoard && isCurrent()) return;
            throw new Error(pickLocale(this.props.locale) === 'de' ?
                'Die Schaltung hat sich geändert. Starte das Programm erneut.' :
                'The circuit changed. Run the program again.');
        }};
    }

    async wired6502FirmwareRoute (circuit = this.captureWiredCodeCircuit('w65c02')) {
        if (!circuit) return null;
        circuit.check();
        const config = await this.blinkCircuitConfig('6502', circuit.model);
        circuit.check();
        return config ? {machineConfig6502: config, wired6502Board: circuit.board, wiredCircuitCurrent: circuit.isCurrent} : null;
    }

    async blinkCircuitConfig (family, model) {
        const {extractMachine} = await import('bw-circuit-ui/model/machine-extract.js');
        if (family === '6502') {
            const {extract6502Machine} = await import('bw-board/m6502-extract.js');
            const result = extractMachine(model, {extract6502Machine});
            const resetVector = result.regions?.some(region => region.kind === 'rom' &&
                region.start === 0x8000 && region.end === 0xffff);
            if (result.ok && resetVector && result.chips.some(chip => chip.kind === 'via' && chip.at === 0x6000)) {
                return {clockHz: 1000000, regions: result.regions, chips: result.chips};
            }
        } else {
            const {extractZ80Machine} = await import('bw-board/z80-extract.js');
            const result = extractMachine(model, {extractZ80Machine});
            if (result.ok && result.ports?.some(port => port.kind === 'latch' && port.at === 0)) {
                return {clockHz: 7372800, regions: result.regions, ports: result.ports};
            }
        }
        return null;
    }

    async assembleAndRun (chosenMachine) {
        if (this.state.busy || this.state.blinkChoice) return;
        if (this.state.libraryProgram?.language === 'asm') return this.runLibraryProgram();
        const originalSource = this.state.buffers.asm;
        const family = blinkFamily(originalSource || '');
        const selection = this._asmBlinkSelection;
        const deviceBeforeRun = this.codeDevice();
        if (!chosenMachine && selection && selection.source === originalSource &&
            selection.machine.device === deviceBeforeRun && selection.board === this.props.vm?.runtime?.circuitBoard) {
            chosenMachine = selection.machine;
        }
        this._asmBlinkSelection = null;
        let active = null;
        if (family === 'any' && !chosenMachine) {
            this.chooseBlinkMachine(family, originalSource);
            return;
        }
        const build = this.beginCodeBuild(() => this.state.buffers.asm);
        if (!build) return;
        const vm = this.props?.vm;
        const clickedCircuit = family ? this.captureWiredCodeCircuit() : null;
        const checkDrawing = family ? this.captureBlinkCircuitDrawing() : null;
        const checkClickedCircuit = starter => {
            clickedCircuit?.check();
            checkDrawing?.(starter);
        };
        if (family && !chosenMachine) {
            this.setState({busy: true});
            try {
                active = await this.activeBlinkMachine(family);
                checkClickedCircuit();
            } catch (error) {
                if (build.finish()) this.setState({busy: false, status: this.L.stError(error.message)});
                return;
            }
            if (!build.current()) { build.finish(); return; }
            if (!active) {
                this.setState({busy: false});
                const device = this.codeDevice();
                const target = device && asmTargetForDevice(device);
                const choices = blinkChoices(family);
                chosenMachine = choices.find(machine => machine.device === device) ||
                    choices.find(machine => machine.device === target);
                // Confirm only when a matching physical example would replace another circuit.
                if (!chosenMachine || (chosenMachine.circuit && this.props.vm?.runtime?.circuitBoard?.getParts?.().length)) {
                    build.finish();
                    this.chooseBlinkMachine(family, originalSource);
                    return;
                }
            }
        }
        const machine = chosenMachine || active?.machine;
        const source = family === 'any' && machine ? blinkSource(machine.family) : blinkProgramSource(originalSource || '', family);
        if (!source || !source.trim()) {
            build.finish();
            this.setState({busy: false, status: this.L.asmWriteFirst});
            return;
        }
        const device = machine?.device || this._asmDevice();
        const target = asmTargetForDevice(device);
        const wired6502Circuit = !machine && target === 'eater6502' ? this.captureWiredCodeCircuit('w65c02') : null;
        const route = asmRouteFor(device);
        const routeName = route === 'local' ? this.L.asmRouteLocal : this.L.asmRouteHosted;
        if (route === 'hosted' && !remoteToolchainsAllowed()) {
            build.finish();
            this.setState({busy: false, status: this.L.asmTransportError(routeName,
                pickLocale(this.props.locale) === 'de' ? 'Gehosteter Assembler ist deaktiviert.' : 'Hosted assembly is disabled.')});
            return;
        }
        this.setState({busy: true, status: this.L.asmAssembling(routeName)});
        let out;
        try {
            out = await requestAssembly({source, device, dialect: !machine && target === 'i8086' ? this.state.asmDialect : 'auto', signal: build.signal});
        } catch (e) {
            if (!build.finish()) return;
            // 'source' is the user's program and the message names the line;
            // 'transport' is the network or a missing module and is not
            // something they can fix by editing. Conflating the two sent
            // people hunting for a syntax error in a working program.
            this.setState({busy: false, status: e.reason === 'source'
                ? this.L.asmSourceError(routeName, e.message)
                : this.L.asmTransportError(routeName, e.message)});
            return;
        }
        // Every give the local assembler made (an expanded 80186 shift, a
        // synthesised segment override) is recorded rather than silent, so a
        // program that assembled DIFFERENTLY from what was written says so.
        if (!build.current()) { build.finish(); return; }
        if (this.state.lang !== 'asm' || (!machine && this._asmDevice() !== device)) {
            build.finish();
            this.setState({busy: false});
            return;
        }
        const warn = (out.dialect ? this.L.asmDialectUsed(out.dialect) : '') +
            (out.warnings.length ? this.L.asmWarnings(out.warnings) : '');
        if (isSpectrumAssemblyTarget(device)) {
            try {
                const {config, fetcher} = spectrumAssemblyMedia(device, out);
                setCircuitView({fullWidth: false, dock: 'controller'});
                await runMachineConfig(config, {fetcher, isCurrent: build.current, signal: build.signal,
                    codeRoute: this._codeRunRoute, awaitBoot: true});
                if (build.finish()) this.setState({busy: false, status: warn});
            } catch (error) {
                if (build.finish()) this.setState({busy: false, status: this.L.stError(error.message)});
            }
            return;
        }
        const bench = asmBenchLabel(out.target);
        let asmBlink = null;
        let blinkCircuit;
        if (machine) {
            try {
                checkClickedCircuit();
                const board = active?.board || (machine.circuit
                    ? await this.prepareBlinkCircuit(machine, build.current, checkClickedCircuit, build.signal) : null);
                if (!build.current()) { build.finish(); return; }
                blinkCircuit = active?.board ? clickedCircuit : board && this.captureWiredCodeCircuit();
                blinkCircuit?.check(board);
                const needsMap = machine.family === '6502' || machine.family === 'z80';
                const config = active?.config || (board && needsMap
                    ? await this.blinkCircuitConfig(machine.family, this.props.vm.runtime.circuitModel) : null);
                if (!build.current()) { build.finish(); return; }
                blinkCircuit?.check(board);
                if (board && needsMap && !config) throw new Error('The example circuit does not have the required output port');
                asmBlink = {id: machine.id, device, label: machine.label.split(' · ')[1],
                    led: active ? active.led : machine.led, board, config};
            } catch (error) {
                if (build.finish()) this.setState({busy: false, status: this.L.stError(error.message)});
                return;
            }
        }
        let wired6502;
        if (!asmBlink && out.target === 'eater6502') {
            try {
                wired6502 = await this.wired6502FirmwareRoute(wired6502Circuit);
            } catch (error) {
                if (build.finish()) this.setState({busy: false, status: this.L.stError(error.message)});
                return;
            }
        }
        if (!build.finish()) return;
        if (machine && (source !== originalSource || this._asmDevice() !== device)) {
            await new Promise(resolve => this.setState(state => ({
                buffers: {...state.buffers, asm: source}, asmRunDevice: device
            }), resolve));
            if (this._unmounted || this._codeBuild || this.props?.vm !== vm || this.state.lang !== 'asm' ||
                this.state.buffers.asm !== source || this._asmDevice() !== device) return;
            try {
                blinkCircuit?.check();
            } catch (error) {
                this.setState({busy: false, status: this.L.stError(error.message)});
                return;
            }
        }
        if (machine?.family === '8051') {
            this.deliverAssembly({format: 'firmware', kind: 'emulator',
                firmware: {name: 'blink0.ihx', bytes: out.bytes, device, blinkOutputOnly: true}}, asmBlink,
            this.L.asmBlinkRunning(blinkMachineLabel(machine, this.props.locale), routeName));
            return;
        }
        if (bench) {
            // HARDWARE THE SOURCE ASKS FOR. A pseudocode program declares its
            // pins and the build returns the chips they need; an assembly
            // program has no declarations, so the EXAMPLE carries them. That
            // is how a program driving an NE2000's registers gets an NE2000
            // to drive -- without putting one on every learner's board.
            const chips = this.asmChipsForSource(this.state.buffers.asm);
            // A RISC-V build carries a loadable {entry, segments} image rather
            // than a flat `rom`; both travel on the same event, and debug-panel
            // routes by `format`.
            const detail = {rom: out.bytes, image: out.image || null,
                listing: out.listing, target: out.target,
                slotId: out.slotId, profile: out.profile, format: out.format,
                ...wired6502,
                ...(out.target === 'i8086' ? {i8086Assembly: true} : {}),
                ...(chips.length ? {chips} : {})};
            if (blinkCircuit && ['eater6502', 'z80'].includes(out.target)) {
                const {board, config} = asmBlink;
                Object.assign(detail, out.target === 'z80' ?
                    {wiredZ80Board: board, machineConfigZ80: config} :
                    {wired6502Board: board, machineConfig6502: config});
                detail.wiredCircuitCurrent = blinkCircuit.isCurrent;
            }
            const builtLen = out.bytes ? out.bytes.length
                : (out.image ? out.image.segments.reduce((n, s) => n + s.bytes.length, 0) : 0);
            this.deliverAssembly(detail, asmBlink, machine ? this.L.asmBlinkRunning(blinkMachineLabel(machine, this.props.locale), routeName) + warn :
                this.L.asmBuiltBench(builtLen, routeName, bench) + warn);
        } else if (stcRunFor(out.target)) {
            let detail;
            try {
                detail = stcAssemblyFirmware(out, (this.currentStc() || {}).clock);
            } catch (e) {
                this.setState({busy: false, status: this.L.asmTransportError(routeName, e.message)});
                return;
            }
            this.deliverAssembly(detail, null, this.L.asmBuiltArm(out.bytes.length, routeName, out.target) + warn);
        } else if (out.target === 'atmega328p') {
            try {
                this.deliverAssembly(asmAvrFirmware(out), null,
                    this.L.asmBuiltBench(out.bytes.length, routeName, 'AVR8js') + warn);
            } catch (error) {
                this.setState({busy: false, status: this.L.asmTransportError(routeName, error.message)});
            }
        } else if (armRunFor(out.target)) {
            // N4: the hosted ARM chain returns Intel HEX; the STM32F030 light
            // tier and rp2040js take a flash/SRAM image. Same firmware hand-off
            // a compiled sketch takes, on the device's own engine.
            const run = armRunFor(out.target);
            let image;
            try {
                image = imageFromIntelHex(new TextDecoder().decode(out.bytes), run.origin);
            } catch (e) {
                this.setState({busy: false, status: this.L.asmTransportError(routeName, e.message)});
                return;
            }
            const detail = {format: 'firmware', kind: run.kind, target: out.target,
                firmware: {name: 'program.hex', bytes: image, text: null, fCpu: null},
                rom: null, image: null, listing: null, codeRoute: this._codeRunRoute};
            try { localStorage.setItem('bw-right-pane-hidden', '0'); } catch { /* private mode */ }
            window.dispatchEvent(new CustomEvent('bw-settings-change', {
                detail: {key: 'bw-right-pane-hidden', value: '0'}
            }));
            window.__bwPendingMedia = {type: 'asm', detail};
            window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
            this.setState({busy: false,
                status: this.L.asmBuiltArm(out.bytes.length, routeName, out.target) + warn});
        } else {
            this.setState({busy: false,
                status: this.L.asmBuiltOnly(out.bytes.length, routeName, target) + warn});
        }
    }

    captureBlinkCircuitDrawing () {
        const drawing = () => {
            const runtime = this.props.vm?.runtime;
            const model = runtime?.circuitModel;
            return {model, board: runtime?.circuitBoard, data: JSON.stringify(model?.toJSON?.())};
        };
        const original = drawing();
        return starter => {
            const current = drawing();
            if (!original.model && starter && starter === current.model) return;
            if (original.board !== current.board || original.data !== current.data) {
                throw new Error(pickLocale(this.props.locale) === 'de' ?
                    'Die Schaltung hat sich geändert. Starte das Programm erneut.' :
                    'The circuit changed. Run the program again.');
            }
        };
    }

    async prepareBlinkCircuit (machine, isCurrent, checkCircuit, signal) {
        const beforeInstall = checkCircuit || this.captureBlinkCircuitDrawing();
        const response = await fetch(new URL(`examples/${machine.circuit}`, document.baseURI), {signal});
        if (!response.ok) throw new Error(`Circuit HTTP ${response.status}`);
        const data = await response.json();
        if (!isCurrent()) return null;
        beforeInstall();
        if (machine.family === '8051') {
            data.parts = data.parts.map(part => part.kind === 'mcu' ?
                {...part, params: {...part.params, chip: machine.device}} : part);
        }
        // Keep the request live through the Designer's asynchronous install.
        // On Stop, revoke authority before a delayed acknowledgement arrives.
        return new Promise((resolve, reject) => {
            let settled = false;
            const owns = () => !settled && !signal?.aborted && isCurrent();
            const finish = (error, board) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                signal?.removeEventListener('abort', abort);
                if (error) reject(error);
                else resolve(board);
            };
            const abort = () => finish(null, null);
            const timer = setTimeout(() => finish(new Error('The Circuit editor did not finish loading the Blink circuit.')), 15000);
            signal?.addEventListener('abort', abort, {once: true});
            if (!owns()) { abort(); return; }
            const detail = {data: {...data, fileOnly: true}, asmBlinkReady: {
                resolve: board => finish(null, board), reject: error => finish(error), isCurrent: owns, beforeInstall
            }};
            if (window.dispatchEvent(new CustomEvent('bw-load-circuit-data', {detail, cancelable: true}))) {
                finish(new Error('The Circuit editor is unavailable'));
            }
        });
    }

    deliverAssembly (detail, blink, status) {
        if (this.state.activeStcFirmware) this.setState({activeStcFirmware: null});
        detail.codeRoute = this._codeRunRoute;
        try {
            const dock = localStorage.getItem('bw-debug-dock');
            if (detail.wired6502Board && localStorage.getItem('bw-stage-circuit') === '1' &&
                (dock === 'off' || dock === 'top')) {
                detail.keepCircuitView = true;
            }
            localStorage.setItem('bw-right-pane-hidden', '0');
        } catch { /* private mode */ }
        window.dispatchEvent(new CustomEvent('bw-settings-change', {
            detail: {key: 'bw-right-pane-hidden', value: '0'}
        }));
        if (blink) {
            detail.asmBlink = blink;
            let cancelled = false;
            const timeout = setTimeout(() => detail.bootCompletion.reject(new Error('The machine did not start')), 30000);
            const finish = patch => {
                clearTimeout(timeout);
                if (this._asmBlinkBoot !== detail) return;
                this._asmBlinkBoot = null;
                if (!this._unmounted && this._codeRunRoute === detail.codeRoute) this.setState({busy: false, ...patch});
            };
            const cancel = patch => {
                if (this._asmBlinkBoot !== detail) return;
                cancelled = true;
                if (window.__bwPendingMedia?.detail === detail) delete window.__bwPendingMedia;
                finish(patch);
            };
            detail.bootCompletion = {
                isCurrent: () => !cancelled,
                resolve: () => finish(window.__bwPendingMedia?.detail === detail ? {status} : {}),
                reject: error => cancel({status: this.L.stError(error.message)}),
                cancel: () => cancel({})
            };
            this._asmBlinkBoot = detail;
        }
        window.__bwPendingMedia = {type: 'asm', detail};
        window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
        if (!blink) this.setState({busy: false, status});
    }

    /**
     * ▶ Run on 8086 — the OFFLINE path from blocks to a running machine.
     *
     * Every other device on this tab reaches silicon as C through the hosted
     * compiler: `generateC(project)` and a POST to stc-compiler. There is no
     * 8086 back end behind that URL and there is not going to be one, so
     * this button takes the other road: `lib/bw-asm/pseudocode-8086.js`
     * lowers the blocks to 8086 assembly, `requestAssembly` assembles them
     * in this browser (the same local route `assembleAndRun` uses, argued
     * for in `lib/bw-asm/assemble-route.js`), and the image travels the
     * SAME `bw-asm-rom-ready` → circuit-tab → debug-panel path a hand-written
     * assembly program does. No network is touched at any point, which is
     * the whole claim.
     *
     * THE SOURCE IS PASSED AS WELL AS THE PROJECT, and that is not
     * belt-and-braces. `SB3Creator.parse()` silently DROPS a hardware
     * statement on a DEVICE it does not recognise, so a program with PIN
     * declarations arrives here as an empty script. The back end refuses it
     * by reading the text — see `emitI8086Asm`.
     *
     * A REFUSAL IS DIFFERENT FROM A FAILURE, and the status line says which.
     * `Pseudocode8086Error` means this program uses something the back end
     * does not lower, and the message names the block and lists what does
     * work; anything else is the assembler or a broken module.
     *
     * The generated assembly is left in the ASM tab. A learner who wants to
     * know what their blocks became can go and read it, which is most of the
     * point of having a machine this small.
     */
    async runPseudocodeOn8086 () {
        const src = this.state.buffers.pseudocode || '';
        const editorBuffers = this.state.buffers;
        const sourceDocument = this.codeDocumentSnapshot();
        if (!src.trim()) {
            this.setState({status: this.L.run8086Empty});
            return;
        }
        const build = this.beginCodeBuild(() => this.state.buffers.pseudocode || '');
        if (!build) return;
        this.setState({busy: true, status: this.L.run8086Building, output: null});
        let out;
        let blocks = 0;
        try {
            const SB3Creator = (await this.lib()).default;
            if (!build.current()) { build.finish(); return; }
            const creator = new SB3Creator();
            creator.parse(src);
            const stage = (creator.project.targets || []).find(t => t.isStage);
            blocks = stage ? Object.keys(stage.blocks || {}).length : 0;
            const mod = await import(
                /* webpackChunkName: "bw-pc8086" */ '../../lib/bw-asm/pseudocode-8086.js');
            if (!build.current()) { build.finish(); return; }
            out = await mod.buildPseudocode8086(
                {project: creator.project, source: src, parseWarnings: creator.warnings});
        } catch (e) {
            if (!build.finish()) return;
            this.setState({busy: false, status: e && e.name === 'Pseudocode8086Error'
                ? this.L.run8086Refused(e.message)
                : this.L.run8086Failed(e && e.message ? e.message : String(e))});
            return;
        }
        if (!build.finish()) return;
        // `chips` carries hardware requested by the program's declarations.
        const detail = {rom: out.bytes, listing: null, target: out.target,
            slotId: out.slotId, profile: out.profile, format: out.format,
            chips: out.chips, codeRoute: this._codeRunRoute};
        try { localStorage.setItem('bw-right-pane-hidden', '0'); } catch { /* private mode */ }
        window.dispatchEvent(new CustomEvent('bw-settings-change', {
            detail: {key: 'bw-right-pane-hidden', value: '0'}
        }));
        window.__bwPendingMedia = {type: 'asm', detail};
        window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
        const warn = out.warnings.length ? this.L.asmWarnings(out.warnings) : '';
        this.setState(st => ({
            busy: false,
            ...this.codeProjectionState(st, sourceDocument, editorBuffers, 'asm', out.asm),
            status: this.L.run8086Built(out.bytes.length, blocks) + warn
        }));
    }

    /**
     * Export the 8086 program beside ▶ Run: the assembled `.COM` (the
     * assembler's exact org-100h bytes) or a bootable 1.44M floppy `.img` that
     * boots the .COM on real PC/XT hardware or another emulator. silicon:
     * export only — not a flash transport (N10).
     */
    async exportI8086 (kind) {
        const src = this.state.buffers.pseudocode || '';
        if (!src.trim()) { this.setState({status: this.L.run8086Empty}); return; }
        const build = this.beginCodeBuild(() => this.state.buffers.pseudocode || '');
        if (!build) return;
        this.setState({busy: true, status: ''});
        try {
            const SB3Creator = (await this.lib()).default;
            if (!build.current()) { build.finish(); return; }
            const creator = new SB3Creator();
            creator.parse(src);
            const mod = await import(
                /* webpackChunkName: "bw-pc8086" */ '../../lib/bw-asm/pseudocode-8086.js');
            if (!build.current()) { build.finish(); return; }
            const out = await mod.buildPseudocode8086(
                {project: creator.project, source: src, parseWarnings: creator.warnings});
            if (!build.current()) { build.finish(); return; }
            const {comFilename, imgFilename, buildFloppyImage} = await import(
                /* webpackChunkName: "bw-pc8086" */ '../../lib/bw-asm/i8086-floppy.js');
            if (!build.current()) { build.finish(); return; }
            const name = this._programName();
            const image = kind === 'img';
            const bytes = image ? buildFloppyImage(out.bytes) : out.bytes;
            await this._download(image ? imgFilename(name) : comFilename(name), bytes, 'application/octet-stream',
                {isCurrent: build.current});
            if (build.finish()) this.setState({busy: false, status: image ?
                this.L.export8086ImgDone(bytes.length) : this.L.export8086ComDone(bytes.length)});
        } catch (e) {
            if (!build.finish()) return;
            this.setState({busy: false, status: e && e.name === 'Pseudocode8086Error'
                ? this.L.run8086Refused(e.message)
                : this.L.run8086Failed(e && e.message ? e.message : String(e))});
        }
    }

    /** The download basename: the project title if we have one, else 'program'. */
    _programName () {
        const t = (this.props && this.props.projectTitle) || '';
        return String(t).trim() || 'program';
    }

    /** The identity a source map is bound to: language plus exact text. */
    codeSourceDebugIdentity (text = this.activeCode(), lang = 'c') {
        if (this._sourceDebugIdentity?.text !== text) {
            this._sourceDebugIdentity = {text, digest: sourceDigest(text)};
        }
        return {id: `${lang}-source:${this._sourceDebugIdentity.digest}`, digest: this._sourceDebugIdentity.digest};
    }

    /**
     * Python the user typed for the micro:bit simulator: the Python tab on a
     * micro:bit, or a document authored in MicroPython. The MicroPython view
     * generated from blocks is not typed text.
     */
    typedMicrobitPython () {
        if (!usesMicrobitPythonSimulator(this.codeDevice())) return false;
        return this.state.lang === 'python' ||
            (this.state.lang === 'micropython' && this.state.codeDocument?.lang === 'micropython');
    }

    /** Languages whose editor can show a running image's source map here. */
    codeSourceDebugLanguage () {
        if (this.state.lang === 'c') return 'c';
        if (this.typedMicrobitPython()) return this.state.lang;
        // ACK source programs on the in-app EM routes stop on their own lines (em_int).
        if (isAckSourceLanguage(this.state.lang) && !this.state.lang.startsWith('ack-em') && !this.codeDevice()) {
            return this.state.lang;
        }
        if (this.state.lang === 'basic' && !this.codeDevice() &&
            ['em22', 'em44'].includes(this.selectedBasicProfile()?.ackTarget)) return 'basic';
        // Cowgol's EM22/EM44 profiles stop on its lines (cowfe -g, em_int).
        if (this.state.lang === 'cowgol' && !this.codeDevice()) return 'cowgol';
        return this.state.lang === 'basic' && this.codeDevice() === 'stc89c52rc' ? 'basic' : null;
    }

    /**
     * Attach the compiler's map for THIS image and the editor's current
     * breakpoints, so they are bound before the first instruction runs. A
     * listing that cannot be read leaves the image runnable and unmapped:
     * instruction stepping still works, source lines are not invented.
     */
    withSourceDebugInfo (detail, listing, source, {authoredFile = 'main.c', lang = 'c', statementStride = 0} = {}) {
        if (!listing || listing.format !== 'sdcc') return detail;
        try {
            const debugInfo = sdccSourceDebugInfo(listing, {source: this.codeSourceDebugIdentity(source, lang),
                imageText: detail.firmware.text, authoredFile, statementStride});
            return {...detail, firmware: {...detail.firmware, debugInfo,
                sourceBreakpoints: [...this.state.ideBreakpoints], sourceVariables: sdccDataSymbols(listing.asm),
                // Locals are named in the authored C; lowered BASIC's are the generator's.
                sourceLocals: lang === 'c' ? sdccLocalSymbols(listing.asm, {source}) : []}};
        } catch (error) {
            console.warn('No source map for this 8051 image:', error.message);
            return detail;
        }
    }

    async installLocalCompilerRouting () {
        const {installWasmCompilerIntercept} = await import(
            /* webpackChunkName: "sdcc-wasm" */ '../../lib/sdcc-wasm/intercept.js');
        installWasmCompilerIntercept();
    }

    directCExecutionTarget () {
        const route = directCProfile(this.codeDevice(), remoteToolchainsAllowed());
        return route?.kind === 'stage' ? {...route, label: this.L.noChips} : route;
    }

    async runDirectC () {
        if (this.state.lang !== 'c' || this.state.busy || this.state.running) return;
        const route = this.directCExecutionTarget();
        const device = this.codeDevice();
        const source = this.activeCode();
        if (!route || !source.trim()) return;
        const german = pickLocale(this.props.locale) === 'de';
        if (route.kind === 'stage') {
            try {
                const applied = await this.compile({strict: true, scratchExample: true});
                if (applied?.isCurrent() && !applied.stc?.device) {
                    this.props.vm.start();
                    this.props.vm.greenFlag({scratchStage: true});
                }
            } catch (error) {
                this.setState({status: this.L.stError(error.message)});
            }
            return;
        }

        const build = this.beginCodeCBuild(undefined, {allowLanguageSwitch: true});
        if (!build) return;
        this.setState({busy: true, output: null, status: german ? 'C wird kompiliert…' : 'Compiling C…'});
        let detail;
        try {
            const circuit = route.target === 'eater6502' ? this.captureWiredCodeCircuit('w65c02') : null;
            // The generated ESP8266 scheduler intentionally falls through
            // between states. The hosted ESP compiler promotes this to an error.
            const options = route.target === 'esp8266' && source.includes('@bw device esp8266') ?
                {options: ['-Wno-error=implicit-fallthrough']} : {};
            // The 8051 route asks for the relocated listing WITH the image, so
            // the source map describes exactly the bytes the Debugger loads.
            if (route.kind === 'emulator') {
                options.disassemble = true;
                // The in-page SDCC route answers this request only through the
                // compiler intercept, which the Debugger used to install only for
                // block builds. It still applies the user's toolchain setting per
                // request, so installing it here sends nothing new anywhere.
                await this.installLocalCompilerRouting();
            }
            // The Pico's SRAM image comes with GCC's line table when the service
            // offers one (stc-compiler `lines`); an older service ignores the key.
            if (route.target === 'rp2040' || route.target === 'eater6502') options.lines = true;
            const built = await this.hostedCompileC(source, route.target, route.format, 'c', options, build.signal);
            if (!build.current()) { build.finish(); return; }
            const bytes = Uint8Array.from(atob(built.base64), character => character.charCodeAt(0));
            if (!bytes.length) throw new Error(german ? 'Der Compiler hat kein Programm geliefert.' :
                'The compiler returned an empty program.');
            const wired6502 = circuit ? await this.wired6502FirmwareRoute(circuit) : null;
            detail = route.kind === 'emulator' ?
                this.withSourceDebugInfo(stcAssemblyFirmware({target: route.target, bytes},
                    built.f_cpu || this.currentStc()?.clock), built.listing, source) :
                route.kind === 'rom' ? {rom: bytes, target: route.target, slotId: 'rom', format: 'rom', ...wired6502} :
                    {format: 'firmware', kind: route.kind, target: route.target,
                        firmware: {name: built.filename || 'program.bin', bytes, device,
                            ...(route.kind === 'esp8266' && {focusController: true})}};
            if (route.target === 'rp2040' && typeof built.lines?.decodedLine === 'string') {
                try {
                    const [{lineSitesFromDecodedLines}, {rp2040SramImageText}] = await Promise.all([
                        import('../../lib/dwarf-line-sites.js'), import('../../lib/bw-debug/rp2040-source-machine.js')]);
                    const file = built.lines.file || 'main.c';
                    const sites = lineSitesFromDecodedLines(built.lines.decodedLine, {file,
                        segments: [{addr: 0x20000000, data: bytes}]});
                    detail.firmware.debugInfo = firmwareLineDebugInfo(sites, {source: this.codeSourceDebugIdentity(source, 'c'),
                        imageText: rp2040SramImageText(bytes), authoredFile: file, architecture: 'thumb',
                        producer: 'gcc-dwarf', imageFormat: 'rp2040-sram'});
                    detail.firmware.sourceBreakpoints = [...this.state.ideBreakpoints];
                } catch (error) {
                    console.warn('No source map for this Pico image:', error.message);
                }
            }
            // The same ROM runs on the virtual Eater machine or a wired 65C02
            // circuit; the debugger binds the map on either.
            if (route.target === 'eater6502' && built.lines?.format === 'cc65-dbg' &&
                typeof built.lines.dbg === 'string') {
                try {
                    const [{lineSitesFromCc65Dbg}, {m6502RomImageText}] = await Promise.all([
                        import('../../lib/cc65-dbg-sites.js'), import('../../lib/bw-debug/m6502-source-machine.js')]);
                    const origin = Number.isInteger(built.origin) ? built.origin : 0x8000;
                    const file = built.lines.file || 'main.c';
                    const sites = lineSitesFromCc65Dbg(built.lines.dbg, {file, imageStart: origin,
                        imageEnd: origin + bytes.length});
                    detail.debugInfo = firmwareLineDebugInfo(sites, {source: this.codeSourceDebugIdentity(source, 'c'),
                        imageText: m6502RomImageText(bytes, origin), authoredFile: file, architecture: '6502',
                        producer: 'cc65-dbg', imageFormat: 'm6502-rom'});
                    detail.sourceBreakpoints = [...(this.state.ideBreakpoints || [])];
                } catch (error) {
                    console.warn('No source map for this 6502 image:', error.message);
                }
            }
            circuit?.check();
        } catch (error) {
            if (build.finish()) this.setState({busy: false, status: this.L.stError(error.message), output: error.log || null});
            return;
        }
        if (!build.finish()) return;
        this.leaveCardiac();
        if (detail.wired6502Board) setCircuitView({fullWidth: true, dock: 'off'});
        else showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
            window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
        this.deliverAssembly(detail, null, german ? `C für ${route.label} erstellt.` : `Built C for ${route.label}.`);
    }

    /**
     * ▶ Run C on 8086 — the C tab's offline route, and the last cell of the
     * 8086 column to close.
     *
     * EVERY OTHER DEVICE COMPILES C BY POSTING IT. `flashToBoard` and the
     * listing view both send the buffer to `stc-compiler /compile`, and for
     * the 8051 `sdcc-wasm/intercept.js` quietly answers that POST locally.
     * Neither works here: that service has no 8086 C back end and is not
     * getting one (ROADMAP §3.8.2b, door 1 is unbuilt), so the choice was a
     * local compiler or no C on this device at all.
     *
     * SmallerC (BSD-2, compiled to WASM) emits NASM `bits 16`;
     * `bw-board/i8086-asm.js` grew a NASM front end; `requestCBuild` is the
     * one place that decides those two are what an `i8086` C build means. The
     * image then travels the SAME `bw-asm-rom-ready` → circuit-tab →
     * debug-panel path that ▶ Assemble & Run and ▶ Run on 8086 use. Nothing
     * is fetched at any point.
     *
     * THE TWO STAGES BOTH NAME WHAT THEY REFUSE, and the status line carries
     * that verbatim rather than replacing it with "compilation failed":
     * smlrc says `Error in "main.c" (1:21) Unexpected token long`, the
     * assembler says `EXTERN "___fixsfsi" cannot be resolved`. Those are the
     * two edges this pipeline actually has (measured in
     * `test/smallerc-to-i8086-asm.test.mjs`) and a learner who meets one
     * should be told which stage met it.
     *
     * The generated assembly is left in the ASM tab, as ▶ Run on 8086 leaves
     * its own — a learner who wants to see what their C became can go and
     * read it.
     */
    async runCOn8086 () {
        const source = this.state.buffers.c || '';
        const editorBuffers = this.state.buffers;
        const sourceDocument = this.codeDocumentSnapshot();
        if (!source.trim()) {
            this.setState({status: this.L.runC8086Empty});
            return;
        }
        const build = this.beginCodeCBuild();
        if (!build) return;
        const device = this.currentDevice();
        const routeName = cRouteFor(device) === 'local'
            ? this.L.runC8086Route : this.L.asmRouteHosted;
        this.setState({busy: true, status: this.L.runC8086Building, output: null});
        let out;
        try {
            // NO SEAMS. `requestCBuild` defaults to the compiler and the
            // assembler the tests drive; an override here would be a second
            // local path that no gate runs, which is this repo's named
            // recurring defect.
            out = await requestCBuild({source, device});
        } catch (e) {
            if (!build.finish()) return;
            this.setState({busy: false, status: e.reason === 'source'
                ? this.L.runC8086Refused(routeName, e.message)
                : this.L.runC8086Failed(routeName, e.message)});
            return;
        }
        if (!build.finish()) return;
        const detail = {rom: out.bytes, listing: null, target: out.target,
            slotId: out.slotId, profile: out.profile, format: out.format, codeRoute: this._codeRunRoute};
        try { localStorage.setItem('bw-right-pane-hidden', '0'); } catch { /* private mode */ }
        window.dispatchEvent(new CustomEvent('bw-settings-change', {
            detail: {key: 'bw-right-pane-hidden', value: '0'}
        }));
        window.__bwPendingMedia = {type: 'asm', detail};
        window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
        const warn = out.warnings.length ? this.L.asmWarnings(out.warnings) : '';
        this.setState(st => ({
            busy: false,
            ...this.codeProjectionState(st, sourceDocument, editorBuffers, 'asm', out.asm),
            status: this.L.runC8086Built(out.bytes.length, routeName) + warn
        }));
    }

    // Both RISC-V C compilers produce the same loadable image as ASM.
    // fe's own interpreter on RISC-V: one generated C file (bw-lang/fe-target-c.js)
    // on the hosted full-C route, booted like any RISC-V C program.
    runFeOnRiscv () {
        if (!this.activeCode().trim()) return;
        return this.runCOnRiscv('server', feProgramToC(this.activeCode()));
    }

    // Jim Tcl the same way (bw-lang/tcl-target-c.js); its 650 KB source is
    // fetched on demand and checked against the pinned hash, never bundled.
    runTclOnRiscv () {
        return this.runCOnRiscv('server', fetchTclProgramC);
    }

    // zForth the same way (bw-lang/forth-target-c.js).
    runForthOnRiscv () {
        if (!this.activeCode().trim()) return;
        return this.runCOnRiscv('server', forthProgramToC(this.activeCode()));
    }

    runPseudocodeOnRiscv () {
        return this.runCOnRiscv('server', async source =>
            lowerMachinePseudocode((await this.lib()).default, source, 'riscv32'));
    }

    /**
     * `debugOrBlocks`: a function is native-bench Blocks' source reader (the
     * program is generated, so it runs unmapped and keeps the Circuit view).
     * Otherwise it is the source-debug request for the editor text: authored C
     * (no `sourceOverride`) is mapped to itself; BASIC passes {debugLanguage:
     * 'basic', debugFile}, the file its #line markers name. Other generated C
     * runs unmapped. Only the hosted GCC route returns a line table.
     */
    async runCOnRiscv (forceRoute, sourceOverride, debugOrBlocks = {}) {
        const readBlocks = typeof debugOrBlocks === 'function' ? debugOrBlocks : null;
        const debug = readBlocks ? {} : debugOrBlocks || {};
        const debugLanguage = debug.debugLanguage ?? (sourceOverride === undefined && !readBlocks ? 'c' : null);
        const debugFile = debug.debugFile || null;
        const readSource = readBlocks || (sourceOverride === undefined ? () => this.state.buffers.c || '' : () => this.activeCode());
        const editorSource = readSource();
        if (!editorSource.trim()) { this.setState({status: this.L.runCRiscvEmpty}); return; }
        const build = readBlocks ? this.beginCodeBuild(readSource) : this.beginCodeCBuild(readSource);
        if (!build) return;
        // `forceRoute` (from the "try the server" hint) overrides the picker.
        const route = typeof forceRoute === 'string' ? forceRoute : this.state.riscvCRoute;
        this.setState({busy: true, status: this.L.runCRiscvBuilding, output: null,
            riscvCanRetryServer: false});
        let out;
        try {
            const source = typeof sourceOverride === 'function' ? await sourceOverride(editorSource) : sourceOverride ?? editorSource;
            if (!build.current()) { build.finish(); return; }
            // 'browser' = shecc.wasm (subset, no server); 'server' = hosted full C.
            out = await requestRiscvCBuild({source, route, hostedTarget: 'riscv32-gcc', signal: build.signal,
                lines: Boolean(debugLanguage)});
        } catch (e) {
            if (!build.finish()) return;
            // 'transport' is the missing/unreachable service (not the user's
            // fault); 'source' is a compile error naming the line. When the
            // BROWSER (subset) compiler rejects a program, the full compiler on
            // the SERVER may still accept it — offer a one-click retry instead
            // of dead-ending on a subset limitation.
            const canRetryServer = route === 'browser' && e.reason === 'source' && !!RISCV_CC_ENDPOINT;
            const status = e.reason === 'source'
                    ? this.L.runCRiscvRefused(e.message)
                    : this.L.runCRiscvUnavailable(e.message);
            if (readBlocks) this.publishBlocksRunError(status);
            this.setState({busy: false, riscvCanRetryServer: canRetryServer,
                status});
            return;
        }
        if (!build.current()) { build.finish(); return; }
        const detail = {rom: null, image: out.image, listing: null, target: 'riscv32',
            slotId: 'riscv', profile: 'riscv', format: 'riscv', codeRoute: this._codeRunRoute};
        if (debugLanguage && out.lineTable) {
            try {
                const [{lineSitesFromDecodedLines}, {riscvImageText}] = await Promise.all([
                    import('../../lib/dwarf-line-sites.js'), import('../../lib/bw-debug/riscv-source-machine.js')]);
                const file = debugFile || out.lineTable.file;
                const sites = lineSitesFromDecodedLines(out.lineTable.decodedLine, {file,
                    segments: out.image.segments.map(({addr, bytes}) => ({addr, data: bytes}))});
                detail.debugInfo = firmwareLineDebugInfo(sites, {source: this.codeSourceDebugIdentity(editorSource,
                    debugLanguage), imageText: riscvImageText(out.image), authoredFile: file, architecture: 'riscv',
                producer: 'gcc-dwarf', imageFormat: 'riscv-image'});
                detail.sourceBreakpoints = [...this.state.ideBreakpoints];
            } catch (error) {
                console.warn('No source map for this RISC-V image:', error.message);
            }
        }
        if (!build.finish()) return;
        if (readBlocks) detail.keepCircuitView = true;
        else showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
            window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
        window.__bwPendingMedia = {type: 'asm', detail};
        window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
        // Report WHAT was produced and by WHICH compiler: bytes, segment count,
        // entry, and whether it came from the browser (shecc) or the server (gcc).
        const bytes = out.image.segments.reduce((n, s) => n + s.bytes.length, 0);
        const compiler = out.route === 'local-wasm' ? 'shecc' : 'gcc';
        this.setState({busy: false, riscvCanRetryServer: false,
            status: this.L.runCRiscvBuilt(bytes, out.image.segments.length,
                out.image.entry >>> 0, compiler)});
    }

    arduboySourceMismatch (source, device) {
        return device !== 'arduboy' && isArduboySketch(source);
    }

    beginCodeCBuild (readSource = () => this.state.buffers.c || '', options) {
        if (this.state.lang === 'c' && this.arduboySourceMismatch(readSource(), this.codeDevice())) {
            this.setState({status: this.L.arduboySourceTarget, output: null});
            return null;
        }
        return this.beginCodeBuild(readSource, options);
    }

    beginCodeBuild (readSource, {running = false, allowLanguageSwitch = false} = {}) {
        if (this._codeBuild || this._unmounted) return null;
        const source = readSource();
        const controller = new AbortController();
        const request = this._codeBuild = {vm: this.props?.vm, route: this._codeRunRoute, running, controller, allowLanguageSwitch};
        const owns = () => !this._unmounted && this._codeBuild === request;
        const current = () => owns() && this.props?.vm === request.vm && this._codeRunRoute === request.route && readSource() === source;
        return {current, signal: controller.signal, finish: () => {
            if (!owns()) return false;
            const accepted = current();
            this._codeBuild = null;
            if (!accepted) this.setState({busy: false, status: '', ...(running && {running: false})});
            return accepted;
        }};
    }

    async lowerBenchBlocks (snapshot, stc, device, options) {
        const SB3Creator = (await this.lib()).default;
        const project = JSON.parse(snapshot);
        project.stc = stc;
        return lowerMachineBlockProject(new SB3Creator(), project, device, options);
    }

    /**
     * ▶ Run C on Z80 (N1) — the C tab's route onto the Z80 bench.
     *
     * The hosted service compiles `sdcc -mz80` for the bench's measured map
     * (ROM $0000-$7FFF, RAM $8000-$FFFF; stock crt0 puts `jp init` at the
     * reset vector) and returns the 32 KB ROM. It boots through the SAME
     * bw-asm-rom-ready → debug-panel path an assembled Z80 program takes, so
     * the bench, the latch LEDs and the debugger are the ones it already has.
     * Hosted, and says so: SDCC is GPL and does not ship in the page.
     */
    /**
     * The source map of a hosted SDCC build, bound to the bytes the machine
     * loads at `origin` (the bench ROM or a Spectrum's padded 16 KiB page at 0,
     * a CP/M program at 0100h), or null when the service sent no line records.
     */
    async z80SourceDebugInfo (out, rom, editorSource, lang = 'c', origin = 0) {
        if (out?.lines?.format !== 'sdcc-cdb' || typeof out.lines.cdb !== 'string') return null;
        try {
            const [{lineSitesFromSdccCdb}, {z80RomImageText}] = await Promise.all([
                import('../../lib/sdcc-cdb-sites.js'), import('../../lib/bw-debug/z80-source-machine.js')]);
            const file = out.lines.file || 'main.c';
            const sites = lineSitesFromSdccCdb(out.lines.cdb, {file, imageStart: origin, imageEnd: origin + rom.length});
            return firmwareLineDebugInfo(sites, {source: this.codeSourceDebugIdentity(editorSource, lang),
                imageText: z80RomImageText(rom, origin), authoredFile: file, architecture: 'z80',
                producer: 'sdcc-cdb', imageFormat: origin === 0x100 ? 'cpm-com' : 'z80-rom'});
        } catch (error) {
            console.warn('No source map for this Z80 image:', error.message);
            return null;
        }
    }

    async runCOnZ80 (eventOrBlocks) {
        const readBlocks = typeof eventOrBlocks === 'function' ? eventOrBlocks : null;
        const pseudocode = Boolean(readBlocks) || this.state.lang === 'pseudocode';
        const readSource = readBlocks || (pseudocode ? () => this.activeCode() : () => this.state.buffers.c || '');
        const editorSource = readSource();
        if (!editorSource.trim()) { this.setState({status: this.L.runCRiscvEmpty}); return; }
        const build = readBlocks ? this.beginCodeBuild(readSource) : this.beginCodeCBuild(readSource);
        if (!build) return;
        const device = readBlocks ? 'z80' : this.codeDevice();
        const spectrum = isSpectrumAssemblyTarget(device);
        this.setState({busy: true, status: this.L.runCZ80Building, output: null});
        let detail;
        try {
            const runtime = this.props.vm?.runtime;
            const circuit = spectrum ? null : this.captureWiredCodeCircuit('z80');
            const machineConfigZ80 = circuit ? await this.blinkCircuitConfig('z80', circuit.model) : null;
            circuit?.check();
            if (pseudocode && !machineConfigZ80) {
                throw new Error(pickLocale(this.props.locale) === 'de' ?
                    'Öffne zuerst ein Z80-Steckbrett-Beispiel mit einem Ausgangslatch an Port 0.' :
                    'Open a Z80 breadboard example with a port 0 output latch first.');
            }
            let source = editorSource;
            if (pseudocode) {
                const options = {z80Ports: machineConfigZ80.ports};
                source = readBlocks ? await this.lowerBenchBlocks(editorSource, runtime.stc, device, options) :
                    lowerMachinePseudocode((await this.lib()).default, editorSource, device, options);
            }
            if (!build.current()) { build.finish(); return; }
            // C on the bench comes with SDCC's line records when the service
            // offers them (stc-compiler `lines`); an older service ignores the key.
            const lined = !pseudocode;
            const out = await this.hostedCompileC(source, 'z80', 'bin', 'c', lined ? {lines: true} : {}, build.signal);
            if (!build.current()) { build.finish(); return; }
            circuit?.check();
            if (spectrum) {
                const bytes = Uint8Array.from(atob(out.base64), byte => byte.charCodeAt(0));
                const {config, fetcher, rom: spectrumRom} = spectrumAssemblyMedia(device, {bytes});
                const romDebugInfo = await this.z80SourceDebugInfo(out, spectrumRom, editorSource);
                if (!build.current()) { build.finish(); return; }
                setCircuitView({fullWidth: false, dock: 'controller'});
                await runMachineConfig(config, {fetcher, isCurrent: build.current, signal: build.signal,
                    codeRoute: this._codeRunRoute, awaitBoot: true,
                    ...(romDebugInfo ? {romDebugInfo, sourceBreakpoints: [...(this.state.ideBreakpoints || [])]} : {})});
                if (build.finish()) this.setState({busy: false, status: ''});
                return;
            }
            const rom = Uint8Array.from(atob(out.base64), byte => byte.charCodeAt(0));
            const wiredZ80Board = machineConfigZ80 ? circuit.board : undefined;
            detail = {rom, image: null, listing: null, target: 'z80', slotId: 'rom', profile: null, format: 'rom',
                codeRoute: this._codeRunRoute, wiredZ80Board, machineConfigZ80,
                ...(wiredZ80Board && {wiredCircuitCurrent: circuit.isCurrent}),
                keepCircuitView: pseudocode || Boolean(wiredZ80Board)};
            if (!pseudocode) {
                const debugInfo = await this.z80SourceDebugInfo(out, rom, editorSource);
                if (debugInfo) {
                    detail.debugInfo = debugInfo;
                    detail.sourceBreakpoints = [...(this.state.ideBreakpoints || [])];
                }
            }
            circuit?.check();
        } catch (e) {
            if (!build.finish()) return;
            const message = e && e.message ? e.message : String(e);
            const transport = (e && e.name === 'TypeError') || /failed to fetch|network/i.test(message);
            const status = transport ? this.L.runCZ80Unavailable(message) : this.L.runCZ80Refused(message);
            if (readBlocks) this.publishBlocksRunError(status);
            this.setState({busy: false, output: (e && e.log) || null, status});
            return;
        }
        if (!build.finish()) return;
        if (!detail.keepCircuitView) showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
            window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
        window.__bwPendingMedia = {type: 'asm', detail};
        window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
        this.setState({busy: false, status: this.L.runCZ80Built(detail.rom.length)});
    }

    /**
     * ▶ Run sketch — a hand-written Arduino sketch, compiled and running.
     *
     * The C tab on an AVR board otherwise reads its buffer back into blocks,
     * and that reader refuses what blocks cannot say: `Serial`, `String`, a
     * class, `#include <Wire.h>`. This compiles the buffer AS A SKETCH instead:
     * stc-compiler's `arduino` route builds it the way the Arduino IDE does,
     * real C++ against the Arduino core, and hands back an Intel HEX image.
     * That image boots through the debug panel's firmware path on the board's
     * own engine (avr8js for the ATmegas), where Serial output reaches the
     * serial console. Hosted, and says so: avr-gcc cannot run in the page.
     *
     * The mapping and the failure classes live in lib/bw-debug/arduino-sketch.js;
     * the compile itself is this component's ONE hosted compile, called here
     * by name so it counts as the caller it is.
     */
    async runSketchOnAvr () {
        const source = this.state.buffers.c || '';
        if (!source.trim()) { this.setState({status: this.L.runSketchEmpty}); return; }
        const device = this.currentDevice();
        const drawing = this.props.vm.runtime?.circuitModel?.toJSON();
        const wired = drawing?.parts?.some(part => part.kind === device) &&
            Boolean(drawing.wires?.length || drawing.holeWires?.length);
        const circuit = wired ? this.captureWiredCodeCircuit(device) : null;
        const build = this.beginCodeCBuild(undefined, {allowLanguageSwitch: true});
        if (!build) return;
        this.setState({busy: true, status: this.L.runSketchBuilding, output: null});
        let built;
        try {
            built = await (compiledBasicTarget(source) ? requestCompiledBasicBuild : requestSketchBuild)({
                source, device,
                compile: async (code, target, format, language, extra) =>
                    await this.hostedCompileC(code, target, format, language, extra, build.signal)
            });
            if (build.current()) circuit?.check();
        } catch (e) {
            if (!build.finish()) return;
            // A refusal is the sketch's, and the compiler's own words name
            // the line (`main.ino:12: error: ...`); a transport failure is
            // not something an edit fixes. The full log goes to the output
            // pane either way.
            this.setState({busy: false, output: (e && e.log) || null,
                status: e && e.reason === 'source'
                    ? this.L.runSketchRefused(e.message)
                    : this.L.runSketchUnavailable(e && e.message ? e.message : String(e))});
            return;
        }
        if (!build.finish()) return;
        if (built.kind === 'arduboy') {
            // The Arduboy's engine is its console: the same hand-off a picked
            // Arduboy .hex takes, screen and buttons included.
            this.runArduboyProgram(built.hex, 'sketch.hex');
            this.setState({busy: false, output: null,
                status: this.L.runSketchBuiltArduboy(built.bytes, built.libraries)});
            return;
        }
        const detail = {format: 'avr-sketch', target: built.target, kind: built.kind,
            firmware: sketchFirmware(built), rom: null, image: null, listing: null, codeRoute: this._codeRunRoute};
        if (wired) setCircuitView({fullWidth: true, dock: 'off'});
        else showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
            window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
        const mismatch = built.builtForHz && built.builtForHz !== built.clockHz
            ? this.L.runSketchClockMismatch(built.builtForHz, built.clockHz) : '';
        recordDiagnostic('code', 'sketch compiled', {machine: device, bytes: built.bytes,
            generatedPrototypes: built.prototypes.length});
        this.deliverAssembly(detail, null, this.L.runSketchBuilt(built.bytes, built.libraries, built.prototypes.length) + mismatch);
    }

    /**
     * Compile the BASIC buffer to an 8086 .COM and boot it on the DOS bench —
     * the BASIC counterpart of runCOn8086. Reached only from the 'i8086' BASIC
     * profile; the 6502/Z80 profiles keep the ROM-interpreter path in runBasic.
     * device is 'i8086' by construction (the profile is the deliberate choice to
     * target the 8086), so it does not depend on the machine selector.
     */
    async runBasicOn8086 (code) {
        const source = code != null ? code : this.activeCode();
        const editorBuffers = this.state.buffers;
        const sourceDocument = this.codeDocumentSnapshot();
        if (!source.trim()) return;
        const build = this.beginCodeBuild(() => this.activeCode(), {running: true});
        if (!build) return;
        this.setState({busy: true, running: true, status: this.L.basic8086Building,
            output: null, basicRawOutput: '', basicIsBbc: false});
        let out;
        try {
            out = await requestBasicBuild({source, device: 'i8086'});
        } catch (e) {
            if (!build.finish()) return;
            this.setState({busy: false, running: false, status: e.reason === 'source'
                ? this.L.basic8086Refused(e.message)
                : this.L.basic8086Failed(e.message)});
            return;
        }
        if (!build.finish()) return;
        const detail = {rom: out.bytes, listing: null, target: out.target,
            slotId: out.slotId, profile: out.profile, format: out.format, codeRoute: this._codeRunRoute};
        try { localStorage.setItem('bw-right-pane-hidden', '0'); } catch { /* private mode */ }
        window.dispatchEvent(new CustomEvent('bw-settings-change', {
            detail: {key: 'bw-right-pane-hidden', value: '0'}
        }));
        window.__bwPendingMedia = {type: 'asm', detail};
        window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
        const warn = out.warnings.length ? this.L.asmWarnings(out.warnings) : '';
        this.setState(st => ({
            busy: false, running: false,
            ...this.codeProjectionState(st, sourceDocument, editorBuffers, 'asm', out.asm),
            status: this.L.runC8086Built(out.bytes.length, this.L.runC8086Route) + warn
        }));
    }

    /**
     * Compile BASIC and run it on a REAL booted MS-DOS 2.0 kernel (not the fast
     * INT 21h service bench): the same requestBasicBuild produces the .COM, the
     * browser-safe FAT12 injector (bw-board/dos-fat-inject) drops it as PROG.COM
     * onto a copy of the prebuilt MIT MS-DOS 2.0 boot image (a static asset), and
     * the DOS bench boots that disk — the boot sector loads IO.SYS -> MSDOS.SYS
     * -> COMMAND.COM, which runs PROG from AUTOEXEC.BAT. Nothing here touches
     * the receipt-pinned image BUILDER; it only injects into a prebuilt image.
     */
    async runBasicOnRealDos (code) {
        const source = code != null ? code : this.activeCode();
        const editorBuffers = this.state.buffers;
        const sourceDocument = this.codeDocumentSnapshot();
        if (!source.trim()) return;
        const build = this.beginCodeBuild(() => this.activeCode(), {running: true});
        if (!build) return;
        this.setState({busy: true, running: true, status: this.L.basicRealDosBuilding,
            output: null, basicRawOutput: '', basicIsBbc: false});
        let out;
        try {
            out = await requestBasicBuild({source, device: 'i8086'});
        } catch (e) {
            if (!build.finish()) return;
            this.setState({busy: false, running: false, status: e.reason === 'source'
                ? this.L.basic8086Refused(e.message) : this.L.basic8086Failed(e.message)});
            return;
        }
        if (!build.current()) { build.finish(); return; }
        let disk;
        try {
            const [inj, res] = await Promise.all([
                import(/* webpackChunkName: "bw-debug-i8086" */ 'bw-board/dos-fat-inject.js'),
                fetch('static/dos/msdos200-base.img', {signal: build.signal}),
            ]);
            if (!build.current()) { build.finish(); return; }
            if (!res.ok) throw new Error(`base image HTTP ${res.status}`);
            const base = new Uint8Array(await res.arrayBuffer());
            if (!build.current()) { build.finish(); return; }
            disk = inj.injectFile(base, 'PROG.COM', out.bytes);
            disk = inj.injectFile(disk, 'AUTOEXEC.BAT', new TextEncoder().encode('PROG\r\n'));
        } catch (e) {
            if (!build.finish()) return;
            this.setState({busy: false, running: false, status: this.L.basicRealDosFailed(e.message)});
            return;
        }
        if (!build.finish()) return;
        const detail = {rom: disk, listing: null, target: 'i8086', slotId: 'disk', profile: 'dos', format: 'disk',
            codeRoute: this._codeRunRoute};
        try { localStorage.setItem('bw-right-pane-hidden', '0'); } catch { /* private mode */ }
        window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key: 'bw-right-pane-hidden', value: '0'}}));
        window.__bwPendingMedia = {type: 'asm', detail};
        window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
        this.setState(st => ({busy: false, running: false,
            ...this.codeProjectionState(st, sourceDocument, editorBuffers, 'asm', out.asm),
            status: this.L.basicRealDosBooted(out.bytes.length)}));
    }

    /**
     * Run BASIC on a REAL, LIBRE DOS-native interpreter — the third 8086 BASIC
     * path, and the only one where the LANGUAGE ITSELF runs on the machine
     * rather than being compiled to a .COM. uBASIC (Adam Dunkels; Danyil Bohdan
     * fork, BSD-3-Clause) is cross-compiled with ia16-elf-gcc to a 16-bit MS-DOS
     * .EXE (media-lab project `ubasic-dos`, shipped here as static/roms/ubasic.exe).
     *
     * The mechanism is dos-compile.js: `runDosToolchain('ubasic', …)` mounts the
     * user's program as PROG.BAS on the DOS disk, runs UBASIC.EXE on the bw-board
     * 8086 DOS service bench (INT 21h file I/O), and the interpreter reads PROG.BAS
     * and PRINTS as it runs. Being an interpreter it produces no output FILE, so
     * the screen comes back on the compile stage. The interpreter needs the 80186
     * core (ia16 emits LEAVE/PUSH imm/IMUL); the route pins `variant: '80186'`.
     *
     * Unlike runBasicOn8086 / runBasicOnRealDos (which build a .COM and hand it to
     * the right-pane debug bench), this route runs entirely here and shows the
     * captured screen inline in the output area — the same place the BBC/6502
     * ROM-interpreter path writes to.
     */
    async runBasicOnDosInterp (code) {
        const source = code != null ? code : this.activeCode();
        if (!source.trim()) return;
        const build = this.beginCodeBuild(() => this.activeCode(), {running: true});
        if (!build) return;
        this.setState({output: '', running: true, busy: true,
            status: this.L.basicUbasicRunning, basicRawOutput: '', basicIsBbc: false});
        try {
            const r = await runDosToolchain('ubasic', source, {
                // The interpreter binary is shipped as a static ROM (BSD-3-Clause,
                // provenance beside it) — fetched, never bundled into the JS.
                fetchToolchain: async () => {
                    const res = await fetch('static/roms/ubasic.exe', {signal: build.signal});
                    if (!res.ok) throw new Error(`ubasic.exe HTTP ${res.status}`);
                    return {compiler: new Uint8Array(await res.arrayBuffer())};
                },
                maxSteps: 40_000_000, yieldEvery: 32_768, signal: build.signal
            });
            const stage = r.run || r.compile;
            if (stage?.exhausted) throw new Error('uBASIC did not finish within the allowed instruction budget.');
            if (stage?.exitCode) throw new Error(stage.screen.trim() || `uBASIC exited with code ${stage.exitCode}.`);
            const screen = (stage && stage.screen) || '';
            if (!build.finish()) return;
            this.setState({output: screen.trim() || '(no output)', running: false, busy: false, status: ''});
        } catch (e) {
            if (!build.finish()) return;
            this.setState({output: `Error: ${e.message}`, running: false, busy: false,
                status: this.L.basicUbasicFailed(e.message)});
        }
    }

    async runDosInterpreter (route, source, {loading, failed, fetchToolchain, maxSteps, onPortAccess}) {
        if (!source.trim() || this.state.busy || this.state.running) return;
        const build = this.beginCodeBuild(() => this.activeCode(), {running: true});
        if (!build) return;
        this.setState({output: '', running: true, busy: true, status: loading});
        try {
            const result = await runDosToolchain(route, source, {
                fetchToolchain: async () => {
                    const toolchain = await fetchToolchain(build.signal);
                    // A ROM fetch can complete after the editor has switched routes.
                    if (!build.current()) throw new Error('DOS launch superseded');
                    return toolchain;
                },
                maxSteps, yieldEvery: 32_768, signal: build.signal,
                onPortAccess: onPortAccess && (event => {
                    if (build.current()) onPortAccess(event);
                })
            });
            if (!build.finish()) return;
            const screen = (result.run || result.compile)?.screen || '';
            this.setState({output: screen.trim() || '(no output)', running: false, busy: false, status: ''});
        } catch (error) {
            if (!build.finish()) return;
            this.setState({output: `Error: ${error.message}`, running: false, busy: false, status: failed(error.message)});
        }
    }

    runFeOnDosInterp (code) {
        return this.runDosInterpreter('fe', code ?? this.activeCode(), {
            loading: this.L.feRunning, failed: this.L.feFailed, maxSteps: 60_000_000,
            fetchToolchain: async signal => {
                const res = await fetch('static/roms/fe.exe', {signal});
                if (!res.ok) throw new Error(`fe.exe HTTP ${res.status}`);
                return {compiler: new Uint8Array(await res.arrayBuffer())};
            }
        });
    }

    async runForthOnCpm () {
        const source = this.activeCode();
        if (this.state.running || this.state.busy || !source.trim() || !remoteMachineImagesAllowed() ||
            this.codeDevice() !== 'z80' || this.state.lang !== 'forth') return;
        const codeRoute = this._codeRunRoute;
        const item = libraryMedia.find(entry => entry.id === 'forth-cpm');
        const controller = new AbortController();
        const {signal} = controller;
        const build = {stopOnCodeStop: true, signal, abort: () => controller.abort(),
            matchesSource: () => this.activeCode() === source};
        this._libraryBuild = build;
        const current = () => !this._unmounted && !signal.aborted && this._codeRunRoute === codeRoute &&
            this.state.lang === 'forth' && this.codeDevice() === 'z80' && build.matchesSource();
        this.setState({busy: true, status: this.L.forthCpmRunning, output: null});
        try {
            const config = await openLibraryMedia(item, {signal});
            if (!current()) return;
            await runCpmForth(config, source, {signal, isCurrent: current, codeRoute,
                awaitBoot: true, controllerConsole: true});
            if (current()) this.setState({status: ''});
        } catch (error) {
            if (current()) this.setState({status: this.L.forthCpmFailed(error.message)});
        } finally {
            this.finishLibraryBuild(build, current);
        }
    }

    runForthOnDosInterp (code) {
        // DOS Forth's pin! writes to 0x378 + pin. The Controller GPIO strip
        // uses the same event interface as the FPGA tab.
        const gpioBase = 0x378;
        const seenPins = new Set();
        const onPortAccess = event => {
            if (event?.dir !== 'out' || event.port < gpioBase || event.port > gpioBase + 7) return;
            const pin = event.port - gpioBase;
            const high = (event.value & 0xff) !== 0;
            seenPins.add(pin);
            if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
            window.dispatchEvent(new CustomEvent('bw-fpga-leds',
                {detail: {pins: [...seenPins].sort((a, b) => a - b)}}));
            window.dispatchEvent(new CustomEvent('bw-fpga-output',
                {detail: {leds: [{pin, high}]}}));
        };
        return this.runDosInterpreter('forth', code ?? this.activeCode(), {
            loading: this.L.forthRunning, failed: this.L.forthFailed, maxSteps: 200_000_000, onPortAccess,
            fetchToolchain: async signal => {
                const res = await fetch('static/roms/forth.exe', {signal});
                if (!res.ok) throw new Error(`forth.exe HTTP ${res.status}`);
                return {compiler: new Uint8Array(await res.arrayBuffer())};
            }
        });
    }

    runTclOnDosInterp (code) {
        return this.runDosInterpreter('jim', code ?? this.activeCode(), {
            loading: this.L.tclRunning, failed: this.L.tclFailed, maxSteps: 60_000_000,
            fetchToolchain: async signal => {
                const bytes = async res => {
                    if (!res.ok) throw new Error(`${res.url} HTTP ${res.status}`);
                    return new Uint8Array(await res.arrayBuffer());
                };
                const [compiler, lib] = await Promise.all([
                    fetch('static/roms/jim.exe', {signal}).then(bytes),
                    fetch('static/roms/jimlib.tcl', {signal}).then(bytes)
                ]);
                return {compiler, support: {'JIMLIB.TCL': lib}};
            }
        });
    }

    /**
     * Which chips an assembly source needs, from a declaration IN the source.
     *
     * `; BW-CHIPS: ne2000@320` on any line asks the bench for that card. It is
     * a comment, so it assembles everywhere and means something only here --
     * the same trick a `#pragma` plays, and the reason an example can request
     * hardware without inventing an assembler directive that MASM would
     * reject.
     *
     * NOT INFERRED FROM THE CODE. A source that happens to `OUT 320h` gets
     * nothing: guessing hardware from port writes would give a learner a card
     * they did not ask for and hide the fact that a board needs one.
     */
    asmChipsForSource (src) {
        const out = [];
        const seen = new Set();
        for (const m of String(src || '').matchAll(/^\s*;\s*BW-CHIPS:\s*(.+)$/gim)) {
            for (const spec of m[1].split(',')) {
                const bits = spec.trim().match(/^([a-z0-9]+)(?:@([0-9a-f]+))?$/i);
                if (!bits) continue;
                const kind = bits[1].toLowerCase();
                const at = bits[2] ? parseInt(bits[2], 16) : undefined;
                // KEYED ON KIND AND ADDRESS, not kind alone. Two cards at two
                // ports on one board is the whole point of a hub, and the
                // first version deduplicated by kind -- silently dropping the
                // second card and leaving an example that talks to nobody.
                const key = `${kind}@${at === undefined ? '-' : at}`;
                if (seen.has(key)) continue;
                seen.add(key);
                const chip = {kind, name: `${kind}${out.filter(c => c.kind === kind).length}`};
                if (at !== undefined) chip.at = at;
                out.push(chip);
            }
        }
        // A card with no link hears nothing. ONE card gets a loopback, which
        // is what a real card's self-test uses; SEVERAL get a shared hub, so
        // they hear each other and the MAC filter becomes the visible thing.
        const cards = out.filter(c => c.kind === 'ne2000');
        if (cards.length === 1) cards[0].loopback = true;
        else if (cards.length > 1) for (const c of cards) c.hub = true;
        return out;
    }

    // Keil C51 gives itself away: keywords SDCC spells differently, and its register headers.
    looksLikeKeil (src) {
        return /\bsbit\s+\w+\s*=|\bsfr\s+\w+\s*=|\b_at_\b|#include\s*<\s*reg5\d|\bdata\s+\w+\s*;|\bcode\s+\w+\s*\[/.test(src);
    }

    async translateKeil (src) {
        try {
            const r = await fetch('https://stc-compiler.vercel.app/translate', {
                method: 'POST', headers: {'content-type': 'application/json'},
                body: JSON.stringify({code: src, target: 'stc12c5a60s2'})
            });
            if (!r.ok) return {ok: false, error: `HTTP ${r.status}`};
            const b = await r.json();
            // The SDCC source is in `c`; `translated` is a stats object ({include: 1, sbit: 2}).
            return b.c ? {ok: true, code: b.c, stats: b.translated} : {ok: false, error: 'no translation returned'};
        } catch (e) {
            return {ok: false, error: e.message};
        }
    }



    allowsCodeLanguage (lang) {
        const {codeDocument, libraryProgram} = this.state;
        if (lang === 'pascal-m') return libraryProgram?.compilerTarget === KIM1_PASCAL_TARGET;
        if (this.selectedPicoBasicMachine()) return lang === 'basic';
        if (codeDocument?.runtime === 'crisplib-circuit' && codeDocument.lang === lang &&
            codeDocument.target === this.codeDevice()) return true;
        if (isDosSourceLanguage(lang)) {
            const device = this.codeDevice();
            if ((!device || device === DOS_SOURCE_LANGUAGES[lang]) &&
                (lang === 'sql' || remoteMachineImagesAllowed() ||
                    (lang === 'logo' && logoEmTargets.some(target => logoEmAvailable(null, target))))) return true;
            return libraryProgram?.language === lang || this.state.lang === lang ||
                ((!device || device === DOS_SOURCE_LANGUAGES[lang]) && Boolean(this.state.buffers[lang]?.trim()));
        }
        if (libraryProgram?.basicProfile && lang === 'basic') return true;
        if (libraryProgram?.taliWorksheet && lang === 'forth') return true;
        if (libraryProgram?.assembler === 'tpasm' && lang === 'asm') return true;
        if (libraryProgram?.interpreter === 'dojs' && lang === 'javascript') return true;
        return this.codeModeSupported(lang, this.codeDevice());
    }

    codeModeSupported (lang, device) {
        return codeLanguageAvailable(lang, device || null, {
            remoteImages: remoteMachineImagesAllowed(), riscvHosted: remoteToolchainsAllowed() && Boolean(RISCV_CC_ENDPOINT)
        });
    }

    fallbackEditorLanguage (device) {
        return ['pseudocode', 'c', ...codeProfileLanguages.map(({id}) => id)]
            .find(lang => this.codeModeSupported(lang, device));
    }

    machinePermitsEditorMode (device) {
        if (device === 'cardiac' || device === 'kosmos-cp1') return true;
        const trainer = this.activeTrainer();
        if (trainer) return !device || device === trainer;
        return this.codeModeSupported(this.state.lang === ACK_BASIC_PROFILE ? 'basic' : this.state.lang, device);
    }

    chooseEditorMachine (device) {
        if (device === M68K_SERIAL_MACHINE) {
            this.setState({actionsOpen: false});
            window.dispatchEvent(new CustomEvent('bw-open-machine-manager', {detail: {kind: device}}));
            return;
        }
        recordDiagnostic('code', 'machine selection requested', {from: this.codeDevice() || 'scratch-stage',
            machine: device || 'scratch-stage', language: this.state.lang});
        if (device === '__all_machines__') {
            this.setState(state => ({machineModeOverride: !state.machineModeOverride}));
            return;
        }
        const incompatible = device !== '__manage__' && !this.machinePermitsEditorMode(device);
        if (incompatible && !this.state.machineModeOverride) {
            recordDiagnostic('code', 'machine selection refused', {machine: device, reason: 'incompatible-language'}, 'warn');
            return;
        }
        this.setState({machineModeOverride: false, pythonProfileOverride: false});
        if (incompatible) {
            const freshLanguage = this.fallbackEditorLanguage(device);
            if (!freshLanguage) return;
            return this.setDevice(device || null, {freshLanguage});
        }
        return this.setDevice(device);
    }

    async chooseEditorLanguage (lang) {
        const de = pickLocale(this.props.locale) === 'de';
        if (!this.state.languageModeOverride || this.state.busy) return;
        this.setState({languageModeOverride: false, langMenuOpen: false, actionsOpen: false});
        const options = DEVICE_GROUPS.flatMap(group => group.devices)
            .filter(device => this.codeModeSupported(lang, device.id));
        if (codeRunsInApp(lang)) options.unshift({id: '', label: this.L.codeInAppTarget});
        const target = await this.chooseCodeTarget(de ? 'Zielsystem für neuen Modus wählen' :
            'Choose a machine for the new mode', options);
        if (target === null || this._unmounted) return;
        await this.setDevice(target || null, {freshLanguage: lang});
    }

    activeTrainer () {
        return this.state.cp1Active ? 'kosmos-cp1' : this.state.cardiacActive ? 'cardiac' :
            this.state.kim1Active ? 'kim1' : this.state.microtronicActive ? 'microtronic' : null;
    }

    activeCodeMachine () {
        return this.activeTrainer() || this.codeDevice() || null;
    }

    codeDevice () {
        if (this.state.lang === 'sql') return this.selectedSqlProfile() === 'sqlite-dos' ? 'i80386' : null;
        if (this.state.lang === 'logo' && this.selectedLogoProfile() !== LOGO_BERKELEY_PROFILE) return null;
        return (this.state.lang === 'asm' && this.state.asmRunDevice) || this.state.libraryTarget ||
            this.currentDevice() || (this.state.lang === 'logo' ? 'i8086' : null);
    }

    // Target belongs to the authored document, including while its Pseudo view
    // is absent after editing Python/JS. A legacy source loader is reconciled
    // by codeDocumentSnapshot before it is saved or executed.
    currentDevice () {
        if (this.state.codeDocument) return resolveCodeTarget(this.codeDocumentSnapshot().target);
        return codeTargetFromSource('pseudocode', this.state.buffers.pseudocode);
    }

    // Publish the device of the successfully loaded project, not a tentative
    // editor header. The stage header listens to this event to offer its console.
    publishAppliedDevice (stc) {
        const runtime = this.props.vm && this.props.vm.runtime;
        const deviceId = typeof stc?.device === 'string' ? stc.device.toLowerCase() : '';
        const info = DEVICE_BY_ID[deviceId];
        if (runtime) {
            runtime.bwDeviceCore = info ? info.core : null;
            runtime.bwDeviceId = deviceId || null;
        }
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('bw-settings-change', {
                detail: {key: 'bw-device-id', value: deviceId}
            }));
        }
    }

    // Set the DEVICE in the pseudocode buffer. When the code has PIN declarations,
    // retargetPseudocode rewrites them to the target's conventional pins and reports
    // any hard blockers ("no ADC on this chip"). Code without pins just gets its
    // DEVICE line rewritten — there is nothing to refuse.
    machineHistorySnapshot ({withCircuit = false, withCp1 = false, withController = false, withCardiac = false} = {}) {
        const fields = ['lang', 'buffers', 'codeDocument', 'authoredSources', 'libraryProgram', 'libraryTarget',
            'picoBasicMachine', 'basicProfile', 'basicProfileDevice', 'basicEngine', 'basicPortableLibrary',
            'basicFilename', 'basicLineNumbers', 'basicWarnings', 'basicGenerationFailed',
            'basicConnectCircuit', 'basicConnectCad', 'pythonRunProfile', 'asmRunDevice', 'asmProfileOverride', 'asmDialect',
            'asmMode', 'asmListing', 'asmLineMap', 'activeStcFirmware', 'cp1Active', 'cardiacActive', 'kim1Active',
            'kim1PartId', 'microtronicActive', 'microtronicPartId', 'showCatalog', 'codeExampleTitle', 'extraLangs'];
        const runtime = this.props.vm.runtime;
        const circuit = runtime?.circuitModel;
        const panel = runtime?.controllerPanel;
        const controller = withController && panel ? structuredClone(serializeControllerPanel(panel)) : undefined;
        const stc = runtime?.stc || null;
        const trainer = this.state.cardiacActive && window.__bwMachineExtracted;
        const cardiacPartId = trainer?.kind === 'cardiac' ? trainer.config?.partId ?? null : null;
        const workspaces = {};
        try {
            if (withCp1) workspaces['bw-cp1-workspace'] = localStorage.getItem('bw-cp1-workspace');
            if (withCardiac) workspaces[CARDIAC_WORKSPACE_KEY] = localStorage.getItem(CARDIAC_WORKSPACE_KEY);
        } catch { /* storage unavailable */ }
        return {editor: Object.fromEntries(fields.map(field => [field, this.state[field]])), workspaces,
            circuit: withCircuit ? structuredClone(circuit?.toJSON() || {vcc: 5, parts: [], wires: [], holeWires: []}) : undefined,
            catalogExample: this._lastCatalogExample, controller, cardiacPartId,
            stc: withController && stc ? {...stc} : stc, title: this.props.projectTitle};
    }

    /**
     * An example that brings no circuit of its own keeps the user's bench, but a
     * trainer left there from another machine (KIM-1, Microtronic, CP1, CARDIAC)
     * cannot run the new program. Remove it with its wires; replacing the circuit
     * also retires the Debugger's runner and the trainer's Controller face.
     */
    /** Tell the GUI another machine takes over, so the previous machine's Controller session ends. */
    announceMachineChange () {
        announceMachineChange();
    }

    async retireStaleTrainers (machine, isCurrent = () => true) {
        if (isCurrent()) this.announceMachineChange?.();
        const circuit = this.props.vm?.runtime?.circuitModel?.toJSON?.();
        // A `from` that names no device leaves only trainers stale, never the user's own chips.
        const plan = circuit && planCircuitMachineSwitch(circuit, {from: 'code-example', to: machine || null});
        if (!plan || !isCurrent()) return;
        await this.applyMachineCircuit(plan.removed, {isCurrent});
    }

    applyMachineCircuit (data, {isCurrent, galleryRequest, syncTrainer = true} = {}) {
        return new Promise((resolve, reject) => {
            let timedOut = false;
            const timer = setTimeout(() => {
                timedOut = true;
                reject(new Error('Circuit Designer did not accept the machine change.'));
            }, 15000);
            window.dispatchEvent(new CustomEvent('bw-load-firmware-circuit', {detail: {
                data, machineSwitch: true, galleryRequest, syncTrainer, isCurrent: () => !timedOut && isCurrent?.() !== false,
                onLoaded: ownsCircuit => { clearTimeout(timer); resolve(ownsCircuit); },
                onError: error => { clearTimeout(timer); reject(error); }
            }}));
        });
    }

    async restoreMachineSnapshot (snapshot, vm) {
        if (this._unmounted || this.props.vm !== vm) throw new Error('The editor for this history entry is no longer open.');
        const request = this.beginCodeExampleSelection();
        const isCurrent = () => this.ownsCodeExampleSelection(request);
        vm.stopAll?.();
        this.stopCodeRun();
        if (snapshot.project) {
            const bytes = await snapshot.project.arrayBuffer();
            if (!isCurrent()) return;
            await loadProjectPreservingHistory(vm, bytes);
            if (!isCurrent()) return;
        }
        if (snapshot.circuit) await this.applyMachineCircuit(snapshot.circuit, {isCurrent, syncTrainer: false});
        const previousMachine = this.activeCodeMachine();
        const previousPythonProfile = this.state.pythonRunProfile;
        if (!isCurrent() || !await this.applyCodeExamplePatch(request, {...snapshot.editor, output: null, status: ''})) return;
        if (previousMachine !== this.activeCodeMachine()) this.announceMachineChange?.();
        const {pythonRunProfile} = snapshot.editor;
        if (pythonRunProfile !== previousPythonProfile) {
            try {
                if (pythonRunProfile) localStorage.setItem('bw-python-run-profile', pythonRunProfile);
                else localStorage.removeItem('bw-python-run-profile');
            } catch { /* session selection still works */ }
        }
        vm.runtime.stc = snapshot.controller && snapshot.stc ? {...snapshot.stc} : snapshot.stc;
        this._lastCatalogExample = snapshot.catalogExample;
        if (snapshot.controller && vm.runtime.controllerPanel) {
            this.restoreCodeExampleController(vm.runtime, structuredClone(snapshot.controller));
            const layout = serializeControllerPanel(vm.runtime.controllerPanel);
            try {
                if (layout.widgets.length) localStorage.setItem('bw-ctl-widgets', JSON.stringify(layout));
                else localStorage.removeItem('bw-ctl-widgets');
            } catch { /* live panel already restored */ }
        }
        for (const [key, newValue] of Object.entries(snapshot.workspaces || {})) {
            try {
                if (newValue === null) localStorage.removeItem(key);
                else localStorage.setItem(key, newValue);
            } catch { continue; }
            window.dispatchEvent(new StorageEvent('storage', {key, newValue}));
        }
        if (snapshot.editor.kim1Active || window.__bwMachineExtracted?.kind === 'kim1') {
            window.dispatchEvent(new CustomEvent('bw-kim1-code-selection', {
                detail: {vm, partId: snapshot.editor.kim1Active ? snapshot.editor.kim1PartId : null}
            }));
        }
        if (snapshot.editor.cardiacActive) {
            window.dispatchEvent(new CustomEvent('bw-cardiac-code-selection', {
                detail: {active: true, partId: snapshot.cardiacPartId}
            }));
        } else if (snapshot.editor.cp1Active) {
            window.dispatchEvent(new CustomEvent('bw-cp1-code-selection', {detail: {active: true, restore: true}}));
        } else {
            this.leaveCp1();
            this.leaveCardiac();
            this.publishAppliedDevice(snapshot.stc);
        }
        if (typeof snapshot.title === 'string') this.props.dispatch(setProjectTitle(snapshot.title));
    }

    recordMachineHistory (label, before, after) {
        const vm = this.props.vm;
        if (!vm.bwProjectHistory) return;
        const restore = snapshot => {
            this._machineSwitchRequest = null;
            return this.restoreMachineSnapshot(snapshot, vm);
        };
        recordProjectEdit({label, undo: () => restore(before), redo: () => restore(after)});
    }

    async setDevice (deviceId, {freshLanguage = null, pythonProfile = null, basicEditor = null, basicProfile = null} = {}) {
        const request = this._machineSwitchRequest = {};
        this._cancelCodeTarget?.();
        if (deviceId === '__manage__') return this.applyDeviceSelection(deviceId);
        const vm = this.props.vm;
        const from = this.activeCodeMachine();
        if (from === (deviceId || null) && !freshLanguage) return;
        if (!freshLanguage && !basicEditor && !pythonProfile && !this.machinePermitsEditorMode(deviceId)) {
            freshLanguage = this.fallbackEditorLanguage(deviceId);
            if (!freshLanguage) return;
        }
        const document = this.codeDocumentSnapshot();
        const live = vm.runtime?.circuitModel;
        const circuit = live?.toJSON();
        const circuitAtStart = JSON.stringify(circuit);
        const editorAtStart = this.state.buffers;
        const routeAtStart = this._codeRunRoute;
        const owns = () => !this._unmounted && this.props.vm === vm && this._machineSwitchRequest === request;
        const current = () => owns() && this.state.buffers === editorAtStart && this._codeRunRoute === routeAtStart &&
            vm.runtime?.circuitModel === live && JSON.stringify(live?.toJSON()) === circuitAtStart;
        const german = pickLocale(this.props.locale) === 'de';
        const name = DEVICE_BY_ID[deviceId]?.label || (deviceId ? deviceId : this.L.noChips);
        let replacement;
        let plan;
        if (circuit?.parts?.length && deviceId !== 'kosmos-cp1') {
            let pinMap = [];
            if (deviceId && document.lang === 'pseudocode' && /^\s*(PIN|PART)\s/im.test(document.code)) {
                const SB3 = (await this.lib()).default;
                if (!current()) return;
                const result = SB3.retargetPseudocode(document.code, deviceId);
                if (result.ok) pinMap = result.pinMap || [];
            }
            plan = planCircuitMachineSwitch(circuit, {from, to: deviceId, pinMap, nets: live.board?.getNets?.() || []});
            if (plan) {
                const remove = {id: 'remove', label: german ? 'Alten Controller entfernen, übrige Schaltung behalten' :
                    'Remove the old controller and keep the rest of the circuit'};
                if (plan.rewired) {
                    const choice = await this.chooseCodeTarget(
                        german ? `Schaltung für ${name} ändern?` : `Update the circuit for ${name}?`, [
                            {id: 'rewire', label: german ? 'Controller ersetzen und bekannte Anschlüsse neu verdrahten' :
                                'Replace the controller and rewire the mapped pins'},
                            remove
                        ]);
                    if (!choice || !current()) return;
                    replacement = choice === 'rewire' ? plan.rewired : plan.removed;
                } else {
                    const text = german ? `Zu ${name} wechseln? Der alte Controller wird aus der Schaltung entfernt.` :
                        `Switch to ${name}? This removes the old controller and its connected wires. The rest of the circuit stays.`;
                    if (!await confirmAsync(text) || !current()) return;
                    replacement = plan.removed;
                }
            }
        }
        const withCp1 = from === 'kosmos-cp1' || deviceId === 'kosmos-cp1';
        const withCardiac = from === 'cardiac' || deviceId === 'cardiac';
        // Trainer activation owns its faceplate. Other machine changes retire
        // layouts supplied with the previous example.
        const withController = from !== (deviceId || null) && deviceId !== 'kosmos-cp1' && deviceId !== 'cardiac' &&
            Boolean(this._lastCatalogExample?.files?.controller);
        const historyOptions = {withCircuit: Boolean(circuit) || withCp1, withCp1, withController, withCardiac};
        const before = this.machineHistorySnapshot(historyOptions);
        const saveProject = Boolean(!freshLanguage && vm.bwProjectHistory && document.lang === 'pseudocode' &&
            deviceId && deviceId !== 'kosmos-cp1' && deviceId !== 'cardiac' && deviceId !== 'riscv32' && vm.saveProjectSb3);
        let changing = false;
        try {
            if (saveProject) before.project = await vm.saveProjectSb3();
            if (!current()) return;
            changing = true;
            if (freshLanguage) {
                if (!await this.resetCode({lang: freshLanguage, device: deviceId || null})) return;
            } else {
                await this.applyDeviceSelection(deviceId, {preserveHistory: saveProject, keepCircuit: Boolean(replacement),
                    preserveWiring: Boolean(replacement && replacement === plan?.rewired),
                    keepPythonDraft: Boolean(pythonProfile)});
            }
            const selectionCurrent = () => owns() && this.activeCodeMachine() === (deviceId || null);
            if (!selectionCurrent()) return;
            if (from !== (deviceId || null)) this.announceMachineChange?.();
            vm.stopAll?.();
            this.stopCodeRun();
            if (replacement) await this.applyMachineCircuit(replacement, {isCurrent: selectionCurrent});
            if (!selectionCurrent()) return;
            if (pythonProfile) await this.applyPythonRunProfile(pythonProfile);
            if (basicEditor) {
                await this.switchTab(basicEditor);
                if (!selectionCurrent()) return;
                await new Promise(resolve => this.setState({basicProfileOverride: false}, resolve));
                if (!selectionCurrent()) return;
                if (basicProfile && this.state.lang === basicEditor) await this.applyBasicProfile(basicProfile, true);
            }
            if (!selectionCurrent()) return;
            if (withController && this._lastCatalogExample === before.catalogExample) this.replaceCatalogExample();
            const after = this.machineHistorySnapshot(historyOptions);
            if (saveProject) after.project = await vm.saveProjectSb3();
            if (!selectionCurrent()) return;
            const label = freshLanguage ? `Code: ${LANG_LABEL[freshLanguage]} · ${name}` :
                (german ? `Code: Zielsystem → ${name}` : `Code: Switch machine to ${name}`);
            this.recordMachineHistory(label, before, after);
        } catch (error) {
            if (changing && owns()) {
                try { await this.restoreMachineSnapshot(before, vm); } catch { /* report the original switch error */ }
            }
            if (owns()) this.setState({status: this.L.stError(error.message)});
        }
    }

    async applyDeviceSelection (deviceId, {preserveHistory = false, keepCircuit = false, preserveWiring = false,
        keepPythonDraft = false} = {}) {
        const asmEditor = this.state.lang === 'asm';
        if (deviceId !== '__manage__' && (asmEditor || this.state.asmRunDevice || this.state.asmProfileOverride)) {
            this.setState({asmRunDevice: null, asmProfileOverride: false, asmDialect: 'auto',
                ...(asmEditor && {asmMode: 'source', asmListing: '', asmLineMap: null, activeStcFirmware: null, output: null})});
        }
        if (this.state.libraryProgram && deviceId !== '__manage__') {
            this.cancelLibraryBuild();
            if (this.state.libraryProgram.language === 'pascal-m') this.cancelLibraryProgramRun();
            this.setState(state => ({libraryProgram: null,
                ...((isDosSourceLanguage(state.lang) || state.lang === 'pascal-m') && {lang: 'pseudocode'})}));
        }
        if (deviceId === 'kosmos-cp1') return this.openCp1Language();
        if (deviceId === 'cardiac') return this.openCardiacLanguage();
        if (deviceId === '__manage__') {
            this.setState({actionsOpen: false});
            // The "Manage machines…" entry is a command, not a device: open the
            // library modal (gui.jsx owns it) and leave the current device as-is,
            // so the controlled <select> snaps back to the real selection.
            if (typeof window !== 'undefined') {
                window.dispatchEvent(new CustomEvent('bw-open-machine-manager'));
            }
            return;
        }
        this.leaveCp1();
        this.leaveCardiac();
        this.setState({libraryTarget: null, picoBasicMachine: null, basicProfileDevice: null,
            basicConnectCircuit: false, basicConnectCad: false, kim1Active: false, microtronicActive: false, langMenuOpen: false});
        // Selecting an execution target for authored text does not recompile
        // an unrelated Pseudo projection or replace the visible source.
        const document = this.codeDocumentForRetarget();
        const draftLanguage = this.state.lang;
        const pythonDraft = keepPythonDraft && document.projections[draftLanguage];
        const usePythonDraft = pythonDraft?.options?.inAppDraft;
        const request = {};
        this._deviceRequest = request;
        const buffers = this.state.buffers;
        const vm = this.props.vm;
        const compile = pseudocode => this.compile({pseudocode, ...(preserveHistory && {preserveHistory: true})});
        const ownsRequest = () => !this._unmounted && this._deviceRequest === request && this.props.vm === vm;
        const ownsEditor = () => ownsRequest() && this.state.buffers === buffers;
        const basicEditor = draftLanguage === 'basic' || draftLanguage === ACK_BASIC_PROFILE;
        if (basicEditor && (!deviceId || DEVICE_BY_ID[deviceId])) {
            const previous = basicProfileFor(document.target, this.state.basicProfile);
            const next = basicProfileFor(deviceId, previous && previous.device === deviceId ? previous.id : null);
            if (!next && draftLanguage === 'basic' && this.codeModeSupported(ACK_BASIC_PROFILE, deviceId)) {
                const ackSource = this.state.buffers[ACK_BASIC_PROFILE] || '';
                const updated = editCodeDocument(document, {lang: ACK_BASIC_PROFILE, code: ackSource, target: deviceId});
                await new Promise(resolve => this.setState(state => ({
                    ...this.withRetainedDrafts(this.codeDocumentState(updated), state, ACK_BASIC_PROFILE, deviceId),
                    status: '', showCatalog: Boolean(deviceId), basicWarnings: [], basicGenerationFailed: false
                }), resolve));
                return;
            }
            if (draftLanguage === 'basic' || (next && !this.codeModeSupported(ACK_BASIC_PROFILE, deviceId))) {
                const keepSource = draftLanguage === 'basic' && next && previous?.id === next.id;
                const code = keepSource ? this.activeCode() : '';
                const generationOptions = {...document.generationOptions};
                if (next) generationOptions.basicProfile = next.id;
                else delete generationOptions.basicProfile;
                if (!keepSource) delete generationOptions.basicMode;
                const updated = editCodeDocument(document, {lang: 'basic', code, target: deviceId || null, generationOptions});
                await new Promise(resolve => this.setState(state => ({
                    ...this.withRetainedDrafts(this.codeDocumentState({...updated, generationOptions}), state, 'basic', deviceId),
                    status: '', showCatalog: Boolean(deviceId), basicWarnings: [], basicGenerationFailed: false,
                    basicPortableLibrary: keepSource && state.basicPortableLibrary,
                    ...(next?.standalone && {buffers: {...state.buffers, basic: code, [next.id]: code}})
                }), resolve));
                if (deviceId) this.loadCatalog();
                return;
            }
        }
        if (usePythonDraft || document.lang !== 'pseudocode') {
            if (deviceId && !DEVICE_BY_ID[deviceId]) return;
            this._codeRestoreError = null;
            const lang = usePythonDraft ? draftLanguage : document.lang;
            const code = usePythonDraft ? pythonDraft.code : document.code;
            await new Promise(resolve => this.setState(state => ({
                ...this.withRetainedDrafts(this.codeDocumentState(selectCodeDocumentLanguage(
                    editCodeDocument(document, {lang, code, target: deviceId || null,
                        runtime: this.codeRuntimeFor(lang, deviceId || null)}), draftLanguage,
                    {runtime: this.codeRuntimeFor(draftLanguage, deviceId || null)})), state, draftLanguage, deviceId),
                ...(usePythonDraft && {authoredSources: {...state.authoredSources, [document.lang]: document.code, [lang]: code}}),
                status: '', showCatalog: Boolean(deviceId)
            }), resolve));
            if (deviceId) this.loadCatalog();
            return;
        }
        if (!deviceId) {
            // "no chips" — pure Scratch stage mode. Drop the DEVICE line and the
            // runtime device hints; "Load example…" goes back to the stage games.
            await new Promise(resolve => this.setState({...this.retargetCodeState(document.code.replace(/^DEVICE\s+[\w-]+[^\n]*\n?/im, ''),
                'pseudocode'), showCatalog: false, status: ''}, resolve));
            this.publishAppliedDevice(null);
            return;
        }
        const info = DEVICE_BY_ID[deviceId];
        if (!info) return;
        this.loadCatalog();
        const src = this.state.buffers.pseudocode || '';
        // PIN or PART: a 74HC595 chaser declares no PIN lines yet claims
        // three pins through its PART binding. The PIN-only test meant
        // switching the device on such a program silently kept DEVICE
        // STC12 — 'we choose Nano, we get stc12' (owner, repeatedly).
        const hasPins = /^\s*(PIN|PART)\s/im.test(src);
        const openCleanTarget = async reason => {
            const question = pickLocale(this.props.locale) === 'de' ?
                `${reason} Ein neues Programm für ${info.label} beginnen?` :
                `${reason} Start a new program for ${info.label}?`;
            if (!(await confirmAsync(question)) || !ownsEditor()) return;
            const source = `DEVICE ${deviceId.toUpperCase()}\n`;
            this.replaceCatalogExample();
            delete window.__bwExampleBench;
            await new Promise(resolve => this.setState({...this.retargetCodeState(source), showCatalog: false, status: ''}, resolve));
            if (ownsRequest()) await compile(source);
        };

        // Retargeting remaps MCU pin idioms, and only a device with a pin pool
        // has any to remap. A CPU bench like the i8086 DOS bench has none, so
        // pushing it through retargetPseudocode returns "unknown device" and the
        // switch is aborted — the dropdown snaps back and the device looks
        // unselectable. Such a device just gets its DEVICE line rewritten (the
        // no-pins path below); its PIN/PART lines are inert on the bench, which
        // runs through the 8086 ASM/BASIC toolchain, not GPIO. Gated on the pool
        // table, not a hardcoded id, so any future pool-less core behaves too.
        let SB3Creator = null;
        let canRetarget = false;
        if (hasPins) {
            SB3Creator = (await this.lib()).default;
            if (!ownsEditor()) return;
            canRetarget = !!(SB3Creator.RETARGET_POOLS && SB3Creator.RETARGET_POOLS[deviceId]);
        }

        if (hasPins && canRetarget) {
            const result = SB3Creator.retargetPseudocode(src, deviceId);
            if (result.ok) {
                // Retargeting the text is only half of the operation. The
                // circuit tab must have the matching generated/reseated bench
                // before we commit the new DEVICE, or it would keep showing
                // the previous MCU with freshly retargeted firmware.
                const ex = this._lastCatalogExample;
                const sourceDevice = (src.match(/^DEVICE\s+([\w-]+)/im) || [])[1] || '';
                const resolvedBench = ex && !keepCircuit
                    ? resolveExampleBench(ex, deviceId, sourceDevice)
                    : null;
                if (resolvedBench && resolvedBench.error) {
                    return openCleanTarget(resolvedBench.error);
                }
                let pseudocode = result.pseudocode;
                if (preserveWiring) {
                    const low = new Set([...src.matchAll(/^\s*PIN\s+(\S+)\s*=.*\bACTIVE\s+LOW\s*$/gim)]
                        .map(match => match[1].toLowerCase()));
                    pseudocode = pseudocode.replace(/^([ \t]*PIN[ \t]+(\S+)[ \t]*=[^\r\n]*)$/gim, (line, _pin, alias) => {
                        const declaration = line.replace(/[ \t]+ACTIVE[ \t]+LOW[ \t]*$/i, '');
                        return low.has(alias.toLowerCase()) ? `${declaration} ACTIVE LOW` : declaration;
                    });
                }
                await new Promise(resolve => this.setState({
                    ...this.retargetCodeState(pseudocode),
                    status: result.warnings.length
                        ? `Retargeted to ${info.label}: ${result.warnings.join('; ')}`
                        : `Retargeted to ${info.label}.`
                }, resolve));
                if (!ownsRequest()) return;
                await compile(pseudocode);
                const bench = resolvedBench?.retargeted ? resolvedBench.path : null;
                if (bench && ownsRequest()) {
                    const detail = {benchPath: bench, exampleId: ex.id, device: deviceId};
                    window.__bwExampleBench = detail;
                    window.dispatchEvent(new CustomEvent('bw-example-bench', {detail}));
                }
            } else {
                return openCleanTarget(result.reasons.join('; '));
            }
        } else {
            const line = `DEVICE ${deviceId.toUpperCase()}`;
            let nextSource = '';
            await new Promise(resolve => this.setState(s => {
                if (!ownsRequest()) return null;
                const buf = s.buffers.pseudocode || '';
                let next;
                if (/^DEVICE\s+[\w-]+/im.test(buf)) {
                    next = buf.replace(/^DEVICE\s+[\w-]+.*$/im, line);
                } else {
                    next = line + '\n' + buf;
                }
                nextSource = next;
                return this.retargetCodeState(next);
            }, resolve));
            if (!ownsRequest()) return;
            // A sensor/display-only example has no PIN/PART declaration, but
            // it is still a runnable program. The old no-pins route rewrote
            // only the editor text, leaving the VM and generated MicroPython
            // on the previous device. Compile this route too, and await it so
            // the Calliope tab cannot open onto an empty/stale derivation.
            if (deviceId === 'riscv32') {
                this.publishAppliedDevice({device: deviceId});
                return;
            }
            await compile(nextSource);
            if (!ownsRequest()) return;
            if (['microbit', 'calliopemini'].includes(deviceId)) {
                const sourceDocument = this.codeDocumentSnapshot();
                const currentBuffers = this.state.buffers;
                const generated = await this.deriveBuffer(nextSource, 'pseudocode', 'micropython');
                if (!generated.error) {
                    await new Promise(resolve => this.setState(s => ownsRequest() && s.buffers === currentBuffers ?
                        this.codeDocumentState(selectCodeDocumentLanguage(addCodeProjection(sourceDocument, {
                            lang: 'micropython', code: generated.code, sourceRevision: sourceDocument.revision,
                            options: generated.options || this.genOpts('micropython'), diagnostics: generated.diagnostics || null
                        }), s.lang, {runtime: this.codeRuntimeFor(s.lang, sourceDocument.target)})) : null, resolve));
                }
            }
        }
        // compile() publishes the applied project's device after loadProject.
        // A refused or failed retarget must retain the running project's hints.
    }

    // Real hardware, two minutes: generate MicroPython and push it to a
    // Pico over WebSerial (raw REPL, main.py — survives reboot). WebSerial
    // is Chromium-only, so everywhere else this degrades to downloading
    // main.py with a hint at Thonny / `bw flash`. The protocol core lives
    // in pico-repl.js (vendored from sb3-creator, tested against a mock).
    async runSpikeUsb (probeOnly = false) {
        const {spikeUsbRoute: route, spikeUsbBridgeUrl: url, spikeUsbBridgeToken: token} = this.state;
        const readSource = () => probeOnly ? '' : (this.state.buffers.pseudocode || '');
        const source = readSource();
        if (this.state.busy || (!probeOnly && !source.trim())) return;
        const build = this.beginCodeBuild(readSource);
        if (!build) return;
        const current = () => build.current() && this.state.spikeUsbRoute === route &&
            (route !== 'bridge' || (this.state.spikeUsbBridgeUrl === url && this.state.spikeUsbBridgeToken === token));
        this.setState({busy: true, status: probeOnly ? this.L.spikeUsbProbing : this.L.spikeUsbRunning, output: ''});
        let status = '';
        try {
            const usb = await import(/* webpackChunkName: "spike-usb-stream" */ '../../lib/spike-usb-stream.js');
            if (!current()) return;
            let result;
            if (route === 'bridge') {
                if (!url || !token) throw new Error('Enter the Mac bridge URL and token');
                result = await usb.runSpikeUsbBridge(source, url, token, {signal: build.signal});
                if (!current()) return;
                this.setState({output: result.lines.join('\n')});
            } else {
                const lines = [];
                result = await usb.runSpikeUsbDirect(source, {signal: build.signal, onLine: line => {
                    if (!current()) return;
                    lines.push(line);
                    this.setState({output: lines.join('\n')});
                }});
                if (!current()) return;
            }
            const ports = Object.entries(result.ports).map(([port, type]) =>
                `${port}: ${usb.SPIKE_USB_NAMES[type] || 'empty'}`).join(' · ');
            status = this.L.spikeUsbDone(result.firmware, ports);
        } catch (error) {
            if (error.name !== 'NotFoundError') status = this.L.spikeUsbFail(error.message);
        } finally {
            const accepted = current();
            if (build.finish()) this.setState({busy: false, status: accepted ? status : ''});
        }
    }

    async deployToPico (pythonSource = null) {
        const authoredPython = typeof pythonSource === 'string';
        const readSource = () => authoredPython ? (this.state.buffers[this.state.lang] || '') :
            (this.state.buffers.pseudocode || '');
        const src = authoredPython ? pythonSource : readSource();
        if (!src.trim() || this.state.busy) return;
        const build = this.beginCodeBuild(readSource);
        if (!build) return;
        this.setState({busy: true, status: ''});
        let status = '';
        try {
            const closing = this.closePicoBasicHardware();
            if (closing) await closing;
            if (!build.current()) return;
            let py = src;
            if (!authoredPython) {
                const SB3Creator = (await this.lib()).default;
                if (!build.current()) return;
                const creator = new SB3Creator();
                creator.parse(src);
                const result = creator.generateMicroPython();
                if (!result.ok) {
                    status = this.L.deployPicoFail((result.reasons || []).join('; ') || 'not expressible in MicroPython');
                    return;
                }
                py = result.py;
            }
            const tauri = await import(
                /* webpackChunkName: "pico-repl" */ '../../lib/pico-tauri-transport.js');
            if (!build.current()) return;
            if (tauri.available()) {
                const ports = await tauri.listPorts();
                if (!build.current()) return;
                if (!ports.length) {
                    const inBootsel = await tauri.bootselVolume().catch(() => false);
                    status = inBootsel ? this.L.deployPicoBootsel : this.L.deployPicoNoPort;
                    return;
                }
                const path = ports.find(p => /usbmodem|ttyACM/i.test(p)) || ports[0];
                const {createPicoRepl} = await import(
                    /* webpackChunkName: "pico-repl" */ '../../lib/pico-repl.js');
                if (!build.current()) return;
                await this.writeFirmwareWhenAvailable(build, async () => {
                    const transport = await tauri.openTransport(path, undefined, {signal: build.signal});
                    if (await this.writePicoProgram(build, transport, createPicoRepl, py)) status = this.L.deployPicoDone;
                });
            } else if (typeof navigator !== 'undefined' && navigator.serial) {
                const port = await navigator.serial.requestPort({filters: [{usbVendorId: 0x2e8a}]});
                if (!build.current()) return;
                const {webSerialTransport, createPicoRepl} = await import(
                    /* webpackChunkName: "pico-repl" */ '../../lib/pico-repl.js');
                if (!build.current()) return;
                await this.writeFirmwareWhenAvailable(build, async () => {
                    await port.open({baudRate: 115200});
                    let transport;
                    try {
                        if (!build.current()) return;
                        transport = webSerialTransport(port);
                    } finally {
                        if (!transport) await port.close().catch(() => {});
                    }
                    if (await this.writePicoProgram(build, transport, createPicoRepl, py)) status = this.L.deployPicoDone;
                });
            } else {
                await downloadBlob('main.py', new Blob([py], {type: 'text/x-python'}), {isCurrent: build.current});
                status = this.L.deployPicoSaved;
            }
        } catch (error) {
            if (error.name !== 'NotFoundError' && !/No port selected/i.test(error.message)) {
                status = this.L.deployPicoFail(error.message);
            }
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    }

    async writePicoProgram (build, transport, createPicoRepl, source) {
        try {
            if (!build.current()) return false;
            // Keep the connection until an accepted write and its cleanup finish.
            await createPicoRepl(transport).deployMainPy(source);
            return true;
        } finally {
            await transport.close().catch(() => {});
        }
    }

    async firmwareCSource (source, authoredC, isCurrent) {
        if (authoredC) return source;
        const SB3Creator = (await this.lib()).default;
        if (!isCurrent()) return null;
        const creator = new SB3Creator();
        creator.parse(source);
        return creator.generateC(creator.project, {debug: false});
    }

    /** STM32 over SWD via a CMSIS-DAP probe (WebUSB) — the bootloader-free
     *  alternative to the AN3155 UART path. No BOOT0, no reset button. */
    async flashStm32ViaSwd () {
        const authoredC = this.state.lang === 'c';
        const readSource = () => (authoredC ? this.state.buffers.c : this.state.buffers.pseudocode) || '';
        const src = readSource();
        if (this.state.busy || !src.trim()) return;
        if (typeof navigator === 'undefined' || !navigator.usb) {
            this.setState({status: this.L.flashNoWebUsb});
            return;
        }
        const build = this.beginCodeBuild(readSource);
        if (!build) return;
        this.setState({busy: true, status: this.L.flashCompiling});
        let status;
        try {
            const cSrc = await this.firmwareCSource(src, authoredC, build.current);
            if (!build.current()) return;
            const out = await this.hostedCompileC(cSrc, 'stm32f030', 'bin', 'c', {}, build.signal);
            if (!build.current()) return;
            const raw = Uint8Array.from(atob(out.base64), c => c.charCodeAt(0));
            if (!raw.length) throw new Error('The compiler returned an empty image.');
            const flasher = await import(/* webpackChunkName: "bw-flasher" */ '../../lib/flasher.js');
            if (!build.current()) return;
            const lines = [];
            const log = line => {
                if (!build.current()) return;
                lines.push(line);
                this.setState({output: lines.join('\n')});
            };
            this.setState({status: this.L.flashSwdHint});
            const device = await navigator.usb.requestDevice({filters: []});
            if (!build.current()) return;
            const done = await this.writeFirmwareWhenAvailable(build, () => {
                this.setState({status: this.L.flashing});
                return flasher.flashSwdStm32(device, raw, {log});
            });
            if (done) status = this.L.flashDone(done.bytes);
        } catch (error) {
            const cancelled = error.name === 'NotFoundError' || /No device selected/i.test(error.message);
            status = cancelled ? this.L.flashNoPort : this.L.flashFail(error.message);
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    }

    /** Which serial-flash family a device belongs to, or null when it has
     *  no serial bootloader (needs an external programmer). One place, so
     *  the button's enablement and the flasher agree. */
    flashFamily (device) {
        const d = String(device || '').toLowerCase();
        if (d === 'pico') return 'micropython';        // handled by deployToPico
        if (d === 'stm32f030') return 'stm32';
        if (/^stc/.test(d)) return 'stc';
        // optiboot STK500v1 boards: pulsed on DTR and flashed over the Arduino
        // bootloader. The Mega is NOT one of them — its stk500boot speaks
        // STK500v2, a different protocol, which flasher.js DOES implement
        // (flashAvrMega); it routes to its own 'avr-mega' family just below,
        // matching the matrix's stk500v2-webserial transport for arduino-mega.
        if (['arduino-uno', 'arduino-nano', 'atmega328p', 'atmega168p'].includes(d)) return 'avr';
        if (['arduino-mega', 'atmega2560'].includes(d)) return 'avr-mega';  // STK500v2, via flashAvrMega
        // ATtiny has no bootloader; a USBasp/USBISP dongle flashes it over
        // the ICSP header (WebUSB). The same path flashes any AVR too, but
        // those default to their bootloader above.
        if (['attiny85', 'attiny88'].includes(d)) return 'isp';
        // 6502/Z80 breadboards: no bootloader — the ROM is burned on a
        // Ben Eater EEPROM programmer running bweep.ino over serial.
        if (['eater6502', '6502', 'w65c02', 'z80'].includes(d)) return 'eeprom';
        return null;
    }

    /** The Pico's C silicon half (L2): a C-tab program compiles to a bare-metal
     *  RP2040 image on the hosted service, which /uf2 wraps as a UF2 container
     *  the RP2040 bootrom drag-flashes over BOOTSEL. The REPL path (deployToPico)
     *  cannot serve this — a bin is not a .py. Origin is the image's own load
     *  address (0x20000000, the SRAM layout the rp2040 target links and the sim
     *  runs); a flash-resident image with boot2 is the functional follow-up, out
     *  of L2's scope — L2 delivers the route and the UF2 offer. */
    /**
     * The ONE hosted C compile in this component. Every caller that needs
     * stc-compiler's /compile goes through here — flashToBoard, the STM32 SWD
     * path and the Pico UF2 deploy — so the URL literal exists once, the
     * sdcc-wasm intercept sees every 8051 request, and a gate can count call
     * sites instead of trusting a comment. Throws with the service's message.
     * @param {string} code C source
     * @param {string} target the service's target id
     * @param {string} format 'ihx' | 'hex' | 'bin'
     * @param {string} [language] 'c' (the default), or 'arduino' for a sketch
     *     compiled as C++ against the Arduino core (runSketchOnAvr)
     * @param {object} [extra] further request fields, e.g. {symbols: true}
     * @param {AbortSignal} [signal] cancel the compiler request
     * @returns {Promise<object>} the service's successful response
     */
    async hostedCompileC (code, target, format, language = 'c', extra = {}, signal) {
        assertCompiledBasicRoute(code, target, language);
        const unoBasic = compiledBasicTarget(code) === 'arduino-uno';
        if (unoBasic) {
            if (!crispBasicAvrAvailable(this.codeDevice())) throw new Error('The binary64 AVR compiler is unavailable in this build.');
            extra = {...extra, fosc: 16000000,
                options: [...new Set([...(extra.options || []), '-mdouble=64', '-mlong-double=64', '-Wl,-u,vfprintf', '-lprintf_flt', '-lm'])]};
        }
        const controller = new AbortController();
        const abort = () => controller.abort(signal.reason);
        if (signal?.aborted) abort();
        else signal?.addEventListener('abort', abort, {once: true});
        const timer = setTimeout(() => controller.abort(new Error('The compiler did not respond within 60 seconds.')), 60000);
        try {
            const res = await fetch(unoBasic ? crispBasicAvrEndpoint : 'https://stc-compiler.vercel.app/compile', {
                method: 'POST', headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({code, language, target, format, ...extra}), signal: controller.signal
            });
            const out = await res.json();
            if (!out.success) {
                const err = new Error(out.error || 'the compiler refused this program');
                err.log = out.log || '';
                throw err;
            }
            return out;
        } finally {
            clearTimeout(timer);
            signal?.removeEventListener('abort', abort);
        }
    }

    async deployPicoUf2 () {
        const readSource = () => this.state.buffers.c || '';
        const source = readSource();
        if (this.state.busy) return;
        if (!source.trim()) { this.setState({status: this.L.deployPicoNoC}); return; }
        const build = this.beginCodeBuild(readSource);
        if (!build) return;
        this.setState({busy: true, status: this.L.flashCompiling});
        let status;
        try {
            const compiled = await this.hostedCompileC(source, 'rp2040', 'bin', 'c', {}, build.signal);
            if (!build.current()) return;
            const response = await fetch('https://stc-compiler.vercel.app/uf2', {
                method: 'POST', headers: {'Content-Type': 'application/json'},
                body: JSON.stringify({base64: compiled.base64, origin: 0x20000000}), signal: build.signal
            });
            const result = await response.json();
            if (!build.current()) return;
            if (!result.success) throw new Error(result.error || 'UF2 conversion failed');
            const uf2 = Uint8Array.from(atob(result.base64), char => char.charCodeAt(0));
            if (!uf2.length) throw new Error('UF2 conversion returned an empty image.');
            await downloadBlob(result.filename || 'firmware.uf2', new Blob([uf2], {type: 'application/octet-stream'}),
                {isCurrent: build.current});
            status = this.L.deployPicoUf2Done;
        } catch (error) {
            status = this.L.deployPicoUf2Fail(error.message);
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    }

    /** Compile the current program for its device and write it to a real
     *  board over Web Serial, dispatching to the vendored flasher by
     *  family. Non-serial-bootloader devices get their image downloaded
     *  with a message naming the programmer they need. */
    async flashToBoard () {
        if (this.state.busy) return;
        const authoredC = this.state.lang === 'c';
        const device = authoredC ? this.codeDevice() : this.currentDevice();
        const family = this.flashFamily(device);
        if (family === 'micropython') {
            const basic = this.state.lang === 'basic' && this.selectedBasicProfile();
            if (basic?.media) return this.downloadPicoBasicFirmware(basic);
            // The Pico decides by ARTEFACT KIND, not just device (L2): a C-tab
            // program is a bare-metal bin, which BOOTSEL drag-flashes as a UF2 —
            // the MicroPython REPL (deployToPico) cannot take a bin. Pseudocode
            // and MicroPython still go to the REPL. flashFamily() stays a
            // device->family map; the kind branch lives here, where the buffer
            // origin is known.
            if (device === 'pico' && this.state.lang === 'c') return this.deployPicoUf2();
            return this.deployToPico(['python', 'micropython'].includes(this.state.lang) ? this.activeCode() : null);
        }

        const readSource = () => (authoredC ? this.state.buffers.c : this.state.buffers.pseudocode) || '';
        const src = readSource();
        if (!src.trim()) return;

        const noSerial = typeof navigator === 'undefined' || !navigator.serial;
        const build = this.beginCodeBuild(readSource);
        if (!build) return;
        const downloadImage = (bytes, name) =>
            downloadBlob(name, new Blob([bytes], {type: 'application/octet-stream'}), {isCurrent: build.current});
        let status;
        this.setState({busy: true, status: this.L.flashCompiling});
        try {
            // Compile through the same hosted service and format the Run
            // path uses: hex for STC/AVR, a raw bin for STM32.
            const cSrc = await this.firmwareCSource(src, authoredC, build.current);
            if (!build.current()) return;
            if (family === 'stc') {
                await this.installLocalCompilerRouting();
                if (!build.current()) return;
            }
            const COMPILE_TARGET = {
                'arduino-nano': 'atmega328p', 'arduino-uno': 'atmega328p',
                'atmega328p': 'atmega328p', 'atmega168p': 'atmega168p',
                'stm32f030': 'stm32f030', 'arduino-mega': 'atmega2560', 'atmega2560': 'atmega2560',
                'attiny85': 'attiny85', 'attiny88': 'attiny88',
                'eater6502': 'eater6502', '6502': 'eater6502', 'w65c02': 'eater6502'
            };
            const target = COMPILE_TARGET[String(device).toLowerCase()] || String(device).toLowerCase();
            const format = (family === 'stm32' || family === 'eeprom') ? 'bin' : 'ihx';
            const sketch = authoredC && !compiledBasicTarget(src) && ['avr', 'avr-mega', 'isp'].includes(family) &&
                hasArduinoEntryPoint(src);
            let name, raw;
            if (sketch) {
                const built = await requestSketchBuild({source: cSrc, device, symbols: false,
                    compile: (code, board, type, language, options) =>
                        this.hostedCompileC(code, board, type, language, options, build.signal)});
                if (!build.current()) return;
                if (!built.bytes) throw new Error('The compiler returned an empty image.');
                name = 'sketch.hex';
                raw = new TextEncoder().encode(built.hex);
            } else {
                const out = await this.hostedCompileC(cSrc, target, format, 'c', {}, build.signal);
                if (!build.current()) return;
                name = out.filename;
                raw = Uint8Array.from(atob(out.base64), c => c.charCodeAt(0));
            }
            if (!raw.length) throw new Error('The compiler returned an empty image.');

            if (family === null) {
                await downloadImage(raw, name || `firmware.${format === 'bin' ? 'bin' : 'hex'}`);
                status = this.L.flashNeedsProgrammer(device);
                return;
            }
            if (noSerial && family !== 'isp') {
                await downloadImage(raw, name || `firmware.${format === 'bin' ? 'bin' : 'hex'}`);
                status = this.L.flashNoSerial;
                return;
            }

            const flasher = await import(/* webpackChunkName: "bw-flasher" */ '../../lib/flasher.js');
            if (!build.current()) return;
            const lines = [];
            const log = line => {
                if (!build.current()) return;
                lines.push(line);
                this.setState({output: lines.join('\n')});
            };

            if (family === 'isp') {
                // WebUSB, not Web Serial: a USBasp is a raw USB device.
                if (typeof navigator === 'undefined' || !navigator.usb) {
                    await downloadImage(raw, name || 'firmware.hex');
                    status = this.L.flashNoWebUsb;
                    return;
                }
                this.setState({status: this.L.flashIspHint});
                const device = await navigator.usb.requestDevice({filters: [{vendorId: 0x16c0}]});
                if (!build.current()) return;
                const done = await this.writeFirmwareWhenAvailable(build, () => {
                    this.setState({status: this.L.flashing});
                    return flasher.flashUsbasp(device, new TextDecoder().decode(raw), {log});
                });
                if (done) status = this.L.flashDone(done.bytes);
                return;
            }

            if (family === 'stm32') this.setState({status: this.L.flashStm32Boot});
            else if (family === 'stc') this.setState({status: this.L.flashColdBoot});
            else if (family === 'eeprom') this.setState({status: this.L.flashEepromHint});
            const port = await navigator.serial.requestPort();
            if (!build.current()) return;

            const done = await this.writeFirmwareWhenAvailable(build, async () => {
                if (family === 'stm32' || family === 'stc' || family === 'eeprom') {
                    if (family === 'stm32') await flasher.openStm32Port(port);
                    else await port.open({baudRate: 115200});
                    if (!build.current()) {
                        await port.close().catch(() => {});
                        return null;
                    }
                }
                if (family === 'stc') {
                    return flasher.flashStc(port, new TextDecoder().decode(raw), {
                        log, onPowerCycle: () => { if (build.current()) this.setState({status: this.L.flashColdBoot}); }
                    });
                }
                this.setState({status: this.L.flashing});
                if (family === 'stm32') return flasher.flashStm32(port, raw, {log});
                if (family === 'eeprom') return flasher.flashEeprom(port, raw, {log});
                const hex = new TextDecoder().decode(raw);
                return family === 'avr-mega' ? flasher.flashAvrMega(port, hex, {log}) : flasher.flashAvr(port, hex, {log});
            });
            if (done) status = this.L.flashDone(done.bytes);
        } catch (error) {
            const cancelled = error.name === 'NotFoundError' || /No (port|device) selected/i.test(error.message);
            status = cancelled ? this.L.flashNoPort : this.L.flashFail(error.message);
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    }

    async writeFirmwareWhenAvailable (build, write) {
        // A started erase/write has to finish. A replacement route may prepare
        // another image meanwhile, but cannot take over an active connection.
        if (!build.current()) return null;
        const previous = this._firmwareWrite;
        let release;
        const finished = new Promise(resolve => { release = resolve; });
        const slot = this._firmwareWrite = previous ? previous.then(() => finished) : finished;
        const {signal} = build;
        let cancel;
        try {
            if (previous) {
                const cancelled = new Promise(resolve => {
                    cancel = resolve;
                    signal.addEventListener('abort', cancel, {once: true});
                    if (signal.aborted) resolve();
                });
                await Promise.race([previous, cancelled]);
            }
            return build.current() ? await write() : null;
        } finally {
            if (cancel) signal.removeEventListener('abort', cancel);
            release();
            // The slot still includes the predecessor after an early cancel.
            // Releasing this caller must not let a third upload bypass it.
            slot.then(() => {
                if (this._firmwareWrite === slot) this._firmwareWrite = null;
            });
        }
    }

    // The project's hardware declarations. `vm.runtime.stc` is where they live while
    // a project is loaded (see loadProject above for why toJSON cannot carry them);
    // the toJSON read stays as a fallback for the day the VM does.
    currentStc () {
        const vm = this.props.vm;
        if (!vm) return null;
        if (vm.runtime && vm.runtime.stc) return vm.runtime.stc;
        try { return JSON.parse(vm.toJSON()).stc || null; } catch { return null; }
    }

    // Hardware-extension codegen options passed to generatePython/generateJavaScript.
    genOpts (lang = this.state.lang) {
        if (lang === 'javascript' && this.state.jsExecution === OWNED_CONSOLE_EXECUTION) {
            return {driver: 'shim', async: true, events: false, execution: OWNED_CONSOLE_EXECUTION};
        }
        if (lang === 'basic') return {profile: this.state.basicProfile, lineNumbers: this.state.basicLineNumbers};
        return {driver: this.state.driverMode, async: this.state.asyncMode, events: this.state.eventsMode};
    }

    // The portable pin library is a preference for the next explicit From
    // blocks action. Keep both authored text and existing generated views.
    setBasicPortableLibrary (enabled) {
        const request = {};
        this._deriveRequest = request;
        this.setState(state => {
            if (this._unmounted || this._deriveRequest !== request) return null;
            const patch = {basicPortableLibrary: Boolean(enabled)};
            const document = this.codeDocumentSnapshot(state);
            return {...patch, busy: false, codeDocument: {...document,
                generationOptions: this.codeGenerationOptions({...state, ...patch})}};
        });
    }

    // Other codegen-option changes regenerate the active code view.
    changeBasicLineNumbers (enabled) {
        const document = this.codeDocumentSnapshot();
        const patch = {basicLineNumbers: enabled, basicWarnings: [], basicGenerationFailed: false};
        if (document.lang !== 'basic') {
            this.setGenOpt(patch, {quiet: true});
            return;
        }
        try {
            const current = this.activeCode();
            const previous = this._basicNumberingEdit;
            const canUndo = previous?.result === current && previous.original !== current && previous.enabled !== enabled;
            const text = canUndo ? previous.original : editBasicLineNumbers(current, enabled);
            this._basicNumberingEdit = {result: text, original: current, enabled};
            this.setActiveCode(text, () => this.setGenOpt(patch, {quiet: true}));
        } catch (error) {
            this.setState({status: error.message});
        }
    }

    setGenOpt (patch, {quiet = false} = {}) {
        const request = {};
        this._deriveRequest = request;
        const lang = this.state.lang;
        const buffers = this.state.buffers;
        const vm = this.props.vm;
        const document = this.codeDocumentSnapshot();
        const ownsRequest = () => !this._unmounted && this._deriveRequest === request;
        const ownsEditor = state => ownsRequest() && state.lang === lang &&
            state.buffers === buffers && this.props.vm === vm;
        this.setState(state => ownsEditor(state) ? {...patch, codeDocument: {...document,
            generationOptions: this.codeGenerationOptions({...state, ...patch})}} : null, () => {
            if (!ownsRequest()) return;
            const src = document.code;
            if (!ownsEditor(this.state) || lang === document.lang || !src || !src.trim() ||
                this.standaloneBasicProfile(lang)?.guestLibrary) {
                this.setState(() => ownsRequest() ? {busy: false} : null);
                return;
            }
            this.setState({busy: true, ...(!quiet && {status: this.L.stRegen})});
            this.deriveBuffer(src, document.lang, lang).then(({code, error, diagnostics, options}) => {
                if (!ownsRequest()) return;
                this.setState(state => {
                    if (!ownsRequest()) return null;
                    if (!ownsEditor(state)) return {busy: false};
                    if (error) return {busy: false, status: error, conversionReport: diagnostics || null};
                    const next = addCodeProjection({...document, generationOptions: this.codeGenerationOptions(state)},
                        {lang, code, sourceRevision: document.revision, options: options || this.genOpts(lang),
                            diagnostics: diagnostics || null, runtime: this.codeRuntimeFor(lang, document.target)});
                    return {...this.withRetainedDrafts(this.codeDocumentState(next), state, lang), busy: false, status: '', output: null,
                        conversionReport: quiet ? state.conversionReport : diagnostics || null};
                });
            });
        });
    }

    // Lazily fetch the prebuilt Skulpt sources (~1 MB, only on the first Python
    // run) and cache the raw strings so both the main-thread injector and the
    // Worker builder can reuse them.
    async skulptSource () {
        if (this._skSrc) return this._skSrc;
        const [core, stdlib] = await Promise.all([
            import(/* webpackChunkName: "skulpt" */ '!!raw-loader!skulpt/dist/skulpt.min.js'),
            import(/* webpackChunkName: "skulpt-stdlib" */ '!!raw-loader!skulpt/dist/skulpt-stdlib.js')
        ]);
        this._skSrc = {core: core.default || core, stdlib: stdlib.default || stdlib};
        return this._skSrc;
    }

    // Skulpt's dist assumes a global `Sk`, so on the main thread we inject it as a
    // <script> rather than importing it as a module.
    async loadSkulpt () {
        if (window.Sk && window.Sk.configure) return window.Sk;
        const {core, stdlib} = await this.skulptSource();
        const inject = (src) => { const s = document.createElement('script'); s.text = src; document.head.appendChild(s); };
        inject(core); inject(stdlib);
        if (!window.Sk || !window.Sk.configure) throw new Error('Skulpt failed to load');
        return window.Sk;
    }

    async runJsMain (code, buf) {
        const log = (...a) => buf.push(a.map(x => (typeof x === 'string' ? x : JSON.stringify(x))).join(' ') + '\n');
        // With the simulated-board driver the emitted program is the MCU side of the board
        // contract, so it needs an actual board to drive — otherwise `_board()` stays null and
        // the program runs neutrally, which looks like the feature is broken.
        // Use the Circuit tab's board if it exists (one board, one truth), otherwise build one.
        const sharedBoard = this.props.vm && this.props.vm.runtime && this.props.vm.runtime.circuitBoard;
        const board = this.state.driverMode === 'simulator'
            ? (sharedBoard || await this.makeSimBoard(buf))
            : undefined;
        if (sharedBoard && this.state.driverMode === 'simulator') {
            buf.push('simulated board: using the Circuit tab\'s board.\n');
        }
        // eslint-disable-next-line no-new-func
        const fn = new Function('console', 'prompt', 'bwBoard', 'Math', code);
        // The program's `prompt(q)` must have its answer at once, and in the desktop/iOS app no
        // dialog can block (lib/native-dialog.js), so the program is replayed with the answers
        // collected so far (lib/replay-input.js); a Cancel reads as '' as it always did.
        const start = buf.length;
        await runWithReplayedInput(({prompt, random}) => {
            buf.length = start;
            fn({log, error: log, warn: log, info: log}, prompt, board, mathWithRandom(random));
        }, async q => (await promptAsync(q)) || '');
        if (board) this.reportSimBoard(board, buf);
    }

    // Build a board from the project's own PIN declarations (boundary C), so pressing Run on
    // an STC12 project simulates the circuit those declarations imply rather than nothing.
    async makeSimBoard (buf) {
        try {
            // Lazily imported, like skulpt and the compiler: the engine is only needed when
            // someone actually runs with the simulated-board driver, and the bundle is
            // already large enough that everything optional should stay out of the entry.
            const {BoardImpl, inferNetlist} =
                await import(/* webpackChunkName: "bw-board" */ 'bw-board');
            const stc = this.currentStc();
            if (!stc || !(stc.pins || []).length) {
                buf.push('simulated board: the project declares no PINs, so there is nothing to wire.\n');
                return undefined;
            }
            const {parts, nets, notes} = inferNetlist(stc);
            const board = new BoardImpl();
            board.setNetlist(parts, nets);
            board.setPower(true);
            for (const n of notes || []) buf.push(`board: ${n}\n`);
            this._simParts = parts;
            return board;
        } catch (e) {
            buf.push(`simulated board unavailable: ${e.message}\n`);
            return undefined;
        }
    }

    // Report what the circuit actually did. Without this the run is silent and the user has
    // no way to tell a working simulation from a no-op.
    reportSimBoard (board, buf) {
        try {
            for (const part of this._simParts || []) {
                if (part.kind === 'led') {
                    buf.push(`LED ${part.id}: ${(board.ledBrightness(part.id) * 100).toFixed(1)}% brightness\n`);
                } else if (part.kind === 'buzzer') {
                    const t = board.buzzerTone(part.id);
                    buf.push(`buzzer ${part.id}: ${t.on ? `${t.hz.toFixed(0)} Hz` : 'silent'}\n`);
                }
            }
        } catch (e) { buf.push(`board readout failed: ${e.message}\n`); }
    }

    async runPyMain (code, buf) {
        const Sk = await this.loadSkulpt();
        Sk.configure({
            output: (t) => buf.push(t),
            read: (f) => { if (Sk.builtinFiles && Sk.builtinFiles.files[f]) return Sk.builtinFiles.files[f]; throw new Error(`module ${f} not found`); },
            // A Promise is a Skulpt suspension (Sk.builtin.file.$readline, resumed by
            // asyncToPromise below), so `input()` waits for the in-app dialog; Cancel reads ''.
            inputfun: async (p) => (await promptAsync(p)) || '',
            inputfunTakesPrompt: true,
            __future__: Sk.python3
        });
        await Sk.misceval.asyncToPromise(() => Sk.importMainWithBody('<brickwright>', false, code, true));
    }

    bindCodeStopRuntime () {
        if (this.clearInAppSql) this._codeStopRuntime?.removeListener('PROJECT_LOADED', this.clearInAppSql);
        if (this._codeStopRuntime) this._codeStopRuntime.removeListener('PROJECT_STOP_ALL', this._onStopCodeRun);
        this._codeStopRuntime = this.props.vm && this.props.vm.runtime;
        if (this.clearInAppSql) this._codeStopRuntime?.on('PROJECT_LOADED', this.clearInAppSql);
        if (this._codeStopRuntime) this._codeStopRuntime.on('PROJECT_STOP_ALL', this._onStopCodeRun);
    }

    _onExplicitStopCodeRun = () => {
        // A VM stop is also emitted during Run. Only an explicit Stop cancels a pending compiler.
        const build = this._codeBuild;
        if (build) {
            this._codeBuild = null;
            build.controller.abort();
            if (!this._unmounted) this.setState(() => this._codeBuild ? null :
                {busy: false, status: '', ...(build.running && {running: false})});
        }
        this._asmBlinkBoot?.bootCompletion.cancel();
        if (this._basicCompileRequest) this.cancelBasicCompilation();
        this._cancelCodeTarget?.();
        if (this.state.blinkChoice) this.setState({blinkChoice: null});
        this.stopCodeRun();
    };

    stopCodeRun () {
        this._kim1BasicTerminal?.();
        const pending = globalThis.window?.__bwPendingMedia?.detail;
        if (pending && pending.codeRoute === this._codeRunRoute && (pending.firmware?.clearOnStop ||
            (pending.labwiredChip === MICROBIT_V2_LABWIRED_BOARD && pending.firmware?.device === 'microbit'))) delete window.__bwPendingMedia;
        if (this._codeBuild?.stopOnCodeStop) {
            this._codeBuild.controller.abort();
            this._codeBuild = null;
            this.setState({busy: false, status: ''});
        }
        if (this._sqliteRequest) this.stopInAppSql();
        if (this._pdp11DiskRequest?.controller) {
            this._pdp11DiskRequest.controller.abort();
            this.setState({pdp11DiskDownloading: false, showPdp11DiskDialog: false});
        }
        this._pdp11DiskRequest = null;
        this._compiledFileRequest = null;
        if (this._libraryBuild?.stopOnCodeStop) this.cancelLibraryBuild();
        const program = this.state.libraryProgram;
        if (program?.compilerTarget === 'kim1-cpm65' ||
            ((program?.language === 'pascal-m' || program?.basicProfile?.dialect === 'tiny-basic') &&
                !this._libraryProgramRun?.publishingTerminal)) {
            this.cancelLibraryProgramRun();
        }
        if (this._retroBasicRun) this.disposeCodeRun();
        if (this._picoSimRequest || this._picoSimStop) this.stopPicoSim();
        if (this._picoBasicHardware) {
            if (this.state.busy) this.closePicoBasicHardware();
            else this._picoBasicHardware.session?.terminal.send([3]);
        }
        if (this._codeSession) this._codeSession.stop();
        this._crispSdlRun?.session.stop();
    }

    disposeCodeRun () {
        this._kim1BasicTerminal?.();
        if (this._sqliteRequest) this.stopInAppSql();
        if (this._pdp11DiskRequest?.controller) {
            this._pdp11DiskRequest.controller.abort();
            this.setState({pdp11DiskDownloading: false, showPdp11DiskDialog: false});
        }
        this._pdp11DiskRequest = null;
        this._compiledFileRequest = null;
        this._ackConsoleUnmirror?.();
        const sdl = this._crispSdlRun;
        this._crispSdlRun = null;
        sdl?.session.dispose();
        if (sdl?.active && !this._unmounted) this.setState({running: false, codeSessionRunning: false, status: ''});
        const retro = this._retroBasicRun;
        const owned = this._codeRunRequest || this._codeSession || retro;
        const session = this._codeSession;
        // Revoke the component owner BEFORE cleanup callbacks or lazy loads can
        // publish. A subsequent run must not inherit this run's final output.
        const display = this._codeRunRequest?.display;
        this._codeRunRequest = null;
        this._codeSession = null;
        this._retroBasicRun = null;
        retro?.controller?.abort();
        if (retro?.frame != null) cancelAnimationFrame(retro.frame);
        display?.close();
        if (session) session.dispose();
        if (owned && !this._unmounted) this.setState(() => this._unmounted || this._codeRunRequest || this._retroBasicRun ? null : {
            running: false, codeSessionRunning: false, codeInput: null, codeInputValue: '', codeRunLabel: '',
            ...(retro && {status: ''})
        });
    }

    submitCodeInput (event, expectedInput = this.state.codeInput) {
        if (event) event.preventDefault();
        const session = this._codeSession;
        const input = this.state.codeInput;
        const request = this._codeRunRequest;
        if (this._unmounted || !request || this.props.vm !== request.vm ||
            !session || !input || input !== expectedInput || input.runId !== session.id) return;
        session.replyToInput(input.requestId, this.state.codeInputValue);
    }

    pythonProfiles (target = this.currentDevice()) {
        const usb = (typeof navigator !== 'undefined' && Boolean(navigator.serial)) ||
            (typeof window !== 'undefined' && Boolean(window.__TAURI__?.core));
        return pythonCodeProfiles(this.state.lang, target, usb);
    }

    otherPythonProfiles () {
        return pythonCodeProfileAlternatives(device => this.pythonProfiles(device), this.pythonProfiles());
    }

    selectPythonRunProfile (id) {
        if (id === '__all_profiles__') {
            this.setState(state => ({pythonProfileOverride: !state.pythonProfileOverride}));
            return;
        }
        if (this.pythonProfiles().some(profile => profile.id === id)) return this.applyPythonRunProfile(id);
        if (!this.state.pythonProfileOverride) return;
        const profile = this.otherPythonProfiles().find(candidate => candidate.id === id);
        if (profile) return this.setDevice(profile.device, {pythonProfile: id});
    }

    applyPythonRunProfile (id) {
        try { localStorage.setItem('bw-python-run-profile', id); } catch { /* session selection still works */ }
        return new Promise(resolve => this.setState({pythonRunProfile: id, pythonProfileOverride: false}, resolve));
    }

    // Console runs own their clicked source, lazy runtime load, worker and input.
    // A worker is a Stop/responsiveness boundary, not a complete security sandbox.
    // Owned generated programs register their task lifetime with the worker.
    async run () {
        const academyCheck = this._academyNextCheck || null;
        this._academyNextCheck = null;
        if (this.state.academy && this.academyOwnsDocument() &&
            this.academyContext()?.activity.kind === 'prediction' && !this.state.academy.result) return;
        if (!academyCheck) this._academyCheckRequestId = null;
        const lang = this.state.lang;
        const p5 = lang === 'pascal' && this.state.codeDocument?.pascal?.engine === 'pascal-p5';
        if (lang === 'pascal' && (!p5 || this.state.busy || this.state.running ||
            pascalRouteRefusal(this.state.codeDocument, this.codeDevice()))) return;
        this.disposeCodeRun();
        const document = this.codeDocumentSnapshot();
        const expectedRuntime = this.codeRuntimeFor(lang, document.target);
        const legacyMicrobitRuntime = expectedRuntime === 'microbit-micropython' && document.runtime === 'skulpt';
        if (document.runtime && document.runtime !== expectedRuntime && !legacyMicrobitRuntime) {
            this.setState({status: `The saved runtime ${document.runtime} is not available for this target. Source is preserved.`});
            if (academyCheck) this.finishAcademyCheck(academyCheck, {status: 'unavailable'});
            return;
        }
        if (lang === 'javascript' && this.state.libraryProgram?.interpreter === 'dojs') return this.runLibraryProgram();
        if (expectedRuntime === 'microbit-micropython') {
            return this.flashMicrobitSim({code: this.activeCode(), autostart: true});
        }
        // Both Pico destinations use the MicroPython document and the same
        // deployment protocol. The default is the RP2040 simulator.
        if ((lang === 'python' || lang === 'micropython') && this.currentDevice() === 'pico') {
            const source = this.activeCode();
            const profile = selectedPythonCodeProfile(this.pythonProfiles(document.target), this.state.pythonRunProfile);
            return profile.id === 'pico-usb' ? this.deployToPico(source) : this.runPicoSim(source);
        }
        const code = this.activeCode();
        const request = {vm: this.props.vm, lang, code, runtime: document.runtime,
            target: document.target, sourceRevision: document.revision};
        if (p5) {
            request.pascalDocument = this.state.codeDocument;
            request.display = window.bwMountCodeDisplay?.({console: true, output: ''});
        }
        this._codeRunRequest = request;
        const ownsRequest = () => !this._unmounted && this._codeRunRequest === request && this.props.vm === request.vm &&
            (!p5 || (this.state.codeDocument === request.pascalDocument && this.state.lang === 'pascal' && !this.codeDevice()));
        const python = lang === 'python' || lang === 'micropython';
        // Preserve the existing interactive board route until R4 provides the
        // shared worker/board bridge. It has no worker Stop guarantee; do not
        // silently replace its working board access with an empty worker stub.
        const legacySimulator = lang === 'javascript' && this.state.driverMode === 'simulator' &&
            !codeDocumentConversionRefusal(document, lang, code) &&
            /(^|[^.\w])prompt\s*\(/.test(code);
        this.setState(() => ownsRequest() ? {
            output: '', running: true, status: python ? this.L.stLoadingPy : '',
            codeSessionRunning: !legacySimulator, codeInput: null, codeInputValue: '',
            codeRunLabel: p5 ? 'Pascal-P5 1.4' : legacySimulator ? this.L.codeLegacySimulator :
                (python ? this.L.codeConsolePython : this.L.codeConsoleJs)
        } : null);
        if (legacySimulator) {
            const buf = [];
            try {
                if (/while\s*\(\s*true\s*\)/.test(code)) throw new Error(this.L.foreverLoop);
                await this.runJsMain(code, buf);
            } catch (error) { buf.push(String(error.message || error)); }
            if (!ownsRequest()) return;
            this.setState(() => ownsRequest() ? {
                output: buf.join('') || this.L.codeNoOutput, running: false, status: '', codeRunLabel: ''
            } : null);
            return;
        }
        const onOutput = output => {
            if (!ownsRequest() || this._codeSession !== session) return;
            request.display?.update({output});
            this.setState(() => ownsRequest() && this._codeSession === session ? {output} : null);
        };
        // Breakpoints on a Python console run: Skulpt pauses at them (a live
        // pause, see code-execution-workers.js), and the Code tab's debugger
        // owns the run until it ends.
        const pythonDebug = python && !academyCheck && this.state.ideBreakpoints?.length > 0 ?
            {breakpoints: [...this.state.ideBreakpoints]} : null;
        let ideAdapter = null;
        let ideHandle = null;
        const publishIde = () => { if (ideHandle && ideAdapter) ideHandle.publish(ideAdapter.read()); };
        const session = p5 ? createP5CodeSession({code, onOutput}) : createCodeExecutionSession({
            code,
            debug: pythonDebug,
            onDebugStop: publishIde,
            workerSource: python ? async () => {
                const sources = await this.skulptSource();
                if (ownsRequest() && this._codeSession === session) this.setState(() =>
                    ownsRequest() && this._codeSession === session ? {status: ''} : null);
                return createPythonWorkerSource(sources);
            } : JAVASCRIPT_WORKER_SOURCE,
            onOutput,
            onInput: input => {
                if (ownsRequest() && this._codeSession === session) this.setState(() =>
                    ownsRequest() && this._codeSession === session ? {codeInput: input, codeInputValue: ''} : null);
            }
        });
        this._codeSession = session;
        if (pythonDebug && session.debug) {
            const {createLineEventIdeAdapter} = await import('../../lib/bw-debug/line-event-ide-adapter.js');
            ideAdapter = createLineEventIdeAdapter({debug: session.debug, breakpoints: pythonDebug.breakpoints,
                source: this.codeSourceDebugIdentity(code, lang).id, route: this._codeRunRoute,
                onStop: () => session.stop()});
            ideHandle = codeIdeSessionFor(this.props.vm).register(ideAdapter);
            if (ownsRequest() && this._codeSession === session) this.setState({codeSessionDebugging: true});
        }
        const result = await session.promise;
        if (ideAdapter) {
            ideAdapter.end();
            publishIde();
            ideHandle.release();
            if (!this._unmounted) this.setState({codeSessionDebugging: false});
        }
        if (academyCheck) this.finishAcademyCheck(academyCheck, result);
        if (!ownsRequest() || this._codeSession !== session) return;
        this._codeSession = null;
        const note = result.status === 'timeout' ? this.L.codeTimeout :
            result.status === 'stopped' ? this.L.codeStopped :
                result.status === 'output-limit' ? this.L.codeOutputLimit : result.error;
        const output = result.output + (note ? `${result.output ? '\n' : ''}${note}` : '');
        request.display?.update({output});
        this.setState(() => ownsRequest() ? {
            output: output || this.L.codeNoOutput,
            running: false, status: '', codeSessionRunning: false, codeInput: null, codeInputValue: '', codeRunLabel: ''
        } : null);
    }
    /**
     * Run the Pico's MicroPython program IN THE SIMULATOR. Boots the pinned
     * firmware in rp2040js and installs main.py over createPicoRepl — the SAME
     * program, deployment protocol and reboot boundary the silicon path uses.
     * Refuses by name only when the firmware asset is absent.
     */
    async runPicoSim (pythonSource = null) {
        const src = typeof pythonSource === 'string' ? pythonSource : this.state.buffers.pseudocode || '';
        if (!src.trim()) return;
        this.stopPicoSim();
        const request = {};
        this._picoSimRequest = request;
        const controller = new AbortController();
        this._picoSimAbort = controller;
        const vm = this.props.vm;
        const target = this.currentDevice();
        const ownsRequest = () => !this._unmounted && this._picoSimRequest === request &&
            this.props.vm === vm && this.currentDevice() === target;
        this.setState({output: '', running: true, picoSimRunning: false, status: ''});
        try {
            let py = src;
            if (typeof pythonSource !== 'string') {
                const SB3Creator = (await this.lib()).default;
                if (!ownsRequest()) return;
                const creator = new SB3Creator();
                creator.parse(src);
                const r = creator.generateMicroPython();
                if (!r.ok) {
                    this.setState({running: false, status:
                        this.L.deployPicoFail((r.reasons || []).join('; ') || 'not expressible in MicroPython')});
                    return;
                }
                py = r.py;
            }
            const {startPicoSimRun} = await import(
                /* webpackChunkName: "pico-sim-run" */ '../../lib/pico-sim-run.js');
            const {loadPicoFirmware} = await import('../../lib/pico-firmware.js');
            if (!ownsRequest()) return;
            const fw = await loadPicoFirmware();
            if (!ownsRequest()) return;
            if (!fw) {
                this.setState({running: false, status: this.L.picoSimNoFirmware});
                return;
            }
            const stc = this.currentStc();
            const picoStc = String(stc?.device || '').toLowerCase() === target ? stc : {device: target, pins: []};
            let output = '';
            const listeners = new Set();
            if (typeof window !== 'undefined') {
                this._picoSimUnmirror = window.bwMirrorMachineTerminal?.({
                    title: 'Pico MicroPython',
                    subscribe: listener => {
                        listeners.add(listener);
                        listener(output);
                        return () => listeners.delete(listener);
                    }
                }, true);
            }
            const handle = await startPicoSimRun({
                image: fw.image,
                vm,
                stc: picoStc,
                live: typeof pythonSource === 'string',
                onOutput: text => {
                    if (!ownsRequest()) return;
                    output = (output + text).slice(-65536);
                    for (const listen of listeners) listen(output);
                    this.setState(() => ownsRequest() ? {output} : null);
                },
                py,
                signal: controller.signal,
                onStatus: s => { if (ownsRequest()) this.setState({status: s}); },
                onError: e => { if (ownsRequest()) this.setState({status:
                    this.L.deployPicoFail(e && e.message ? e.message : String(e))}); }
            });
            if (!ownsRequest()) { handle.stop(); return; }
            this._picoSimStop = handle.stop;
            this.setState({picoSimRunning: true});
        } catch (e) {
            if (!ownsRequest()) return;
            this._picoSimStop = null;
            this._picoSimUnmirror?.();
            this._picoSimUnmirror = null;
            this.setState({running: false, picoSimRunning: false, status:
                this.L.deployPicoFail(e && e.message ? e.message : String(e))});
        }
    }

    /** Stop a live Pico simulator run: interrupt the program and tear the run
     *  down (the RUN board dies with it, the canvas rebinds to the designer). */
    stopPicoSim () {
        this._picoSimRequest = null;
        this._picoSimUnmirror?.();
        this._picoSimUnmirror = null;
        if (this._picoSimAbort) {
            this._picoSimAbort.abort();
            this._picoSimAbort = null;
        }
        if (this._picoSimStop) {
            try { this._picoSimStop(); } catch { /* teardown must not throw at the user */ }
            this._picoSimStop = null;
        }
        if (!this._unmounted) this.setState({running: false, picoSimRunning: false, status: this.L.picoSimStopped});
    }

    // Flash the micro:bit simulator with the current MicroPython code.
    // Activates the simulator pane (stage-header dock='microbit') and posts
    // the code via the CustomEvent bus; the MicrobitSimPane picks it up.
    // Open the SPIKE arena (spike-arena-pane.jsx) in the right column. The
    // program reaches it through the virtual SPIKE hub, not through this call.
    openSpikeArena () {
        const values = {'bw-right-pane-hidden': '0', 'bw-debug-dock': 'spikearena'};
        try { Object.entries(values).forEach(([k, v]) => localStorage.setItem(k, v)); } catch { /* noop */ }
        Object.entries(values).forEach(([k, v]) => {
            window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key: k, value: v}}));
        });
    }

    beginSpikeCodeRun () {
        const route = this._codeRunRoute;
        const previous = this._spikeCodeRun;
        previous?.cancelConversion();
        if (previous?.stopBeforeReplacement) {
            try { previous.stop(); } catch { /* the old VM may already be disposed */ }
        }
        const run = {cancelled: false, pending: true};
        this._spikeCodeRun = run;
        const owns = () => !this._unmounted && this._spikeCodeRun === run && this._codeRunRoute === route;
        run.current = () => owns() && !run.cancelled;
        run.publish = patch => { if (owns()) this.setState(() => owns() ? patch : null); };
        run.finish = () => {
            if (!run.pending) return;
            run.pending = false;
            run.publish({busy: false});
        };
        run.cancelConversion = () => {
            if (!run.conversion) return;
            if (this._conversionRequest === run.conversion) this._conversionRequest = null;
            if (this._conversionProjectLoad === run.conversion) this._conversionProjectLoad = null;
        };
        run.onStopReady = (stop, stopBeforeReplacement = false) => {
            if (run.current()) Object.assign(run, {stop, stopBeforeReplacement});
        };
        this._spike3Stop = async () => {
            if (!run.current()) return;
            run.cancelled = true;
            run.cancelConversion();
            run.finish();
            run.publish({spike3Running: false, status: this.L.spike3Stopped});
            try {
                await Promise.resolve();
                if (owns()) await run.stop?.();
            } catch (error) {
                run.publish({status: error.message});
            }
        };
        run.publish({busy: true, spike3Running: false, spike3Log: []});
        return run;
    }

    cancelSpikeCodeRun () {
        const run = this._spikeCodeRun;
        this._spikeCodeRun = null;
        this._spike3Stop = null;
        run.cancelConversion();
        // The registered stop belongs to the exact session that the old run acquired.
        try { Promise.resolve(run.stop?.()).catch(() => {}); } catch { /* the old session may already be disposed */ }
        if (!this._unmounted) this.setState({
            ...(run.pending && {busy: false}), spike3Running: false, spike3Log: [], status: ''
        });
    }

    async spikeCodeArena (run, name) {
        const deadline = Date.now() + 15000;
        while (run.current() && !window.__bwSpikeArena?.bridge && Date.now() < deadline) {
            await new Promise(resolve => setTimeout(resolve, 50));
        }
        if (!run.current()) return null;
        const pane = window.__bwSpikeArena?._pane;
        if (!pane?.bridge || pane.disposed) throw new Error(`Open the SPIKE arena before running ${name}`);
        return pane;
    }

    async startSpikeCodeFirmware (run, pane, {source = null, running, completed, failure}) {
        const current = () => run.current() && !pane.disposed && window.__bwSpikeArena?._pane === pane;
        if (!current()) return;
        const feedback = createCodeRunFeedback(run.publish, {running, completed, stopped: this.L.spike3Stopped});
        const callbacks = Object.fromEntries(Object.entries(feedback.callbacks).map(([name, callback]) =>
            [name, (...args) => { if (current()) return callback(...args); }]));
        const started = await pane.startFirmware(null, {source, ...callbacks, isCurrent: current, onStopReady: run.onStopReady,
            onOutput: output => {
                if (current()) run.publish({spike3Log: [{kind: 'out', text: output.text + (output.truncated ? '\n… output truncated' : '')}]});
            }});
        if (!current()) return;
        if (started === false) { feedback.requestStop(); return; }
        if (!pane.firmwareSession) throw new Error(pane.state.message || failure);
        feedback.started();
    }

    async runOnNuttxPython () {
        const source = this.activeCode();
        const run = this.beginSpikeCodeRun();
        try {
            this.openSpikeArena();
            const pane = await this.spikeCodeArena(run, 'firmware');
            if (!pane || !run.current()) return;
            await new Promise(resolve => pane.setState({execution: 'nuttx'}, resolve));
            await this.startSpikeCodeFirmware(run, pane, {source,
                running: 'Python running in full NuttX firmware.', completed: 'Python firmware program completed.',
                failure: 'Full NuttX firmware could not start'});
        } catch (error) {
            if (run.current()) run.publish({spike3Running: false, status: error.message});
        } finally {
            run.finish();
        }
    }

    // New MicroPython execution glue: BSD-3-Clause, (c) 2026 Brickwright contributors.
    async runOnMicroPythonImage () {
        const source = this.activeCode();
        const run = this.beginSpikeCodeRun();
        try {
            this.openSpikeArena();
            const {encodeSource} = await import('../../lib/spike-micropython/raw-repl.js');
            if (!run.current()) return;
            encodeSource(source);
            const pane = await this.spikeCodeArena(run, 'MicroPython');
            if (!pane || !run.current()) return;
            await pane.stopProgram();
            if (!run.current() || pane.disposed || window.__bwSpikeArena?._pane !== pane) return;
            await new Promise(resolve => pane.setState({execution: 'micropython',
                topology: pane.state.sandbox && pane.state.topology === 'six-motors' ? 'six-motors' : 'default'}, resolve));
            const current = () => run.current() && !pane.disposed && window.__bwSpikeArena?._pane === pane;
            if (!current()) return;
            if (!pane.state.microImageSelected && !await pane.chooseMicroPythonImage({isCurrent: current})) {
                if (current()) run.publish({status: 'Image selection cancelled.'});
                return;
            }
            await this.startSpikeCodeFirmware(run, pane, {source,
                running: 'Python running in the local MicroPython image.', completed: 'MicroPython program completed.',
                failure: 'MicroPython could not start'});
        } catch (error) {
            if (run.current()) run.publish({spike3Running: false, status: error.message});
        } finally {
            run.finish();
        }
    }

    async runOnSpikeFirmware () {
        const run = this.beginSpikeCodeRun();
        try {
            this.openSpikeArena();
            const compilation = this.compile({strict: true});
            run.conversion = this._conversionRequest;
            const applied = await compilation;
            if (!run.current() || !applied?.isCurrent()) return;
            run.publish({busy: true});
            const pane = await this.spikeCodeArena(run, 'firmware');
            if (!pane || !run.current() || !applied.isCurrent()) return;
            await new Promise(resolve => pane.setState({execution: pane.state.execution === 'nuttx' ? 'nuttx' : 'program'}, resolve));
            if (!applied.isCurrent()) return;
            await this.startSpikeCodeFirmware(run, pane, {
                running: 'Code program running in ARM firmware.', completed: 'Firmware program completed.',
                failure: 'Firmware could not start'});
        } catch (error) {
            if (run.current()) run.publish({spike3Running: false, status: error.message});
        } finally {
            run.finish();
        }
    }

    async runOnSpike3 () {
        const code = this.activeCode();
        if (!isSpike3Program(code)) return;
        const run = this.beginSpikeCodeRun();
        const log = [];
        const push = (kind, text) => {
            if (!run.current()) return;
            log.push({kind, text});
            run.publish({spike3Log: log.slice()});
        };
        try {
            const {readPython} = await import(/* webpackChunkName: "sb3-creator-readers" */ '../../lib/robot-lab-pseudocode.js');
            if (!run.current()) return;
            const report = readPython(code);
            if (report.unsupported?.length) push('err', this.L.spike3Unsupported(report.unsupported.length));
            (report.unsupported || []).forEach(item => push('err', `# unsupported: ${item}`));
            (report.notes || []).forEach(note => push('note', `${this.L.spike3Note}: ${note}`));
            const compilation = this.compile({strict: ['program', 'nuttx'].includes(window.__bwSpikeArena?._pane?.state.execution)});
            run.conversion = this._conversionRequest;
            const applied = await compilation;
            if (!run.current() || !applied?.isCurrent()) return;
            run.publish({busy: true});
            let completed = false;
            const result = await runSpike3OnVirtualHub(this.props.vm, {
                isCurrent: () => run.current() && applied.isCurrent(), onStopReady: run.onStopReady,
                onPrint: text => push('out', String(text)),
                onCompleted: () => {
                    completed = true;
                    if (run.current()) run.publish({spike3Running: false, status: 'Firmware program completed.'});
                }
            });
            if (!run.current() || result.reason === 'cancelled') return;
            if (!result.ok) {
                push('err', result.reason === 'firmware' ? result.detail : result.reason === 'no-hub' ?
                    this.L.spike3NoHub : `${this.L.spike3NoConnect} ${result.detail || ''}`.trim());
                return;
            }
            if (!completed) run.publish({spike3Running: true, status: this.L.spike3Running});
        } catch (error) {
            push('err', error.message);
        } finally {
            run.finish();
        }
    }

    stopSpike3 () {
        this._spike3Stop?.();
    }

    syncMicrobitSensorSource () {
        const runtime = this.props.vm?.runtime;
        if (!runtime) return;
        const {device, lang} = this._codeRunRoute || {};
        const isBoardPython = ['microbit', 'calliopemini'].includes(device) &&
            ['pseudocode', 'python', 'micropython'].includes(lang);
        const source = (isBoardPython && this.state.buffers[lang === 'pseudocode' ? 'micropython' : lang]) || '';
        if (source === (runtime.bwMicrobitSensorSource || '')) return;
        runtime.bwMicrobitSensorSource = source;
        window.dispatchEvent(new CustomEvent('bw-microbit-sensor-source', {detail: runtime}));
    }

    _onMicrobitRunRequest (event) {
        this.flashMicrobitSim(event && event.detail);
    }

    flashMicrobitSim (options = {}) {
        const code = options.code ?? this.state.buffers.micropython;
        if (!code || !code.trim() || /^# ===/.test(code)) return;
        this.publishMicrobitFlash({code, autostart: Boolean(options.autostart)});
    }

    publishMicrobitFlash (request) {
        const detail = {...request, codeRoute: this._codeRunRoute};
        this._activeMicrobitFlash = detail;
        // The dock may be opening on the same click. The pane also consumes
        // this request on mount, before its flash listener was available.
        window.__bwMicrobitPendingFlash = detail;
        const values = {
            'bw-hide-stage': '1',
            'bw-right-pane-hidden': '0',
            'bw-debug-dock': 'microbit',
            'bw-stage-circuit': '1'
        };
        try { Object.entries(values).forEach(([key, value]) => localStorage.setItem(key, value)); } catch { /* private mode */ }
        Object.entries(values).forEach(([key, value]) => {
            window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}));
        });
        if (this._activeMicrobitFlash === detail) window.dispatchEvent(new CustomEvent('bw-microbit-flash', {detail}));
    }

    clearCodeMicrobitFlash () {
        const detail = this._activeMicrobitFlash;
        this._activeMicrobitFlash = null;
        if (window.__bwMicrobitPendingFlash === detail) delete window.__bwMicrobitPendingFlash;
        window.dispatchEvent(new CustomEvent('bw-microbit-unload', {detail}));
        let dock;
        try {
            dock = localStorage.getItem('bw-debug-dock');
            if (dock === 'microbit') localStorage.setItem('bw-debug-dock', 'right');
        } catch { /* use the current dock when storage is unavailable */ }
        if (dock === 'microbit') window.dispatchEvent(new CustomEvent('bw-settings-change', {
            detail: {key: 'bw-debug-dock', value: 'right'}
        }));
    }

    // Debug on the simulator: regenerate the MicroPython as a LINE-LEVEL trace
    // build — `generateMicroPython(project, {trace:true, breakpoints})` installs
    // a sys.settrace hook that prints RS(0x1e)L line markers over serial and
    // HALTS at breakpoint lines, dumping real locals (\x1eV) and the call stack
    // (\x1eK). The sim pane loads the settrace-enabled debug firmware and gets
    // the `lineMap` (python line -> block id) to highlight the live block and
    // drive step/continue (microbit-sim-pane.jsx, microbit-debug.js).
    // Breakpoints are the block ids the user right-clicked (bw-debug/breakpoints.js,
    // reused unchanged); the codegen bakes them to a line set.
    _setDebugLevel (lv) {
        const level = lv === 'line' ? 'line' : 'block';
        this.setState({debugLevel: level});
        try { localStorage.setItem('bw-microbit-debug-level', level); } catch { /* noop */ }
    }

    /** Typed MicroPython runs under the line tracer with its own line numbers. */
    async flashMicrobitSimDebugAuthored () {
        const lang = this.state.lang;
        const source = this.activeCode();
        const build = this.beginCodeBuild(() => this.state.lang === lang ? this.activeCode() : null);
        if (!build) return;
        this.setState({busy: true});
        let status;
        try {
            const {withAuthoredTrace} = await import('../../lib/micropython-source-trace.js');
            if (!build.current()) return;
            const traced = withAuthoredTrace(source, {breakpoints: this.state.ideBreakpoints});
            if (!build.current()) return;
            this.publishMicrobitFlash({code: traced.code, trace: true, lineMap: traced.lineMap,
                authoredSource: this.codeSourceDebugIdentity(source, lang)});
        } catch (error) {
            status = this.L.stError(error.message);
        } finally {
            if (build.finish()) this.setState({busy: false, ...(status !== undefined && {status})});
        }
    }

    async flashMicrobitSimDebug () {
        if (this.state.busy) return;
        // An authored MicroPython document debugs the text the user typed,
        // not Python regenerated from blocks.
        if (this.typedMicrobitPython()) return this.flashMicrobitSimDebugAuthored();
        const vm = this.props.vm;
        const stage = vm.runtime?.getTargetForStage?.();
        const level = this.state.debugLevel;
        const line = level === 'line';
        const build = this.beginCodeBuild(() => this.state.debugLevel === level &&
            vm.runtime?.getTargetForStage?.() === stage ? this.state.buffers[this.state.lang] : null);
        if (!build) return;
        this.setState({busy: true});
        let status;
        try {
            const project = JSON.parse(vm.toJSON());
            let breakpoints = [];
            try {
                const bp = await import(/* webpackChunkName: "bw-debug" */ '../../lib/bw-debug/breakpoints.js');
                breakpoints = bp.listBreakpoints ? bp.listBreakpoints() : [];
            } catch { /* allow debugging without breakpoints */ }
            if (!build.current()) return;
            const SB3Creator = (await this.lib()).default;
            if (!build.current()) return;
            const result = new SB3Creator().generateMicroPython(project,
                line ? {trace: true, breakpoints} : {debug: true, breakpoints});
            if (!result.ok) {
                status = this.L.stError((result.reasons || []).join(' · '));
                return;
            }
            this.publishMicrobitFlash(line
                ? {code: result.py, trace: true, lineMap: result.lineMap || {}}
                : {code: result.py, debug: true, positions: result.positions || [], procNames: result.procNames || []});
        } catch (error) {
            status = this.L.stError(error.message);
        } finally {
            if (build.finish()) this.setState({busy: false, ...(status !== undefined && {status})});
        }
    }

    // Run BASIC on the real emulated machine.
    // 6502 profile → BasicMachineRunner (pump ms), BBC profile → BbcZ80Runner (pump steps).
    /**
     * Compile the NQC buffer to an .rcx image.
     *
     * `runtime.nqcCompile` is installed by lib/nqc-runtime-hook.js and runs a
     * vendored MPL-2.0 build of NQC in the browser, so this needs no network.
     * A host without it gets a named refusal rather than a silent no-op —
     * there is no hosted fallback HERE on purpose: the RCX extension has one
     * for its own blocks, and duplicating it in the editor would mean two
     * places to keep in step.
     */
    /**
     * Hand a binary to the browser as a download. saveCodeFile() does this for
     * TEXT and cannot be reused: it takes the active buffer and a MIME from
     * CODE_FILES, and an .rcx is neither.
     */
    saveBlob (bytes, name, mime, options) {
        return downloadBlob(name, new Blob([bytes], {type: mime}), options);
    }

    async _compileNqc () {
        const source = (this.state.buffers.nqc || '').trim();
        if (!source) return {ok: false, log: this.L.nqcEmpty};
        const runtime = this.props.vm && this.props.vm.runtime;
        const compile = runtime && runtime.nqcCompile;
        if (typeof compile !== 'function') return {ok: false, log: this.L.nqcNoCompiler};
        try {
            return await compile.call(runtime, source, 'RCX2');
        } catch (e) {
            return {ok: false, log: String((e && e.message) || e)};
        }
    }

    async compileNqcToFile () {
        if (this.state.busy) return;
        const build = this.beginCodeBuild(() => this.state.buffers.nqc || '', {allowLanguageSwitch: true});
        if (!build) return;
        this.setState({busy: true, status: ''});
        let status;
        try {
            const out = await this._compileNqc();
            if (!build.current()) return;
            status = out.log;
            if (!out.ok) return;
            await this.saveBlob(out.bytes, 'program.rcx', 'application/octet-stream', {isCurrent: build.current});
            status = `${out.bytes.length} bytes`;
        } catch (error) {
            status = this.L.stError(error.message);
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    }

    async sendNqcToBrick () {
        if (this.state.busy) return;
        const build = this.beginCodeBuild(() => this.state.buffers.nqc || '', {allowLanguageSwitch: true});
        if (!build) return;
        const runtime = this.props.vm?.runtime;
        this.setState({busy: true, status: ''});
        let status;
        try {
            const out = await this._compileNqc();
            if (!build.current()) return;
            status = out.log;
            if (!out.ok) return;
            const send = runtime?.rcxDownload;
            if (typeof send !== 'function') {
                await this.saveBlob(out.bytes, 'program.rcx', 'application/octet-stream', {isCurrent: build.current});
                status = this.L.nqcNoTower;
                return;
            }
            await this.writeFirmwareWhenAvailable(build, async () => {
                const result = await send.call(runtime, out.bytes, {programSlot: 0});
                status = result?.ok ? this.L.nqcSent : String(result?.log || 'download failed');
            });
        } catch (error) {
            status = this.L.stError(error.message);
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    }

    // Keep engine loading behind an overridable method so lifecycle tests can
    // hold the actual editor at the same asynchronous boundary as a cold tab.
    async loadCrispBasicRunner () {
        return import(/* webpackChunkName: "crispbasic-runner" */ '../../lib/crispbasic-runner.js');
    }

    chooseCodeTarget (title, options) {
        this._cancelCodeTarget?.();
        if (this._unmounted || this.props.isVisible === false || !options.length) return Promise.resolve(null);
        const {vm} = this.props;
        const {buffers, codeDocument, lang} = this.state;
        const route = this._codeRunRoute;
        const isCurrent = () => !this._unmounted && this.props.isVisible !== false && this.props.vm === vm &&
            this.state.buffers === buffers && this.state.codeDocument === codeDocument && this.state.lang === lang &&
            this._codeRunRoute === route;
        return new Promise(resolve => {
            const finish = value => {
                if (this._cancelCodeTarget !== cancel) return;
                const accepted = isCurrent() && options.some(option => option.id === value);
                this._cancelCodeTarget = null;
                if (!this._unmounted) this.setState({codeTargetDialog: null});
                resolve(accepted ? value : null);
            };
            const cancel = () => finish(null);
            this._cancelCodeTarget = cancel;
            this.setState({actionsOpen: false, codeTargetDialog: {title, options, finish, isCurrent}});
        });
    }

    renderCodeTargetDialog () {
        const dialog = this.state.codeTargetDialog;
        if (!dialog || this.props.isVisible === false) return null;
        const de = pickLocale(this.props.locale) === 'de';
        return createPortal(<dialog aria-label={dialog.title} data-testid="bw-code-target-dialog"
            ref={node => { if (node && !node.open) node.showModal(); }}
            onCancel={event => { event.preventDefault(); dialog.finish(null); }}>
            <form onSubmit={event => {
                event.preventDefault();
                dialog.finish(new FormData(event.currentTarget).get('machine'));
            }} style={{display: 'grid', gap: 12, maxWidth: 'min(440px, 85vw)'}}>
                <strong>{dialog.title}</strong>
                <select name="machine" aria-label={de ? 'Kompatible Maschine' : 'Compatible machine'} autoFocus
                    defaultValue={dialog.options[0]?.id}>
                    {dialog.options.map(option => <option key={option.id} value={option.id}>{option.label}</option>)}
                </select>
                <div style={{display: 'flex', gap: 8, justifyContent: 'flex-end'}}>
                    <button type="button" onClick={() => dialog.finish(null)}>{de ? 'Abbrechen' : 'Cancel'}</button>
                    <button type="submit">{de ? 'Weiter' : 'Continue'}</button>
                </div>
            </form>
        </dialog>, document.body);
    }

    preparePdp11DiskRequest () {
        this._pdp11DiskRequest?.controller?.abort();
        this._pdp11DiskRequest = {selection: this._codeRunRoute, controller: new AbortController()};
        if (this.state.pdp11DiskDownloading) this.setState({pdp11DiskDownloading: false});
        return this._pdp11DiskRequest;
    }

    choosePdp11Disk () {
        this.preparePdp11DiskRequest();
        this.pdp11DiskPicker?.click();
    }

    renderPdp11DiskDialog () {
        if (!this.state.showPdp11DiskDialog || this.codeDevice() !== PDP11_DEVICE || this.props.isVisible === false) return null;
        const de = pickLocale(this.props.locale) === 'de';
        const title = de ? 'UNIX-V7-Abbild laden' : 'Load UNIX V7 disk';
        const close = () => this.setState({showPdp11DiskDialog: false});
        return createPortal(<dialog aria-label={title} data-testid="bw-pdp11-disk-dialog"
            ref={node => { if (node && !node.open) node.showModal(); }}
            onCancel={event => { event.preventDefault(); close(); }}
            style={{maxWidth: 'min(540px, 85vw)'}}>
            <form style={{display: 'grid', gap: 12}} onSubmit={event => {
                event.preventDefault();
                if (!remoteMachineImagesAllowed() || !new FormData(event.currentTarget).has('acceptLicense')) return;
                this.preparePdp11DiskRequest();
                close();
                this.loadPdp11Disk(null, true);
            }}>
                <strong>{title}</strong>
                <span>{de ? 'Originales RL02-Paket aus der Media Lab-Bibliothek.' : 'Original RL02 kit from Media Lab.'}</span>
                <details>
                    <summary>{de ? 'Ancient UNIX-Lizenz lesen' : 'Read the Ancient UNIX license'}</summary>
                    <pre style={{whiteSpace: 'pre-wrap', maxHeight: '40vh', overflow: 'auto'}}>{PDP11_LICENSE}</pre>
                </details>
                {remoteMachineImagesAllowed() && <label>
                    <input type="checkbox" name="acceptLicense" required />{' '}
                    {de ? 'Ich akzeptiere die Ancient UNIX-Lizenz.' : 'I accept the Ancient UNIX license.'}
                </label>}
                <div style={{display: 'flex', flexWrap: 'wrap', gap: 8}}>
                    {remoteMachineImagesAllowed() && <button type="submit" data-testid="bw-pdp11-download-disk">
                        {de ? 'Aus Media Lab laden' : 'Download from Media Lab'}
                    </button>}
                    <button type="button" data-testid="bw-pdp11-import-disk" onClick={() => {
                        this.choosePdp11Disk();
                        close();
                    }}>{de ? 'Lokales Abbild öffnen' : 'Open local disk'}</button>
                    <button type="button" onClick={close}>{de ? 'Abbrechen' : 'Cancel'}</button>
                </div>
            </form>
        </dialog>, document.body);
    }

    async loadPdp11Disk (file, hosted = false) {
        const request = this._pdp11DiskRequest;
        if (!request || request.started) return;
        const current = () => !this._unmounted && this._pdp11DiskRequest === request &&
            this._codeRunRoute === request.selection && this.codeDevice() === PDP11_DEVICE;
        try {
            if ((!file && !hosted) || !current()) return;
            request.started = true;
            if (hosted) this.setState({pdp11DiskDownloading: true});
            const disk = hosted ? await downloadPdp11Disk(request.controller.signal) : await readPdp11Disk(file);
            if (!current()) return;
            this._pdp11Disk = disk;
            this.setState({pdp11DiskLoaded: true, status: ''});
        } catch (error) {
            if (current()) this.setState({status: this.L.stError(error.message)});
        } finally {
            if (this._pdp11DiskRequest === request) {
                this._pdp11DiskRequest = null;
                if (hosted && !this._unmounted) this.setState({pdp11DiskDownloading: false});
            }
        }
    }

    async runGPascal () {
        const {codeDocument, lang, busy, running} = this.state;
        const device = this.codeDevice();
        if (busy || running || lang !== 'pascal' || codeDocument?.pascal?.engine !== 'gpascal' ||
            pascalRouteRefusal(codeDocument, device)) return;
        const source = this.activeCode();
        const vm = this.props.vm;
        const codeRoute = this._codeRunRoute;
        const controller = new AbortController();
        const {signal} = controller;
        let session;
        const matchesSource = () => this.state.lang === 'pascal' && this.state.codeDocument?.pascal?.engine === 'gpascal' &&
            this.activeCode() === source;
        const build = {signal, stopOnCodeStop: true, matchesSource, abort: () => {
            controller.abort();
            session?.reset();
        }};
        this._libraryBuild = build;
        const isCurrent = () => !this._unmounted && !signal.aborted && this.props.vm === vm &&
            this._codeRunRoute === codeRoute && this.codeDevice() === device && matchesSource();
        this.setState({busy: true, output: null, status: 'G-Pascal · VIA'});
        try {
            gPascalSource(source);
            const machines = (await getMachineStore().list()).filter(config =>
                config.machine === 'gpascal' && config.executionMode !== 'wired' && config.slots?.rom?.url &&
                (!config.slots.rom.sha256 || config.slots.rom.sha256.toLowerCase() === GPASCAL_ROM_SHA256));
            if (!isCurrent()) return;
            if (!machines.length) throw new Error('Import a G-Pascal v4.07 ROM in Code or File → Machines.');
            const selected = machines.length === 1 ? machines[0].id :
                await this.chooseCodeTarget('G-Pascal v4.07', machines.map(config => ({id: config.id, label: config.title || config.id})));
            if (!selected || !isCurrent()) return;
            const rom = machines.find(config => config.id === selected).slots.rom;
            const config = {title: 'G-Pascal v4.07', machine: 'gpascal', executionMode: 'functional',
                slots: {rom: {url: rom.url, sha256: GPASCAL_ROM_SHA256}}};
            await runMachineConfig(config, {isCurrent, signal, codeRoute, awaitBoot: true, controllerConsole: true,
                onGPascalReady: attached => { session = attached; }});
            if (!isCurrent()) return;
            if (!session) throw new Error('The G-Pascal board did not attach.');
            setCircuitView({fullWidth: false, dock: 'controller'});
            await session.run(source, {signal, isCurrent});
            if (isCurrent()) this.setState({status: ''});
        } catch (error) {
            if (isCurrent()) this.setState({status: this.L.stError(error.message)});
        } finally {
            this.finishLibraryBuild(build, isCurrent);
        }
    }

    // Export the authored Pascal (Save code as… keeps the editable source) as
    // a desktop C project. The offline Pascual worker translates exactly the
    // text the project stores; the project and code document are only read.
    // Editing or Stop invalidates the translation, as in the standalone editor.
    async exportPascualDesktopC () {
        const {lang, busy, running} = this.state;
        if (busy || running || lang !== 'pascal') return;
        const source = this.activeCode();
        const vm = this.props.vm;
        const controller = new AbortController();
        const matchesSource = () => this.state.lang === 'pascal' && this.activeCode() === source;
        const build = {signal: controller.signal, stopOnCodeStop: true, matchesSource, abort: () => controller.abort()};
        this._libraryBuild = build;
        const isCurrent = () => !this._unmounted && !controller.signal.aborted && this._libraryBuild === build &&
            this.props.vm === vm && matchesSource();
        recordDiagnostic('code', 'pascual export started', {action: PASCUAL_EXPORT_ACTION, bytes: source.length});
        this.setState({busy: true, output: null, status: 'Pascual → desktop C · translating offline'});
        try {
            const exported = await exportPascalDesktopC({source, projectTitle: this.props.exportProjectTitle,
                signal: controller.signal});
            if (!isCurrent()) return;
            await downloadBlob(exported.filename, new Blob([exported.bytes], {type: 'application/zip'}));
            recordDiagnostic('code', 'pascual export finished', {action: PASCUAL_EXPORT_ACTION, ...exported.receipt});
            if (isCurrent()) this.setState({output: pascualExportSummary(exported), status: 'Pascual → desktop C · exported'});
        } catch (error) {
            recordDiagnostic('code', 'pascual export failed', {action: PASCUAL_EXPORT_ACTION, code: error.code,
                line: error.diagnostic?.line ?? null, column: error.diagnostic?.column ?? null});
            if (isCurrent()) this.setState({output: error.message, status: this.L.stError(error.diagnostic ?
                `Pascual translation failed at main.pas:${error.diagnostic.line ?? '?'}` : error.message)});
        } finally {
            this.finishLibraryBuild(build, isCurrent);
        }
    }

    async importGPascalRom (file) {
        const vm = this.props.vm;
        const owns = () => !this._unmounted && this.props.vm === vm && this.state.codeDocument?.pascal?.engine === 'gpascal';
        try {
            if (file.size !== 32768) throw new Error('G-Pascal v4.07 requires a 32,768-byte ROM.');
            const {sha256Hex} = await import('../../lib/bw-machines/activate.js');
            const bytes = new Uint8Array(await file.arrayBuffer());
            if (await sha256Hex(bytes) !== GPASCAL_ROM_SHA256) throw new Error('G-Pascal v4.07 ROM checksum mismatch.');
            if (!owns()) return;
            const url = 'data:application/octet-stream;base64,' + btoa(String.fromCharCode(...bytes));
            await getMachineStore().put({id: 'gpascal-v407-local', title: 'G-Pascal v4.07', machine: 'gpascal',
                executionMode: 'functional', slots: {rom: {url, sha256: GPASCAL_ROM_SHA256}}});
            if (owns()) this.setState({status: 'G-Pascal v4.07 · ROM ready'});
        } catch (error) {
            if (owns()) this.setState({status: this.L.stError(error.message)});
        }
    }

    async runCrispLibCircuit () {
        const {lang, busy, running, buffers} = this.state;
        const source = this.activeCode();
        const runtime = this.props.vm?.runtime;
        const board = runtime?.circuitBoard;
        if (busy || running || !source.trim() || !board) return;
        if (lang === 'basic') return this.runCrispBasic(source, null, true);
        if (![ACK_BASIC_PROFILE, 'pascal', 'logo', 'cowgol'].includes(lang)) return;

        this._ackConsoleUnmirror?.();
        const controller = new AbortController();
        const matchesSource = (state = this.state) => this.props.vm?.runtime === runtime &&
            state.buffers === buffers && state.lang === lang;
        const build = {stopOnCodeStop: true, signal: controller.signal, abort: () => controller.abort(), matchesSource};
        const current = (state = this.state) => !this._unmounted && !build.signal.aborted &&
            this._libraryBuild === build && matchesSource(state) && runtime.circuitBoard === board;
        this._libraryBuild = build;
        this.setState({busy: true, output: null, status: this.L.stCompiling});
        try {
            const [{compileCircuitProgram}, {runAckCircuit}] = await Promise.all([
                import('../../lib/bw-lang/compile-circuit-program.js'),
                import('../../lib/bw-lang/ack-circuit.js')
            ]);
            if (!current()) return;
            const image = await compileCircuitProgram(lang, source, {signal: build.signal});
            if (!current()) return;
            this.setState({status: /^de/i.test(this.props.locale || '') ?
                'CrispLib läuft in der Schaltung.' : 'CrispLib is running in Circuit.'});
            const {status, bytes} = await runAckCircuit('em44', image, {runtime, signal: build.signal});
            if (current()) this.setState({output: new TextDecoder().decode(bytes),
                status: status === 0 ? '' : this.L.stError(`EM exited with status ${status}`)});
        } catch (error) {
            if (current()) this.setState({status: this.L.stError(error.message)});
        } finally {
            this.finishLibraryBuild(build, current);
        }
    }

    async runAck (download = false, compilerDevice = this.codeDevice(), platform) {
        const {lang} = this.state;
        const device = this.codeDevice();
        const source = this.activeCode();
        if ((device && device !== compilerDevice) || this.state.busy || this.state.running || !source.trim()) return;
        if (lang === 'pascal' && ['gpascal', 'pascal-p5'].includes(this.state.codeDocument?.pascal?.engine)) return;
        const refusal = lang === 'pascal' && pascalRouteRefusal(this.state.codeDocument, device, platform, this.state.pascalC89Available);
        if (refusal) {
            this.setState({status: refusal});
            return;
        }
        if (lang === 'pascal' && !platform && compilerDevice === device) {
            const saved = savedPascalRunRoute(this.state.codeDocument, device);
            if (saved) {
                compilerDevice = saved.device;
                platform = saved.platform;
            }
        }
        const route = ackRouteAvailable(lang, compilerDevice, platform) ?
            (compilerDevice ? ackAvailableRoutes(lang, compilerDevice)
                .find(candidate => !platform || candidate.platform === platform) : ackRouteFor(lang, null, platform)) :
            (download && !device && compilerDevice === null ?
                ackArtifactExportRoutes(lang).find(candidate => candidate.platform === platform) : null);
        if (!route) return;
        if (!download && route.platform === 'pdpv7' && !this._pdp11Disk) {
            this.setState({status: /^de/i.test(this.props.locale || '') ?
                'Lade unix_v7_rl.dsk über „UNIX-V7-Abbild laden“.' :
                'Load unix_v7_rl.dsk with “Load UNIX V7 disk” before running.'});
            return;
        }
        const pascalProvider = lang === 'pascal' ? this.state.codeDocument?.pascal?.provider : null;
        const keepConsole = pascalProvider === 'crisplib.crc16.c89';
        if (!download && !keepConsole) this._ackConsoleUnmirror?.();
        const selection = this._codeRunRoute;
        const vm = this.props.vm;
        const buffers = this.state.buffers;
        const controller = new AbortController();
        const matchesSource = (state = this.state) => this.props.vm === vm && state.buffers === buffers &&
            state.lang === lang;
        const build = {stopOnCodeStop: !download, signal: controller.signal, abort: () => controller.abort(), matchesSource};
        this._libraryBuild = build;
        const current = (state = this.state) => !this._unmounted && !build.signal.aborted &&
            this._codeRunRoute === selection && this.codeDevice() === device && matchesSource(state);
        const status = `ACK · ${route.label}`;
        const starting = ackUsesPackagedCompiler(route) ? this.L.ackLoading : this.L.stCompiling;
        const ackDos386 = route.guest && !download ? {
            onError: message => {
                if (!this._unmounted && this._ackDos386 === ackDos386 && this._codeRunRoute === selection) {
                    this.setState({status: this.L.stError(message)});
                }
            }
        } : null;
        this._ackDos386 = ackDos386;
        this.setState({busy: true, ...(keepConsole ? {} : {output: null}), status: `${status} · ${starting}`});
        try {
            const compile = lineNumbers => compileAck(source, route, {signal: build.signal, pascalProvider, ...(lineNumbers && {lineNumbers}),
                onProgress: progress => {
                    if (progress?.event !== 'start' || progress.index !== 0 || !current()) return;
                    this.setState(state => this._libraryBuild === build && current(state) ?
                        {status: `${status} · ${this.L.stCompiling}`} : null);
                }});
            // With breakpoints set, an EM22/EM44 program runs under em_int line
            // stops. A package without line information runs it plainly.
            let bytes = null;
            let lined = false;
            let nativeLined = false;
            if (this.ackNativeDebugRequested?.(route, download)) {
                try {
                    bytes = await compile(true);
                    nativeLined = true;
                } catch (error) {
                    if (error?.code !== 'UNSUPPORTED_OPTION') throw error;
                }
            } else if (this.ackEmDebugRequested?.(route, download)) {
                try {
                    bytes = await compile(true);
                    lined = true;
                } catch (error) {
                    if (error?.code !== 'UNSUPPORTED_OPTION') throw error;
                }
            }
            if (!bytes) bytes = await compile(false);
            if (!current()) return;
            if (!download && keepConsole) this._ackConsoleUnmirror?.();
            const format = ackArtifactFormat(route);
            const image = format === 'img' ? ackDiskImage(bytes) : bytes;
            if (download) {
                await downloadBlob(`ack-${route.platform}.${format}`, new Blob([image], {type: 'application/octet-stream'}));
            } else if (lined) {
                await this.runAckEmDebug(route, image, {source, lang, selection, signal: build.signal, current});
            } else if (format === 'elf' || ['mcs51', 'pdpv7'].includes(route.platform) || isAckEm(route.platform)) {
                const fullEm = (route.platform === 'em44' && Boolean(pascalProvider)) ||
                    (crispBasicEmTargets.includes(route.platform) && compiledBasicTarget(source) === route.platform);
                await this.runAckConsole(fullEm ? {...route, fullEm} : route, image, build.signal, current);
            } else if (route.guest) {
                this.setState({status: `ACK · ${route.label}: preparing FreeDOS…`});
                const {downloadAckFreedosGuest} = await import('../../lib/bw-lang/ack-freedos.js');
                if (!current()) return;
                const {config, fetcher} = await downloadAckFreedosGuest(image, build.signal);
                if (!current()) return;
                await runMachineConfig(config, {fetcher, isCurrent: current, signal: build.signal, codeRoute: selection, ackDos386});
            } else if (format === 'ihx') {
                this.deliverAssembly(ackFirmware(route, image, this.currentStc()), null, '');
            } else {
                const romDebugInfo = nativeLined ? await this.ackNativeSourceDebugInfo(route, image, source, lang) : null;
                if (!current()) return;
                await runMachineConfig(ackMachineConfig(route), {fetcher: () => ({bytes: image}), isCurrent: current,
                    signal: build.signal, codeRoute: selection, ...(route.bootDevice && {awaitBoot: true}),
                    ...((route.platform === 'eater65c02' || (route.platform === 'cpm' && route.bootDevice)) &&
                        {controllerConsole: true}),
                    ...(romDebugInfo ? {romDebugInfo, sourceBreakpoints: [...this.state.ideBreakpoints]} : {})});
            }
            if (current()) this.setState({status: ''});
        } catch (error) {
            if (current()) this.setState({status: this.L.stError(error.message)});
        } finally {
            this.finishLibraryBuild(build, current);
        }
    }

    /** Cowgol's EM22/EM44 console runs with breakpoints set run under em_int line stops. */
    cowgolEmDebugRequested (target, {download, bootRoute, device} = {}) {
        return !download && !bootRoute && !device && ['em22', 'em44'].includes(target) &&
            this.state.ideBreakpoints.length > 0;
    }

    /** CrispBASIC's EM22/EM44 console targets with breakpoints set run under em_int line stops. */
    crispBasicEmDebugRequested (target) {
        return ['em22', 'em44'].includes(target) && this.state.ideBreakpoints.length > 0;
    }

    /**
     * Breakpoints on ACK's native CP/M (Z80 machine) or DOS 8086 route: compile
     * with line numbers (-NL) for a hol0 source map. Fortran's lines belong to
     * f2c's temporary C file, so it runs plainly.
     */
    ackNativeDebugRequested (route, download) {
        const machine = route?.bootDevice ?? route?.device;
        const native = (route?.platform === 'cpm' && machine === 'z80') ||
            (route?.platform === 'msdos86' && machine === 'i8086');
        return !download && native && route.lang !== 'fortran' && Boolean(ackEntryFile(route.lang)) &&
            this.state.ideBreakpoints.length > 0;
    }

    /**
     * The source map of an ACK CP/M or DOS program built with -NL, read from
     * its line stores to hol0, at the .COM's offsets from 0100h (the DOS
     * debugger relocates it to the load segment); null without line stores.
     */
    async ackNativeSourceDebugInfo (route, bytes, source, lang) {
        try {
            const file = ackEntryFile(lang);
            // ACK BASIC and Algol 68S record no file name.
            const named = !['basic', 'algol68'].includes(lang) ? file : null;
            const identity = this.codeSourceDebugIdentity(source, lang);
            if (route.platform === 'msdos86') {
                const {lineSitesFromAck8086, dosComImageText} = await import('../../lib/ack-8086-line-sites.js');
                const {sites} = lineSitesFromAck8086(bytes, {file: named});
                return sites.length ? firmwareLineDebugInfo(sites, {source: identity, imageText: dosComImageText(bytes),
                    authoredFile: file, architecture: 'i8086', producer: 'ack-hol0', imageFormat: 'dos-com'}) : null;
            }
            const [{lineSitesFromAck8080}, {z80RomImageText}] = await Promise.all([
                import('../../lib/ack-8080-line-sites.js'), import('../../lib/bw-debug/z80-source-machine.js')]);
            const {sites} = lineSitesFromAck8080(bytes, {file: named});
            return sites.length ? firmwareLineDebugInfo(sites, {source: identity,
                imageText: z80RomImageText(bytes, 0x100), authoredFile: file, architecture: 'z80',
                producer: 'ack-hol0', imageFormat: 'cpm-com'}) : null;
        } catch (error) {
            console.warn('No source map for this ACK program:', error.message);
            return null;
        }
    }

    /** Breakpoints on an EM22/EM44 source route: compile with line information for em_int line stops. */
    ackEmDebugRequested (route, download) {
        return !download && ackEmSourceDebuggable(route) && this.state.ideBreakpoints.length > 0;
    }

    /**
     * Run an ACK program compiled with line information under em_int source
     * line stops. The Code tab's debugger owns it until the program ends or
     * Stop; the console shows the output up to the current stop.
     */
    async runAckEmDebug (route, image, {source, lang, file = ackEntryFile(lang),
        isAuthored = ackLineStopAuthored(lang), emText = null,
        selection, signal, current}) {
        const decoder = new TextDecoder();
        const listeners = new Set();
        let output = '';
        const unmirror = window.bwMirrorMachineTerminal?.({
            title: route.label,
            focusOnOpen: true,
            subscribe: listener => {
                listeners.add(listener);
                listener(output);
                return () => listeners.delete(listener);
            }
        }, true);
        const clear = () => {
            if (this._ackConsoleUnmirror !== clear) return;
            this._ackConsoleUnmirror = null;
            unmirror?.();
            listeners.clear();
        };
        this._ackConsoleUnmirror = clear;
        const {createEmIdeAdapter, emModuleCodeLines} = await import('../../lib/bw-lang/em-ide-adapter.js');
        // A readable EM module (Cowgol) names its lines with code; an ACK image does not.
        const codeLines = emText === null ? null : emModuleCodeLines(emText);
        const identity = this.codeSourceDebugIdentity(source, lang);
        let handle = null;
        let adapter = null;
        let finish;
        const ended = new Promise(resolve => { finish = resolve; });
        const {session, release} = await createAckEmDebugSession(image, {file, source: identity, isAuthored,
            onChange: () => {
                if (handle && adapter) handle.publish(adapter.read());
                const next = decoder.decode(session.output.stdout) + decoder.decode(session.output.stderr);
                if (next !== output && current()) {
                    output = next;
                    for (const listener of listeners) listener(output);
                }
            }});
        adapter = createEmIdeAdapter({session, source: identity.id, route: selection, onStopped: finish, codeLines});
        handle = codeIdeSessionFor(this.props.vm).register(adapter);
        const abort = () => finish(null);
        signal.addEventListener('abort', abort, {once: true});
        session.setBreakpoints(this.state.ideBreakpoints);
        this.setState({status: `${route.label} · debugging`});
        try {
            await session.start();
            if (!session.stop) finish(session.finished);
            const end = await ended;
            if (!current() || !end) return null;
            if (end.error) throw new Error(end.error.message);
            if (end.exitCode !== 0 && !route.reportExit) throw new Error(`${route.label} exited with status ${end.exitCode}.`);
            this.setState({output: output || this.L.codeNoOutput});
            return end.exitCode;
        } finally {
            signal.removeEventListener('abort', abort);
            release();
            handle.release();
        }
    }

    async runAckConsole (route, image, signal, current) {
        const decoder = new TextDecoder();
        const fullEm = route.fullEm || (route.platform === 'em44' && route.language === 'em') ||
            (route.platform === 'em22' && route.lang === 'ack-em22');
        const listeners = new Set();
        let output = '';
        const unmirror = window.bwMirrorMachineTerminal?.({
            title: route.label,
            focusOnOpen: true,
            subscribe: listener => {
                listeners.add(listener);
                listener(output);
                return () => listeners.delete(listener);
            }
        }, true);
        const clear = () => {
            if (this._ackConsoleUnmirror !== clear) return;
            this._ackConsoleUnmirror = null;
            unmirror?.();
            listeners.clear();
        };
        this._ackConsoleUnmirror = clear;
        signal.addEventListener('abort', clear, {once: true});
        const publish = text => {
            if (!text || !current()) return;
            output += text;
            for (const listener of listeners) listener(output);
        };
        this.setState({status: route.label});
        try {
            let status;
            if (route.platform === 'pdpv7') {
                const {stdout, exitCode} = await runAckPdp11(this._pdp11Disk, image, {signal});
                publish(stdout);
                status = exitCode;
            } else if (ackArtifactFormat(route) === 'elf') {
                const {stdout, stderr, exitCode} = await runLinux68kWorker(image, {signal, cpu: route.linuxCpu});
                publish(stdout);
                publish(stderr);
                status = exitCode;
            } else if (fullEm) {
                const result = await runAckExternalEm(image, {signal});
                publish(decoder.decode(result.stdout));
                publish(decoder.decode(result.stderr));
                status = result.exitCode;
            } else {
                const options = {signal, onOutput: bytes => publish(decoder.decode(bytes, {stream: true}))};
                status = await (route.platform === 'mcs51' ? runAck8052Worker(image, options) :
                    runAckEmWorker(route.platform, image, options));
                publish(decoder.decode());
            }
            if (!current()) return;
            if (status !== 0 && !route.reportExit) throw new Error(`${route.label} exited with status ${status}.`);
            this.setState({output: output || this.L.codeNoOutput});
            return status;
        } catch (error) {
            if (fullEm) {
                if (error.stdout instanceof Uint8Array) publish(decoder.decode(error.stdout));
                if (error.stderr instanceof Uint8Array) publish(decoder.decode(error.stderr));
            }
            if (current() && output) this.setState({output});
            throw error;
        } finally {
            signal.removeEventListener('abort', clear);
        }
    }

    async runNativeCowgol ({download = false, surface = 'bench', compilerTarget, exportPlatform, bootProfile} = {}) {
        const source = this.activeCode();
        const device = this.codeDevice();
        const application = !device && cowgolApplicationAvailable(compilerTarget);
        const target = !device && (application || cowgolInAppAvailable(compilerTarget)) ? compilerTarget :
            cowgolTargetForDevice(device, compilerTarget);
        const bootRoute = bootProfile && !device && target === 'em22' && !download &&
            cowgolEm22BootRoutes().find(route => route.profile === bootProfile);
        if (bootProfile && !bootRoute) return;
        const operation = recordDiagnostic('cowgol', 'action resolved', {
            action: download ? 'download' : 'run', machine: device || 'scratch-stage',
            requestedProfile: compilerTarget, compilerTarget: target, surface, exportPlatform, bootProfile
        });
        if (exportPlatform && (!download || device || !cowgolEmExportRoute(target, exportPlatform))) return;
        if (this.state.lang !== 'cowgol' || this.state.busy || this.state.running || !source.trim() ||
            !cowgolCompilerAvailable(target)) return;
        if ((application && !download) || bootRoute) this.disposeCodeRun();
        const route = this._codeRunRoute;
        const build = new AbortController();
        build.stopOnCodeStop = !download;
        build.allowLanguageSwitch = true;
        build.matchesSource = () => this.activeCode() === source;
        this._libraryBuild = build;
        const current = () => !this._unmounted && !build.signal.aborted && this._codeRunRoute === route &&
            this.state.lang === 'cowgol' && this.codeDevice() === device && this.activeCode() === source;
        this.setState({busy: true, status: 'Compiling Cowgol…', output: null});
        try {
            const compiler = await import('../../lib/bw-lang/cowgol-compile.js');
            if (!current()) return;
            recordDiagnostic('cowgol', 'compiling', {operation, compilerTarget: target});
            // Breakpoints on an EM console run: compile with line information.
            // A compiler without it (older vendored Cowgol) runs the program as before.
            let lined = Boolean(this.cowgolEmDebugRequested?.(target, {download, bootRoute, device}));
            let artifact;
            try {
                artifact = await compiler.compileCowgol(source, target, {signal: build.signal, lines: lined});
            } catch (error) {
                if (!lined || error?.code !== 'UNSUPPORTED_OPTION') throw error;
                lined = false;
                artifact = await compiler.compileCowgol(source, target, {signal: build.signal});
            }
            if (!current()) return;
            recordDiagnostic('cowgol', 'artifact ready', {operation, bytes: artifact.bytes.length});
            if (isCowgolEmTarget(target)) {
                const linked = await compiler.linkCowgolEm(artifact, {
                    exportPlatform: bootRoute ? bootRoute.platform : exportPlatform, signal: build.signal
                });
                if (!current()) return;
                if (download) {
                    await downloadBlob(linked.filename, new Blob([linked.bytes], {type: 'application/octet-stream'}));
                } else if (bootRoute) {
                    this._ackConsoleUnmirror?.();
                    const config = {...ackMachineConfig(bootRoute), id: `cowgol-${bootRoute.platform}`,
                        title: `Cowgol · ${cowgolCompilerLabel(bootRoute.profile)}`};
                    await runMachineConfig(config, {fetcher: () => ({bytes: linked.bytes}), isCurrent: current,
                        signal: build.signal, codeRoute: route, awaitBoot: true});
                } else if (lined) {
                    // Cowgol records no file name (em_int reports <unknown>) and
                    // only the main file carries lines: every stop is the editor's.
                    await this.runAckEmDebug({...linked.route, label: `Cowgol · ${target.toUpperCase()}`, fullEm: true},
                        linked.bytes, {source, lang: 'cowgol', file: 'main.cow', isAuthored: () => true,
                            emText: new TextDecoder().decode(artifact.bytes),
                            selection: route, signal: build.signal, current});
                } else {
                    await this.runAckConsole({...linked.route, label: `Cowgol · ${target.toUpperCase()}`, fullEm: true},
                        linked.bytes, build.signal, current);
                }
            } else if (download) {
                await downloadBlob(artifact.filename, new Blob([artifact.bytes], {type: application ? 'application/wasm' : 'application/octet-stream'}));
            } else if (application) {
                this.mountCompiledWasmApplication(artifact.bytes, {mode: 'console', name: artifact.filename, source});
                return;
            } else if (!device && cowgolInAppAvailable(target)) {
                const {runCpmProgram} = await import('../../lib/bw-debug/cpm-compile.js');
                if (!current()) return;
                const result = await runCpmProgram({bytes: artifact.bytes, maxSteps: 8_000_000, signal: build.signal});
                if (!current()) return;
                const output = result.stdoutTruncated ? `${result.screen}\n${this.L.cpmOutputTruncated}` : result.screen;
                this.setState({output: output || this.L.codeNoOutput});
                if (!result.terminated || result.exitCode !== 0) {
                    const de = pickLocale(this.props.locale) === 'de';
                    throw new Error(result.exhausted ? (de ? 'Cowgol-Ausführungslimit erreicht.' : 'Cowgol execution limit reached.') :
                        `Cowgol · CP/M: ${result.exitCode}`);
                }
            } else if (target === 'dos') {
                const variant = compiler.cowgolDosVariantForDevice(device);
                const display = surface === 'display';
                const config = surface === 'system' ? compiler.cowgolDosDiskConfig({variant, display}) :
                    compiler.cowgolDosConfig({variant, display});
                const bytes = surface === 'system' ?
                    await compiler.prepareCowgolDosDisk(artifact.bytes, {signal: build.signal}) : artifact.bytes;
                if (!current()) return;
                await runMachineConfig(config, {fetcher: () => ({bytes}), isCurrent: current,
                    signal: build.signal, codeRoute: route});
            } else if (target.endsWith('-cpm')) {
                const config = surface === 'bench' ? {
                    ...compiler.cowgolCpmConfig({target}),
                    slots: {com: {url: 'local-media:cowgol.com'}}
                } : compiler.cowgolCpmSystemConfig({target, display: surface === 'display'});
                await runMachineConfig(config, {fetcher: () => ({bytes: artifact.bytes}), isCurrent: current,
                    signal: build.signal, codeRoute: route});
            } else {
                const detail = target === 'riscv32' ? compiler.cowgolRiscvDetail(artifact.image) :
                    target === 'eater6502' ? compiler.cowgolEaterDetail(artifact.bytes) :
                        compiler.cowgolAvrDetail(artifact.bytes, {target});
                detail.codeRoute = route;
                if (detail.kind === 'avr8js') {
                    detail.firmware.focusController = true;
                    setCircuitView({fullWidth: false, dock: 'controller'});
                } else {
                    showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
                        window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
                }
                recordDiagnostic('cowgol', 'starting simulator', {operation, engine: detail.kind, compilerTarget: target});
                window.__bwPendingMedia = {type: 'asm', detail};
                window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
            }
            if (current()) this.setState({status: ''});
        } catch (error) {
            recordDiagnostic('cowgol', 'action failed', {operation, ...diagnosticErrorFields(error)}, 'error');
            if (current()) {
                const diagnostics = error.log?.trim().slice(0, 1000);
                this.setState({status: this.L.stError(diagnostics || error.message)});
            }
        } finally {
            this.finishLibraryBuild(build, current);
        }
    }

    async runPseudocodeOnMicrobit () {
        const source = this.activeCode();
        const build = this.beginCodeBuild(() => this.activeCode());
        if (!build) return;
        this.setState({busy: true, status: this.L.stConverting('micropython')});
        let code;
        try {
            const generated = await this.deriveBuffer(source, 'pseudocode', 'micropython');
            if (generated.error || !generated.code?.trim() || /^# ===/.test(generated.code)) {
                throw new Error(generated.error || 'The program could not be generated for the micro:bit simulator.');
            }
            code = generated.code;
        } catch (error) {
            if (build.finish()) this.setState({busy: false, status: this.L.stError(error.message)});
            return;
        }
        if (build.finish()) {
            this.setState({busy: false, status: ''});
            this.flashMicrobitSim({code, autostart: true});
        }
    }

    async runStagePseudocode () {
        if (this.state.busy || !this.activeCode().trim()) return;
        if (!await this.ensurePseudocodeMachine(this.codeDocumentSnapshot())) return;
        try {
            const device = this.currentDevice();
            recordDiagnostic('code', 'preparing Pseudocode', {machine: device || 'scratch-stage'});
            const runtime = this.props.vm.runtime;
            const example = this._codeExampleSelection;
            const controllerLayout = example?.controllerExample && example.controllerExample === this._lastCatalogExample &&
                runtime.controllerPanel ?
                serializeControllerPanel(runtime.controllerPanel) : runtime.stc?.controller;
            const hasController = Boolean(controllerLayout?.widgets?.length);
            const applied = await this.compile({strict: true, scratchExample: !device && !hasController});
            if (!applied?.isCurrent()) {
                recordDiagnostic('code', 'Pseudocode launch superseded');
                return;
            }
            const arcade = hasArcadeConsole(applied.stc?.device || device);
            if (hasController) this.restoreCodeExampleController(runtime, controllerLayout);
            if (applied.stc?.device && !arcade) {
                const handled = await new Promise(complete => {
                    const accepted = !window.dispatchEvent(new CustomEvent('bw-run-project-in-debugger', {
                        cancelable: true, detail: {vm: this.props.vm, isCurrent: applied.isCurrent, complete}
                    }));
                    if (!accepted) complete(false);
                });
                if (!applied.isCurrent()) return;
                if (handled) {
                    if (hasController) setCircuitView({fullWidth: false, dock: 'controller'});
                    return;
                }
            }
            if (applied.isCurrent()) {
                if (arcade) setCircuitView({fullWidth: true, dock: 'arcade'});
                else if (hasController) setCircuitView({fullWidth: false, dock: 'controller'});
                else if (!device && !applied.stc?.device) setCircuitView({fullWidth: false, dock: 'top'});
                const scratchStage = !device && !applied.stc?.device;
                recordDiagnostic('code', 'starting Pseudocode VM', {scratchStage});
                this.props.vm.start();
                if (!scratchStage) {
                    // Arm the Designer synchronously, before the VM can write its first GPIO.
                    window.dispatchEvent(new CustomEvent('bw-green-flag', {detail: {runMachine: false}}));
                }
                this.props.vm.greenFlag({scratchStage});
            }
        } catch (error) {
            recordDiagnostic('code', 'Pseudocode launch failed', {error: error.name}, 'error');
            this.setState({status: error.message});
        }
    }

    async ensurePseudocodeMachine (document, language = 'pseudocode', {allowInApp = false} = {}) {
        if (document.lang !== 'pseudocode' || document.target ||
            !/^\s*(PIN|PART)\s/im.test(document.code)) return true;
        const de = pickLocale(this.props.locale) === 'de';
        const stc = /^\s*PIN\s+\S+\s*=\s*P[0-3]\.[0-7]\b/im.test(document.code) ? 'stc12c5a60s2' : null;
        const supported = id => codeLanguageAvailable(language, id, {
            remoteImages: remoteMachineImagesAllowed(), riscvHosted: remoteToolchainsAllowed() && Boolean(RISCV_CC_ENDPOINT)
        });
        const matches = () => !this._unmounted && this.codeDocumentSnapshot().code === document.code &&
            this.state.lang === 'pseudocode';
        let options;
        if (stc && supported(stc)) {
            options = [{...DEVICE_BY_ID[stc], source: `DEVICE ${stc.toUpperCase()}
${document.code}`}];
        } else {
            const SB3 = (await this.lib()).default;
            if (!matches()) return false;
            const base = stc ? `DEVICE ${stc.toUpperCase()}
${document.code}` : document.code;
            const activeLow = new Set([...document.code.matchAll(/^\s*PIN\s+(\S+)\s*=.*\bACTIVE\s+LOW\s*$/gim)]
                .map(match => match[1].toLowerCase()));
            options = DEVICE_GROUPS.flatMap(group => group.devices)
                .filter(device => device.programmable !== false && supported(device.id) && SB3.RETARGET_POOLS[device.id])
                .flatMap(device => {
                    const result = SB3.retargetPseudocode(base, device.id);
                    if (!result.ok) return [];
                    const source = result.pseudocode.replace(/^([ \t]*PIN[ \t]+(\S+)[ \t]*=[^\r\n]*)$/gim,
                        (line, _full, name) => activeLow.has(name.toLowerCase()) && !/\bACTIVE\s+LOW\s*$/i.test(line) ?
                            `${line} ACTIVE LOW` : line);
                    return [{...device, source}];
                });
        }
        if (allowInApp) options.push({id: '', label: this.L.codeInAppTarget});
        if (!options.length) {
            this.setState({status: de ? 'Für diese Pinbelegung ist kein kompatibles Zielsystem verfügbar.' :
                'No compatible machine can preserve these circuit declarations for this language.'});
            return false;
        }
        const picked = await this.chooseCodeTarget(de ? 'Kompatible Maschine für dieses Schaltungsprogramm wählen' :
            'Choose a compatible machine for this circuit program', options);
        if (picked === null || !matches()) return false;
        if (picked === '') return 'in-app';
        const next = this.retargetCodeState(options.find(option => option.id === picked).source, 'pseudocode');
        await new Promise(resolve => this.setState(next, resolve));
        return !this._unmounted;
    }

    async runCrispBasicConsole (target, download = false) {
        const {lang, buffers, basicFilename, basicProfile} = this.state;
        const route = crispBasicConsoleRoute(this.codeDevice(), target);
        const selected = this.selectedBasicProfile()?.ackTarget === target;
        if (lang !== 'basic' || !selected || !route ||
            this._unmounted || this.state.busy || this.state.running || this.state.basicResetting ||
            this.state.basicGenerationFailed) return;
        const source = this.activeCode();
        if (!source.trim() || this.basicGenerationPlaceholder(source)) return;
        const format = route.device ? ackArtifactFormat(route) : 'em';
        const label = crispBasicConsoleLabel(target);
        const codeRoute = this._codeRunRoute;
        const vm = this.props.vm;
        const controller = new AbortController();
        const matchesSource = (state = this.state) => state.lang === lang && state.buffers === buffers &&
            state.basicProfile === basicProfile && this.props.vm === vm;
        const build = {signal: controller.signal, abort: () => controller.abort(), matchesSource, stopOnCodeStop: !download};
        this._libraryBuild = build;
        const current = (state = this.state) => !this._unmounted && !build.signal.aborted &&
            this._libraryBuild === build && this._codeRunRoute === codeRoute && !this.codeDevice() && matchesSource(state);
        const filename = basicFilename || 'editor.bas';
        this.setState({busy: true, status: this.L.basicEmCompiling(label), basicDiagnostic: null});
        try {
            const built = await prepareCompiledBasic({source, device: route.sourceTarget ?? target, filename});
            if (!current()) return;
            // With breakpoints set, the EM console targets run under em_int line
            // stops: every C line of a statement carries its BASIC line (#line).
            let binary = null;
            let lined = false;
            let emCLineBase = 0;
            if (!download && !route.device && this.crispBasicEmDebugRequested?.(target)) {
                const {EM_C_LINE_BASE, withBasicLineMarkers} = await import('../../lib/basic-source-lines.js');
                if (!current()) return;
                emCLineBase = EM_C_LINE_BASE;
                try {
                    binary = await compileAck(withBasicLineMarkers(built.c, {basicPath: filename, cPath: 'main.c',
                        stride: 0, cLineBase: EM_C_LINE_BASE}), route, {signal: build.signal, lineNumbers: true});
                    lined = true;
                } catch (error) {
                    if (error?.code !== 'UNSUPPORTED_OPTION') throw error;
                }
                if (!current()) return;
            }
            if (!binary) binary = await compileAck(built.c, route, {signal: build.signal});
            if (!current()) return;
            const image = format === 'img' ? ackDiskImage(binary) : binary;
            if (download) {
                await downloadBlob(`crispbasic-${target}.${format}`, new Blob([image], {type: 'application/octet-stream'}),
                    {isCurrent: current});
            } else {
                this._ackConsoleUnmirror?.();
                this.setState({output: null, basicRawOutput: ''});
                if (route.device) {
                    await runMachineConfig(ackMachineConfig(route), {fetcher: () => ({bytes: image}), isCurrent: current,
                        signal: build.signal, codeRoute, awaitBoot: true});
                } else if (lined) {
                    await this.runAckEmDebug({...route, label: this.basicProfileLabel(basicProfile)}, image,
                        {source, lang, file: filename, isAuthored: at => at.line < emCLineBase,
                            selection: codeRoute, signal: build.signal, current});
                } else {
                    await this.runAckConsole({...route, label: this.basicProfileLabel(basicProfile), fullEm: true},
                        image, build.signal, current);
                }
            }
            if (current()) this.setState({status: ''});
        } catch (error) {
            if (current()) {
                const diagnostic = this.crispBasicDiagnostic(error, filename);
                this.setState({status: diagnostic.message, basicDiagnostic: diagnostic});
                if (diagnostic.line && current()) this.setHighlightedLine(diagnostic.line);
            }
        } finally {
            this.finishLibraryBuild(build, current);
        }
    }

    cancelBasicCompilation () {
        const request = this._basicCompileRequest;
        if (!request) return;
        this._basicCompileRequest = null;
        request.controller.abort();
        if (!this._unmounted) this.setState(state => this._basicCompileRequest ? null : ({
            busy: false, ...(state.status === this.L.basicC99Compiling && {status: ''})
        }));
    }

    async compileCrispBasic ({runOnBoard = false, chooseTarget = false} = {}) {
        const profile = this.selectedBasicProfile();
        if (this._unmounted || this.state.busy || this.state.running || this.state.basicResetting ||
            this.state.lang !== 'basic' || !(profile?.compiled || this.usesCrispBasicInterpreter(profile)) ||
            this.state.basicGenerationFailed) return;
        const source = this.activeCode();
        if (!source.trim() || this.basicGenerationPlaceholder(source)) return;
        const codeRoute = this._codeRunRoute;
        const programDevice = this.codeDevice();
        let device = runOnBoard && !programDevice && crispBasicCpmAvailable(programDevice) ? 'cpm8080' : programDevice;
        let defaultTarget;
        try { defaultTarget = basicCompilerTarget(device); }
        catch { defaultTarget = null; }
        if (!defaultTarget || chooseTarget) {
            const de = pickLocale(this.props.locale) === 'de';
            device = await this.chooseCodeTarget(de ? 'Compiler-Ziel für BASIC wählen' : 'Choose a target for compiled BASIC',
                crispBasicSourceTargets.map(route => ({id: route.id, label: `${route.label} · ${route.compact ? 'C89' : 'C99'}`})));
            if (!device || this._unmounted || this.state.busy || this.state.running || this.state.basicResetting ||
                this._codeRunRoute !== codeRoute || this.state.lang !== 'basic' || this.activeCode() !== source ||
                this.codeDevice() !== programDevice) return;
        }
        const compileState = {...this.state};
        const document = this.codeDocumentSnapshot();
        const vm = this.props.vm;
        const controller = new AbortController();
        const {signal} = controller;
        const matchesSource = (state = this.state) => this._codeRunRoute === codeRoute &&
            state.buffers === compileState.buffers && state.lang === 'basic' &&
            state.codeDocument === compileState.codeDocument && state.libraryTarget === compileState.libraryTarget &&
            state.basicProfile === compileState.basicProfile && state.basicEngine === compileState.basicEngine &&
            this.codeDevice() === programDevice && this.props.vm === vm;
        const request = this._basicCompileRequest = {controller, matchesSource, runOnBoard};
        const owns = () => !this._unmounted && this._basicCompileRequest === request;
        const current = (state = this.state) => owns() && matchesSource(state);
        const compileOnMachine = (code, target, format, language, extra) =>
            this.hostedCompileC(code, target, format, language, extra, signal);
        this.setState({busy: true, status: this.L.basicC99Compiling, basicDiagnostic: null});
        try {
            const prepare = basicCompilerTarget(device) === 'riscv32' ? prepareCrispBasicRiscv : prepareCompiledBasic;
            const built = await prepare({source, device, filename: this.state.basicFilename || 'editor.bas'});
            if (!current()) return;
            if (runOnBoard && built.target === 'cpm8080') {
                const route = ackRouteFor('c', 'z80', 'cpm');
                const bytes = await compileAck(built.c, route, {signal});
                if (current()) await runMachineConfig({...ackMachineConfig(route),
                    id: 'crispbasic-cpm8080', title: 'CrispBASIC · CP/M (8080)',
                    provenance: {language: 'basic', compilerTarget: built.target}},
                    {fetcher: () => ({bytes}), codeRoute, controllerConsole: true,
                        isCurrent: current, signal, awaitBoot: true});
                if (current()) this.setState({status: ''});
                return;
            }
            if (runOnBoard && built.target === 'stc89c52rc') {
                // The editor stays on the authored BASIC: the image carries a
                // source map whose lines are BASIC lines, plus the breakpoints.
                await this.installLocalCompilerRouting();
                if (!current()) return;
                const image = await requestCompiledBasicStcBuild({c: built.c, basicSource: source,
                    compile: compileOnMachine});
                if (!current()) return;
                const mapped = this.withSourceDebugInfo(
                    stcAssemblyFirmware({target: 'stc89c52rc', bytes: image.bytes}, image.fCpu),
                    image.listing, source, {authoredFile: 'editor.bas', lang: 'basic', statementStride: image.statementStride});
                // A BASIC program talks over its UART: bring the Controller's
                // serial terminal forward, as other console routes do.
                const detail = {...mapped, firmware: {...mapped.firmware, focusController: true}};
                showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
                    window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
                this.deliverAssembly(detail, null, this.L.basicC99Ready);
                return;
            }
            if (runOnBoard) {
                const firmware = await requestCompiledBasicBuild({source: built.c, device,
                    compile: compileOnMachine});
                if (!current()) return;
                const detail = {format: 'avr-sketch', target: firmware.target, kind: firmware.kind,
                    firmware: sketchFirmware(firmware)};
                this.deliverAssembly(detail, null, this.L.basicC99Ready);
                return;
            }
            // These targets need an external firmware build. A C-authored
            // document also downloads the result to keep its original C intact.
            const sdkSource = profile?.sourceTarget === built.target ||
                ['microbit-v2', 'pybadge', 'riscv32', 'kim1', CRISPBASIC_SPECTRUM_TARGET].includes(built.target);
            if (sdkSource || document.lang === 'c') {
                const filename = sdkSource ? `${built.target}-basic.c` : 'compiled-basic.c';
                await this.saveBlob(built.c, filename, 'text/x-c', {allowBrowserShare: !sdkSource, isCurrent: current});
                if (current()) this.setState({status: built.target === 'kim1' ? this.L.basicKim1ExportReady : this.L.basicC99Ready});
                return;
            }
            const next = addCodeProjection(document, {lang: 'c', code: built.c,
                sourceRevision: document.revision, options: this.genOpts('c'),
                diagnostics: {direction: `BBC BASIC → ${built.standard || 'C99'}`, preserved: true, changed: [], unsupported: []}});
            this.setState(state => current(state) ? {
                ...this.withRetainedDrafts(this.codeDocumentState(next), state, 'c'),
                lang: 'c', output: null, basicDiagnostic: null,
                status: built.target === 'pico' ? this.L.basicC99Pico :
                    built.target === 'native' ? this.L.basicC99Native : built.standard === 'C89' ?
                        `C89 · ${built.target}. crispbasic compile --target ${built.target}` : this.L.basicC99Ready
            } : null);
        } catch (error) {
            if (current()) {
                const diagnostic = this.crispBasicDiagnostic(error, this.state.basicFilename || 'editor.bas');
                this.setState({status: diagnostic.message, basicDiagnostic: diagnostic});
                if (diagnostic.line) this.setHighlightedLine(diagnostic.line);
            }
        } finally {
            // React can batch the projection updater with this completion.
            // Keep ownership until both have committed; otherwise current()
            // rejects our own queued result before React evaluates it.
            if (owns()) this.setState(state => ({busy: false, ...(this._codeRunRoute !== codeRoute &&
                state.status === this.L.basicC99Compiling && {status: ''})}), () => {
                if (this._basicCompileRequest === request) this._basicCompileRequest = null;
            });
        }
    }

    async runCrispBasic (code, display = null, connectCircuit = this.state.basicConnectCircuit) {
        if (this._unmounted || this._crispBasicRun || this._crispBasicReset || this.state.running) return;
        const epoch = this._crispBasicEpoch = (this._crispBasicEpoch || 0) + 1;
        const run = {source: code, filename: this.state.basicFilename || 'editor.bas', runner: null, cancelled: false};
        const useCircuit = !display && connectCircuit;
        const circuitRuntime = useCircuit ? this.props.vm?.runtime : null;
        const board = circuitRuntime?.circuitBoard ?? null;
        const profile = circuitRuntime && this.selectedBasicProfile();
        const circuit = useCircuit ? {runtime: circuitRuntime,
            expectedBoard: board, expectedParts: board?.parts, expectedNets: board?.getNets?.(),
            ...(profile?.circuitHost && {expectedController: profile}),
            ...(this.state.basicConnectCad ? {cad: true} : {})} : undefined;
        this._crispBasicRun = run;
        const owns = () => !this._unmounted && this._crispBasicRun === run;
        const ownsOutcome = () => !this._unmounted && this._crispBasicEpoch === epoch;
        this.setState(s => ({output: '', running: true, status: this.L.basicCrispLoading,
            basicRawOutput: '', basicIsBbc: true, crispBasicActive: true,
            basicOutputRunId: s.basicOutputRunId + 1, basicDiagnostic: null,
            basicInputMethod: null, basicInputValue: '', basicInputError: ''}));
        this.setHighlightedLine(null);
        let result;
        let failure;
        // A project/circuit replacement during the editor's cold import must
        // revoke this Run before the loaded adapter can acquire a new board.
        const pendingCircuitChange = event => {
            if (run.runner || !owns()) return;
            if (event.type === 'bw-project-bundle-loaded' &&
                ['future', 'invalid', 'storage-failed'].includes(event.detail?.outcome)) return;
            if (event.type === 'bw-settings-change' && event.detail?.key !== 'bw-device-id') return;
            this.stopCrispBasic();
        };
        const circuitEvents = circuit && typeof window !== 'undefined' ?
            ['bw-circuit-changed', 'bw-board-ready', 'bw-project-bundle-loaded', 'bw-settings-change',
                'bw-stop-all', 'bw-power-off', 'bw-green-flag',
                ...(circuit.cad ? ['bw-cad-circuit-bindings-changed', 'bw-cad-toggle', 'bw-cad-simulation-interrupt'] : [])] : [];
        for (const name of circuitEvents) window.addEventListener(name, pendingCircuitChange);
        const circuitRuntimeEvents = circuit?.runtime?.on && circuit?.runtime?.off ?
            ['PROJECT_STOP_ALL', 'PROJECT_START', 'PROJECT_LOADED'].map(name => [name, () => pendingCircuitChange({type: name})]) : [];
        for (const [name, handler] of circuitRuntimeEvents) circuit.runtime.on(name, handler);
        try {
            const {createCrispBasicRunner} = await this.loadCrispBasicRunner();
            if (!owns() || run.cancelled) return;
            run.runner = createCrispBasicRunner({...(circuit ? {circuit} : {}), onEvent: event => {
                if (!owns() || run.cancelled) return;
                if (event.type === 'state' && (event.state === 'loading' || event.state === 'running')) {
                    this.setState(() => ownsOutcome() && !run.cancelled ? {
                        status: event.state === 'loading' ? this.L.basicCrispLoading : this.L.basicCrispRunning
                    } : null);
                    return;
                }
                if (event.type !== 'view') return;
                display?.update({output: event.rawOutput});
                // React may batch the final bytes with completion. The epoch
                // keeps those accepted bytes after the active run is cleared,
                // while Stop, Reset, a newer run and unmount revoke stale work.
                this.setState(() => ownsOutcome() && !run.cancelled ? {
                    output: event.output, basicRawOutput: event.rawOutput,
                    basicInputMethod: event.inputMethod
                } : null);
            }});
            result = await run.runner.run(code, {filename: run.filename, interactive: true, timeoutMs: 60000});
        } catch (error) {
            failure = error;
        } finally {
            for (const name of circuitEvents) window.removeEventListener(name, pendingCircuitChange);
            for (const [name, handler] of circuitRuntimeEvents) circuit.runtime.off(name, handler);
            // Run owns a fresh adapter. Do not enable the next Run until its
            // worker and callbacks have been disposed, even on a host failure.
            try { if (run.runner) await run.runner.dispose(); }
            catch (error) { if (!failure && !result?.error) failure = error; }
            if (owns()) {
                this._crispBasicRun = null;
                const error = failure || (result && result.error);
                let status = this.L.basicCrispError;
                if (!failure && result) {
                    if (result.status === 'completed') status = this.L.basicCrispCompleted(result.exitCode);
                    else if (result.status === 'cancelled') status = this.L.basicCrispStopped;
                    else if (result.status === 'timeout') status = this.L.basicCrispTimeout;
                    else if (result.status === 'output-limit') status = this.L.basicCrispOutputLimit;
                    else if (result.status === 'simulation-limit') status = this.L.basicCrispSimulationLimit;
                }
                const diagnostic = error ? this.crispBasicDiagnostic(error, run.filename) : null;
                this.setState(() => ownsOutcome() ? {running: false, crispBasicActive: false, status, basicDiagnostic: diagnostic,
                    basicInputMethod: null, basicInputValue: '', basicInputError: ''} : null);
                if (diagnostic && diagnostic.line && ownsOutcome() && this.state.lang === 'basic' &&
                    this.state.buffers.basic === run.source) this.setHighlightedLine(diagnostic.line);
            }
        }
        return result;
    }

    pickLinkedAckImage () {
        this.pickCodeArtifact('ack-em');
    }

    pickCodeArtifact (kind, target = null) {
        const picker = kind === 'ack-em' ? this.linkedAckImagePicker : this.nativeCodeProgramPicker;
        if (!picker || this.state.busy || this.state.running || this.activeTrainer()) return;
        this._compiledFileRequest = {kind, target, route: this._codeRunRoute, vm: this.props.vm,
            buffers: this.state.buffers, language: this.state.lang};
        if (kind === 'native-program') picker.accept = target === 'pc86' ? '.img' : '.com';
        picker.click();
    }

    async openCodeArtifact (file, kind = 'ack-em') {
        const request = this._compiledFileRequest;
        if (request?.kind !== kind) return;
        this._compiledFileRequest = null;
        const matchesSource = (state = this.state) => this.props.vm === request.vm &&
            state.buffers === request.buffers && state.lang === request.language;
        if (!file || this._unmounted || this.state.busy || this.state.running ||
            this._codeRunRoute !== request.route || !matchesSource()) return;
        const controller = new AbortController();
        const build = {signal: controller.signal, abort: () => controller.abort(), matchesSource, stopOnCodeStop: true};
        this._libraryBuild = build;
        const current = () => !this._unmounted && !build.signal.aborted && this._libraryBuild === build &&
            this._codeRunRoute === request.route && matchesSource();
        const native = request.kind === 'native-program';
        this.setState({busy: true, status: native ? this.L.readingNativeProgram : this.L.ackReadingLinked});
        try {
            if (native) {
                const {config, fetcher} = await readLocalCodeProgram(file, request.target, build.signal);
                if (!current()) return;
                this._ackConsoleUnmirror?.();
                this.setState({output: null});
                await runMachineConfig(config, {fetcher, isCurrent: current, signal: build.signal, codeRoute: request.route,
                    awaitBoot: true, controllerConsole: request.target === 'cpm'});
                if (current()) this.setState({status: ''});
                return;
            }
            if (file.size > ACK_EM_MAX_IMAGE_BYTES) throw new Error('The EM image exceeds 16 MiB.');
            const image = new Uint8Array(await file.arrayBuffer());
            if (!current()) return;
            const platform = readAckEmImagePlatform(image);
            const label = `${platform.toUpperCase()} · ${file.name}`;
            this._ackConsoleUnmirror?.();
            this.setState({output: null});
            const status = await this.runAckConsole({platform, label, language: 'em', reportExit: true}, image,
                build.signal, current);
            if (current()) this.setState({status: this.L.ackLinkedExited(label, status)});
        } catch (error) {
            if (current()) this.setState({status: this.L.stError(error.message)});
        } finally {
            this.finishLibraryBuild(build, current);
        }
    }

    compiledWasmDisplay () {
        const language = this.state.lang;
        return compiledWasmDisplayFor(language, this.codeDevice(), language === 'basic' ? this.selectedBasicProfile()?.id : null);
    }

    pickCompiledWasmApplication = () => {
        const mode = this.compiledWasmDisplay();
        if (!mode || !this.compiledWasmPicker || this.state.busy) return;
        this._compiledFileRequest = {mode, route: this._codeRunRoute};
        this.compiledWasmPicker.click();
    };

    async openCompiledWasmApplication (file) {
        const request = this._compiledFileRequest;
        const current = () => request && this._compiledFileRequest === request && !this._unmounted &&
            this.compiledWasmDisplay() === request.mode && this._codeRunRoute === request.route;
        if (!file || !current()) return;
        let application;
        try {
            if (file.size > 64 * 1024 * 1024) throw new Error('The Wasm application exceeds 64 MiB.');
            application = new Uint8Array(await file.arrayBuffer());
            if (!current()) return;
            if (application.length < 8 || application[0] !== 0 || application[1] !== 97 ||
                application[2] !== 115 || application[3] !== 109) throw new Error('Choose a compiled .wasm application.');
        } catch (error) {
            if (current()) {
                this._compiledFileRequest = null;
                this.setState({status: this.L.stError(error.message)});
            }
            return;
        }
        try {
            this.mountCompiledWasmApplication(application, {name: file.name, mode: request.mode});
        } catch (error) {
            this.setState({status: this.L.stError(error.message)});
        }
    }

    mountCompiledWasmApplication (application, {name, mode, source}) {
        this.disposeCodeRun();
        const run = {active: true, source};
        const ownsDisplay = () => !this._unmounted && this._crispSdlRun === run;
        const onFinish = status => {
            run.active = false;
            if (ownsDisplay()) this.setState({running: false, codeSessionRunning: false, status});
        };
        const vdu = mode === 'graphics';
        const fullSdl = vdu && globalThis.crossOriginIsolated && typeof SharedArrayBuffer === 'function';
        const onStatus = status => { if (ownsDisplay()) this.setState({status}); };
        run.session = fullSdl ? mountCrispBasicSdl(application, name, {onStatus, onFinish}) :
            mountCompiledWasiDisplay(application, {vdu, cowgol: mode === 'console', onStatus, onFinish});
        this._crispSdlRun = run;
        this.setState({running: true, codeSessionRunning: true, output: null, basicRawOutput: '',
            basicDiagnostic: null, status: 'Loading Wasm application…'});
    }

    runCrispBasicSdl (code) {
        this.disposeCodeRun();
        try {
            if (!globalThis.crossOriginIsolated || typeof SharedArrayBuffer !== 'function') {
                const display = window.bwMountCodeDisplay?.({vdu: true, output: ''});
                if (!display) throw new Error('The Controller display is unavailable.');
                this._crispSdlRun = {session: {
                    stop: () => this.stopCrispBasic(),
                    dispose: () => {
                        this.stopCrispBasic();
                        display.close();
                    }
                }};
                return this.runCrispBasic(code, display);
            }
            const run = {active: true};
            const current = () => !this._unmounted && this._crispSdlRun === run;
            run.session = mountCrispBasicSdl(code, this.props.projectTitle || 'CrispBASIC', {
                onStatus: message => { if (current()) this.setState({status: message}); },
                onFinish: message => {
                    run.active = false;
                    if (current()) this.setState({running: false, codeSessionRunning: false, status: message});
                }
            });
            this._crispSdlRun = run;
            this.setState({running: true, codeSessionRunning: true, output: null, basicRawOutput: '',
                basicDiagnostic: null, status: this.L.basicCrispLoading});
        } catch (error) {
            this.setState({status: this.L.stError(error.message)});
        }
    }

    crispBasicDiagnostic (error, filename) {
        const name = error.filename || filename;
        const line = Number.isInteger(error.line) ? error.line : null;
        const column = Number.isInteger(error.column) ? error.column : null;
        const location = `${name}${line === null ? '' : `:${line}`}${column === null ? '' : `:${column}`}`;
        const message = String(error.message || error);
        return {line, message: error.kind === 'host' || message.startsWith(`${location}:`) ? message : `${location}: ${message}`};
    }

    stopCrispBasic () {
        const run = this._crispBasicRun;
        if (!run) return;
        run.cancelled = true;
        if (run.runner) {
            run.runner.cancel();
            this.setState({basicInputMethod: null, status: this.L.basicCrispStopping});
        } else {
            // A cold dynamic import is not cancellable; revoke its right to
            // start a session when it resolves, and leave the editor usable.
            this._crispBasicRun = null;
            this.setState({running: false, crispBasicActive: false, basicInputMethod: null, status: this.L.basicCrispStopped});
        }
    }

    async resetCrispBasic () {
        if (this._crispBasicReset || this._unmounted) return;
        const reset = this._crispBasicReset = {};
        this._crispBasicEpoch = (this._crispBasicEpoch || 0) + 1;
        const run = this._crispBasicRun;
        this._crispBasicRun = null;
        if (run) run.cancelled = true;
        this.setState({basicResetting: true, basicInputMethod: null});
        let failure;
        try {
            if (run && run.runner) {
                await run.runner.reset();
            }
        } catch (error) { failure = error; }
        try { if (run && run.runner) await run.runner.dispose(); }
        catch (error) { failure = error; }
        if (this._unmounted || this._crispBasicReset !== reset) return;
        this._crispBasicReset = null;
        this.setState(s => ({running: false, crispBasicActive: false, basicResetting: false, output: '', basicRawOutput: '',
            basicOutputRunId: s.basicOutputRunId + 1, basicInputMethod: null, basicInputValue: '', basicInputError: '',
            basicDiagnostic: failure ? this.crispBasicDiagnostic(failure, 'editor.bas') : null,
            status: failure ? this.L.basicCrispError : this.L.basicCrispResetDone}));
        this.setHighlightedLine(null);
    }

    async disposeCrispBasic () {
        this._crispBasicEpoch = (this._crispBasicEpoch || 0) + 1;
        const run = this._crispBasicRun;
        const reset = this._crispBasicReset;
        this._crispBasicRun = null;
        this._crispBasicReset = null;
        if (run) {
            run.cancelled = true;
            run.runner?.cancel();
        }
        if ((run || reset) && !this._unmounted) {
            this.setState({running: false, crispBasicActive: false, basicResetting: false, basicInputMethod: null});
        }
        await run?.runner?.dispose();
    }

    sendCrispBasicInput (event) {
        if (event) event.preventDefault();
        const run = this._crispBasicRun;
        const method = this.state.basicInputMethod;
        if (!run || !run.runner || run.cancelled || !method) return;
        const value = this.state.basicInputValue;
        try {
            if (method === 'key' && (value.length > 1 || (value && value.charCodeAt(0) > 255))) {
                throw new Error(this.L.basicInputKeyError);
            }
            run.runner.writeInput(method === 'line' ? `${value}\n` : value || '\r');
            this.setState({basicInputMethod: null, basicInputValue: '', basicInputError: ''});
        } catch (error) { this.setState({basicInputError: error.message}); }
    }

    endCrispBasicInput () {
        const run = this._crispBasicRun;
        if (!run || !run.runner || run.cancelled) return;
        try {
            run.runner.endInput();
            this.setState({basicInputMethod: null, basicInputValue: '', basicInputError: ''});
        } catch (error) { this.setState({basicInputError: error.message}); }
    }

    z80BasicNumberingIssue (code) {
        let previous = -1;
        const lines = code.split(/\r\n|\r|\n/);
        for (let index = 0; index < lines.length; index++) {
            if (!lines[index].trim()) continue;
            const match = /^[ \t]*(\d+)(.*)$/.exec(lines[index]);
            if (!match || /^\.|^[eE][+-]?\d/.test(match[2])) return index + 1;
            const number = Number(match[1]);
            if (!Number.isSafeInteger(number) || number <= previous) return index + 1;
            previous = number;
        }
        return null;
    }

    basicProfileLabel (id) {
        if (id === gwBasicProfile.id) return libraryMedia.find(item => item.id === gwBasicProfile.guestLibrary).title;
        return id === 'crispbasic' ? this.L.basicCrispEngine : basicProfileName(id);
    }

    basicGenerationPlaceholder (text) {
        // This is an explanatory failure buffer, not an empty BASIC program.
        // Whitespace edits (or a saved/reopened buffer) must not clear refusal;
        // removing/replacing the banner is an explicit authored correction.
        return /^[ \t]*(?:\d+[ \t]*)?REM[ \t]*===[ \t]*Cannot[ \t]*show[ \t]*as[ \t]*BASIC[ \t]*===/mi.test(String(text || ''));
    }

    basicGenerationOptions (state = this.state) {
        const profile = basicProfileFor(this.codeDevice(), state.basicProfile);
        return {profile: profile?.dialect === 'ms' ? 'ms' : 'bbc', lineNumbers: state.basicLineNumbers || Boolean(this.selectedPicoBasicMachine()),
            ...(this.usesCrispBasicInterpreter(profile, state) && state.basicPortableLibrary ? {mode: 'crispbasic'} : {})};
    }

    async selectBasicProfile (id) {
        if (id === '__all_profiles__') {
            this.setState(state => ({basicProfileOverride: !state.basicProfileOverride}));
            return;
        }
        const device = this.codeDevice();
        if (id === ACK_BASIC_PROFILE) {
            const environment = this.codeProfileEnvironment();
            if (!ackBasicAvailable(device, environment)) {
                if (!this.state.basicProfileOverride) return;
                const targets = codeProfileMachineOptions(ACK_BASIC_PROFILE, environment)
                    .map(machine => ({...machine, id: machine.id || '', label: machine.id ? machine.label : this.L.codeInAppTarget}));
                const de = pickLocale(this.props.locale) === 'de';
                const target = await this.chooseCodeTarget(de ? 'Zielsystem für ACK BASIC wählen' : 'Choose a machine for ACK BASIC', targets);
                if (target === null || this._unmounted || this.codeDevice() !== device) return;
                await this.setDevice(target || null, {basicEditor: ACK_BASIC_PROFILE});
                return;
            }
            this.setState({basicProfileOverride: false});
            return this.switchTab(ACK_BASIC_PROFILE);
        }
        const profile = basicProfileChoices(device).find(candidate => candidate.id === id);
        if (!basicProfileAvailable(profile, {
            remoteImages: remoteMachineImagesAllowed(),
            ...(profile?.openSe && {remoteToolchains: remoteToolchainsAllowed()})
        }) ||
            (!this.state.basicProfileOverride && !basicProfileCompatible(profile, device))) return;
        const profileTarget = profile.device || ((profile.inApp || (profile.browser && !basicProfileCompatible(profile, device))) ? null : device);
        if (profileTarget !== device) {
            return this.setDevice(profileTarget, {basicEditor: 'basic', basicProfile: profile});
        }
        if (this.state.lang !== 'basic') {
            await this.switchTab('basic');
            if (this._unmounted || this.codeDevice() !== device) return;
            await new Promise(resolve => this.setState({basicProfileOverride: false}, resolve));
        }
        if (this._unmounted || this.state.lang !== 'basic' || this.codeDevice() !== device) return;
        return this.applyBasicProfile(profile);
    }

    applyBasicProfile (profile, retargeted = false) {
        const profileDevice = profile.device && (retargeted || this.state.basicProfileDevice === this.codeDevice())
            ? profile.device : null;
        const libraryTarget = profileDevice || (this.state.basicProfileDevice ? null : this.state.libraryTarget);
        this.setGenOpt({libraryTarget, basicProfileDevice: profileDevice, picoBasicMachine: null,
            basicProfile: profile.id, basicEngine: profile.id === 'bbc' ? 'z80' : 'crispbasic',
            ...((profile.circuitHost || profile.sourceTarget === 'cpm8080') && {libraryProgram: null}),
            basicFilename: 'editor.bas', basicWarnings: [], basicGenerationFailed: false});
        // Let React commit the generator options before taking the history snapshot.
        return new Promise(resolve => this.setState({basicProfileOverride: false}, resolve));
    }

    selectedPicoBasicMachine () {
        return this.state.libraryTarget === 'pico' ? this.state.picoBasicMachine : null;
    }

    selectedBasicProfile () {
        const {basicProfile, basicEngine} = this.state;
        const device = this.codeDevice();
        if (device && basicProfile === 'crispbasic' && (this.state.basicConnectCircuit || this.state.basicPortableLibrary)) {
            return basicProfileFor(null, 'crispbasic');
        }
        const program = this.state.libraryProgram;
        const guestProfile = program?.machine === device ? program?.basicProfile : undefined;
        const profile = this.selectedPicoBasicMachine()?.profile || guestProfile || basicProfileFor(device, basicProfile);
        return profile?.id === 'bbc' && basicEngine === 'crispbasic' && !device ? basicProfileFor(null, 'crispbasic') : profile;
    }

    usesCrispBasicInterpreter (profile = this.selectedBasicProfile(), state = this.state) {
        return Boolean(profile?.browser ||
            (state.basicProfile === 'crispbasic' && (state.basicConnectCircuit || state.basicPortableLibrary)) ||
            (profile?.id === 'bbc' && !this.codeDevice() && state.basicEngine === 'crispbasic'));
    }

    standaloneBasicProfile (lang = this.state.lang) {
        if (lang !== 'basic') return null;
        const profile = this.selectedBasicProfile();
        return profile?.standalone ? profile : null;
    }

    picoBasicHardwareText (key) {
        const de = pickLocale(this.props.locale) === 'de';
        const strings = {
            terminal: ['Pico UART', 'Pico-UART'],
            download: ['Download Pico BASIC UF2', 'Pico-BASIC-UF2 herunterladen'],
            send: ['Replace Pico listing and run…', 'Programm auf Pico ersetzen und ausführen…'],
            disconnect: ['Disconnect Pico UART', 'Pico-UART trennen'],
            reset: ['Reset the Pico now. Keep the USB-to-UART adapter connected.', 'Pico jetzt zurücksetzen. Den USB-UART-Adapter verbunden lassen.'],
            sent: ['Listing sent to Pico UART. Use Controller for input and output.', 'Programm an Pico-UART gesendet. Ein- und Ausgabe erfolgen im Controller.'],
            noPort: ['No serial adapters found.', 'Keine seriellen Adapter gefunden.'],
            port: ['Enter the number of your USB-to-UART adapter.', 'Nummer des USB-UART-Adapters eingeben.'],
            badPort: ['Choose a number from the adapter list.', 'Eine Nummer aus der Adapterliste auswählen.'],
            firmware: ['Copy the UF2 to the RPI-RP2 drive in BOOTSEL mode. The download contains the interpreter.',
                'UF2 im BOOTSEL-Modus auf das Laufwerk RPI-RP2 kopieren. Der Download enthält den Interpreter.']
        };
        return strings[key][de ? 1 : 0];
    }

    async downloadPicoBasicFirmware (profile) {
        if (this.state.busy) return;
        const build = this.beginCodeBuild(() => this.selectedBasicProfile()?.id);
        if (!build) return;
        this.setState({busy: true});
        let status;
        try {
            const bytes = await loadPicoBasicFirmware(profile, {signal: build.signal});
            if (!build.current()) return;
            await downloadBlob(`${profile.media}.uf2`, new Blob([bytes], {type: 'application/octet-stream'}),
                {isCurrent: build.current});
            status = this.picoBasicHardwareText('firmware');
        } catch (error) {
            status = error.message;
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    }

    closePicoBasicHardware = error => {
        const job = this._picoBasicHardware;
        if (!job) return this._picoBasicClosing;
        this._picoBasicHardware = null;
        job.controller.abort();
        job.unmirror?.();
        window.removeEventListener('bw-machine-media-load', job.mediaChanged);
        const close = job.session ? () => job.session.close() : () => job.transport?.close();
        const closing = Promise.resolve().then(close).catch(() => {}).finally(() => {
            if (this._picoBasicClosing === closing) this._picoBasicClosing = null;
        });
        this._picoBasicClosing = closing;
        if (!this._unmounted) this.setState({
            picoBasicConnected: false, status: error ? String(error.message || error) : '', ...(job.sending && {busy: false})
        });
        return closing;
    };

    async sendPicoBasicToHardware (profile) {
        if (this.state.busy || this._picoBasicClosing) return;
        let commands;
        try {
            commands = picoBasicProfileCommands(this.activeCode(), profile);
        } catch (error) {
            this.setState({status: error.message});
            return;
        }
        const existing = this._picoBasicHardware;
        if (existing && existing.profile.id !== profile.id) return;
        const job = existing || {profile, controller: new AbortController(), mediaChanged: () => this.closePicoBasicHardware()};
        job.sending = true;
        this._picoBasicHardware = job;
        const owns = () => !this._unmounted && this._picoBasicHardware === job;
        this.setState({busy: true, status: '', output: null});
        try {
            if (!existing) {
                // Invoke the browser chooser before any asynchronous module loading.
                const port = !window.__TAURI__?.core ? await navigator.serial.requestPort() : null;
                if (!owns()) return;
                const [{createPicoBasicConsole}, {Terminal}, tauri, {webSerialTransport}] = await Promise.all([
                    import('../../lib/bw-machines/pico-basic-console.js'),
                    import(/* webpackChunkName: "bw-xterm" */ '@xterm/xterm'),
                    import('../../lib/pico-tauri-transport.js'),
                    import('../../lib/pico-repl.js')
                ]);
                if (!owns()) return;
                const {baudRate} = picoBasicConsoleSpec(profile.dialect);
                if (port) {
                    await port.open({baudRate});
                    try {
                        if (!owns()) return;
                        job.transport = webSerialTransport(port, {throwOnEof: true});
                    } finally {
                        if (!job.transport) await port.close().catch(() => {});
                    }
                } else {
                    const ports = await tauri.listPorts();
                    if (!owns()) return;
                    if (!ports.length) throw new Error(this.picoBasicHardwareText('noPort'));
                    const choices = ports.map((path, i) => `${i + 1}. ${path}`).join('\n');
                    const choice = await promptAsync(`${this.picoBasicHardwareText('port')}\n${choices}`, ports.length === 1 ? '1' : '');
                    if (choice === null || !owns()) return;
                    const path = ports[Number(choice) - 1];
                    if (!path) throw new Error(this.picoBasicHardwareText('badPort'));
                    job.transport = await tauri.openTransport(path, baudRate, {signal: job.controller.signal});
                }
                if (!owns()) {
                    await job.transport.close();
                    return;
                }
                job.session = createPicoBasicConsole({
                    transport: job.transport, cursor: new Terminal({cols: 80, rows: 24, scrollback: 0, allowProposedApi: true}),
                    dialect: profile.dialect, openingMessage: this.picoBasicHardwareText('reset'),
                    onError: error => { if (owns()) this.closePicoBasicHardware(error); }
                });
                setCircuitView({fullWidth: false, dock: 'controller'});
                job.unmirror = window.bwMirrorMachineTerminal?.({
                    title: this.picoBasicHardwareText('terminal'), raw: job.session.terminal
                }, true);
                window.addEventListener('bw-machine-media-load', job.mediaChanged);
                this.setState({picoBasicConnected: true, status: this.picoBasicHardwareText('reset')});
            }
            await job.session.run(commands);
            if (owns()) this.setState({status: this.picoBasicHardwareText('sent')});
        } catch (error) {
            if (owns()) await this.closePicoBasicHardware(error.name === 'NotFoundError' ? null : error);
        } finally {
            if (owns()) {
                if (!job.session) this.closePicoBasicHardware();
                else {
                    job.sending = false;
                    this.setState({busy: false});
                }
            }
        }
    }

    async runPicoBasic (source, profile) {
        if (this.state.busy || this.state.running || this._unmounted) return;
        if (!remoteMachineImagesAllowed()) {
            this.setState({status: 'Remote machine images are disabled in this build.'});
            return;
        }
        const media = libraryMedia.find(entry => entry.id === profile.media);
        const selected = this.selectedPicoBasicMachine();
        const codeRoute = this._codeRunRoute;
        const controller = new AbortController();
        const {signal} = controller;
        const matchesSource = () => this.activeCode() === source;
        const build = {signal, matchesSource, allowLanguageSwitch: true, stopOnCodeStop: true,
            abort: () => controller.abort()};
        this._libraryBuild = build;
        const isCurrent = () => !this._unmounted && this._libraryBuild === build && !signal.aborted &&
            this._codeRunRoute === codeRoute && this.codeDevice() === 'pico' && this.state.lang === 'basic' &&
            matchesSource() && this.selectedPicoBasicMachine() === selected && this.selectedBasicProfile()?.id === profile.id;
        try {
            const closing = this.closePicoBasicHardware();
            this.setState({busy: true, status: this.L.basicLoading, output: null, basicRawOutput: '', basicIsBbc: false});
            if (closing) await closing;
            if (!isCurrent()) return;
            const config = selected?.config || await openLibraryMedia(media, {signal});
            if (!isCurrent()) return;
            await runMachineConfig(config, {picoBasicSource: source, isCurrent, signal, codeRoute, awaitBoot: true,
                ...(profile.library ? {picoBasicLibrary: profile.library} : {})});
            if (isCurrent()) this.setState({status: ''});
        } catch (error) {
            if (isCurrent()) this.setState({status: error.message});
        } finally {
            this.finishLibraryBuild(build, isCurrent);
        }
    }

    async runGuestBasic (source, profile) {
        if (this.state.busy || this.state.running || this._unmounted) return;
        const item = libraryMedia.find(entry => entry.id === profile.guestLibrary);
        const codeRoute = this._codeRunRoute;
        const controller = new AbortController();
        const {signal} = controller;
        const matchesSource = () => this.activeCode() === source;
        const build = {signal, matchesSource, allowLanguageSwitch: true, stopOnCodeStop: true,
            abort: () => controller.abort()};
        this._libraryBuild = build;
        const isCurrent = () => !this._unmounted && this._libraryBuild === build && !signal.aborted &&
            this._codeRunRoute === codeRoute && this.state.lang === 'basic' &&
            this.selectedBasicProfile()?.id === profile.id && matchesSource();
        this.setState({busy: true, status: this.L.basicLoading, output: null});
        try {
            const media = await loadLibraryFloppy(item, null, signal);
            if (!isCurrent()) return;
            const program = item.codeFromFloppy(media);
            const {config, fetcher} = program.rebuild(source, signal);
            setCircuitView({fullWidth: false, dock: 'controller'});
            await runMachineConfig(config, {fetcher, isCurrent, signal, codeRoute, awaitBoot: true});
            if (isCurrent()) this.setState({status: ''});
        } catch (error) {
            if (isCurrent()) this.setState({status: error.message});
        } finally {
            this.finishLibraryBuild(build, isCurrent);
        }
    }

    async runCompiledBoardBasic () {
        const device = this.codeDevice();
        const source = this.activeCode();
        const isEsp8266 = esp8266BasicRunAvailable(device);
        if ((!isEsp8266 && !avrBasicRunAvailable(device)) || !source.trim() || this.state.basicGenerationFailed ||
            this.basicGenerationPlaceholder(source)) return;
        const build = this.beginCodeBuild(() => this.activeCode(), {allowLanguageSwitch: true});
        if (!build) return;
        this._codeBuild.stopOnCodeStop = true;
        recordDiagnostic('code', 'BASIC execution resolved', {profile: this.selectedBasicProfile()?.id,
            machine: device, execution: isEsp8266 ? 'esp8266-open-runtime' : 'avr-board-hex'});
        this.setState({busy: true, status: this.L.basicC99Compiling, output: null, basicDiagnostic: null});
        try {
            const built = isEsp8266 ? await buildEsp8266BasicFirmware(source, build.signal) :
                await buildAvrBasicFirmware(source, device, build.signal, {lines: true});
            if (!build.finish()) return;
            // avr-gcc's line sites give the Code debugger breakpoints and source steps on avr8js.
            const {lines, ...detail} = built;
            if (lines) {
                try {
                    detail.firmware = {...detail.firmware, sourceBreakpoints: [...this.state.ideBreakpoints],
                        debugInfo: firmwareLineDebugInfo(lines, {source: this.codeSourceDebugIdentity(source, 'basic'),
                            imageText: detail.firmware.text, authoredFile: 'editor.bas', architecture: 'avr',
                            producer: 'avr-gcc-dwarf'})};
                } catch (error) {
                    console.warn('No source map for this AVR image:', error.message);
                }
            }
            showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
                window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
            this.deliverAssembly(detail, null, '');
        } catch (error) {
            if (!build.finish()) return;
            const diagnostic = this.crispBasicDiagnostic(error, this.state.basicFilename || 'editor.bas');
            this.setState({busy: false, status: diagnostic.message, basicDiagnostic: diagnostic});
            this.setHighlightedLine(diagnostic.line);
        }
    }

    async runPybadgeBasic () {
        const source = this.activeCode();
        if (!pybadgeBasicRunAvailable(this.codeDevice()) || !source.trim() || this.state.basicGenerationFailed ||
            this.basicGenerationPlaceholder(source)) return;
        const build = this.beginCodeBuild(() => this.activeCode());
        if (!build) return;
        this._codeBuild.stopOnCodeStop = true;
        recordDiagnostic('code', 'BASIC execution resolved', {profile: PYBADGE_BASIC_PROFILE, machine: 'pybadge',
            execution: 'pybadge-uart-elf'});
        this.setState({busy: true, status: this.L.basicC99Compiling, output: null, basicDiagnostic: null});
        try {
            if (!await loadLabwired()) throw new Error('The LabWired simulator is unavailable in this build.');
            if (!build.current()) { build.finish(); return; }
            const bytes = await buildPybadgeBasic(source, build.signal);
            if (!build.finish()) return;
            const detail = {format: 'firmware', target: 'pybadge', kind: 'labwired', labwiredChip: PYBADGE_UART_SIM,
                firmware: {name: 'pybadge-basic.elf', bytes, device: 'pybadge', focusController: true}};
            showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
                window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
            this.deliverAssembly(detail, null, '');
        } catch (error) {
            if (!build.finish()) return;
            const diagnostic = this.crispBasicDiagnostic(error, this.state.basicFilename || 'editor.bas');
            this.setState({busy: false, status: diagnostic.message, basicDiagnostic: diagnostic});
            this.setHighlightedLine(diagnostic.line);
        }
    }

    async runCalliopeBasic () {
        const source = this.activeCode();
        if (!calliopeBasicRunAvailable(this.codeDevice()) || !source.trim() || this.state.basicGenerationFailed ||
            this.basicGenerationPlaceholder(source)) return;
        const build = this.beginCodeBuild(() => this.activeCode());
        if (!build) return;
        this._codeBuild.stopOnCodeStop = true;
        recordDiagnostic('code', 'BASIC execution resolved', {profile: CALLIOPE_BASIC_PROFILE, machine: 'calliopemini',
            execution: 'calliope-nrf51-labwired'});
        this.setState({busy: true, status: this.L.basicC99Compiling, basicDiagnostic: null, output: null});
        try {
            if (!await loadLabwired()) throw new Error('The LabWired simulator is unavailable in this build.');
            if (!build.current()) { build.finish(); return; }
            const {hex: text, lines} = await buildCalliopeBasicFirmware(source, build.signal, {lines: true});
            if (!build.finish()) return;
            // Line sites from the service (GCC's DWARF for #line-marked C) give
            // the Code debugger breakpoints and source steps on this image.
            let sourceDebug = {};
            if (lines) {
                try {
                    sourceDebug = {debugInfo: firmwareLineDebugInfo(lines, {source: this.codeSourceDebugIdentity(source, 'basic'),
                        imageText: text, authoredFile: 'editor.bas'}), sourceBreakpoints: [...this.state.ideBreakpoints]};
                } catch (error) {
                    console.warn('No source map for this Calliope image:', error.message);
                }
            }
            const detail = {format: 'firmware', target: 'calliopemini', kind: 'labwired', labwiredChip: CALLIOPE_BASIC_BOARD,
                firmware: {name: 'calliope-mini-v1-basic.hex', text, device: 'calliopemini',
                    focusController: true, clearOnStop: true, ...sourceDebug}};
            showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
                window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
            this.deliverAssembly(detail, null, '');
        } catch (error) {
            if (!build.finish()) return;
            const diagnostic = this.crispBasicDiagnostic(error, this.state.basicFilename || 'editor.bas');
            this.setState({busy: false, status: diagnostic.message, basicDiagnostic: diagnostic});
            this.setHighlightedLine(diagnostic.line);
        }
    }

    async runKim1Basic () {
        const source = this.activeCode();
        if (!kim1BasicRunAvailable(this.codeDevice()) || !source.trim() || this.state.basicGenerationFailed ||
            this.basicGenerationPlaceholder(source)) return;
        const build = this.beginCodeBuild(() => this.activeCode(), {allowLanguageSwitch: true});
        if (!build) return;
        this._codeBuild.stopOnCodeStop = true;
        this._kim1BasicTerminal?.();
        const german = pickLocale(this.props.locale) === 'de';
        this.setState({busy: true, status: german ? 'KIM-1-BASIC wird kompiliert …' : 'Compiling KIM-1 BASIC…',
            output: null, basicDiagnostic: null});
        let session, accepted;
        try {
            const hex = await buildKim1BasicHex(source, build.signal);
            if (build.current()) session = await createKim1BasicTerminal(hex, german ? 'de' : 'en');
            accepted = build.finish();
            if (!accepted) {
                session?.dispose();
                return;
            }
            this.props.vm.stopAll?.();
            window.bwStopMachineVideo?.();
            const unmirror = window.bwMirrorMachineTerminal(session, true);
            this._kim1BasicTerminal = () => {
                this._kim1BasicTerminal = null;
                unmirror();
                session.dispose();
            };
            session.start();
            this.setState({busy: false, status: ''});
        } catch (error) {
            if (!accepted && !build.finish()) return;
            if (this._kim1BasicTerminal) this._kim1BasicTerminal();
            else session?.dispose();
            const diagnostic = this.crispBasicDiagnostic(error, this.state.basicFilename || 'editor.bas');
            this.setState({busy: false, status: diagnostic.message, basicDiagnostic: diagnostic});
            this.setHighlightedLine(diagnostic.line);
        }
    }

    async runMicrobitBasic ({download = false} = {}) {
        const source = this.activeCode();
        const available = download ? microbitBasicFirmwareAvailable : microbitBasicRunAvailable;
        if (this.state.lang !== 'basic' || this.selectedBasicProfile()?.id !== MICROBIT_BASIC_SOURCE_PROFILE ||
            !available(this.codeDevice()) || !source.trim() || this.state.basicGenerationFailed ||
            this.basicGenerationPlaceholder(source)) return;
        const build = this.beginCodeBuild(() => this.activeCode());
        if (!build) return;
        this._codeBuild.stopOnCodeStop = true;
        this.setState({busy: true, status: this.L.basicC99Compiling, basicDiagnostic: null, output: null});
        try {
            if (!download && !await loadLabwired()) throw new Error('The LabWired simulator is unavailable in this build.');
            if (!build.current()) { build.finish(); return; }
            // Run asks for BASIC line sites as well; a download needs only the HEX.
            const {hex, lines} = await buildMicrobitBasicFirmware(source, build.signal, {lines: !download});
            if (!build.current()) { build.finish(); return; }
            if (download) {
                await this.saveBlob(hex, 'microbit-v2-basic.hex', 'text/plain',
                    {allowBrowserShare: false, isCurrent: build.current});
            } else {
                const bytes = await microbitV2HexToElf(hex);
                if (!build.current()) { build.finish(); return; }
                // The ELF is converted from this HEX: the map is checked against the HEX text.
                let sourceDebug = {};
                if (lines) {
                    try {
                        sourceDebug = {debugImageText: hex, sourceBreakpoints: [...this.state.ideBreakpoints],
                            debugInfo: firmwareLineDebugInfo(lines, {source: this.codeSourceDebugIdentity(source, 'basic'),
                                imageText: hex, authoredFile: 'editor.bas'})};
                    } catch (error) {
                        console.warn('No source map for this micro:bit image:', error.message);
                    }
                }
                showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
                    window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
                this.deliverAssembly({format: 'firmware', target: 'microbit', kind: 'labwired',
                    labwiredChip: MICROBIT_V2_LABWIRED_BOARD,
                    firmware: {name: 'microbit-v2-basic.elf', bytes, device: 'microbit', focusController: true, ...sourceDebug}},
                null, '');
            }
            if (build.finish()) this.setState({busy: false, status: ''});
        } catch (error) {
            if (!build.finish()) return;
            const diagnostic = this.crispBasicDiagnostic(error, this.state.basicFilename || 'editor.bas');
            this.setState({busy: false, status: diagnostic.message, basicDiagnostic: diagnostic});
            this.setHighlightedLine(diagnostic.line);
        }
    }

    async runSpectrumBasic ({download = false} = {}) {
        const source = this.activeCode();
        const device = this.codeDevice();
        if (!isSpectrumAssemblyTarget(device) || !remoteToolchainsAllowed() || !source.trim() ||
            this.state.basicGenerationFailed || this.basicGenerationPlaceholder(source)) return;
        const build = this.beginCodeBuild(() => this.activeCode());
        if (!build) return;
        this._codeBuild.stopOnCodeStop = true;
        this.setState({busy: true, status: this.L.basicC99Compiling, output: null, basicDiagnostic: null});
        try {
            // A run asks for SDCC's line records so BASIC lines can carry breakpoints.
            const {rom: bytes, lines} = await buildCrispBasicSpectrumImage({source, device, signal: build.signal,
                compile: (...args) => this.hostedCompileC(...args), lines: !download,
                filename: this.state.basicFilename || 'editor.bas'});
            if (!build.current()) { build.finish(); return; }
            if (download) {
                await downloadBlob(`${device}-basic.bin`, new Blob([bytes], {type: 'application/octet-stream'}),
                    {allowBrowserShare: false, isCurrent: build.current});
            }
            else {
                const {config, fetcher, rom} = spectrumAssemblyMedia(device, {bytes});
                const romDebugInfo = await this.z80SourceDebugInfo({lines}, rom, source, 'basic');
                if (!build.current()) { build.finish(); return; }
                setCircuitView({fullWidth: false, dock: 'controller'});
                await runMachineConfig(config, {fetcher, isCurrent: build.current, signal: build.signal,
                    codeRoute: this._codeRunRoute, awaitBoot: true,
                    ...(romDebugInfo ? {romDebugInfo, sourceBreakpoints: [...(this.state.ideBreakpoints || [])]} : {})});
            }
            if (build.finish()) this.setState({busy: false, status: ''});
        } catch (error) {
            if (!build.finish()) return;
            const diagnostic = this.crispBasicDiagnostic(error, this.state.basicFilename || 'editor.bas');
            this.setState({busy: false, status: diagnostic.message, basicDiagnostic: diagnostic});
            this.setHighlightedLine(diagnostic.line);
        }
    }

    async runOpenSeBasic (source, {download = false} = {}) {
        const profile = this.selectedBasicProfile();
        if (profile?.id !== OPENSE_BASIC_PROFILE || !basicProfileAvailable(profile, {
            remoteImages: remoteMachineImagesAllowed(), remoteToolchains: remoteToolchainsAllowed()
        }) || !source.trim()) return;
        const build = this.beginCodeBuild(() => this.activeCode());
        if (!build) return;
        this._codeBuild.stopOnCodeStop = true;
        this.setState({busy: true, status: this.L.basicEmCompiling('OpenSE BASIC'), output: null, basicDiagnostic: null});
        try {
            const tape = await compileOpenSeBasic(source, build.signal);
            if (!build.current()) { build.finish(); return; }
            if (download) {
                await downloadBlob('open-se-basic.tap', new Blob([tape], {type: 'application/octet-stream'}),
                    {allowBrowserShare: false, isCurrent: build.current});
            } else {
                const item = libraryMedia.find(entry => entry.id === 'opense-basic');
                const {config, fetcher} = await readOpenSeMedia(item, [undefined, new File([tape], 'editor.tap')],
                    build.signal);
                if (!build.current()) { build.finish(); return; }
                setCircuitView({fullWidth: false, dock: 'controller'});
                await runMachineConfig(config, {fetcher, isCurrent: build.current, signal: build.signal,
                    codeRoute: this._codeRunRoute, awaitBoot: true, autoLoadOpenSe: true});
            }
            if (build.finish()) this.setState({busy: false, status: ''});
        } catch (error) {
            if (!build.finish()) return;
            const diagnostic = this.crispBasicDiagnostic(error, this.state.basicFilename || 'editor.bas');
            this.setState({busy: false, status: diagnostic.message, basicDiagnostic: diagnostic});
            this.setHighlightedLine(diagnostic.line);
        }
    }

    async runBasic () {
        const selection = this.selectedBasicProfile();
        if (selection?.sourceTarget === 'cpm8080') {
            if (crispBasicCpmAvailable(this.codeDevice())) return this.compileCrispBasic({runOnBoard: true});
            return;
        }
        if (selection?.id === KIM1_BASIC_PROFILE) return this.runKim1Basic();
        if (selection?.id === PYBADGE_BASIC_PROFILE) return this.runPybadgeBasic();
        if (selection?.id === CALLIOPE_BASIC_PROFILE) return this.runCalliopeBasic();
        if (selection?.id === MICROBIT_BASIC_SOURCE_PROFILE) return this.runMicrobitBasic();
        if (selection?.id === crispBasicSpectrumProfile(this.codeDevice())) return this.runSpectrumBasic();
        if (selection?.id === CRISPBASIC_RISCV_PROFILE) {
            if (!RISCV_CC_ENDPOINT || !remoteToolchainsAllowed() || this.state.basicGenerationFailed ||
                this.basicGenerationPlaceholder(this.activeCode())) return;
            recordDiagnostic('code', 'BASIC execution resolved', {profile: selection.id, machine: 'riscv32',
                execution: 'riscv32-gcc'});
            const basicFile = String(this.state.basicFilename || 'editor.bas').split(/[\\/]/).pop();
            return this.runCOnRiscv('server', async source => {
                let c;
                try {
                    c = (await prepareCrispBasicRiscv({source, filename: this.state.basicFilename || 'editor.bas'})).c;
                } catch (error) {
                    if (Number.isInteger(error.line)) error.reason = 'source';
                    throw error;
                }
                // #line markers name the BASIC file in GCC's line table; the image is unchanged.
                const {withBasicLineMarkers} = await import('../../lib/basic-source-lines.js');
                return withBasicLineMarkers(c, {basicPath: basicFile, cPath: 'main.c', stride: 0});
            }, {debugLanguage: 'basic', debugFile: basicFile});
        }
        if (selection?.compiled && (esp8266BasicRunAvailable(this.codeDevice()) || avrBasicRunAvailable(this.codeDevice()))) {
            return this.runCompiledBoardBasic();
        }
        if (selection?.compiled) {
            return this.compileCrispBasic({runOnBoard: crispBasicAvrAvailable(this.codeDevice()) ||
                crispBasicStcAvailable(this.codeDevice())});
        }
        const profile = selection?.id;
        if (!profile || this.state.busy || this.state.running || this.state.basicResetting) return;
        const code = this.activeCode();
        if (!code.trim()) {
            this.setState({status: this.L.basicEmpty});
            return;
        }
        if (this.state.basicGenerationFailed || this.basicGenerationPlaceholder(code)) return;
        if (selection.openSe) return this.runOpenSeBasic(code);
        if (profile === 'crispbasic-sdl') return this.runCrispBasicSdl(code);
        if (selection.ackTarget) return this.runCrispBasicConsole(selection.ackTarget);
        if (this.usesCrispBasicInterpreter(selection)) {
            const connectCircuit = Boolean(selection.circuitHost || this.state.basicConnectCircuit);
            recordDiagnostic('code', 'BASIC execution resolved', {profile, machine: this.codeDevice() || 'scratch-stage',
                execution: 'browser-wasm', circuitConnected: connectCircuit});
            return selection.circuitHost ? this.runCrispBasic(code, null, true) : this.runCrispBasic(code);
        }
        let runSource = code;
        if (profile === 'bbc') {
            // The interpreter types the program into a CP/M console. Number a
            // wholly unnumbered buffer for that console, keeping the editor text.
            if (!/^\s*[+-]?\d/m.test(code)) runSource = editBasicLineNumbers(code.replace(/\r\n?/g, '\n'), true);
            const line = this.z80BasicNumberingIssue(runSource);
            if (line !== null) {
                this.setState({status: this.L.basicZ80Numbering(line), basicDiagnostic: null,
                    output: null, basicRawOutput: '', basicIsBbc: false});
                return;
            }
        }
        if (selection === this.state.libraryProgram?.basicProfile ||
            (profile === 'i8086-ubasic' && this.state.libraryProgram?.dosSourceName)) {
            return this.runLibraryProgram();
        }
        // The 8086 profile compiles BASIC to a .COM and boots the DOS bench (the
        // C/asm-tab path), rather than running a 6502/Z80 ROM interpreter.
        if (profile === 'i8086') return this.runBasicOn8086(code);
        if (profile === 'i8086-dos') return this.runBasicOnRealDos(code);
        // The libre DOS-native interpreter path: uBASIC.EXE runs the program on
        // the 8086 DOS bench (the language itself runs on the machine).
        if (profile === 'i8086-ubasic') return this.runBasicOnDosInterp(code);
        if (selection.guestLibrary) return this.runGuestBasic(code, selection);
        if (selection.media) return this.runPicoBasic(code, selection);
        const controller = new AbortController();
        const {signal} = controller;
        const matchesSource = () => this.activeCode() === code;
        const request = this._retroBasicRun = {controller, matchesSource, frame: null};
        const ownsRun = () => !this._unmounted && this._retroBasicRun === request;
        const fail = error => {
            if (!ownsRun()) return;
            this._retroBasicRun = null;
            this.setState({output: `Error: ${error.message}`, running: false, status: ''});
        };
        this.setState(s => ({output: '', running: true, status: this.L.basicLoading, basicRawOutput: '',
            basicIsBbc: false, crispBasicActive: false, basicDiagnostic: null, basicInputMethod: null,
            basicOutputRunId: s.basicOutputRunId + 1}));
        try {
            const isBbc = profile === 'bbc';
            const Runner = isBbc ?
                (await import(/* webpackChunkName: "bw-board" */ 'bw-board/bbc-z80-runner.js')).BbcZ80Runner :
                (await import(/* webpackChunkName: "bw-board" */ 'bw-board/basic-machine-runner.js')).BasicMachineRunner;
            if (!ownsRun()) return;
            const filename = isBbc ? 'bbcbasic.com' : 'basic.rom';
            const res = await fetch(`static/roms/${filename}`, {signal});
            if (!ownsRun()) return;
            if (!res.ok) throw new Error(`Failed to load ${filename}`);
            const bytes = new Uint8Array(await res.arrayBuffer());
            if (!ownsRun()) return;
            const runner = isBbc ? new Runner({com: bytes}).start(runSource, {maxSteps: 200_000_000, inputs: []}) :
                new Runner({rom: bytes}).start(code, {maxMs: 30000, inputs: []});
            this.setState({status: '', basicIsBbc: isBbc});
            const pumpSlice = isBbc ? 500_000 : 50;
            const tick = () => {
                request.frame = null;
                if (!ownsRun()) return;
                try {
                    const result = runner.pump(pumpSlice);
                    const basicRawOutput = isBbc ? runner.rawOutput : '';
                    if (!result.done) {
                        this.setState({output: result.output || '…', basicRawOutput});
                        if (ownsRun()) request.frame = requestAnimationFrame(tick);
                        return;
                    }
                    this._retroBasicRun = null;
                    let suffix = '';
                    if (result.reason === 'budget') suffix = '\n' + this.L.basicBudget(isBbc ? 0 : 30000);
                    else if (result.reason === 'input-exhausted') suffix = '\n' + this.L.basicInputExhausted;
                    else if (result.reason === 'no-ready-prompt') suffix = '\n' + this.L.basicNoPrompt;
                    this.setState({output: (result.output + suffix).trim() || '(no output)', running: false, basicRawOutput});
                } catch (error) {
                    fail(error);
                }
            };
            if (ownsRun()) request.frame = requestAnimationFrame(tick);
        } catch (error) {
            fail(error);
        }
    }

    // Fetch examples/index.json once — the same file the Circuit tab's gallery
    // loads (see circuit-tab.jsx loadExamples). Kept as a fetch, not an import:
    // the catalog is data for a control most users never open. An entry needs
    // source for the Code editor. Wired ROM lessons can be tagged as circuits
    // even when they ship a program and a bootable image.
    async loadCatalog () {
        if (this.state.catalog || this._catalogLoading) return;
        this._catalogLoading = true;
        try {
            const res = await fetch('examples/index.json');
            if (!res.ok) throw new Error(`HTTP ${res.status}`);
            const data = await res.json();
            const list = (Array.isArray(data) ? data : (data.examples || []))
                .filter(ex => ex.files?.program || ex.files?.circuit);
            this.setState({catalog: list, catalogError: null});
        } catch (e) {
            this.setState({catalogError: e.message});
        }
        this._catalogLoading = false;
    }

    // Normalize a device id for matching the catalog's `devices` values against
    // the Device dropdown's ids. Both sides are lowercase-with-dashes today
    // ('arduino-uno', 'stc12c5a60s2', 'attiny88', 'pico', 'eater6502'); the
    // normalization keeps a case or underscore drift from silently emptying the list.
    _normDevice (id) {
        return normalizeDeviceId(id);
    }

    beginCodeExampleSelection () {
        if (this._codeExampleSelection) this.cancelCodeExampleSelection();
        const request = {vm: this.props.vm, buffers: this.state.buffers, route: this._codeRunRoute,
            controller: new AbortController()};
        this._codeExampleSelection = request;
        return request;
    }

    ownsCodeExampleSelection (request, state = this.state) {
        if (this._unmounted || this._codeExampleSelection !== request || this.props.vm !== request.vm ||
            request.isGalleryCurrent?.() === false) return false;
        if (request.next) return state.buffers === request.next.buffers && state.lang === request.next.lang;
        if (request.trainerMachine && state.buffers === request.buffers) {
            const route = this._codeRunRoute;
            const previous = request.route;
            // Opening a trainer can release the previous trainer before the new panel selects itself.
            if (route?.lang === previous?.lang && route?.device === previous?.device &&
                (route?.machine === request.trainerMachine ||
                    (previous?.machine !== previous?.device && route?.machine === route?.device))) return true;
        }
        return this._codeRunRoute === request.route &&
            (request.applied ? request.applied.isCurrent() : state.buffers === request.buffers);
    }

    cancelCodeExampleSelection () {
        const request = this._codeExampleSelection;
        this._codeExampleSelection = null;
        request.controller.abort();
        if (request.conversion && this._conversionRequest === request.conversion) this._conversionRequest = null;
        if (request.conversion && this._conversionProjectLoad === request.conversion) this._conversionProjectLoad = null;
        if (request.busy && !this._unmounted) this.setState({busy: false});
    }

    finishCodeExampleSelection (request) {
        if (this._codeExampleSelection === request && request.busy && !this._unmounted) {
            request.busy = false;
            this.setState({busy: false}, () => {
                if (request.runAfterLoad && request.applied?.isCurrent() && this.ownsCodeExampleSelection(request)) {
                    request.runAfterLoad = false;
                    this.runActiveCode(new CustomEvent('bw-run-active-code', {cancelable: true, detail: {}}));
                }
            });
        }
    }

    applyCodeExamplePatch (request, patch) {
        return new Promise(resolve => this.setState(state => {
            if (!this.ownsCodeExampleSelection(request, state)) return null;
            request.next = patch;
            return patch;
        }, () => {
            const accepted = Boolean(request.next && this.ownsCodeExampleSelection(request));
            request.next = null;
            if (accepted) {
                request.buffers = this.state.buffers;
                request.route = this._codeRunRoute;
            }
            resolve(accepted);
        }));
    }

    async compileCodeExample (request, options) {
        if (!this.ownsCodeExampleSelection(request)) return false;
        const pending = this.compile(options);
        request.conversion = this._conversionRequest;
        const applied = await pending;
        if (this._codeExampleSelection !== request || this._codeRunRoute !== request.route ||
            request.isGalleryCurrent?.() === false || !applied?.isCurrent() || this.props.vm !== request.vm ||
            this._unmounted) return false;
        request.applied = applied;
        return true;
    }

    replaceCatalogExample (example = null) {
        if (this._lastCatalogExample?.files?.controller && this._lastCatalogExample !== example) {
            const runtime = this.props.vm?.runtime;
            if (runtime?.controllerPanel) {
                clearControllerPanel(runtime.controllerPanel);
                runtime.controllerPanel.setHideBindings?.(false);
            }
            if (runtime?.stc) delete runtime.stc.controller;
            try { localStorage.removeItem('bw-ctl-widgets'); } catch { /* live panel already cleared */ }
        }
        this._lastCatalogExample = example;
    }

    revealCodeExampleOutput (language, source, hasBench = false, hasController = false) {
        if (language === 'pseudocode' && hasArcadeConsole(codeTargetFromSource(language, source))) {
            setCircuitView({fullWidth: true, dock: 'arcade'});
        } else if (hasController) {
            setCircuitView({fullWidth: false, dock: 'controller'});
        } else if (hasBench || (language === 'pseudocode' && /^[ \t]*(?:PIN|PART)\s+/im.test(source))) {
            setCircuitView({fullWidth: true, dock: 'off'});
        }
    }

    async loadCatalogExample (ex, deviceOverride, {useAuthoredTarget = false, request = this.beginCodeExampleSelection()} = {}) {
        const isCurrent = () => this.ownsCodeExampleSelection(request);
        const {signal} = request.controller;
        let device = (deviceOverride && this._normDevice(deviceOverride)) || null;
        if (!device && ex.kind === 'full' && ex.authored) device = this._normDevice(ex.authored);
        if (!device && !useAuthoredTarget) device = this.currentDevice();
        request.busy = true;
        this.setState({showCatalog: false, busy: true, status: ''});
        try {
            const res = await fetch(`examples/${ex.files.program}`, {signal});
            if (!res.ok) throw new Error(`program: HTTP ${res.status}`);
            let src = await res.text();
            if (!isCurrent()) return;
            const exDevice = this._normDevice((src.match(/^DEVICE\s+([\w-]+)/im) || [])[1]);
            if (ex.files.rom && ex.files.circuit && /^(eater6502|6502|w65c02)$/.test(exDevice) &&
                (!device || device === exDevice)) {
                // The wired loader owns the circuit, faceplate and ROM once
                // it accepts this selection.
                const outcome = await new Promise(complete => {
                    const handled = !window.dispatchEvent(new CustomEvent('bw-open-wired-machine-example', {
                        cancelable: true, detail: {example: ex, complete, isCurrent, signal}
                    }));
                    if (!handled) complete({ok: false, error: 'The Circuit example loader is unavailable.'});
                });
                if (!isCurrent()) return false;
                this.setState({status: outcome.error ? this.L.stError(outcome.error) : ''});
                return outcome.ok === true;
            }
            let warnings = [];
            if (device && exDevice && exDevice !== device) {
                const SB3Creator = (await this.lib()).default;
                if (!isCurrent()) return;
                if (SB3Creator.retargetPseudocode) {
                    const result = SB3Creator.retargetPseudocode(src, device);
                    if (!result.ok) {
                        this.setState({status: `Cannot load "${ex.id}" for ${device}: ${(result.reasons || []).join('; ')}`});
                        return;
                    }
                    src = result.pseudocode;
                    warnings = result.warnings || [];
                }
            }
            const resolvedBench = resolveExampleBench(ex, device, exDevice);
            if (resolvedBench.error) { this.setState({status: resolvedBench.error}); return; }
            const title = ex.title?.[pickLocale(this.props.locale)] || ex.title?.en || ex.id;
            if (!await this.applyCodeExamplePatch(request, {...this.authoredCodeState('pseudocode', src),
                libraryProgram: null, libraryTarget: null, picoBasicMachine: null, basicProfileDevice: null,
                kim1Active: false, microtronicActive: false, output: null, uploads: [], codeExampleTitle: title,
                cardiacActive: false, cp1Active: false, status: warnings.join('; ')})) return;
            this.leaveCardiac();
            this.leaveCp1();
            this.publishGameControls(null);
            this.replaceCatalogExample(ex);
            this._codeArtwork = null;
            this._animationImport = null;
            this._makeCodeRequest = null;
            if (title) this.props.dispatch(setProjectTitle(title));
            const bench = resolvedBench.path &&
                {benchPath: resolvedBench.path, exampleId: ex.id, device: device || exDevice, isCurrent, signal};
            if (typeof window !== 'undefined') {
                if (bench) window.__bwExampleBench = bench;
                else delete window.__bwExampleBench;
            }
            if (!await this.compileCodeExample(request, {scratchExample: !device && !exDevice && !ex.files.controller})) return;
            if (bench && typeof window !== 'undefined') {
                this.announceMachineChange?.();
                window.dispatchEvent(new CustomEvent('bw-example-bench', {detail: bench}));
            } else if (!bench) {
                await this.retireStaleTrainers(device || exDevice || null, isCurrent);
                if (!isCurrent()) return;
            }
            let hasController = false;
            if (ex.files.controller) {
                this.setState({busy: true});
                hasController = await this.applyCodeExampleController(ex, request);
            }
            if (!isCurrent()) return false;
            this.revealCodeExampleOutput('pseudocode', src, Boolean(bench), hasController);
            return true;
        } catch (error) {
            if (isCurrent()) this.setState({status: this.L.stError(error.message)});
        } finally {
            this.finishCodeExampleSelection(request);
        }
    }

    async applyCodeExampleController (example, request) {
        try {
            const res = await fetch(`examples/${example.files.controller}`, {signal: request.controller.signal});
            if (!res.ok) return;
            const layout = await res.json();
            if (!this.ownsCodeExampleSelection(request) || !Array.isArray(layout?.widgets)) return;
            const runtime = request.vm?.runtime;
            if (!runtime?.controllerPanel) return false;
            const skipped = this.restoreCodeExampleController(runtime, layout);
            if (skipped.length) this.setState(state => this.ownsCodeExampleSelection(request) ?
                {status: [state.status, `Controller layout: skipped ${skipped.join(', ')}`].filter(Boolean).join('; ')} : null);
            if (layout.widgets.length === skipped.length) return false;
            request.controllerExample = example;
            return true;
        } catch { return false; }
    }

    restoreCodeExampleController (runtime, layout) {
        const panel = runtime.controllerPanel;
        if (!panel) return [];
        clearControllerPanel(panel);
        const skipped = [];
        for (const widget of layout.widgets) {
            try {
                const added = panel.addWidget(widget.name, widget.type, widget.config || {}, widget.layout || {});
                if (widget.binding) added.binding = {...widget.binding};
            } catch {
                skipped.push(`${widget?.name} (${widget?.type})`);
            }
        }
        panel.setHideBindings?.(!!layout.hideBindings);
        if (layout.mode) panel.setMode(layout.mode);
        if (runtime.stc) runtime.stc.controller = layout;
        return skipped;
    }

    async loadExample (key, {useAuthoredTarget = false, request = this.beginCodeExampleSelection()} = {}) {
        try {
            const loaded = key && (await this._loadBundledExamples());
            const src = loaded && loaded[key];
            if (!src || !this.ownsCodeExampleSelection(request)) return;
            const device = useAuthoredTarget ? null : this.currentDevice();
            const exampleDevice = codeTargetFromSource('pseudocode', src);
            let source = src;
            let status = '';
            if (device && exampleDevice && device !== exampleDevice) {
                const SB3Creator = (await this.lib()).default;
                if (!this.ownsCodeExampleSelection(request)) return;
                if (!SB3Creator.RETARGET_POOLS?.[device]) {
                    source = src.replace(/^DEVICE\s+[\w-]+.*$/im, `DEVICE ${device.toUpperCase()}`);
                } else {
                    const result = SB3Creator.retargetPseudocode(src, device);
                    if (result.ok) {
                        source = result.pseudocode;
                        status = result.warnings.join('; ');
                    } else status = `Loaded for ${exampleDevice} (cannot retarget to ${device}: ${result.reasons.join('; ')})`;
                }
            }
            const title = GROUPS.flatMap(group => group.items).find(([id]) => id === key)?.[1];
            if (!await this.applyCodeExamplePatch(request, {...this.authoredCodeState('pseudocode', source),
                libraryProgram: null, libraryTarget: null, picoBasicMachine: null, basicProfileDevice: null,
                kim1Active: false, microtronicActive: false, cp1Active: false, cardiacActive: false,
                output: null, uploads: [], codeExampleTitle: title || null, status})) return;
            this.leaveCardiac();
            this.leaveCp1();
            if (title) this.props.dispatch(setProjectTitle(title.replace(/^[^\p{L}\p{N}]+/u, '')));
            this._codeArtwork = null;
            this._animationImport = null;
            this._makeCodeRequest = null;
            this.replaceCatalogExample();
            delete window.__bwExampleBench;
            this.publishGameControls(GROUPS[0].items.some(([gameKey]) => gameKey === key) ? key : null);
            request.busy = true;
            if (!await this.compileCodeExample(request, {scratchExample: !device && !exampleDevice})) return;
            this.announceMachineChange?.();
            this.revealCodeExampleOutput('pseudocode', source);
            if (status) {
                this.setState(state => this.ownsCodeExampleSelection(request) ?
                    {status: [status, state.status].filter(Boolean).join(' · ')} : null);
            }
            return true;
        } catch (error) {
            if (this.ownsCodeExampleSelection(request)) this.setState({status: this.L.stError(error.message)});
        } finally {
            this.finishCodeExampleSelection(request);
        }
    }

    publishGameControls (gameKey) {
        const runtime = this.props.vm && this.props.vm.runtime;
        if (!runtime) return;
        runtime.bwGameControlKey = gameKey || null;
        runtime.emit('BW_GAME_CONTROLS_CHANGED', runtime.bwGameControlKey);
        if (gameKey && typeof window !== 'undefined') {
            try { localStorage.setItem('bw-right-pane-hidden', '0'); } catch { /* private mode */ }
            window.dispatchEvent(new CustomEvent('bw-settings-change', {
                detail: {key: 'bw-right-pane-hidden', value: '0'}
            }));
        }
    }

    gameKeyForSource (source) {
        if (!source) return null;
        const firstLine = String(source).split('\n', 1)[0].trim();
        const match = GROUPS[0].items.find(([key]) =>
            String(examples[key] || '').split('\n', 1)[0].trim() === firstLine);
        return match ? match[0] : null;
    }
    // Sprite names declared in the current pseudocode — used to populate the
    // "associate SVG → sprite" dropdowns so you pick a real sprite, not guess a name.
    spriteNames () {
        const src = this.state.lang === 'pseudocode' ? this.activeCode() : this.state.buffers.pseudocode;
        const names = [];
        const re = /^\s*SPRITE\s+([^\s:]+)/gm;
        let m;
        while ((m = re.exec(src || '')) !== null) names.push(m[1]);
        return names;
    }
    handleFiles (e) {
        const files = Array.from(e.target.files || []);
        files.forEach(f => {
            if (!/\.svg$/i.test(f.name) && !f.type.includes('svg')) return;
            const reader = new FileReader();
            reader.onload = () => this.setState(s => ({
                uploads: [...s.uploads, {sprite: '', filename: f.name, svg: String(reader.result), mode: 'replace'}]
            }));
            reader.readAsText(f);
        });
        e.target.value = '';
    }
    setUpload (i, patch) {
        this.setState(s => ({uploads: s.uploads.map((u, idx) => (idx === i ? {...u, ...patch} : u))}));
    }
    removeUpload (i) {
        this.setState(s => ({uploads: s.uploads.filter((_, idx) => idx !== i)}));
    }
    // Compile the active tab's code to blocks. Python/JavaScript go through their
    // parser to pseudocode first. After loading, the other two tabs are regenerated
    // from the compiled project so all three stay consistent.
    /**
     * The ASM tab reads back to blocks only for 8086 assembly the ▶ button
     * produced (plan task L1): the reader lifts the emitter's own shapes and
     * refuses everything else by name. Other devices' assembly stays one-way.
     */
    canLiftAsm () {
        return this.state.lang === 'asm' && this.state.asmMode === 'source' &&
            asmTargetForDevice(this.currentDevice()) === 'i8086';
    }

    // The Blocks route lets supported hardware run the program through its normal debugger.
    async runViaBlocksOnDevice () {
        await this.compile();
        if (this.state.conversionReport?.preserved) showCircuitDebugger();
    }
    async compile ({strict = false, pseudocode = null, scratchExample = false, preserveHistory = false, sourceIsCurrent} = {}) {
        if (pseudocode == null && this.state.lang === 'basic' && this.standaloneBasicProfile()) return;
        const vm = this.props.vm;
        const conversionRequest = {};
        this._conversionRequest = conversionRequest;
        const buffersAtStart = this.state.buffers;
        const languageAtStart = this.state.lang;
        let authoredDocument = this.codeDocumentSnapshot();
        if (typeof pseudocode === 'string' &&
            (authoredDocument.lang !== 'pseudocode' || authoredDocument.code !== pseudocode)) {
            authoredDocument = editCodeDocument(authoredDocument, {lang: 'pseudocode', code: pseudocode,
                runtime: null, generationOptions: this.codeGenerationOptions()});
        }
        let ownedAnimation = this._animationImport;
        let ownedMakeCodeRequest = this._makeCodeRequest;
        const ownsConversion = () => !this._unmounted && this.props.vm === vm &&
            this._conversionRequest === conversionRequest;
        // Buffers are immutable editor revisions. Equality of the source text
        // alone would allow an edit/revert to revive an older conversion.
        const ownsEditor = state => ownsConversion() && sourceIsCurrent?.() !== false &&
            state.buffers === buffersAtStart && state.lang === languageAtStart &&
            this._animationImport === ownedAnimation && this._makeCodeRequest === ownedMakeCodeRequest;
        const publishEditor = (patch, callback) => this.setState(state => ownsEditor(state) ?
            (typeof patch === 'function' ? patch(state) : patch) : null, callback);
        // A device retarget compiles the rewritten canonical program even when
        // a generated, one-way language tab is visible. Ordinary To blocks still
        // compiles the active editable language and keeps its existing checks.
        const lang = typeof pseudocode === 'string' ? 'pseudocode' : this.state.lang;
        if (!TWO_WAY.has(lang) && !this.canLiftAsm()) { this.setState({busy: false, status: this.L.stCOneWay}); return; }
        this.setState({busy: true, status: this.L.stCompiling});
        const pending = this._animationImport;
        const uploads = this.state.uploads;
        const appliedUploads = new Set();
        const stage = this.props.vm.runtime.getTargetForStage();
        const activeAtStart = this.activeCode();
        try {
            let source = typeof pseudocode === 'string' ? pseudocode : this.activeCode();
            const refusal = codeDocumentConversionRefusal(this.state.codeDocument, lang, source);
            if (refusal) throw new Error(refusal);
            if (lang === 'pseudocode' && validateCrispBasicPseudocode(source)) throw crispBasicModeError('To blocks');
            let parseWarnings = [];
            if (lang === 'asm') {
                const lift = (await import(/* webpackChunkName: "bw-asm-reader" */ '../../lib/bw-asm/asm-8086-to-pseudocode.js')).default;
                const res = lift(source);
                if (!res.ok) {
                    publishEditor({status: this.L.asmLiftRefused(res.error.message, res.stats.lifted)});
                    return;
                }
                source = this.convertedSource(res);
                parseWarnings = [this.L.asmLifted(res.stats.lifted)];
            } else if (lang === 'python') {
                const res = (await import(/* webpackChunkName: "sb3-creator-readers" */ '../../lib/robot-lab-pseudocode.js')).readPython(source);
                if (strict && res.unsupported?.length) throw new Error(res.unsupported.join(' · '));
                source = this.convertedSource(res); parseWarnings = res.warnings || [];
            } else if (lang === 'javascript') {
                const res = (await import(/* webpackChunkName: "sb3-creator-readers" */ '../../lib/robot-lab-pseudocode.js')).readJavaScript(source);
                source = this.convertedSource(res); parseWarnings = res.warnings || [];
            } else if (lang === 'basic') {
                if (this.state.basicGenerationFailed || this.basicGenerationPlaceholder(source)) {
                    throw new Error((this.state.basicWarnings || []).join('\n') || 'BASIC generation was refused. Remove or replace the generation-error banner.');
                }
                const res = (await import(/* webpackChunkName: "sb3-creator-basic" */ '../../lib/sb3-creator-basic.js')).default(source);
                if (res.ok === false) throw new Error((res.reasons || []).join('\n') || 'BASIC conversion refused.');
                source = this.convertedSource(res); parseWarnings = res.warnings || [];
            } else if (DOS_LANG[lang]) {
                const res = (await DOS_LANG[lang].load()).default(source);
                source = this.convertedSource(res);
                parseWarnings = res.warnings || [];
                // The checked Cowgol reader describes its integer profile in
                // warnings. Any rejected source arrives through ok:false.
                if (strict && lang !== 'cowgol' && parseWarnings.length) throw new Error(parseWarnings.join(' · '));
            } else if (lang === 'c') {
                // Keil C51 is a different dialect — sbit/sfr/_at_/reg5x headers that SDCC
                // does not accept and our front end does not model. stc-compiler already
                // solves that (546/597 of an 86-repo corpus), so normalise through it first
                // rather than teaching the front end a second dialect. Best effort: if the
                // service is unreachable we parse the original text and say so.
                let text = source;
                if (this.looksLikeKeil(source)) {
                    const t = await this.translateKeil(source);
                    if (t.ok) { text = t.code; parseWarnings.push('Keil C51 normalised to SDCC via stc-compiler'); }
                    else parseWarnings.push(`could not reach the Keil translator (${t.error}) — parsing the original`);
                }
                const hostC = /@bw-program/.test(text);
                const res = !hostC && !authoredDocument.target ?
                    (await import('../../lib/sb3-creator-c-stdio.js')).readStdioC(text) || await this.readC(text) :
                    await this.readC(text);
                if (strict && scratchExample && hostC) {
                    // The host reader places its diagnostics before the script
                    // headers. Refuse them instead of running a partial program.
                    const diagnostics = /^(?:# [^\n]*\n)+/.exec(res.pseudocode)?.[0];
                    if (diagnostics) throw new Error(diagnostics.trimEnd().split('\n').map(line => line.slice(2)).join(' · '));
                }
                source = this.convertedSource(res); parseWarnings = parseWarnings.concat(res.warnings || []);
            }
            if (validateCrispBasicPseudocode(source)) throw crispBasicModeError('To blocks');
            const SB3Creator = (await this.lib()).default;
            const creator = new SB3Creator();
            creator.parse(source);
            if (lang === 'cowgol' && strict && scratchExample && creator.project.stc?.device) {
                throw new Error(this.L.cowgolRequiresStageSource);
            }
            const sourceDeclarations = JSON.parse(JSON.stringify(creator.project));
            const missing = [];
            uploads.forEach(u => {
                const name = (u.sprite || '').trim();
                if (!name || !u.svg) return;
                const ok = u.mode === 'add' ?
                    creator.addCustomSVGCostume(name, u.svg, u.filename.replace(/\.svg$/i, '')) :
                    creator.applyCustomSVG(name, u.svg);
                // A game's art keeps the name the translation gave it (hero,
                // coinAnimation 2) instead of the creator's default costume1,
                // so the costume list in the paint editor says what each is.
                if (ok && u.mode !== 'add' && u.costumeName) {
                    const target = creator.project.targets.find(t => !t.isStage && t.name === name);
                    if (target?.costumes?.[0]) target.costumes[0].name = String(u.costumeName);
                }
                if (!ok) missing.push(name);
                else appliedUploads.add(u);
            });
            if (strict && ((lang !== 'cowgol' && parseWarnings.length) || creator.warnings.length)) throw new Error([...parseWarnings, ...creator.warnings].join(' · '));
            const context = codeArtworkMatches(this.props.vm, this._codeArtwork) ? this._codeArtwork : null;
            if (lang === 'pseudocode' && this._makeCodeProject && this._makeCodeProject.files &&
                typeof this._makeCodeImportedCode === 'string' && source === this._makeCodeImportedCode) {
                creator.project.bwMakeCode = makeCodeOriginal.record(this._makeCodeProject.target,
                    this._makeCodeProject.files, this._makeCodeProject.name);
                if (this._makeCodeProject.dependencyInputs) creator.project.bwMakeCode.dependencyInputs = this._makeCodeProject.dependencyInputs;
            }
            const blob = await creator.generateSB3();
            let projectBytes = await blob.arrayBuffer();
            let artwork = null;
            if (context || pending) {
                const module = await import('jszip');
                const ZIP = module.default || module;
                const zip = await ZIP.loadAsync(projectBytes);
                if (context) retainCodeArtwork(zip, creator.project, this.props.vm, context, uploads);
                const revision = context && captureCodeArtworkRevision(this.props.vm, context);
                if (pending) {
                    if (pending.stage !== stage) throw new Error('The loaded project changed since this animation import. Import it again.');
                    const {installAnimationImport} = await import('../../lib/bw-animation-import.js');
                    const storage = this.props.vm.runtime.storage;
                    await installAnimationImport(zip, pending.resources, bytes => storage.createAsset(
                        storage.AssetType.ImageVector, storage.DataFormat.SVG, bytes, null, true).assetId);
                }
                projectBytes = await zip.generateAsync({type: 'arraybuffer', compression: 'DEFLATE'});
                artwork = await inspectArtwork(projectBytes);
                if (artwork.outcome === 'invalid' || (context && (!codeArtworkMatches(this.props.vm, context) ||
                    !codeArtworkRevisionMatches(this.props.vm, revision)))) {
                    throw new Error(artwork.reason || 'Artwork or the loaded project changed while preparing this conversion. Read From blocks again.');
                }
            }
            if (!ownsEditor(this.state)) return;
            if (this.props.vm.runtime.getTargetForStage() !== stage || this._animationImport !== pending || this.state.uploads !== uploads ||
                this.activeCode() !== activeAtStart) throw new Error('The code or loaded project changed while preparing this conversion. Try again.');
            // A request still preparing a new conversion does not revoke the
            // metadata of the project this load actually applies. A newer VM
            // load or a changed loaded stage does revoke that authority.
            this._conversionProjectLoad = conversionRequest;
            if (preserveHistory) await loadProjectPreservingHistory(this.props.vm, projectBytes);
            else await this.props.vm.loadProject(projectBytes);
            const loadedStage = this.props.vm.runtime.getTargetForStage();
            const ownsLoadedProject = () => this._conversionProjectLoad === conversionRequest &&
                !this._unmounted && this.props.vm === vm &&
                this.props.vm.runtime.getTargetForStage() === loadedStage;
            if (!ownsLoadedProject()) return;
            if (ownsEditor(this.state)) {
                this._animationImport = ownedAnimation = null;
                this._makeCodeRequest = ownedMakeCodeRequest = null;
            }
            if (artwork) applyArtwork(artwork, this.props.vm);
            // The loaded project owns applied uploads, including ordinary SVG
            // imports with no animation bundle. Later conversions read its live
            // artwork instead of replaying stale imports or append operations.
            this._codeArtwork = captureCodeArtwork(this.props.vm, creator.project, sourceDeclarations);
            // Auto-select the first sprite with scripts so the Blocks palette
            // shows meaningful blocks, not "Stage selected — no motion blocks".
            if (vm.runtime && vm.runtime.targets) {
                const best = vm.runtime.targets.find(
                    t => !t.isStage && t.blocks.getScripts().length > 0
                ) || vm.runtime.targets.find(t => !t.isStage);
                if (best && ownsEditor(this.state)) {
                    vm.setEditingTarget(best.id);
                }
            }
            // The .sb3 carries the STC12 declarations as a top-level `stc` key, but
            // scratch-vm's serializer only knows targets/monitors/extensions/meta and
            // drops everything else — so vm.toJSON().stc has always come back
            // undefined, and every reader of it (the circuit designer, the simulator
            // driver's pin table) silently saw a project with no pins. Keep them on
            // the runtime, which survives for as long as the project is loaded.
            // Not a substitute for the VM carrying them: re-opening a saved .sb3
            // still loses the pins until it does.
            // Set stc on the runtime AND write the persistence comment so it
            // survives a save/reload cycle. readStc recovers from the comment if
            // the top-level key was stripped by a foreign round trip.
            const stc = creator.project.stc || null;
            if (stc) stc.pinsSource = 'program';
            { const stcTraceObj = stc; if (typeof window !== 'undefined') { (window.__bwStcTrace = window.__bwStcTrace || []).push({who: 'importerCompile', t: Date.now(), b4: JSON.stringify((stcTraceObj && stcTraceObj.pins || []).find(p => p.name === 'b4') || null)}); } }
            if (this.props.vm.setStc) {
                this.props.vm.setStc(stc);
            } else {
                this.props.vm.runtime.stc = stc;
            }
            // Announce it. The readers (circuit-tab, the debugger pane, the
            // engine picker) re-read runtime.stc on PROJECT_CHANGED, and until
            // now that event only came from the workspace reload echoing its
            // own Blockly events into the VM a task later — an echo that also
            // replaced every block object (lib/workspace-reload-events.js).
            if (this.props.vm.runtime.emitProjectChanged) this.props.vm.runtime.emitProjectChanged();
            this.publishAppliedDevice(stc);
            // Re-call getInfo() on loaded extensions so device-dependent gating
            // (e.g. hiding PWM blocks on AVR, PCA blocks on STC89) takes effect.
            if (this.props.vm.extensionManager && this.props.vm.extensionManager.refreshBlocks) {
                await this.props.vm.extensionManager.refreshBlocks({throwOnError: true});
            }
            if (!ownsLoadedProject()) return;
            // Write the persistence comment on the stage target
            if (stc) {
                const SB3Creator = (await this.lib()).default || (await this.lib());
                if (!ownsLoadedProject()) return;
                if (SB3Creator.writeStcComment) {
                    const proj = JSON.parse(this.props.vm.toJSON());
                    proj.stc = stc;
                    SB3Creator.writeStcComment(proj);
                    // Write the comment back onto the actual stage target's comments
                    const stage = this.props.vm.runtime.getTargetForStage();
                    if (stage && proj.targets) {
                        const serialStage = proj.targets.find(t => t.isStage);
                        if (serialStage && serialStage.comments) {
                            const comment = serialStage.comments[SB3Creator.STC_COMMENT_ID];
                            if (comment) {
                                stage.createComment(SB3Creator.STC_COMMENT_ID,
                                    null, comment.text, comment.x, comment.y,
                                    comment.width, comment.height, comment.minimized);
                            }
                        }
                    }
                }
            }
            // Show the target the blocks actually landed on. Every program this
            // dialect generates is Stage-only, so `find(!isStage)` returns
            // undefined and the old `if (first)` quietly did nothing: the editor
            // kept whichever target was selected before the import, and the new
            // blocks were real, correct, and on a Stage nobody was looking at.
            // That is what "to blocks does not draw the blocks" was.
            const first = this.props.vm.runtime.targets.find(target => !target.isStage) ||
                this.props.vm.runtime.getTargetForStage();
            if (first && ownsEditor(this.state)) this.props.vm.setEditingTarget(first.id);
            // regenerate the other tabs from the compiled project
            if (!ownsEditor(this.state)) return;
            const proj = creator.project;
            if (scratchExample && !stc?.device) {
                setCircuitView({fullWidth: false, dock: 'off', rightPaneVisible: usesScratchStage(proj)});
            }
            const nb = {...this.state.buffers};
            if (typeof pseudocode === 'string') nb.pseudocode = source;
            else if (lang !== 'pseudocode') nb.pseudocode = new SB3Creator().decompile(proj);
            if (lang !== 'python') {
                const generator = new SB3Creator();
                if (proj.stc?.device === 'pico') {
                    const result = generator.generateMicroPython(proj);
                    nb.python = result.ok ? result.py : '';
                } else {
                    nb.python = generator.generatePython(proj, this.genOpts('python'));
                }
            }
            if (lang !== 'javascript') nb.javascript = this.state.jsExecution === OWNED_CONSOLE_EXECUTION ? '' :
                new SB3Creator().generateJavaScript(proj, this.genOpts('javascript'));
            if (lang !== 'c') nb.c = new SB3Creator().generateC(proj);
            let basicWarnings = [];
            let basicGenerationFailed = false;
            if (lang !== 'basic') {
                const br = new SB3Creator().generateBASIC(proj, this.basicGenerationOptions());
                nb.basic = br.ok ? br.basic : `REM === Cannot show as BASIC ===\n${br.reasons.map(s => 'REM ' + s).join('\n')}`;
                basicWarnings = [...(br.reasons || []), ...(br.warnings || [])];
                basicGenerationFailed = !br.ok;
            }
            // fe and Tcl are NOT regenerated here: their generators load lazily, and
            // awaiting them inside compile() raced with the user on a slow runner —
            // after the snapshot above it overwrote an edit typed meanwhile; before
            // loadProject it reloaded the project after a machine had started and
            // stopped it. Other interpreter tabs re-derive when opened.
            for (const l of Object.keys(DOS_LANG)) if (l !== lang) nb[l] = '';
            {
                const mp = new SB3Creator().generateMicroPython(proj);
                nb.micropython = mp.ok ? mp.py : `# === Cannot generate MicroPython ===\n${mp.reasons.map(s => '# ' + s).join('\n')}`;
            }
            const warns = [...parseWarnings, ...creator.warnings];
            if (missing.length) warns.push(`no sprite named: ${missing.join(', ')}`);
            const classified = classifyConversionWarnings(warns);
            const reportSuccess = !scratchExample || Boolean(stc?.device) || warns.length > 0;
            // Document restoration creates the buffers that React actually
            // publishes. Keep that revision's identity for the load receipt.
            let publishedBuffers = null;
            await new Promise(resolve => publishEditor(state => {
                const update = {
                    ...this.withRetainedDrafts(this.codeDocumentState(this.codeDocumentWithBuffers(nb, authoredDocument.lang, languageAtStart,
                        {changed: classified.changed, unsupported: classified.unsupported}, authoredDocument)), state, lang),
                    basicWarnings, basicGenerationFailed, basicFilename: 'editor.bas',
                    // This flag belongs to the admitted buffer regeneration too.
                    importedPython: false,
                    uploads: state.uploads.filter(upload => !appliedUploads.has(upload)),
                    status: warns.length ? this.L.stWarn(warns.slice(0, 4).join(' · ')) :
                        reportSuccess ? this.L.stLoaded : '',
                    conversionReport: reportSuccess ? {direction: `${LANG_LABEL[lang] || lang} → Blocks`, preserved: true,
                        changed: classified.changed, unsupported: classified.unsupported} : null
                };
                publishedBuffers = update.buffers;
                return update;
            }, resolve));
            // Existing callers may ignore this receipt. Multi-step loaders
            // use it to distinguish an applied conversion from an early
            // cancellation, and to revoke later work when its project/editor
            // has been superseded. The callback waits for the editor commit.
            return {applied: true, stc, isCurrent: () => !this._unmounted &&
                ownsConversion() && ownsLoadedProject() && sourceIsCurrent?.() !== false &&
                this._animationImport === ownedAnimation &&
                this._makeCodeRequest === ownedMakeCodeRequest &&
                this.state.lang === languageAtStart &&
                publishedBuffers !== null && this.state.buffers === publishedBuffers};
        } catch (e) {
            const failure = conversionFailure(e);
            publishEditor({status: this.L.stError(failure.message), conversionReport: {
                direction: `${LANG_LABEL[lang] || lang} → Blocks`, preserved: false,
                changed: [], unsupported: failure.issues,
                ...(failure.diagnostics ? {diagnostics: failure.diagnostics, sourceSpan: failure.sourceSpan,
                    code: failure.code} : {})
            }});
            if (strict) throw e;
        } finally {
            // React may apply this updater after a newer conversion starts.
            this.setState(state => ownsConversion() ? {
                busy: false,
                ...(sourceIsCurrent?.() === false && state.status === this.L.stCompiling ? {status: ''} : {})
            } : null);
        }
    }
    // Read the running project into all languages at once.
    async fromBlocks () {
        if (this.state.lang === 'pascal-m' || isDosSourceLanguage(this.state.lang) || isAckSourceLanguage(this.state.lang)) return;
        if (this.state.lang === 'basic' && this.standaloneBasicProfile()) return;
        const request = {};
        this._deriveRequest = request;
        const vm = this.props.vm;
        const lang = this.state.lang;
        const previousBuffers = this.state.buffers;
        const originalProject = vm.toJSON();
        const ownsRequest = () => !this._unmounted && this._deriveRequest === request;
        const ownsEditor = state => ownsRequest() && this.props.vm === vm && state.lang === lang &&
            state.buffers === previousBuffers && vm.toJSON() === originalProject;
        this.setState({busy: true, status: this.L.stReading, conversionReport: null});
        try {
            const SB3Creator = (await this.lib()).default;
            const {assetLibraryRecords, withoutAssetLibraries} = await import('../../lib/bw-asset-library.js');
            const savedProject = JSON.parse(originalProject);
            const project = withoutAssetLibraries(savedProject, assetLibraryRecords(vm, savedProject));
            // VM serialization can retain device declarations only in the
            // Stage persistence comment. Restore them before any generator,
            // including legacy BASIC, reads this detached project snapshot.
            if (!project.stc) {
                const stc = SB3Creator.readStc(project);
                if (stc) project.stc = stc;
            }
            const basicResult = new SB3Creator().generateBASIC(project, this.basicGenerationOptions());
            const mpResult = new SB3Creator().generateMicroPython(project);
            const buffers = {
                pseudocode: new SB3Creator().decompile(project),
                python: project.stc?.device === 'pico' ? (mpResult.ok ? mpResult.py : '') :
                    new SB3Creator().generatePython(project, this.genOpts('python')),
                javascript: lang !== 'javascript' && this.state.jsExecution === OWNED_CONSOLE_EXECUTION ? '' :
                    new SB3Creator().generateJavaScript(project, this.genOpts('javascript')),
                c: new SB3Creator().generateC(project),
                basic: basicResult.ok ? basicResult.basic : `REM === Cannot show as BASIC ===\n${basicResult.reasons.map(s => 'REM ' + s).join('\n')}`,
                asm: this.state.buffers.asm ?? '',
                nqc: this.state.buffers.nqc ?? '',
                ...standaloneBasicDrafts(this.state.buffers),
                micropython: mpResult.ok ? mpResult.py : `# === Cannot generate MicroPython ===\n${mpResult.reasons.map(s => '# ' + s).join('\n')}`,
                ...(await dosLangBuffersFor(project, lang))
            };
            if (lang === 'javascript' && this.state.jsExecution === OWNED_CONSOLE_EXECUTION &&
                !/^\/\/ owned-console-v1:/m.test(buffers.javascript)) {
                throw new Error('This compiler revision does not support console programs.');
            }
            if (!ownsEditor(this.state)) return;
            const baseline = new SB3Creator();
            baseline.parse(buffers.pseudocode);
            this._animationImport = null;
            this._makeCodeRequest = null;
            this._codeArtwork = captureCodeArtwork(this.props.vm, baseline.project);
            // Diagnostics sit inside scripts too, indented, so match any indent and
            // list each one: a count of column-0 comments reported "✓ OK" for them.
            const unsupportedDiagnostics = Array.from(buffers.pseudocode.matchAll(/^\s*# unsupported:\s*(.*)$/gm), match => match[1].trim());
            const unsupported = unsupportedDiagnostics.length;
            this._codeRestoreError = null;
            this.setState(state => ownsEditor(state) ? {
                ...this.withRetainedDrafts(this.codeDocumentState(this.codeDocumentWithBuffers(buffers, 'pseudocode', lang,
                    {changed: [], unsupported: unsupportedDiagnostics})), state),
                importedPython: false,
                basicWarnings: [...(basicResult.reasons || []), ...(basicResult.warnings || [])],
                basicGenerationFailed: !basicResult.ok, basicFilename: 'editor.bas',
                uploads: [], // the live project now owns its artwork; old import SVGs are stale
                output: null,
                status: unsupported ?
                    `Read into all languages — ${unsupported} unsupported diagnostic(s) retained in Code.` :
                    'Read the current project into all languages. Edit any of them, then “To blocks”.',
                conversionReport: {direction: 'Blocks → Code', preserved: true, changed: [],
                    unsupported: unsupportedDiagnostics}
            } : null);
        } catch (e) {
            const failure = conversionFailure(e);
            this.setState(state => ownsEditor(state) ? {status: this.L.stError(failure.message), conversionReport: {
                direction: 'Blocks → Code', preserved: false, changed: [], unsupported: failure.issues
            }} : null);
        } finally {
            this.setState(() => ownsRequest() ? {busy: false} : null);
        }
    }

    bindCodeIde () {
        this._unsubscribeCodeIde?.();
        const vm = this.props.vm;
        const session = vm ? codeIdeSessionFor(vm) : null;
        this._ideSession = session;
        const ownsView = () => !this._unmounted && this.props.vm === vm && this._ideSession === session;
        this.setState(() => ownsView() ? {ideAttachedGeneration: null, ideAttachedRoute: null,
            ideAttachedVm: null, ideSnapshot: session?.read() || null, ideInspection: null, ideError: ''} : null);
        this._unsubscribeCodeIde = session?.subscribe(snapshot => {
            if (!ownsView()) return;
            // A run can switch the right pane (Debugger ↔ Controller); follow the visible slot.
            if (typeof document !== 'undefined') this.onCodeDebugSlot();
            // Breakpoints toggled while the image was still loading reach it
            // as soon as the session can bind them.
            const previous = this.state.ideSnapshot;
            if (snapshot.canBreak && (!previous?.canBreak || previous.generation !== snapshot.generation)) {
                Promise.resolve().then(() => ownsView() && this.pushCodeIdeBreakpoints());
            }
            this.setState(state => ownsView() ? {ideSnapshot: snapshot,
                ideInspection: snapshot.phase === 'paused' && !snapshot.pending &&
                    state.ideSnapshot?.generation === snapshot.generation &&
                    state.ideSnapshot?.phase === snapshot.phase ? state.ideInspection : null} : null);
        });
    }

    // Buffers have revision identity even for independent ASM/guest drafts.
    // Comparing text alone would let edit-and-revert revive an old location.
    ideEditorIdentity () {
        const key = [this.props.vm, this.state.buffers, this.state.lang, this.state.asmMode,
            this.state.basicProfile, this.state.codeDocument];
        if (!this._ideEditorKey || key.some((value, i) => value !== this._ideEditorKey[i])) {
            this._ideEditorKey = key;
            this._ideEditorRevision = (this._ideEditorRevision || 0) + 1;
        }
        return `code-editor-${this._ideEditorRevision}`;
    }

    captureCodeIdeEditor = editor => {
        this._cmEditor = editor;
        if (!this._unmounted && this.state.ideEditorReady !== Boolean(editor)) {
            this.setState({ideEditorReady: Boolean(editor)});
        }
    };

    onCodeIdeCursor = cursor => {
        if (!this._unmounted) this.setState({ideCursor: cursor});
    };

    codeIdeHostRunLabel () {
        if (this.state.crispBasicActive) return 'CrispBASIC';
        // A console run under source debugging belongs to the IDE toolbar.
        if (this.state.codeSessionDebugging) return null;
        if (this.state.codeSessionRunning) return this.state.codeRunLabel || LANG_LABEL[this.state.lang];
        if (this.state.picoSimRunning) return 'MicroPython';
        if (this.state.running) return this.state.codeRunLabel || LANG_LABEL[this.state.lang] || 'Code';
        return null;
    }

    codeIdeHostCanStop () {
        return Boolean(this.state.crispBasicActive || this._codeSession || this._retroBasicRun ||
            this._picoSimRequest || this._picoSimStop);
    }

    codeIdeConnected (snapshot = this.state.ideSnapshot) {
        if (!snapshot || this.codeIdeHostRunLabel()) return false;
        const route = this.props.vm?.runtime?.bwCodeRunRoute;
        return codeIdeOwnsRoute(snapshot, route) || (snapshot.attached &&
            this.state.ideAttachedVm === this.props.vm && snapshot.generation === this.state.ideAttachedGeneration &&
            route === this.state.ideAttachedRoute);
    }

    attachCodeIde = () => {
        const snapshot = this._ideSession?.read();
        if (!snapshot?.attached || this.codeIdeHostRunLabel()) return;
        this.setState({ideAttachedGeneration: snapshot.generation, ideAttachedVm: this.props.vm,
            ideAttachedRoute: this.props.vm?.runtime?.bwCodeRunRoute, ideError: '', ideInspection: null});
    };

    codeIdeCommand = async command => {
        const session = this._ideSession;
        const snapshot = session?.read();
        if (!snapshot || !this.codeIdeConnected(snapshot)) return false;
        this.setState({ideError: '', ideInspection: null});
        const route = this.props.vm?.runtime?.bwCodeRunRoute;
        const result = await session.command(snapshot.generation, command,
            codeIdeOwnsRoute(snapshot, route) ? route : undefined);
        const ownsResult = () => !this._unmounted && this._ideSession === session &&
            this.props.vm?.runtime?.bwCodeRunRoute === route && !this.codeIdeHostRunLabel() &&
            (session.read().generation === snapshot.generation || result.accepted);
        if (ownsResult()) this.setState(() => ownsResult() ?
            {ideError: result.accepted ? '' : result.reason || result.code} : null);
        return result.accepted;
    };

    inspectCodeIde = async () => {
        const session = this._ideSession;
        const snapshot = session?.read();
        if (!snapshot || !this.codeIdeConnected(snapshot)) return;
        const route = this.props.vm?.runtime?.bwCodeRunRoute;
        const source = this.ideEditorIdentity();
        const result = await session.inspect(snapshot.generation);
        const ownsResult = () => !this._unmounted && this._ideSession === session &&
            session.read().generation === snapshot.generation && session.read().canInspect &&
            this.props.vm?.runtime?.bwCodeRunRoute === route && this.codeIdeConnected(session.read()) &&
            this.ideEditorIdentity() === source;
        if (!ownsResult()) return;
        this.setState(() => ownsResult() ? {ideInspection: result.accepted ? result.value : null,
            ideInspectionIdentity: result.accepted ? source : null,
            ideError: result.accepted ? '' : result.reason || result.code} : null);
    };

    stopCodeIdeHost = () => {
        if (!this.codeIdeHostCanStop()) return;
        if (this.state.crispBasicActive) this.stopCrispBasic();
        else this.stopCodeRun();
    };

    onCodeIdeKeyDown = event => {
        if (event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey ||
            this.props.isVisible === false || !event.target.closest?.('.cm-editor,textarea')) return;
        const snapshot = this._ideSession?.read();
        const connected = this.codeIdeConnected(snapshot);
        const commands = connected ? snapshot.commands : [];
        const debugActive = connected && (snapshot.pending ||
            ['building', 'attaching', 'running', 'stepping', 'paused'].includes(snapshot.phase));
        const step = snapshot?.steps.includes(this.state.ideStepKind) ? this.state.ideStepKind :
            ['line', 'statement', 'cp1', 'block', 'insn', 'cycle'].find(kind => snapshot?.steps.includes(kind));
        let command;
        if (event.key === 'F5' && event.shiftKey) {
            if (this.codeIdeHostRunLabel()) {
                if (this.codeIdeHostCanStop()) { event.preventDefault(); this.stopCodeIdeHost(); }
                return;
            }
            command = 'stop';
        } else if (event.key === 'F5') {
            if (commands.includes('continue')) command = 'continue';
            else if (!debugActive && !this.codeIdeHostRunLabel() && !this.state.busy && !this.state.running && this._committedCodeRun?.choice &&
                !this._committedCodeRun.choice.disabled && !this._committedCodeRun.choice.explicit) {
                this.runActiveCode({detail: {}, preventDefault: () => event.preventDefault()});
                return;
            }
        } else if (event.key === 'F10' && !event.shiftKey) {
            command = ['step:line-over', 'step:over'].find(name => commands.includes(name)) || `step:${step}`;
        } else if (event.key === 'F11') {
            command = event.shiftKey ? ['step:line-out', 'step:out'].find(name => commands.includes(name)) : `step:${step}`;
        }
        if (commands.includes(command)) {
            event.preventDefault();
            this.codeIdeCommand(command);
        }
    };

    codeIdeSummary () {
        const language = this.activeTrainer() || this.state.lang;
        const device = this.activeTrainer() || this.codeDevice();
        const options = this.codeProfileEnvironment();
        const key = JSON.stringify([language, device, options]);
        if (this._ideSummaryKey !== key) {
            this._ideSummaryKey = key;
            this._ideSummary = codeIdeRouteSummary(language, device, options);
        }
        return this._ideSummary;
    }

    /**
     * Find, Replace, Go to line and the cursor for the Code top bar. In a narrow
     * bar the commands move to the ⋯ menu and only the cursor stays. The
     * Debugger opens from the right pane's own button and the ⋯ menu.
     */
    renderCodeIdeEditTools (readOnly, commands = true) {
        return <>
            <CodeIdeStyle />
            <CodeIdeEditTools locale={this.props.locale} cursor={this.state.ideCursor} commands={commands}
                onEditorCommand={command => this._cmEditor?.runCommand(command)}
                editorReady={this.state.ideEditorReady} readOnly={readOnly} />
        </>;
    }

    /**
     * How much of the Code top bar fits: 0 everything, 1 the editor commands
     * move to the ⋯ menu and Examples shows as its icon, 2 Save moves there too.
     */
    observeCodeBar = node => {
        if (node === this._codeBarNode) return;
        this._codeBarObserver?.disconnect();
        this._codeBarNode = node;
        if (!node || typeof ResizeObserver !== 'function') return;
        this._codeBarObserver = new ResizeObserver(([entry]) => {
            const width = entry?.contentRect?.width || 0;
            if (!width || this._unmounted) return;
            const tier = width >= 1000 ? 0 : width >= 860 ? 1 : 2;
            if (tier !== this.state.codeBarTier) this.setState({codeBarTier: tier});
        });
        this._codeBarObserver.observe(node);
    };

    /** The source stepper lives in the Debugger pane's Code slot. */
    renderCodeIde () {
        const slot = this.state.ideDebugSlot;
        return slot && this.props.isVisible !== false ? createPortal(this.codeIdeDebugElement(), slot) : null;
    }

    codeIdeDebugElement () {
        const snapshot = this.state.ideSnapshot;
        const connected = this.codeIdeConnected(snapshot);
        return <CodeIdeDebugControls locale={this.props.locale} snapshot={snapshot} connected={connected}
            canAttach={Boolean(snapshot?.attached && !connected && !this.codeIdeHostRunLabel())}
            onAttach={this.attachCodeIde} onCommand={this.codeIdeCommand} onInspect={this.inspectCodeIde}
            inspection={connected && snapshot.canInspect && this.state.ideInspectionIdentity === this.ideEditorIdentity() ?
                this.state.ideInspection : null}
            error={this.state.ideError} cursor={this.state.ideCursor}
            hostRunLabel={this.codeIdeHostRunLabel()} hostCanStop={this.codeIdeHostCanStop()} onHostStop={this.stopCodeIdeHost}
            stepKind={this.state.ideStepKind} onStepKind={ideStepKind => this.setState({ideStepKind})}
            sourceState={connected && snapshot?.source && !snapshot.sourceText ?
                (this.codeIdeSourceMatches(snapshot) ? 'match' : 'changed') : null}
            onRunToCursor={this.runCodeIdeToCursor} />;
    }

    /** Track every announced stepper slot; render into the newest visible one. */
    onCodeDebugSlot = event => {
        const slots = this._ideSlots || (this._ideSlots = new Set());
        const detail = event?.detail;
        if (detail?.node) {
            slots.delete(detail.node);
            if (detail.mounted) slots.add(detail.node);
        } else document.querySelectorAll('[data-bw-code-debug-slot]').forEach(node => slots.add(node));
        for (const node of slots) if (!node.isConnected) slots.delete(node);
        this.watchCodeDebugSlots(slots);
        this.pickCodeDebugSlot();
    };

    /**
     * A pane can be shown or hidden without remounting (Controller and Debugger
     * share the right pane), which announces nothing. Watching each slot's
     * visibility re-picks the target whenever the visible pane changes.
     */
    watchCodeDebugSlots (slots) {
        if (typeof IntersectionObserver !== 'function') return;
        const observer = this._ideSlotObserver ||
            (this._ideSlotObserver = new IntersectionObserver(() => this.pickCodeDebugSlot()));
        const watched = this._ideSlotsWatched || (this._ideSlotsWatched = new Set());
        for (const node of watched) {
            if (!slots.has(node)) {
                observer.unobserve(node);
                watched.delete(node);
            }
        }
        for (const node of slots) {
            if (!watched.has(node)) {
                observer.observe(node);
                watched.add(node);
            }
        }
    }

    pickCodeDebugSlot = () => {
        const live = [...(this._ideSlots || [])].filter(node => node.isConnected).reverse();
        const node = live.find(item => item.offsetParent !== null) || live[0] || null;
        if (!this._unmounted && node !== this.state.ideDebugSlot) this.setState({ideDebugSlot: node});
    };

    /** The connected session's map describes the text now in the C editor. */
    codeIdeSourceMatches (snapshot = this.state.ideSnapshot) {
        const lang = this.codeSourceDebugLanguage();
        return Boolean(snapshot?.source && lang &&
            snapshot.source === this.codeSourceDebugIdentity(this.activeCode(), lang).id && this.codeIdeConnected(snapshot));
    }

    onCodeIdeBreakpoints = lines => {
        if (this._unmounted) return;
        this.setState({ideBreakpoints: lines}, () => this.pushCodeIdeBreakpoints());
    };

    /** Rebind the editor's breakpoints in the live image (same source only). */
    pushCodeIdeBreakpoints = async () => {
        const session = this._ideSession;
        const snapshot = session?.read();
        if (!snapshot?.canBreak || !this.codeIdeSourceMatches(snapshot)) return;
        const result = await session.setBreakpoints(snapshot.generation, this.state.ideBreakpoints, snapshot.source);
        if (!this._unmounted && !result.accepted && session === this._ideSession) {
            this.setState({ideError: result.reason || result.code});
        }
    };

    runCodeIdeToCursor = async () => {
        const session = this._ideSession;
        const snapshot = session?.read();
        const line = this.state.ideCursor?.line;
        if (!snapshot?.canRunToLine || !line || !this.codeIdeSourceMatches(snapshot)) return;
        this.setState({ideError: '', ideInspection: null});
        const result = await session.runToLine(snapshot.generation, line, snapshot.source);
        if (!this._unmounted && session === this._ideSession) {
            this.setState({ideError: result.accepted ? '' : result.reason || result.code});
        }
    };

    /** A validated position belongs to the source revision visible on arrival. */
    setHighlightedLine (n) {
        this.setState({ideHighlightedLine: n, ideHighlightIdentity: this.ideEditorIdentity()});
    }

    setMaximizedChrome (active) {
        if (active && this._chromeBeforeMaximize === undefined) {
            this._chromeBeforeMaximize = document.body.classList.contains('bw-compact-chrome');
        } else if (active || this._chromeBeforeMaximize === undefined) return;
        const compact = active || this._chromeBeforeMaximize;
        if (!active) this._chromeBeforeMaximize = undefined;
        window.dispatchEvent(new CustomEvent('bw-chrome-compact-request', {detail: {compact}}));
    }

    /** Toggle maximize: collapse reference/art/info panels and hide the right pane. */
    toggleMaximize () {
        const next = !this.state.maximized;
        this.setMaximizedChrome(next);
        this.setState({maximized: next, actionsOpen: false, showArt: false, showInfo: false, showMatrix: false});
        try { localStorage.setItem('bw-editor-max', next ? '1' : '0'); } catch { /* noop */ }
        // Toggle the right pane via the existing mechanic
        window.dispatchEvent(new CustomEvent('bw-settings-change', {
            detail: {key: 'bw-right-pane-hidden', value: next ? '1' : '0'}
        }));
    }

    async loadCodeExampleLibrary () {
        if (this._exampleLibraryLoading || this.state.codeExampleLibrary) return;
        this._exampleLibraryLoading = true;
        this.setState({codeExampleLibraryError: ''});
        try {
            const [library, bundled] = await Promise.all([
                import(/* webpackChunkName: "code-example-library" */ '../../lib/code-example-library.js'),
                this._loadBundledExamples(),
                this.loadCatalog()
            ]);
            if (this._unmounted) return;
            if (!bundled) throw new Error(this.L.examplesRetry);
            const existing = GROUPS.flatMap(group => group.items).filter(([id]) => bundled?.[id]).map(([id, title]) => ({
                id, key: `bundled:${id}`, title, language: 'pseudocode', origin: 'bundled',
                ...(codeTargetFromSource('pseudocode', bundled[id]) ?
                    {machine: codeTargetFromSource('pseudocode', bundled[id])} : {surfaces: ['stage']})
            }));
            this.setState({codeExampleLibrary: {...library, existing}});
        } catch (error) {
            if (!this._unmounted) this.setState({codeExampleLibraryError: error.message});
        } finally { this._exampleLibraryLoading = false; }
    }

    async openTrainerCodeExample (example, {isCurrent, signal, galleryRequest}) {
        const trainer = example.language;
        let ownsDraft = () => true;
        let storage;
        if (trainer === 'cp1' || trainer === 'cardiac') {
            try { storage = localStorage; } catch (error) { /* The mounted host can keep the draft. */ }
            ownsDraft = await confirmTrainerDraftReplacement({
                storage, kind: trainer, source: example.source, inputDeck: example.inputDeck,
                german: pickLocale(this.props.locale) === 'de', confirmAsync, isCurrent
            });
            if (!ownsDraft || !isCurrent() || !ownsDraft()) return;
        }
        const loadBench = id => new Promise((resolve, reject) => {
            window.dispatchEvent(new CustomEvent('bw-start-journey', {detail: {
                id: `code-example:${id}`, exampleId: id, mode: 'circuit-only', signal, galleryRequest,
                isCurrent: () => isCurrent() && ownsDraft(), keepCp1Draft: trainer === 'cp1',
                onResult: result => result.ok ? resolve(true) : result.error ? reject(new Error(result.error)) : resolve(false)
            }}));
        });
        if (trainer === 'cp1') {
            if (window.__bwMachineExtracted?.kind !== 'cp1' && !await loadBench('cp1-first-display')) return;
            if (!isCurrent() || !ownsDraft()) return;
            const {expansion, clockHz} = window.__bwMachineExtracted?.config || {};
            const detail = {source: example.source, expansion, clockHz};
            // A lazy trainer may mount after the source event. Save the draft
            // first while keeping the event for a host that is already mounted.
            const draft = cp1WorkspaceWithSource(readCp1Workspace(storage), detail);
            try { storage?.setItem(CP1_WORKSPACE_KEY, JSON.stringify(draft)); }
            catch (error) { /* The mounted host reports storage failures. */ }
            window.dispatchEvent(new CustomEvent('bw-cp1-source-load', {detail}));
            return true;
        }
        if (trainer === 'cardiac') {
            const draft = createCardiacWorkspace(example.source, example.inputDeck);
            const saved = serializeCardiacWorkspace(draft);
            await this.openCardiacLanguage();
            if (!isCurrent() || !ownsDraft()) return;
            try { storage?.setItem(CARDIAC_WORKSPACE_KEY, saved); }
            catch (error) { /* The mounted host reports storage failures. */ }
            window.dispatchEvent(new CustomEvent('bw-cardiac-source-load',
                {detail: {source: draft.source, inputDeck: draft.inputDeck, exampleId: example.id}}));
            return true;
        }
        const selectedPartId = () => {
            if (trainer === 'kim1') return this.state.kim1PartId;
            const parts = this.props.vm?.runtime?.circuitBoard?.getParts?.() || [];
            const trainers = parts.filter(part => part.kind === 'busch-microtronic');
            return trainers.find(part => part.id === this.state.microtronicPartId)?.id || trainers[0]?.id;
        };
        const partId = selectedPartId();
        if (!partId && !await loadBench(trainer === 'kim1' ? 'kim1-wired-io' : 'busch-microtronic-wired-io')) return;
        if (!isCurrent()) return;
        const id = partId || selectedPartId();
        if (!id) throw new Error('Open the trainer in Circuit before loading this program.');
        const runtime = this.props.vm?.runtime;
        const board = runtime?.circuitBoard;
        const part = runtime?.circuitModel?.getPart?.(id);
        if (trainer === 'kim1') this.selectKim1({detail: {partId: id}});
        else if (!this.selectMicrotronic({detail: {partId: id, board, part}})) return;
        if (!isCurrent() || signal.aborted) return;
        // The panel acknowledges the selected source after its file importer mounts.
        return new Promise((resolve, reject) => {
            let settled = false;
            const complete = (accepted, error) => {
                if (settled) return;
                settled = true;
                clearTimeout(timer);
                signal.removeEventListener('abort', cancel);
                if (!this._unmounted) {
                    this.setState(state => state.trainerExampleRequest === request ? {trainerExampleRequest: null} : null);
                }
                if (error) reject(error);
                else resolve(accepted);
            };
            const cancel = () => complete(false);
            const request = {
                machine: trainer, partId: id, id: example.id, source: example.source, complete,
                ownsTarget: (targetBoard, targetPart) => {
                    if (settled || !isCurrent() || runtime !== this.props.vm?.runtime ||
                        targetBoard !== runtime?.circuitBoard || targetPart !== runtime?.circuitModel?.getPart?.(id)) return false;
                    // A cold KIM-1 bench may still be attaching its first board.
                    return (trainer === 'kim1' && !partId) || (board === targetBoard && part === targetPart);
                }
            };
            const timer = setTimeout(cancel, 8000);
            signal.addEventListener('abort', cancel, {once: true});
            this.setState(() => !settled && isCurrent() ? {trainerExampleRequest: request} : null);
        });
    }

    codeActionPreference (key) {
        if (key.startsWith('run:pascal:')) {
            const profile = pascalRunProfile(this.state.codeDocument, key.slice('run:pascal:'.length));
            if (profile) return profile;
        }
        if (this.state[key]) return this.state[key];
        try { return localStorage.getItem(`bw-${key}`); } catch { return null; }
    }

    setCodeActionPreference (key, selected) {
        if (key.startsWith('run:pascal:') && this.state.lang === 'pascal') {
            const target = key.slice('run:pascal:'.length);
            this.setState(state => ({[key]: selected,
                codeDocument: selectPascalRunProfile(this.codeDocumentSnapshot(state), target, selected)}));
        } else this.setState({[key]: selected});
        try { localStorage.setItem(`bw-${key}`, selected); } catch { /* session choice remains active */ }
    }

    async chooseCodeExample (example, selectedMachine, circuitRequest) {
        const locale = pickLocale(this.props.locale);
        const request = this.beginCodeExampleSelection();
        request.isGalleryCurrent = circuitRequest?.isCurrent;
        const {signal} = request.controller;
        const galleryRequest = circuitRequest?.galleryRequest;
        const gallerySignal = circuitRequest?.signal;
        const cancel = () => {
            if (this._codeExampleSelection === request) this.cancelCodeExampleSelection();
        };
        if (gallerySignal?.aborted) { cancel(); return; }
        gallerySignal?.addEventListener('abort', cancel, {once: true, signal: request.controller.signal});
        const isCurrent = () => this.ownsCodeExampleSelection(request);
        const openCircuit = (exampleId, options) => new Promise((resolve, reject) => {
            window.dispatchEvent(new CustomEvent('bw-start-journey', {detail: {
                id: `code-example:${example.id}`, exampleId, mode: 'circuit-only',
                isCurrent, signal, galleryRequest, ...options,
                onResult: result => result.ok ? resolve(true) : result.error ? reject(new Error(result.error)) : resolve(false)
            }}));
        });
        const library = this.state.codeExampleLibrary ||
            await import(/* webpackChunkName: "code-example-library" */ '../../lib/code-example-library.js');
        if (!isCurrent()) return;
        const currentMachine = this.activeCodeMachine();
        const operation = recordDiagnostic('examples', 'selection requested', {example: example.id, language: example.language,
            machine: currentMachine || 'scratch-stage', catalogMachine: selectedMachine || 'any',
            currentLanguage: this.state.lang, profile: example.runProfile || example.profile});
        const title = typeof example.title === 'string' ? example.title : example.title?.[locale] || example.title?.en || example.id;
        const selectedProfile = this.state.lang === 'basic' && this.selectedBasicProfile();
        const exampleProfile = library.codeExampleBasicProfile(example);
        const standaloneExample = selectedMachine !== 'stage' && example.language === 'basic' && !isCrispBasicConsoleRunProfile(example.runProfile) &&
            !library.codeExampleMachines(example).length &&
            selectedProfile?.browser && (!exampleProfile || exampleProfile === selectedProfile.id);
        const exampleMachine = standaloneExample ? currentMachine :
            library.resolveCodeExampleTarget(example, selectedMachine, currentMachine);
        const changesTarget = (example.source != null || example.files?.program || example.origin === 'bundled') &&
            exampleMachine !== currentMachine;
        if (changesTarget) {
            const machineLabel = id => id ? codeProfileMachines.find(machine => machine.id === id)?.label || id : this.L.noChips;
            const prompt = locale === 'de' ?
                `„${title}“ für ${machineLabel(exampleMachine)} laden und von ${machineLabel(currentMachine)} wechseln?` :
                `Load “${title}” for ${machineLabel(exampleMachine)} and switch from ${machineLabel(currentMachine)}?`;
            recordDiagnostic('examples', 'machine switch needs confirmation', {operation,
                from: currentMachine || 'scratch-stage', to: exampleMachine || 'scratch-stage'});
            if (!await confirmAsync(prompt) || !isCurrent()) {
                recordDiagnostic('examples', 'machine switch cancelled', {operation});
                return;
            }
            recordDiagnostic('examples', 'machine switch confirmed', {operation});
        }
        const runKey = `run:${example.language}:${exampleMachine || ''}`;
        let nextRunProfile = example.runProfile;
        if (!nextRunProfile && example.language === 'basic' && !exampleMachine &&
            isCrispBasicConsoleRunProfile(this.codeActionPreference(runKey))) nextRunProfile = 'bw-basic-run';
        if (example.runProfile && this.state.lang === example.language && currentMachine === exampleMachine) {
            const committed = this._committedCodeRun;
            const choice = committed?.language === example.language && committed.device === exampleMachine ?
                committed.choice?.id : this.codeActionPreference(runKey);
            const currentProfile = example.language === 'cowgol' ? cowgolExampleRunProfile(choice) : choice;
            if (currentProfile === example.runProfile) nextRunProfile = choice;
            if (currentProfile && currentProfile !== example.runProfile) {
                const prompt = locale === 'de' ? `„${title}“ verwendet ein anderes Ausführungsprofil. Profil wechseln und Beispiel laden?` :
                    `“${title}” uses a different run profile. Switch profiles and load the example?`;
                if (!await confirmAsync(prompt) || !isCurrent()) return;
            }
        }
        if (example.riscvCompiler && currentMachine === exampleMachine && this.state.lang === 'c' &&
            this.state.riscvCRoute !== example.riscvCompiler) {
            const prompt = locale === 'de' ? `Für „${title}“ den Compiler wechseln?` :
                `Switch compilers for “${title}” and load the example?`;
            if (!await confirmAsync(prompt) || !isCurrent()) return;
        } else if (example.confirmReplace && !changesTarget && this.state.lang === example.language &&
            this.activeCode().trim() && (!await confirmAsync(this.L.asmExampleReplace) || !isCurrent())) return;
        if (exampleProfile && selectedProfile && exampleProfile !== selectedProfile.id) {
            const profile = this.basicProfileLabel(exampleProfile);
            const prompt = locale === 'de' ? `„${title}“ benötigt das Profil ${profile}. Profil wechseln und Beispiel laden?` :
                `“${title}” uses the ${profile} profile. Switch profiles and load the example?`;
            if (!await confirmAsync(prompt) || !isCurrent()) return;
        }
        recordDiagnostic('examples', 'loading variant', {operation, origin: example.origin || 'source',
            example: example.id, machine: exampleMachine || 'scratch-stage'});
        this.setState({actionsOpen: false, showCatalogFull: false, quickExamplesOpen: false});
        try {
            if (example.origin === 'bundled' || example.files?.program) {
                if (example.origin === 'bundled') {
                    return this.loadExample(example.id, {useAuthoredTarget: true, request});
                }
                return this.loadCatalogExample(example, exampleMachine, {useAuthoredTarget: !exampleMachine, request});
            }
            if (example.origin === 'cad') {
                window.dispatchEvent(new CustomEvent('bw-open-cad-code-example', {detail: {id: example.id}}));
                return;
            }
            if (example.origin === 'robots') {
                window.dispatchEvent(new CustomEvent('bw-open-robot-lab', {cancelable: true, detail: {example: example.id}}));
                return;
            }
            if (example.files?.circuit) {
                return await openCircuit(example.id) && isCurrent();
            }
            if (['cp1', 'cardiac', 'kim1', 'microtronic'].includes(example.language)) {
                const trainerMachine = example.language === 'cp1' ? 'kosmos-cp1' : example.language;
                if (trainerMachine !== this.activeTrainer()) request.trainerMachine = trainerMachine;
                if (!await this.openTrainerCodeExample(example, {isCurrent, signal, galleryRequest}) || !isCurrent()) return;
                this.setState({codeExampleTitle: title});
                this.props.dispatch(setProjectTitle(title));
                return true;
            }
            if (example.circuitPath) {
                const path = example.circuitPath.startsWith('examples/') ? example.circuitPath :
                    `static/code-examples/${example.circuitPath}`;
                const response = await fetch(path, {signal: request.controller.signal});
                if (!isCurrent()) return;
                if (!response.ok) throw new Error(`Circuit HTTP ${response.status}`);
                let data = await response.json();
                if (!isCurrent()) return;
                if (example.crispLibCircuit && exampleMachine !== example.machine) {
                    const [{reseatCrispLibCircuit}, {crispBasicBenchSource, emCircuitBenchSource}] = await Promise.all([
                        import('../../lib/code-example-crisplib-board.js'),
                        import('../../lib/code-example-crisplib-bench.js')
                    ]);
                    if (!isCurrent()) return;
                    const {crispLibCircuitBench: bench, crispLibCircuitRepeat: repeat} = example;
                    data = reseatCrispLibCircuit(data, bench, exampleMachine);
                    if (!example.crispLibCircuitCustom) {
                        const source = example.language === 'basic' ?
                            crispBasicBenchSource(bench, false, repeat, exampleMachine) :
                            emCircuitBenchSource(example.language, bench, false, repeat, exampleMachine);
                        example = {...example, source};
                    }
                }
                const ownsCircuit = await this.applyMachineCircuit(data, {isCurrent, galleryRequest});
                if (!isCurrent()) return;
                if (example.crispLibCircuit) this._ownsCrispLibCircuit = ownsCircuit;
            }
            const prepareWiredSource = exampleMachine === 'z80' && example.language === 'pseudocode';
            if (example.circuitId && prepareWiredSource) setCircuitView({fullWidth: true, dock: 'off'});
            if (example.circuitId && !await openCircuit(example.circuitId, {keepCircuitView: true, prepareWiredSource})) return;
            if (!isCurrent()) return;
            const {language, source} = example;
            const machine = exampleMachine;
            const activeProfile = language === 'basic' && selectedProfile &&
                basicProfilesFor(machine).some(profile => profile.id === selectedProfile.id) ? selectedProfile.id : null;
            const profileId = exampleProfile || activeProfile || (language === 'basic' ? basicProfileFor(machine)?.id : null);
            recordDiagnostic('examples', 'editor route resolved', {operation, example: example.id,
                language, machine: machine || 'scratch-stage',
                profile: example.runProfile || (language === 'basic' ? profileId : undefined)});
            const chosenBasicProfile = language === 'basic' && basicProfileFor(machine, profileId);
            const standalone = chosenBasicProfile?.standalone;
            const previousProgram = this.state.libraryProgram;
            const replacesGuestProgram = chosenBasicProfile?.circuitHost || chosenBasicProfile?.sourceTarget === 'cpm8080';
            const libraryProgram = previousProgram?.language === language && currentMachine === machine &&
                !replacesGuestProgram ? previousProgram : null;
            this.leaveCardiac();
            this.leaveCp1();
            this.disposeCodeRun();
            this.replaceCatalogExample();
            delete window.__bwExampleBench;
            this.publishGameControls(null);
            if (this.state.picoBasicMachine && (machine !== 'pico' || profileId !== this.state.picoBasicMachine.profile.id)) {
                this.setState({picoBasicMachine: null});
            }
            if (isDosSourceLanguage(language) && !example.crispLibCircuit) {
                this.announceMachineChange?.();
                const compactLogoTargets = language === 'logo' && !machine ? logoEmTargets.filter(target =>
                    example.routes?.includes(logoEmProfile(target)) && logoEmAvailable(machine, target)) : [];
                const activeLogoTarget = compactLogoTargets.length ? logoEmTargetFor(this.selectedLogoProfile()) : null;
                const compactLogoTarget = compactLogoTargets.includes(activeLogoTarget) ?
                    activeLogoTarget : compactLogoTargets[0];
                const logoProfile = compactLogoTarget ? logoEmProfile(compactLogoTarget) :
                    language === 'logo' && machine === 'i8086' ? LOGO_BERKELEY_PROFILE : null;
                this.setState(state => ({lang: language, libraryTarget: machine,
                    libraryProgram: compactLogoTarget ? null : libraryProgram,
                    ...(logoProfile && {logoProfile}),
                    buffers: {...state.buffers, [language]: source}, codeExampleTitle: title, output: null, status: ''}));
                this.props.dispatch(setProjectTitle(title));
                return;
            }
            const options = {basicProfile: profileId, basicLineNumbers: /^\s*\d+\s/m.test(source)};
            const pascal = language === 'pascal' && nextRunProfile ? {
                engine: example.pascalEngine || 'ack', provider: example.pascalProvider || null,
                profiles: {[machine || 'scratch-stage']: nextRunProfile}
            } : undefined;
            const document = createCodeDocument({lang: language, code: source, target: machine,
                runtime: example.crispLibCircuit ? 'crisplib-circuit' : this.codeRuntimeFor(language, machine),
                generationOptions: options, pascal});
            const retained = retainPascalExampleDrafts(document, this.state.codeDocument);
            const editor = this.withRetainedDrafts(this.codeDocumentState(retained), this.state, language, machine);
            if (!await this.applyCodeExamplePatch(request, {
                ...editor, codeExampleTitle: title, ...(standalone && {buffers: {...editor.buffers, [profileId]: source}}),
                authoredSources: {[language]: source}, libraryTarget: machine, libraryProgram,
                ...(nextRunProfile && {[runKey]: nextRunProfile}),
                ...(example.riscvCompiler && {riscvCRoute: example.riscvCompiler, riscvCanRetryServer: false}),
                basicProfileDevice: language === 'basic' && (exampleProfile || activeProfile) ? machine : null,
                basicPortableLibrary: false, basicConnectCircuit: Boolean(example.connectCircuit), basicConnectCad: false,
                basicWarnings: [], basicDiagnostic: null, basicGenerationFailed: false,
                asmMode: 'source', asmRunDevice: null, importedPython: language === 'micropython',
                kim1Active: false, microtronicActive: false, output: null, status: '', uploads: [],
                langMenuOpen: false, emptyTabOffer: null, conversionReport: null
            })) return;
            if (language === 'pseudocode' && !(machinePseudocodeProfileFor(machine) && example.circuitId) && /^[ 	]*(?:PIN|PART)\s+/im.test(source) &&
                !await this.compileCodeExample(request, {preserveHistory: true})) return;
            if (!example.circuitPath && !example.circuitId) {
                await this.retireStaleTrainers(machine, isCurrent);
                if (!isCurrent()) return;
            } else if (example.circuitPath && !example.circuitId) this.announceMachineChange?.();
            this.revealCodeExampleOutput(language, source, Boolean(example.circuitPath || example.circuitId));
            this.props.dispatch(setProjectTitle(title));
            recordDiagnostic('examples', 'source loaded', {operation, example: example.id, language,
                machine: machine || 'scratch-stage'});
            return true;
        } catch (error) {
            recordDiagnostic('examples', 'load failed', {operation, example: example.id, ...diagnosticErrorFields(error)}, 'error');
            if (isCurrent()) this.setState({status: this.L.stError(error.message)});
            if (circuitRequest && isCurrent()) throw error;
        }
    }

    renderExamplePicker (compact, machine, language, runProfile) {
        const de = pickLocale(this.props.locale) === 'de';
        const label = de ? 'Beispiele' : 'Examples';
        const open = this.props.isVisible !== false && this.state.quickExamplesOpen;
        return <Popup id="code-examples" overflowMenu open={open} width={310}
            label={label} testId="bw-code-examples-picker" onClose={() => this.setState({quickExamplesOpen: false})}
            onToggle={() => {
                this.loadCodeExampleLibrary();
                this.setState(state => ({quickExamplesOpen: !state.quickExamplesOpen, actionsOpen: false, exampleFilter: '', catalogVariantKey: null}));
            }}
            button={<button type="button" style={toolStyles(false).button} disabled={this.state.busy}
                data-testid="bw-code-examples-trigger" aria-label={label} title={this.state.codeExampleTitle || label}>
                <Icon name="example" />{!compact && <span data-code-examples-label style={{display: 'inline-flex', alignItems: 'center', gap: 4}}>{label}<Icon name="caret" size={12} /></span>}
            </button>}>
            {open && this.renderCatalogControl(false, machine, language, runProfile)}
        </Popup>;
    }

    renderCatalogControl (full, activeMachine, activeLanguage, runProfile) {
        const {catalog, codeExampleLibrary: library, codeExampleLibraryError, catalogError, exampleFilter,
            catalogMachineFilter, catalogLanguageFilter, catalogSurfaceFilters, catalogLimit} = this.state;
        const locale = pickLocale(this.props.locale);
        const de = locale === 'de';
        const label = de ? 'Beispielbibliothek' : 'Examples library';
        const local = (en, german) => de ? german : en;
        const query = (exampleFilter || '').trim().toLowerCase();
        const activeId = activeMachine || 'stage';
        const machine = full ? catalogMachineFilter || '' : activeId;
        const language = full ? catalogLanguageFilter || '' : activeLanguage;
        const tags = full ? catalogSurfaceFilters || [] : [];
        const quickBasic = !full && language === 'basic' ? this.selectedBasicProfile() : null;
        const quickProfile = quickBasic?.id;
        const quickRunProfile = language === 'cowgol' ? cowgolExampleRunProfile(runProfile) : runProfile;
        const names = {stage: this.L.noChips, 'kosmos-cp1': 'Kosmos CP1', kim1: 'KIM-1', cardiac: 'CARDIAC',
            microtronic: 'Busch Microtronic', rcx: 'LEGO RCX', blocks: 'Blocks'};
        const machineLabel = id => names[id] || DEVICE_CHIP_LABELS[id] || DEVICE_BY_ID[id]?.label || id;
        const languageLabel = id => id === 'micropython' ? 'MicroPython' :
            LANG_LABEL[id] || names[id === 'cp1' ? 'kosmos-cp1' : id] || id;
        const surfaceNames = {stage: local('Scratch stage', 'Scratch-Bühne'), circuit: local('Circuit', 'Schaltung'),
            simulator: 'Simulator', cad: 'CAD', robots: local('Robots', 'Roboter')};
        const title = example => typeof example.title === 'string' ? example.title :
            example.title?.[locale] || example.title?.en || example.id;
        const getMachines = example => library.codeExampleMachines(example);
        const getProfile = example => library.codeExampleBasicProfile(example);
        const getLanguages = example => library.codeExampleLanguages(example);
        const asmStarters = [];
        if (language === 'asm' || !language) {
            const environment = this.codeProfileEnvironment();
            const asmMachines = full ? codeProfileMachines.filter(target => target.id && (!machine || target.id === machine) &&
                codeLanguageRoutes('asm', target.id, environment).some(route => route.available !== false))
                .map(target => target.id) : [activeMachine];
            for (const target of asmMachines) {
                for (const example of this._asmExamples(target)) {
                    asmStarters.push({
                        id: example.id, key: `asm:${target || 'stage'}:${example.id}`,
                        title: {en: example.label, de: example.labelDe}, language: 'asm',
                        machine: target, source: example.source, asmStarter: true
                    });
                }
            }
        }
        const localAsmTitles = new Map(asmStarters.map(example => [example.source, title(example)]));
        const available = library ? [
            ...asmStarters,
            ...library.examplesForCode.filter(example =>
                (Object.hasOwn(LANG_LABEL, example.language) ||
                    ['blocks', 'cp1', 'cardiac', 'kim1', 'microtronic'].includes(example.language)) &&
                (example.language !== 'cowgol' || !example.compilerTarget || cowgolCompilerAvailable(example.compilerTarget))),
            ...library.existing,
            ...(catalog || []).filter(example => example.files?.program || example.files?.circuit)
        ] : [];
        const machines = library ? [...new Set(available.flatMap(getMachines))]
            .sort((a, b) => machineLabel(a).localeCompare(machineLabel(b))) : [];
        const languages = [...new Set(available.flatMap(getLanguages))]
            .sort((a, b) => languageLabel(a).localeCompare(languageLabel(b)));
        const inScope = example => library.matchesCodeExampleScope(example, {
            machine, language, tags, basicProfile: quickProfile, runProfile: quickRunProfile,
            riscvCompiler: !full && activeMachine === 'riscv32' && language === 'c' ? this.state.riscvCRoute : undefined
        });
        const candidates = available.filter(example => {
            if (!full && language === 'asm' && !example.asmStarter &&
                localAsmTitles.get(example.source) === title(example)) return false;
            if (!full && language === 'basic' && !quickBasic) return false;
            return inScope(example) &&
                (example.riscvCompiler !== 'server' || Boolean(RISCV_CC_ENDPOINT) && remoteToolchainsAllowed()) &&
                (!query || [title(example), example.id, getProfile(example) && this.basicProfileLabel(getProfile(example)),
                    ...(machine ? [machineLabel(machine)] : getMachines(example).map(machineLabel)),
                    ...(language ? [languageLabel(language)] : getLanguages(example).map(languageLabel))]
                    .some(value => String(value).toLowerCase().includes(query)));
        });
        const rows = library ? library.groupCodeExamples(candidates, title) : [];
        const visibleRows = full ? rows.slice(0, catalogLimit || CATALOG_BATCH_SIZE) : rows;
        const close = () => this.setState({showCatalogFull: false});
        const filterCatalog = filters => {
            if (full && this.catalogScrollArea) this.catalogScrollArea.scrollTop = 0;
            this.setState({...filters, catalogLimit: CATALOG_BATCH_SIZE, catalogVariantKey: null});
        };
        const appendRows = () => this.setState(state => state.catalogLimit === catalogLimit ?
            {catalogLimit: Math.min(visibleRows.length + CATALOG_BATCH_SIZE, rows.length)} : null);
        const button = {...toolStyles(false).button, justifyContent: 'flex-start'};
        const field = {minWidth: 0, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6, font: 'inherit'};
        const list = <div data-testid="bw-catalog-panel" data-device={activeMachine || ''}
            data-catalog={codeExampleLibraryError ? 'error' : library ? 'ready' : 'loading'}
            style={{display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1, gap: 8}}>
            {!full && <button type="button" onClick={() => this.openFullCatalog()} style={button}
                data-testid="bw-open-full-example-library" data-overflow-action>
                <Icon name="open" />{label}<Icon name="chevronRight" size={12} />
            </button>}
            {quickProfile && <small style={{padding: '0 8px', color: '#475569'}}>
                {local('Examples for', 'Beispiele für')} {this.basicProfileLabel(quickProfile)}
            </small>}
            <input type="search" autoFocus={full} value={exampleFilter || ''}
                onChange={event => filterCatalog({exampleFilter: event.target.value})}
                placeholder={this.L.searchExamples} aria-label={this.L.searchExamples}
                style={field} data-testid="bw-catalog-search" />
            {full && <div style={{display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12}}>
                <label>{local('Machine', 'Maschine')}{' '}
                    <select value={machine} data-testid="bw-catalog-machine-filter" style={field}
                        onChange={event => filterCatalog({catalogMachineFilter: event.target.value})}>
                        <option value="">{local('All machines', 'Alle Maschinen')}</option>
                        <option value="stage">{this.L.noChips}</option>
                        {machines.map(id => <option key={id} value={id}>{machineLabel(id)}</option>)}
                    </select>
                </label>
                <label>{local('Language', 'Sprache')}{' '}
                    <select value={language || ''} data-testid="bw-catalog-language-filter" style={field}
                        onChange={event => filterCatalog({catalogLanguageFilter: event.target.value})}>
                        <option value="">{local('All languages', 'Alle Sprachen')}</option>
                        {languages.map(id => <option key={id} value={id}>{languageLabel(id)}</option>)}
                    </select>
                </label>
                <details ref={node => { this.catalogTargets = node; }} style={{position: 'relative', minWidth: 132}}
                    onBlur={event => {
                        if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
                            event.currentTarget.open = false;
                        }
                    }} onKeyDown={event => {
                        if (event.key === 'Escape' && event.currentTarget.open) {
                            event.preventDefault();
                            event.currentTarget.open = false;
                            event.currentTarget.firstElementChild.focus();
                        }
                    }}>
                    <summary style={{...field, cursor: 'pointer'}}>
                        {local('Targets', 'Bereiche')}{tags.length > 0 && ` (${tags.length})`}
                    </summary>
                    <div role="group" aria-label={local('Targets', 'Bereiche')}
                        style={{...field, position: 'absolute', insetInlineStart: 0, top: '100%', zIndex: 1,
                            width: 'max-content', minWidth: '100%', boxSizing: 'border-box',
                            background: '#fff', boxShadow: '0 4px 12px #0f172a26', display: 'grid', gap: 4}}>
                        {Object.entries(surfaceNames).map(([id, name]) => <label key={id}
                            style={{display: 'flex', alignItems: 'center', gap: 6, whiteSpace: 'nowrap'}}>
                            <input type="checkbox" checked={tags.includes(id)} onChange={event =>
                                filterCatalog({catalogSurfaceFilters: event.target.checked ?
                                    [...tags, id] : tags.filter(tag => tag !== id)})} />
                            <span>{name}</span>
                        </label>)}
                    </div>
                </details>
            </div>}
            <div ref={full ? node => { this.catalogScrollArea = node; } : undefined}
                role={full ? 'region' : undefined}
                tabIndex={full ? 0 : undefined} aria-label={full ? local('Example results', 'Beispielergebnisse') : undefined}
                data-testid={full ? 'bw-catalog-results' : undefined}
                style={{overflowY: 'auto', minHeight: 0, scrollbarWidth: 'thin', display: 'grid',
                maxHeight: full ? undefined : 370,
                gridTemplateColumns: full ? 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))' : '1fr',
                gap: 6, alignContent: 'start'}}>
                {codeExampleLibraryError ? <button type="button" style={button}
                    onClick={() => this.loadCodeExampleLibrary()} data-testid="bw-code-example-library-retry"
                    title={this.L.catalogUnavailable(codeExampleLibraryError)}>{this.L.examplesRetry}</button> :
                    !library ? this.L.catalogLoading : visibleRows.length ? visibleRows.map(group => {
                        const {key, variants} = group;
                        const example = variants[0];
                        const multiple = variants.length > 1;
                        const expanded = this.state.catalogVariantKey === key;
                        const selectedMachine = machine === 'stage' ? null : machine;
                        const load = variant => {
                            if (variant.asmStarter) {
                                if (this.state.lang !== 'asm' || activeMachine !== variant.machine) {
                                    return this.chooseCodeExample(variant, selectedMachine);
                                }
                                this.setState({quickExamplesOpen: false, showCatalogFull: false});
                                return this.loadAsmExample(variant.id);
                            }
                            const target = library.resolveCodeExampleTarget(variant, selectedMachine, this.activeCodeMachine());
                            const preferred = language || this.state.lang;
                            const compatible = library.codeExampleLanguagesForMachine(variant, target);
                            return this.chooseCodeExample(compatible.includes(preferred) && preferred !== variant.language &&
                                variant.source != null ? {...variant, language: preferred} : variant,
                            full && !getMachines(variant).length ? 'stage' : selectedMachine);
                        };
                        const describe = variant => {
                            const targets = getMachines(variant);
                            const surfaces = library.codeExampleSurfaces(variant);
                            const target = machine ? machineLabel(machine) : targets.length > 1 ?
                                local(`${targets.length} machines`, `${targets.length} Maschinen`) :
                                targets.length ? machineLabel(targets[0]) : surfaces.includes('stage') ? this.L.noChips : null;
                            return [
                                ...(full ? getLanguages(variant).map(languageLabel) : []),
                                full && getProfile(variant) && this.basicProfileLabel(getProfile(variant)),
                                full && variant.language === 'cowgol' && variant.compilerTarget && cowgolCompilerLabel(
                                    cowgolEm22BootRoutes().find(route => variant.routes?.includes(route.profile))?.profile ||
                                        variant.compilerTarget),
                                full && target,
                                ...surfaces.filter(id => id !== 'stage').map(id => surfaceNames[id])
                            ].filter(Boolean).join(' · ');
                        };
                        const subtitle = multiple ? (full ? [...new Set(variants.flatMap(getLanguages))]
                            .map(languageLabel).join(' · ') : '') :
                            (full ? describe(example) : '');
                        return <div key={key} data-testid="bw-catalog-card"
                            style={full ? {minWidth: 0, alignSelf: 'start', border: '1px solid #cbd5e1', borderRadius: 6} :
                                {minWidth: 0}}>
                            <button type="button" data-keep-open={multiple || undefined}
                                aria-expanded={multiple ? expanded : undefined}
                                onClick={() => multiple ? this.setState({catalogVariantKey: expanded ? null : key}) : load(example)}
                                style={{...button, width: '100%', flexDirection: subtitle ? 'column' : 'row',
                                    alignItems: subtitle ? 'flex-start' : 'center', height: 'auto', minHeight: 32,
                                    padding: '6px 8px', textAlign: 'left', whiteSpace: 'normal',
                                    border: full ? 'none' : button.border,
                                    borderRadius: full && expanded ? '5px 5px 0 0' : button.borderRadius}}
                                data-overflow-action={!full || undefined} title={multiple ? undefined : example.id}
                                data-testid="bw-catalog-item">
                                <span style={{display: 'inline-flex', alignItems: 'center', gap: 6}}>
                                    {group.title}{multiple && <Icon name={expanded ? 'caret' : 'chevronRight'} size={12} />}
                                </span>
                                {subtitle && <small style={{color: '#475569'}}>{subtitle}</small>}
                            </button>
                            {multiple && expanded && <div style={{display: 'grid', gap: 4,
                                ...(full ? {padding: 6, borderTop: '1px solid #cbd5e1'} :
                                    {paddingInlineStart: 12, marginBlock: 4})}}>
                                {variants.map(variant => <button type="button" key={variant.key || `${variant.language || 'catalog'}:${variant.id}`}
                                    style={{...button, height: 'auto', whiteSpace: 'normal', textAlign: 'left'}}
                                    title={variant.id} data-testid="bw-catalog-variant" data-overflow-action={!full || undefined}
                                    onClick={() => load(variant)}>
                                    {describe(variant) || variant.id}
                                    {describe(variant) && variants.some(other => other !== variant && describe(other) === describe(variant)) &&
                                        <small>{variant.id}</small>}
                                </button>)}
                            </div>}
                        </div>;
                    }) : (query ? this.L.catalogNoMatch : this.L.catalogNoExamples)}
                {full && rows.length > visibleRows.length && <CatalogScrollEnd onReach={appendRows} />}
            </div>
            {full && catalogError && <span role="status">{this.L.catalogUnavailable(catalogError)}</span>}
        </div>;
        if (!full) return list;
        return createPortal(<dialog ref={node => { if (node && !node.open) node.showModal(); }} onClose={close} aria-label={label}
            onPointerDownCapture={event => {
                if (this.catalogTargets?.open && !this.catalogTargets.contains(event.target)) this.catalogTargets.open = false;
            }}
            style={{width: 'min(1000px, calc(100vw - 32px))', height: 'min(720px, calc(100dvh - 32px))',
                boxSizing: 'border-box', border: '1px solid #94a3b8', borderRadius: 10, padding: 14, color: '#1e293b'}}>
            <div style={{height: '100%', display: 'flex', flexDirection: 'column', gap: 8}}>
                <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                    <strong>{label}</strong>
                    <button type="button" onClick={close} style={toolStyles(false).button}
                        aria-label={local('Close', 'Schließen')}>×</button>
                </div>
                {list}
            </div>
        </dialog>, document.body);
    }

    openRequestedCircuitExample () {
        const request = this.props.circuitCodeExample;
        if (!request) return;
        if (!request.isCurrent()) {
            request.onResult({ok: false, cancelled: true});
            return;
        }
        this.chooseCodeExample(request.example, request.device || request.example.machine, request).then(
            ok => request.onResult(ok ? {ok: true} : {ok: false, cancelled: true}),
            error => request.onResult({ok: false, error: error.message})
        );
    }

    openFullCatalog () {
        this.loadCodeExampleLibrary();
        this.setState({showCatalogFull: true, catalogMachineFilter: '', catalogLanguageFilter: '',
            catalogSurfaceFilters: [], catalogLimit: CATALOG_BATCH_SIZE, exampleFilter: '', catalogVariantKey: null,
            actionsOpen: false, quickExamplesOpen: false});
    }

    renderMacDevicePicker (current, picoBasicMachine) {
        const de = pickLocale(this.props.locale) === 'de';
        const close = () => this.macDeviceDialog?.close();
        const choose = id => {
            this.chooseEditorMachine(id);
            close();
        };
        const item = (id, label) => {
            const incompatible = id !== current && !this.machinePermitsEditorMode(id);
            return <button type="button" key={id || 'none'} role="menuitemradio"
                aria-checked={id === current} data-device-option={id} title={label}
                disabled={incompatible && !this.state.machineModeOverride}
                style={{...toolStyles(false).button, display: 'block', textAlign: 'left', width: '100%',
                    overflow: 'hidden', textOverflow: 'ellipsis',
                    ...(incompatible && !this.state.machineModeOverride && {opacity: 0.45, cursor: 'not-allowed'})}}
                onClick={() => choose(id)}>{label}</button>;
        };
        const heading = {display: 'block', padding: '5px 8px 2px', fontSize: 11, color: '#64748b'};
        return createPortal(<dialog ref={element => {this.macDeviceDialog = element;}}
            data-testid="bw-mac-device-menu" aria-label={this.L.deviceTitle}
            onClose={() => this.setState({machineModeOverride: false})}
            onClick={event => {
                if (isMachinePickerBackdrop(event)) close();
            }}
            style={{width: 270, maxWidth: 'calc(100vw - 24px)', maxHeight: '70vh',
                padding: 8, border: '1px solid #94a3b8', borderRadius: 8, fontSize: 12}}>
            <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4}}>
                <strong>{pickLocale(this.props.locale) === 'de' ? 'Zielsystem' : 'Machine'}</strong>
                <button type="button" style={toolStyles(false).button} aria-label={this.L.closeNotice} onClick={close}>×</button>
            </div>
            <button type="button" style={{...toolStyles(false).button, justifyContent: 'flex-start', width: '100%'}}
                onClick={() => choose('__manage__')}>{pickLocale(this.props.locale) === 'de' ? 'Maschinen verwalten…' : 'Manage machines…'}</button>
            <button type="button" aria-pressed={this.state.machineModeOverride}
                data-testid="bw-code-machine-mode-override"
                style={{...toolStyles(false).button, justifyContent: 'flex-start', width: '100%'}}
                onClick={() => this.chooseEditorMachine('__all_machines__')}>
                {de ? 'Andere Maschinen zulassen' : 'Allow other machines'}
            </button>
            {item('', this.L.noChips)}
            {isSpectrumDevice(current) && item(current, codeProfileMachines.find(machine => machine.id === current)?.label || current)}
            <button type="button" style={toolStyles(false).button} data-device-option={M68K_SERIAL_MACHINE}
                onClick={() => choose(M68K_SERIAL_MACHINE)}>{M68K_SERIAL_LABEL}</button>
            {picoBasicMachine && <button type="button" role="menuitemradio" aria-checked="true"
                data-device-option="pico-basic-machine" onClick={close}
                style={{...toolStyles(false).button, display: 'block', width: '100%', textAlign: 'left'}}>
                {picoBasicMachine.title || 'Pico BASIC'}
            </button>}
            <strong style={heading}>Intel 8049</strong>
            {item('kosmos-cp1', 'Kosmos CP1')}
            <strong style={heading}>{de ? 'Lerncomputer' : 'Trainers'}</strong>
            {item('cardiac', 'CARDIAC')}
            {DEVICE_GROUPS.map(group => <React.Fragment key={group.label}>
                <strong style={heading}>{group.label}</strong>
                {group.devices.map(device => item(device.id, device.label))}
            </React.Fragment>)}
        </dialog>, document.body);
    }

    openCodeInfo () {
        this.setState({showInfo: true, actionsOpen: false}, () => {
            this.codeHelpClose?.focus();
        });
    }

    dismissCodeNotice (notice) {
        this.setState(state => ({
            codeNotices: state.codeNotices.filter(item => item.id !== notice.id),
            ...(notice.report && notice.report === state.conversionReport ? {conversionReport: null} : {})
        }));
    }

    renderCodeInfo (machine) {
        const {lang, asmMode, showInfo, emptyTabOffer} = this.state;
        const codeNotices = lang === 'basic' ? this.state.codeNotices : this.state.codeNotices.filter(notice => !notice.warning);
        const locale = pickLocale(this.props.locale);
        const de = locale === 'de';
        const local = (english, german) => de ? german : english;
        const close = () => this.setState({showInfo: false});
        const count = codeNotices.filter(notice => notice.unread).length;
        const latestStatus = codeNotices.find(notice => notice.status);
        const latestReport = codeNotices.find(notice => notice.report);
        const device = this.currentDevice();
        const spectrumBasic = lang === 'basic' && isSpectrumAssemblyTarget(device);
        const summary = !machine && device && !spectrumBasic && matrixSummary(lang, device, locale);
        const standalone = this.standaloneBasicProfile();
        const notes = {
            crispbasic: local('CrispBASIC on Pico uses the PicoBB BBC BASIC firmware. Programs that call PROCpinMode, PROCdigitalWrite, PROCdigitalToggle, FNdigitalRead, PROCdelay or FNmillis load the portable library at lines 65280 and up. Pins are GPIO numbers GP2-GP22 and GP25-GP28; GP0/GP1 are the console UART. Errors inside the library report its line number.',
                'CrispBASIC auf dem Pico: Das unveränderte PicoBB führt dein Programm mit der portablen Bibliothek PROCpinMode, PROCdigitalWrite, PROCdigitalToggle, FNdigitalRead, PROCdelay und FNmillis aus, die danach eingegeben wird (ab Zeile 65280). Pins sind GPIO-Nummern GP2-GP22 und GP25-GP28; GP0/GP1 sind die Konsolen-UART. Fehler in der Bibliothek nennen deren Zeilennummer.'),
            piccolo: local('Use unnumbered source, lowercase keywords and labels. SAVE, LOAD and FILES use LittleFS. Files are included when you save the Brickwright project.',
                'Quelltext ohne Zeilennummern, kleingeschriebene Schlüsselwörter und Sprungmarken verwenden. SAVE, LOAD und FILES verwenden LittleFS. Dateien werden mit dem Brickwright-Projekt gespeichert.'),
            stefan: local('Use line numbers for jumps and answer INPUT in Controller. SAVE, CATALOG and LOAD use LittleFS. Files survive reruns and are included when you save the Brickwright project.',
                'Für Sprünge Zeilennummern verwenden und INPUT im Controller beantworten. SAVE, CATALOG und LOAD verwenden LittleFS. Dateien bleiben bei Neustarts erhalten und werden mit dem Brickwright-Projekt gespeichert.')
        };
        const basicProfile = lang === 'basic' && this.selectedBasicProfile();
        const sqlSetup = lang === 'sql' && (this.selectedSqlProfile() === 'sqlite-in-app' ? local(
            'Run SQL against an in-app database. Save the database before closing the project. Open accepts rollback-format SQLite files up to 512 KiB.',
            'Führe SQL in einer App-Datenbank aus. Speichere die Datenbank vor dem Schließen des Projekts. Öffnen akzeptiert SQLite-Dateien im Rollback-Format bis 512 KiB.'
        ) : local(
            'Run SQL boots SQLite on FreeDOS. Later runs use the same guest. Machines also accepts local media and a saved database.',
            'SQL ausführen startet SQLite unter FreeDOS. Weitere Läufe nutzen dieselbe Maschine. Unter Maschinen kannst du lokale Medien und eine gespeicherte Datenbank verwenden.'
        ));
        const logoSetup = lang === 'logo' && this.state.libraryProgram?.language !== 'logo' &&
            this.selectedLogoProfile() !== LOGO_BERKELEY_PROFILE ? local(
                'Run compiles the compact console subset of Logo to C89 with logoc, builds it offline with ACK and shows its output in Controller. Words, procedures and integers from -32767 to 32767 work; turtle graphics, lists, floating point and input are refused with the line logoc reports.',
                'Ausführen übersetzt die kompakte Konsolen-Teilmenge von Logo mit logoc nach C89, baut sie offline mit ACK und zeigt die Ausgabe im Controller. Wörter, Prozeduren und Ganzzahlen von -32767 bis 32767 funktionieren; Turtle-Grafik, Listen, Gleitkommazahlen und Eingabe lehnt logoc mit Zeilenangabe ab.'
            ) : lang === 'logo' && this.state.libraryProgram?.language !== 'logo' && local(
            'Run Logo boots the FreeDOS guest and shows its turtle display in Controller.',
            'Logo ausführen startet FreeDOS und zeigt die Turtle-Grafik im Controller.'
        );
        const languageNote = sqlSetup || logoSetup || (basicProfile?.compiled && !spectrumBasic ? local(
            'Compile BASIC creates C99 for the selected board while retaining your BASIC source. Unsupported statements are refused with source lines. Build the generated C with the documented toolchain; a build does not establish simulator or physical-device behavior.',
            'BASIC kompilieren erzeugt C99 für das gewählte Board und behält den BASIC-Quelltext. Nicht unterstützte Anweisungen werden mit Quellzeilen abgelehnt. Das erzeugte C benötigt die dokumentierte Toolchain; ein Build belegt keine Simulator- oder Hardwarefunktion.'
        ) : standalone?.ackTarget ? local(
            'Run compiles the compact integer BASIC program offline and shows its output in Controller. INPUT sees end-of-file.',
            'Ausführen kompiliert das kompakte Ganzzahl-BASIC-Programm offline und zeigt die Ausgabe im Controller. INPUT erreicht sofort das Eingabeende.'
        ) : standalone?.id === 'crispbasic-sdl' ? local(
            'Run shows graphics in Controller Widgets. On an isolated host, press Start in the display to enable SDL keyboard input and audio. Other hosts show the VDU preview.',
            'Ausführen zeigt Grafik in den Controller-Widgets. Auf einem isolierten Host aktiviert Start in der Anzeige SDL-Tastatureingabe und Ton. Andere Hosts zeigen die VDU-Vorschau.'
        ) : standalone?.dialect === 'elks' ? local(
            'Write a numbered ELKS BASIC listing. Run BASIC boots the lesson in Controller. Use Save image to keep the floppy. To change the listing inside ELKS, save it as /lesson.bas before exporting.',
            'Schreibe ein nummeriertes ELKS-BASIC-Programm. BASIC ausführen startet die Lektion im Controller. Abbild speichern sichert die Diskette. Speichere Änderungen in ELKS als /lesson.bas, bevor du das Abbild exportierst.'
        ) : standalone?.dialect === 'tiny-basic' ? local(
            'Write a numbered Tiny BASIC listing. Run starts a fresh KIM-1 guest and runs the listing. Answer INPUT in Controller.',
            'Schreibe ein Tiny-BASIC-Programm mit Zeilennummern. Ausführen startet einen neuen KIM-1-Gast und führt das Programm aus. Beantworte INPUT im Controller.'
        ) : standalone?.dialect === 'mikeos' ? local(
            'Write BASIC without line numbers. Run BASIC starts the program on a fresh copy of the MikeOS floppy. Answer INPUT in Controller. Save image keeps the current floppy. Block conversion is unavailable.',
            'Schreibe BASIC ohne Zeilennummern. BASIC ausführen startet das Programm auf einer neuen Kopie der MikeOS-Diskette. Beantworte INPUT im Controller. Abbild speichern sichert die aktuelle Diskette. Eine Blockumwandlung ist nicht verfügbar.'
        ) : standalone?.openSe ? local(
            'Write numbered Sinclair BASIC. Run BASIC loads your program into a fresh Spectrum 48K and shows the screen in Controller. Download TAP saves the program for another emulator.',
            'Schreibe Sinclair BASIC mit Zeilennummern. BASIC ausführen lädt dein Programm in einen neu gestarteten Spectrum 48K und zeigt den Bildschirm im Controller. TAP herunterladen speichert das Programm für einen anderen Emulator.'
        ) : standalone?.guestLibrary ? local(
            'Use numbered GW-BASIC source. Run BASIC boots a fresh FreeDOS floppy with your program. Use Controller for input and Save image to keep the guest disk.',
            'Verwende GW-BASIC mit Zeilennummern. BASIC ausführen startet eine neue FreeDOS-Diskette mit deinem Programm. Eingaben erfolgen im Controller. Abbild speichern sichert die Gastdiskette.'
        ) : standalone ? notes[standalone.library || standalone.dialect] + ' ' + local(
            'Run BASIC sends your source to the Pico UART console. Block conversion is unavailable for this dialect.',
            'BASIC ausführen sendet den Quelltext an die UART-Konsole des Pico. Für diesen Dialekt ist keine Blockumwandlung verfügbar.'
        ) : {basic: this.L.basicNote, asm: this.L.asmNote, nqc: this.L.nqcNote, c: this.L.cNote}[lang]);
        const note = basicProfile?.id === 'pico-bbcbasic' ? languageNote + ' ' + local(
            'SAVE and LOAD use LittleFS. Files survive reruns and are included when you save the Brickwright project.',
            'SAVE und LOAD verwenden LittleFS. Dateien bleiben bei Neustarts erhalten und werden mit dem Brickwright-Projekt gespeichert.'
        ) : languageNote;
        const picoHardwareHelp = basicProfile?.media && local(
            'Download the UF2 and copy it to RPI-RP2 in BOOTSEL mode. Connect a 3.3 V USB-to-UART adapter with TX to GP1, RX to GP0 and GND to GND. Choose Replace Pico listing and run, select the adapter, then reset the Pico when prompted. This replaces the listing in memory. Use Controller for input and Ctrl+C.',
            'UF2 herunterladen und im BOOTSEL-Modus nach RPI-RP2 kopieren. Einen 3,3-V-USB-UART-Adapter anschließen (TX an GP1, RX an GP0 und GND an GND). Programm auf Pico ersetzen und ausführen wählen, den Adapter auswählen und den Pico bei Aufforderung zurücksetzen. Das Programm im Speicher wird ersetzt. Eingabe und Strg+C erfolgen im Controller.'
        );
        const sections = standalone ? null : lang === 'pseudocode' ? SYNTAX : SUPPORTED[lang];
        const closeStyle = {...toolStyles(false).button, fontSize: 18, lineHeight: 1};
        const lane = {background: '#f8fafc', border: '1px solid #cbd5e1', borderRadius: 6, padding: '5px 8px'};

        return <Popup id="code-info" testId="bw-code-info-popover"
            open={this.props.isVisible !== false && showInfo} align="right" width={440} role="dialog"
            label={this.L.infoAria} closeOnPick={false} onClose={close}
            onToggle={() => showInfo ? close() : this.openCodeInfo()}
            button={<button type="button" data-testid="bw-code-info" aria-label={this.L.infoAria}
                title={this.L.infoAria} style={{...toolStyles(false).button, position: 'relative'}}>
                <Icon name="help" />
                {count > 0 && <span data-testid="bw-code-info-count" style={{position: 'absolute', right: -3, top: 0,
                    borderRadius: 9, minWidth: 13, padding: '1px 3px', background: '#6435c9', color: '#fff',
                    fontSize: 9, lineHeight: '12px', textAlign: 'center'}} aria-label={local(
                    `${count} unread notices`, `${count} ungelesene Meldungen`)}>{count}</span>}
            </button>}>
            <div data-code-help style={{padding: 4, display: 'grid', gap: 8, color: '#334155', overflowWrap: 'anywhere'}}>
                <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                    <strong>{this.L.infoAria}</strong>
                    <button ref={node => { this.codeHelpClose = node; }} type="button" style={closeStyle}
                        aria-label={local('Close Code help', 'Code-Hilfe schließen')} onClick={event => {
                            const trigger = event.currentTarget.ownerDocument.querySelector('[data-testid="bw-code-info"]');
                            close();
                            trigger?.focus();
                        }}>×</button>
                </div>
                {this.codeDevice() === PDP11_DEVICE && <section>
                    <p>{local(
                        'Use “Load UNIX V7 disk” to download the original kit from Media Lab or open an existing unix_v7_rl.dsk. Program output appears in Controller.',
                        'Über „UNIX-V7-Abbild laden“ kannst du das Originalpaket aus Media Lab laden oder unix_v7_rl.dsk lokal öffnen. Die Ausgabe erscheint im Controller.'
                    )}</p>
                </section>}
                {codeNotices.length > 0 && <section aria-label={local('Notices', 'Meldungen')}
                    data-testid="bw-code-notices" style={{display: 'grid', gap: 5}}>
                    <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                        <strong>{local('Notices', 'Meldungen')}</strong>
                        <button type="button" style={{...closeStyle, fontSize: 22}} data-testid="bw-clear-code-notices"
                            aria-label={local('Clear all notices', 'Alle Meldungen löschen')}
                            title={local('Clear all notices', 'Alle Meldungen löschen')}
                            onClick={() => {
                                this.codeHelpClose?.focus();
                                this.setState({codeNotices: [], conversionReport: null, status: '', emptyTabOffer: null});
                            }}>×</button>
                    </div>
                    {codeNotices.map(notice => {
                        const report = notice.report;
                        return <div key={notice.id} data-code-notice style={{...lane, display: 'flex', alignItems: 'flex-start', gap: 8}}>
                            {report ? <details data-testid={notice === latestReport ? 'bw-conversion-report' : undefined}
                                open={(!report.preserved || report.changed.length > 0 || report.unsupported.length > 0) || undefined}
                                style={{flex: 1, minWidth: 0}}>
                                <summary style={{cursor: 'pointer', fontWeight: 600}}>
                                    {local('Conversion report', 'Umwandlungsbericht')}: {report.direction}
                                </summary>
                                <div data-testid={notice === latestReport ? 'bw-conversion-preserved' : undefined}>
                                    {report.operation ? report.outcome : <>{local('Preserved', 'Bewahrt')}: {report.preserved ?
                                        local('project structure generated and loaded', 'Projektstruktur erzeugt und geladen') :
                                        local('no — conversion failed', 'nein — Umwandlung fehlgeschlagen')}</>}
                                </div>
                                <div data-testid={notice === latestReport ? 'bw-conversion-changed' : undefined}>
                                    {local('Changed', 'Geändert')}: {report.changed.join(' · ') ||
                                        local('no reported changes', 'keine gemeldeten Änderungen')}
                                </div>
                                <div data-testid={notice === latestReport ? 'bw-conversion-unsupported' : undefined}
                                    style={{color: report.unsupported.length ? '#92400e' : undefined}}>
                                    {local('Unsupported', 'Nicht unterstützt')}: {report.unsupported.join(' · ') ||
                                        local('nothing reported', 'nichts gemeldet')}
                                </div>
                                {notice === latestStatus && notice.offer && notice.offer === emptyTabOffer &&
                                    <button type="button" data-testid="bw-open-empty-tab" onClick={() => {
                                        this.openEmptyTab(notice.offer);
                                        this.dismissCodeNotice(notice);
                                        close();
                                    }}>{this.L.openEmptyTab(notice.offer)}</button>}
                                {report.details?.length > 0 && <pre data-testid={notice === latestReport ?
                                    'bw-conversion-refusal-details' : undefined} style={{whiteSpace: 'pre-wrap', fontSize: 11}}>
                                    {JSON.stringify(report.details, null, 2)}
                                </pre>}
                            </details> : <div style={{flex: 1, minWidth: 0, whiteSpace: 'pre-wrap'}}
                                data-testid={notice.warning ? 'bw-basic-generation-warnings' : notice === latestStatus ? 'bw-code-status' : undefined}>
                                {notice.warning || notice.status}
                                {notice === latestStatus && notice.offer && notice.offer === emptyTabOffer &&
                                    <button type="button" data-testid="bw-open-empty-tab" onClick={() => {
                                        this.openEmptyTab(notice.offer);
                                        this.dismissCodeNotice(notice);
                                        close();
                                    }}>{this.L.openEmptyTab(notice.offer)}</button>}
                            </div>}
                            <button type="button" style={closeStyle}
                                data-testid={notice === latestReport ? 'bw-dismiss-conversion-report' : notice === latestStatus ?
                                    /^(Restored your unsaved |Nicht gespeicherter )/.test(notice.status) ?
                                        'bw-dismiss-restored' : 'bw-dismiss-code-status' : undefined}
                                aria-label={this.L.dismissNotice} title={this.L.dismissNotice}
                                onClick={() => {
                                    this.codeHelpClose?.focus();
                                    this.dismissCodeNotice(notice);
                                }}>×</button>
                        </div>;
                    })}
                </section>}
                {machine === 'cp1' && (
                    <section data-cp1-code-help>
                        <strong>{local('CP1 editor help', 'Hilfe zum CP1-Editor')}</strong>
                        <div>{local('Run or the green flag assembles the source, loads it and starts the CP1 program.',
                            'Ausführen oder die grüne Fahne assembliert den Quelltext, lädt ihn und startet das CP1-Programm.')}</div>
                        <div>{local('Labels, ORG, EQU and DATA/DB are supported. 04.001 means opcode 4, operand 1. Pause the CPU before loading cells.',
                            'Marken, ORG, EQU und DATA/DB werden unterstützt. 04.001 bedeutet Opcode 4, Operand 1. Vor dem Laden von Zellen die CPU pausieren.')}</div>
                    </section>
                )}
                {!machine && <>
                    {device && <div>{deviceHelp(device)}</div>}
                    {spectrumBasic && <div data-testid="bw-code-device-capabilities">
                        <strong>{this.basicProfileLabel(crispBasicSpectrumProfile(device))}</strong>
                        <div>{local(
                            'Compact BASIC supports integer arithmetic, control flow and screen text. Run and ROM download use hosted SDCC. The C89 source export is local.',
                            'Kompaktes BASIC unterstützt Ganzzahlarithmetik, Kontrollfluss und Textausgabe. Ausführung und ROM-Download verwenden den SDCC-Dienst. Der C89-Quelltext wird lokal erzeugt.'
                        )}</div>
                    </div>}
                    {summary && <div data-testid="bw-code-device-capabilities"><strong>{summary}</strong>
                        <div>{matrixExplain(lang, device, locale)}</div>
                    </div>}
                    <div data-testid="bw-representation-status">{representationNotice(lang, asmMode, this.props.locale)}</div>
                    <details data-testid="bw-language-profile-help">
                        <summary>{local('What is a language profile?', 'Was ist ein Sprachprofil?')}</summary>
                        <p>{local(
                            'A profile chooses the source dialect, the interpreter or compiler, and where the program runs. A source export profile produces code for a separate build.',
                            'Ein Profil legt den Quelldialekt, den Interpreter oder Compiler und die Laufzeitumgebung fest. Ein Exportprofil erzeugt Quellcode für einen separaten Build.'
                        )}</p>
                        {(lang === 'c' || isAckSourceLanguage(lang)) && <p>{local(
                            'ACK profiles marked in-app WASM compile locally. Choose a Run profile to select the target machine and artifact format.',
                            'ACK-Profile mit der Kennzeichnung WASM in der App kompilieren lokal. Das Ausführungsprofil legt Zielsystem und Ausgabeformat fest.'
                        )}</p>}
                        {lang === 'basic' && crispBasicEmTargets.some(target => crispBasicEmAvailable(device, target)) && <p>{local(
                            'CrispBASIC’s EM profiles compile signed 32-bit integers, static arrays, control flow and console output.',
                            'Die EM-Profile von CrispBASIC kompilieren vorzeichenbehaftete 32-Bit-Ganzzahlen, statische Felder, Kontrollfluss und Konsolenausgabe.'
                        )}</p>}
                        {lang === 'basic' && crispBasicConsoleRoute(device, 'pc86') && <p>{local(
                            'The CrispBASIC PC/XT boot floppy profile runs compact BASIC on the virtual 8086 and opens its screen in Controller. The matching download saves a bootable .IMG.',
                            'Das CrispBASIC-PC/XT-Startdiskettenprofil führt kompaktes BASIC auf dem virtuellen 8086 aus und öffnet den Bildschirm im Controller. Der passende Download speichert ein startfähiges .IMG-Abbild.'
                        )}</p>}
                        {lang === 'basic' && crispBasicConsoleRoute(device, 'msdos86') && <p>{local(
                            'The CrispBASIC DOS 8086 profile runs compact BASIC in the DOS console in Controller. The matching download saves a DOS .COM file.',
                            'Das CrispBASIC-Profil DOS 8086 führt kompaktes BASIC in der DOS-Konsole im Controller aus. Der passende Download speichert eine DOS-.COM-Datei.'
                        )}</p>}
                        {lang === 'ack-em44' && <p>{local(
                            'Open or paste a readable EM module that starts with mes 2,4,4 and exports $main. Run links it with the ACK C runtime and opens Controller. Downloads include a linked EM image and a Linux i386 executable.',
                            'Öffne oder füge ein lesbares EM-Modul ein, das mit mes 2,4,4 beginnt und $main exportiert. Ausführen bindet die ACK-C-Laufzeit ein und öffnet Controller. Als Download stehen ein EM-Abbild und ein Linux-i386-Programm bereit.'
                        )}</p>}
                        {lang === 'ack-em22' && <p>{local(
                            'Open or paste a readable EM module that starts with mes 2,2,2 and exports $main. The EM22 profile links it with the ACK C runtime and runs it in Controller.',
                            'Öffne oder füge ein lesbares EM-Modul ein, das mit mes 2,2,2 beginnt und $main exportiert. Das EM22-Profil bindet die ACK-C-Laufzeit ein und führt das Modul im Controller aus.'
                        )}</p>}
                        {lang === 'ack-em22' && ackRouteAvailable(lang, null, 'cpm') && <p>{local(
                            'Choose CP/M (8080) in Run to launch the program in the Z80 bench and open its terminal in Controller. The matching download saves a CP/M .COM file.',
                            'Wähle CP/M (8080) unter Ausführen, um das Programm auf der virtuellen Z80-Maschine zu starten und das Terminal im Controller zu öffnen. Der passende Download speichert eine CP/M-.COM-Datei.'
                        )}</p>}
                        {lang === 'ack-em22' && ackRouteAvailable(lang, null, 'msdos86') && <p>{local(
                            'Choose DOS 8086 in Run to launch the program in the DOS console in Controller. The matching download saves a DOS .COM file.',
                            'Wähle DOS 8086 unter Ausführen, um das Programm in der DOS-Konsole im Controller zu starten. Der passende Download speichert eine DOS-.COM-Datei.'
                        )}</p>}
                        {lang === 'ack-em22' && ackRouteAvailable(lang, null, 'pc86') && <p>{local(
                            'Choose the PC/XT boot floppy Run profile to boot the program on the virtual 8086 and view its screen in Controller.',
                            'Wähle das PC/XT-Startdiskettenprofil zum Ausführen. Das Programm startet auf dem virtuellen 8086 und der Bildschirm erscheint im Controller.'
                        )}</p>}
                        {lang === 'fortran' && <p>{local(
                            'The ACK Fortran profile uses fixed-form source. Start statements in column 7 and use columns 1–5 for labels.',
                            'ACK-Fortran verwendet das Festformat. Anweisungen beginnen in Spalte 7, Sprungmarken stehen in den Spalten 1–5.'
                        )}</p>}
                        {lang === 'c' && <>
                            <p>{local(
                                'ACK C uses ANSI C (C89/C90). The packaged compiler accepts // comments and void main(void), and defines __ACK and _EM_WSIZE. CP/M uses 16-bit int and pointers. Keep declarations at the start of blocks. The CP/M target rejects long long, and floating-point code can trap at runtime.',
                                'ACK C verwendet ANSI C (C89/C90). Der mitgelieferte Compiler akzeptiert //-Kommentare und void main(void) und definiert __ACK und _EM_WSIZE. CP/M verwendet 16-Bit-int und -Zeiger. Deklarationen gehören an den Blockanfang. Das CP/M-Ziel lehnt long long ab, und Gleitkommacode kann zur Laufzeit einen Trap auslösen.'
                            )}</p>
                            <p>{local(
                                'C via Blocks converts the supported C subset to Blocks and runs it on the Scratch stage.',
                                'C über Blöcke wandelt den unterstützten C-Teilumfang in Blöcke um und führt ihn auf der Scratch-Bühne aus.'
                            )}</p>
                        </>}
                        {lang === 'pascal' && <p>{local(
                            'ACK Pascal is based on ISO 7185. Its extensions include assert, extern declarations for separately linked routines, (. and .) as alternatives to brackets, and @ as an alternative to ^. The packaged profile rejects underscores in identifiers with its default options.',
                            'ACK Pascal basiert auf ISO 7185. Erweiterungen sind assert, extern-Deklarationen für separat gelinkte Routinen, (. und .) als Alternative zu eckigen Klammern und @ als Alternative zu ^. Das mitgelieferte Profil lehnt Unterstriche in Bezeichnern mit seinen Standardeinstellungen ab.'
                        )}</p>}
                    </details>
                    {TWO_WAY.has(lang) && <div>{local(
                        'To blocks converts the active editor. From blocks reads the project into Code. Conversion reports identify unsupported operations.',
                        'Zu Blöcken übersetzt den aktiven Editor. Von Blöcken liest das Projekt als Code. Der Umwandlungsbericht nennt nicht unterstützte Befehle.'
                    )}</div>}
                    {this.state.lang === 'basic' && this.usesCrispBasicInterpreter() ? (
                    <div style={{padding: '6px 12px', fontSize: 12, color: '#475569', flexShrink: 0}}
                        data-testid="bw-crispbasic-capabilities">
                        {this.L.basicCrispScope}
                        {this.state.basicPortableLibrary ? <p style={{margin: '4px 0 0'}}>{this.L.basicPortableHint}</p> : null}
                        <details style={{marginTop: 4}} data-testid="bw-crispbasic-controller-list">
                            <summary style={{cursor: 'pointer'}}>{this.L.basicCircuitControllers(PORTABLE_GPIO_PROFILES.length)}</summary>
                            <p style={{margin: '4px 0'}}>{this.L.basicCircuitHost}</p>
                            <ul style={{margin: 0, paddingLeft: 20}}>
                                {PORTABLE_GPIO_PROFILES.map(profile => <li key={profile.kind}>
                                    <strong>{profile.label}</strong>{' — '}{profile.numbering}{' ('}
                                    {profile.nominalVoltage === null ? this.L.basicCircuitBenchVoltage : `${profile.nominalVoltage} V`}{')'}
                                </li>)}
                            </ul>
                        </details>
                    </div>
                ) : null}
                    {note && <div style={{whiteSpace: 'pre-wrap'}} data-code-language-note={lang}>{note}</div>}
                    {picoHardwareHelp && <div>{picoHardwareHelp}</div>}
                    {sections?.length > 0 && <details><summary>{this.L.reference}</summary>
                        {sections.map(([heading, items]) => <div key={heading}>
                            <strong>{this.L.h[heading] || heading}</strong>
                            <ul style={{margin: '2px 0 8px', paddingLeft: 20}}>
                                {items.map(text => <li key={text}><code>{text}</code></li>)}
                            </ul>
                        </div>)}
                    </details>}
                </>}
                <CodeIdeTargets locale={this.props.locale} summary={this.codeIdeSummary()} />
                <div>{local('Ctrl or ⌘ + F searches. Ctrl or ⌘ + Z undoes a text edit.',
                    'Strg oder ⌘ + F sucht. Strg oder ⌘ + Z macht eine Texteingabe rückgängig.')}</div>
            </div>
        </Popup>;
    }

    async resetCode (options) {
        const {lang = 'pseudocode', device = null} = options || {};
        const de = pickLocale(this.props.locale) === 'de';
        const vm = this.props.vm;
        const live = vm.runtime?.circuitModel;
        const circuit = live?.toJSON();
        const resetCp1 = !options && (this.activeTrainer() === 'kosmos-cp1' ||
            circuit?.parts?.some(part => part.kind === 'kosmos-cp1'));
        const removal = resetCp1 ? planCircuitMachineSwitch(circuit, {from: 'kosmos-cp1', to: null})?.removed : null;
        const confirmation = de ? 'Quelltext, Entwürfe und Zielsystem im Code-Editor zurücksetzen?' :
            'Clear Code source, drafts, and the selected machine?';
        const circuitNote = de ? ' Der CP1 und seine angeschlossenen Leitungen werden aus der Schaltung entfernt.' :
            ' This removes the CP1 and its connected wires from the circuit.';
        this.setState({actionsOpen: false, quickExamplesOpen: false});
        if (!await confirmAsync(confirmation + (removal ? circuitNote : '')) ||
            this._unmounted || this.props.vm !== vm) return;
        if (removal && (vm.runtime?.circuitModel !== live || JSON.stringify(live.toJSON()) !== JSON.stringify(circuit))) return;
        const before = resetCp1 ? this.machineHistorySnapshot({withCircuit: Boolean(removal), withCp1: true}) : null;
        if (removal) {
            try {
                await this.applyMachineCircuit(removal);
            } catch (error) {
                this.setState({status: this.L.stError(error.message)});
                return;
            }
        }
        if (resetCp1) {
            const key = 'bw-cp1-workspace';
            try { localStorage.removeItem(key); } catch { /* storage unavailable */ }
            window.dispatchEvent(new StorageEvent('storage', {key, newValue: null}));
        }
        this._codeRestoreError = null;
        this._codeSaveError = null;
        this._deriveRequest = null;
        if (this._basicCompileRequest) this.cancelBasicCompilation();
        const build = this._codeBuild;
        this._codeBuild = null;
        build?.controller?.abort();
        if (this._codeExampleSelection) this.cancelCodeExampleSelection();
        this.replaceCatalogExample();
        this._makeCodeRequest = null;
        this._makeCodeProject = null;
        this._codeArtwork = null;
        this._animationImport = null;
        this._basicNumberingEdit = null;
        this._asmCache = {hash: null, asm: '', lineMap: null};
        this.cancelLibraryBuild();
        this._deviceRequest = null;
        this._cancelCodeTarget?.();
        if (this._activeMakeCodeProgram) this.clearCodeMakeCodeProgram();
        if (this._activeMicrobitFlash) this.clearCodeMicrobitFlash();
        if (this._spikeCodeRun) this.cancelSpikeCodeRun();
        this.stopCodeRun();
        if (this._sqliteDatabase || this._sqliteRequest) this.clearInAppSql();
        this.disposeCodeRun();
        this.disposeCrispBasic().catch(() => {});
        this.leaveCardiac();
        this.leaveCp1();
        this.publishGameControls(null);
        this.publishAppliedDevice(null);
        delete window.__bwExampleBench;
        const runtime = this.props.vm?.runtime;
        if (runtime) {
            delete runtime.bwLibraryCode;
            delete runtime.bwLibraryMachineSelection;
        }
        if (this._autosaveTimer) clearTimeout(this._autosaveTimer);
        try { localStorage.removeItem(BW_AUTOSAVE_KEY); } catch { /* storage unavailable */ }
        const code = lang === 'pseudocode' && device ? `DEVICE ${device.toUpperCase()}\n` : '';
        const document = createCodeDocument({lang, code, target: device, runtime: this.codeRuntimeFor(lang, device)});
        const reset = {
            ...this.codeDocumentState(document), authoredSources: {}, codeExampleTitle: null, sqlProfile: null, logoProfile: null,
            libraryProgram: null, libraryTarget: null, picoBasicMachine: null, basicProfileDevice: null,
            basicProfileOverride: false, pythonProfileOverride: false, machineModeOverride: false,
            languageModeOverride: false, profileMachineOverride: null, langMenuOpen: false,
            basicProfile: 'crispbasic', basicEngine: 'crispbasic', basicConnectCircuit: false, basicConnectCad: false,
            basicPortableLibrary: false, basicLineNumbers: false, basicFilename: 'editor.bas',
            basicWarnings: [], basicDiagnostic: null, basicGenerationFailed: false,
            activeStcFirmware: null, asmRunDevice: null, asmProfileOverride: false, asmListing: '', asmMode: 'source', asmLineMap: null, importedPython: false,
            cp1Active: false, cardiacActive: false, kim1Active: false, microtronicActive: false,
            showCatalog: false, showCatalogFull: false, showInfo: false, showMatrix: false, showArt: false,
            running: false, busy: false, crispBasicActive: false, basicResetting: false,
            output: null, status: '', uploads: [], codeNotices: [], noticedStatus: '',
            conversionReport: null, noticedReport: null, emptyTabOffer: null
        };
        await new Promise(resolve => this.setState(reset, resolve));
        if (before) this.recordMachineHistory(de ? 'Code zurücksetzen' : 'Reset Code', before,
            this.machineHistorySnapshot({withCircuit: Boolean(removal), withCp1: true}));
        return true;
    }

    renderStcFirmwareMenu () {
        const device = this.codeDevice();
        if (this.state.lang !== 'asm' || !device || !stcRunFor(asmTargetForDevice(device))) return null;
        const german = pickLocale(this.props.locale) === 'de';
        const label = example => german ? example.labelDe : example.label;
        const selected = STC_FIRMWARE_EXAMPLES.find(example => example.id === this.state.activeStcFirmware);
        return <details data-keep-open>
            <summary data-overflow-action data-testid="bw-stc-firmware-menu">
                <Icon name="chip" />{selected ? label(selected) : this.L.stcFirmwareLabel}
                <Icon name="chevronRight" size={12} />
            </summary>
            <div data-code-menu-options>
                <select data-testid="bw-stc-firmware-examples" aria-label={this.L.stcFirmwareLabel}
                    value={selected?.id || ''} disabled={this.state.busy}
                    onChange={e => this.loadStcFirmwareCircuit(e.target.value)}>
                    <option value="" disabled>{this.L.asmExamplePick}</option>
                    {STC_FIRMWARE_EXAMPLES.map(example => <option key={example.id} value={example.id}>
                        {label(example)}
                    </option>)}
                </select>
                <a href={`${STC_FIRMWARE_ASSET_ROOT}sources.tar.gz`} download>
                    {this.L.stcFirmwareSources}
                </a>
            </div>
        </details>;
    }

    renderActionMenu (csel, renderCodeControls, renderLanguages, machine, renderDeviceSelect, profileOptions, overflow) {
        const item = {...csel, ...toolStyles(false).button, display: 'flex', alignItems: 'center', justifyContent: 'flex-start',
            width: '100%', boxSizing: 'border-box', textAlign: 'left', cursor: 'pointer', height: 'auto',
            minHeight: 32, padding: '6px 8px', whiteSpace: 'normal', fontSize: 12};
        const {lang, libraryProgram} = this.state;
        const scratchSource = !libraryProgram && TWO_WAY.has(lang) &&
            (lang !== 'basic' || !this.standaloneBasicProfile());
        const {stage, arcade, makeCode} = codeExportMenuScopes({device: this.activeCodeMachine(), lang, scratchSource});
        const microPython = lang === 'micropython';
        return (
            <Popup id="code-actions" overflowMenu anchorTestId="bw-code-actions" testId="bw-code-actions-menu"
                open={this.props.isVisible !== false && this.state.actionsOpen} align="right" width={270} keepMounted
                label={this.L.fileMenuTitle}
                onToggle={() => this.setState(state => ({actionsOpen: !state.actionsOpen}))}
                onClose={() => this.setState({actionsOpen: false, languageModeOverride: false})}
                button={<button type="button" data-testid="bw-code-actions-trigger" style={toolStyles(false).button}
                    title={L10N[pickLocale(this.props.locale)].fileMenuTitle}
                    aria-label={this.L.fileMenuTitle}><Icon name="more" /></button>}>
                {this.state.actionsOpen && (overflow?.editorReadOnly != null || overflow?.downloads?.length) &&
                    <div data-code-menu-group data-testid="bw-code-bar-overflow" role="group">
                        {overflow.editorReadOnly != null && <CodeIdeEditMenuItems locale={this.props.locale} itemStyle={item}
                            onEditorCommand={command => this._cmEditor?.runCommand(command)} editorReady={this.state.ideEditorReady}
                            readOnly={overflow.editorReadOnly} onDone={() => this.setState({actionsOpen: false})} />}
                        {overflow.downloads?.map(option => <button key={option.id} type="button" data-overflow-action style={item}
                            data-testid={`bw-code-download-menu-${option.id}`} disabled={option.disabled}
                            onClick={event => { this.setState({actionsOpen: false}); option.action(event); }}>
                            <Icon name="save" />{option.label}
                        </button>)}
                    </div>}
                {this.state.actionsOpen && <>
                    <div data-code-menu-group data-code-overflow-controls>
                        {renderDeviceSelect(true)}
                        {this.renderStcFirmwareMenu()}
                        {profileOptions && <details data-keep-open>
                            <summary data-overflow-action>
                                <Icon name="properties" />{profileOptions.label}
                                <Icon name="chevronRight" size={12} />
                            </summary>
                            {profileOptions.content}
                        </details>}
                        <button type="button" onClick={() => this.openFullCatalog()} data-overflow-action
                            data-testid="bw-examples-library">
                            <Icon name="example" />{pickLocale(this.props.locale) === 'de' ? 'Beispielbibliothek' : 'Examples library'}
                        </button>
                        {machine === 'cp1' && <div ref={this.props.onCp1ToolsSlot} data-cp1-overflow-tools />}
                        {machine === 'cardiac' && <div ref={this.props.onCardiacToolsSlot} data-cardiac-overflow-tools />}
                        {!machine && renderCodeControls(true)}
                        {this.state.maximized && <button type="button"
                            onClick={() => this.toggleMaximize()} data-overflow-action>
                            {this.L.restoreTitle}
                        </button>}
                        <button type="button" onClick={() => this.resetCode()} data-overflow-action
                            data-testid="bw-reset-code" disabled={this.state.busy || this.academyOwnsDocument()}>
                            <Icon name="reset" />{pickLocale(this.props.locale) === 'de' ? 'Code zurücksetzen…' : 'Reset Code…'}
                        </button>
                        <button type="button" onClick={() => this.openCodeInfo()} data-overflow-action>
                            <Icon name="help" />{this.L.infoAria}
                        </button>
                        <details>
                            <summary data-overflow-action><Icon name="example" />{this.L.toolbarLanguages}<Icon name="chevronRight" size={12} /></summary>
                            <div>{renderLanguages(true)}</div>
                        </details>
                    </div>
                </>}
                {machine === 'microtronic' && <div data-code-menu-group role="group" aria-label={this.L.actionFiles}>
                    {[
                        ['open', 'open', this.L.openFile],
                        ['load', 'chip', pickLocale(this.props.locale) === 'de' ? 'Programm laden' : 'Load program'],
                        ['run', 'run', this.L.run]
                    ].map(([action, icon, label]) => <button key={action} type="button" data-overflow-action style={item}
                        data-testid={`bw-microtronic-code-${action}`} onClick={() => {
                            this.microtronicCodeControl(action);
                            this.setState({actionsOpen: false});
                        }}>
                        <Icon name={icon} />{label}
                    </button>)}
                </div>}
                {!machine && <>
                    <div data-code-menu-group role="group" aria-label={this.L.actionFiles}>
                    <label data-overflow-action style={item} title={this.L.openFileTitle(`${CODE_ACCEPT},${IMPORT_ACCEPT}`)}
                        data-testid="bw-open-file" role="button" tabIndex={this.state.busy ? -1 : 0} aria-disabled={this.state.busy}
                        onKeyDown={event => {
                            if (event.key !== 'Enter' && event.key !== ' ') return;
                            event.preventDefault();
                            if (!this.state.busy) this._codeFileInput.current?.click();
                        }}>
                        <Icon name="open" />{this.L.openFile}
                        <input ref={this._codeFileInput} type="file" accept={`${CODE_ACCEPT},${IMPORT_ACCEPT}`} style={{display: 'none'}}
                            disabled={this.state.busy}
                            onChange={event => { this.setState({actionsOpen: false}); this.openCodeFile(event); }} />
                    </label>
                    <button type="button" data-overflow-action style={item}
                        disabled={this.state.busy || this.state.running}
                        onClick={() => { this.setState({actionsOpen: false}); this.pickLinkedAckImage(); }}
                        data-testid="bw-run-linked-ack-image">
                        <Icon name="open" />{this.L.ackOpenLinked}
                    </button>
                    {[['msdos86', this.L.openNativeDos], ['cpm', this.L.openNativeCpm],
                        ['pc86', this.L.openNativePcXt]].map(([target, label]) => (
                        <button key={target} type="button" data-overflow-action style={item}
                            disabled={this.state.busy || this.state.running} data-testid={`bw-run-local-${target}`}
                            onClick={() => { this.setState({actionsOpen: false}); this.pickCodeArtifact('native-program', target); }}>
                            <Icon name="open" />{label}
                        </button>
                    ))}
                    <button type="button" onClick={this.saveCodeFile} data-code-action="download" data-overflow-action style={item}
                        title={this.L.saveFileTitle(this.saveFileName())} data-testid="bw-save-file">
                        <Icon name="save" />{this.L.saveFile}
                    </button>
                    </div>
                    {(microPython || makeCode) && <div data-code-menu-group role="group" aria-label={this.L.actionPrograms}>
                    {microPython ? (
                        <button type="button" onClick={() => this.downloadMicrobitHex()} data-overflow-action style={item}
                            disabled={this.state.busy || !this.state.buffers.micropython.trim() || /^# ===/.test(this.state.buffers.micropython)}
                            title={this.L.microbitNeedFirmware} data-testid="bw-microbit-download-hex">
                            {this.L.downloadHex}
                        </button>
                    ) : null}
                    {makeCode && <>
                    <button type="button" onClick={this.openMakeCodeShare} data-overflow-action style={item}
                        title={this.L.mcShareTitle} data-testid="bw-makecode-share">
                        <Icon name="link" />{this.L.mcShare.replace(/^🔗\s*/, '')}
                    </button>
                    {['microbit', 'calliopemini', 'ev3', 'cpx'].includes(this.currentDevice()) ? (
                        <button type="button" onClick={this.exportMakeCode} data-overflow-action style={item}
                            title={this.L.mcExportTitle} disabled={this.state.busy}
                            data-testid="bw-makecode-export">{this.L.mcExport}</button>
                    ) : null}
                    {this._makeCodeProject ? (
                        <button type="button" onClick={() => this.exportMakeCodeSource()} data-overflow-action style={item}
                            title={this.L.exportMakeCodeTitle} data-testid="bw-export-makecode-source">
                            {this.L.exportMakeCode}
                        </button>
                    ) : null}
                    {((this._makeCodeProject && MAKECODE_RUNNABLE.includes(this._makeCodeProject.target)) ||
                        ['microbit', 'calliopemini'].includes(this.currentDevice())) &&
                        this.makeCodeRunOffered(this._makeCodeProject ? this._makeCodeProject.target :
                            (this.currentDevice() === 'calliopemini' ? 'calliopemini' : 'microbit')) ? (
                            <button type="button" onClick={() => this.runInMakeCode()} data-overflow-action style={item}
                                title={this.L.mcRunTitle} disabled={this.state.busy}
                                data-testid="bw-makecode-run">{this.L.mcRun}</button>
                        ) : null}
                    {(this._makeCodeProject ? this._makeCodeProject.target === 'microbit' : this.currentDevice() === 'microbit') &&
                        this.makeCodeRunOffered('microbit') ? (
                            <button type="button" onClick={() => this.runOnEmulatedMicrobit()} data-overflow-action style={item}
                                title={this.L.mcEmulateTitle} disabled={this.state.busy}
                                data-testid="bw-makecode-emulate">{this.L.mcEmulate}</button>
                        ) : null}
                    {this._makeCodeProject && this._makeCodeProject.target === 'arcade' ? (
                        <select value={this.state.arcadeBoard} data-overflow-action style={item} disabled={this.state.busy}
                            title={this.L.mcBoardTitle} data-testid="bw-makecode-arcade-board"
                            data-boards={(this.state.arcadeBoards || []).length}
                            onChange={e => this.setState({arcadeBoard: e.target.value})}>
                            <option value="">{this.L.mcBoardPick}</option>
                            {(this.state.arcadeBoards || []).filter(b => !b.card).map(b => (
                                <option key={arcadeBoardKey(b)} value={arcadeBoardKey(b)}>{b.name}</option>
                            ))}
                            <optgroup label={this.L.mcBoardByChip}>
                                {(this.state.arcadeBoards || []).filter(b => b.card).map(b => (
                                    <option key={arcadeBoardKey(b)} value={arcadeBoardKey(b)}>{`${b.name} (${b.chip})`}</option>
                                ))}
                            </optgroup>
                        </select>
                    ) : null}
                    {(this._makeCodeProject && MAKECODE_FIRMWARE[this._makeCodeProject.target]) ||
                        (!this._makeCodeProject && ['microbit', 'calliopemini'].includes(this.currentDevice())) ? (
                            <button type="button" onClick={() => this.downloadMakeCodeFirmware()} data-overflow-action style={item}
                                title={this.L.mcFirmwareTitle} disabled={this.state.busy}
                                data-testid="bw-makecode-firmware">{this.L.mcFirmware}</button>
                        ) : null}
                    </>}
                    {arcade && <>
                    <button type="button" onClick={() => this.runAsArcade()} data-overflow-action style={item}
                        title={this.L.arcRunTitle} disabled={this.state.busy}
                        data-testid="bw-makecode-arcade-run"><Icon name="run" />{this.L.arcRun.replace(/^▶\s*/, '')}</button>
                    <button type="button" onClick={() => this.exportArcade()} data-overflow-action style={item}
                        title={this.L.arcExportTitle} disabled={this.state.busy}
                        data-testid="bw-makecode-arcade-export"><Icon name="save" />{this.L.arcExport.replace(/^⬆\s*/, '')}</button>
                    </>}
                    {stage && <>
                    <button type="button" onClick={() => this.exportPlayableGame('web')} data-overflow-action style={item}
                        title={this.L.gameWebTitle} disabled={this.state.busy}
                        data-testid="bw-game-export-web"><Icon name="save" />{this.L.gameWeb.replace(/^⬆\s*/, '')}</button>
                    <button type="button" onClick={() => this.exportPlayableGame('pygame')} data-overflow-action style={item}
                        title={this.L.gamePyTitle} disabled={this.state.busy}
                        data-testid="bw-game-export-pygame"><Icon name="save" />{this.L.gamePy.replace(/^⬆\s*/, '')}</button>
                    </>}
                    </div>}
                    {stage && <div data-code-menu-group role="group" aria-label={this.L.reference}>
                    <button type="button" onClick={() => this.setState(s => ({showArt: !s.showArt}))}
                        data-overflow-action style={item} title={this.L.customArtTitle}>
                        <Icon name="view-fit" />{this.L.customArt}{this.state.uploads.length ? ` (${this.state.uploads.length})` : ''}
                    </button>
                    </div>}
                </>}
            </Popup>
        );
    }

    codeProfileEnvironment () {
        const remoteToolchains = remoteToolchainsAllowed();
        return {remoteToolchains, remoteImages: remoteMachineImagesAllowed(),
            riscvHosted: remoteToolchains && Boolean(RISCV_CC_ENDPOINT),
            usbAvailable: Boolean(navigator.serial || window.__TAURI__?.core)};
    }

    renderMatrixPanel () {
        const german = pickLocale(this.props.locale) === 'de';
        const current = this.activeCodeMachine();
        const machineFilter = this.state.matrixMachineFilter ?? (current || 'stage');
        const languageFilter = this.state.matrixLanguageFilter === ACK_BASIC_PROFILE ?
            'basic' : this.state.matrixLanguageFilter || '';
        const options = this.codeProfileEnvironment();
        const machines = codeProfileMatrixMachines(options);
        const visibleMachines = machines.filter(machine => !machineFilter || (machine.id || 'stage') === machineFilter);
        const matrixLanguages = codeProfileLanguages.filter(language => language.id !== ACK_BASIC_PROFILE);
        const languages = matrixLanguages.filter(language => !languageFilter || language.id === languageFilter);
        const cellStyle = {padding: '5px 8px', border: '1px solid #bfdbfe', textAlign: 'left'};
        const kinds = german ?
            {browser: 'In der App', simulator: 'Simulator', hardware: 'Gerät', export: 'Export',
                conversion: 'Konvertierung', build: 'Build', guest: 'Maschinenbibliothek', artifact: 'Programmdatei'} :
            {browser: 'In app', simulator: 'Simulator', hardware: 'Physical device', export: 'Export',
                conversion: 'Conversion', build: 'Build only', guest: 'Machine library', artifact: 'Application file'};
        return (
            <section data-testid="bw-matrix-panel" aria-label={this.L.matrixHeading}
                style={{padding: 8, background: '#eff6ff', border: '1px solid #bfdbfe', overflow: 'auto',
                    maxHeight: '45vh', flexShrink: 0}}>
                <div style={{display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginBottom: 6}}>
                    <strong>{this.L.matrixHeading}</strong>
                    <label>{german ? 'Maschine' : 'Machine'}{' '}
                        <select data-testid="bw-matrix-machine-filter" value={machineFilter}
                            onChange={event => this.setState({matrixMachineFilter: event.target.value})}>
                            <option value="">{german ? 'Alle Maschinen' : 'All machines'}</option>
                            {machines.map(machine => <option key={machine.id || 'stage'} value={machine.id || 'stage'}>
                                {machine.id ? machine.label : this.L.noChips}
                            </option>)}
                        </select>
                    </label>
                    <label>{german ? 'Sprache' : 'Language'}{' '}
                        <select data-testid="bw-matrix-language-filter" value={languageFilter}
                            onChange={event => this.setState({matrixLanguageFilter: event.target.value})}>
                            <option value="">{german ? 'Alle Sprachen' : 'All languages'}</option>
                            {matrixLanguages.map(language =>
                                <option key={language.id} value={language.id}>{language.label}</option>)}
                        </select>
                    </label>
                </div>
                <table style={{borderCollapse: 'collapse', width: '100%'}}>
                    <thead><tr>
                        {(german ? ['Maschine', 'Sprache', 'Profile'] : ['Machine', 'Language', 'Profiles'])
                            .map(label => <th key={label} scope="col" style={cellStyle}>{label}</th>)}
                    </tr></thead>
                    <tbody>
                        {visibleMachines.flatMap(machine => languages.map(language => {
                            const routes = codeLanguageRoutes(language.id, machine.id, options);
                            const id = `${language.id}-${machine.id || 'stage'}`;
                            return <tr key={id} data-testid={`bw-matrix-cell-${id}`}>
                                <td style={cellStyle}>{machine.id ? machine.label : this.L.noChips}</td>
                                <th scope="row" style={cellStyle}>{language.label}</th>
                                <td style={cellStyle}>
                                    {routes.length ? routes.map(route =>
                                        <div key={route.id} data-profile-id={route.id} data-profile-kind={route.kind}
                                            data-profile-available={route.available !== false} data-profile-runnable={route.runnable !== false}>
                                            {route.label} · {kinds[route.kind]}
                                            {route.available === false && (german ? ' · Nicht verfügbar' : ' · Unavailable')}
                                            {route.available === false && route.requirement && ` · ${route.requirement}`}
                                        </div>) : '–'}
                                </td>
                            </tr>;
                        }))}
                    </tbody>
                </table>
            </section>
        );
    }

    render () {
        const showBasicVdu = this.state.lang === 'basic' && this.state.basicIsBbc &&
            this.standaloneBasicProfile()?.id !== 'crispbasic-sdl' &&
            /[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(this.state.basicRawOutput || '');
        const codeInput = this.state.codeInput;
        const academyReadOnly = this.academyOwnsDocument() && this.academyContext()?.activity.kind !== 'code';
        const academyPredictionPending = this.academyOwnsDocument() &&
            this.academyContext()?.activity.kind === 'prediction' && !this.state.academy.result;
        // The selected .tab-panel is display:flex (row); like .blocks-wrapper we must
        // flex-grow to fill the column width, else we shrink to content (~660px) and
        // leave a big gap before the stage.
        // overflow:hidden so the Code tab container does NOT scroll — CM6's own
        // .cm-scroller handles scrolling inside the editor. minHeight:0 prevents
        // the flex min-height:auto trap that makes tall content overflow.
        const wrap = {height: '100%', flex: '1 1 auto', minWidth: 0, minHeight: 0, boxSizing: 'border-box', padding: 16, overflow: 'hidden',
            display: 'flex', flexDirection: 'column', font: '14px/1.5 sans-serif', color: '#575e75'};
        const btn = {padding: '10px 18px', borderRadius: 8, border: 'none', color: '#fff', cursor: 'pointer',
            fontWeight: 600, background: 'linear-gradient(135deg,#4c97ff,#4280d7)'};
        const actionBtn = {...btn, padding: '5px 9px', fontSize: 12, whiteSpace: 'nowrap', flexShrink: 0};
        const sel = {padding: '6px 10px', borderRadius: 6, border: '1px solid #cbd5e1', font: 'inherit'};
        const max = this.state.maximized;
        const compactCode = max || this.state.compactChrome;
        const codeDevice = this.codeDevice();
        const cowgolTarget = this.state.lang === 'cowgol' && cowgolTargetForDevice(codeDevice);
        const cowgolNative = cowgolCompilerAvailable(cowgolTarget);
        const compilerBusy = this.state.busy || this.state.running;
        const compilerActionDisabled = compilerBusy || !this.activeCode().trim();
        const usesMacDevicePicker = typeof window !== 'undefined' && window.__TAURI__ && /^Mac/.test(navigator.platform);
        const ownedConsoleSource = Boolean(codeDocumentConversionRefusal(
            this.state.codeDocument, this.state.lang, this.activeCode()));
        const csel = {...sel, padding: '4px 8px', fontSize: 12}; // compact select
        const languageTabStyle = active => ({
            padding: this.state.cardiacActive ? '5px 6px' : '6px 10px', border: '1px solid #cbd5e1', borderBottomColor: active ? '#fff' : '#cbd5e1',
            borderRadius: '8px 8px 0 0', cursor: 'pointer', fontWeight: active ? 700 : 500, fontSize: 13,
            background: active ? '#fff' : '#eef2f7', color: active ? '#1e293b' : '#64748b',
            position: 'relative', top: active ? 0 : 1, whiteSpace: 'nowrap'
        });
        const spikeCode = /\b(?:spike(?:prime)?|PrimeHub|InventorHub)\b/i.test(this.activeCode());
        const showSpikeAction = isSpikeExtensionLoaded(this.props.vm) || spikeCode;
        // The device this tab is writing for: the MakeCode project's target, else the DEVICE header.
        const guestAsm = this.state.libraryProgram?.language === 'asm';
        const dojs = this.state.libraryProgram?.interpreter === 'dojs';
        const tpasm = this.state.libraryProgram?.assembler === 'tpasm';
        const cpm65Asm = this.state.libraryProgram?.compilerTarget === 'kim1-cpm65';
        const guestAsmLabel = cpm65Asm ? kim1T(this.props.locale, 'cpmAssemble') :
            tpasm ? this.L.tpasmAssemble : this.L.tinyasmAssemble;
        const guestAsmHint = cpm65Asm ? kim1T(this.props.locale, 'cpmAssembleHint') :
            tpasm ? this.L.tpasmRunHint : this.L.tinyasmRunHint;
        const guestBasic = this.state.libraryProgram?.basicProfile;
        const toolbarDevice = (this._makeCodeProject && this._makeCodeProject.target) || this.currentDevice();
        const applies = id => toolbarActionApplies(id, {device: toolbarDevice,
            evidence: id === 'spike-arena' ? snapshotSpikePorts(this.props.vm?.runtime).connected : showSpikeAction});
        const showPythonRunTargets = this.state.lang === 'python' && this.activeCode().trim() &&
            window.__TAURI_INTERNALS__ && applies('spike-nuttx');
        const german = pickLocale(this.props.locale) === 'de';
        const picoBasicMachine = this.selectedPicoBasicMachine();
        const selectedMachine = picoBasicMachine ? 'pico-basic-machine' : this.activeTrainer() || this.state.libraryTarget;
        const machineLabel = (picoBasicMachine && (picoBasicMachine.title || 'Pico BASIC')) || {'kosmos-cp1': 'Kosmos CP1', cardiac: 'CARDIAC', kim1: 'KIM-1',
            microtronic: 'Microtronic', i80386: '80386', rcx: 'LEGO RCX'}[selectedMachine] ||
            DEVICE_BY_ID[codeDevice]?.label || codeProfileMachines.find(item => item.id === codeDevice)?.label || this.L.noChips;
        const renderDeviceSelect = menu => (
                        <div data-code-machine-select={menu || undefined} style={menu ? undefined : {display: 'inline-flex', flexShrink: 0}}>
                        {menu && <Icon name="chip" />}
                        {usesMacDevicePicker ? <button type="button" aria-haspopup="dialog"
                            aria-label={this.L.deviceTitle} title={this.L.deviceTitle}
                            data-testid={menu ? 'bw-device-picker-trigger-menu' : 'bw-device-picker-trigger'}
                            style={{...csel, alignSelf: 'center', cursor: 'pointer', whiteSpace: 'nowrap',
                                minWidth: 0, flexShrink: menu ? 1 : 0, overflow: 'hidden', textOverflow: 'ellipsis'}}
                            onClick={() => this.setState({actionsOpen: false}, () => {
                                const dialog = this.macDeviceDialog;
                                if (dialog && !dialog.open) {
                                    dialog.showModal();
                                    dialog.querySelector('[aria-checked="true"]')?.focus();
                                }
                            })}>
                            {machineLabel} ▾
                        </button> : (
                        <select value={selectedMachine || codeDevice || ''} onChange={e => this.chooseEditorMachine(e.target.value)}
                            style={{...csel, alignSelf: 'center', maxWidth: '100%', minWidth: 0, whiteSpace: 'nowrap',
                                flexShrink: menu ? 1 : 0}} title={this.L.deviceTitle}
                            data-testid={menu ? "bw-device-select-menu" : "bw-device-select"}>
                            <option value="" disabled={Boolean(codeDevice) && !this.state.machineModeOverride &&
                                !this.machinePermitsEditorMode('')}>{this.L.noChips}</option>
                            {selectedMachine && !['kosmos-cp1', 'cardiac'].includes(selectedMachine) &&
                                <option value={selectedMachine} disabled>{machineLabel}</option>}
                            <optgroup label="Intel 8049">
                                <option value="kosmos-cp1" data-machine-launch=""
                                    disabled={!this.state.machineModeOverride && !this.machinePermitsEditorMode('kosmos-cp1')}>
                                    Kosmos CP1
                                </option>
                            </optgroup>
                            <option value="cardiac" data-machine-launch="">CARDIAC</option>
                            <option value={M68K_SERIAL_MACHINE} data-machine-launch="">{M68K_SERIAL_LABEL}</option>
                            {DEVICE_GROUPS.map(g => (
                                <optgroup key={g.label} label={g.label}>
                                    {g.devices.map(d => <option key={d.id} value={d.id}
                                        disabled={d.id !== codeDevice && !this.state.machineModeOverride &&
                                            !this.machinePermitsEditorMode(d.id)}>{d.label}</option>)}
                                </optgroup>
                            ))}
                            {/* Opens the machine library (gui.jsx renders it); not a device. */}
                            <option value="__all_machines__" data-machine-launch="">
                                {this.state.machineModeOverride ?
                                    (german ? 'Nur kompatible Maschinen' : 'Only compatible machines') :
                                    (german ? 'Andere Maschinen zulassen' : 'Allow other machines')}
                            </option>
                            <option value="__manage__" data-machine-launch="">{'Manage machines…'}</option>
                        </select>)}
                        </div>
        );
        const retroTarget = retroCodeTarget(codeDevice, Boolean(RISCV_CC_ENDPOINT) && remoteToolchainsAllowed());
        const basicInBrowser = this.state.lang === 'basic' && this.usesCrispBasicInterpreter();
        const basicRunProfile = this.state.lang === 'basic' ? this.selectedBasicProfile() : null;
        const openSeBasic = basicRunProfile?.openSe;
        const openSeBasicReady = openSeBasic && remoteMachineImagesAllowed() && remoteToolchainsAllowed();
        const basicRunDisabled = (openSeBasic && !openSeBasicReady) || compilerActionDisabled || this.state.basicResetting ||
            this.state.basicGenerationFailed || this.basicGenerationPlaceholder(this.state.buffers.basic);
        const basicSourceLabel = crispBasicSourceTargets.find(target => target.id === basicRunProfile?.sourceTarget)?.label ?? null;
        const picoBasicHardware = this.state.lang === 'basic' && this.selectedBasicProfile()?.media
            ? this.selectedBasicProfile() : null;
        const is8086Pseudocode = this.state.lang === 'pseudocode' && asmTargetForDevice(this.currentDevice()) === 'i8086';
        const pascalDocument = this.state.lang === 'pascal' && this.state.codeDocument;
        const gPascal = pascalDocument?.pascal?.engine === 'gpascal';
        const pascalP5 = pascalDocument?.pascal?.engine === 'pascal-p5';
        const showAckProfiles = !gPascal && !pascalP5;
        const pascalRefusal = pascalDocument && pascalRouteRefusal(pascalDocument, codeDevice, undefined, this.state.pascalC89Available);
        const actionChoice = (stateKey, options) => {
            if (pascalRefusal && stateKey.startsWith('run:pascal:')) return {
                id: pascalRunProfile(pascalDocument, codeDevice) || '', label: pascalRefusal, disabled: true
            };
            return selectCodeAction(options, this.codeActionPreference(stateKey));
        };
        const renderSplitAction = (stateKey, id, symbol, label, options) => {
            const choice = actionChoice(stateKey, options);
            if (!choice) return null;
            return <span data-code-split-action style={{position: 'relative', display: 'inline-flex', flexShrink: 0}}>
                <button type="button" style={{...actionBtn, borderRadius: '6px 0 0 6px'}} disabled={choice.disabled}
                    data-testid={choice.testId || id} onClick={event => {
                        recordDiagnostic('code', id === 'bw-code-primary-run' ? 'run clicked' : 'download clicked',
                            {action: choice.id, language: this.state.lang, machine: codeDevice || 'scratch-stage'});
                        return choice.action(event);
                    }} aria-label={choice.label} title={choice.label}>{symbol}</button>
                <span aria-hidden="true" style={{...actionBtn, borderRadius: '0 6px 6px 0', paddingInline: 6}}>▾</span>
                <select title={label} aria-label={label} data-testid={`${id}-options`} value={choice.id}
                    onChange={event => this.setCodeActionPreference(stateKey, event.target.value)}
                    style={{position: 'absolute', insetBlock: 0, insetInlineEnd: 0, width: 24, opacity: 0, cursor: 'pointer'}}>
                    {options.map(option => <option key={option.id} value={option.id}
                        disabled={option.disabled && !option.selectableWhileDisabled}>{option.label}</option>)}
                </select>
            </span>;
        };
        const showDriverOptions = ['python', 'javascript'].includes(this.state.lang) &&
            !(this.state.lang === 'javascript' && this.state.jsExecution === OWNED_CONSOLE_EXECUTION) && Boolean(codeDevice) &&
            /_[a-z]+\.|Driver/.test(this.activeCode());
        const directC = this.state.lang === 'c' && !this.state.libraryProgram && this.directCExecutionTarget();
        const profileEnvironment = this.codeProfileEnvironment();
        const compiledBasicC = this.state.lang === 'c' && compiledBasicTarget(this.activeCode());
        const basicEmTarget = crispBasicEmTargets.includes(compiledBasicC) ? compiledBasicC : null;
        const flashDevice = this.state.lang === 'c' ? codeDevice : this.currentDevice();
        const canFlashC = this.state.lang === 'c' && (compiledBasicC ?
            (compiledBasicC === 'arduino-uno' && crispBasicAvrAvailable(flashDevice)) ||
                (compiledBasicC === flashDevice && directC?.kind === 'emulator') :
            remoteToolchainsAllowed() || directC?.kind === 'emulator');
        const cProfiles = this.state.lang === 'c' && !this.state.libraryProgram?.rebuild
            ? codeLanguageRoutes('c', codeDevice, profileEnvironment)
                .filter(profile => !basicEmTarget || profile.id === `ack:${basicEmTarget}`) : [];
        const ackCodeRoutes = (codeDevice ? ackAvailableRoutes(this.state.lang, codeDevice) : ackInAppRoutes(this.state.lang))
            .filter(route => !basicEmTarget || route.platform === basicEmTarget);
        const hasCProfile = id => cProfiles.some(profile => profile.id === id && profile.available !== false);
        const asmProfiles = this.state.lang === 'asm' ? codeLanguageRoutes('asm', this._asmDevice(), profileEnvironment) : [];
        const asmBuildOnly = asmProfiles.some(profile => profile.kind === 'build');
        const asmCanRun = guestAsm || asmProfiles.some(profile => profile.kind === 'simulator') ||
            Boolean(blinkFamily(this.state.buffers.asm || ''));
        const pythonProfiles = this.pythonProfiles();
        const otherPythonProfiles = pythonProfiles.length ? this.otherPythonProfiles() : [];
        const pythonProfile = selectedPythonCodeProfile(pythonProfiles, this.state.pythonRunProfile);
        const pythonProfileLabel = pythonProfile?.[german ? 'de' : 'en'];
        const renderDriverOptions = () => (
            <>
                <label title={this.L.driverTitle}>
                    {german ? 'Hardwaretreiber' : 'Hardware driver'}
                    <select value={this.state.driverMode} disabled={this.state.busy}
                        onChange={e => this.setGenOpt({driverMode: e.target.value})}>
                        <option value="shim">{this.L.driverShim}</option>
                        <option value="remote">{this.L.driverRemote}</option>
                        <option value="ondevice">{this.L.driverOnbrick}</option>
                        <option value="simulator">{this.L.driverSim}</option>
                    </select>
                </label>
                <label title={this.L.asyncTitle}>
                    <input type="checkbox" checked={this.state.asyncMode} disabled={this.state.busy}
                        onChange={e => this.setGenOpt({asyncMode: e.target.checked})} />
                    {this.L.asyncLabel}
                </label>
                <label title={this.L.eventsTitle}>
                    <input type="checkbox" checked={this.state.eventsMode} disabled={this.state.busy}
                        onChange={e => this.setGenOpt({eventsMode: e.target.checked})} />
                    {this.L.eventsLabel}
                </label>
            </>
        );
        const toBlocks = this.supportsBlockConversion('to');
        const fromBlocks = this.supportsBlockConversion('from');
        const renderCodeControls = menu => (
            <React.Fragment>
                    {menu && this.compiledWasmDisplay() && <button type="button" data-overflow-action
                        disabled={this.state.busy} onClick={this.pickCompiledWasmApplication}
                        data-testid="bw-open-compiled-wasm-menu">
                        {pickLocale(this.props.locale) === 'de' ? 'Kompilierte Wasm-Datei öffnen…' : 'Open compiled Wasm…'}
                    </button>}
                    <div data-testid={menu ? undefined : "bw-code-action-row"} style={{display: 'inline-flex', alignSelf: 'center',
                        alignItems: 'center', gap: 6, flexWrap: 'nowrap', flexShrink: 0}}>
                        {toBlocks && <button onClick={this.compile}
                            aria-label={this.L.toBlocks}
                            disabled={!this.canCompileToBlocks()}
                            title={this.L.toBlocksTitle(LANG_LABEL[this.state.lang])}
                            style={actionBtn}>
                            {menu ? <><Icon name="to-blocks" />{this.L.toBlocks.replace('⇦ ', '')}</> : <span aria-hidden="true">⇦ ▣</span>}
                        </button>}
                        {fromBlocks && <button onClick={this.fromBlocks} disabled={this.state.busy}
                            aria-label={this.L.fromBlocks}
                            title={this.L.fromBlocksTitle}
                            style={{...actionBtn, background: 'linear-gradient(135deg,#a55b80,#8e4a6c)'}}>
                            {menu ? <><Icon name="from-blocks" />{this.L.fromBlocks.replace(' ⇨', '')}</> : <span aria-hidden="true">▣ ⇨</span>}
                        </button>}
                        {menu && picoBasicHardware && <React.Fragment>
                            <button data-code-action="download" type="button" data-testid="bw-pico-basic-download"
                                disabled={this.state.busy} onClick={() => this.downloadPicoBasicFirmware(picoBasicHardware)}>
                                {this.picoBasicHardwareText('download')}
                            </button>
                            {(navigator.serial || window.__TAURI__?.core) && <button type="button"
                                data-testid="bw-pico-basic-hardware-send" disabled={this.state.busy || !this.activeCode().trim()}
                                onClick={() => {
                                    this.setState({actionsOpen: false});
                                    this.sendPicoBasicToHardware(picoBasicHardware);
                                }}>
                                {this.picoBasicHardwareText('send')}
                            </button>}
                            {this.state.picoBasicConnected && <button type="button" data-testid="bw-pico-basic-disconnect"
                                onClick={() => this.closePicoBasicHardware()}>{this.picoBasicHardwareText('disconnect')}</button>}
                        </React.Fragment>}
                        {this.currentDevice() === 'pico' && !picoBasicHardware &&
                            !['basic', 'c'].includes(this.state.lang) && !pythonProfile ? (
                            <button data-code-action="run" data-code-explicit-run onClick={() => this.deployToPico()} disabled={this.state.busy}
                                data-testid={menu ? "bw-deploy-pico-menu" : "bw-deploy-pico"}
                                title={this.L.deployPicoTitle}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#2f9e44,#237a34)'}}>
                                {this.L.deployPico}
                            </button>
                        ) : null}
                        {this.state.lang === 'pseudocode' && applies('spike-usb') ? (
                            <span style={{display: 'inline-flex', gap: 5, alignItems: 'center', flexWrap: 'nowrap'}}>
                                <select value={this.state.spikeUsbRoute} disabled={this.state.busy}
                                    aria-label={this.L.spikeUsbRouteLabel} data-testid={menu ? "bw-spike-usb-route-menu" : "bw-spike-usb-route"}
                                    onChange={e => this.setState({spikeUsbRoute: e.target.value})}
                                    style={{...csel, maxWidth: 180}}>
                                    <option value="direct">{this.L.spikeUsbDirect}</option>
                                    <option value="bridge">{this.L.spikeUsbBridge}</option>
                                </select>
                                {this.state.spikeUsbRoute === 'bridge' ? (
                                    <React.Fragment>
                                        <input type="url" placeholder={this.L.spikeUsbUrl}
                                            aria-label={this.L.spikeUsbUrl} value={this.state.spikeUsbBridgeUrl}
                                            onChange={e => this.setState({spikeUsbBridgeUrl: e.target.value})}
                                            style={{...csel, width: 135}} />
                                        <input type="password" placeholder={this.L.spikeUsbToken}
                                            aria-label={this.L.spikeUsbToken} value={this.state.spikeUsbBridgeToken}
                                            onChange={e => this.setState({spikeUsbBridgeToken: e.target.value})}
                                            style={{...csel, width: 95}} />
                                    </React.Fragment>
                                ) : null}
                                <button onClick={() => this.runSpikeUsb(true)} disabled={this.state.busy}
                                    title={this.L.probeSpikeUsbTitle}
                                    data-testid={menu ? "bw-probe-spike-usb-menu" : "bw-probe-spike-usb"} style={actionBtn}>
                                    {this.L.probeSpikeUsb}
                                </button>
                                <button data-code-action="run" data-code-explicit-run onClick={() => this.runSpikeUsb(false)} disabled={this.state.busy || !(this.state.buffers.pseudocode || '').trim()}
                                    data-testid={menu ? "bw-run-spike-usb-menu" : "bw-run-spike-usb"} style={{...actionBtn, background: '#d97706', color: '#fff'}}>
                                    {this.L.runSpikeUsb}
                                </button>
                            </span>
                        ) : null}
                        {/* Flash to a real board for every family that has a serial
                            bootloader (STC ISP, AVR STK500v1, STM32 AN3155); the
                            method downloads the image + names the programmer for
                            the rest. Pico keeps its own MicroPython button above. */}
                        {flashDevice !== 'pico' && (this.state.lang === 'pseudocode' || canFlashC) &&
                            this.flashFamily(flashDevice) !== null ? (
                            <button onClick={this.flashToBoard} disabled={this.state.busy}
                                data-testid={menu ? "bw-flash-board-menu" : "bw-flash-board"}
                                title={this.L.flashBoardTitle}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#c9761b,#a35d12)'}}>
                                {this.L.flashBoard}
                            </button>
                        ) : null}
                        {is8086Pseudocode && <>
                            <button data-code-action="run" type="button" onClick={this.runPseudocodeOn8086} disabled={this.state.busy}
                                data-testid="bw-run-8086-menu" title={this.L.run8086Title}>{this.L.run8086}</button>
                            <button data-code-action="download" type="button" onClick={() => this.exportI8086('com')} disabled={this.state.busy}
                                data-testid="bw-export-8086-com-menu" title={this.L.export8086ComTitle}>{this.L.export8086Com}</button>
                            <button data-code-action="download" type="button" onClick={() => this.exportI8086('img')} disabled={this.state.busy}
                                data-testid="bw-export-8086-img-menu" title={this.L.export8086ImgTitle}>{this.L.export8086Img}</button>
                        </>}
                        {directC && <button data-code-action="run" type="button" data-testid="bw-run-direct-c-menu"
                            disabled={this.state.busy || this.state.running || !this.activeCode().trim()}
                            onClick={() => this.runDirectC()} style={actionBtn}>
                            {directC.kind === 'stage' ? (german ? 'C über Blöcke · Scratch-Bühne' : 'C via Blocks · Scratch stage') :
                                        (german ? `Auf ${directC.label} ausführen` : `Run on ${directC.label}`)}
                        </button>}
                        {menu && this.state.lang === 'c' && codeDevice === 'pico' && remoteToolchainsAllowed() &&
                            <button data-code-action="download" type="button" data-testid="bw-c-pico-uf2-menu"
                                disabled={this.state.busy || !this.activeCode().trim()} onClick={this.deployPicoUf2} style={actionBtn}>
                                {german ? 'Pico-Firmware (.uf2) herunterladen' : 'Download Pico firmware (.uf2)'}
                            </button>}
                        {/* The C tab's ▶, and it is the same shape as the one
                            above: build for the selected device and start it. It
                            appears only where a LOCAL C route exists, because the
                            hosted compiler has no 8086 back end — so this button
                            can never be the thing that posts a program. */}
                        {hasCProfile('smallerc') ? (
                                <button data-code-action="run" onClick={this.runCOn8086} disabled={this.state.busy}
                                    data-testid={menu ? "bw-run-c-8086-menu" : "bw-run-c-8086"}
                                    title={this.L.runC8086Title}
                                    style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}>
                                    {this.L.runC8086}
                                </button>
                            ) : null}
                        {/* The RISC-V C ▶ and its route chooser. The user picks where
                            C compiles: in the BROWSER (shecc.wasm — a C subset, no
                            server) or on the SERVER (the hosted service — full C via
                            native gcc + picolibc). Both boot through the same riscv
                            image path; only the compiler differs. */}
                        {hasCProfile('shecc') ? (
                                <span style={{display: 'inline-flex', alignItems: 'center', gap: 8}}>
                                    <button data-code-action="run" onClick={() => this.runCOnRiscv()} disabled={this.state.busy}
                                        data-testid={menu ? "bw-run-c-riscv-menu" : "bw-run-c-riscv"}
                                        title={this.L.runCRiscvTitle}
                                        style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}>
                                        {this.L.runCRiscv}
                                    </button>
                                    {/* Smart hint: the browser subset rejected this program;
                                        offer the full compiler on the server in one click. */}
                                    {this.state.riscvCanRetryServer ? (
                                        <button data-code-action="run" onClick={() => this.runCOnRiscv('server')} disabled={this.state.busy}
                                            data-testid={menu ? "bw-run-c-riscv-server-menu" : "bw-run-c-riscv-server"}
                                            title={this.L.runCRiscvTryServerTitle}
                                            style={{...actionBtn, background: 'linear-gradient(135deg,#f08c00,#e67700)'}}>
                                            {this.L.runCRiscvTryServer}
                                        </button>
                                    ) : null}
                                </span>
                            ) : null}
                        {/* The AVR boards' C tab ▶: the buffer compiled AS A SKETCH —
                            real Arduino C++ (Serial, String, classes, the core's
                            libraries) on the hosted `arduino` route — and booted on
                            the board's own engine through the debug panel's firmware
                            path. Gated by the route's own device table, so the button
                            and the compile cannot disagree about which boards it
                            serves. */}
                        {hasCProfile('arduino') ? (
                                <span style={{display: 'inline-flex', alignItems: 'center', gap: 8}}>
                                    {(!compiledBasicTarget(this.state.buffers.c) || crispBasicAvrAvailable(codeDevice)) &&
                                    <button data-code-action="run" onClick={this.runSketchOnAvr} disabled={this.state.busy}
                                        data-testid={menu ? "bw-run-arduino-sketch-menu" : "bw-run-arduino-sketch"}
                                        title={this.L.runSketchTitle}
                                        style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}>
                                        {compiledBasicTarget(this.state.buffers.c) ? this.L.basicC99Emulate : this.L.runSketch}
                                    </button>}
                                </span>
                            ) : null}
                        {!this.state.libraryProgram && (hasCProfile('sdcc-z80') || hasCProfile(SPECTRUM_C_PROFILE)) ? (
                                <button data-code-action="run" onClick={this.runCOnZ80} disabled={this.state.busy}
                                    data-testid={hasCProfile(SPECTRUM_C_PROFILE) ?
                                        (menu ? "bw-run-c-spectrum-menu" : "bw-run-c-spectrum") :
                                        (menu ? "bw-run-c-z80-menu" : "bw-run-c-z80")}
                                    title={hasCProfile(SPECTRUM_C_PROFILE) ? this.L.runCSpectrumTitle : this.L.runCZ80Title}
                                    style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}>
                                    {hasCProfile(SPECTRUM_C_PROFILE) ? this.L.runCSpectrum : this.L.runCZ80}
                                </button>
                            ) : null}
                        {flashDevice === 'stm32f030' && (this.state.lang === 'pseudocode' || canFlashC) ? (
                            <button onClick={this.flashStm32ViaSwd} disabled={this.state.busy}
                                data-testid={menu ? "bw-flash-swd-menu" : "bw-flash-swd"}
                                title={this.L.flashSwdTitle}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#1b7fc9,#125fa3)'}}>
                                {this.L.flashSwd}
                            </button>
                        ) : null}
                        {(pythonProfile || this.state.lang === 'javascript') && this.activeCode().trim() ? (
                            <button data-code-action="run" data-code-explicit-run={pythonProfile?.id === 'pico-usb'} onClick={this.run}
                                disabled={this.state.running || academyPredictionPending || ((pythonProfile || dojs) && this.state.busy)}
                                data-testid={menu ? "bw-code-run-menu" : "bw-code-run"}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}>
                                ▶ {this.L.run} {pythonProfile ? `Python · ${pythonProfileLabel}` : dojs ? 'DOjS' : 'JavaScript'}
                            </button>
                        ) : null}
                        {this.props.vm?.runtime?.circuitBoard && !basicRunProfile?.circuitHost &&
                            basicRunProfile?.id !== CRISPBASIC_CPM_PROFILE &&
                            ['basic', ACK_BASIC_PROFILE, 'pascal', 'logo', 'cowgol'].includes(this.state.lang) &&
                            this.activeCode().trim() ? (
                                <button data-code-action="run" data-code-explicit-run type="button"
                                    onClick={() => this.runCrispLibCircuit()} disabled={this.state.busy || this.state.running}
                                    data-testid={menu ? "bw-crisplib-circuit-run-menu" : "bw-crisplib-circuit-run"}
                                    style={actionBtn}>
                                    ▶ {german ? 'In der Schaltung ausführen' : 'Run in Circuit'}
                                </button>
                            ) : null}
                        {this.state.codeSessionRunning || this._retroBasicRun || this._libraryBuild?.stopOnCodeStop ||
                            this._basicCompileRequest?.runOnBoard ? (
                            <button data-code-action="stop" type="button" onClick={this._onExplicitStopCodeRun}
                                data-testid={menu ? "bw-code-stop-menu" : "bw-code-stop"} style={actionBtn}>
                                ■ {this.L.stop}
                            </button>
                        ) : null}
    
                        <React.Fragment>
                            {applies('spike-arena') ? (
                                <button onClick={() => this.openSpikeArena()} title={this.L.openSpikeArenaTitle}
                                    style={{...actionBtn, background: 'linear-gradient(135deg,#e8590c,#c2410c)'}}
                                    data-testid={menu ? "bw-open-spike-arena-menu" : "bw-open-spike-arena"}>
                                    {this.L.openSpikeArena}
                                </button>
                            ) : null}
                            {menu && showPythonRunTargets && (
                                <details data-testid="bw-python-run-on">
                                    <summary data-overflow-action>
                                        <span aria-hidden="true">▶</span>{german ? 'Ausführen auf' : 'Run on'}
                                        <Icon name="chevronRight" size={12} />
                                    </summary>
                                    <div>
                                        <button data-code-action="run" type="button" onClick={() => this.runOnNuttxPython()} disabled={this.state.busy}
                                            data-testid="bw-spike-nuttx-python-run-menu"
                                            title={german ? 'Python in der NuttX-Firmware ausführen' : 'Run Python in the NuttX firmware'}>
                                            NuttX
                                        </button>
                                        <button data-code-action="run" type="button" onClick={() => this.runOnMicroPythonImage()} disabled={this.state.busy}
                                            data-testid="bw-spike-micropython-run-menu"
                                            title={german ? 'Lokales MicroPython-Image in Renode ausführen' : 'Run with a local MicroPython image in Renode'}>
                                            {german ? 'MicroPython-Image…' : 'MicroPython image…'}
                                        </button>
                                    </div>
                                </details>
                            )}
                            {applies('spike-firmware') && window.__TAURI_INTERNALS__ && ((this.state.lang === 'pseudocode' && this.currentDevice() === 'spike') || (this.state.lang === 'python' && isSpike3Program(this.activeCode()))) ? <button data-code-action="run" type="button" onClick={() => this.runOnSpikeFirmware()}
                                disabled={this.state.busy} style={actionBtn} data-testid={menu ? "bw-spike-firmware-run-menu" : "bw-spike-firmware-run"}
                                title={this.L.spikeFirmwareRunTitle}>
                                ▶ Firmware
                            </button> : null}
                        </React.Fragment>
                        {this.state.lang === 'python' && isSpike3Program(this.activeCode()) ? (
                            <button data-code-action="run" onClick={() => this.runOnSpike3()} title={this.L.runOnSpike3Title} disabled={this.state.busy}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#f59e0b,#d97706)'}}
                                data-testid={menu ? "bw-spike3-run-menu" : "bw-spike3-run"}>
                                {this.L.runOnSpike3}
                            </button>
                        ) : null}
                        {(this.state.spike3Running || this._spikeCodeRun?.pending) ? (
                            <button data-code-action="stop" onClick={() => this.stopSpike3()} data-testid={menu ? "bw-spike3-stop-menu" : "bw-spike3-stop"}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#fa5252,#e03131)'}}>
                                {this.L.spike3Stop}
                            </button>
                        ) : null}
                        {this.state.picoSimRunning ? (
                            <button data-code-action="stop" onClick={() => this.stopPicoSim()} data-testid={menu ? "bw-pico-sim-stop-menu" : "bw-pico-sim-stop"}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#fa5252,#e03131)'}}>
                                ■ {this.L.stop}
                            </button>
                        ) : null}
                        {basicRunProfile && !basicRunProfile.compiled ? (
                            <button data-code-action="run" onClick={() => this.runBasic()} disabled={basicRunDisabled}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}
                                data-testid={menu ? "bw-basic-run-menu" : "bw-basic-run"}>
                                {picoBasicMachine ? `▶ ${german ? 'Ausführen auf' : 'Run on'} ${machineLabel}` :
                                    guestBasic ? `▶ ${this.state.libraryProgram.title}` :
                                    basicRunProfile.ackTarget ? `▶ ${this.basicProfileLabel(basicRunProfile.id)}` :
                                        basicRunProfile.circuitHost ? (german ? '▶ In der Schaltung ausführen' : '▶ Run in Circuit') :
                                            basicInBrowser ? (german ? '▶ BASIC in der App ausführen' : '▶ Run BASIC in app') :
                                                this.L.runBasic}
                            </button>
                        ) : null}
                        {this._codeBuild?.stopOnCodeStop && this.state.busy &&
                            <button type="button" data-code-action="stop" data-testid="bw-basic-stop-pybadge"
                                style={actionBtn} onClick={() => this.stopCodeRun()}>■ {this.L.stop}</button>}
                        {basicRunProfile?.id === PYBADGE_BASIC_PROFILE && pybadgeBasicRunAvailable(codeDevice) &&
                            <button type="button" data-code-action="run" data-testid="bw-basic-run-pybadge"
                                style={actionBtn} disabled={basicRunDisabled} onClick={() => this.runBasic()}>
                                {german ? '▶ CrispBASIC im PyBadge-Simulator ausführen' : '▶ Run CrispBASIC in the PyBadge simulator'}
                            </button>}
                        {basicRunProfile?.id === CALLIOPE_BASIC_PROFILE && calliopeBasicRunAvailable(codeDevice) &&
                            <button type="button" data-code-action="run"
                                data-testid={menu ? `${CALLIOPE_BASIC_RUN_ACTION}-menu` : CALLIOPE_BASIC_RUN_ACTION}
                                style={actionBtn} disabled={basicRunDisabled} onClick={() => this.runBasic()}>
                                {german ? '▶ CrispBASIC auf Calliope mini 1.x ausführen' : '▶ Run CrispBASIC on Calliope mini 1.x'}
                            </button>}
                        {basicRunProfile?.id === KIM1_BASIC_PROFILE && kim1BasicRunAvailable(codeDevice) &&
                            <button type="button" data-code-action="run"
                                data-testid={menu ? `${KIM1_BASIC_RUN_ACTION}-menu` : KIM1_BASIC_RUN_ACTION}
                                style={actionBtn} disabled={basicRunDisabled} onClick={() => this.runBasic()}>
                                {german ? 'CrispBASIC auf dem erweiterten KIM-1 ausführen' : 'Run CrispBASIC on expanded KIM-1'}
                            </button>}
                        {basicRunProfile?.id === MICROBIT_BASIC_SOURCE_PROFILE && microbitBasicFirmwareAvailable(codeDevice) &&
                            <button type="button" data-code-action="download"
                                data-testid={menu ? `${MICROBIT_BASIC_FIRMWARE_ACTION}-menu` : MICROBIT_BASIC_FIRMWARE_ACTION}
                                style={actionBtn} disabled={basicRunDisabled} onClick={() => this.runMicrobitBasic({download: true})}>
                                {german ? 'micro:bit-V2-HEX bauen und herunterladen' : 'Build and download micro:bit V2 HEX'}
                            </button>}
                        {basicRunProfile?.id === MICROBIT_BASIC_SOURCE_PROFILE && microbitBasicRunAvailable(codeDevice) &&
                            <button type="button" data-code-action="run"
                                data-testid={menu ? `${MICROBIT_BASIC_RUN_ACTION}-menu` : MICROBIT_BASIC_RUN_ACTION}
                                style={actionBtn} disabled={basicRunDisabled} onClick={() => this.runBasic()}>
                                {german ? '▶ CrispBASIC auf micro:bit V2 ausführen' : '▶ Run CrispBASIC on micro:bit V2'}
                            </button>}
                        {basicRunProfile?.id === crispBasicSpectrumProfile(codeDevice) && remoteToolchainsAllowed() &&
                            <>
                                <button type="button" data-code-action="run"
                                    data-testid={menu ? 'bw-basic-run-spectrum-menu' : 'bw-basic-run-spectrum'}
                                    style={actionBtn} disabled={basicRunDisabled} onClick={() => this.runBasic()}>
                                    {german ? '▶ CrispBASIC auf dem Spectrum ausführen' : '▶ Run CrispBASIC on ZX Spectrum'}
                                </button>
                                <button type="button" data-code-action="download"
                                    data-testid={menu ? 'bw-basic-spectrum-rom-menu' : 'bw-basic-spectrum-rom'}
                                    style={actionBtn} disabled={basicRunDisabled} onClick={() => this.runSpectrumBasic({download: true})}>
                                    {german ? 'Spectrum-ROM herunterladen' : 'Download Spectrum ROM'}
                                </button>
                            </>}
                        {basicRunProfile?.id === CRISPBASIC_RISCV_PROFILE && retroTarget === 'riscv32' &&
                            <button type="button" data-code-action="run" data-testid="bw-basic-run-riscv"
                                style={actionBtn} disabled={basicRunDisabled} onClick={() => this.runBasic()}>
                                {german ? '▶ CrispBASIC auf RISC-V ausführen' : '▶ Run CrispBASIC on RISC-V'}
                            </button>}
                        {basicRunProfile?.id === ESP8266_BASIC_PROFILE && esp8266BasicRunAvailable(codeDevice) &&
                            <button type="button" data-code-action="run"
                                data-testid={menu ? `${ESP8266_BASIC_RUN_ACTION}-menu` : ESP8266_BASIC_RUN_ACTION}
                                style={actionBtn} disabled={basicRunDisabled} onClick={() => this.runBasic()}>
                                {german ? 'CrispBASIC auf dem ESP8266 ausführen' : 'Run CrispBASIC on ESP8266'}
                            </button>}
                        {basicRunProfile?.compiled && avrBasicRunAvailable(codeDevice) &&
                            <button type="button" data-code-action="run"
                                data-testid={menu ? `${AVR_BASIC_RUN_ACTION}-menu` : AVR_BASIC_RUN_ACTION}
                                style={actionBtn} disabled={basicRunDisabled} onClick={() => this.runBasic()}>
                                {this.L.basicC99Emulate}
                            </button>}
                        {openSeBasicReady && <button type="button" data-code-action="download"
                            data-testid={menu ? 'bw-opense-download-tape-menu' : 'bw-opense-download-tape'}
                            style={actionBtn} disabled={basicRunDisabled}
                            onClick={() => this.runOpenSeBasic(this.activeCode(), {download: true})}>
                            {german ? 'TAP herunterladen' : 'Download TAP'}
                        </button>}
                        {this.state.lang === 'basic' && this.selectedBasicProfile()?.compiled &&
                            (crispBasicAvrAvailable(codeDevice) || crispBasicStcAvailable(codeDevice)) &&
                            <button type="button" data-code-action="run"
                            style={actionBtn} disabled={compilerActionDisabled} data-testid="bw-basic-compiled-run"
                            onClick={() => this.runBasic()}>{this.L.basicC99Emulate}</button>}
                        {basicRunProfile && (basicRunProfile.id === CRISPBASIC_CPM_PROFILE ||
                            this.usesCrispBasicInterpreter(basicRunProfile)) && crispBasicCpmAvailable(codeDevice) &&
                            <button type="button" data-code-action="run" data-testid="bw-basic-cpm-compiled-run"
                                style={actionBtn} disabled={compilerActionDisabled}
                                onClick={() => this.compileCrispBasic({runOnBoard: true})}>▶ CrispBASIC · CP/M (8080)</button>}
                        {basicRunProfile?.ackTarget && crispBasicConsoleRoute(codeDevice, basicRunProfile.ackTarget) &&
                            <button type="button" data-code-action="download" data-testid={`bw-basic-${basicRunProfile.ackTarget}-download`}
                                style={actionBtn} disabled={compilerActionDisabled || this.state.basicGenerationFailed}
                                onClick={() => this.runCrispBasicConsole(basicRunProfile.ackTarget, true)}>
                                {({pc86: 'CrispBASIC · PC/XT .IMG', msdos86: 'CrispBASIC · DOS .COM'})[basicRunProfile.ackTarget] ||
                                    this.L.basicEmDownload(basicRunProfile.ackTarget.toUpperCase())}
                            </button>}
                        {this.state.lang === 'basic' && (this.selectedBasicProfile()?.compiled ||
                            this.usesCrispBasicInterpreter()) && this.activeCode().trim() ? (
                            <button type="button" data-code-action={basicSourceLabel ? 'download' : undefined}
                                onClick={() => this.compileCrispBasic()}
                                disabled={this.state.running || this.state.busy || this.state.basicResetting ||
                                    this.state.basicGenerationFailed || this.basicGenerationPlaceholder(this.activeCode())}
                                style={actionBtn} data-testid={menu ? 'bw-basic-compile-menu' : 'bw-basic-compile'}>
                                {basicSourceLabel ? (german ? `C-Quellcode für ${basicSourceLabel} herunterladen` :
                                    `Download C source for ${basicSourceLabel}`) : this.L.basicC99Compile}
                            </button>
                        ) : null}
                        {this.state.lang === 'basic' && (this.selectedBasicProfile()?.compiled ||
                            this.usesCrispBasicInterpreter()) && this.activeCode().trim() && (
                            <button type="button" onClick={() => this.compileCrispBasic({chooseTarget: true})}
                                disabled={compilerActionDisabled || this.state.basicGenerationFailed ||
                                    this.basicGenerationPlaceholder(this.activeCode())}
                                style={actionBtn} data-testid="bw-basic-compile-target">
                                {german ? 'BASIC für anderes Ziel kompilieren…' : 'Compile BASIC for another target…'}
                            </button>
                        )}
                        {this.state.crispBasicActive && this.state.running ? (
                            <button data-code-action="stop" type="button" onClick={() => this.stopCrispBasic()} disabled={this.state.basicResetting}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#fa5252,#e03131)'}}
                                data-testid="bw-crispbasic-stop">
                                ■ {this.L.stop}
                            </button>
                        ) : null}
                        {this.state.lang === 'basic' && this.usesCrispBasicInterpreter() ? (
                            <button type="button" onClick={() => this.resetCrispBasic()}
                                disabled={this.state.basicResetting || (this.state.running && !this.state.crispBasicActive)}
                                style={actionBtn} data-testid="bw-crispbasic-reset">
                                {this.L.basicCrispReset}
                            </button>
                        ) : null}
                        {pascalP5 && <button type="button" data-code-action="run" data-testid={PASCAL_P5_ACTION}
                            style={actionBtn} disabled={compilerActionDisabled || Boolean(pascalRefusal)}
                            onClick={this.run}>▶ Pascal-P5 1.4</button>}
                        {this.state.lang === 'pascal' && <button type="button" data-code-action="download"
                            data-testid={PASCUAL_EXPORT_ACTION} style={actionBtn}
                            disabled={compilerActionDisabled || !pascualTranslatorPath()}
                            title={pascualTranslatorPath() ? (german ?
                                'Den gespeicherten Pascal-Text offline mit Pascual nach C übersetzen und als Desktop-Projekt (ZIP) laden' :
                                'Translate the saved Pascal text to C offline with Pascual and download a desktop project ZIP') :
                                (german ? 'Dieser Build enthält den Pascual-Übersetzer nicht.' :
                                    'This build does not include the offline Pascual translator.')}
                            onClick={() => this.exportPascualDesktopC()}>
                            {german ? 'Desktop-C-Projekt exportieren' : 'Export desktop C project'} · Pascual
                        </button>}
                        {gPascal && <button type="button" data-code-action="run" data-testid={GPASCAL_ACTION}
                            style={actionBtn} disabled={compilerActionDisabled || Boolean(pascalRefusal)}
                            onClick={() => this.runGPascal()}>▶ G-Pascal v4.07 · VIA</button>}
                        {showAckProfiles && isAckSourceLanguage(this.state.lang) &&
                            !(codeDevice ? ackRouteAvailable(this.state.lang, codeDevice) : ackInAppRoutes(this.state.lang).length) &&
                            <div data-overflow-action data-testid="bw-ack-compiler-unavailable">
                                {german ? 'Für diese Auswahl gibt es kein ausführbares ACK-Profil.' :
                                    'No runnable ACK profile is available for this selection.'}
                            </div>}
                        {pascalRefusal && <div data-overflow-action data-testid="bw-pascal-unavailable">{pascalRefusal}</div>}
                        {showAckProfiles && ackCodeRoutes.map(route => {
                            const id = ackActionPrefix(route, codeDevice);
                            const refused = Boolean(pascalDocument &&
                                pascalRouteRefusal(pascalDocument, codeDevice, route.platform, this.state.pascalC89Available));
                            const disabled = compilerActionDisabled || refused;
                            return <React.Fragment key={route.platform}>
                                <button type="button" data-code-action="run" data-testid={`${id}-run`}
                                    data-code-action-selectable-while-disabled={!compilerBusy && !refused}
                                    style={actionBtn} disabled={disabled}
                                    onClick={() => this.runAck(false, route.device, route.platform)}>
                                    ▶ {ackProfileLabel(route, german ? 'de' : 'en')}
                                </button>
                                <button type="button" data-code-action="download" data-code-action-id={`${id.slice(3)}-download`}
                                    data-testid={route.bootDevice ? `bw-ack-export-${route.platform}` :
                                        codeDevice ? `${id}-download` : undefined}
                                    style={actionBtn} disabled={disabled}
                                    onClick={() => this.runAck(true, route.device, route.platform)}>
                                    ACK .{ackArtifactFormat(route).toUpperCase()} · {route.label}
                                </button>
                            </React.Fragment>;
                        })}
                        {showAckProfiles && !codeDevice && !basicEmTarget && ackArtifactExportRoutes(this.state.lang)
                            .filter(route => !ackCodeRoutes.some(candidate => candidate.platform === route.platform)).map(route => (
                            <button key={route.platform} type="button" data-code-action="download"
                                data-testid={`bw-ack-export-${route.platform}`} style={actionBtn}
                                disabled={compilerActionDisabled || Boolean(pascalDocument &&
                                    pascalRouteRefusal(pascalDocument, codeDevice, route.platform, this.state.pascalC89Available))} onClick={() => this.runAck(true, null, route.platform)}>
                                ACK .{route.format.toUpperCase()} · {route.label}
                            </button>
                        ))}
                        {this.state.lang === 'cowgol' && !codeDevice && [
                            ...COWGOL_IN_APP_TARGETS.filter(cowgolInAppAvailable),
                            ...COWGOL_APPLICATION_TARGETS.filter(cowgolApplicationAvailable)
                        ].map(compilerTarget => {
                            const label = cowgolCompilerLabel(compilerTarget);
                            const extension = isCowgolEmTarget(compilerTarget) ? '.EM' :
                                compilerTarget.startsWith('wasm32-') ? '.WASM' : '.COM';
                            const exportRoute = cowgolEmExportRoute(compilerTarget);
                            return <React.Fragment key={compilerTarget}>
                                <button type="button" data-code-action="run" data-testid={cowgolRunProfileFor(null, compilerTarget)}
                                    style={actionBtn} disabled={compilerActionDisabled}
                                    onClick={() => this.runNativeCowgol({compilerTarget})}>
                                    {`▶ Cowgol · ${label}`}
                                </button>
                                <button type="button" data-code-action="download" data-code-action-id={`cowgol-in-app-${compilerTarget}-download`}
                                    style={actionBtn} disabled={compilerActionDisabled}
                                    onClick={() => this.runNativeCowgol({compilerTarget, download: true})}>
                                    {`${extension} · ${label}`}
                                </button>
                                {exportRoute && <button type="button" data-code-action="download"
                                    data-code-action-id={`cowgol-${exportRoute.platform}-download`}
                                    style={actionBtn} disabled={compilerActionDisabled}
                                    onClick={() => this.runNativeCowgol({compilerTarget, download: true,
                                        exportPlatform: exportRoute.platform})}>
                                    {`.${exportRoute.format.toUpperCase()} · ${exportRoute.label} (Cowgol ${compilerTarget.toUpperCase()})`}
                                </button>}
                            </React.Fragment>;
                        })}
                        {this.state.lang === 'cowgol' && !codeDevice && cowgolCompilerAvailable('em22') &&
                            cowgolEm22BootRoutes().map(({profile, platform}) => (
                                <React.Fragment key={profile}>
                                    <button type="button" data-code-action="run" data-testid={cowgolRunProfileFor(null, profile)}
                                        style={actionBtn} disabled={compilerActionDisabled}
                                        onClick={() => this.runNativeCowgol({compilerTarget: 'em22', bootProfile: profile})}>
                                        ▶ Cowgol · {cowgolCompilerLabel(profile)}
                                    </button>
                                    {profile === COWGOL_DOS_PROFILE && <button type="button" data-code-action="download"
                                        data-code-action-id={`cowgol-${platform}-download`} style={actionBtn}
                                        disabled={compilerActionDisabled}
                                        onClick={() => this.runNativeCowgol({compilerTarget: 'em22', exportPlatform: platform, download: true})}>
                                        .COM · DOS 8086 (Cowgol EM22)
                                    </button>}
                                </React.Fragment>
                            ))}
                        {this.state.lang === 'cowgol' && cowgolNative && <React.Fragment>
                            <button type="button" data-code-action="run" data-testid={cowgolRunProfileFor(codeDevice, cowgolTarget)}
                                style={actionBtn} disabled={compilerActionDisabled} onClick={() => this.runNativeCowgol()}>
                                {cowgolTarget.endsWith('-cpm') ? `▶ Cowgol · ${cowgolCompilerLabel(cowgolTarget)}` : '▶ Cowgol'}
                            </button>
                            {cowgolNative && <button type="button" data-code-action="download"
                                data-testid="bw-cowgol-native-download" style={actionBtn} disabled={compilerActionDisabled}
                                onClick={() => this.runNativeCowgol({download: true})}>
                                {german ? 'Cowgol-Binärdatei' : 'Cowgol binary'}
                            </button>}
                            {cowgolNative && (cowgolTarget === 'dos' ||
                                (cowgolTarget?.endsWith('-cpm') && remoteMachineImagesAllowed())) &&
                                <button type="button" data-code-action="run" data-code-action-id="cowgol-display"
                                    style={actionBtn} disabled={compilerActionDisabled}
                                    onClick={() => this.runNativeCowgol({surface: 'display'})}>
                                    {german ? '▶ Mit Anzeige' : '▶ With display'}
                                </button>}
                            {cowgolNative && remoteMachineImagesAllowed() &&
                                (cowgolTarget === 'dos' || cowgolTarget?.endsWith('-cpm')) && <button type="button"
                                data-code-action="run" data-code-action-id="cowgol-system" style={actionBtn}
                                disabled={compilerActionDisabled} onClick={() => this.runNativeCowgol({surface: 'system'})}>
                                {cowgolTarget === 'dos' ? '▶ MS-DOS 2.0' : '▶ CP/M 2.2'}
                            </button>}
                            {cowgolNative && cowgolTarget === 'z80-cpm' && cowgolCompilerAvailable('i8080-cpm') &&
                                <button type="button" data-code-action="run" data-code-action-id={cowgolRunProfileFor(codeDevice, 'i8080-cpm')}
                                    style={actionBtn} disabled={compilerActionDisabled}
                                    onClick={() => this.runNativeCowgol({compilerTarget: 'i8080-cpm'})}>
                                    ▶ CP/M (8080)
                                </button>}
                        </React.Fragment>}
                        {this.state.lang === 'fe' && retroTarget === 'dos' && this.activeCode().trim() ? (
                            <button data-code-action="run" onClick={() => this.runFeOnDosInterp()} disabled={this.state.running}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}
                                data-testid={menu ? "bw-fe-run-menu" : "bw-fe-run"}>
                                {this.L.runFe}
                            </button>
                        ) : null}
                        {this.state.lang === 'fe' && retroTarget === 'riscv32' && this.activeCode().trim() ? (
                            <button data-code-action="run" onClick={() => this.runFeOnRiscv()} disabled={this.state.running || this.state.busy}
                                title={this.L.runFeRiscvTitle}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}
                                data-testid={menu ? "bw-fe-run-riscv-menu" : "bw-fe-run-riscv"}>
                                {this.L.runFeRiscv}
                            </button>
                        ) : null}
                        {this.state.lang === 'forth' && codeDevice === 'z80' && remoteMachineImagesAllowed() && this.activeCode().trim() ? (
                            <button type="button" data-code-action="run" data-code-action-id="forth-cpm"
                                onClick={() => this.runForthOnCpm()} disabled={this.state.running || this.state.busy}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}>
                                ▶ Forth · CP/M
                            </button>
                        ) : null}
                        {this.state.lang === 'forth' && retroTarget === 'dos' && this.activeCode().trim() ? (
                            <button data-code-action="run" onClick={() => this.runForthOnDosInterp()} disabled={this.state.running}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}
                                data-testid={menu ? "bw-forth-run-menu" : "bw-forth-run"}>
                                {this.L.runForth}
                            </button>
                        ) : null}
                        {this.state.lang === 'forth' && retroTarget === 'riscv32' && this.activeCode().trim() ? (
                            <button data-code-action="run" onClick={() => this.runForthOnRiscv()} disabled={this.state.running || this.state.busy}
                                title={this.L.runForthRiscvTitle}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}
                                data-testid={menu ? "bw-forth-run-riscv-menu" : "bw-forth-run-riscv"}>
                                {this.L.runForthRiscv}
                            </button>
                        ) : null}
                        {this.state.lang === 'tcl' && retroTarget === 'dos' && this.activeCode().trim() ? (
                            <button data-code-action="run" onClick={() => this.runTclOnDosInterp()} disabled={this.state.running}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}
                                data-testid={menu ? "bw-tcl-run-menu" : "bw-tcl-run"}>
                                {this.L.runTcl}
                            </button>
                        ) : null}
                        {['fe', 'tcl', 'forth'].includes(this.state.lang) && this.currentDevice() &&
                            this.activeCode().trim() ? (
                            <button data-code-action="run" onClick={() => this.runViaBlocksOnDevice()}
                                disabled={this.state.running || this.state.busy}
                                title={this.L.runViaBlocksTitle}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#4c97ff,#4280d7)'}}
                                data-testid={menu ? "bw-run-via-blocks-menu" : "bw-run-via-blocks"}>
                                {this.L.runViaBlocks(this.currentDevice())}
                            </button>
                        ) : null}
                        {this.state.lang === 'tcl' && retroTarget === 'riscv32' && this.activeCode().trim() ? (
                            <button data-code-action="run" onClick={() => this.runTclOnRiscv()} disabled={this.state.running || this.state.busy}
                                title={this.L.runTclRiscvTitle}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}
                                data-testid={menu ? "bw-tcl-run-riscv-menu" : "bw-tcl-run-riscv"}>
                                {this.L.runTclRiscv}
                            </button>
                        ) : null}
                        {menu && this.state.lang === 'asm' && this.state.asmMode === 'source' && <>
                            <button data-code-action={asmCanRun ? 'run' : undefined} data-overflow-action={!asmCanRun || undefined}
                                type="button" data-testid="bw-asm-assemble-menu"
                                disabled={this.state.busy || !this.state.buffers.asm.trim() || (!asmCanRun && !asmBuildOnly) ||
                                    (!guestAsm && !remoteToolchainsAllowed() && asmRouteFor(this._asmDevice()) !== 'local')}
                                onClick={() => this.assembleAndRun()}
                                title={guestAsm ? guestAsmHint : undefined}>
                                <Icon name="run" />{guestAsm ? guestAsmLabel : asmBuildOnly ?
                                    (german ? 'Assemblieren' : 'Assemble') : this.L.assembleAndRun.replace(/^🔩\s*/, '')}
                            </button>
                        </>}
                        {this.state.lang === 'sql' && (
                            <button data-code-action="run" type="button" onClick={this.runActiveSql} style={actionBtn}
                                disabled={this.selectedSqlProfile() === 'sqlite-dos' ? !this.canRunSqlWorksheet() :
                                    this.state.busy || this.state.running || !this.activeCode().trim()}
                                data-testid={menu ? 'bw-code-sql-run-menu' : 'bw-code-sql-run'}>
                                <Icon name="run" />{this.L.runSql}
                            </button>
                        )}
                        {this.state.lang === 'sql' && this._sqliteRequest &&
                            <button data-code-action="stop" type="button" onClick={this.stopInAppSql}
                                data-testid="bw-sqlite-stop">{this.L.stop}</button>}
                        {this.state.lang === 'logo' && codeDevice === 'i8086' && this.state.libraryProgram?.language !== 'logo' && (
                            <button data-code-action="run" type="button" onClick={this.runHostedLogo} style={actionBtn}
                                disabled={this.state.busy || this.state.running || !this.activeCode().trim() || !remoteMachineImagesAllowed()}
                                data-testid={menu ? 'bw-code-logo-run-menu' : 'bw-code-logo-run'}>
                                <Icon name="run" />{this.L.runLogo}
                            </button>
                        )}
                        {this.state.lang === 'logo' && logoEmTargetFor(this.selectedLogoProfile()) && (
                            <button data-code-action="run" type="button" style={actionBtn}
                                onClick={() => this.runCompactLogo(logoEmTargetFor(this.selectedLogoProfile()))}
                                disabled={this.state.busy || this.state.running || !this.activeCode().trim()}
                                data-testid={menu ? 'bw-code-logo-em-run-menu' : 'bw-code-logo-em-run'}>
                                <Icon name="run" />{this.L.runLogo}
                            </button>
                        )}
                        {this.state.lang === 'logo' && this.state.libraryProgram?.language === 'logo' && (
                            <button data-code-action="run" type="button" onClick={this.runLibraryProgram} style={actionBtn}
                                disabled={this.state.busy || !this.activeCode().trim()}
                                data-testid={menu ? 'bw-code-logo-run-menu' : 'bw-code-logo-run'}>
                                <Icon name="run" />{this.L.runLogo}
                            </button>
                        )}
                        {!guestAsm && !guestBasic && !dojs && !isDosSourceLanguage(this.state.lang) && this.state.lang === this.state.libraryProgram?.language && (
                            <button data-code-action="run" type="button" style={actionBtn} onClick={this.runLibraryProgram}
                                disabled={this.state.busy || (this.state.lang === 'pascal-m' && !this.activeCode().trim())}
                                title={this.state.libraryProgram.compilerTarget === 'i8086-smallc'
                                    ? this.L.smallCRunHint : this.state.libraryProgram.rebuild || this.state.lang === 'pascal-m'
                                        ? this.state.libraryProgram.title : this.L.cpmRunHint}
                                data-testid={menu ? 'bw-library-code-run-menu' : 'bw-library-code-run'}>
                                {menu ? <Icon name="run" /> : '▶ '}{this.state.libraryProgram.title}
                            </button>
                        )}
                        {this.state.lang === 'nqc' ? (
                            <React.Fragment>
                                <button data-code-action="download" type="button" onClick={() => this.compileNqcToFile()}
                                    disabled={this.state.busy || !(this.state.buffers.nqc || '').trim()}
                                    data-testid={menu ? "bw-nqc-compile-menu" : "bw-nqc-compile"} title={this.L.nqcNote.slice(0, 80)}
                                    style={{...actionBtn, background: '#e2e8f0', color: '#334155'}}>
                                    {this.L.nqcCompile}
                                </button>
                                <button type="button" onClick={() => this.sendNqcToBrick()}
                                    disabled={this.state.busy || !(this.state.buffers.nqc || '').trim()}
                                    data-testid={menu ? "bw-nqc-send-menu" : "bw-nqc-send"} title={this.L.nqcNote.slice(0, 80)}
                                    style={{...actionBtn, background: '#4c97ff', color: '#fff'}}>
                                    {this.L.nqcSend}
                                </button>
                            </React.Fragment>
                        ) : null}
                    </div>
                    {!menu && <span style={{flex: 1, minWidth: 4}} />}
                    {/* Compact controls */}
                    <React.Fragment>
                        <button type="button" onClick={() => this.setState(s => ({showMatrix: !s.showMatrix}))}
                            aria-label={this.L.matrixAria} title={this.L.matrixTitle}
                            data-testid={menu ? "bw-matrix-toggle-menu" : "bw-matrix-toggle"}
                            style={{display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 20,
                                padding: '0 6px', border: 'none', borderRadius: 10,
                                background: this.state.showMatrix ? '#4c97ff' : '#e2e8f0',
                                color: this.state.showMatrix ? '#fff' : '#475569', fontSize: 11, fontWeight: 700,
                                cursor: 'pointer', alignSelf: 'center'}}>
                            {menu ? <><Icon name="grid" /><span>{pickLocale(this.props.locale) === 'de' ? 'Sprachmatrix' : 'Language matrix'}</span></> :
                                <span aria-hidden="true">⊞⊟</span>}
                        </button>
                        {menu && <button type="button" onClick={() => showCircuitDebugger()}
                            aria-label={pickLocale(this.props.locale) === 'de' ? 'Debugger öffnen' : 'Open debugger'}
                            title={pickLocale(this.props.locale) === 'de' ? 'Debugger im rechten Bereich öffnen' : 'Open debugger in the right pane'}
                            data-testid={menu ? "bw-open-circuit-debugger-menu" : "bw-open-circuit-debugger"}
                            style={{display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 20,
                                padding: '0 7px', border: 'none', borderRadius: 10, background: '#e2e8f0',
                                color: '#475569', fontSize: 11, fontWeight: 700, cursor: 'pointer', alignSelf: 'center'}}>
                            <Icon name="debugger" />{pickLocale(this.props.locale) === 'de' ? 'Debugger öffnen' : 'Open debugger'}
                        </button>}
                        {!menu && renderDeviceSelect(false)}
                    </React.Fragment>
            </React.Fragment>
        );
        const machine = this.state.microtronicActive ? 'microtronic' : this.state.cardiacActive ? 'cardiac' : this.state.cp1Active ? 'cp1' :
            this.state.kim1Active ? 'kim1' : null;
        const languageAvailable = lang => !machine && this.allowsCodeLanguage(lang);
        const basicProfile = this.selectedBasicProfile();
        const languageRows = [['pseudocode', '🧩 Pseudo'], ['python', '🐍 Py'], ['javascript', '🟨 JS'], ['c', '🔧 C'], ['basic', '📺 BAS'], ['asm', '🔩 ASM'],
                        ...(this.allowsCodeLanguage('pascal-m') ? [['pascal-m', 'Pascal-M']] : []),
                        ...this.visibleOptionalLangs().map(([l, label]) => [l, label]),
                        // The tab follows the DEVICE line, except when a
                        // MicroPython program was imported from a .hex: there
                        // is no pseudocode then, and hiding the tab would hide
                        // the Run button of the one program we can run as-is.
                        ...(['microbit', 'calliopemini'].includes(codeDevice) ||
                            (!codeDevice && (this.state.buffers.micropython || '').trim()) ?
                            [['micropython', this.currentDevice() === 'calliopemini' ? '🤖 Calliope' : '🤖 micro:bit']] : [])];

        // ACK BASIC keeps its own source buffer but shares the BASIC tab.
        const ackBasicActive = this.state.lang === ACK_BASIC_PROFILE;
        const activeTab = ackBasicActive ? 'basic' : this.state.lang;
        const libraryBuildCanCancel = this._libraryBuild?.allowLanguageSwitch;
        const lockLanguageTabs = this.state.busy && !this._codeBuild?.allowLanguageSwitch &&
            !libraryBuildCanCancel && !this._basicCompileRequest;
        const openLanguageTab = lang => {
            if (lang !== 'basic') return this.switchTab(lang);
            const document = this.state.codeDocument;
            const wiredAckBasic = document?.runtime === 'crisplib-circuit' && document.lang === ACK_BASIC_PROFILE;
            return this.switchTab(wiredAckBasic ? ACK_BASIC_PROFILE :
                basicEditorLanguage(codeDevice, this._lastBasicEditor ?? this.state.lang, this.codeProfileEnvironment()));
        };
        // At most three tabs: the active language, then others, with machine
        // tabs (CP1, CARDIAC, Microtronic, KIM-1) counted; the rest go behind +.
        const machineTabs = [this.state.cp1Active, this.state.cardiacActive,
            this.state.microtronicPartId && (!machine || machine === 'microtronic'),
            this.state.kim1PartId && (!machine || machine === 'kim1')].filter(Boolean).length;
        const narrowLanguages = new Set([activeTab,
            ...languageRows.filter(([lang]) => languageAvailable(lang) && lang !== activeTab)
                .slice(0, Math.max(0, 2 - machineTabs)).map(([lang]) => lang)]);
        const unavailableLanguages = [...languageRows, ...BW_OPTIONAL_LANGS, ['micropython', 'MicroPython']]
            .filter(([lang], index, all) => !languageAvailable(lang) && all.findIndex(([id]) => id === lang) === index);
        const renderUnavailableLanguages = () => unavailableLanguages.length > 0 && <>
            {unavailableLanguages.map(([lang]) => <button key={lang} type="button"
                disabled={!this.state.languageModeOverride}
                onClick={() => this.chooseEditorLanguage(lang)}>{LANG_LABEL[lang]}</button>)}
            <button type="button" data-keep-open aria-pressed={this.state.languageModeOverride}
                data-testid="bw-code-language-mode-override"
                onClick={() => this.setState(state => ({languageModeOverride: !state.languageModeOverride}))}>
                {german ? 'Anderen Modus zulassen' : 'Allow a different mode'}
            </button>
        </>;
        const renderLanguages = (menu, compact = false) => (
            <React.Fragment>
                    {languageRows.filter(([l]) => languageAvailable(l) && (menu || (compact ? activeTab === l : narrowLanguages.has(l)))).map(([l, label]) => {
                        const active = !this.state.cp1Active && !this.state.cardiacActive && !this.state.kim1Active && !this.state.microtronicActive && activeTab === l;
                        return (
                            <button key={l} type="button" aria-pressed={active} onClick={() => openLanguageTab(l)}
                                data-code-language-tab={menu ? undefined : l}
                                disabled={lockLanguageTabs && !active} title={menu ? LANG_LABEL[l] : label}
                                aria-label={menu ? (l === 'micropython' ? label.replace(/^\S+\s+/, '') : LANG_LABEL[l]) : label}
                                style={languageTabStyle(active)}>
                                {menu ? (l === 'micropython' ? label.replace(/^\S+\s+/, '') : LANG_LABEL[l]) :
                                    <><span data-code-language-full>{label}</span><span data-code-language-icon aria-hidden="true">
                                        {label.includes(' ') ? label.split(' ')[0] : label}
                                    </span></>}
                            </button>
                        );
                    })}
                    {this.state.cp1Active && <button type="button" data-testid={menu ? "bw-code-cp1-tab-menu" : "bw-code-cp1-tab"} onClick={() => this.setDevice('kosmos-cp1')}
                        disabled={lockLanguageTabs} aria-pressed={this.state.cp1Active} title={this.L.cp1Language}
                        style={languageTabStyle(this.state.cp1Active)}>
                        CP1
                    </button>}
                    {this.state.cardiacActive && <button type="button" data-testid={menu ? "bw-code-cardiac-tab-menu" : "bw-code-cardiac-tab"} onClick={() => this.openCardiacLanguage()}
                        disabled={lockLanguageTabs} aria-pressed={this.state.cardiacActive}
                        title={this.L.cardiacLanguage} style={languageTabStyle(this.state.cardiacActive)}>
                        CARDIAC
                    </button>}
                    {this.state.microtronicPartId && (!machine || machine === 'microtronic') && <button type="button"
                        data-testid={menu ? 'bw-code-microtronic-tab-menu' : 'bw-code-microtronic-tab'}
                        onClick={this.selectMicrotronic} aria-pressed={!!this.state.microtronicActive}
                        style={languageTabStyle(this.state.microtronicActive)}>Microtronic</button>}
                    {this.state.kim1PartId && (!machine || machine === 'kim1') && <button type="button" data-testid={menu ? "bw-code-kim1-tab-menu" : "bw-code-kim1-tab"}
                        onClick={() => this.setState({kim1Active: true, cp1Active: false, cardiacActive: false, microtronicActive: false})}
                        aria-pressed={this.state.kim1Active} style={languageTabStyle(this.state.kim1Active)}>
                        KIM-1
                    </button>}
                    {(() => {
                        const shown = this.visibleOptionalLangs().map(([l]) => l);
                        const hidden = BW_OPTIONAL_LANGS.filter(([l]) => languageAvailable(l) && !shown.includes(l))
                            .map(([language, label, name]) => [language, label, name, () => this.addOptionalLang(language)]);
                        if (!machine && !codeDevice) hidden.push(['cp1', 'CP1', this.L.cp1Language, () => this.setDevice('kosmos-cp1')]);
                        if (!machine && !codeDevice) hidden.push(['cardiac', 'CARDIAC', this.L.cardiacLanguage, () => this.openCardiacLanguage()]);
                        const narrowOverflow = menu ? [] : languageRows.filter(([l]) =>
                            languageAvailable(l) && (compact ? l !== activeTab : !narrowLanguages.has(l)))
                            .map(([l, label]) => [l, label, LANG_LABEL[l], () => openLanguageTab(l)]);
                        if (!hidden.length && !narrowOverflow.length && !unavailableLanguages.length) return null;
                        if (menu) return <>{hidden.map(([language, label, name, open]) =>
                            <button key={language} type="button" title={name} disabled={lockLanguageTabs}
                                onClick={open}>{LANG_LABEL[language] || label}</button>)}{renderUnavailableLanguages()}</>;
                        return (
                            <Popup id="code-lang-more" anchorTestId="bw-lang-more-anchor" testId="bw-lang-more-menu" role="menu"
                                open={this.props.isVisible !== false && this.state.langMenuOpen} align="left" width={220}
                                label={this.L.moreLanguages}
                                onToggle={() => { if (!lockLanguageTabs) this.setState(s => ({langMenuOpen: !s.langMenuOpen})); }}
                                onClose={() => this.setState({langMenuOpen: false, languageModeOverride: false})}
                                button={<button type="button" data-testid="bw-lang-more" disabled={lockLanguageTabs}
                                    aria-label={this.L.moreLanguages} title={this.L.moreLanguages}
                                    style={{padding: '6px 10px', border: '1px solid #cbd5e1', borderRadius: '8px 8px 0 0', cursor: 'pointer',
                                        fontWeight: 700, fontSize: 13, background: '#eef2f7', color: '#64748b', position: 'relative', top: 1}}>
                                    +
                                </button>}>
                                {[...narrowOverflow, ...hidden].map(([l, label, name, open]) => (
                                    <button key={l} type="button" role="menuitem" title={name} onClick={open}
                                        style={{padding: '7px 10px', border: 0, background: 'transparent', textAlign: 'left', cursor: 'pointer',
                                            fontSize: 13, color: '#1e293b', whiteSpace: 'nowrap'}}>
                                        {label}
                                    </button>
                                ))}
                                {renderUnavailableLanguages()}
                            </Popup>
                        );
                    })()}
            </React.Fragment>
        );
        const blockActions = !machine && (toBlocks || fromBlocks) && <div data-testid="bw-code-action-row"
            style={{display: 'inline-flex', gap: 6, alignItems: 'center'}}>
            {toBlocks && <button type="button" onClick={this.compile} disabled={!this.canCompileToBlocks()}
                aria-label={this.L.toBlocks} title={this.L.toBlocksTitle(LANG_LABEL[this.state.lang])} style={actionBtn}>
                <Icon name="to-blocks" />
            </button>}
            {fromBlocks && <button type="button" onClick={this.fromBlocks}
                disabled={this.state.busy}
                aria-label={this.L.fromBlocks} title={this.L.fromBlocksTitle} style={actionBtn}>
                <Icon name="from-blocks" />
            </button>}
        </div>;
        const controls = machine ? null : renderCodeControls(true);
        const primary = collectCodeToolbarActions(controls);
        const arduboySourceMismatch = this.state.lang === 'c' && this.arduboySourceMismatch(this.activeCode(), codeDevice);
        if (arduboySourceMismatch) primary.run.forEach(option => { option.disabled = true; });
        const runStage = () => this.runStagePseudocode();
        if (!machine && this.state.lang === 'pseudocode') {
            const nativeProfile = machinePseudocodeProfileFor(codeDevice);
            if (nativeProfile && codeLanguageRoutes('pseudocode', codeDevice, profileEnvironment)
                .some(profile => profile.id === nativeProfile.id && profile.available !== false)) {
                primary.run.unshift({
                    id: nativeProfile.id, testId: nativeProfile.testId,
                    label: german ? nativeProfile.runLabelDe : nativeProfile.runLabel,
                    action: () => codeDevice === 'z80' ? this.runCOnZ80() : this.runPseudocodeOnRiscv(),
                    disabled: this.state.busy || !this.activeCode().trim()
                });
            }
            if (usesMicrobitPythonSimulator(codeDevice)) primary.run.unshift({
                id: 'microbit-pseudocode', testId: 'bw-microbit-pseudocode-run',
                label: german ? 'Im Simulator ausführen' : 'Run in simulator',
                action: () => this.runPseudocodeOnMicrobit(), disabled: this.state.busy || !this.activeCode().trim()
            });
            const stage = {id: 'stage', label: german ? 'Auf Scratch-Bühne ausführen' : 'Run on Scratch stage',
                action: runStage, disabled: this.state.busy || !this.activeCode().trim()};
            if (!codeDevice) primary.run.unshift(stage);
            else if (!primary.run.length && codeLanguageRoutes('pseudocode', codeDevice, profileEnvironment)
                .some(route => route.id === 'blocks-circuit' && route.available !== false)) {
                primary.run.push({...stage, label: this.L.run});
            }
        }
        if (machine === 'cp1' || machine === 'cardiac') {
            primary.run.push({id: machine, label: `${this.L.run} ${machineLabel}`,
                action: () => window.dispatchEvent(new CustomEvent(`bw-${machine}-run-request`))});
        }
        if (this.state.lang === 'micropython' && this.activeCode().trim()) {
            primary.download.push({id: 'microbit-hex', label: this.L.downloadHex, action: () => this.downloadMicrobitHex(),
                disabled: this.state.busy || /^# ===/.test(this.activeCode())});
        }
        // Pascal lists its editable source export first; generated C is a separately named action.
        if (!machine) primary.download[this.state.lang === 'pascal' ? 'unshift' : 'push']({id: 'source', label: this.L.saveFile,
            action: this.saveCodeFile});
        if (machine === 'cp1') primary.download.push({id: 'cp1-listing', label: german ? 'CP1-Listing' : 'CP1 listing',
            action: () => window.dispatchEvent(new CustomEvent('bw-cp1-export-request'))});
        if (machine === 'kim1' || machine === 'microtronic') primary.run.push({id: machine, label: `${this.L.run} ${machineLabel}`,
            action: () => machine === 'microtronic' ? this.microtronicCodeControl('run') :
                this.machineCodeRoot?.querySelector('[data-kim1-run-source]')?.click()});
        if (machine === 'cardiac') primary.download.push({id: 'cardiac-listing', label: german ? 'CARDIAC-Listing' : 'CARDIAC listing',
            action: () => window.dispatchEvent(new CustomEvent('bw-cardiac-export-request'))});
        if (this.state.lang === 'nqc' && this.activeCode().trim()) {
            primary.run.unshift({id: 'robot-lab-rcx', label: german ? 'Im Robot Lab ausführen' : 'Run in Robot Lab',
                action: () => window.dispatchEvent(new CustomEvent('bw-open-robot-lab', {
                    cancelable: true, detail: {example: 'rcx-bumper-car.ldr', source: this.activeCode()}
                }))});
        }
        // Typed Python on the micro:bit: debug the editor text line by line
        // in the simulator, beside the ordinary Run.
        if (!machine && this.typedMicrobitPython() && primary.run.length) {
            primary.run.push({id: 'bw-microbit-python-debug', testId: 'bw-microbit-python-debug',
                label: german ? 'Im Simulator debuggen' : 'Debug in simulator',
                action: () => this.flashMicrobitSimDebugAuthored(),
                disabled: this.state.busy || !this.activeCode().trim()});
        }
        const nativeRiscv = codeDevice === 'riscv32' ? `bw-${this.state.lang}-run-riscv` : null;
        const defaultC = !codeDevice && this.state.lang === 'c' && !this.state.libraryProgram &&
            !/^\/\* @bw-program\b/m.test(this.activeCode()) ? 'bw-ack-in-app-cpm-run' : null;
        const defaultRun = [defaultC, nativeRiscv, 'bw-basic-run', 'bw-run-8086', 'bw-code-run', 'bw-library-code-run']
            .find(id => primary.run.some(option => option.id === id));
        if (defaultRun) primary.run.sort((left, right) => Number(right.id === defaultRun) - Number(left.id === defaultRun));
        const runChoiceKey = 'run:' + (machine || this.state.lang) + ':' + (codeDevice || '');
        const downloadKey = 'download:' + (machine || this.state.lang) + ':' + (codeDevice || '');
        const downloadOptions = primary.download.map(option => ({...option, testId: undefined,
            id: is8086Pseudocode && /^bw-export-8086-(com|img)$/.test(option.id) ? option.id.split('-').at(-1) : option.id}));
        const toolbarActions = <>
            {renderSplitAction(runChoiceKey, 'bw-code-primary-run', '▶',
                german ? 'Ausführen mit' : 'Run using', primary.run)}
            {primary.stop.map(option => <button key={option.id} type="button" style={actionBtn} disabled={option.disabled}
                data-testid={option.testId} onClick={option.action} title={option.label} aria-label={option.label}>■</button>)}
            {this.state.codeBarTier < 2 && renderSplitAction(downloadKey,
                is8086Pseudocode ? 'bw-download-8086' : 'bw-code-primary-download', '↓',
                german ? 'Downloadformat' : 'Download format', downloadOptions)}
        </>;
        const hasBasicOptions = !machine && (ackBasicActive || (this.state.lang === 'basic' && !guestBasic));
        const hasAsmOptions = !machine && this.state.lang === 'asm';
        const language = this.state.lang;
        const genericProfiles = primary.run.length > 0 ? primary.run :
            primary.download.filter(option => option.id !== 'source');
        const machineProfiles = !machine && !['basic', 'asm', 'python', 'micropython', 'pseudocode'].includes(language) ?
            codeProfileMachineOptions(language, profileEnvironment)
                .filter(device => device.id !== (codeDevice || null) && this.machinePermitsEditorMode(device.id))
                .map(device => ({id: `machine:${device.id || ''}`, label: device.id ? device.label : this.L.noChips,
                    otherMachine: true})) : [];
        const profileKind = !machine && language === 'sql' ? 'sql' :
            !machine && language === 'logo' && this.state.libraryProgram?.language !== 'logo' ? 'logo' : hasBasicOptions ? 'basic' : !machine && pythonProfile ? 'python' : hasAsmOptions ? 'asm' :
            !machine && (['c', 'javascript', 'cowgol'].includes(language) ||
                isAckSourceLanguage(language) || (language !== 'basic' && primary.run.length > 0)) ?
                language : null;
        const profileName = {basic: 'BASIC', asm: 'ASM', python: 'Python', c: 'C', javascript: 'JavaScript'}[profileKind] ||
            LANG_LABEL[profileKind];
        const collapseKey = `${profileKind}OptionsCollapsed`;
        const renderProfileOptions = (menu, fields) => (
            <div data-testid={`bw-${profileKind}-options-${menu ? 'menu' : 'row'}`}
                data-code-menu-options={menu || undefined}
                style={menu ? undefined : {display: 'flex', flexWrap: 'wrap', gap: hasAsmOptions ? 8 : 16, padding: '6px 12px',
                    background: '#f8fafc', border: '1px solid #e2e8f0', borderTop: 'none', fontSize: 13, alignItems: 'center'}}>
                {fields}
                <button type="button" onClick={() => this.setState({[collapseKey]: !menu})}
                    aria-label={german ? `${profileName}-Optionen ${menu ? 'einblenden' : 'ausblenden'}` :
                        `${menu ? 'Show' : 'Hide'} ${profileName} options row`}>
                    {menu ? (german ? 'Optionsleiste einblenden' : 'Show options row') : '×'}
                </button>
            </div>
        );
        const renderProfileChoices = (profiles, onCurrentMachine, option, override) => {
            const current = profiles.filter(onCurrentMachine);
            const others = profiles.filter(profile => !onCurrentMachine(profile));
            return <>
                {current.map(option)}
                {others.length > 0 && <optgroup label={german ? 'Andere Maschinen' : 'Other machines'}>
                    {others.map(option)}
                </optgroup>}
                {others.length > 0 && <option value="__all_profiles__">
                    {override ? (german ? 'Nur kompatible Profile' : 'Only compatible profiles') :
                        (german ? 'Andere Maschinen zulassen' : 'Allow other machines')}
                </option>}
            </>;
        };
        const selectedBasicId = ackBasicActive ? ACK_BASIC_PROFILE : basicProfile?.id;
        const basicProfileOnMachine = profile => profile.id === ACK_BASIC_PROFILE ?
            ackBasicAvailable(codeDevice, profileEnvironment) : basicProfileCompatible(profile, codeDevice);
        const renderBasicOptions = () => (
            <>
                <label style={{display: 'flex', alignItems: 'center', gap: 4}}>
                    <span data-basic-option-label>{this.L.profile}</span>
                    <select value={selectedBasicId ?? ''} data-testid="bw-basic-profile"
                        disabled={this.state.busy || this.state.running || this.state.basicResetting}
                        aria-label={this.L.profile} title={this.L.profile}
                        onChange={e => this.selectBasicProfile(e.target.value)}
                        style={{padding: '2px 6px', borderRadius: 4, border: '1px solid #cbd5e1'}}>
                        {!selectedBasicId && <option value="" disabled>
                            {german ? 'Kein BASIC-Profil für diese Maschine' : 'No BASIC profile for this machine'}
                        </option>}
                        {renderProfileChoices(basicProfileChoices(codeDevice),
                            profile => profile.id === selectedBasicId || basicProfileOnMachine(profile),
                            profile => <option key={profile.id} value={profile.id}
                                disabled={!basicProfileAvailable(profile, {remoteImages: remoteMachineImagesAllowed(),
                                    remoteToolchains: remoteToolchainsAllowed()}) ||
                                    (profile.id !== selectedBasicId && !this.state.basicProfileOverride &&
                                    !basicProfileOnMachine(profile))}>
                                {profile.circuitHost && codeDevice ?
                                    `CrispBASIC · ${DEVICE_BY_ID[codeDevice]?.label || codeDevice} (${german ? 'simuliert' : 'simulated'})` :
                                    profile.browser && codeDevice && selectedBasicId === profile.id ?
                                    (german ? 'CrispBASIC · Schaltungs-Host' : 'CrispBASIC · Circuit host') : this.basicProfileLabel(profile.id)}
                            </option>, this.state.basicProfileOverride)}
                    </select>
                </label>
                {ackBasicActive ? renderRuntimeOptions(profileInMenu) : <>
                {this.usesCrispBasicInterpreter(basicProfile) ? (
                    <label data-basic-toggle title={this.L.basicPortableLibrary}>
                        <input type="checkbox" aria-label={this.L.basicPortableLibrary} checked={Boolean(this.state.basicPortableLibrary)}
                            disabled={this.state.running || this.state.basicResetting}
                            onChange={event => this.setBasicPortableLibrary(event.target.checked)}
                            data-testid="bw-basic-portable-library" />
                        <span aria-hidden="true">⇄</span><span data-basic-option-label>{this.L.basicPortableLibrary}</span>
                    </label>
                ) : null}
                {this.usesCrispBasicInterpreter(basicProfile) && <>
                    <label data-basic-toggle title={this.L.basicConnectCircuit}>
                        <input type="checkbox" aria-label={this.L.basicConnectCircuit} checked={Boolean(basicProfile?.circuitHost || this.state.basicConnectCircuit)}
                            disabled={basicProfile?.circuitHost || this.state.running || this.state.basicResetting}
                            onChange={event => this.setState({basicConnectCircuit: event.target.checked,
                                ...(event.target.checked ? {} : {basicConnectCad: false})})}
                            data-testid="bw-crispbasic-connect-circuit" />
                        <span aria-hidden="true"><Icon name="show-ports" size={15} /></span><span data-basic-option-label>{this.L.basicConnectCircuit}</span>
                    </label>
                    {process.env.BW_ENABLE_CAD && (basicProfile?.circuitHost || this.state.basicConnectCircuit) && <label data-basic-toggle title={this.L.basicConnectCadHint}>
                        <input type="checkbox" aria-label={this.L.basicConnectCad} checked={Boolean(this.state.basicConnectCad)}
                            disabled={this.state.running || this.state.basicResetting}
                            onChange={event => this.setState({basicConnectCad: event.target.checked})}
                            data-testid="bw-crispbasic-connect-cad" />
                        <span aria-hidden="true"><Icon name="view-top" size={15} /></span><span data-basic-option-label>{this.L.basicConnectCad}</span>
                    </label>}
                </>}
                {!this.standaloneBasicProfile() && <label data-basic-toggle title={this.L.lineNumbers}>
                        <input type="checkbox" aria-label={this.L.lineNumbers} checked={this.state.basicLineNumbers || Boolean(picoBasicMachine)}
                        disabled={Boolean(picoBasicMachine) || basicProfile?.id === 'ms' || this.state.running || this.state.basicResetting}
                        onChange={e => this.changeBasicLineNumbers(e.target.checked)} data-testid="bw-basic-line-numbers" />
                    <span aria-hidden="true">#</span><span data-basic-option-label>{this.L.lineNumbers}</span>
                </label>}
                </>}
            </>
        );
        const renderPythonOptions = () => (
            <>
                <label style={{display: 'flex', alignItems: 'center', gap: 4}}>
                    {this.L.profile}
                    <select value={pythonProfile.id} data-testid="bw-python-profile"
                        disabled={this.state.busy || this.state.running || (pythonProfiles.length === 1 && !otherPythonProfiles.length)}
                        onChange={event => this.selectPythonRunProfile(event.target.value)}>
                        {pythonProfiles.map(profile =>
                            <option key={profile.id} value={profile.id}>{profile[german ? 'de' : 'en']}</option>)}
                        {otherPythonProfiles.length > 0 && <optgroup label={german ? 'Andere Maschinen' : 'Other machines'}>
                            {otherPythonProfiles.map(profile => <option key={profile.id} value={profile.id}
                                disabled={!this.state.pythonProfileOverride}>{profile[german ? 'de' : 'en']}</option>)}
                        </optgroup>}
                        {otherPythonProfiles.length > 0 && <option value="__all_profiles__">
                            {this.state.pythonProfileOverride ?
                                (german ? 'Nur kompatible Profile' : 'Only compatible profiles') :
                                (german ? 'Andere Maschinen zulassen' : 'Allow other machines')}
                        </option>}
                    </select>
                </label>
                {showDriverOptions && renderDriverOptions()}
            </>
        );
        const renderAsmOptions = menu => {
            const device = this._asmDevice();
            const current = selectedAsmEditorProfile(device);
            const inherit = !this.state.asmRunDevice;
            return <>
                <label style={{display: 'flex', alignItems: 'center', gap: 4}}>
                    {this.L.profile}
                    <select value={guestAsm ? 'guest' : inherit ? 'machine' : current?.id || 'machine'}
                        data-testid="bw-asm-profile" disabled={guestAsm || this.state.busy || this.state.running}
                        style={{maxWidth: menu ? '100%' : '13em'}}
                        onChange={event => this.selectAsmRunProfile(event.target.value)}>
                        {guestAsm ? <option value="guest">{this.state.libraryProgram.title}</option> : <>
                            <option value="machine">{german ? 'Aktuelle Maschine' : 'Current machine'}
                                {inherit && current ? ` · ${current.label}` : ''}</option>
                            {renderProfileChoices(asmEditorProfiles,
                                profile => Boolean(device) && asmProfileEnabled(profile, device),
                                profile => <option key={profile.id} value={profile.id}
                                    disabled={!asmProfileEnabled(profile, device, {
                                        override: this.state.asmProfileOverride, remote: remoteToolchainsAllowed()
                                    })}>{profile.label}</option>, this.state.asmProfileOverride)}
                        </>}
                    </select>
                </label>
                        {!guestAsm && <label style={{display: 'flex', alignItems: 'center', gap: 4}}>
                            {this.L.asmModeLabel}
                            <select value={this.state.asmMode}
                                onChange={e => {
                                    const mode = e.target.value;
                                    this.setState({asmMode: mode});
                                    if (mode === 'listing') this.fetchAsmListing();
                                }}
                                style={{padding: '2px 6px', borderRadius: 4, border: '1px solid #cbd5e1',
                                    maxWidth: menu ? '100%' : '11em'}}>
                                <option value="source">{this.L.asmSource}</option>
                                <option value="listing">{this.L.asmListing}</option>
                            </select>
                        </label>}
                        {/* Dialect: an 8086 choice only. The other assemblers each read
                            one syntax, so the selector does not appear for them. */}
                        {!guestAsm && this.state.asmMode === 'source' && asmTargetForDevice(this._asmDevice()) === 'i8086' && (
                            <label style={{display: 'flex', alignItems: 'center', gap: 4}} title={this.L.asmDialectTitle}>
                                {this.L.asmDialectLabel}
                                <select value={this.state.asmDialect} data-testid="bw-asm-dialect"
                                    onChange={e => this.setState({asmDialect: e.target.value})}
                                    style={{padding: '2px 6px', borderRadius: 4, border: '1px solid #cbd5e1'}}>
                                    {ASM_DIALECTS.map(d => <option key={d} value={d}>{this.L.asmDialectNames[d]}</option>)}
                                </select>
                            </label>
                        )}
                        {/* The licence is the CONDITION these ship under, so it
                            is visible where they are chosen rather than only in
                            THIRD-PARTY-NOTICES.md. The programs also carry their
                            own AUTHOR/REPOSITORY/LICENSE header into the editor,
                            so a learner who copies the text out takes the notice
                            with them. */}
                        {!guestAsm && this.state.asmMode === 'source' && this._asmCredit() && (
                            <a
                                data-testid="bw-asm-example-credit"
                                href={this._asmCredit().repo}
                                target="_blank" rel="noopener noreferrer"
                                title={this.L.asmCreditTitle(this._asmCredit())}
                                style={{fontSize: 11, color: '#64748b', textDecoration: 'underline'}}>
                                {this.L.asmCredit(this._asmCredit())}
                            </a>
                        )}
            </>;
        };
        const profileMachineOverride = this.state.profileMachineOverride === language;
        const renderRuntimeProfileChoices = profiles => renderProfileChoices(
            [...profiles, ...machineProfiles], option => !option.otherMachine,
            option => <option key={option.id} value={option.id}
                disabled={option.otherMachine && !profileMachineOverride}>{option.label}</option>, profileMachineOverride
        );
        const selectRuntimeProfile = (selected, chooseProfile) => {
            if (selected === '__all_profiles__') {
                this.setState({profileMachineOverride: profileMachineOverride ? null : language});
                return;
            }
            if (selected.startsWith('machine:')) {
                if (!profileMachineOverride || !machineProfiles.some(profile => profile.id === selected)) return;
                const device = selected.slice('machine:'.length);
                recordDiagnostic('code', 'profile machine selection requested', {
                    from: codeDevice || 'scratch-stage', machine: device || 'scratch-stage', language
                });
                this.setState({profileMachineOverride: null});
                return this.setDevice(device || null);
            }
            chooseProfile(selected);
        };
        const renderLogoProfile = () => {
            const selected = this.selectedLogoProfile();
            const target = logoEmTargetFor(selected);
            return <>
                <label style={{whiteSpace: 'nowrap'}}>{this.L.profile}{' '}
                    <select data-testid="bw-logo-profile" value={selected} disabled={this.state.busy}
                        onChange={event => {
                            this.cancelLibraryBuild();
                            this.setState({logoProfile: event.target.value, libraryTarget: null, status: ''},
                                () => this.writeAutosave());
                        }}>
                        <option value={LOGO_BERKELEY_PROFILE} disabled={!remoteMachineImagesAllowed()}>
                            {german ? 'Berkeley Logo unter FreeDOS' : 'Berkeley Logo on FreeDOS'}
                        </option>
                        {logoEmTargets.filter(id => logoEmAvailable(null, id)).map(id =>
                            <option key={id} value={logoEmProfile(id)}>{logoEmLabel(id)}</option>)}
                    </select>
                </label>
                {target && <button type="button" disabled={this.state.busy || this.state.running || !this.activeCode().trim()}
                    onClick={() => this.runCompactLogo(target, true)} data-testid="bw-logo-em-download">
                    {german ? `${target.toUpperCase()}-Abbild speichern` : `Save ${target.toUpperCase()} image`}
                </button>}
            </>;
        };
        const renderSqlProfile = () => {
            const attached = this.state.libraryProgram?.language === 'sql';
            const selected = this.selectedSqlProfile();
            const inApp = selected === 'sqlite-in-app';
            return <>
                <label style={{whiteSpace: 'nowrap'}}>{this.L.profile}{' '}
                    <select data-testid="bw-sql-profile" value={selected} disabled={this.state.busy}
                        onChange={event => {
                            this.cancelLibraryBuild();
                            const sqlProfile = event.target.value;
                            this.setState({sqlProfile, libraryTarget: sqlProfile === 'sqlite-dos' ? 'i80386' : null, status: ''}, () => {
                                if (this.state.lang === 'sql' && !this.activeCode().trim()) {
                                    this.setActiveCode(sqlProfile === 'sqlite-in-app' ? sqliteSandboxWorksheet : sqliteWorksheet);
                                } else this.writeAutosave();
                            });
                        }}>
                        <option value="sqlite-in-app">{german ? 'SQLite in der App' : 'SQLite in app'}</option>
                        <option value="sqlite-dos" disabled={!remoteMachineImagesAllowed() && !attached}>
                            {german ? 'SQLite unter FreeDOS (386)' : 'SQLite on FreeDOS (386)'}
                        </option>
                    </select>
                </label>
                {inApp && <>
                    <button type="button" disabled={this.state.busy}
                        onClick={() => this._sqliteFileInput?.click()} data-testid="bw-sqlite-import">
                        {german ? 'Datenbank öffnen' : 'Open database'}
                    </button>
                    <input type="file" accept=".db,.sqlite,.sqlite3" hidden data-testid="bw-sqlite-import-file"
                        ref={input => { this._sqliteFileInput = input; }}
                        onChange={event => {
                            const file = event.target.files?.[0];
                            event.target.value = '';
                            if (file) this.executeInAppSql('import', file);
                        }} />
                    <button type="button" disabled={!this.state.sqliteHasDatabase || this.state.busy}
                        onClick={this.saveInAppSql} data-testid="bw-sqlite-export">
                        {german ? 'Datenbank speichern' : 'Save database'}
                    </button>
                    <button type="button" disabled={!this.state.sqliteHasDatabase || this.state.busy}
                        onClick={async () => {
                            const database = this._sqliteDatabase;
                            if (await confirmAsync(german ? 'Die Datenbank in der App leeren?' : 'Reset the in-app database?') &&
                                !this._unmounted && database === this._sqliteDatabase && !this.state.busy) this.clearInAppSql();
                        }} data-testid="bw-sqlite-reset">{german ? 'Datenbank leeren' : 'Reset database'}</button>
                </>}
            </>;
        };
        const renderRuntimeOptions = menu => language === 'javascript' ? <>
            <label title={this.L.jsGenerationHint}>
                {this.L.profile}{' '}
                <select data-testid="bw-js-execution-target" value={this.state.jsExecution} disabled={this.state.busy}
                    onChange={e => selectRuntimeProfile(e.target.value, jsExecution => this.setGenOpt({jsExecution}))}>
                    {renderRuntimeProfileChoices(javascriptProfiles.map(profile => ({
                        ...profile, label: this.L[profile.labelKey]
                    })))}
                </select>
            </label>
            {showDriverOptions && renderDriverOptions()}
        </> : (() => {
            const key = primary.run.length ? runChoiceKey : 'download:' + language + ':' + (codeDevice || '');
            const choice = actionChoice(key, genericProfiles);
            const pascal = pascalDocument?.pascal;
            const engines = pascal && [...new Set(['ack', 'pascal-p5', 'gpascal', pascal.engine, ...Object.keys(pascal.drafts || {})])];
            return <>
                {pascal && <label>
                    {german ? 'Dialekt' : 'Dialect'}{' '}
                    <select data-testid="bw-pascal-engine" value={pascal.engine}
                        disabled={engines.length === 1 || this.state.busy || (this.state.running && !pascalP5)}
                        onChange={event => {
                            const engine = event.target.value;
                            this.setState(state => ({...this.codeDocumentState(selectPascalEngine(this.codeDocumentSnapshot(state), engine)),
                                output: null, status: ''}));
                        }}>
                        {engines.map(engine => <option key={engine} value={engine}>
                            {engine === 'ack' ? 'ACK Pascal' : engine === 'gpascal' ? 'G-Pascal' :
                                engine === 'pascal-p5' ? 'Pascal-P5 1.4' : engine}
                        </option>)}
                    </select>
                </label>}
                {gPascal && <label>
                    {german ? 'Lokales v4.07-ROM laden' : 'Load local v4.07 ROM'}{' '}
                    <input type="file" accept=".bin,.rom" data-testid="bw-gpascal-rom" disabled={this.state.busy}
                        onChange={event => {
                            const file = event.target.files?.[0];
                            event.target.value = '';
                            if (file) this.importGPascalRom(file);
                        }} />
                </label>}
                {pascal?.provider && (pascal.engine === 'ack' && ['standalone-pascal', ACK_PASCAL_C89_PROVIDER].includes(pascal.provider) ?
                    <label>{german ? 'Bibliothek' : 'Library provider'}{' '}
                        <select data-testid="bw-pascal-provider" value={pascal.provider}
                            disabled={this.state.busy || this.state.running || pascal.engine !== 'ack'}
                            onChange={event => this.changePascalCrcProvider(event.target.value)}>
                            <option value="standalone-pascal">CrispLib · Standalone Pascal</option>
                            <option value={ACK_PASCAL_C89_PROVIDER} disabled={!this.state.pascalC89Available}>
                                {this.state.pascalC89Available ? 'CrispLib · C89' : german ?
                                    'CrispLib · C89 (ACK EM44 Pascal-C v1 erforderlich)' :
                                    'CrispLib · C89 (requires ACK EM44 Pascal C v1)'}
                            </option>
                        </select>
                    </label> : <span data-testid="bw-pascal-provider">
                        {pascal.provider === 'standalone-pascal' ? 'CrispLib · Standalone Pascal' : pascal.provider}
                    </span>)}
                {pascalRefusal && <span role="status">{pascalRefusal}</span>}
                <label>{ackBasicActive ? (german ? 'Ziel' : 'Target') : this.L.profile}{' '}
                    <select data-testid={`bw-${language}-profile`} value={choice?.id || ''}
                        disabled={(this.state.busy && !libraryBuildCanCancel) || this.state.running || (!choice && !machineProfiles.length)}
                        onChange={event => selectRuntimeProfile(event.target.value, selected => this.setCodeActionPreference(key, selected))}>
                        {pascalRefusal && !genericProfiles.some(item => item.id === choice?.id) &&
                            <option value={choice?.id || ''}>{choice?.label || pascalRefusal}</option>}
                        {!choice && <option value="">{german ? 'Kein Compiler für diese Maschine' : 'No compiler for this machine'}</option>}
                        {renderRuntimeProfileChoices(genericProfiles)}
                    </select>
                </label>
                {language === 'c' && codeDevice === 'riscv32' && <label title={this.L.runCRiscvRouteTitle}>
                    Compiler{' '}
                    <select value={this.state.riscvCRoute}
                        data-testid={menu ? "bw-riscv-c-route-menu" : "bw-riscv-c-route"}
                        onChange={e => this.setState({riscvCRoute: e.target.value})} disabled={this.state.busy}>
                        <option value="browser">{this.L.runCRiscvRouteBrowser}</option>
                        <option value="server" disabled={!RISCV_CC_ENDPOINT || !remoteToolchainsAllowed()}>
                            {this.L.runCRiscvRouteServer}
                        </option>
                    </select>
                </label>}
            </>;
        })();
        const profileInMenu = Boolean(this.state[collapseKey]);
        const profileOptions = profileKind && renderProfileOptions(profileInMenu,
            hasBasicOptions ? renderBasicOptions() : hasAsmOptions ? renderAsmOptions(profileInMenu) :
                profileKind === 'python' ? renderPythonOptions() :
                    profileKind === 'sql' ? renderSqlProfile() : profileKind === 'logo' ? renderLogoProfile() :
                        renderRuntimeOptions(profileInMenu));
        const profileOptionsInMenu = profileKind && profileInMenu ? {
            label: german ? `${profileName}-Optionen` : `${profileName} options`,
            content: profileOptions
        } : null;
        const editorReadOnly = !TWO_WAY.has(this.state.lang) && !EDITABLE_ONE_WAY(this.state.lang, this.state.asmMode) || academyReadOnly;
        const codeTools = <>
            {this.renderCodeIdeEditTools(editorReadOnly, this.state.codeBarTier === 0)}
            {this.renderCodeInfo(machine)}
            {this.renderActionMenu(csel, () => controls, renderLanguages, machine, renderDeviceSelect, profileOptionsInMenu, {
                editorReadOnly: this.state.codeBarTier > 0 ? editorReadOnly : null,
                downloads: this.state.codeBarTier > 1 ? downloadOptions : null
            })}
        </>;
        const maximizeButton = <button type="button" onClick={() => this.toggleMaximize()}
            style={{...csel, cursor: 'pointer', minWidth: 24, alignSelf: 'center'}}
            title={max ? this.L.restoreTitle : this.L.maximizeTitle}
            aria-label={max ? this.L.restoreTitle : this.L.maximizeTitle}
            aria-pressed={max} data-testid="bw-editor-maximize">
            {max ? '⇲' : '⊞'}
        </button>;
        const compactToolsSlot = compactCode && this.props.isVisible !== false ?
            document.querySelector('[data-bw-code-compact-tools]') : null;
        const renderCodeExamplePicker = compact => this.renderExamplePicker(compact,
            this.activeCodeMachine(), machine || this.state.lang,
            actionChoice(runChoiceKey, primary.run)?.id);
        const authoredText = this.activeCode();
        const editorText = language === 'pascal' ? pascalEditorText(authoredText) : authoredText;
        const onEditorChange = text => this.setActiveCode(language === 'pascal' ?
            applyPascalEditorText(authoredText, text) : text);
        const compactTools = <div data-code-max-tools>
            {renderLanguages(false, true)}
            {toolbarActions}
            {renderCodeExamplePicker(true)}
            {codeTools}
            {maximizeButton}
        </div>;
        return (
            <div style={{...wrap, position: 'relative'}} data-testid="bw-code-editor" onKeyDown={this.onCodeIdeKeyDown}
                ref={node => {
                    this._committedCodeRun = node ? {language, device: codeDevice, choice: actionChoice(runChoiceKey, primary.run)} : null;
                    this.observeCodeBar(node);
                }}
                data-code-operation-status={this.state.status || undefined} data-code-editor-maximized={max || undefined}>
                {!machine && <input type="file" hidden accept=".out,.em,.em22,.em24,.em44,application/octet-stream"
                    data-testid="bw-linked-ack-image-file" ref={input => { this.linkedAckImagePicker = input; }}
                    onChange={event => {
                        const file = event.target.files[0];
                        event.target.value = '';
                        this.openCodeArtifact(file);
                    }} />}
                {!machine && <input type="file" hidden data-testid="bw-native-code-program-file"
                    ref={input => { this.nativeCodeProgramPicker = input; }}
                    onChange={event => {
                        const file = event.target.files[0];
                        event.target.value = '';
                        this.openCodeArtifact(file, 'native-program');
                    }} />}
                {this.compiledWasmDisplay() && <input type="file" hidden accept=".wasm,application/wasm"
                    data-testid="bw-compiled-wasm-file" ref={input => { this.compiledWasmPicker = input; }}
                    onChange={event => {
                        const file = event.target.files[0];
                        event.target.value = '';
                        this.openCompiledWasmApplication(file);
                    }} />}
                {codeDevice === PDP11_DEVICE && <input type="file" hidden accept=".dsk"
                    data-testid="bw-pdp11-disk-file" ref={input => { this.pdp11DiskPicker = input; }}
                    onChange={event => {
                        const file = event.target.files[0];
                        event.target.value = '';
                        this.loadPdp11Disk(file);
                    }} />}
                <style>{`
                    [data-code-language-tab] [data-code-language-icon] {display:none}
                    [data-testid="bw-basic-options-row"] {
                        container: bw-basic-options / inline-size;
                        flex-wrap: nowrap !important;
                        gap: 6px !important;
                        overflow-x: auto;
                    }
                    [data-testid="bw-basic-options-row"] > label:first-child {min-width: 0}
                    [data-testid="bw-basic-options-row"] > label:first-child > select {
                        min-width: 0; max-width: 100%; text-overflow: ellipsis;
                    }
                    [data-basic-toggle] {
                        position: relative; display: inline-flex; flex: 0 0 auto; align-items: center;
                        justify-content: center; gap: 4px; min-width: 24px; min-height: 24px;
                        padding: 2px 4px; border: 1px solid #cbd5e1; border-radius: 4px;
                    }
                    [data-basic-toggle]:has(input:checked) {background: #e8ddff; border-color: #8251d7}
                    [data-basic-toggle]:has(input:focus-visible) {outline: 2px solid #5b38aa}
                    [data-basic-toggle]:has(input:disabled) {opacity: .6}
                    [data-basic-toggle] > input {position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: pointer}
                    @container bw-basic-options (max-width: 780px) {
                        [data-basic-option-label] {display: none}
                    }

                    @container bw-code-toolbar (max-width: 940px) {
                        [data-code-language-tab] [data-code-language-full] {display:none}
                        [data-code-language-tab] [data-code-language-icon] {display:inline}
                    }
                    @container bw-code-toolbar (max-width: 830px) {
                        [data-testid="bw-code-examples-trigger"] [data-code-examples-label] {display:none}
                        [data-testid="bw-code-action-row"] {display:none !important}
                    }
                    @container bw-code-toolbar (max-width: 540px) {
                        [data-testid="bw-device-picker-trigger"], [data-testid="bw-device-select"] {max-width: 92px !important}
                    }
                `}</style>
                {usesMacDevicePicker && this.renderMacDevicePicker(selectedMachine || codeDevice || '', picoBasicMachine)}
                {compactCode ? (compactToolsSlot ? createPortal(compactTools, compactToolsSlot) : compactTools) :
                    <ScrollRow testId="bw-lang-row" label={this.L.toolbarLabel} mouseScroll
                        style={{marginBottom: -1, container: 'bw-code-toolbar / inline-size'}} scrollerStyle={{paddingBottom: 1, userSelect: 'none', scrollbarWidth: 'auto'}}
                        trailing={<>{toolbarActions}{codeTools}{maximizeButton}</>}>
                        {renderDeviceSelect(false)}
                        {renderCodeExamplePicker(this.state.codeBarTier > 0)}
                        {renderLanguages(false)}
                        {blockActions}
                        {machine === 'cardiac' && !this.state.actionsOpen && <div ref={this.props.onCardiacToolsSlot}
                            data-cardiac-tools-slot />}
                    </ScrollRow>}
                {!profileInMenu && profileOptions}
                {this.props.isVisible !== false && this.state.showCatalogFull && this.renderCatalogControl(true)}
                {this.renderAcademyPanel()}
                {this.renderBlinkMachinePicker()}
                {this.renderCodeTargetDialog()}
                {this.renderCodeIde()}
                {this.renderPdp11DiskDialog()}
                {this.state.microtronicActive ? (
                    <div style={{minHeight: 0, overflow: 'auto'}} ref={node => { this.machineCodeRoot = node; }}>
                        <React.Suspense fallback={null}>
                            <MicrotronicSurface vm={this.props.vm} partId={this.state.microtronicPartId} variant="code"
                                locale={this.props.locale} Editor={CMEditor} exampleRequest={this.state.trainerExampleRequest} />
                        </React.Suspense>
                    </div>
                ) : this.state.kim1Active ? (
                    <div style={{minHeight: 0, overflow: 'auto'}} ref={node => { this.machineCodeRoot = node; }}>
                        <React.Suspense fallback={null}>
                            <Kim1Surface vm={this.props.vm} partId={this.state.kim1PartId} variant="code"
                                locale={this.props.locale} Editor={CMEditor} exampleRequest={this.state.trainerExampleRequest} />
                        </React.Suspense>
                    </div>
                ) : this.state.cardiacActive ? (
                    <div ref={this.props.onCardiacCodeSlot} data-cardiac-language-pane
                        style={{flex: 1, minHeight: 0, overflow: 'auto'}} />
                ) : this.state.cp1Active ? (
                    <div ref={this.props.onCp1CodeSlot} data-cp1-language-pane
                        style={{flex: 1, minHeight: 0, overflow: 'auto'}} />
                ) : <React.Fragment>
                {ownedConsoleSource ? (
                    <div data-testid="bw-code-conversion-limit" role="status"
                        style={{padding: '5px 10px', marginTop: 4, background: '#fff8e1', border: '1px solid #f0c36d',
                            borderRadius: 6, color: '#5d4300', fontSize: 12, lineHeight: 1.4, flexShrink: 0}}>
                        {this.L.jsConsoleHint}
                    </div>
                ) : null}
                {this.state.showMatrix && !max && this.renderMatrixPanel()}

                {codeDevice === PDP11_DEVICE && <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                    <button type="button" data-testid="bw-pdp11-load-disk"
                        onClick={() => this.setState({showPdp11DiskDialog: true})}
                        disabled={this.state.busy || this.state.running || this.state.pdp11DiskDownloading}
                        style={actionBtn}>
                        {this.state.pdp11DiskDownloading ? (german ? 'Abbild wird geladen…' : 'Downloading disk…') :
                            this.state.pdp11DiskLoaded ? (german ? 'UNIX-V7-Abbild wechseln' : 'Change UNIX V7 disk') :
                                (german ? 'UNIX-V7-Abbild laden' : 'Load UNIX V7 disk')}
                    </button>
                    {this.state.pdp11DiskLoaded && <span data-testid="bw-pdp11-disk-loaded">unix_v7_rl.dsk</span>}
                </div>}

                {this.state.lang === 'micropython' && !max && (
                    <div style={{display: 'flex', gap: 16, padding: '6px 12px', background: '#f0fdf4', border: '1px solid #bbf7d0', borderTop: 'none', fontSize: 13, alignItems: 'center'}}
                        data-testid="bw-micropython-bar">
                        <span style={{color: '#166534'}}>
                            {this.state.importedPython ? this.L.micropythonImported : this.L.micropythonReadonly}
                        </span>
                        <span style={{flex: 1}} />
                        {/* Debug granularity: block-level (marker, stock firmware) or
                            line-level (settrace, debug firmware). User's choice, persisted. */}
                        <div style={{display: 'inline-flex', border: '1px solid #a855f7', borderRadius: 6, overflow: 'hidden'}}
                            data-testid="bw-microbit-debug-level">
                            {['block', 'line'].map(lv => (
                                <button key={lv} type="button"
                                    aria-label={lv === 'line' ? this.L.debugLevelLine : this.L.debugLevelBlock}
                                    aria-pressed={this.state.debugLevel === lv}
                                    onClick={() => this._setDebugLevel(lv)}
                                    title={lv === 'line' ? this.L.debugLineHint : this.L.debugBlockHint}
                                    style={{padding: '3px 10px', border: 'none', cursor: 'pointer', fontSize: 11, fontWeight: 600,
                                        background: this.state.debugLevel === lv ? '#7c3aed' : '#faf5ff',
                                        color: this.state.debugLevel === lv ? '#fff' : '#7c3aed'}}
                                    data-testid={`bw-microbit-debug-level-${lv}`}>
                                    <span aria-hidden="true">{lv === 'line' ? '≡' : '▣'}</span>
                                </button>
                            ))}
                        </div>
                        <button type="button"
                            onClick={() => this.flashMicrobitSimDebug()}
                            disabled={this.state.busy || !this.state.buffers.micropython.trim() || /^# ===/.test(this.state.buffers.micropython)}
                            style={{padding: '4px 12px', borderRadius: 6, border: '1px solid #a855f7',
                                cursor: 'pointer', fontWeight: 600, fontSize: 12,
                                background: '#faf5ff', color: '#7c3aed'}}
                            data-testid="bw-microbit-debug">
                            {this.L.debugOnSimulator}
                        </button>
                        <button type="button"
                            onClick={() => this.flashMicrobitSim()}
                            title={pickLocale(this.props.locale) === 'de' ? 'Im Simulator ausführen' : 'Run on Simulator'}
                            disabled={this.state.busy || !this.state.buffers.micropython.trim() || /^# ===/.test(this.state.buffers.micropython)}
                            style={{padding: '4px 12px', borderRadius: 6, border: 'none',
                                cursor: 'pointer', fontWeight: 600, fontSize: 12,
                                background: 'linear-gradient(135deg,#16a34a,#15803d)', color: '#fff'}}
                            data-testid="bw-microbit-flash">
                            {this.L.runOnSimulator}
                        </button>
                        {/* Flash straight to the board over WebUSB (N9) —
                            shown only where WebUSB exists; the handler refuses
                            by name when no probe is granted. */}
                        {typeof navigator !== 'undefined' && navigator.usb ? (
                            <button type="button"
                                onClick={this.flashMicrobitViaSwd}
                                disabled={this.state.busy || !this.state.buffers.micropython.trim() || /^# ===/.test(this.state.buffers.micropython)}
                                title={this.L.microbitFlashTitle}
                                style={{padding: '4px 12px', borderRadius: 6, border: '1px solid #0ea5e9',
                                    cursor: 'pointer', fontWeight: 600, fontSize: 12,
                                    background: '#f0f9ff', color: '#0369a1'}}
                                data-testid="bw-microbit-flash-webusb">
                                {this.L.microbitFlash}
                            </button>
                        ) : null}
                    </div>
                )}
                {this.state.lang === 'pseudocode' && this.currentDevice() === 'arcade' ? (() => {
                    const items = animationResourceMenuItems(this.props.vm.runtime.bwArcadeAnimationResources, this.props.vm.runtime);
                    if (!items.length) return null;
                    const id = items.some(item => item.value === this.state.animationResourceId) ?
                        this.state.animationResourceId : items[0].value;
                    const de = pickLocale(this.props.locale) === 'de';
                    const ready = !this.state.busy;
                    // One compact row: picker plus an Insert menu, so the three
                    // insert actions take no toolbar width until asked for.
                    const insert = kind => {
                        this.setState({animationMenuOpen: false});
                        this.insertAnimationResource(kind, id);
                    };
                    const item = {whiteSpace: 'nowrap'};
                    return <div data-testid="bw-code-animation-resources"
                        style={{display: 'flex', gap: 6, alignItems: 'center', flexWrap: 'wrap', margin: '4px 0'}}>
                        <label title={this.L.animationLabel}>🎞{' '}
                            <select data-testid="bw-code-animation-picker" value={id} aria-label={this.L.animationLabel}
                                onChange={event => this.setState({animationResourceId: event.target.value})}>
                                {items.map(entry => <option key={entry.value} value={entry.value}>{entry.text}</option>)}
                            </select>
                        </label>
                        <button type="button" disabled={!ready} data-testid="bw-code-animation-insert-menu"
                            aria-haspopup="menu" aria-expanded={this.state.animationMenuOpen ? 'true' : 'false'}
                            onClick={() => this.setState(state => ({animationMenuOpen: !state.animationMenuOpen}))}>
                            {de ? 'Einfügen ▾' : 'Insert ▾'}</button>
                        {this.state.animationMenuOpen && ready ? (
                            // Inline while open: an overlay here sat under the tab row,
                            // which then took the clicks (arcade animation gate).
                            <div role="menu" data-testid="bw-code-animation-insert-items"
                                style={{display: 'inline-flex', gap: 4, flexWrap: 'wrap'}}>
                                <button type="button" role="menuitem" style={item}
                                    data-testid="bw-code-animation-insert-frames" onClick={() => insert('frames')}>
                                    {de ? 'Bilder einfügen' : 'Insert frames'}</button>
                                <button type="button" role="menuitem" style={item}
                                    title={de ? 'Jeder Aufruf erzeugt neue Bilder und ein neues Array.' : 'Each call creates new images and a new array.'}
                                    data-testid="bw-code-animation-insert-fresh" onClick={() => insert('fresh')}>
                                    {de ? 'Frische Bilder einfügen' : 'Insert fresh frames'}</button>
                                <button type="button" role="menuitem" style={item}
                                    data-testid="bw-code-animation-insert-interval" onClick={() => insert('interval')}>
                                    {de ? 'Intervall einfügen' : 'Insert interval'}</button>
                            </div>
                        ) : null}
                    </div>;
                })() : null}
                {this.state.revealed ? (
                    <React.Suspense fallback={
                        <FallbackEditor
                        value={editorText}
                        onChange={onEditorChange}
                        readOnly={!TWO_WAY.has(this.state.lang) && !EDITABLE_ONE_WAY(this.state.lang, this.state.asmMode) || academyReadOnly}
                    />
                    }>
                        <CMEditor
                            ref={this.captureCodeIdeEditor}
                            value={editorText}
                            onChange={onEditorChange}
                            readOnly={!TWO_WAY.has(this.state.lang) && !EDITABLE_ONE_WAY(this.state.lang, this.state.asmMode) || academyReadOnly}
                            lang={this.state.lang}
                            isVisible={this.props.isVisible}
                            sourceIdentity={this.ideEditorIdentity()}
                            highlightedLine={this.codeIdeSourceMatches() && this.state.ideSnapshot.line ? this.state.ideSnapshot.line :
                                this.state.ideHighlightIdentity === this.ideEditorIdentity() ? this.state.ideHighlightedLine : null}
                            onCursorChange={this.onCodeIdeCursor}
                            {...(this.codeSourceDebugLanguage() && !this.state.libraryProgram ? {
                                breakpoints: this.state.ideBreakpoints,
                                breakpointBindings: this.codeIdeSourceMatches() ? this.state.ideSnapshot.breakpoints : undefined,
                                onBreakpointsChange: this.onCodeIdeBreakpoints
                            } : {})}
                        />
                    </React.Suspense>
                ) : (
                    /* Hidden tab: the textarea stands in and CodeMirror is not fetched. */
                    <FallbackEditor
                        value={editorText}
                        onChange={onEditorChange}
                        readOnly={!TWO_WAY.has(this.state.lang) && !EDITABLE_ONE_WAY(this.state.lang, this.state.asmMode) || academyReadOnly}
                    />
                )}

                {this.renderCircuitOffer()}

                {this.state.showArt && (
                <div style={{margin: '12px 0 4px', padding: 12, background: '#f8fafc', border: '1px solid #e2e8f0', borderRadius: 8}}>
                    <p style={{margin: '0 0 8px'}}>
                        {pickLocale(this.props.locale) === 'de' ? (
                            <React.Fragment>
                                Lade eine oder mehrere <code>.svg</code>-Dateien hoch und ordne jede unten in der Tabelle
                                einem Sprite aus deinem Pseudocode zu. Bei <strong>⇦ Zu Blöcken</strong> wird jedes SVG als
                                Kostüm dieses Sprites eingebacken — <em>ersetzen</em> tauscht das Kostüm, <em>als Bild
                                hinzufügen</em> ergänzt eines für Animation.
                            </React.Fragment>
                        ) : (
                            <React.Fragment>
                                Upload one or more <code>.svg</code> files, then associate each with a sprite from your
                                pseudocode in the table below. On <strong>⇦ To blocks</strong>, every SVG is baked
                                in as that sprite&apos;s costume — <em>replace</em> swaps its costume, <em>add as frame</em>
                                appends one for animation.
                            </React.Fragment>
                        )}
                    </p>
                    <input type="file" accept=".svg,image/svg+xml" multiple onChange={this.handleFiles} />
                    {this.state.uploads.length > 0 && (() => {
                        const sprites = this.spriteNames();
                        const th = {textAlign: 'left', padding: '6px 8px', borderBottom: '2px solid #e2e8f0', fontSize: 12, opacity: .75};
                        const td = {padding: '6px 8px', borderBottom: '1px solid #eef2f7', verticalAlign: 'middle'};
                        return (
                            <table style={{borderCollapse: 'collapse', width: '100%', marginTop: 10}}>
                                <thead><tr>
                                    <th style={th}>{this.L.svgFile}</th>
                                    <th style={th}>{this.L.sprite}</th>
                                    <th style={th}>{this.L.mode}</th>
                                    <th style={th} />
                                </tr></thead>
                                <tbody>
                                    {this.state.uploads.map((u, i) => (
                                        <tr key={i}>
                                            <td style={td}>
                                                <div style={{display: 'flex', gap: 8, alignItems: 'center'}}>
                                                    <img src={`data:image/svg+xml,${encodeURIComponent(u.svg)}`} alt=""
                                                        style={{width: 36, height: 36, objectFit: 'contain', background: '#fff',
                                                            border: '1px solid #e2e8f0', borderRadius: 6, flexShrink: 0}} />
                                                    <span style={{fontSize: 12, opacity: .7, wordBreak: 'break-all'}}>{u.filename}</span>
                                                </div>
                                            </td>
                                            <td style={td}>
                                                <select value={u.sprite} onChange={e => this.setUpload(i, {sprite: e.target.value})}
                                                    style={{padding: '4px 8px', borderRadius: 6,
                                                        border: `1px solid ${u.sprite ? '#cbd5e1' : '#f0a0a0'}`, minWidth: 130}}>
                                                    <option value="">{this.L.chooseSprite}</option>
                                                    {sprites.map(n => <option key={n} value={n}>{n}</option>)}
                                                    {u.sprite && !sprites.includes(u.sprite) &&
                                                        <option value={u.sprite}>{u.sprite} ({this.L.notInCode})</option>}
                                                </select>
                                            </td>
                                            <td style={td}>
                                                <select value={u.mode} onChange={e => this.setUpload(i, {mode: e.target.value})}
                                                    style={{padding: '4px 6px', borderRadius: 6, border: '1px solid #cbd5e1'}}>
                                                    <option value="replace">{this.L.replaceCostume}</option>
                                                    <option value="add">{this.L.addFrame}</option>
                                                </select>
                                            </td>
                                            <td style={td}>
                                                <button onClick={() => this.removeUpload(i)}
                                                    style={{border: 'none', background: 'none', cursor: 'pointer', fontSize: 16}}>✕</button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        );
                    })()}
                    {this.state.uploads.length > 0 && this.spriteNames().length === 0 && (
                        <p style={{margin: '8px 0 0', fontSize: 12, color: '#b45309'}}>
                            {pickLocale(this.props.locale) === 'de' ? (
                                <React.Fragment>
                                    Noch keine <code>SPRITE</code>-Deklarationen im Pseudocode gefunden — füge eine hinzu
                                    (z.&nbsp;B. <code> SPRITE Player:</code>), um ein SVG damit zu verknüpfen.
                                </React.Fragment>
                            ) : (
                                <React.Fragment>
                                    No <code>SPRITE</code> declarations found in your pseudocode yet — add one (e.g.
                                    <code> SPRITE Player:</code>) to associate an SVG with it.
                                </React.Fragment>
                            )}
                        </p>
                    )}
                    {this.state.uploads.length > 0 && (() => {
                        const unassigned = this.state.uploads.filter(u => !u.sprite).length;
                        return (
                            <div style={{marginTop: 12, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap'}}>
                                <button type="button"
                                    onClick={() => { this.setState({showArt: false}); this.compile(); }}
                                    disabled={this.state.busy || unassigned > 0 || !this.activeCode().trim()}
                                    title={unassigned > 0 ?
                                        this.L.applyTitle(unassigned) :
                                        this.L.applyReady}
                                    style={{...btn, background: unassigned > 0 ?
                                        '#cbd5e1' : 'linear-gradient(135deg,#3aa76d,#2d8a58)'}}>
                                    {this.L.apply}
                                </button>
                                <button type="button" onClick={() => this.setState({showArt: false})}
                                    title={this.L.doneTitle}
                                    style={{...btn, background: '#f1f5f9', color: '#334155', border: '1px solid #cbd5e1'}}>
                                    {this.L.done}
                                </button>
                                {unassigned > 0 && (
                                    <span style={{fontSize: 12, color: '#b45309'}}>
                                        {this.L.needSprite(unassigned)}
                                    </span>
                                )}
                            </div>
                        );
                    })()}
                </div>
                )}

                {this.state.spike3Log && this.state.spike3Log.length ? (
                    <div data-testid="bw-spike3-console" role="log" aria-label={this.L.spike3Console}
                        style={{marginTop: 6, maxHeight: 140, overflowY: 'auto', flexShrink: 0, padding: '4px 8px',
                            background: '#101820', color: '#e6edf3', borderRadius: 6,
                            font: '12px ui-monospace,SFMono-Regular,Menlo,monospace'}}>
                        <div style={{display: 'flex', justifyContent: 'space-between', color: '#8b98a5', marginBottom: 2}}>
                            <span>{this.L.spike3Console}</span>
                            <button type="button" onClick={() => this.setState({spike3Log: []})}
                                style={{background: 'none', border: 'none', color: '#8b98a5', cursor: 'pointer', padding: 0}}>
                                {this.L.spike3Clear}
                            </button>
                        </div>
                        {this.state.spike3Log.map((entry, i) => (
                            <div key={i} data-kind={entry.kind} style={{whiteSpace: 'pre-wrap',
                                color: entry.kind === 'err' ? '#ff8787' : entry.kind === 'note' ? '#ffd43b' : '#e6edf3'}}>
                                {entry.text}
                            </div>
                        ))}
                    </div>
                ) : null}

                {/* VDU terminal for BBC BASIC — renders DRAW/MOVE/PLOT graphics */}
                {showBasicVdu ? (
                    <React.Suspense fallback={null}>
                        <VduTerminal output={this.state.basicRawOutput} resetKey={this.state.basicOutputRunId} />
                    </React.Suspense>
                ) : null}
                {this.state.crispBasicActive && this.state.basicInputMethod ? (
                    <form onSubmit={event => this.sendCrispBasicInput(event)}
                        style={{display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, padding: '8px 0'}}
                        data-testid="bw-crispbasic-input-form">
                        <label style={{display: 'flex', alignItems: 'center', gap: 8}}>
                            {this.state.basicInputMethod === 'key' ? this.L.basicInputKey : this.L.basicInputLine}
                            <input type="text" value={this.state.basicInputValue}
                                maxLength={this.state.basicInputMethod === 'key' ? 1 : 4096}
                                onChange={event => this.setState({basicInputValue: event.target.value, basicInputError: ''})}
                                autoComplete="off" spellCheck={false} data-testid="bw-crispbasic-input" />
                        </label>
                        <button type="submit" data-testid="bw-crispbasic-send">{this.L.basicInputSend}</button>
                        <button type="button" onClick={() => this.endCrispBasicInput()}
                            data-testid="bw-crispbasic-end-input">{this.L.basicInputEnd}</button>
                        {this.state.basicInputError ? <span role="alert" style={{color: '#b91c1c'}}>{this.state.basicInputError}</span> : null}
                    </form>
                ) : null}
                {this.state.lang === 'basic' && this.state.basicDiagnostic ? (
                    <div role="alert" style={{padding: '8px 12px', color: '#991b1b', background: '#fef2f2',
                        border: '1px solid #fecaca', borderRadius: 6, overflowWrap: 'anywhere'}}
                        data-testid="bw-crispbasic-diagnostic">
                        {this.state.basicDiagnostic.message}
                    </div>
                ) : null}
                {arduboySourceMismatch && <div role="status" data-testid="bw-code-source-target-mismatch"
                    style={{padding: '6px 10px', color: '#92400e', background: '#fffbeb'}}>
                    {this.L.arduboySourceTarget}
                </div>}
                {this.state.lang === 'sql' && this.selectedSqlProfile() === 'sqlite-in-app' && this.state.sqliteResult &&
                    <section data-testid="bw-sqlite-results" aria-live="polite"
                        style={{marginTop: 8, maxHeight: 220, overflow: 'auto', flexShrink: 0}}>
                        {this.state.sqliteResult.tables.map((table, i) => <table key={i}
                            style={{borderCollapse: 'collapse', marginBottom: 8}}>
                            <thead><tr>{table.columns.map((column, j) => <th key={j} scope="col"
                                style={{textAlign: 'left', padding: '4px 8px', borderBottom: '1px solid #94a3b8'}}>{column}</th>)}</tr></thead>
                            <tbody>{table.rows.map((row, j) => <tr key={j}>{row.map((cell, k) =>
                                <td key={k} style={{padding: '3px 8px'}}>{cell === null ? <em>NULL</em> : cell}</td>)}</tr>)}</tbody>
                        </table>)}
                        {!this.state.sqliteResult.tables.length && (german ? 'SQL ausgeführt.' : 'SQL completed.')}
                        {this.state.sqliteResult.truncated &&
                            <div>{german ? 'Ergebnisanzeige gekürzt.' : 'Result display truncated.'}</div>}
                    </section>}
                {this.state.output != null && !showBasicVdu ? (
                    <pre data-testid={['basic', 'fe', 'tcl'].includes(this.state.lang) ? `bw-${this.state.lang}-output` : 'bw-code-output'}
                        style={{marginTop: 10, padding: 12, background: '#0c3a44', color: '#c7f0e0', borderRadius: 8,
                        fontFamily: 'monospace', fontSize: 13, maxHeight: 220, overflow: 'auto', whiteSpace: 'pre-wrap'}}>
                        {this.state.output || '…'}
                    </pre>
                ) : null}
                {this.state.codeRunLabel ? (
                    <div role="status" style={{fontSize: 12, color: '#475569'}}>{this.state.codeRunLabel}</div>
                ) : null}
                {codeInput ? (
                    <form onSubmit={event => this.submitCodeInput(event, codeInput)} data-testid="bw-code-input"
                        style={{display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginTop: 8}}>
                        <label htmlFor="bw-code-input-answer" style={{whiteSpace: 'pre-wrap', overflowWrap: 'anywhere'}}>
                            {codeInput.prompt || this.L.codeInput}
                        </label>
                        <input id="bw-code-input-answer" type="text" autoFocus autoComplete="off" maxLength={65536}
                            value={this.state.codeInputValue}
                            onChange={event => {
                                const value = event.target.value;
                                this.setState(state => state.codeInput === codeInput ? {codeInputValue: value} : null);
                            }} />
                        <button type="submit" style={actionBtn}>{this.L.codeInputSend}</button>
                        <button type="button" onClick={this._onExplicitStopCodeRun} style={actionBtn}>{this.L.stop}</button>
                    </form>
                ) : null}
                </React.Fragment>}
            </div>
        );
    }
}

PseudocodeImporter.propTypes = {
    circuitCodeExample: PropTypes.object,
    academyRequest: PropTypes.shape({lessonId: PropTypes.string, activityId: PropTypes.string,
        requestId: PropTypes.oneOfType([PropTypes.number, PropTypes.string]), resume: PropTypes.bool}),
    onAcademyRequestHandled: PropTypes.func,
    onCp1CodeSlot: PropTypes.func,
    onCp1ToolsSlot: PropTypes.func,
    onCardiacCodeSlot: PropTypes.func,
    onCardiacToolsSlot: PropTypes.func,
    vm: PropTypes.shape({loadProject: PropTypes.func, toJSON: PropTypes.func}).isRequired,
    locale: PropTypes.string,
    // Whether this tab is the selected one. Gates the CodeMirror chunk and the
    // example sources; see the comment above CMEditor. Defaults to visible so a
    // host that does not manage tabs gets the full editor.
    isVisible: PropTypes.bool,
    pendingBundleDetail: PropTypes.shape({}),
    onPendingBundleHandled: PropTypes.func,
    onReady: PropTypes.func,
    // Injected by connect() with no mapDispatchToProps. Declared so the refusal
    // alert is not a silent prop-types warning in development.
    dispatch: PropTypes.func,
    exportProjectTitle: PropTypes.string
};

PseudocodeImporter.defaultProps = {
    academyRequest: null,
    onAcademyRequestHandled: () => {},
    isVisible: true,
    pendingBundleDetail: null,
    onPendingBundleHandled: () => {},
    onReady: () => {}
};

export default connect(state => ({
    vm: state.scratchGui.vm,
    locale: state.locales && state.locales.locale,
    // Only the Pascal desktop C export reads this; it names the downloaded ZIP.
    exportProjectTitle: state.scratchGui.projectTitle
}))(PseudocodeImporter);
