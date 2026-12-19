import React from 'react';
import {kim1T} from '../../lib/bw-machines/kim1-l10n.js';
import {KIM1_PASCAL_TARGET} from '../../lib/bw-machines/kim1-pascal-worksheet.js';
import {recordDiagnostic} from '../../lib/bw-diagnostic-log.js';
import {remoteMachineImagesAllowed, remoteToolchainsAllowed} from '../../lib/distribution-policy.js';
import {createPortal} from 'react-dom';
import {showDebuggerOnStage} from '../../lib/bw-debug/show-debugger-on-stage.js';

import {isMachinePickerBackdrop} from './machine-picker-view.js';
import {collectCodeNotices} from './code-notices.js';
import {collectCodeToolbarActions, runCodeActionFromFlag, selectCodeAction} from './code-toolbar-options.js';
import CodeIdeDebugControls, {CodeIdeEditMenuItems, CodeIdeEditTools, CodeIdeStyle, CodeIdeTargets} from './code-ide-toolbar.jsx';
import CodeIdeProblems from './code-ide-problems.jsx';
import {CodeProblemsSession, captureCodeProblemContext} from '../../lib/code-problems.js';
import {LLVM_ROUTE_ID, LLVM_PROFILES, LLVM_PRODUCER, LLVM_FILENAME, DEFAULT_LLVM_PROFILE, llvmProfile, llvmProfileForRoute, llvmBuildRequest, llvmProblemValue,
    llvmBuildSummary, runLlvmExport, llvmLibrarySupported, llvmSignatureAvailable, llvmNavigationAvailable} from '../../lib/llvm-wasm/llvm-route.js';
import {llvmPackRecord, llvmPackIdentity, createLlvmCompiler, installLlvmPack, inspectLlvmPack}
    from '../../lib/llvm-wasm/llvm-pack.js';
import {llvmRv32Available} from '../../lib/llvm-wasm/llvm-rv32.js';
import {compileMosWithLlvm, mosEaterDetail, mosPackRecord} from '../../lib/llvm-wasm/llvm-mos.js';

import {exportBasicForWasi, basicRuntimeError, BASIC_C_FILENAME} from '../../lib/llvm-wasm/llvm-basic.js';
import {compileStm32WithLlvm, stm32LabwiredDetail} from '../../lib/llvm-wasm/llvm-stm32.js';
import {firmwareLineDebugInfo, sdccSourceDebugInfo, sdccDataSymbols, sdccLocalSymbols, sourceDigest}
    from '../../lib/code-debug-info.js';
import {codeIdeOwnsRoute, codeIdeSessionFor} from '../../lib/code-ide-session.js';
import {codeIdeRouteSummary} from '../../lib/code-ide-routes.js';
import {editBasicLineNumbers} from '../../lib/basic-line-numbers.js';
import {Icon, Popup, toolStyles} from './sim-lab-toolbar.jsx';
import ScrollRow from './toolbar-scroll-row.jsx';
import {codeExportMenuScopes, toolbarActionApplies} from '../../lib/code-toolbar-actions.js';
import {makeCodeTargetOf} from '../../lib/bw-boards/model.js';
import {notifyEditorMenuActions, registerEditorMenuActions} from '../../lib/editor-menu-actions.js';
import {hasCardiacFace} from '../../lib/controller-machine-faces.js';
import {CARDIAC_WORKSPACE_KEY} from '../../lib/cardiac-project.js';

import {exampleControllerNames, installControllerLayout, retireExampleController, serializeControllerPanel} from '../../lib/controller-inputs.js';
import PropTypes from 'prop-types';
import {connect} from 'react-redux';
import {setProjectTitle} from '../../reducers/project-title';
import {closeAlertWithId, showStandardAlert} from '../../reducers/alerts';
import {DEVICE_CHIP_LABELS} from '../../lib/device-labels.js';
import {normalizeDeviceId} from '../../lib/example-bench.js';
import brickRobot from './brick-robot.svg';
import {IMPORT_ACCEPT, isImportableArtefact} from '../../lib/bw-makecode/accept.js';
import {isSpectrumAssemblyTarget, SPECTRUM_C_PROFILE} from '../../lib/bw-asm/spectrum-assembly.js';
import {M68K_SERIAL_LABEL, M68K_SERIAL_MACHINE} from '../../lib/bw-machines/m68k-terminal.js';
import {kim1BasicRunAvailable, KIM1_BASIC_PROFILE, KIM1_BASIC_RUN_ACTION} from '../../lib/bw-machines/kim1-basic.js';
// Static, not lazy: `_asmExamples()` is read during render, so it has to be
// synchronous — and the examples are a few KB of strings, not a chunk worth
// splitting.
import {
    asmPickerExamples, blinkChoices, blinkMachineLabel, blinkFamily, blinkSource
} from '../../lib/bw-asm/blink-machines.js';
import {isArduboySketch, sketchBoardFor} from '../../lib/bw-debug/arduino-sketch.js';
import {
    compiledBasicTarget, crispBasicAvrAvailable, crispBasicSourceTargets,
    crispBasicCpmAvailable, CRISPBASIC_CPM_PROFILE, crispBasicEmAvailable, crispBasicEmTargets,
    crispBasicConsoleRoute, CRISPBASIC_RISCV_PROFILE, prepareCrispBasicRiscv, crispBasicSpectrumProfile
} from '../../lib/crispbasic-compiler.js';
import {
    esp8266BasicRunAvailable, ESP8266_BASIC_PROFILE, ESP8266_BASIC_RUN_ACTION
} from '../../lib/bw-debug/esp8266-basic-firmware.js';
import {AVR_BASIC_RUN_ACTION, avrBasicRunAvailable} from '../../lib/bw-debug/avr-basic-firmware.js';
import {buildPybadgeBasic, pybadgeBasicRunAvailable, PYBADGE_BASIC_PROFILE, PYBADGE_BASIC_RUN_ACTION,
    PYBADGE_TFT_RUN_ACTION, PYBADGE_UART_SIM}
    from '../../lib/bw-debug/pybadge-compile.js';
import {buildCalliopeBasicFirmware, calliopeBasicRunAvailable, CALLIOPE_BASIC_BOARD, CALLIOPE_BASIC_PROFILE,
    CALLIOPE_BASIC_RUN_ACTION} from '../../lib/bw-debug/calliope-basic-firmware.js';
import {buildMicrobitBasicFirmware, microbitV2HexToElf, microbitBasicFirmwareAvailable, microbitBasicRunAvailable,
    microbitTftRunAvailable, microbitTftWiredRunAvailable, MICROBIT_BASIC_SOURCE_PROFILE, MICROBIT_BASIC_FIRMWARE_ACTION, MICROBIT_BASIC_RUN_ACTION,
    MICROBIT_TFT_RUN_ACTION, MICROBIT_TFT_WIRED_RUN_ACTION, MICROBIT_V2_LABWIRED_BOARD}
    from '../../lib/bw-debug/microbit-basic-firmware.js';
import {loadLabwired} from '../../lib/labwired-engine.js';
import {crispBasicZ80MachineConfig, crispBasicFirmwareProfilesForCircuit, exportCrispBasicCircuit, readCrispBasicFirmwareResult}
    from '../../lib/crisplib-basic-firmware.js';

import {asmEditorProfiles, selectedAsmEditorProfile, asmProfileEnabled} from '../../lib/bw-asm/editor-profiles.js';
import {stcRunFor} from '../../lib/bw-asm/stc-image.js';
import {STC_FIRMWARE_EXAMPLES, STC_FIRMWARE_ASSET_ROOT} from '../../lib/bw-asm/stc-firmware-examples.js';
import {asmRouteFor, asmTargetForDevice, ASM_DIALECTS, RISCV_CC_ENDPOINT} from '../../lib/bw-asm/assemble-route.js';
import {
    summarize as matrixSummary, explain as matrixExplain, DEVICE_GROUPS
} from '../../lib/bw-matrix/capabilities.js';
import {basic6502Cpu} from '../../lib/basic-6502-profiles.js';
import {liveActivities} from '../../lib/bw-basic/live-electron-activities.js';
import CodeExampleVariants from './code-example-variants.jsx';
import ElectronFiles from './electron-files.jsx';
import {cpcLearners} from '../../lib/bw-basic/electron-cpc-work.js';
import {openLearnerBook, recordsActivity} from '../../lib/bw-basic/z80-work.js';
import {
    basicProfileFor, basicProfilesFor, basicProfileChoices, basicProfileCompatible,
    compiledBoardBasicCanRun, COMPILED_BOARD_BASIC_RUN_ACTION,
    codeLanguageAvailable, hiddenCodeDrafts, picoBasicProfileForDialect, standaloneBasicDrafts,
    gwBasicProfile, basicProfileName, basicProfileAvailable, codeProfileLanguages, codeProfileMachines,
    codeProfileMachineOptions, codeLanguageRoutes, compiledWasmDisplayFor, directCProfile,
    javascriptProfiles, retroCodeTarget, ACK_BASIC_PROFILE, ackBasicAvailable, basicEditorLanguage,
    isSpectrumDevice, CRISPBASIC_SDL_ARCADE_ROUTE, crispBasicSdlAvailable
} from '../../lib/bw-matrix/code-languages.js';
import {
    lowerMachinePseudocode, machinePseudocodeProfileFor, nativeBenchBlocksDevice
} from '../../lib/machine-pseudocode.js';

import {libraryMedia, loadPicoBasicFirmware} from '../../lib/bw-machines/library-media.js';
import {GPASCAL_ACTION} from '../../lib/bw-machines/gpascal.js';

import {runMachineConfig} from '../../lib/bw-machines/run-machine.js';

import {resolveGuestDownloads} from '../../lib/bw-machines/guest-downloads.js';
import {logoStarter, readBerkeleyLogoCode} from '../../lib/bw-machines/berkeley-logo.js';
import {
    LOGO_BERKELEY_PROFILE, logoEmAvailable, logoEmLabel, logoEmProfile, logoEmTargetFor, logoEmTargets
} from '../../lib/logo-compact-compiler.js';
import {readSqliteCode, sqliteSandboxWorksheet, sqliteWorksheet} from '../../lib/bw-machines/sqlite-dos.js';
import {recordProjectEdit} from '../../lib/bw-undo-coordinator.js';

import {sketchBoardCircuit} from '../../lib/circuit-machine-switch.js';
import {
    ACK_PASCAL_C89_PROVIDER, ackPascalC89Available, ACK_SOURCE_LANGUAGES, ackRouteAvailable, ackRouteFor,
    ackInAppRoutes, ackAvailableRoutes, ackArtifactExportRoutes, ackArtifactFormat, ackProfileLabel,
    ackActionPrefix, isAckSourceLanguage, ackEntryFile, ackEmSourceDebuggable
} from '../../lib/bw-lang/ack.js';

import {PDP11_DEVICE, PDP11_LICENSE} from '../../lib/bw-lang/ack-pdp11.js';
import {ACK_8052_DEVICE} from '../../lib/bw-lang/ack-8052.js';

import {
    cowgolCompilerAvailable, cowgolTargetForDevice, cowgolInAppAvailable, cowgolRunProfileFor,
    cowgolExampleRunProfile, cowgolCompilerLabel, cowgolApplicationAvailable, isCowgolEmTarget,
    cowgolEmExportRoute, cowgolEm22BootRoutes,
    COWGOL_APPLICATION_TARGETS, COWGOL_IN_APP_TARGETS, COWGOL_DOS_PROFILE
} from '../../lib/bw-lang/cowgol-compile.js';

import {setCircuitView, showCircuitDebugger} from '../../lib/bw-debug/debug-view.js';
import CodeLanguageMatrix from './code-language-matrix.jsx';
import downloadBlob from '../../lib/download-blob.js';
import animationResourceMenuItems from 'scratch-vm/src/util/bw-animation-resource-menu.js';

import {validateCrispBasicPseudocode} from '../../lib/sb3-creator-crispbasic-mode.js';

import {pythonCodeProfiles, pythonCodeProfileAlternatives, selectedPythonCodeProfile,
    usesMicrobitPythonSimulator} from '../../lib/python-code-profiles.js';
import {CODE_AUTOSAVE_KEY as BW_AUTOSAVE_KEY} from '../../lib/hard-reload.js';
import {PORTABLE_GPIO_PROFILES} from 'bw-board/portable-gpio.js';
import {syncAnimationResources} from '../../lib/bw-artwork-bundle.js';

const NO_CODE_PROBLEMS = Object.freeze([]);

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
import {isSpike3Program} from '../../lib/spike3-python-run.js';
import {isSpikeExtensionLoaded, snapshotSpikePorts} from '../../lib/spike-port-snapshot.js';

// Every yes/no question is awaited: `window.confirm` cannot block in the desktop/iOS app.
import {confirmAsync} from '../../lib/native-dialog.js';

import {mountCrispBasicSdl} from '../../lib/crispbasic-sdl-session.js';
import electronCatalogue from '../../lib/bw-basic/electron-wasm.json';
import {createElectronSession} from '../../lib/bw-basic/electron-wasm-session.js';
import picoSources from '../../lib/bw-basic/electron-pico.json';
import {picoEdition, picoListing} from '../../lib/bw-basic/electron-pico.js';
import {loadElectronSource, loadElectronWasm, readAsset} from '../../lib/bw-basic/electron-wasm.js';
import {mountCompiledWasiDisplay} from '../../lib/compiled-wasi-display.js';
import {
    forgetCpcRoms, isRetroProfile, RETRO_PROFILES, retroErrorMessage, storeCpcRoms, storedCpcRoms
} from '../../lib/retro-chips.js';
import {createFrameChannel} from '../../lib/screen-session.js';

import {prepareStarter, validStarterState, validStarterFile, starterFile} from '../../lib/basic-electron-starter-state.js';
import {buildCrispBasicWasm, crispBasicWasmBuildAvailable, forgetCrispBasicCheckpoint, CRISPBASIC_WASM_RUNS, CRISPBASIC_WASM_EXPORTS} from '../../lib/crispbasic-wasm-build.js';

import {PASCUAL_EXPORT_ACTION, pascualTranslatorPath} from '../../lib/bw-lang/pascual-export.js';

import {announceMachineChange} from '../../lib/project-stop.js';
import AcademyPanel from './academy-panel.jsx';
import {academyLocale, academyUI} from '../../lib/academy-ui-text.mjs';
import {createAcademyAttempt, gradeAcademyOutput, gradeAcademyPrediction, academyRuntimeIdentity,
    normalizeAcademyAssistance}
    from '../../lib/academy-assessment.mjs';
import {loadAcademyProgress, saveAcademyProgress, appendAcademyAttempt} from '../../lib/academy-progress.mjs';
import {academyDisplaySource} from '../../lib/academy-export.mjs';

import {
    createCodeDocument, readCodeDocument, editCodeDocument, selectCodeDocumentLanguage,
    selectCrispLibFirmwareProfile,
    addCodeProjection, restoreCodeDocumentState, serializeCodeDocument, codeDocumentConversionRefusal,
    codeTargetFromSource, resolveCodeTarget, OWNED_CONSOLE_EXECUTION, PASCAL_P5_ACTION, pascalEditorText,
    applyPascalEditorText, adoptLegacyPascalProfile, pascalRunProfile, selectPascalRunProfile,
    selectPascalEngine, pascalRouteRefusal, retainPascalExampleDrafts, DOS_SOURCE_LANGUAGES,
    isDosSourceLanguage, selectLlvmBuild, clearLlvmBuild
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
        openUnreadable: f => `Could not read ${f}.`,
        openNotText: f => `${f} is not a plain-text source file.`,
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
        gameExportLabel: 'Game export',
        gamePseudocodeWeb: 'Pseudocode to web game (.zip)',
        gamePseudocodePython: 'Pseudocode to Python + pygame game (.zip)',
        gamePseudocodeTitle: 'Export the authored listing with artwork and sounds from matching project targets.',
        gameWeb: '⬆ Blocks to web game (.zip)',
        gameWebTitle: 'Export the current Blocks project as an editable JavaScript game. Open play.html to play.',
        gamePy: '⬆ Blocks to Python + pygame game (.zip)',
        gamePyTitle: 'Export the current Blocks project as an editable Python game.',
        gameDone: (f, a) => `Saved ${f}.${a ? ` ${a} block kind(s) run approximately — see README.md in the zip.` : ''}`,
        gameRefused: r => `Game export refused. Check these blocks or assets. ${r}`,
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
        basicActivityTimeout: 'CrispBASIC reached the 10-minute run limit.',
        basicKeys: 'Direct keys · click here and type',
        basicWasmStarterError: 'Could not verify the compiled edition. Try the regular BASIC example.',
        basicZ80Budget: 'Z80 instruction limit reached. Check for an endless loop.',
        basicZ80OutputLimit: 'Z80 output reached 8 MiB. Run again to start a new session.',
        basicKeysFull: 'Keyboard buffer full. Wait a moment and try again.',
        basicLearner: 'Learner',
        basicProgressPaused: 'Progress paused for edits or Circuit',
        basicProgressHere: 'Scores and settings stay in this browser.',
        basicProgressTemporary: 'Storage unavailable. Temporary progress only.',
        basicClearScores: 'Clear results',
        basicClearWork: 'Clear saved work',
        basicVisitors: 'Remember GREETER names and replies in this browser',
        basicClearWorkPrompt: (name, slot) => name === 'INTRO' ?
            `Clear all saved activities for learner ${slot}, including shared in-app progress and saved visitors?` :
            `Clear ${name} work and results for learner ${slot}, including any shared progress or visitors?`,
        basicWorkCount: (id, n) => ({intro: n === 1 ? '1 activity saved' : `${n} activities saved`, piano: `${n}/96 notes`, sketch: `${n}/512 marks`,
            turtle: `${n} strokes`, gomoku: `${n}/6 solved`, greeter: `${n}/8 visitors`,
            marslander: `${n} flights`, bugzap: `${n} attempts`, dodgems: `Best ${n}`, patterns: `${n}/160 groups`,
            solver: `${n} steps`})[id],
        basicConfirmClear: (name, slot) => `Clear ${name} results for learner ${slot}?`,
        basicProgress: (id, v) => !v ? 'New' : id === 'keyboard' ? `Hits ${v[1]} · Misses ${v[2]}` :
            id === 'rivergame' ? `Solved ${v[0]} · Hints ${v[6]}` : `Visits ${v[0]} · ${v[4]}/${v[5]} correct`,
        basicExampleError: 'Unable to open the packaged Electron listing.',
        basicKeysHelp: 'Use letters, arrows, Space and Enter. Esc or Shift+Tab releases the keyboard.',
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
        basicCrispScope: 'Text, VDU drawing, timed keys and Web Audio. Run up to 10 minutes in the app or 60 seconds with Circuit or Controller. Connect Circuit enables simulated pins and time. Connect CAD motors drives the linked joints. Physical hardware, files, graphics queries and source debugging are unavailable.',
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
        usbSerialChoosePort: 'Enter the number of the USB device to use.',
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
        basicNote: 'BBC BASIC runs in CrispBASIC, the restricted browser build of R.T. Russell’s BBCSDL interpreter. Choose BBC BASIC Z80 for the retro machine, or the 6502/8086 profiles for those targets. Use Direct keys for GET and timed INKEY. SOUND and ENVELOPE use Web Audio. MODE 1 and 9 show 32 text rows. Graphics support is partial. Graphics queries, files and source debugging remain unavailable. Connect Circuit exposes digital GPIO, simulated time, and bounded I²C and SPI on supported circuits. CrispLib examples use these operations for timed pulses and external analog converters. Conversion to blocks still supports only the reader’s documented subset. Multi-WHEN programs cannot be shown (BASIC is single-threaded).',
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
        asmBenchRunning: (n, r, m) => `Assembled ${n} bytes ${r} — running on the ${m} bench. Registers and memory are in the debugger.`,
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
        micropythonImported: 'Editable MicroPython source. Run it on the selected machine.',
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
        run8086Running: n => `Built ${n} bytes — running on the 8086 DOS bench. Its output is in the DOS console.`,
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
        openUnreadable: f => `${f} konnte nicht gelesen werden.`,
        openNotText: f => `${f} ist keine Klartext-Quelldatei.`,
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
        gameExportLabel: 'Spielexport',
        gamePseudocodeWeb: 'Pseudocode als Web-Spiel (.zip)',
        gamePseudocodePython: 'Pseudocode als Python- und pygame-Spiel (.zip)',
        gamePseudocodeTitle: 'Den Pseudocode mit Bildern und Klängen der passenden Projektfiguren exportieren.',
        gameWeb: '⬆ Blöcke als Web-Spiel (.zip)',
        gameWebTitle: 'Das aktuelle Blöcke-Projekt als bearbeitbares JavaScript-Spiel exportieren.',
        gamePy: '⬆ Blöcke als Python-+-pygame-Spiel (.zip)',
        gamePyTitle: 'Das aktuelle Blöcke-Projekt als bearbeitbares Python-Spiel exportieren.',
        gameDone: (f, a) => `${f} gespeichert.${a ? ` ${a} Blockart(en) laufen nur näherungsweise — siehe README.md im Zip.` : ''}`,
        gameRefused: r => `Spielexport abgelehnt. Prüfe diese Blöcke oder Medien. ${r}`,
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
        basicActivityTimeout: 'CrispBASIC hat die Laufzeitgrenze von 10 Minuten erreicht.',
        basicKeys: 'Direkte Tasten · hier klicken und tippen',
        basicWasmStarterError: 'Die kompilierte Version konnte nicht geprüft werden. Versuche das normale BASIC-Beispiel.',
        basicZ80Budget: 'Z80-Befehlsgrenze erreicht. Prüfe das Programm auf Endlosschleifen.',
        basicZ80OutputLimit: 'Die Z80-Ausgabe hat 8 MiB erreicht. Starte das Programm erneut.',
        basicKeysFull: 'Tastaturpuffer voll. Warte kurz und versuche es erneut.',
        basicLearner: 'Person',
        basicProgressPaused: 'Bei Änderungen oder Schaltung pausiert',
        basicProgressHere: 'Ergebnisse und Einstellungen bleiben in diesem Browser.',
        basicProgressTemporary: 'Speichern gesperrt. Ergebnisse nur vorübergehend verfügbar.',
        basicClearScores: 'Ergebnisse löschen',
        basicClearWork: 'Gespeichertes löschen',
        basicVisitors: 'GREETER-Namen und Antworten in diesem Browser speichern',
        basicClearWorkPrompt: (name, slot) => name === 'INTRO' ?
            `Alle gespeicherten Aktivitäten für Person ${slot} einschließlich geteilter Lernstände und Gäste löschen?` :
            `${name} für Person ${slot} einschließlich gespeicherter Arbeit, geteilter Lernstände und Gäste löschen?`,
        basicWorkCount: (id, n) => ({intro: n === 1 ? '1 Aktivität gespeichert' : `${n} Aktivitäten gespeichert`, piano: `${n}/96 Töne`, sketch: `${n}/512 Züge`,
            turtle: `${n} Striche`, gomoku: `${n}/6 gelöst`, greeter: `${n}/8 Gäste`,
            marslander: `${n} Flüge`, bugzap: `${n} Versuche`, dodgems: `Rekord ${n}`, patterns: `${n}/160 Gruppen`,
            solver: `${n} Schritte`})[id],
        basicConfirmClear: (name, slot) => `Ergebnisse für ${name} von Person ${slot} löschen?`,
        basicProgress: (id, v) => !v ? 'Neu' : id === 'keyboard' ? `${v[1]} Treffer · ${v[2]} Fehler` :
            id === 'rivergame' ? `Gelöst ${v[0]} · Tipps ${v[6]}` : `Besuche ${v[0]} · ${v[4]}/${v[5]} richtig`,
        basicExampleError: 'Das mitgelieferte Electron-Beispiel konnte nicht geöffnet werden.',
        basicKeysHelp: 'Buchstaben, Pfeiltasten, Leertaste und Eingabetaste verwenden. Esc oder Umschalt+Tab gibt die Tastatur frei.',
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
        basicCrispScope: 'Text, VDU-Grafik, Tasteneingabe mit Zeitlimit und Web Audio. Laufzeit bis zu 10 Minuten in der App oder 60 Sekunden mit Schaltung oder Controller. „Schaltung verbinden“ aktiviert simulierte Pins und Zeit. „CAD-Motoren verbinden“ bewegt verknüpfte Gelenke. Physische Hardware, Dateien, Grafikabfragen und Quelltext-Debugging sind nicht verfügbar.',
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
        usbSerialChoosePort: 'Nummer des zu verwendenden USB-Geräts eingeben.',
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
        basicNote: 'BBC BASIC läuft in CrispBASIC, der eingeschränkten Browser-Version von R.T. Russells BBCSDL-Interpreter. Für die Retro-Maschine BBC BASIC Z80 wählen; 6502/8086 haben eigene Profile. Für GET und INKEY mit Zeitlimit „Direkte Tasten“ nutzen. SOUND und ENVELOPE verwenden Web Audio. MODE 1 und 9 zeigen 32 Textzeilen. Die Grafikunterstützung ist teilweise umgesetzt. Grafikabfragen, Dateien und Quelltext-Debugging sind weiterhin nicht verfügbar. Schaltung verbinden stellt in unterstützten Schaltungen digitale GPIOs, simulierte Zeit sowie begrenzte I²C- und SPI-Übertragungen bereit. Die CrispLib-Beispiele verwenden diese Funktionen für zeitgesteuerte Impulse und externe Analogwandler. Die Umwandlung in Blöcke unterstützt weiterhin nur die dokumentierte Teilmenge des Readers. Multi-WHEN-Programme werden nicht dargestellt (BASIC ist einzel-threaded).',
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
        asmBenchRunning: (n, r, m) => `${n} Bytes assembliert ${r} — läuft auf der ${m}-Werkbank. Register und Speicher zeigt der Debugger.`,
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
        micropythonImported: 'Editierbarer MicroPython-Quelltext. Auf dem gewählten Gerät ausführbar.',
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
        run8086Running: n => `${n} Bytes erzeugt — läuft auf der 8086-DOS-Werkbank. Die Ausgabe steht in der DOS-Konsole.`,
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

const BASIC_DIRECT_KEYS = {ArrowLeft: 136, ArrowRight: 137, ArrowDown: 138, ArrowUp: 139,
    Enter: 13, Tab: 9, Backspace: 8, Delete: 127};
const basicDirectKeyCode = key => Object.hasOwn(BASIC_DIRECT_KEYS, key) ? BASIC_DIRECT_KEYS[key] :
    key.length === 1 && key.charCodeAt(0) < 256 ? key.charCodeAt(0) : 0;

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
const CODE_ACCEPT = [...new Set(Object.values(CODE_FILES).map(f => `.${f.ext}`)), '.s', '.lst', '.lg', '.cpp', '.cc'].join(',');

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
// The fe, zForth and Jim Tcl C generators are needed only by their Run (each
// RISC-V run hands runCOnRiscv the editor source), so they load with it.
const feProgramToC = async source =>
    (await import(/* webpackChunkName: "bw-lang-target-c" */ '../../lib/bw-lang/fe-target-c.js')).feProgramToC(source);
const forthProgramToC = async source =>
    (await import(/* webpackChunkName: "bw-lang-target-c" */ '../../lib/bw-lang/forth-target-c.js')).forthProgramToC(source);
const fetchTclProgramC = async source =>
    (await import(/* webpackChunkName: "bw-lang-target-c" */ '../../lib/bw-lang/tcl-target-c.js')).fetchTclProgramC(source);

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
const EDITABLE_ONE_WAY = (lang, asmMode, authoredLanguage) =>
    lang === 'nqc' || lang === 'pascal-m' || isDosSourceLanguage(lang) || isAckSourceLanguage(lang) ||
    (lang === 'asm' && asmMode === 'source') || (lang === 'micropython' && authoredLanguage === lang);

const representationNotice = (lang, asmMode, locale, authoredLanguage) => {
    const de = /^de/i.test(locale || '');
    if (lang === 'nqc') return de ?
        'Editierbarer NQC-Quelltext • lokal kompilieren und an den RCX senden • kein Rückweg zu Blöcken' :
        'Editable NQC source • compile locally and send to an RCX • no reverse conversion to Blocks';
    if (ACK_SOURCE_LANGUAGES[lang]?.model) return de ?
        `Editierbares ${LANG_LABEL[lang]}-Modul • ACK-C-Laufzeit` :
        `Editable ${LANG_LABEL[lang]} module • ACK C runtime`;
    if (lang === 'micropython') return authoredLanguage === lang ?
        (de ? 'Editierbarer MicroPython-Quelltext' : 'Editable MicroPython source') :
        (de ? 'Generierte schreibgeschützte Vorschau • Blöcke → micro:bit Python • kein Rückweg' :
            'Generated read-only preview • Blocks → micro:bit Python • no reverse conversion');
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
// The CM chunk (~600 KB with its shared core) loads when this tab is first
// SHOWN — not when it mounts. gui.jsx force-renders every TabPanel, so this
// component mounts on every first paint; `isVisible` (the tab is selected) is
// what gates the editor and the example sources. Until then the FallbackEditor
// textarea stands in, so the tab's DOM exists for anything that looks for it.
// Blocks-only users never download either chunk.
//
// Even when shown, CodeMirror is an upgrade of the first paint, not part of it.
// Measured on Linux (P21, 2026-12-15): requesting it together with the importer
// put its evaluation (~35 ms) ahead of the importer's and its mount (~30 ms)
// right behind the first commit, so the editable textarea appeared ~35 ms later
// and the main thread stayed busy through the frames after it. The textarea is
// therefore committed and painted first; CodeMirror is requested once the tab
// has painted and settled (scheduleCodeEditor). The buffer lives in state, so
// the swap keeps the text.
const CODE_EDITOR_SETTLE_MS = 250;
const CMEditor = React.lazy(() =>
    import(/* webpackChunkName: "bw-codemirror" */ '../../lib/codemirror-editor.jsx')
);

const MicrotronicSurface = React.lazy(() => import(/* webpackChunkName: "bw-microtronic-surface" */ './microtronic-surface.jsx'));
const Kim1Surface = React.lazy(() => import(/* webpackChunkName: "bw-kim1-surface" */ './kim1-surface.jsx'));

// ── VDU terminal for BBC BASIC graphics (lazy-loaded) ──────────────
const Basic6502Debugger = React.lazy(() =>
    import(/* webpackChunkName: "bw-basic-6502-debugger" */ './basic-6502-debugger.jsx')
);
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

// ── Code actions (lazy-loaded) ─────────────────────────────────────
// The async methods a learner starts with a button (run, compile, flash,
// export…) live in pseudocode-importer-actions.jsx, so the tab's first paint
// neither downloads nor parses them. Each keeps a stub here that forwards with
// the component as `this`: synchronously once the chunk is in, after it loads
// otherwise. componentDidMount prefetches it once the tab has painted.
let importerActions = null;
let importerActionsRequest = null;
const loadImporterActions = () => {
    if (!importerActionsRequest) {
        importerActionsRequest = import(/* webpackChunkName: "bw-code-actions" */ './pseudocode-importer-actions.jsx')
            .then(module => {
                importerActions = module.default;
                return importerActions;
            })
            .catch(error => {
                importerActionsRequest = null;
                throw error;
            });
    }
    return importerActionsRequest;
};
// Not before the tab has painted: parsing the chunk then would lengthen the
// very activation this split shortens. A button pressed sooner loads it itself.
const prefetchImporterActions = () => {
    if (importerActions || importerActionsRequest) return;
    const load = () => loadImporterActions().catch(() => null);
    setTimeout(() => {
        if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(load, {timeout: 2000});
        else load();
    }, 1000);
};
const importerAction = (component, name, args) => (importerActions ?
    importerActions[name].apply(component, args) :
    loadImporterActions().then(actions => actions[name].apply(component, args)));

class PseudocodeImporter extends React.Component {
    constructor (props) {
        super(props);
        // One buffer per language tab. Editing the active tab clears the others so
        // switching tabs always re-derives them from the latest edit — you can never
        // end up with (say) pseudocode sitting in the Python tab.
        this.state = {revealed: props.isVisible !== false, codeEditorReady: false, lang: 'pseudocode', importedPython: false,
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
            crispBasicActive: false, basicResetting: false, basicDirectKeys: false,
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
        if (this._sqliteRequest || this.state.busy || this.state.lang !== 'sql' ||
            this.selectedSqlProfile() !== 'sqlite-in-app') return;
        const source = operation === 'run' ? this.activeCode() : undefined;
        const sourceDocument = this.state.codeDocument;
        const vm = this.props.vm;
        const request = this._sqliteRequest = new AbortController();
        const {signal} = request;
        const owns = () => this._sqliteRequest === request && !signal.aborted && !this._unmounted &&
            this.props.vm === vm && this.state.lang === 'sql' && this.selectedSqlProfile() === 'sqlite-in-app' &&
            (operation !== 'run' || (this.state.codeDocument === sourceDocument && this.activeCode() === source));
        this.setState({busy: true, output: null, status: ''});
        try {
            const {requestSqlite, readSqliteDatabaseFile} = await import('../../lib/bw-lang/sqlite-in-app.js');
            if (!owns()) return;
            const database = operation === 'import' ? await readSqliteDatabaseFile(file, signal) : this._sqliteDatabase;
            if (!owns()) return;
            const result = await requestSqlite({operation, source, database}, {signal});
            if (!owns()) return;
            this._sqliteDatabase = result.database;
            this.setState({sqliteResult: operation === 'run' ? result : null, sqliteHasDatabase: true});
        } catch (error) {
            if (owns()) this.setState({status: error?.message || String(error)});
        } finally {
            if (this._sqliteRequest === request) {
                this._sqliteRequest = null;
                if (!this._unmounted) this.setState({busy: false});
            }
        }
    };

    saveInAppSql = async () => {
        const database = this._sqliteDatabase;
        if (!database || this.state.lang !== 'sql' || this.selectedSqlProfile() !== 'sqlite-in-app') return;
        const route = this._codeRunRoute;
        const vm = this.props.vm;
        const request = this._sqliteSaveRequest = {};
        const isCurrent = () => !this._unmounted && this._sqliteSaveRequest === request && this.props.vm === vm &&
            this._codeRunRoute === route && this.state.lang === 'sql' &&
            this.selectedSqlProfile() === 'sqlite-in-app' && this._sqliteDatabase === database;
        try {
            await this.saveBlob(database, 'LAB.DB', 'application/vnd.sqlite3', {isCurrent});
        } catch (error) {
            if (isCurrent()) this.setState({status: this.L.stError(error.message)});
        } finally {
            if (this._sqliteSaveRequest === request) this._sqliteSaveRequest = null;
        }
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
        const session = vm?.runtime?.bwSqliteSession;
        const live = session && (typeof session.alive !== 'function' || session.alive()) ? session : null;
        if (session && !live) vm.runtime.bwSqliteSession = null;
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

    runCompactLogo (...args) { return importerAction(this, 'runCompactLogo', args); }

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
        const kim1AsmWorksheet = program.compilerTarget === 'kim1-cpm65';
        if (pascalWorksheet || kim1AsmWorksheet || program.basicProfile?.dialect === 'tiny-basic') {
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
            if (smallC || pascalWorksheet || kim1AsmWorksheet || program.rebuild) {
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
            const out = await this.hostedCompileC(source, program.compilerTarget, 'bin', 'c', {lines: true}, build.signal);
            if (!isCurrent()) return;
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

    activeRobotLabCodeExample () {
        const example = this._robotLabCodeExample;
        return example && this.props.vm === example.vm && this.props.vm?.runtime === example.runtime &&
            this.state.lang === 'pseudocode' && this.state.codeExampleTitle === example.title &&
            this.state.codeDocument?.target === example.target ? example : null;
    }

    runActiveCode = event => {
        if (event.detail.editor === 'robots') {
            const example = this.activeRobotLabCodeExample();
            if (this.props.isVisible && example && event.detail.vm === example.vm &&
                event.detail.example === example.id) {
                event.preventDefault();
                return this.runStagePseudocode();
            }
            return;
        }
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
        if (circuitIntent && this.state.lang === 'c' && this.activeVisualSketchCircuit()) {
            event.preventDefault();
            if (!this.state.busy) return this.runSketchOnAvr();
            return;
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

    changePascalCrcProvider (...args) { return importerAction(this, 'changePascalCrcProvider', args); }

    componentDidMount () {
        prefetchImporterActions();
        if (this.state.codeDocument?.generationOptions?.exampleId) this.restoreExampleResource();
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
        window.addEventListener('bw-llvm-pack-changed', this.refreshMosInstallation);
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
        this._onLoadPseudocode = async event => {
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
            const device = lang === 'nqc' ? detail.device : undefined;
            let source = code;
            if (detail.lang === 'blocks') {
                try {
                    const {default: SB3Creator} = await this.lib();
                    if (!isCurrent() || vm.toJSON() !== code) { cancelled(); return; }
                    source = new SB3Creator().decompile(JSON.parse(code));
                } catch (error) {
                    if (isCurrent()) complete?.({ok: false, message: error.message});
                    else cancelled();
                    return;
                }
            }
            const robotExample = detail.source?.startsWith('sim-lab:');
            const next = {...this.authoredCodeState(lang, source, device), output: null, status: '',
                ...(robotExample && {libraryProgram: null, libraryTarget: null, picoBasicMachine: null,
                    basicProfileDevice: null, codeExampleTitle: null})
            };
            const finish = async () => {
                if (!isCurrent() || this.state.buffers !== next.buffers || this.state.lang !== lang) { cancelled(); return; }
                // RCX downloads NQC itself. A Blocks lesson has already installed its scripts.
                if (lang === 'nqc' || detail.lang === 'blocks') { complete?.({ok: true}); return; }
                this._animationImport = null;
                this._makeCodeRequest = null;
                this._codeArtwork = null;
                let receipt;
                try {
                    const selection = detail.source?.startsWith('sim-lab:') && detail.applySource &&
                        this._codeExampleSelection?.robotLab ? this._codeExampleSelection : null;
                    receipt = await this.compile({strict: Boolean(complete), sourceIsCurrent: isCurrent,
                        exampleSelection: selection});
                } catch (error) {
                    if (isCurrent()) complete?.({ok: false, message: error.message});
                    else cancelled();
                    return;
                }
                if (isCurrent() && receipt?.isCurrent?.()) complete?.({ok: true});
                else cancelled();
            };
            if (typeof detail.applySource === 'function') {
                detail.applySource(next, isCurrent).then(applied => applied ? finish() : cancelled(),
                    error => complete?.({ok: false, message: error.message}));
            } else {
                this.setState(() => isCurrent() ? next : null, finish);
            }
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
            // A newly imported project starts with a fresh offline panel,
            // independent of any compiler and visit choices in the last one.
            this._electronStarterState = undefined;
            this._electronProject = (this._electronProject || 0) + 1;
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
        const vm = this.props.vm;
        const request = this._gameControlRequest = {};
        const current = () => !this._unmounted && this.props.vm === vm && this._gameControlRequest === request;
        if (!source) { this.publishGameControls(null); return; }
        loadExamples().then(() => {
            if (current()) this.publishGameControls(this.gameKeyForSource(source));
        }).catch(() => {
            if (current()) this.publishGameControls(null);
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
        this.scheduleCodeEditor();
    }

    /**
     * Mount CodeMirror after the tab has painted with its textarea: one frame
     * for the paint, a short settle for the work that follows a first commit,
     * then the next idle period (bounded, so a busy page still gets it).
     */
    scheduleCodeEditor () {
        if (this.state.codeEditorReady || this._codeEditorScheduled) return;
        this._codeEditorScheduled = true;
        const mount = () => {
            if (!this._unmounted) this.setState({codeEditorReady: true});
        };
        const whenIdle = () => (typeof window.requestIdleCallback === 'function' ?
            window.requestIdleCallback(mount, {timeout: 1000}) : mount());
        requestAnimationFrame(() => setTimeout(whenIdle, CODE_EDITOR_SETTLE_MS));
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
        const runtime = vm?.runtime;
        const before = this._codeRunRoute;
        if (this._libraryBuild?.matchesSource?.() === false) this.cancelLibraryBuild();
        if (this._basicCompileRequest?.matchesSource?.() === false) this.cancelBasicCompilation();
        if (before && before.runtime === runtime && before.device === device && before.machine === machine && before.lang === lang && before.profile === profile &&
            before.action === action && before.cToolchain === cToolchain && before.usbTransport === usbTransport &&
            before.pascalEngine === pascalEngine && before.picoBasicMachine === picoBasicMachine && before.vm === vm) {
            if (this._retroBasicRun?.matchesSource?.() === false) this.disposeCodeRun();
            return;
        }
        const route = this._codeRunRoute = {device, machine, lang, profile, action, cToolchain, usbTransport,
            pascalEngine, picoBasicMachine, vm, runtime};
        const current = () => !this._unmounted && this._codeRunRoute === route &&
            this.props.vm === vm && vm?.runtime === runtime;
        if (before?.runtime && before.runtime !== runtime && before.runtime.bwCodeRunRoute === before) {
            delete before.runtime.bwCodeRunRoute;
        }
        if (runtime) runtime.bwCodeRunRoute = route;
        if (lang === 'c' && device === 'eater6502') this.refreshMosInstallation();
        recordDiagnostic('code', 'route selected', {machine: machine || 'scratch-stage', language: trainer || lang, profile});
        if (!before || !current()) return;
        this._makeCodeRequest = null;
        const exampleSelection = this._codeExampleSelection;
        if (exampleSelection && !this.ownsCodeExampleSelection(exampleSelection)) this.cancelCodeExampleSelection();
        else if (exampleSelection?.trainerMachine) {
            exampleSelection.route = this._codeRunRoute;
            if (trainer === exampleSelection.trainerMachine) exampleSelection.trainerMachine = null;
        }
        if (current() && this._activeMakeCodeProgram) this.clearCodeMakeCodeProgram();
        if (current() && this._activeMicrobitFlash) this.clearCodeMicrobitFlash();
        if (current() && this._spikeCodeRun) this.cancelSpikeCodeRun();
        if (current() && this._basicCompileRequest) this.cancelBasicCompilation();
        if (current() && this._llvmRequest) this.cancelLlvmBuild();
        if (!current()) return;
        this.disposeCodeRun();
        if (!current()) return;
        this.cancelLibraryBuild();
        if (!current()) return;
        this.cancelLibraryProgramRun();
        if (!current()) return;
        const blinkBoot = this._asmBlinkBoot;
        blinkBoot?.bootCompletion.cancel();
        if (!current()) return;
        const build = this._codeBuild;
        this._codeBuild = null;
        build?.controller?.abort();
        if (!current()) return;
        const hardware = this._picoBasicHardware;
        if (hardware && (before.vm !== vm || before.runtime !== runtime || lang !== 'basic' || before.machine !== machine ||
            this.selectedBasicProfile()?.id !== hardware.profile.id)) this.closePicoBasicHardware();
        if (!current()) return;
        if (this._picoSimRequest || this._picoSimStop) this.stopPicoSim();
        if (!current()) return;
        const cProfileChanged = before.lang === 'c' && lang === 'c' &&
            (profile !== before.profile || cToolchain !== before.cToolchain);
        this.setState(state => {
            if (!current() || this._codeConsoleAdmission || this._codeRunRequest) return null;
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
        if (!current() || this.props.isVisible === false || !runtime || typeof window === 'undefined') return;
        const deviceChanged = before.machine !== machine || before.vm !== vm || before.runtime !== runtime;
        if (deviceChanged) {
            runtime.bwCodeDebuggerTarget = {device: machine, core: DEVICE_BY_ID[machine]?.core || null};
        }
        if (window.__bwPendingMedia?.detail?.codeRoute === before) delete window.__bwPendingMedia;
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
        if (current()) window.dispatchEvent(new CustomEvent('bw-code-run-route-change', {detail: {vm, deviceChanged, trainer}}));
    }

    componentDidUpdate (prevProps, prevState) {
        if (this.state.codeDocument?.generationOptions?.exampleId &&
            (prevState.codeDocument !== this.state.codeDocument || prevState.lang !== this.state.lang ||
                prevState.basicProfile !== this.state.basicProfile)) this.restoreExampleResource();
        // Before paint, like the ResizeObserver: a tier flip one frame later
        // re-rendered the bar under a click and closed the menu it had opened.
        if (this._codeBarNode && this.props.isVisible !== false) this.fitCodeBar();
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
        const previousConsole = this._codeRunRequest;
        const previousRoute = this._codeRunRoute;
        const runtimeChanged = prevProps.vm !== this.props.vm ||
            (this._codeStopBinding && this._codeStopBinding.runtime !== this.props.vm?.runtime) ||
            (previousRoute && previousRoute.runtime !== this.props.vm?.runtime);
        this.syncCodeRunRoute();
        const robotExample = this._codeExampleSelection;
        if (robotExample?.robotLab && (!this.ownsCodeExampleSelection(robotExample) ||
            (robotExample.fromPicker && prevProps.isVisible !== false && this.props.isVisible === false))) {
            this.cancelCodeExampleSelection();
        }
        // A line number in one BASIC draft is unrelated to the same line
        // number on another CPU. The keyed panel owns the address stops.
        if (prevState.basicProfile !== this.state.basicProfile && this.state.assemblyBreakpoints?.length) {
            this.setState({assemblyBreakpoints: []});
        }
        if (prevProps.vm !== this.props.vm || prevState.lang !== this.state.lang ||
            prevState.basicProfile !== this.state.basicProfile) {
            this._electronStarterState = undefined;
        }
        // Even an identical replacement project must retire the old worker.
        if ((this._assemblyRun || this.state.assemblySnapshot) &&
            (this.props.isVisible === false || prevProps.vm !== this.props.vm ||
                prevState.lang !== this.state.lang || prevState.basicProfile !== this.state.basicProfile ||
                prevState.codeDocument !== this.state.codeDocument ||
                // Only the exact draft object installed after a verified live
                // patch may inherit this worker. Edits and reloads still stop it.
                (prevState.buffers !== this.state.buffers && this.state.buffers !== this._assemblyRun?.patchedDraft))) {
            this.stopBasic6502();
        }
        // Route selection can change after render. Retire that old batch in
        // the next commit; publication and clicks also check current ownership.
        if (this.state.codeProblems && !this._codeProblems?.isCurrent(this.state.codeProblems, this.codeProblemContext())) {
            this.setState(state => state.codeProblems &&
                !this._codeProblems?.isCurrent(state.codeProblems, this.codeProblemContext(state)) ?
                {codeProblems: null} : null);
        }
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
        if (this._codeRunRequest === previousConsole && (!previousRoute || this._codeRunRoute === previousRoute) && (
            (runtimeChanged && (previousConsole || this._picoSimRequest || this._picoSimStop)) || prevState.codeTarget !== this.state.codeTarget ||
            (this._codeSession && previousConsole?.pascalDocument &&
                previousConsole.pascalDocument !== this.state.codeDocument))) {
            this.disposeCodeRun();
            if (this._picoSimRequest || this._picoSimStop) this.stopPicoSim();
        }
        if (runtimeChanged) {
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
            key !== own && (value || (value === '' && basicProfileFor(null, key)?.inlineCpu)) &&
            !next.codeDocument?.projections[key]?.options?.inAppDraft));
        const patch = {...next, buffers: {...next.buffers, ...keep,
            ...hiddenCodeDrafts(state.authoredSources, state.buffers, target, lang)}};
        // INTRO and the gallery replace a listing within this project. Keep
        // the latest collection snapshot, but retire its source-bound CPU stop.
        // Opening a different project uses codeDocumentState directly.
        if (lang === 'basic' && state.lang === 'basic' && state.basicProfile === 'electron6502' &&
            next.basicProfile === 'electron6502' && !patch.savedStarter) delete patch.savedStarter;
        return patch;
    }

    /** A restored document whose generation options name a standalone BASIC profile. */
    restoreStandaloneBasic (state, document) {
        const profile = document.lang === 'basic' && document.generationOptions &&
            document.generationOptions.basicProfile;
        if (!profile) return {};
        if (document.generationOptions.exampleId) {
            // A reopened document can have the very same example ID. Reacquire
            // the verified edition even then and never inherit visitor consent.
            return {libraryTarget: resolveCodeTarget(document.target), libraryProgram: null, picoBasicMachine: null,
                basicProfileDevice: resolveCodeTarget(document.target), basicEdition: null, basicRememberVisitors: false,
                basicResults: null, basicRawOutput: '', basicConnectCircuit: false, basicConnectCad: false};
        }
        const restored = this.restoreCodeBuffer(state, {lang: 'basic', code: document.code, profile});
        // Merely opening a project never replays its program. The panel offers
        // an explicit Restore only on this source, in a fresh isolated worker.
        if (restored.basicProfile === 'electron6502' && document.electronStarter &&
            validStarterFile(document.electronStarter)) restored.savedStarter = document.electronStarter;
        const saved = document.electronCheckpoint;
        if (restored.basicProfile === 'electron6502' && saved && typeof saved.history === 'string') {
            const numbers = (xs, min, max, count) => Array.isArray(xs) && xs.length <= count &&
                xs.every(n => Number.isInteger(n) && n >= min && n <= max);
            if (numbers(saved.lines, 1, 65535, 1024) && numbers(saved.addresses, 0, 65535, 1024) &&
                numbers(saved.watches, 0, 65535, 1024) && numbers(saved.keys, -128, -1, 128) &&
                numbers([saved.visits], 0, 131071, 1) &&
                [undefined, 'wasm32-wasi', 'wasm32-brickwright'].includes(saved.backend) &&
                (saved.starter === undefined || (typeof saved.starter?.id === 'string' &&
                    saved.starter.id.length < 100 && numbers([saved.starter.visits], 0, 131071, 1) &&
                    [undefined, 1].includes(saved.starter.version) && validStarterState(saved.starter.state)))) {
                restored.savedElectron = {source: document.code, record: saved};
            }
        }
        return restored.basicProfile ? restored : {};
    }

    restoreCodeBuffer (state, saved) {
        const profile = saved.lang === 'basic' && basicProfileChoices(null).find(item => item.id === saved.profile && item.standalone);
        // In-app worksheets have no device or remote media. Restore their
        // private buffer even in an offline distribution.
        if (profile?.inApp && !profile.device) {
            return {basicProfile: profile.id, libraryTarget: null, libraryProgram: null,
                buffers: {...state.buffers, [profile.id]: saved.code}};
        }
        if (profile && remoteMachineImagesAllowed()) {
            return {basicProfile: profile.id, libraryTarget: null, buffers: {...state.buffers,
                [profile.id]: saved.code, pseudocode: `DEVICE ${profile.device.toUpperCase()}\n` +
                    (state.buffers.pseudocode || '').replace(/^DEVICE[^\n]*\n?/im, '')}};
        }
        return {buffers: {...state.buffers, [saved.lang]: saved.code}};
    }

    loadAcademyPack (...args) { return importerAction(this, 'loadAcademyPack', args); }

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

    checkAcademyActivity (...args) { return importerAction(this, 'checkAcademyActivity', args); }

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

    resetAcademyActivity (...args) { return importerAction(this, 'resetAcademyActivity', args); }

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

    exportAcademyCode (...args) { return importerAction(this, 'exportAcademyCode', args); }

    exportAcademyRecovery (...args) { return importerAction(this, 'exportAcademyRecovery', args); }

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

    previewAcademyRecovery (...args) { return importerAction(this, 'previewAcademyRecovery', args); }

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
            const checkpoint = this.state.savedElectron;
            const attach = checkpoint && saved.lang === 'basic' && saved.generationOptions.basicProfile === 'electron6502' &&
                saved.code === checkpoint.source && this.state.basicProfile === 'electron6502';
            const keep = this.state.savedStarter && saved.lang === 'basic' && this.state.basicProfile === 'electron6502' &&
                saved.generationOptions.basicProfile === 'electron6502';
            localStorage.setItem(BW_AUTOSAVE_KEY, serializeCodeDocument({...saved,
                ...(attach && {electronCheckpoint: checkpoint.record}),
                ...(keep && {electronStarter: this.state.savedStarter})}));
            this._codeSaveError = null;
            return true;
        } catch (error) {
            this._codeSaveError = `Code remains in the editor, but could not be saved: ${error.message}`;
            if (!this._unmounted) this.setState({status: this._codeSaveError});
            return false;
        }
    }

    /** Resolve shared extensions using the current editor and machine. */
    langForFile (name) {
        const ext = (String(name).match(/\.([^.]+)$/) || [])[1]?.toLowerCase();
        if (!ext) return null;
        if (ext === 's' || ext === 'lst') return 'asm';
        if (ext === 'lg') return 'logo';
        if (ext === 'cpp' || ext === 'cc') return 'c';
        const {lang} = this.state;
        if (CODE_FILES[lang]?.ext === ext) return lang;
        if (ext === 'py') {
            const device = this.codeDevice();
            if (device && this.codeModeSupported('micropython', device)) return 'micropython';
        }
        return Object.keys(CODE_FILES).find(key => CODE_FILES[key].ext === ext) || null;
    }

    beginCodeFileRead () {
        this._asmStarterRequest = null;
        if (this._codeExampleSelection) this.cancelCodeExampleSelection();
        const vm = this.props?.vm;
        return this._makeCodeRequest = {vm, route: this._codeRunRoute,
            stage: vm?.runtime?.getTargetForStage?.(), buffers: this.state.buffers};
    }

    readCodeFile (file, method, onLoad, onFailure) {
        const request = this.beginCodeFileRead();
        const current = () => this.currentMakeCodeRequest(request);
        const fail = error => {
            if (!current()) return;
            this._makeCodeRequest = null;
            onFailure(error);
        };
        try {
            const reader = new FileReader();
            reader.onload = () => {
                if (!current()) return;
                try {
                    const result = onLoad(reader.result, current);
                    return result?.catch(fail);
                } catch (error) {
                    fail(error);
                }
            };
            reader.onerror = reader.onabort = () => fail(reader.error);
            reader[method](file);
        } catch (error) {
            fail(error);
        }
    }

    // Use the same portable file input in browsers and desktop WebViews.
    openCodeFile (e) {
        const file = (e.target.files || [])[0];
        e.target.value = '';
        if (!file || this.state.busy || this._unmounted) return;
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
        this.readCodeFile(file, 'readAsText', text => {
            this.adoptSourceFile(file.name, lang, this.checkedSourceFileText(file.name, text));
        }, error => this.setState({status: this.L.stError(error?.message || this.L.openUnreadable(file.name))}));
    }

    checkedSourceFileText (name, text) {
        if (typeof text !== 'string' || text.includes('\u0000')) throw new Error(this.L.openNotText(name));
        return text.replace(/^\uFEFF/, '');
    }

    adoptSourceFile (name, lang, code) {
        const machine = this.codeDevice();
        const standalone = lang === 'basic' && this.standaloneBasicProfile(lang);
        const program = this.state.libraryProgram;
        const guest = this.state.lang === lang && program?.language === lang &&
            (isDosSourceLanguage(lang) || lang === 'pascal-m' || standalone);
        const retainMachine = standalone || guest ||
            (machine && CODE_FILES[lang].ext !== 'e' && this.codeModeSupported(lang, machine));
        const cpp = lang === 'c' && /\.(cpp|cc)$/i.test(name);
        const target = lang === 'pseudocode' ? codeTargetFromSource(lang, code) : !cpp && retainMachine ? machine : null;
        const preserveBasic = lang === 'basic' && this.state.lang === 'basic' && target === machine;
        const generationOptions = preserveBasic ? this.codeGenerationOptions() : undefined;
        if (generationOptions) delete generationOptions.exampleId;
        const document = createCodeDocument({lang, code, target, generationOptions, runtime: this.codeRuntimeFor(lang, target)});
        const next = this.codeDocumentState(document);
        if (standalone) next.buffers[standalone.id] = code;
        // A C++ source file belongs to the in-app WASI console even if a board
        // was selected before Open. A subsequent .c file must use C again.
        if (lang === 'c' && !target) {
            const previous = this.codeActionPreference('run:c:');
            const lite = LLVM_PROFILES['wasm32-wasi-cxx'].action;
            const standard = LLVM_PROFILES['wasm32-wasi-libcxx'].action;
            if (cpp) next['run:c:'] = previous === standard ? standard : lite;
            else if ([lite, standard].includes(previous)) next['run:c:'] = LLVM_PROFILES['wasm32-wasi-console'].action;
        }

        const preserveGuestProfile = this.state.lang === lang && target === machine;
        this.setState({
            ...this.clearImportedCodeContext(),
            ...next,
            libraryTarget: target,
            libraryProgram: guest ? program : null,
            picoBasicMachine: preserveBasic ? this.state.picoBasicMachine : null,
            basicProfileDevice: preserveBasic ? this.state.basicProfileDevice : null,
            basicProfileOverride: preserveBasic && this.state.basicProfileOverride,
            sqlProfile: lang === 'sql' && preserveGuestProfile ? this.state.sqlProfile : null,
            logoProfile: lang === 'logo' && preserveGuestProfile ? this.state.logoProfile : null,
            authoredSources: {[lang]: code}, uploads: [], importedPython: lang === 'micropython',
            basicFilename: lang === 'basic' ? name : 'editor.bas', basicEdition: null,
            status: this.L.openDone(name, LANG_LABEL[lang] || lang)
        });
    }

    clearImportedCodeContext () {
        // Even an exact copy with the same filename is a new document.
        this._restoringResource?.abort();
        this.cancelLibraryProgramRun();
        this.disposeCodeRun();
        if (this._picoSimRequest || this._picoSimStop) this.stopPicoSim();
        if (this._activeMakeCodeProgram) this.clearCodeMakeCodeProgram();
        if (this._activeMicrobitFlash) this.clearCodeMicrobitFlash();
        if (this._crispBasicRun || this._crispBasicReset) this.disposeCrispBasic().catch(() => {});
        this.leaveCp1();
        this.leaveCardiac();
        this.replaceCatalogExample();
        this.publishGameControls(null);
        this._makeCodeRequest = null;
        this._makeCodeProject = null;
        this._makeCodeImportedCode = null;
        this._codeRestoreError = null;
        this._codeArtwork = null;
        this._animationImport = null;
        this._asmCache = {hash: null, asm: '', lineMap: null};
        return {
            libraryProgram: null, libraryTarget: null, picoBasicMachine: null, basicProfileDevice: null,
            basicProfileOverride: false, sqlProfile: null, logoProfile: null,
            asmMode: 'source', asmListing: '', asmLineMap: null, asmRunDevice: null, activeStcFirmware: null,
            cp1Active: false, cardiacActive: false, kim1Active: false, microtronicActive: false,
            importedPython: false, codeExampleTitle: null, emptyTabOffer: null, conversionReport: null, output: null,
            basicFilename: 'editor.bas', basicWarnings: [], basicGenerationFailed: false, basicDiagnostic: null,
            basicRawOutput: '', basicIsBbc: false
        };
    }

    openAckEmSource (...args) { return importerAction(this, 'openAckEmSource', args); }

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

    downloadMicrobitHex (...args) { return importerAction(this, 'downloadMicrobitHex', args); }

    flashMicrobitViaSwd (...args) { return importerAction(this, 'flashMicrobitViaSwd', args); }

    prepareMicrobitHex (...args) { return importerAction(this, 'prepareMicrobitHex', args); }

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
        return asmPickerExamples(device, asmTargetForDevice, isSpectrumDevice);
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

    loadStcFirmwareCircuit (...args) { return importerAction(this, 'loadStcFirmwareCircuit', args); }

    loadAsmExample (...args) { return importerAction(this, 'loadAsmExample', args); }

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
            this.props?.vm === request.vm && this._codeRunRoute === request.route && this.state?.buffers === request.buffers &&
            this.props?.vm?.runtime?.getTargetForStage?.() === request.stage;
    }

    openArtefactFile (file) {
        if (this._unmounted) return;
        this.setState({status: this.L.mcReading(file.name)});
        this.readCodeFile(file, 'readAsArrayBuffer', async (buffer, current) => {
            const module = await this.makeCodeImportModule();
            if (!current()) return;
            const bytes = new Uint8Array(buffer);
            const result = await module.importArtefact(bytes,
                {name: file.name, animationResources: true, prepareDependencies: true});
            if (!current()) return;
            if (result.kind === 'micropython') {
                this._microbitFirmwareHex = new TextDecoder().decode(bytes);
                this._microbitFirmwareDevice = result.project?.target || 'microbit';
            }
            this.applyMakeCodeImport(result, file.name);
        }, error => this.setState({status: error?.code === 'NO_EMBEDDED_SOURCE' ?
            this.L.mcNoSource(file.name, error.format) :
            this.L.mcFailed(file.name, error?.message || this.L.openUnreadable(file.name))}));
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
        // An AVR hex is not a project to translate — it is a program to
        // RUN. Nothing in it can become blocks (it is compiled C++), so it
        // goes straight to the console pane rather than through any of the
        // machinery below.
        if (res.kind === 'avr-hex') {
            this.publishGameControls(null);
            this._makeCodeRequest = null;
            this._makeCodeProject = null;
            this._makeCodeImportedCode = null;
            this.runArduboyProgram(res.hex, label);
            return;
        }
        const cleared = this.clearImportedCodeContext();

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
            ...cleared,
            ...this.authoredCodeState(res.lang, res.code, res.project.target),
            authoredSources: {[res.lang]: res.code},
            importedPython: res.kind === 'micropython',
            arcadeBoard: '',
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

    openMakeCodeShare (...args) { return importerAction(this, 'openMakeCodeShare', args); }

    exportMakeCode (...args) { return importerAction(this, 'exportMakeCode', args); }

    /** What `Save` would call this tab's file. */
    saveFileName () {
        const lang = this.state.lang;
        if (lang === 'asm' && this.state.asmMode === 'listing') return 'program.lst';
        const {basicFilename} = this.state;
        if (lang === 'basic' && basicFilename !== 'editor.bas' && /\.bas$/i.test(basicFilename || '')) return basicFilename;
        if (lang === 'c' && !this.codeDevice() && llvmProfile(this.codeLanguageServiceContext().profile)?.filename === 'editor.cpp') {
            return 'program.cpp';
        }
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
        const {lang, codeDocument} = this.state;
        const source = this.activeCode();
        if (codeDocument?.runtime === 'crisplib-circuit' ||
            codeDocumentConversionRefusal(codeDocument, lang, source)) return false;
        // BASIC's portable and connected modes keep both actions: To blocks refuses
        // there with its reason (the source and project stay), From blocks
        // regenerates. A standalone profile offers them disabled.
        // CrispBASIC pseudocode is offered too: To blocks refuses it with its
        // reason ("To blocks is not qualified") and keeps source and project.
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
                'from-blocks': {label:'Generate code from blocks',location:'edit',
                    enabled: !this.state.busy && !(this.state.lang === 'basic' && this.standaloneBasicProfile()), run: this.fromBlocks}
            })
        };
    }

    saveCodeFile (...args) { return importerAction(this, 'saveCodeFile', args); }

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

    makeCodeSubject (...args) { return importerAction(this, 'makeCodeSubject', args); }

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
                    .then(r => r.ok && !/^text\/html\b/i.test(r.headers?.get('content-type') || ''), () => false)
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

    boardSubjects (...args) { return importerAction(this, 'boardSubjects', args); }

    /** The status line for a failed multi-board MakeCode action. */
    boardsFailure (err) {
        return err && err.code === 'NOT_MAKECODE_BOARD' ?
            this.L.mcBoardNotMakeCode(err.board, err.device) :
            this.L.mcFailed('MakeCode', (err && err.message) || String(err));
    }

    downloadBoardsFirmware (...args) { return importerAction(this, 'downloadBoardsFirmware', args); }

    exportBoardsMakeCode (...args) { return importerAction(this, 'exportBoardsMakeCode', args); }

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

    runBoardsInMakeCode (...args) { return importerAction(this, 'runBoardsInMakeCode', args); }

    runInMakeCode (...args) { return importerAction(this, 'runInMakeCode', args); }

    runOnEmulatedMicrobit (...args) { return importerAction(this, 'runOnEmulatedMicrobit', args); }

    loadArcadeBoards (...args) { return importerAction(this, 'loadArcadeBoards', args); }

    downloadMakeCodeFirmware (...args) { return importerAction(this, 'downloadMakeCodeFirmware', args); }

    arcadeFromStage (...args) { return importerAction(this, 'arcadeFromStage', args); }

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

    runAsArcade (...args) { return importerAction(this, 'runAsArcade', args); }

    exportArcade (...args) { return importerAction(this, 'exportArcade', args); }

    exportPlayableGame (...args) { return importerAction(this, 'exportPlayableGame', args); }

    exportMakeCodeSource (...args) { return importerAction(this, 'exportMakeCodeSource', args); }

    componentWillUnmount () {
        window.removeEventListener('bw-llvm-pack-changed', this.refreshMosInstallation);
        this._electronPicker = this._electronRoms = this._electronPicture = this._electronTape = null;
        this._restoringResource?.abort();
        window.removeEventListener('bw-code-debug-slot', this.onCodeDebugSlot);
        this._codeDebuggerHost?.remove();
        this._codeBarObserver?.disconnect();
        this._ideSlotObserver?.disconnect();
        window.removeEventListener('beforeunload', this._onAcademyBeforeUnload);
        this._unmounted = true;
        this._codeProblems?.invalidate();
        if (this._basicCompileRequest) this.cancelBasicCompilation();
        if (this._llvmRequest) this.cancelLlvmBuild();
        this._llvmCompiler?.compiler.dispose();
        this._llvmCompiler = null;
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
        this.releaseCodeStopRuntime();
        const route = this._codeRunRoute;
        if (route?.runtime && route.runtime.bwCodeRunRoute === route) delete route.runtime.bwCodeRunRoute;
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
        const basicProfile = this.basicProfileForState(basicTarget, state);
        // An absent profile must not invoke the default lookup. That lookup
        // reads the current device through the snapshot being constructed.
        // A Spectrum has no host BASIC: its BASIC is the compiled ROM route.
        const portableBasic = state.basicPortableLibrary && basicProfile && !isSpectrumDevice(basicTarget) &&
            this.usesCrispBasicInterpreter(basicProfile, state);
        return {driver: state.driverMode || 'shim', async: Boolean(state.asyncMode),
            events: Boolean(state.eventsMode),
            basicProfile: state.basicProfile || 'crispbasic', basicLineNumbers: state.basicLineNumbers !== false,
            ...(state.lang === 'basic' && state.codeDocument?.generationOptions?.exampleId &&
                state.codeDocument.generationOptions.basicProfile === state.basicProfile &&
                {exampleId: state.codeDocument.generationOptions.exampleId}),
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
        // Keep input history out of projections, conversions and ordinary edits.
        if (document.electronCheckpoint !== undefined || document.electronStarter !== undefined) {
            document = {...document};
            delete document.electronCheckpoint;
            delete document.electronStarter;
        }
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
        const restored = restoreCodeDocumentState(document, Object.keys(LANG_LABEL));
        return {...restored, savedElectron: null, savedStarter: null,
            ...(options.exampleId && document.lang === 'basic' && basicProfileFor(document.target, basicProfile)?.standalone ?
                {buffers: {...restored.buffers, [basicProfile]: document.code}} : {}),
            ...(this.state?.basicEdition && this.state.basicEdition.key !== options.exampleId && {basicEdition: null}),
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
        return this.withRetainedDrafts(this.codeDocumentState(selectCodeDocumentLanguage(document, selectedLang,
            {runtime: this.codeRuntimeFor(selectedLang, document.target)})), this.state, selectedLang, document.target);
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
        if (this._libraryProgramRun && text !== this.activeCode()) this.cancelLibraryProgramRun();
        if ((this.state.lang === 'cowgol' || this.state.lang === 'basic') && this._crispSdlRun?.source !== undefined &&
            this._crispSdlRun.source !== text) this.disposeCodeRun();
        this.invalidateArcadeReport();
        // A standalone BASIC profile edits its own draft beside the authored
        // document; ASM and NQC drafts are edited independently as well.
        const profile = this.state.lang === 'basic' && this.standaloneBasicProfile();
        if (profile) {
            this.setState(state => ({buffers: {...state.buffers, [profile.id]: text},
                ...(state.savedElectron && text !== state.savedElectron.source && {savedElectron: null})}));
            return;
        }
        if (this.state.lang === 'pascal-m') {
            this.setState(state => ({buffers: {...state.buffers, 'pascal-m': text}}));
            return;
        }
        if (this.state.lang === 'asm' && this.state.libraryProgram?.compilerTarget === 'kim1-cpm65' &&
            text !== this.activeCode()) this.cancelLibraryProgramRun();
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

    readC (...args) { return importerAction(this, 'readC', args); }

    convertedSource ({pseudocode, warnings = []}) {
        if (pseudocode?.trim() || !warnings.length) return pseudocode;
        throw new Error(warnings.join(' · '));
    }

    deriveBuffer (...args) { return importerAction(this, 'deriveBuffer', args); }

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

    openCp1Language (...args) { return importerAction(this, 'openCp1Language', args); }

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

    switchTab (...args) { return importerAction(this, 'switchTab', args); }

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

    fetchAsmListing (...args) { return importerAction(this, 'fetchAsmListing', args); }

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
            if (request.example) this.applyAsmExample(request.example, blinkSource(machine.family, machine.device), machine);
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

    activeBlinkMachine (...args) { return importerAction(this, 'activeBlinkMachine', args); }

    captureWiredCodeCircuit (kind) {
        const runtime = this.props.vm?.runtime;
        const board = runtime?.circuitBoard;
        const model = runtime?.circuitModel;
        if (!model || !board || (kind && !board.getParts?.().some(part => part.kind === kind ||
            (part.kind === 'mcu' && String(part.params?.device).toLowerCase() === kind)))) return null;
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

    wired6502FirmwareRoute (...args) { return importerAction(this, 'wired6502FirmwareRoute', args); }

    blinkCircuitConfig (...args) { return importerAction(this, 'blinkCircuitConfig', args); }

    assembleAndRun (...args) { return importerAction(this, 'assembleAndRun', args); }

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

    prepareBlinkCircuit (...args) { return importerAction(this, 'prepareBlinkCircuit', args); }

    deliverAssembly (detail, blink, status, runningStatus = null) {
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
        // AVR and STC assembly run in the debugger, which mounts lazily: open
        // it, as a compiled sketch does, or the image waits in __bwPendingMedia
        // with "booting the AVR8js bench…" on screen. An STC lab's result is
        // in its registers, which only the debugger shows.
        if ((detail.format === 'avr-sketch' || (detail.format === 'firmware' && stcRunFor(detail.target)) ||
            detail.target === 'i8086') && !detail.keepCircuitView) {
            showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
                window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
        }
        // A bench run says "booting…" until the debugger reports the start;
        // runningStatus then replaces it, as Blink's status does.
        if (blink || runningStatus) {
            if (blink) detail.asmBlink = blink;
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
                resolve: () => finish(window.__bwPendingMedia?.detail === detail ? {status: runningStatus || status} : {}),
                reject: error => cancel({status: this.L.stError(error.message)}),
                // A cancelled boot must not leave "Assembling…" on screen.
                cancel: () => cancel({status: ''})
            };
            this._asmBlinkBoot = detail;
        }
        window.__bwPendingMedia = {type: 'asm', detail};
        window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
        if (!blink) this.setState({busy: false, status});
    }

    runPseudocodeOn8086 (...args) { return importerAction(this, 'runPseudocodeOn8086', args); }

    exportI8086 (...args) { return importerAction(this, 'exportI8086', args); }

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

    installLocalCompilerRouting (...args) { return importerAction(this, 'installLocalCompilerRouting', args); }

    directCExecutionTarget () {
        const route = directCProfile(this.codeDevice(), remoteToolchainsAllowed());
        return route?.kind === 'stage' ? {...route, label: this.L.noChips} : route;
    }

    runDirectC (...args) { return importerAction(this, 'runDirectC', args); }

    runCOn8086 (...args) { return importerAction(this, 'runCOn8086', args); }

    // LLVM-04: C → freestanding WebAssembly with the installed CrispLLVM pack, then
    // the declared main() export in its own Worker. Compiling never downloads and
    // never runs; a failed build carries no artifact, so nothing old can run.
    cancelLlvmBuild () {
        const request = this._llvmRequest;
        if (!request) return;
        this._llvmRequest = null;
        request.job?.cancel();
        request.run?.stop();
        const cancelledProblems = this._codeProblems?.cancel(request.problemTicket);
        if (!this._unmounted) this.setState(state => this._llvmRequest ? null : ({
            ...(cancelledProblems && state.codeProblems?.ticket === request.problemTicket ? {codeProblems: null} : {}),
            busy: false, running: false, status: pickLocale(this.props.locale) === 'de' ? 'Gestoppt.' : 'Stopped.'
        }));
    }

    adoptCurrentLlvmPack () {
        const identity = llvmPackIdentity(llvmPackRecord());
        if (!identity || this._unmounted) return;
        this.setState(state => state.codeDocument?.llvm ? {llvmPackMismatch: null, status: '',
            codeDocument: selectLlvmBuild(state.codeDocument, identity, state.codeDocument.llvm.profile)} : {llvmPackMismatch: null});
    }

    async llvmCompiler () {
        if (!this._llvmCompiler) this._llvmCompiler = await createLlvmCompiler();
        return this._llvmCompiler;
    }

    // Inspect only the installed pack. A Settings change can complete while
    // an earlier inspection is pending or after the user switches targets.
    refreshMosInstallation = async event => {
        const route = this._codeRunRoute;
        if (this._unmounted || route?.lang !== 'c' || route.device !== 'eater6502') return;
        const record = mosPackRecord();
        if (!record || (event && event.detail?.id !== record.id)) return;
        const probe = this._mosProbe = {};
        const state = await inspectLlvmPack({record}).catch(() => null);
        if (!this._unmounted && this._codeRunRoute === route && this._mosProbe === probe) {
            this.setState({mosPackInstalled: Boolean(state?.complete)});
        }
    };

    async installLlvmPackNow (record = llvmPackRecord()) {
        if (!remoteToolchainsAllowed() || !record || this.state.llvmInstalling || this._unmounted) return;
        const de = pickLocale(this.props.locale) === 'de';
        this.setState({llvmInstalling: true, status: de ? 'Clang-Paket wird geladen…' : 'Downloading the Clang pack…'});
        try {
            await installLlvmPack({record, onProgress: ({done, total}) => {
                if (!this._unmounted) this.setState({status: `${de ? 'Clang-Paket' : 'Clang pack'}: ${done}/${total}`});
            }});
            const state = await inspectLlvmPack({record});
            if (!state.complete) throw new Error(de ? 'Prüfung fehlgeschlagen' : 'Verification failed');
            const mos = record.id === mosPackRecord()?.id;
            if (mos) this._mosProbe = null;
            if (!this._unmounted) this.setState({llvmInstalling: false,
                ...(mos ? {mosPackInstalled: true} : {llvmPackState: state}),
                status: de ? 'Clang-Paket installiert und geprüft.' : 'Clang pack installed and verified.'});
        } catch (error) {
            if (!this._unmounted) this.setState({llvmInstalling: false,
                status: `${de ? 'Clang-Paket nicht installiert' : 'Clang pack not installed'}: ${error.message}`});
        }
    }

    async runCWithLlvm (profileId = DEFAULT_LLVM_PROFILE, checkOnly = false) {
        if (this._unmounted || this.state.busy || this.state.running || this._llvmRequest || this.state.lang !== 'c') return;
        const de = pickLocale(this.props.locale) === 'de';
        const record = llvmPackRecord();
        const source = this.activeCode();
        if (!record || !source.trim()) return;
        const profile = llvmProfile(profileId);
        if (!profile || !record.targets.includes(profile.target) || (!checkOnly && profile.kind === 'firmware')) return;
        const identity = llvmPackIdentity(record);
        // A project saved with another pack: show that, and switch only when asked.
        const saved = this.state.codeDocument?.llvm;
        if (saved && saved.manifestSha256 !== identity.manifestSha256) {
            this.setState({llvmPackMismatch: saved, status: de ?
                `Dieses Projekt wurde mit CrispLLVM ${saved.version} (${saved.manifestSha256.slice(0, 12)}) übersetzt; diese App enthält ${identity.version}.` :
                `This project was built with CrispLLVM ${saved.version} (${saved.manifestSha256.slice(0, 12)}); this app provides ${identity.version}.`});
            return;
        }
        const compileState = {...this.state};
        const codeRoute = this._codeRunRoute;
        const vm = this.props.vm;
        const matchesSource = (state = this.state) => this._codeRunRoute === codeRoute && state.lang === 'c' &&
            state.buffers === compileState.buffers && state.codeDocument === compileState.codeDocument && this.props.vm === vm;
        const problemTicket = this.beginCodeProblems();
        const request = this._llvmRequest = {problemTicket, matchesSource, job: null, run: null};
        const current = (state = this.state) => !this._unmounted && this._llvmRequest === request && matchesSource(state);
        // A batched React update can run after finally releases the worker.
        // The Problems ticket still owns this result until cancellation or a newer request.
        const ownsResult = state => !this._unmounted && this._codeProblems?.ticket === problemTicket && matchesSource(state);
        this.setState({busy: true, status: checkOnly ? (de ? 'Clang prüft…' : 'Checking with Clang…') :
            (de ? 'Clang übersetzt…' : 'Compiling with Clang…'), output: null, codeProblems: null});
        try {
            const packState = await inspectLlvmPack();
            if (!current()) return;
            if (!packState.complete) {
                this.setState({llvmPackState: packState, status: packState.stale ?
                    (de ? 'Das installierte Clang-Paket ist eine andere Version. Bitte neu installieren.' :
                        'The installed Clang pack is a different version. Install the pinned pack.') :
                    (de ? 'Das Clang-Paket ist nicht installiert (optionaler Download).' :
                        'The Clang pack is not installed (optional download).')});
                return;
            }
            const handle = await this.llvmCompiler();
            if (!current()) return;
            if (profile.cxxLibrary && !await llvmLibrarySupported(handle, profile)) {
                if (current()) this.setState({status: de ? 'Dieses Clang-Paket unterstützt libc++ nicht.' :
                    'This Clang pack does not support libc++.'});
                return;
            }
            if (!current()) return;
            const {compiler, adapter} = handle;
            const filename = profile.filename || LLVM_FILENAME;
            const document = compileState.codeDocument;
            const input = llvmBuildRequest(source, {profile: profile.id, packageIdentity: identity,
                documentId: this.ideEditorIdentity?.() ?? null, revision: document?.revision ?? null});
            request.job = compiler.submit(checkOnly ? {...input, operation: 'check'} : input);
            const result = await request.job.result;
            if (!current()) return;
            if (!result.ok) {
                this.setState(state => ownsResult(state) ? {output: result.log, llvmPackState: packState,
                    status: de ? 'Clang hat Fehler gemeldet (siehe Probleme).' : 'Clang reported errors (see Problems).',
                    ...this.codeProblemPatch(problemTicket, llvmProblemValue(result, filename),
                        {producer: LLVM_PRODUCER, sourceKind: 'authored', filename}, state)} : null);
                return;
            }
            if (checkOnly) {
                // A syntax check never starts a runner or records a build on the document.
                const warnings = llvmProblemValue(result, filename);
                this.setState(state => ownsResult(state) ? {output: result.log, llvmPackState: packState,
                    status: warnings.diagnostics.length ? (de ? 'Clang meldet Warnungen.' : 'Clang reported warnings.') :
                        (de ? 'Syntaxprüfung bestanden.' : 'Syntax check passed.'),
                    ...this.codeProblemPatch(problemTicket, warnings.diagnostics.length ? warnings : null,
                        {producer: LLVM_PRODUCER, sourceKind: 'authored', filename}, state)} : null);
                return;
            }
            const runningLabel = profile.kind === 'wasi' ? (de ? 'Programm läuft…' : 'Program running…') :
                de ? `${profile.entry}() läuft…` : `Running ${profile.entry}()…`;
            this.setState(state => current(state) ? {running: true, llvmPackState: packState, output: '',
                ...this.codeProblemPatch(problemTicket, null, {producer: LLVM_PRODUCER, sourceKind: 'authored'}, state),
                status: runningLabel} : null);
            let line;
            let programOutput = '';
            if (profile.kind === 'wasi') {
                // Stream the console into the output pane (at most ~10 updates a second).
                let flushTimer = null;
                const flush = () => {
                    flushTimer = null;
                    if (current()) this.setState({output: programOutput});
                };
                request.run = adapter.runWasiInWorker(result.artifact, {timeoutMs: profile.runTimeoutMs,
                    onOutput: (_fd, text) => {
                        programOutput += text;
                        if (!flushTimer) flushTimer = setTimeout(flush, 100);
                    }});
                try {
                    const run = await request.run.result;
                    line = de ? `Programm beendet mit Code ${run.exitCode}` : `Program exited with code ${run.exitCode}`;
                    if (run.truncated) line += de ? ' (Ausgabe gekürzt)' : ' (output truncated)';
                } catch (error) {
                    if (error.code === 'stopped') return;
                    line = error.code === 'timeout' ? (de ? `Nach ${profile.runTimeoutMs / 1000} s angehalten` :
                        `Stopped after ${profile.runTimeoutMs / 1000} s`) : `${de ? 'Programmfehler' : 'Program failed'}: ${error.message}`;
                } finally {
                    clearTimeout(flushTimer);
                }
            } else {
                request.run = runLlvmExport(result.artifact, profile.entry, {timeoutMs: profile.runTimeoutMs});
                try {
                    const {value} = await request.run.result;
                    line = `${profile.entry}() returned ${value}`;
                } catch (error) {
                    if (error.code === 'stopped') return;
                    line = `${profile.entry}(): ${error.message}`;
                }
            }
            if (!current()) return;
            const summary = llvmBuildSummary(result, profile);
            this.setState(state => {
                if (!ownsResult(state)) return null;
                const same = state.codeDocument?.llvm?.manifestSha256 === identity.manifestSha256 &&
                    state.codeDocument?.llvm?.profile === profile.id;
                return {output: `${programOutput}${programOutput && !programOutput.endsWith('\n') ? '\n' : ''}${line}\n${summary}\nCrispLLVM ${identity.version} · adapter ${adapter.ADAPTER_VERSION}`,
                    status: line,
                    // Only the pack identity changes; buffers and revision are untouched.
                    ...(!same && state.codeDocument ? {codeDocument: selectLlvmBuild(state.codeDocument, identity, profile.id)} : {})};
            });
        } catch (error) {
            if (current() && error?.code !== 'cancelled') {
                this.setState({status: `${de ? 'Clang-Route fehlgeschlagen' : 'Clang route failed'}: ${error.message}`});
            }
        } finally {
            if (this._llvmRequest === request) {
                this._llvmRequest = null;
                if (!this._unmounted) this.setState({busy: false, running: false});
            }
        }
    }

    // Both RISC-V C compilers produce the same loadable image as ASM.
    // fe's own interpreter on RISC-V: one generated C file (bw-lang/fe-target-c.js)
    // on the hosted full-C route, booted like any RISC-V C program.
    runFeOnRiscv () {
        if (!this.activeCode().trim()) return;
        return this.runCOnRiscv('server', feProgramToC);
    }

    // Jim Tcl the same way (bw-lang/tcl-target-c.js); its 650 KB source is
    // fetched on demand and checked against the pinned hash, never bundled.
    runTclOnRiscv () {
        return this.runCOnRiscv('server', fetchTclProgramC);
    }

    // zForth the same way (bw-lang/forth-target-c.js).
    runForthOnRiscv () {
        if (!this.activeCode().trim()) return;
        return this.runCOnRiscv('server', forthProgramToC);
    }

    runPseudocodeOnRiscv () {
        return this.runCOnRiscv('server', async source =>
            lowerMachinePseudocode((await this.lib()).default, source, 'riscv32'));
    }

    runCOnRiscv (...args) { return importerAction(this, 'runCOnRiscv', args); }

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

    lowerBenchBlocks (...args) { return importerAction(this, 'lowerBenchBlocks', args); }

    z80SourceDebugInfo (...args) { return importerAction(this, 'z80SourceDebugInfo', args); }

    runCOnZ80 (...args) { return importerAction(this, 'runCOnZ80', args); }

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
    activeVisualSketchCircuit () {
        const example = this._lastCatalogExample;
        const device = this.currentDevice();
        if (!example?.sketchBoardOutput || (example.machine !== device && !example.machines?.includes(device))) return null;
        const board = sketchBoardCircuit(device, example.outputLed, example.inputButton)?.parts[0];
        return board && this.captureWiredCodeCircuit(board.kind);
    }

    async runCOnEaterWithLlvm () {
        if (this._unmounted || this.state.busy || this.state.running ||
            this.state.lang !== 'c' || this.codeDevice() !== 'eater6502') return;
        const source = this.state.buffers.c || '';
        if (!source.trim()) return;
        const build = this.beginCodeCBuild();
        if (!build) return;
        this._codeBuild.stopOnCodeStop = true;
        const de = pickLocale(this.props.locale) === 'de';
        this.setState({busy: true, output: null, codeProblems: null,
            status: de ? 'LLVM-MOS übersetzt…' : 'Compiling with LLVM-MOS…'});
        let detail;
        try {
            const built = await compileMosWithLlvm(source, {signal: build.signal});
            detail = {...await mosEaterDetail(built), codeRoute: this._codeRunRoute};
        } catch (error) {
            if (build.finish()) this.setState({busy: false, output: error.message,
                ...(error.code === 'missing-mos-pack' ? {mosPackInstalled: false} : {}), status: this.L.stError(error.message)});
            return;
        }
        if (!build.finish()) return;
        this.leaveCardiac();
        showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
            window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
        this.setState({mosPackInstalled: true});
        this.deliverAssembly(detail, null, 'LLVM-MOS · Eater W65C02 · 32 KiB');
    }

    // LLVM-06: C -> stm32f103-console ELF with the CrispLLVM pack -> the Debug
    // panel's LabWired STM32F103 (USART1 is its Serial console).
    async runCOnStm32WithLlvm () {
        const source = this.state.buffers.c || '';
        if (!source.trim()) return;
        const de = pickLocale(this.props.locale) === 'de';
        const build = this.beginCodeCBuild(undefined, {allowLanguageSwitch: true});
        if (!build) return;
        const problems = this.beginCodeProblems();
        this.setState({busy: true, output: null, codeProblems: null,
            status: de ? 'Clang übersetzt für den STM32F103…' : 'Compiling for the STM32F103 with Clang…'});
        let built;
        let stm32Debug;
        try {
            if (!await loadLabwired()) throw Object.assign(new Error('The LabWired simulator is unavailable in this build.'), {reason: 'transport'});
            built = await compileStm32WithLlvm(source, {signal: build.signal, debug: true});
            // The Code editor is shared with DOS. Only an STM32 build needs the DWARF binding.
            const {stm32DebugBinding} = await import(
                /* webpackChunkName: "bw-debug-stm32-llvm-source" */ '../../lib/bw-debug/stm32-llvm-source.js');
            if (build.current()) stm32Debug = stm32DebugBinding(built.elf, source, this.codeSourceDebugIdentity(source, 'c'));
        } catch (e) {
            if (!build.finish()) return;
            this.setState(state => ({busy: false, output: (e && (e.log || e.result?.log)) || null,
                status: e?.reason === 'source' ? (de ? `Clang hat Fehler gemeldet: ${e.message}` : `Clang reported errors: ${e.message}`) :
                    `${de ? 'Clang-Route nicht verfügbar' : 'Clang route unavailable'}: ${e?.message || e}`,
                ...(e?.result ? this.codeProblemPatch(problems, llvmProblemValue(e.result),
                    {producer: LLVM_PRODUCER, sourceKind: 'authored', filename: LLVM_FILENAME}, state) : {})}));
            return;
        }
        if (!build.finish()) return;
        this.setState(this.codeProblemPatch(problems, null, {producer: LLVM_PRODUCER, sourceKind: 'authored'}));
        showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
            window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
        recordDiagnostic('code', 'C compiled', {machine: 'stm32f103', bytes: built.bytes, compiler: built.compiler});
        const detail = stm32LabwiredDetail(built.elf, this._codeRunRoute);
        detail.firmware.stm32Debug = stm32Debug;
        detail.firmware.sourceBreakpoints = [...(this.state.ideBreakpoints || [])];
        this.deliverAssembly(detail, null, `${built.bytes} bytes ELF · ${built.compiler}`);
    }

    runSketchOnAvr (...args) { return importerAction(this, 'runSketchOnAvr', args); }

    runBasicOn8086 (...args) { return importerAction(this, 'runBasicOn8086', args); }

    runBasicOnRealDos (...args) { return importerAction(this, 'runBasicOnRealDos', args); }

    runBasicOnDosInterp (...args) { return importerAction(this, 'runBasicOnDosInterp', args); }

    runDosInterpreter (...args) { return importerAction(this, 'runDosInterpreter', args); }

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

    runForthOnCpm (...args) { return importerAction(this, 'runForthOnCpm', args); }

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

    translateKeil (...args) { return importerAction(this, 'translateKeil', args); }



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

    chooseEditorLanguage (...args) { return importerAction(this, 'chooseEditorLanguage', args); }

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
            exampleControllerWidgets: withController ? exampleControllerNames(runtime, this._lastCatalogExample) : [],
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

    retireStaleTrainers (...args) { return importerAction(this, 'retireStaleTrainers', args); }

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

    restoreMachineSnapshot (...args) { return importerAction(this, 'restoreMachineSnapshot', args); }

    recordMachineHistory (label, before, after) {
        const vm = this.props.vm;
        if (!vm.bwProjectHistory) return;
        const restore = snapshot => {
            this._machineSwitchRequest = null;
            return this.restoreMachineSnapshot(snapshot, vm);
        };
        recordProjectEdit({label, undo: () => restore(before), redo: () => restore(after)});
    }

    setDevice (...args) { return importerAction(this, 'setDevice', args); }

    applyDeviceSelection (...args) { return importerAction(this, 'applyDeviceSelection', args); }

    runSpikeUsb (...args) { return importerAction(this, 'runSpikeUsb', args); }

    deployToPico (...args) { return importerAction(this, 'deployToPico', args); }

    writePicoProgram (...args) { return importerAction(this, 'writePicoProgram', args); }

    firmwareCSource (...args) { return importerAction(this, 'firmwareCSource', args); }

    flashStm32ViaSwd (...args) { return importerAction(this, 'flashStm32ViaSwd', args); }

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

    hostedCompileC (...args) { return importerAction(this, 'hostedCompileC', args); }

    deployPicoUf2 (...args) { return importerAction(this, 'deployPicoUf2', args); }

    flashToBoard (...args) { return importerAction(this, 'flashToBoard', args); }

    writeFirmwareWhenAvailable (...args) { return importerAction(this, 'writeFirmwareWhenAvailable', args); }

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
            const standalone = this.standaloneBasicProfile(lang);
            if (!ownsEditor(this.state) || lang === document.lang || !src || !src.trim() ||
                standalone?.guestLibrary || standalone?.inlineCpu || standalone?.id === 'cpcbasic' || isRetroProfile(standalone?.id)) {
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

    skulptSource (...args) { return importerAction(this, 'skulptSource', args); }

    loadSkulpt (...args) { return importerAction(this, 'loadSkulpt', args); }

    runJsMain (...args) { return importerAction(this, 'runJsMain', args); }

    makeSimBoard (...args) { return importerAction(this, 'makeSimBoard', args); }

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

    runPyMain (...args) { return importerAction(this, 'runPyMain', args); }

    releaseCodeStopRuntime () {
        const binding = this._codeStopBinding;
        this._codeStopBinding = null;
        if (!binding) return;
        binding.runtime.removeListener('PROJECT_STOP_ALL', binding.stop);
        if (binding.loaded) binding.runtime.removeListener('PROJECT_LOADED', binding.loaded);
    }

    bindCodeStopRuntime () {
        this.releaseCodeStopRuntime();
        const vm = this.props.vm;
        const runtime = vm?.runtime;
        if (this._unmounted || !runtime) return;
        const binding = this._codeStopBinding = {runtime};
        const current = () => !this._unmounted && this._codeStopBinding === binding && this.props.vm === vm && vm.runtime === runtime;
        binding.stop = () => { if (current()) this._onStopCodeRun(); };
        runtime.on('PROJECT_STOP_ALL', binding.stop);
        if (this.clearInAppSql && current()) {
            binding.loaded = () => { if (current()) this.clearInAppSql(); };
            runtime.on('PROJECT_LOADED', binding.loaded);
        }
    }

    _onExplicitStopCodeRun = () => {
        this._codeProblems?.invalidate();
        if (!this._unmounted && this.state.codeProblems) this.setState({codeProblems: null});
        // A VM stop is also emitted during Run. Only an explicit Stop cancels a pending compiler.
        const build = this._codeBuild;
        if (build) {
            this._codeBuild = null;
            build.controller.abort();
            if (!this._unmounted) this.setState(() => this._codeBuild ? null :
                {busy: false, status: '', ...(build.running && {running: false})});
        }
        this._asmBlinkBoot?.bootCompletion.cancel();
        if (this._codeExampleSelection?.busy) this.cancelCodeExampleSelection();
        if (this._libraryBuild) this.cancelLibraryBuild();
        this.cancelLibraryProgramRun();
        if (this._basicCompileRequest) this.cancelBasicCompilation();
        this._cancelCodeTarget?.();
        if (this.state.blinkChoice) this.setState({blinkChoice: null});
        this.stopCodeRun();
    };

    beginCodeConsoleRun () {
        if (this._unmounted) return null;
        const vm = this.props.vm;
        const request = this._codeConsoleAdmission = {vm, vmRuntime: vm?.runtime, route: this._codeRunRoute};
        this.disposeCodeRun({consoleAdmission: request});
        return !this._unmounted && this._codeConsoleAdmission === request && this.props.vm === vm &&
            vm?.runtime === request.vmRuntime && request.route === this._codeRunRoute ? request : null;
    }

    ownsCodeConsole (request) {
        return !this._unmounted && request && this._codeRunRequest === request && this.props.vm === request.vm &&
            this.props.vm?.runtime === request.vmRuntime && this._codeRunRoute === request.route;
    }

    loadCodeLineDebugAdapter () {
        return import('../../lib/bw-debug/line-event-ide-adapter.js');
    }

    stopCodeRun () {
        const session = this._codeSession;
        const sdl = this._crispSdlRun;
        this._codeConsoleAdmission = null;
        if (this._assemblyRun || this.state.assemblySnapshot) this.stopBasic6502();
        if (this._llvmRequest) this.cancelLlvmBuild();
        this.stopCrispBasicWasmBuild?.();
        this.stopRetroMachine?.();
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
        this._crisplibFirmwarePicker = null;
        if (this._libraryBuild?.stopOnCodeStop) this.cancelLibraryBuild();
        const program = this.state.libraryProgram;
        if ((program?.compilerTarget === 'kim1-cpm65' || program?.language === 'pascal-m' ||
            program?.basicProfile?.dialect === 'tiny-basic') && !this._libraryProgramRun?.publishingTerminal) {
            this.cancelLibraryProgramRun();
        }
        if (this._codeRunRequest?.dosBasicDisplay) this.disposeCodeRun();
        else if (this._retroBasicRun) this.disposeCodeRun({retainBbcScreen: true});
        if (this._picoSimRequest || this._picoSimStop) this.stopPicoSim();
        if (this._picoBasicHardware) {
            if (this.state.busy) this.closePicoBasicHardware();
            else this._picoBasicHardware.session?.terminal.send([3]);
        }
        if (session === this._codeSession) session?.stop();
        if (sdl === this._crispSdlRun) sdl?.session.stop();
    }

    disposeCodeRun ({retainBbcScreen = false, consoleAdmission} = {}) {
        if (this._codeConsoleAdmission !== consoleAdmission) this._codeConsoleAdmission = null;
        const admission = this._codeConsoleAdmission;
        const route = this._codeRunRoute;
        const request = this._codeRunRequest;
        const session = this._codeSession;
        const retro = this._retroBasicRun;
        const retroMachine = this._retroSession;
        const sdl = this._crispSdlRun;
        const sound = this._z80Sound;
        const disk = this._pdp11DiskRequest;
        const owned = request || session || retro || sdl?.active;
        // A cleanup callback can start a newer console. Retire only the captured owners.
        this._codeRunRequest = null;
        this._codeSession = null;
        this._retroBasicRun = null;
        this._crispSdlRun = null;
        this._z80Sound = null;
        this._pdp11DiskRequest = null;
        this._compiledFileRequest = null;
        const ownsCleanup = () => this._codeConsoleAdmission === admission && this._codeRunRoute === route &&
            !this._codeRunRequest && !this._codeSession && !this._retroBasicRun && !this._crispSdlRun;
        const retire = fn => {
            try { fn(); } catch (error) {
                recordDiagnostic('code', 'console cleanup failed', {error: error?.message || String(error)});
            }
        };
        if (this._assemblyRun || this.state.assemblySnapshot) retire(() => this.stopBasic6502());
        if (ownsCleanup()) retire(() => this.stopCrispBasicWasmBuild?.());
        if (ownsCleanup()) retire(() => this.stopRetroMachine?.());
        if (ownsCleanup()) retire(() => this.closeCrispBasicScreen?.());
        if (ownsCleanup() && !retainBbcScreen) {
            retire(() => this._electronScreenRelease?.());
            this._electronScreenRelease = null;
        }
        if (ownsCleanup()) retire(() => this._kim1BasicTerminal?.());
        if (ownsCleanup() && this._sqliteRequest) retire(() => this.stopInAppSql());
        if (disk?.controller) {
            retire(() => disk.controller.abort());
            if (!this._unmounted && ownsCleanup()) this.setState(() => this._pdp11DiskRequest || !ownsCleanup() ? null :
                {pdp11DiskDownloading: false, showPdp11DiskDialog: false});
        }
        if (ownsCleanup()) retire(() => this._ackConsoleUnmirror?.());
        retire(() => sdl?.session.dispose());
        retire(() => retro?.controller?.abort());
        retire(() => sound?.stop());
        if (retro?.frame != null) retire(() => cancelAnimationFrame(retro.frame));
        retire(() => request?.releaseDebug?.());
        retire(() => request?.display?.close());
        if (ownsCleanup()) {
            // Stop freezes the Controller screen. Route teardown releases it.
            if (retainBbcScreen) retire(() => this._bbcZ80Screen?.update({keyboard: null, inputMethod: null}));
            else retire(() => this.closeBbcZ80Screen());
        }
        retire(() => session?.dispose());
        if (owned && !this._unmounted) this.setState(() => this._unmounted || !ownsCleanup() ? null : {
            running: false, codeSessionRunning: false, codeSessionDebugging: false,
            codeInput: null, codeInputValue: '', codeRunLabel: '',
            ...((retro || sdl || (retroMachine && retroMachine.request === request)) && {status: ''}),
            ...(retro && {basicDirectKeys: false, basicInputError: ''})
        });
    }

    /** The Z80-bench BBC BASIC screen face of the last run (kept after it ends). */
    closeBbcZ80Screen () {
        const screen = this._bbcZ80Screen;
        if (!screen) return;
        const request = this._codeRunRequest;
        this._bbcZ80Screen = null;
        screen.close();
        if (!this._unmounted) this.setState(() => this._unmounted || this._bbcZ80Screen || this._codeRunRequest !== request ?
            null : {basicOnScreen: false, basicRawOutput: '', output: null});
    }

    /** The in-app CrispBASIC screen face of the last run (kept after it ends). */
    closeCrispBasicScreen () {
        const screen = this._crispBasicScreen;
        if (!screen) return;
        this._crispBasicScreen = null;
        screen.close();
        if (!this._unmounted) this.setState({basicOnScreen: false});
    }

    submitCodeInput (event, expectedInput = this.state.codeInput) {
        if (event) event.preventDefault();
        const session = this._codeSession;
        const input = this.state.codeInput;
        const request = this._codeRunRequest;
        if (!this.ownsCodeConsole(request) || !session || !input || input !== expectedInput || input.runId !== session.id) return;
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

    run (...args) { return importerAction(this, 'run', args); }
    closeRetroScreen () {
        const release = this._retroScreenRelease;
        this._retroScreenRelease = null;
        release?.();
    }

    stopRetroMachine () {
        // A screen-face run (#2647). CPC Electron editions (#2668) also abort their
        // loader, and stopping clears the running state at once.
        const run = this._retroSession;
        this._retroSession = null;
        const session = run?.session;
        if (run) run.session = null;
        this.closeRetroScreen();
        if (!this._unmounted && this.state.cpcFrame) this.setState({cpcFrame: null});
        if (!run) return;
        run.controller?.abort();
        if (this._codeRunRequest === run.request) {
            this._codeRunRequest = null;
            if (!this._unmounted) this.setState({running: false, codeSessionRunning: false, codeRunLabel: '', status: ''});
        }
        session?.stop();
    }

    runRetroMachine (...args) { return importerAction(this, 'runRetroMachine', args); }

    renderCpcRomDialog () {
        if (!this.state.showCpcRomDialog || this.props.isVisible === false) return null;
        const de = pickLocale(this.props.locale) === 'de';
        const title = de ? 'CPC-6128-ROMs laden' : 'Load the CPC 6128 ROMs';
        const close = () => this.setState({showCpcRomDialog: false});
        const read = async form => {
            const pick = async name => {
                const file = form.elements[name]?.files?.[0];
                return file ? new Uint8Array(await file.arrayBuffer()) : null;
            };
            const roms = {os: await pick('os'), basic: await pick('basic'), amsdos: await pick('amsdos')};
            storeCpcRoms(roms);
        };
        return createPortal(<dialog aria-label={title} data-testid="bw-cpc-rom-dialog"
            ref={node => { if (node && !node.open) node.showModal(); }}
            onCancel={event => { event.preventDefault(); close(); }} style={{maxWidth: 'min(560px, 88vw)'}}>
            <form style={{display: 'grid', gap: 10}} onSubmit={event => {
                event.preventDefault();
                read(event.currentTarget).then(() => {
                    close();
                    this.setState({status: de ? 'CPC-ROMs gespeichert.' : 'CPC ROMs saved.'});
                    this.runBasic();
                }, error => this.setState({status: this.L.stError(retroErrorMessage(error, pickLocale(this.props.locale)))}));
            }}>
                <strong>{title}</strong>
                <span>{de ?
                    'Brickwright liefert keine Amstrad-ROMs. Wähle die 16-KiB-ROMs deines CPC 6128. Sie bleiben nur in diesem Browser.' :
                    'Brickwright ships no Amstrad ROMs. Choose the 16 KiB ROMs of your CPC 6128. They stay in this browser only.'}</span>
                <small>{de ?
                    'Die CPC-ROMs sind urheberrechtlich geschützt (Amstrad plc; BASIC: Locomotive Software).' :
                    'The CPC ROMs are copyrighted (Amstrad plc; BASIC: Locomotive Software).'}</small>
                <label>OS (6128 firmware) <input type="file" name="os" accept=".rom,.bin" required /></label>
                <label>BASIC 1.1 <input type="file" name="basic" accept=".rom,.bin" required /></label>
                <label>AMSDOS {de ? '(optional)' : '(optional)'} <input type="file" name="amsdos" accept=".rom,.bin" /></label>
                <div style={{display: 'flex', flexWrap: 'wrap', gap: 8}}>
                    <button type="submit" data-testid="bw-cpc-rom-save">{de ? 'Speichern und ausführen' : 'Save and run'}</button>
                    {storedCpcRoms() && <button type="button" onClick={() => { forgetCpcRoms(); close(); }}>
                        {de ? 'Gespeicherte ROMs vergessen' : 'Forget saved ROMs'}</button>}
                    <button type="button" onClick={close}>{de ? 'Abbrechen' : 'Cancel'}</button>
                </div>
            </form>
        </dialog>, document.body);
    }

    /**
     * Run CPCBasic (Locomotive BASIC 1.1) in a worker on the Scratch stage
     * console. Frames are bounded RGBA images of the CPC screen.
     */
    handleCpcBasicScreenKey (request, key) {
        const session = this._codeSession;
        if (!session || !this.ownsCodeConsole(request)) return;
        const input = this.state.codeInput;
        const character = key.length === 1;
        if (!input || input.runId !== session.id) {
            const cpcKey = {Enter: '\r', Backspace: '\x7f', Escape: '\x1b'}[key];
            if (character || cpcKey) session.sendKey(character ? key : cpcKey);
            return;
        }
        if (key === 'Enter') {
            this.submitCodeInput(null, input);
        } else if (character || key === 'Backspace') {
            this.setState(state => {
                if (!this.ownsCodeConsole(request) || this._codeSession !== session || state.codeInput !== input) return null;
                const line = state.codeInputValue;
                return {codeInputValue: character ? (line + key).slice(0, 65536) : line.slice(0, -1)};
            });
        }
    }

    runCpcBasicSession (...args) { return importerAction(this, 'runCpcBasicSession', args); }
    runPicoSim (...args) { return importerAction(this, 'runPicoSim', args); }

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

    spikeCodeArena (...args) { return importerAction(this, 'spikeCodeArena', args); }

    startSpikeCodeFirmware (...args) { return importerAction(this, 'startSpikeCodeFirmware', args); }

    runOnNuttxPython (...args) { return importerAction(this, 'runOnNuttxPython', args); }

    runOnMicroPythonImage (...args) { return importerAction(this, 'runOnMicroPythonImage', args); }

    runOnSpikeFirmware (...args) { return importerAction(this, 'runOnSpikeFirmware', args); }

    runOnSpike3 (...args) { return importerAction(this, 'runOnSpike3', args); }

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

    flashMicrobitSimDebugAuthored (...args) { return importerAction(this, 'flashMicrobitSimDebugAuthored', args); }

    flashMicrobitSimDebug (...args) { return importerAction(this, 'flashMicrobitSimDebug', args); }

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

    _compileNqc (...args) { return importerAction(this, '_compileNqc', args); }

    compileNqcToFile (...args) { return importerAction(this, 'compileNqcToFile', args); }

    sendNqcToBrick (...args) { return importerAction(this, 'sendNqcToBrick', args); }

    loadCrispBasicRunner (...args) { return importerAction(this, 'loadCrispBasicRunner', args); }

    chooseCodeTarget (title, options, preferredId = null) {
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
            const initialId = options.find(option => option.id === preferredId)?.id ?? options[0].id;
            this.setState({actionsOpen: false, codeTargetDialog: {title, options, initialId, finish, isCurrent}});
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
                    defaultValue={dialog.initialId}>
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

    loadPdp11Disk (...args) { return importerAction(this, 'loadPdp11Disk', args); }

    runGPascal (...args) { return importerAction(this, 'runGPascal', args); }

    exportPascualDesktopC (...args) { return importerAction(this, 'exportPascualDesktopC', args); }

    importGPascalRom (...args) { return importerAction(this, 'importGPascalRom', args); }

    runCrispLibCircuit (...args) { return importerAction(this, 'runCrispLibCircuit', args); }

    runAck (...args) { return importerAction(this, 'runAck', args); }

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

    ackNativeSourceDebugInfo (...args) { return importerAction(this, 'ackNativeSourceDebugInfo', args); }

    /** Breakpoints on an EM22/EM44 source route: compile with line information for em_int line stops. */
    ackEmDebugRequested (route, download) {
        return !download && ackEmSourceDebuggable(route) && this.state.ideBreakpoints.length > 0;
    }

    runAckEmDebug (...args) { return importerAction(this, 'runAckEmDebug', args); }

    runAckConsole (...args) { return importerAction(this, 'runAckConsole', args); }

    runNativeCowgol (...args) { return importerAction(this, 'runNativeCowgol', args); }

    runPseudocodeOnMicrobit (...args) { return importerAction(this, 'runPseudocodeOnMicrobit', args); }

    runStagePseudocode (...args) { return importerAction(this, 'runStagePseudocode', args); }

    ensurePseudocodeMachine (...args) { return importerAction(this, 'ensurePseudocodeMachine', args); }

    runCrispBasicConsole (...args) { return importerAction(this, 'runCrispBasicConsole', args); }

    // LLVM-08b: BASIC -> CrispBASIC's C99 (wasm32-wasi) -> Clang (CrispLLVM pack)
    // -> the WASI console Worker, with streamed output; Stop ends the compile or
    // the program. Runtime errors name their BASIC line.
    async runCrispBasicWithLlvm () {
        const {lang, buffers, basicFilename, basicProfile} = this.state;
        if (lang !== 'basic' || !this.selectedBasicProfile()?.llvm ||
            this._unmounted || this.state.busy || this.state.running || this.state.basicResetting ||
            this.state.basicGenerationFailed) return;
        const source = this.activeCode();
        if (!source.trim() || this.basicGenerationPlaceholder(source)) return;
        const de = pickLocale(this.props.locale) === 'de';
        const codeRoute = this._codeRunRoute;
        const vm = this.props.vm;
        const controller = new AbortController();
        const matchesSource = (state = this.state) => state.lang === lang && state.buffers === buffers &&
            state.basicProfile === basicProfile && this.props.vm === vm;
        const build = {signal: controller.signal, abort: () => controller.abort(), matchesSource, allowLanguageSwitch: true, stopOnCodeStop: true};
        this._libraryBuild = build;
        const current = (state = this.state) => !this._unmounted && !build.signal.aborted &&
            this._libraryBuild === build && this._codeRunRoute === codeRoute && matchesSource(state);
        const filename = basicFilename || 'editor.bas';
        this.setState({busy: true, output: '', basicRawOutput: '', basicDiagnostic: null,
            status: de ? 'BASIC wird mit Clang übersetzt…' : 'Compiling BASIC with Clang…'});
        let job = null;
        let run = null;
        build.signal.addEventListener('abort', () => { job?.cancel(); run?.stop(); }, {once: true});
        try {
            const packState = await inspectLlvmPack();
            if (!current()) return;
            if (!packState.complete) {
                this.setState({llvmPackState: packState, status: de ? 'Das Clang-Paket ist nicht installiert (Einstellungen → Werkzeuge).' :
                    'The Clang pack is not installed (Settings → Toolchains).'});
                return;
            }
            const exported = await exportBasicForWasi(source, {filename});
            if (!current()) return;
            const {compiler, adapter} = await this.llvmCompiler();
            if (!current()) return;
            job = compiler.submit({target: 'wasm32-wasi-console', opt: '-O2', units: [BASIC_C_FILENAME], exports: [],
                files: {[BASIC_C_FILENAME]: exported.c}, package: {manifestSha256: llvmPackIdentity(llvmPackRecord()).manifestSha256}});
            const result = await job.result;
            if (!current()) return;
            if (!result.ok) {
                // Generated C refused: a compiler/exporter defect, not an edit the user can locate in BASIC.
                this.setState({output: result.log, status: de ? 'Clang hat das erzeugte C abgelehnt (siehe Ausgabe).' :
                    'Clang refused the generated C (see output).'});
                return;
            }
            this.setState({running: true, status: de ? 'Programm läuft…' : 'Program running…'});
            let text = '';
            let flushTimer = null;
            const flush = () => { flushTimer = null; if (current()) this.setState({output: text}); };
            run = adapter.runWasiInWorker(result.artifact, {timeoutMs: 120000, stdoutEncoding: 'latin1',
                onOutput: (_fd, chunk) => { text += chunk; if (!flushTimer) flushTimer = setTimeout(flush, 100); }});
            let ended;
            try { ended = await run.result; } finally { clearTimeout(flushTimer); }
            if (!current()) return;
            const failure = basicRuntimeError(ended.stderr);
            this.setState({output: text, status: failure ? `${de ? 'Zeile' : 'Line'} ${failure.line}: ${failure.message}` :
                (de ? `Programm beendet (Code ${ended.exitCode})` : `Program finished (code ${ended.exitCode})`),
            ...(failure ? {basicDiagnostic: {line: failure.line, message: failure.message}} : {})});
            if (failure) this.setHighlightedLine(failure.line);
        } catch (error) {
            if (!current() || error?.code === 'stopped' || error?.code === 'cancelled' || error?.name === 'AbortError') return;
            if (error?.code === 'timeout') {
                this.setState({status: de ? 'Nach 120 s angehalten' : 'Stopped after 120 s'});
                return;
            }
            const diagnostic = this.crispBasicDiagnostic(error, filename);
            this.setState({status: diagnostic.message, basicDiagnostic: diagnostic});
            if (diagnostic.line && current()) this.setHighlightedLine(diagnostic.line);
        } finally {
            this.finishLibraryBuild(build, current);
            if (!this._unmounted) this.setState({running: false});
        }
    }

    cancelBasicCompilation () {
        const request = this._basicCompileRequest;
        if (!request) return;
        this._basicCompileRequest = null;
        const cancelledProblems = this._codeProblems?.cancel(request.problemTicket);
        request.controller.abort();
        if (!this._unmounted) this.setState(state => this._basicCompileRequest ? null : ({
            ...(cancelledProblems && state.codeProblems?.ticket === request.problemTicket ? {codeProblems: null} : {}),
            busy: false, ...(state.status === this.L.basicC99Compiling && {status: ''})
        }));
    }

    rememberCrispLibFirmwareProfile (id, editorCurrent) {
        const owner = this.state.codeDocument;
        this.setState(state => {
            if (!editorCurrent() || state.codeDocument !== owner) return null;
            const document = this.codeDocumentSnapshot(state);
            const next = selectCrispLibFirmwareProfile(document, id);
            return next === owner ? null : {codeDocument: next};
        });
    }

    async exportCrispBasicFirmware () {
        const profile = this.selectedBasicProfile();
        const source = this.activeCode();
        if (this._unmounted || this.state.lang !== 'basic' || this.state.busy || this.state.running ||
            this.state.basicResetting || this.state.basicGenerationFailed ||
            !(profile?.compiled || this.usesCrispBasicInterpreter(profile)) ||
            !source.trim() || this.basicGenerationPlaceholder(source)) return;
        const route = this._codeRunRoute;
        const vm = this.props.vm;
        const stage = vm.runtime?.getTargetForStage?.();
        const model = vm.runtime?.circuitModel;
        const authoredCircuit = model?.toJSON?.();
        const circuitSnapshot = JSON.stringify(authoredCircuit);
        const german = pickLocale(this.props.locale) === 'de';
        const editorCurrent = () => !this._unmounted && this.props.vm === vm &&
            this._codeRunRoute === route && this.state.lang === 'basic' && this.activeCode() === source &&
            vm.runtime?.getTargetForStage?.() === stage &&
            vm.runtime?.circuitModel === model && JSON.stringify(model?.toJSON?.()) === circuitSnapshot;
        const profiles = crispBasicFirmwareProfilesForCircuit(authoredCircuit);
        if (!profiles.length) {
            const message = german ? 'Für diese Schaltung gibt es kein passendes CrispLib-Firmwareprofil.' :
                'There is no matching CrispLib firmware profile for this circuit.';
            this.setState({status: message, basicDiagnostic: {message, line: null}});
            return;
        }
        const id = await this.chooseCodeTarget(german ? 'CrispLib-Firmwareprofil wählen' : 'Choose a CrispLib firmware profile',
            profiles.map(({id: profileId, label, labelDe}) => ({
                id: profileId, label: german ? labelDe : label
            })), this.state.codeDocument?.crisplibFirmwareProfile);
        if (!id || !editorCurrent() || this.state.busy || this.state.running || this.state.basicResetting) return;
        const controller = new AbortController();
        const build = {signal: controller.signal, abort: () => controller.abort(), matchesSource: editorCurrent,
            stopOnCodeStop: true};
        const current = () => this._libraryBuild === build && !build.signal.aborted && editorCurrent();
        this._libraryBuild = build;
        this.setState({busy: true, status: '', basicDiagnostic: null});
        try {
            const archive = await exportCrispBasicCircuit({source, profileId: id, signal: build.signal,
                authoredCircuit: authoredCircuit?.parts?.length ? authoredCircuit : undefined});
            if (current()) {
                await this.saveBlob(archive.bytes, archive.name, 'application/zip', {isCurrent: current});
                if (current()) this.rememberCrispLibFirmwareProfile(id, editorCurrent);
            }
        } catch (error) {
            if (current()) this.setState({status: error.message, basicDiagnostic: {message: error.message, line: null}});
        } finally {
            this.finishLibraryBuild(build, current);
        }
    }

    openCrispBasicFirmwarePicker () {
        if (!this.crisplibFirmwareInput || this._unmounted || this.state.lang !== 'basic' ||
            this.state.running || this.state.busy || this.state.basicResetting) return;
        const {vm} = this.props;
        const runtime = vm?.runtime;
        const model = runtime?.circuitModel;
        const snapshot = JSON.stringify(model?.toJSON?.());
        this._crisplibFirmwarePicker = {vm, model, snapshot, board: runtime?.circuitBoard,
            stage: runtime?.getTargetForStage?.(), source: this.activeCode(), route: this._codeRunRoute};
        this.crisplibFirmwareInput.click();
    }

    async loadCrispBasicFirmwareResult (event) {
        const input = event.target;
        const file = input.files?.[0];
        input.value = '';
        const request = this._crisplibFirmwarePicker;
        this._crisplibFirmwarePicker = null;
        if (!file || !request || this._unmounted || this.state.lang !== 'basic' || this.state.running ||
            this.state.busy || this.state.basicResetting) return;
        const {vm, model, board, stage, snapshot, source, route} = request;
        const runtime = vm?.runtime;
        const matchesCircuit = () => this.props.vm === vm && runtime?.circuitBoard === board &&
            runtime?.getTargetForStage?.() === stage &&
            runtime?.circuitModel === model && JSON.stringify(model?.toJSON?.()) === snapshot;
        const matchesSource = () => !this._unmounted && matchesCircuit() && this.state.lang === 'basic' &&
            this._codeRunRoute === route && this.activeCode() === source;
        if (!matchesSource()) return;
        const controller = new AbortController();
        const build = {signal: controller.signal, abort: () => controller.abort(), matchesSource, stopOnCodeStop: true};
        const current = () => this._libraryBuild === build && !build.signal.aborted && matchesSource();
        this._libraryBuild = build;
        this.setState({busy: true, status: '', basicDiagnostic: null});
        try {
            if (!board || model?.netlistError) throw new Error(model?.netlistError || 'Open the original wired circuit first.');
            const loadSdk = async () => {
                const response = await fetch(new URL('static/ack-circuit/basic-firmware.json', document.baseURI),
                    {signal: build.signal});
                if (!response.ok) throw new Error('The installed CrispLib firmware package is unavailable.');
                return response.json();
            };
            const circuit = snapshot && JSON.parse(snapshot);
            const {profile, device, bytes, text} = await readCrispBasicFirmwareResult(file, {source, circuit, loadSdk});
            if (!current()) return;
            const name = `crispbasic.${profile.extension}`;
            const status = pickLocale(this.props.locale) === 'de' ? 'CrispLib-Firmware geladen.' : 'CrispLib firmware loaded.';
            const retro = profile.group === 'z80-latch' || profile.group === 'w65c22';
            if (device === 'pico2') {
                this.deliverAssembly({format: 'firmware', kind: 'labwired', target: device,
                    labwiredChip: '', keepCircuitView: true, startPaused: true,
                    firmware: {name, device, bytes, wiredBoard: board, wiredCircuitCurrent: matchesCircuit}}, null, status);
            } else if (profile.group === 'rp2040' || retro) {
                const z80 = profile.group === 'z80-latch';
                const config = z80 ? await crispBasicZ80MachineConfig(profile, model) :
                    retro && await this.blinkCircuitConfig('6502', model);
                if (!current()) return;
                if (retro && !config) throw new Error('The circuit does not provide the memory and I/O map required by this firmware.');
                const detail = {
                    name, bytes, keepCircuitView: true, startPaused: true, codeRoute: route,
                    wiredCircuitCurrent: matchesCircuit,
                    ...(z80 ? {kind: 'z80', slotId: 'com', wiredZ80Board: board, machineConfigZ80: config} :
                        retro ? {kind: 'eater6502', slotId: 'rom', wired6502Board: board, machineConfig6502: config} :
                            {kind: 'rp2040js', slotId: 'flash', wiredRp2040Board: board})
                };
                window.__bwPendingMedia = {type: 'media', detail};
                window.dispatchEvent(new CustomEvent('bw-machine-media-load', {detail}));
                this.setState({status});
            } else if (profile.group === 'stc89') {
                this.deliverAssembly({format: 'firmware', kind: 'emulator', target: device,
                    keepCircuitView: true, startPaused: true,
                    firmware: {name, device, text, fCpu: 22118400, wiredBoard: board,
                        wiredCircuitCurrent: matchesCircuit}}, null, status);
            } else {
                const avr = profile.group === 'atmega328p';
                const microbit = profile.group === 'microbit-v2';
                this.deliverAssembly({format: avr ? 'avr-sketch' : 'firmware', keepCircuitView: true, startPaused: true,
                    kind: avr ? 'avr8js' : microbit ? 'labwired' : device === 'stm32g030' ? 'stm32g0' : 'stm32f0',
                    ...(microbit && {target: 'microbit', labwiredChip: ''}),
                    firmware: {name, device, wiredBoard: board, wiredCircuitCurrent: matchesCircuit,
                        ...(avr ? {text, clockHz: 16000000} : microbit ? {bytes: new TextEncoder().encode(text)} : {bytes})}}, null, status);
            }
            if (current()) this.rememberCrispLibFirmwareProfile(profile.id, matchesSource);
        } catch (error) {
            if (current()) this.setState({status: error.message, basicDiagnostic: {message: error.message, line: null}});
        } finally {
            this.finishLibraryBuild(build, current);
        }
    }

    compileCrispBasic (...args) { return importerAction(this, 'compileCrispBasic', args); }

    runCrispBasic (...args) { return importerAction(this, 'runCrispBasic', args); }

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

    openCodeArtifact (...args) { return importerAction(this, 'openCodeArtifact', args); }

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

    openCompiledWasmApplication (...args) { return importerAction(this, 'openCompiledWasmApplication', args); }

    mountCompiledWasmApplication (application, {name, mode, source, electron, arcade}) {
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
        run.session = fullSdl ? mountCrispBasicSdl(application, name, {onStatus, onFinish, electron, arcade}) :
            mountCompiledWasiDisplay(application, {vdu, cowgol: mode === 'console', onStatus, onFinish});
        this._crispSdlRun = run;
        this.setState({running: true, codeSessionRunning: true, output: null, basicRawOutput: '',
            basicDiagnostic: null, status: 'Loading Wasm application…'});
    }

    runCrispBasicWasmCircuit (...args) { return importerAction(this, 'runCrispBasicWasmCircuit', args); }

    stopCrispBasicWasmBuild () {
        const request = this._crispWasmBuild;
        if (!request) return;
        this._crispWasmBuild = null;
        request.abort.abort();
        if (!this._unmounted) this.setState({busy: false, codeSessionRunning: false, status: this.L.codeStopped});
    }

    buildEditorCrispBasicWasm (...args) { return importerAction(this, 'buildEditorCrispBasicWasm', args); }

    exportCrispBasicSdl (...args) { return importerAction(this, 'exportCrispBasicSdl', args); }

    runCrispBasicSdl (code, {arcade = false} = {}) {
        if (arcade && (this.state.running || this.state.busy || this.state.basicResetting || !code.trim() ||
            this.state.basicGenerationFailed || this.basicGenerationPlaceholder(code))) return;
        try {
            if (arcade && !crispBasicSdlAvailable()) {
                throw new Error('The SDL Arcade controls need a cross-origin isolated preview.');
            }
            if (!arcade && this.compiledElectronActive()) {
                const selected = this._starterWasm;
                const {application, filename, entry} = selected;
                const slot = this.state.basicLearner || '1';
                const lesson = this._starterLesson;
                const electron = createElectronSession({
                    catalogue: electronCatalogue, entry, slot, book: this._z80Book,
                    rememberVisitors: Boolean(this.state.basicRememberVisitors),
                    current: () => !this._unmounted && this._starterWasm === selected &&
                        this._starterLesson === lesson && this.state.basicLearner === slot &&
                        this.compiledElectronActive() && (!lesson || this.electronLessonActive()),
                    changed: () => this.setState({basicResults: this.electronResults(slot)})
                });
                return this.mountCompiledWasmApplication(application, {
                    name: filename.replace(/\.bas$/, '.wasm'), mode: 'graphics', source: code, electron
                });
            }
            this.disposeCodeRun();
            if (!crispBasicSdlAvailable()) {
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
            const intro = arcade ? null : this.activeFullIntro();
            run.session = mountCrispBasicSdl(intro ? intro.sdl(code) : code, this.props.projectTitle || 'CrispBASIC', {
                arcade,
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
        this._crispBasicScreen?.update({keyboard: null, inputMethod: null});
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

    resetCrispBasic (...args) { return importerAction(this, 'resetCrispBasic', args); }

    disposeCrispBasic (...args) { return importerAction(this, 'disposeCrispBasic', args); }

    electronLessonActive () {
        const lesson = this._starterLesson;
        if (!lesson || this.state.basicFilename !== lesson.filename || this.state.lang !== 'basic' ||
            this.state.basicConnectCircuit || this.academyOwnsDocument() || this.activeCode() !== lesson.source) return false;
        const profile = this.selectedBasicProfile()?.id;
        if (lesson.compiled) return this.compiledElectronActive();
        // CPC editions run on the simulated CPC 6128 device since #2647, not on the Stage.
        if (lesson.cpc) return profile === 'crispbasic-cpc' && this.codeDevice() === 'cpc6128' &&
            this.state.basicEdition.key === this.state.codeDocument?.generationOptions?.exampleId;
        if (lesson.pico) return profile === lesson.profile && this.codeDevice() === 'pico';
        return lesson.z80 ? profile === 'bbc' && this.codeDevice() === 'z80' :
            profile === 'crispbasic' && !this.codeDevice();
    }

    electronResults (slot) {
        const {id, shared} = this._starterLesson;
        return shared ? this._z80Book.results(id, slot) : this._starterBook.read(id, slot);
    }

    electronProgress () {
        const {id, shared} = this._starterLesson;
        const data = this.state.basicResults;
        if (!shared || !data) return this.L.basicProgress(id, data);
        if (data.count !== undefined) return this.L.basicWorkCount(id, data.count);
        const label = this.L.basicProgress(id, data.scores);
        return data.visitors === undefined ? label : label + ' · ' + this.L.basicWorkCount(id, data.visitors);
    }

    async selectElectronLearner (slot, clear = false) {
        if (!/^[123]$/.test(slot) || this.state.running || this.state.busy ||
            this.state.basicResetting || !this.electronLessonActive()) return;
        const {id, shared} = this._starterLesson;
        if (clear) {
            const prompt = shared ? this.L.basicClearWorkPrompt : this.L.basicConfirmClear;
            const owner = this._starterLesson;
            if (!await confirmAsync(prompt(id.toUpperCase(), slot)) || this._unmounted ||
                owner !== this._starterLesson || this.state.basicLearner !== slot || !this.electronLessonActive() ||
                this.state.running || this.state.busy || this.state.basicResetting) return;
            if (shared) this._z80Book.clear(id, slot);
            else this._starterBook.write(id, slot, null);
        }
        this.setState({basicLearner: slot, basicRememberVisitors: false, basicResults: this.electronResults(slot)});
    }

    loadElectronLearning (url) {
        return import(/* webpackIgnore: true */ url);
    }

    activeFullIntro () {
        const {basicEdition, codeDocument, lang, basicFilename} = this.state;
        return basicEdition?.intro && basicEdition.key === codeDocument?.generationOptions?.exampleId &&
            lang === 'basic' && !this.codeDevice() && !this.academyOwnsDocument() &&
            basicEdition.intro.profile === this.selectedBasicProfile()?.id &&
            basicEdition.intro.filename === basicFilename ? basicEdition.intro : null;
    }

    compiledElectronAvailable () {
        return globalThis.crossOriginIsolated === true && typeof SharedArrayBuffer === 'function' &&
            typeof DecompressionStream === 'function' && Boolean(globalThis.crypto?.subtle);
    }

    compiledElectronActive () {
        const selected = this._starterWasm;
        return Boolean(selected && this.state.lang === 'basic' && !this.codeDevice() && !this.academyOwnsDocument() &&
            !this.state.basicConnectCircuit && this.selectedBasicProfile()?.id === 'crispbasic-sdl' &&
            this.state.basicFilename === selected.filename && this.activeCode() === selected.source &&
            this.compiledElectronAvailable());
    }

    async loadPicoEdition (id, language, signal) {
        const entry = electronCatalogue.editions.find(item => item.id === id && item.language === language);
        return picoListing(entry, await loadElectronSource(entry, {signal, picoSources}));
    }

    get _starterLesson () {
        return this.state.basicEdition?.lesson || null;
    }

    get _starterWasm () {
        return this.state.basicEdition?.wasm || null;
    }

    exampleUnavailable (example) {
        const de = this.props.locale?.startsWith('de');
        if (example.requires === 'isolated-sdl' && !crispBasicSdlAvailable()) {
            return de ? 'Die SDL-Arcade-Steuerung benötigt eine isolierte Vorschau.' :
                'SDL Arcade controls need a cross-origin isolated preview.';
        }
        if (example.requires === 'isolated-wasm' && !this.compiledElectronAvailable()) {
            return de ? 'Wasm benötigt eine isolierte Browserumgebung.' : 'Wasm needs an isolated browser context.';
        }
        if (example.requires === 'machine-media' && !remoteMachineImagesAllowed()) {
            return de ? 'Maschinendownloads sind deaktiviert.' : 'Machine downloads are disabled.';
        }
        return '';
    }

    // Prepare without touching the current document, learner or running program.
    // The shared gallery transaction installs the returned state only after it
    // has rechecked ownership and the user has accepted replacement.
    async prepareExampleResource (example, signal) {
        const reason = this.exampleUnavailable(example);
        if (reason) throw new Error(reason);
        const {resource, profile} = example;
        if (resource.provider !== 'electron') throw new Error('Unknown example provider');
        const {id, language, edition, asset} = resource;
        const compiled = edition === 'wasm';
        const pico = edition === 'pico';
        const z80 = edition === 'z80';
        const cpc = edition === 'cpc' && profile === 'crispbasic-cpc';
        const shared = z80 || pico || compiled || (cpc && cpcLearners.includes(id));
        const activity = id + '-' + language + '.bas';
        const filename = z80 ? (language === 'de' ? 'de-' : '') + id + '.bas' : activity;
        const folder = new URL('static/crispbasic/electron/', document.baseURI);
        const entry = compiled && electronCatalogue.editions.find(item => item.source === activity);
        const slot = this.state.basicLearner || '1';
        const base = {basicLearner: slot, basicRememberVisitors: false, basicResults: null, basicRawOutput: ''};
        if (profile === 'basic-ii') {
            const {loadBasicII, basicIIHelp} = await import('../../lib/bw-basic/electron-basic-ii.js');
            const source = await loadBasicII(asset, {signal});
            const status = basicIIHelp(asset, this.props.locale);
            return {source, state: {...base, basicFilename: asset.filename, status, electronMediaError: '',
                basicEdition: {key: example.id, tape: asset, source}}};
        }
        try {
            const [listing, help, api, companions] = await Promise.all([
                pico ? this.loadPicoEdition(id, language, signal) : compiled ? loadElectronWasm(entry, {signal}) :
                    fetch(new URL(z80 ? '../electron-z80/' + filename : cpc ? '../electron-cpc/' + filename : filename, folder), {signal, redirect: 'error'})
                        .then(response => readAsset(response, asset.bytes, asset.sha256))
                        .then(bytes => new TextDecoder('utf-8', {fatal: true}).decode(bytes)),
                fetch(new URL('controls.json', folder), {signal}),
                (shared ? recordsActivity(id) : profile === 'crispbasic' && ['keyboard', 'greeter', 'rivergame'].includes(id)) ?
                    this.loadElectronLearning(new URL('learning.mjs', folder).href) : null,
                edition === 'full' && id === 'intro' ? import('../../lib/bw-basic/electron-full-intro.js')
                    .then(module => module.loadFullIntro(language, {signal})) : null
            ]);
            const source = compiled ? listing.source : listing;
            const controls = help.ok && (await help.json())[activity];
            if (typeof controls !== 'string' || (pico && picoEdition(source)?.id !== id) ||
                (z80 && this.z80BasicNumberingIssue(source) !== null)) throw new Error('Invalid listing');
            if (api && !this._starterBook) {
                this._z80Book = openLearnerBook(() => window.localStorage, api);
                this._starterBook = this._z80Book.progress;
            }
            const wasm = compiled ? {...listing, entry} : null;
            const lesson = api ? {id, filename, source, api, z80, pico, cpc, shared, profile, compiled} : null;
            return {source, state: {...base, basicFilename: filename, status: controls,
                ...(cpc ? {cpcFast: true} : {}),
                basicEdition: {key: example.id, lesson, wasm, source,
                    ...(cpc ? {cpc: {id, language}} : {}),
                    ...(companions ? {intro: {...companions, profile, filename}} : {})},
                basicResults: lesson ? (shared ? this._z80Book.results(id, slot) : this._starterBook.read(id, slot)) : null}};
        } catch (error) {
            if (signal?.aborted) throw error;
            throw new Error(compiled ? this.L.basicWasmStarterError : this.L.basicExampleError);
        }
    }

    // Only the catalogue ID travels with the document. Resolve it against the
    // local catalogue on reopen. Never load an executable or URL from a project.
    async restoreExampleResource () {
        const {codeDocument: owner, lang, basicEdition, basicProfile} = this.state;
        const key = owner?.generationOptions?.exampleId;
        if (lang !== 'basic' || owner?.lang !== lang || !key || basicEdition?.key === key ||
            this.academyOwnsDocument()) return;
        this._restoringResource?.abort();
        const controller = this._restoringResource = new AbortController();
        const current = () => !this._unmounted && !controller.signal.aborted && this.state.codeDocument === owner &&
            this.state.lang === lang && this.state.basicProfile === basicProfile && !this.academyOwnsDocument();
        try {
            const library = this.state.codeExampleLibrary ||
                await import(/* webpackChunkName: "code-example-library" */ '../../lib/code-example-library.js');
            const example = library.examplesForCode.find(item => item.resource && item.id === key);
            if (!current()) return;
            if (!example || example.profile !== basicProfile ||
                example.machine !== (this.codeDevice() || 'stage')) throw new Error(this.L.basicExampleError);
            const prepared = await this.prepareExampleResource(example, controller.signal);
            if (current()) this.setState(prepared.state);
        } catch (error) {
            if (current()) this.setState({status: error.message});
        }
    }

    // Session-only media. Never put ROMs or data files in the source document,
    // learner slot, serialised project, local storage or download diagnostics.
    async readElectronMedia (input, project = false) {
        const files = Array.from(input.files);
        input.value = '';
        if (!files.length || this.state.running) return;
        const owner = this.state.basicEdition;
        const token = this._electronPicker = {};
        const current = () => !this._unmounted && this._electronPicker === token && !this.state.running &&
            this.selectedBasicProfile()?.id === 'basic-ii' && this.state.basicEdition === owner;
        const german = this.props.locale?.startsWith('de');
        try {
            if (project) {
                const [{archiveLimit}, {decodeProjectTape}] = await Promise.all([
                    import('../../lib/bw-basic/electron-archive.js'), import('../../lib/bw-basic/electron-tape.js')
                ]);
                if (files.length !== 1 || files[0].size > archiveLimit) throw Error();
                const {name, data} = await decodeProjectTape(await files[0].arrayBuffer());
                if (!['project', 'project6502'].includes(owner?.tape?.kind) || name !== owner.tape.id) throw Error();
                if (current()) {
                    this._electronTape = {owner, data};
                    this.setState({status: '', electronMediaError: ''});
                }
            } else {
                const {electronRoms} = await import('../../lib/bw-basic/electron-roms.js');
                const pair = await electronRoms(files);
                if (current()) {
                    this._electronRoms = pair;
                    this.setState({status: '', electronMediaError: ''});
                }
            }
        } catch {
            if (current()) this.setState({electronMediaError: project ?
                (german ? 'Passende UEF-Datenkassette wählen.' : 'Choose a matching UEF data tape.') :
                (german ? 'Electron OS und BASIC II gemeinsam auswählen (je 16 KiB).' :
                    'Select the supported Electron OS and BASIC II files together (16 KiB each).')});
        }
    }

    async downloadElectronData () {
        const tape = this._electronTape;
        const isCurrent = () => !this._unmounted && tape === this._electronTape && tape?.owner === this.state.basicEdition &&
            this.selectedBasicProfile()?.id === 'basic-ii';
        if (!tape?.label || !isCurrent()) return;
        try {
            const {dataTape} = await import('../../lib/bw-basic/uef.js');
            const bytes = dataTape(tape.label, tape.data);
            if (isCurrent()) await downloadBlob(tape.label + '.uef', new Blob([bytes], {type: 'application/octet-stream'}),
                {allowBrowserShare: false, isCurrent});
        } catch (error) {
            if (isCurrent()) this.setState({status: this.L.stError(error.message)});
        }
    }

    async runElectronBasic (source) {
        const roms = this._electronRoms;
        if (!roms || this._retroBasicRun) return;
        const owner = this.state.basicEdition;
        const controller = new AbortController();
        const matchesSource = () => this.state.lang === 'basic' && this.selectedBasicProfile()?.id === 'basic-ii' &&
            this.activeCode() === source && this.state.basicEdition === owner;
        const run = this._retroBasicRun = {controller, matchesSource, frame: null};
        const current = () => !this._unmounted && this._retroBasicRun === run && matchesSource();
        const finish = error => {
            if (!current()) return;
            this.disposeCodeRun({retainBbcScreen: !error});
            this.setState({status: error ? this.L.stError(error.message) : '', output: error ? error.message : null});
        };
        this._electronPicker = null;
        this._electronPicture = null;
        this._z80Sound?.stop();
        this.setState({running: true, status: this.L.basicLoading, basicRawOutput: '', basicIsBbc: false,
            output: null, basicDiagnostic: null, basicInputError: '', basicDirectKeys: false, electronMediaError: ''});
        try {
            const {createElectronSession} = await import('../../lib/bw-basic/electron-session.js');
            if (!current()) return;
            const tape = this._electronTape;
            const runner = run.live = createElectronSession({
                roms, source, selection: owner?.tape, audio: true, signal: controller.signal,
                data: owner && tape?.owner === owner ? tape.data : undefined,
                onSave: (label, data) => {
                    if (!current()) return;
                    this._electronTape = {owner, label, data};
                    this.setState({electronMediaError: ''});
                }
            });
            this._z80Sound = runner.sound;
            const frames = createFrameChannel();
            const release = window.bwMountScreenSession?.({
                face: 'electron', title: 'Acorn Electron', frames,
                keyDown: key => {
                    if (!current()) return false;
                    const code = basicDirectKeyCode(key);
                    if (code && !runner.feedKey(code)) this.setState({basicInputError: this.L.basicKeysFull});
                    else if (code && this.state.basicInputError) this.setState({basicInputError: ''});
                },
                keyUp: () => {}
            });
            this._electronScreenRelease = release || null;
            const picture = this._electronPicture = {owner, source, controller: Boolean(release)};
            this.setState({status: '', basicDirectKeys: true}, () => {
                if (current()) this._electronCanvas?.focus({preventScroll: true});
            });
            const tick = async timestamp => {
                run.frame = null;
                if (!current()) return;
                try {
                    const result = runner.frame(timestamp, this.state.electronFast);
                    if (result.pending) {
                        await result.pending;
                        if (!current()) return;
                    }
                    const canvas = this._electronCanvas;
                    if ((release || canvas) && (!result.waiting || !run.waiting || run.output !== result.output ||
                        release && !frames.latest)) {
                        const {width, height, data} = runner.render();
                        if (release) frames.publish({width, height, pixels: data});
                        else {
                            if (canvas.width !== width) canvas.width = width;
                            if (canvas.height !== height) canvas.height = height;
                            canvas.getContext('2d').putImageData(new ImageData(data, width, height), 0, 0);
                        }
                    }
                    run.waiting = result.waiting;
                    run.output = result.output;
                    if (picture.current !== result.current || picture.line !== result.line) {
                        picture.current = result.current;
                        picture.line = result.line;
                        this.setState({status: result.current});
                    }
                    if (result.done) return finish();
                    if (current()) run.frame = requestAnimationFrame(tick);
                } catch (error) { finish(error); }
            };
            run.frame = requestAnimationFrame(tick);
        } catch (error) { finish(error); }
    }

    async exportExampleTape () {
        const {basicEdition} = this.state;
        const source = this.activeCode();
        const isCurrent = () => !this._unmounted && basicEdition === this.state.basicEdition &&
            this.selectedBasicProfile()?.id === 'basic-ii' && source === this.activeCode();
        try {
            if (!basicEdition?.tape) throw new Error(this.L.basicExampleError);
            const {exportBasicII} = await import('../../lib/bw-basic/electron-basic-ii.js');
            const {filename, bytes} = await exportBasicII(basicEdition.tape, source);
            if (isCurrent()) await downloadBlob(filename, new Blob([bytes], {type: 'application/octet-stream'}),
                {allowBrowserShare: false, isCurrent});
        } catch (error) {
            if (isCurrent()) this.setState({status: this.L.stError(error.message)});
        }
    }

    directBasicKey (event) {
        const live = this._retroBasicRun?.live;
        const run = this._crispBasicRun;
        if ((!live && (!run?.runner || run.cancelled)) || !this.state.basicDirectKeys ||
            event.ctrlKey || event.metaKey || event.altKey || event.nativeEvent?.isComposing ||
            (event.key === 'Tab' && event.shiftKey)) return;
        const code = basicDirectKeyCode(event.key);
        if (event.key !== 'Escape' && (!Number.isInteger(code) || !code || code > 255)) return;
        event.preventDefault();
        event.stopPropagation();
        if (event.key === 'Escape') {
            event.currentTarget.blur();
            return;
        }
        try {
            if (live) {
                if (!live.feedKey(code)) this.setState({basicInputError: this.L.basicKeysFull});
                else if (this.state.basicInputError) this.setState({basicInputError: ''});
            } else {
                run.runner.writeInput(String.fromCharCode(code));
                this.setState({basicInputValue: '', basicInputError: ''});
            }
        } catch (error) { this.setState({basicInputError: error.message}); }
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
            this.setState({basicDirectKeys: false, basicInputMethod: null, basicInputValue: '', basicInputError: ''});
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

    basicProfileLabel (id, device = this.codeDevice()) {
        if (id === gwBasicProfile.id) return libraryMedia.find(item => item.id === gwBasicProfile.guestLibrary).title;
        return id === 'crispbasic' ? this.L.basicCrispEngine : basicProfileName(id, {
            device, remoteToolchains: remoteToolchainsAllowed()
        });
    }

    basicGenerationPlaceholder (text) {
        // This is an explanatory failure buffer, not an empty BASIC program.
        // Whitespace edits (or a saved/reopened buffer) must not clear refusal;
        // removing/replacing the banner is an explicit authored correction.
        return /^[ \t]*(?:\d+[ \t]*)?REM[ \t]*===[ \t]*Cannot[ \t]*show[ \t]*as[ \t]*BASIC[ \t]*===/mi.test(String(text || ''));
    }

    basicGenerationOptions (state = this.state) {
        const profile = this.basicProfileForState(this.codeDevice(), state);
        return {profile: profile?.dialect === 'ms' ? 'ms' : 'bbc', lineNumbers: state.basicLineNumbers || Boolean(this.selectedPicoBasicMachine()),
            ...(this.usesCrispBasicInterpreter(profile, state) && state.basicPortableLibrary ? {mode: 'crispbasic'} : {})};
    }

    selectBasicProfile (...args) { return importerAction(this, 'selectBasicProfile', args); }

    applyBasicProfile (profile, retargeted = false) {
        const profileDevice = profile.device && (retargeted || this.state.basicProfileDevice === this.codeDevice())
            ? profile.device : null;
        const libraryTarget = profileDevice || (this.state.basicProfileDevice ? null : this.state.libraryTarget);
        this.setGenOpt({libraryTarget, basicProfileDevice: profileDevice, picoBasicMachine: null,
            basicProfile: profile.id, basicEngine: profile.id === 'bbc' ? 'z80' : 'crispbasic',
            ...(profile.starter && this.state.buffers[profile.id] == null &&
                {buffers: {...this.state.buffers, [profile.id]: profile.starter}}),
            ...((profile.circuitHost || profile.sourceTarget === 'cpm8080' || profile.inlineCpu) &&
                {libraryProgram: null}),
            basicFilename: 'editor.bas', basicWarnings: [], basicGenerationFailed: false, cpcFrame: null});
        // Let React commit the generator options before taking the history snapshot.
        return new Promise(resolve => this.setState({basicProfileOverride: false}, resolve));
    }

    selectedPicoBasicMachine () {
        return this.state.libraryTarget === 'pico' ? this.state.picoBasicMachine : null;
    }

    /**
     * The profile a device's BASIC state names. CrispBASIC on a board that is
     * connected to its Circuit, or uses the portable pin library, is the
     * board's circuit-host profile, not the device default; Run, generation
     * options and the saved document must all agree on that. A portable
     * project on a board without a circuit host keeps the in-app host
     * interpreter its source asks for (it has no native equivalent).
     */
    basicProfileForState (device, state = this.state) {
        if (device && state.basicProfile === 'crispbasic' && (state.basicConnectCircuit || state.basicPortableLibrary)) {
            const circuitProfile = basicProfilesFor(device).find(profile => profile.circuitHost);
            if (circuitProfile) return circuitProfile;
            if (state.basicPortableLibrary) return basicProfileFor(null, 'crispbasic');
        }
        return basicProfileFor(device, state.basicProfile);
    }

    selectedBasicProfile () {
        const {basicProfile, basicEngine} = this.state;
        const device = this.codeDevice();
        if (device && basicProfile === 'crispbasic' && (this.state.basicConnectCircuit || this.state.basicPortableLibrary)) {
            const hostProfile = this.basicProfileForState(device);
            if (hostProfile?.circuitHost || hostProfile?.browser) return hostProfile;
        }
        const program = this.state.libraryProgram;
        const guestProfile = program?.machine === device ? program?.basicProfile : undefined;
        const profile = this.selectedPicoBasicMachine()?.profile || guestProfile || basicProfileFor(device, basicProfile);
        return profile?.id === 'bbc' && basicEngine === 'crispbasic' && !device ? basicProfileFor(null, 'crispbasic') : profile;
    }

    usesCrispBasicInterpreter (profile = this.selectedBasicProfile(), state = this.state) {
        return Boolean(profile?.browser ||
            (state.basicProfile === 'crispbasic' && state.basicPortableLibrary) ||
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
            companion: ['Replace Pico listing and run with graphics and audio…',
                'Programm auf Pico ersetzen und mit Grafik und Ton ausführen…'],
            live: ['Pico UART · Click Direct keys · No learner saves', 'Pico-UART · Direkte Tasten anklicken · Kein Speichern'],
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

    downloadPicoBasicFirmware (...args) { return importerAction(this, 'downloadPicoBasicFirmware', args); }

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

    sendPicoBasicToHardware (...args) { return importerAction(this, 'sendPicoBasicToHardware', args); }

    async runPicoCompanion (profile) {
        const source = this.activeCode();
        if (this.state.busy || this.state.running || this._unmounted || this._retroBasicRun ||
            this._picoBasicHardware || this._picoBasicClosing || profile?.media !== 'picobb-rp2040' ||
            this.selectedBasicProfile()?.id !== profile.id || !picoEdition(source)) return;
        const controller = new AbortController();
        const {signal} = controller;
        const request = this._retroBasicRun = {controller, matchesSource: () => this.activeCode() === source};
        const current = () => !this._unmounted && this._retroBasicRun === request && request.matchesSource();
        const mediaChanged = () => { if (current()) this.disposeCodeRun(); };
        window.addEventListener('bw-machine-media-load', mediaChanged);
        this._z80Sound?.stop();
        this._z80Sound = null;
        this.setState({running: true, actionsOpen: false, status: '', basicRawOutput: '', output: null,
            basicDirectKeys: false, basicInputError: '', basicIsBbc: true, basicDiagnostic: null, crispBasicActive: false});
        let pending;
        let status = '';
        try {
            // Keep requestPort in the click gesture. No implicit reuse of a
            // console port or automatic access when opening a gallery card.
            const port = await navigator.serial.requestPort();
            if (!current()) return;
            const {PicoUart} = await import('../../lib/bw-basic/pico-uart.js');
            if (!current()) return;
            let previous;
            const update = terminal => {
                if (!current()) return;
                const fresh = previous !== terminal;
                if (fresh) this._z80Sound = terminal.sound;
                previous = terminal;
                const running = terminal.phase === 'running';
                const output = running ? (terminal.output || '…') :
                    terminal.phase === 'boot' ? this.picoBasicHardwareText('reset') :
                        'PicoBB · ' + terminal.activity.id.toUpperCase() + ' · UART ' + terminal.sent + '/' + terminal.commands.length;
                const basicDirectKeys = running && !terminal.finished;
                if (!fresh && this.state.output === output && this.state.basicDirectKeys === basicDirectKeys) return;
                this.setState(s => ({output, basicDirectKeys, basicRawOutput: terminal.output,
                    basicOutputRunId: s.basicOutputRunId + (fresh ? 1 : 0), basicInputError: '',
                    status: basicDirectKeys ? this.picoBasicHardwareText('live') : ''}));
            };
            request.live = new PicoUart({port, profile, signal, update, audio: true,
                load: (id, language, token) => this.loadPicoEdition(id, language, token)});
            pending = request.live.run(source);
            this._picoBasicClosing = pending.catch(() => {});
            await pending;
        } catch (error) {
            if (error.name !== 'NotFoundError') status = String(error.message || error);
        } finally {
            window.removeEventListener('bw-machine-media-load', mediaChanged);
            if (pending) this._picoBasicClosing = null;
            if (current()) {
                this._retroBasicRun = null;
                this.setState({status, running: false, basicDirectKeys: false, basicInputError: ''});
            }
        }
    }

    runPicoBasic (...args) { return importerAction(this, 'runPicoBasic', args); }

    runGuestBasic (...args) { return importerAction(this, 'runGuestBasic', args); }

    runCompiledBoardBasic (...args) { return importerAction(this, 'runCompiledBoardBasic', args); }

    async runPybadgeBasic ({tft = false} = {}) {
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
            const bytes = await buildPybadgeBasic(source, build.signal, {tft});
            if (!build.finish()) return;
            const detail = {format: 'firmware', target: 'pybadge', kind: 'labwired', labwiredChip: PYBADGE_UART_SIM,
                firmware: {name: 'pybadge-basic.elf', bytes, device: 'pybadge', focusController: true,
                    firmwareVdu: true, pybadgeTft: tft}};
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

    runKim1Basic (...args) { return importerAction(this, 'runKim1Basic', args); }

    activeMicrobitTftCircuit () {
        const circuit = this.captureWiredCodeCircuit('microbit_breakout');
        if (!circuit || circuit.model.netlistError) return null;
        const displays = circuit.board.getParts().filter(part => part.kind === 'st7735r');
        return displays.length === 1 ? {...circuit, tftPart: displays[0].id} : null;
    }

    async runMicrobitBasic ({download = false, tft = false} = {}) {
        const source = this.activeCode();
        const wired = tft === 'wired';
        const available = download ? microbitBasicFirmwareAvailable : wired ? microbitTftWiredRunAvailable :
            tft ? microbitTftRunAvailable : microbitBasicRunAvailable;
        if (download && tft || this.state.lang !== 'basic' || this.selectedBasicProfile()?.id !== MICROBIT_BASIC_SOURCE_PROFILE ||
            !available(this.codeDevice()) || !source.trim() || this.state.basicGenerationFailed ||
            this.basicGenerationPlaceholder(source)) return;
        const circuit = wired && this.activeMicrobitTftCircuit();
        if (wired && !circuit) {
            const message = 'Open a micro:bit V2 circuit with one ST7735R TFT first.';
            this.setState({status: message, basicDiagnostic: {message, line: null}});
            return;
        }
        const build = this.beginCodeBuild(() => this.activeCode());
        if (!build) return;
        this._codeBuild.stopOnCodeStop = true;
        this.setState({busy: true, status: this.L.basicC99Compiling, basicDiagnostic: null, output: null});
        try {
            if (!download && !await loadLabwired()) throw new Error('The LabWired simulator is unavailable in this build.');
            if (!build.current()) { build.finish(); return; }
            // Run asks for BASIC line sites as well; a download needs only the HEX.
            const {hex, lines} = await buildMicrobitBasicFirmware(source, build.signal, {lines: !download, tft});
            if (!build.current()) { build.finish(); return; }
            if (download) {
                await this.saveBlob(hex, 'microbit-v2-basic.hex', 'text/plain',
                    {allowBrowserShare: false, isCurrent: build.current});
            } else {
                const bytes = wired ? new TextEncoder().encode(hex) : await microbitV2HexToElf(hex);
                if (circuit) circuit.check();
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
                if (wired) setCircuitView({fullWidth: true, dock: 'off'});
                else showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
                    window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
                this.deliverAssembly({format: 'firmware', target: 'microbit', kind: 'labwired',
                    labwiredChip: wired ? '' : MICROBIT_V2_LABWIRED_BOARD,
                    ...(wired && {keepCircuitView: true}),
                    firmware: {name: wired ? 'microbit-v2-tft-wired.hex' : tft ? 'microbit-v2-tft-basic.elf' : 'microbit-v2-basic.elf',
                        bytes, device: 'microbit', focusController: !wired, firmwareVdu: true,
                        ...(tft && {microbitTft: true, clearOnStop: true}),
                        ...(wired && {wiredBoard: circuit.board, wiredCircuitCurrent: circuit.isCurrent, tftPart: circuit.tftPart}),
                        ...sourceDebug}},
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

    runSpectrumBasic (...args) { return importerAction(this, 'runSpectrumBasic', args); }

    runOpenSeBasic (...args) { return importerAction(this, 'runOpenSeBasic', args); }

    commandBasic6502 (command) {
        // The toolbar, keyboard and panel share one set of validated stop addresses.
        if (this._assemblyPanel) return this._assemblyPanel.resume(command);
        return this.resumeBasic6502(command);
    }

    stopBasic6502 () {
        const run = this._assemblyRun;
        this._assemblyRun = null;
        run?.player?.pause();
        run?.session?.stop();
        if (!this._unmounted) this.setState(() => this._assemblyRun ? null : {
            assemblySnapshot: null, ideHighlightedLine: null, ideHighlightIdentity: null,
            ...(run && {running: false, codeSessionRunning: false, codeRunLabel: '', status: ''}),
            output: null
        });
    }

    async starterProgress (action, visits, file) {
        // Reading a file is asynchronous. Never replace a later activity,
        // a different project, a paused run or an unsaved replacement.
        const project = this._electronProject, live = this._electronStarterState;
        const saved = this.state.savedStarter, source = this.activeCode();
        const current = () => !this._unmounted && this.props.isVisible !== false && !this._assemblyRun &&
            this._electronProject === project && this.state.basicProfile === 'electron6502' &&
            this.state.lang === 'basic' && this.activeCode() === source && this._electronStarterState === live;
        if (!current()) return;
        if (action === 'export') {
            const record = starterFile(live, visits);
            await downloadBlob('Electron-Starter.json', new Blob([JSON.stringify(record)], {type: 'application/json'}),
                {isCurrent: current});
            return;
        }
        if (action === 'import' || action === 'load' || action === 'reset') {
            let next = saved;
            if (action === 'import') {
                if (file.size > 256 * 1024) throw new Error('Invalid Starter file size');
                next = JSON.parse(await file.text());
            }
            if (action !== 'reset' && !validStarterFile(next)) throw new Error('Invalid Starter file');
            if (!current() || this.state.savedStarter !== saved) return;
            this._electronStarterState = action === 'reset' ? undefined : next.state;
            this.setState({status: '', assemblySnapshot: null});
            return action === 'reset' ? 0 : next.visits;
        }
        if (action !== 'save' && action !== 'remove') return;
        const next = action === 'save' ? starterFile(live, visits) : null;
        this.setState(() => current() && this.state.savedStarter === saved ? {savedStarter: next, status: ''} : null, () => {
            if (current() && this.state.savedStarter === next && !this.writeAutosave()) {
                this.setState(state => state.savedStarter === next ? {savedStarter: saved} : null);
            }
        });
    }

    async resumeBasic6502 (command, {addresses = [], watches = [], input = '', keys, player, patch, starterVisits, backend, element} = {}) {
        if (this._unmounted || this.props.isVisible === false || this.state.busy || this.state.running ||
            this.state.basicResetting || this.state.lang !== 'basic' || this.state.libraryProgram || this.codeDevice()) return;
        const profile = this.selectedBasicProfile();
        const cpu = profile?.inlineCpu;
        if (!cpu) return;
        const source = this.activeCode();
        if (!source.trim()) return this.setState({status: this.L.basicEmpty});
        let run = this._assemblyRun;
        const live = command === 'live';
        const saved = this.state.savedElectron;
        const restoring = command === 'restore';
        const selected = backend ?? run?.backend ?? 'source';
        const compiled = selected !== 'source';
        if (compiled && (cpu.machine !== 'electron' || !['wasm32-wasi', 'wasm32-brickwright'].includes(selected))) return;
        if (command === 'inspect' && (!compiled || !run || this.state.assemblySnapshot?.event?.kind !== 'basic')) return;
        if (run && run.backend !== selected && command !== 'forget') return;
        if (restoring && (run || cpu.machine !== 'electron' || saved?.source !== source ||
            selected !== (saved.record.backend ?? 'source'))) return;
        // Publish a checkpoint only if autosave actually accepts it. If storage
        // is full, keep the previous record and the error raised by autosave.
        const storeCheckpoint = (next, current) => new Promise(resolve => {
            this.setState(() => current() ? {savedElectron: next, status: ''} : null, () => {
                if (!current() || this.state.savedElectron !== next) return resolve(false);
                if (this.writeAutosave()) return resolve(true);
                this.setState(state => state.savedElectron === next ? {savedElectron: saved || null} : null);
                resolve(false);
            });
        });
        if (command === 'forget') {
            const removed = await storeCheckpoint(null, () => !this._unmounted && this.activeCode() === source);
            if (removed && saved?.record.backend) {
                await forgetCrispBasicCheckpoint(saved.record.backend, saved.record.history);
            }
            return;
        }
        if (command === 'checkpoint') {
            if (!run?.live || run.pending || !this.state.assemblySnapshot?.canCheckpoint) return;
            const current = () => !this._unmounted && this._assemblyRun === run && this.ideEditorIdentity() === run.identity;
            run.pending = true;
            this.setState({running: true});
            try {
                const result = await run.session.resume('checkpoint');
                if (!current()) return;
                if (!result.checkpoint) throw new Error(result.message);
                const record = {history: result.checkpoint, lines: this.state.assemblyBreakpoints || [],
                    addresses, watches, keys: keys || [], visits: starterVisits || 0,
                    ...(compiled && {backend: selected}), ...(run.seed && {starter: run.seed})};
                // Refuse over-budget history before changing the previous save.
                const document = this.codeDocumentSnapshot();
                if (document.code !== source || document.lang !== 'basic' ||
                    document.generationOptions.basicProfile !== 'electron6502') throw new Error('Save the active Electron listing first.');
                serializeCodeDocument({...document, electronCheckpoint: record});
                const next = {source, record};
                if (await storeCheckpoint(next, current) && compiled) {
                    // Keep this hint out of the serialized project. Only this
                    // browser knows whether a matching build was stored here.
                    let local = false;
                    try { local = Boolean(await run.saveForCheckpoint?.(record.history)); }
                    catch { /* The recording remains usable with the compiler. */ }
                    this.setState(state => current() && state.savedElectron === next ?
                        {savedElectron: {...next, local}} : null);
                }
            } catch (error) {
                if (current()) this.setState({status: error.message});
            } finally {
                run.pending = false;
                if (current()) this.setState({running: false});
            }
            return;
        }
        if (run?.pending || (live && (cpu.machine !== 'electron' || !player || (run && !run.live))) ||
            (['patch', 'back'].includes(command) && !run?.live)) return;
        if (!run) {
            this.disposeCodeRun();
            run = {identity: this.ideEditorIdentity(), ticket: this.beginCodeProblems(),
                backend: selected, live: live || restoring || compiled};
            this._assemblyRun = run;
            recordDiagnostic('code', 'BASIC execution resolved', {profile: profile.id,
                machine: 'scratch-stage', execution: compiled ? selected : 'worker'});
        }
        // Recheck both the request and source revision after every async boundary,
        // including a late module load and React's deferred state publication.
        const current = () => !this._unmounted && this._assemblyRun === run &&
            this.props.isVisible !== false && this.ideEditorIdentity() === run.identity;
        run.pending = true;
        if (live) run.player = player;
        this.setState({running: true, codeSessionRunning: true, codeRunLabel: cpu.label,
            status: '', basicIsBbc: false, basicRawOutput: '', basicDiagnostic: null, codeProblems: null,
            ...(!run.session && {assemblySnapshot: null, output: null})});
        try {
            if (!run.session) {
                const url = new URL(compiled ? 'static/crispbasic/src/assembler/compiled-session.mjs' :
                    'static/crispbasic/src/assembler/session.mjs', document.baseURI);
                const [runtime] = await Promise.all([import(/* webpackIgnore: true */ url.href),
                    (restoring || this._electronStarterState) && !this.state.codeExampleLibrary && this.loadCodeExampleLibrary()]);
                if (!current()) return;
                // Only built-in lessons get a handoff. The prepared listing never
                // replaces the learner's draft. Old checkpoints used plain source.
                if (run.live && (!restoring || saved.record.starter)) {
                    const seed = restoring ? saved.record.starter :
                        {visits: starterVisits ?? 0, state: this._electronStarterState};
                    run.starter = prepareStarter(this.state.codeExampleLibrary?.examplesForCode, source,
                        {id: seed.id, visits: seed.visits, state: seed.state, compiled,
                            legacy: restoring && seed.version === undefined});
                    if (run.starter.id) run.seed = restoring ? seed :
                        {version: 1, id: run.starter.id, visits: seed.visits, state: seed.state};
                }
                const listing = run.starter?.source ?? source;
                const starterData = run.starter?.starterData;
                const session = compiled ?
                    runtime.createCompiledElectronSession(listing, {target: selected, debug: true, starterData,
                        build: async (original, target, options) => {
                            const artifact = await buildCrispBasicWasm(original, target, {
                                ...options, ...(restoring && {checkpoint: saved.record.history})
                            });
                            run.saveForCheckpoint = artifact.saveForCheckpoint;
                            return artifact;
                        }}) :
                    await runtime.createAssemblySession(listing, {input: run.live ? '' : input, assembler: cpu.assembler, starterData,
                        ...(cpu.machine && {machine: cpu.machine}), ...(run.live && {live: true}),
                        ...(live && starterVisits !== undefined && {starterVisits})});
                if (!current()) return session.stop();
                run.session = session;
            }
            const stops = {lines: this.state.assemblyBreakpoints || [], addresses, watches};
            // The panel paints transient frames locally. Only a real stop or
            // an explicit pause needs to rerender the whole Code workspace.
            const firstInput = compiled && !run.started && !restoring && !live;
            run.started = true;
            const stop = live ? await player.play(run.session, stops, current) :
                await run.session.resume(command, {...stops, ...(cpu.machine === 'electron' && {keys: keys || []}),
                    ...(restoring && {checkpoint: saved.record.history}),
                    ...(firstInput && {input}),
                    ...(command === 'inspect' && {element}),
                    ...(command === 'patch' && {source: run.starter?.adapt(patch) ?? patch})});
            if (!current()) return;
            if (run.live) stop.live = true;
            if (stop.reason === 'end' && run.seed) this._electronStarterState = run.starter.finish(stop);
            const line = stop.event?.kind === 'basic' ? stop.event.line : stop.event?.step?.source?.line;
            // Keep raw bytes in the snapshot. When the cursor moves via VDU,
            // show text cells instead of embedding command bytes in the output.
            const {text, screen} = stop;
            let output = text;
            if (screen && /[\x00-\x09\x0b\x0c\x0e-\x1f\x7f]/.test(text)) {
                const {cells, width, height} = screen;
                output = Array.from({length: height}, (_, row) =>
                    String.fromCharCode(...cells.subarray(row * width, (row + 1) * width)).trimEnd()
                ).join('\n').trimEnd();
            } else if (screen) output = text.replace(/\r\n|\n\r/g, '\n');
            const publish = () => this.setState(() => current() ? {
                running: false, codeSessionRunning: false, codeRunLabel: '',
                assemblySnapshot: stop, output: output || null,
                ...(restoring && {assemblyBreakpoints: saved.record.lines}),
                ideHighlightedLine: line || null, ideHighlightIdentity: run.identity
            } : null, () => {
                run.pending = false;
                if (current() && stop.reason === 'end') this._assemblyRun = null;
            });
            if (command === 'patch' && stop.reason === 'patch') {
                const buffers = {...this.state.buffers, [profile.id]: patch};
                run.patchedDraft = buffers;
                this.setState(() => current() ? {buffers, savedElectron: null} : null, () => {
                    delete run.patchedDraft;
                    if (this._assemblyRun !== run || this._unmounted || this.state.buffers !== buffers) return;
                    run.identity = this.ideEditorIdentity();
                    run.ticket = this.beginCodeProblems();
                    publish();
                });
            } else publish();
        } catch (error) {
            if (!current()) return;
            run.player?.pause();
            run.session?.stop();
            this.setState(state => current() ? {
                running: false, codeSessionRunning: false, codeRunLabel: '', assemblySnapshot: null,
                ideHighlightedLine: null, ideHighlightIdentity: null,
                ...this.codeProblemPatch(run.ticket, error, {producer: 'crispbasic-compiler', sourceKind: 'authored'}, state)
            } : null, () => {
                if (this._assemblyRun === run) this._assemblyRun = null;
            });
        }
    }

    async runBasic () {
        const selection = this.selectedBasicProfile();
        if (this.state.codeDocument?.generationOptions?.exampleId &&
            this.state.codeDocument.generationOptions.exampleId !== this.state.basicEdition?.key) {
            this.setState({status: this.L.basicExampleError});
            return;
        }
        if (selection?.sourceTarget === 'cpm8080') {
            if (crispBasicCpmAvailable(this.codeDevice())) return this.compileCrispBasic({runOnBoard: true});
            return;
        }
        if (!this.state.running && !this.state.busy) this.closeCrispBasicScreen();
        if (selection?.id === KIM1_BASIC_PROFILE) return this.runKim1Basic();
        if (selection?.id === PYBADGE_BASIC_PROFILE) return this.runPybadgeBasic({
            tft: this.codeActionPreference('run:basic:pybadge') === PYBADGE_TFT_RUN_ACTION
        });
        if (selection?.id === CALLIOPE_BASIC_PROFILE) return this.runCalliopeBasic();
        if (selection?.id === MICROBIT_BASIC_SOURCE_PROFILE) {
            const preference = this.codeActionPreference('run:basic:microbit');
            const tft = preference === MICROBIT_TFT_WIRED_RUN_ACTION && microbitTftWiredRunAvailable(this.codeDevice()) ?
                'wired' : microbitTftRunAvailable(this.codeDevice()) && preference === MICROBIT_TFT_RUN_ACTION;
            return this.runMicrobitBasic({tft});
        }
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
            if (compiledBoardBasicCanRun(selection.id, this.codeDevice())) {
                return this.compileCrispBasic({runOnBoard: true});
            }
            return;
        }
        const profile = selection?.id;
        if (!profile || this.state.busy || this.state.running || this.state.basicResetting) return;
        const code = this.activeCode();
        if (!code.trim()) {
            this.setState({status: this.L.basicEmpty});
            return;
        }
        if (this.state.basicGenerationFailed || this.basicGenerationPlaceholder(code)) return;
        if (selection.inlineCpu) return this.commandBasic6502('continue');
        if (profile === 'basic-ii') return this.runElectronBasic(code);
        if (isRetroProfile(profile)) return this.runRetroMachine(profile, code);
        if (profile === 'cpcbasic') {
            const request = this.beginCodeConsoleRun();
            if (!request) return;
            request.lang = 'basic';
            this._codeRunRequest = request;
            this.setState(() => this.ownsCodeConsole(request) ? {
                running: true, codeSessionRunning: true, codeInput: null, codeInputValue: '',
                output: '', basicIsBbc: false, crispBasicActive: false, basicDiagnostic: null,
                status: '', cpcFrame: null, codeRunLabel: this.basicProfileLabel(profile)
            } : null);
            recordDiagnostic('code', 'BASIC execution resolved', {profile, machine: selection.device || 'scratch-stage',
                execution: 'worker'});
            // CPCBasic's screen is the Controller's CPC screen face, like the
            // emulated CPC 6128; without a Controller the Code tab shows it.
            const frames = createFrameChannel();
            const de = pickLocale(this.props.locale) === 'de';
            if (!this.ownsCodeConsole(request)) return;
            const release = window.bwMountScreenSession?.({
                face: 'cpc', title: this.basicProfileLabel(profile), frames,
                keyDown: key => this.handleCpcBasicScreenKey(request, key),
                keyUp: () => {}, // CPCBasic consumes characters on key-down.
                help: de ? 'Klicke zum Tippen auf den Bildschirm. Eingaben sind auch im Code-Tab möglich.' :
                    'Click the screen to type. You can also enter input in the Code tab.'
            }) || null;
            if (!this.ownsCodeConsole(request)) { release?.(); return; }
            this._retroScreenRelease = release;
            return this.runCpcBasicSession(request, code, cpcFrame => {
                if (!this.ownsCodeConsole(request)) return;
                if (release) frames.publish(cpcFrame);
                else this.setState(() => this.ownsCodeConsole(request) ? {cpcFrame} : null);
            }).finally(() => {
                if (release && this._retroScreenRelease === release && !frames.latest) this.closeRetroScreen();
            });
        }
        if (selection.openSe) return this.runOpenSeBasic(code);
        if (profile === 'crispbasic-sdl') return this.runCrispBasicSdl(code);
        if (selection.llvm) return this.runCrispBasicWithLlvm();
        if (selection.ackTarget) return this.runCrispBasicConsole(selection.ackTarget);
        if (this.usesCrispBasicInterpreter(selection)) {
            const connectCircuit = Boolean(selection.circuitHost || this.state.basicConnectCircuit);
            recordDiagnostic('code', 'BASIC execution resolved', {profile, machine: this.codeDevice() || 'scratch-stage',
                execution: 'browser-wasm', circuitConnected: connectCircuit});
            // Keep the circuit's existing presentation when acquiring its clock.
            // Opening Controller here can replace the board during startup.
            return connectCircuit ? this.runCrispBasic(code, null, true) :
                this.runCrispBasic(code, null, false, {screen: true});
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
        const pico = selection.media === 'picobb-rp2040' && picoEdition(code);
        if (selection.media && !pico) return this.runPicoBasic(code, selection);
        if (pico && !remoteMachineImagesAllowed()) {
            this.setState({status: 'Remote machine images are disabled in this build.'});
            return;
        }
        const controller = new AbortController();
        const {signal} = controller;
        const matchesSource = () => this.activeCode() === code;
        this._z80Sound?.stop();
        this._z80Sound = null;
        const request = this._retroBasicRun = {controller, matchesSource, frame: null};
        const ownsRun = () => !this._unmounted && this._retroBasicRun === request;
        const fail = error => {
            if (!ownsRun()) return;
            this._retroBasicRun = null;
            this._z80Sound?.stop();
            this._z80Sound = null;
            this.setState({output: `Error: ${error.message}`, running: false, status: '',
                basicDirectKeys: false, basicInputError: '', basicRawOutput: ''});
        };
        this.setState(s => ({output: '', running: true, status: this.L.basicLoading, basicRawOutput: '',
            basicIsBbc: false, crispBasicActive: false, basicDiagnostic: null, basicInputMethod: null,
            basicDirectKeys: false, basicInputError: '', basicOutputRunId: s.basicOutputRunId + 1}));
        this.closeBbcZ80Screen();
        try {
            const isBbc = profile === 'bbc' || Boolean(pico);
            if (pico) await this.closePicoBasicHardware();
            if (!ownsRun()) return;
            // With a Controller screen face, a BBC listing runs the Acorn (Tube)
            // build below (graphics, sound, INKEY$ on the face). Electron Starter
            // Z80 lessons, PicoBB and runs without a Controller keep the live
            // runners with their learner records and the editor's Direct keys.
            const acorn = profile === 'bbc' && !pico && Boolean(globalThis.window?.bwMountCodeDisplay) &&
                !(this._starterLesson?.z80 && this.electronLessonActive());
            let display = null;
            let acornRunner = null;
            if (acorn) {
                // The Acorn (Tube) build of BBC BASIC (Z80) over a MOS shim: MODE,
                // GCOL, PLOT, CIRCLE, SOUND, … become VDU bytes and MOS calls
                // instead of the CP/M build's "Sorry". Its screen is the Controller's
                // code-screen face, which also takes INKEY$, GET and INPUT.
                const {BbcAcornZ80Runner} = await import(/* webpackChunkName: "bw-bbc-acorn" */ '../../lib/bbc-acorn-z80-runner.js');
                if (!ownsRun()) return;
                const res = await fetch('static/roms/bbcbasic-acorn.com', {signal});
                if (!ownsRun()) return;
                if (!res.ok) throw new Error('Failed to load bbcbasic-acorn.com');
                const com = new Uint8Array(await res.arrayBuffer());
                if (!ownsRun()) return;
                const live = new BbcAcornZ80Runner({com});
                display = globalThis.window?.bwMountCodeDisplay?.({vdu: true, output: '', inputMethod: null,
                    title: this.basicProfileLabel(profile),
                    keyboard: {sendKey: bytes => live.sendKey(bytes), sendLine: line => live.sendLine(line),
                        keyDown: key => live.keyDown(key), keyUp: key => live.keyUp(key)}}) || null;
                this._bbcZ80Screen = display;
                if (display) this.setState({basicOnScreen: true});
                acornRunner = live.start(runSource, display ? {maxSteps: Infinity, interactive: true} :
                    {maxSteps: 200_000_000, inputs: []});
            }
            const Runner = acorn ? null : pico ?
                (await import(/* webpackChunkName: "bw-board" */ '../../lib/bw-basic/live-pico.js')).LivePicoRunner : isBbc ?
                (await import(/* webpackChunkName: "bw-board" */ '../../lib/bw-basic/live-bbc-z80.js')).LiveBbcZ80Runner :
                (await import(/* webpackChunkName: "bw-board" */ 'bw-board/basic-machine-runner.js')).BasicMachineRunner;
            if (!ownsRun()) return;
            let bytes = null;
            if (pico) {
                bytes = await loadPicoBasicFirmware(selection, {signal});
            } else if (!acorn) {
                const filename = isBbc ? 'bbcbasic.com' : 'basic.rom';
                const res = await fetch('static/roms/' + filename, {signal});
                if (!ownsRun()) return;
                if (!res.ok) throw new Error(`Failed to load ${filename}`);
                bytes = new Uint8Array(await res.arrayBuffer());
            }
            if (!ownsRun()) return;
            // A marker in a pasted or edited program never grants access to a
            // learner slot. Only the picker and its fixed INTRO catalogue do.
            const lesson = this._starterLesson;
            const slot = this.state.basicLearner || '1';
            const current = () => ownsRun() && this._starterLesson === lesson && matchesSource() &&
                this.state.basicLearner === slot && this.electronLessonActive();
            const remember = Boolean(this.state.basicRememberVisitors);
            const startLive = (source, activity) => {
                const id = activity?.id || lesson?.id;
                const learner = (pico ? lesson?.pico : lesson?.z80) && current() && recordsActivity(id) && id !== 'intro' ?
                    {book: this._z80Book, slot, id, current, remember,
                        changed: () => this.setState({basicResults: this.electronResults(slot)})} : null;
                if (pico) return new Runner({uf2: bytes, profile: selection, audio: true}).start(source, {activity, learner});
                return new Runner({com: bytes, audio: true}).start(source,
                    {maxSteps: 200_000_000, activity, epoch: activity?.epoch, learner});
            };
            let runner = acornRunner || (isBbc ? startLive(runSource) :
                new Runner({rom: bytes}).start(code, {maxMs: 30000, inputs: []}));
            if (isBbc && !acorn) {
                request.live = runner;
                this._z80Sound = runner.sound;
            }
            this.setState({status: '', basicIsBbc: isBbc});
            const pumpSlice = pico ? 10 : isBbc ? 500_000 : 50;
            const collection = isBbc && runner.activity ? new Map([[runner.activity.language + '-intro', runSource]]) : null;
            let transfers = 0;
            const tick = async () => {
                request.frame = null;
                if (!ownsRun()) return;
                try {
                    const result = runner.pump(pumpSlice);
                    // Both loaders echo the entire listing. Only feed the
                    // program's byte stream to the VDU, including partial commands.
                    const basicRawOutput = acorn ? runner.rawOutput : isBbc ? result.output : '';
                    display?.update({output: runner.programRaw, inputMethod: runner.inputMethod});
                    if (collection && result.done && result.reason === 'ok' && runner.next) {
                        // Only packaged menu choices can yield a filename. Keep the
                        // editor's INTRO buffer and Direct keys focus across programs.
                        if (++transfers > 4) throw new Error('Too many automatic program changes');
                        const next = runner.next;
                        const key = next.language + '-' + next.id;
                        if (!collection.has(key)) {
                            if (pico) {
                                collection.set(key, await this.loadPicoEdition(next.id, next.language, signal));
                            } else {
                                const response = await fetch('static/crispbasic/electron-z80/' + next.filename, {signal});
                                if (!response.ok) throw new Error('Failed to load ' + next.filename);
                                collection.set(key, await response.text());
                            }
                        }
                        if (!ownsRun()) return;
                        runner = request.live = startLive(collection.get(key), next);
                        this._z80Sound = runner.sound;
                        this.setState(s => ({basicOutputRunId: s.basicOutputRunId + 1, basicRawOutput: '',
                            output: '…', basicInputError: '', status: next.filename}));
                        if (ownsRun()) request.frame = requestAnimationFrame(tick);
                        return;
                    }
                    if (!result.done) {
                        if (result.waiting || (pico && runner.interacted)) transfers = 0;
                        if (pico && result.phase !== 'running') {
                            const step = result.phase === 'restoring' ? 'LittleFS ' + result.restorePercent + '%' :
                                'UART ' + runner.sent + '/' + runner.commands.length;
                            const progress = 'PicoBB · ' + runner.activity.id.toUpperCase() + ' · ' + step;
                            if (this.state.output !== progress) this.setState({output: progress});
                            request.frame = requestAnimationFrame(tick);
                            return;
                        }
                        if (collection && result.phase !== 'running' && this.state.basicDirectKeys) {
                            request.frame = requestAnimationFrame(tick);
                            return;
                        }
                        const basicDirectKeys = isBbc && !acorn && result.phase === 'running';
                        const output = result.output || '…';
                        // Timed waits still need a pump, but no repeated React paints.
                        // Avoid showing only the clear-screen or the top of a
                        // long redraw. Still paint progress during long searches.
                        if ((!result.live || result.waiting || !request.lastPaint ||
                            performance.now() - request.lastPaint >= (pico ? 60 : 300)) &&
                            (this.state.output !== output || this.state.basicDirectKeys !== basicDirectKeys)) {
                            request.lastPaint = performance.now();
                            this.setState({output, basicRawOutput, basicDirectKeys});
                        }
                        if (ownsRun()) request.frame = requestAnimationFrame(tick);
                        return;
                    }
                    this._retroBasicRun = null;
                    let suffix = '';
                    if (result.reason === 'budget') suffix = '\n' + (isBbc ? this.L.basicZ80Budget : this.L.basicBudget(30000));
                    else if (result.reason === 'output-limit') suffix = '\n' + this.L.basicZ80OutputLimit;
                    else if (result.reason === 'input-exhausted') suffix = '\n' + this.L.basicInputExhausted;
                    else if (result.reason === 'no-ready-prompt') suffix = '\n' + this.L.basicNoPrompt;
                    this.setState({output: (result.output + suffix).trim() || '(no output)', running: false, basicRawOutput,
                        basicDirectKeys: false, basicInputError: '', status: isBbc ? suffix.trim() : ''});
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
    loadCatalog () {
        if (this.state.catalog) return Promise.resolve(this.state.catalog);
        if (!this._catalogLoading) {
            this._catalogLoading = Promise.resolve().then(async () => {
                const response = await fetch('examples/index.json');
                if (!response.ok) throw new Error(`HTTP ${response.status}`);
                const data = await response.json();
                const entries = Array.isArray(data) ? data : data?.examples;
                if (!Array.isArray(entries)) throw new Error('Invalid example catalog');
                const catalog = [];
                for (const entry of entries) {
                    if (typeof entry?.id !== 'string' || !entry.id.trim()) continue;
                    const files = {...entry.files};
                    for (const key of ['program', 'circuit']) {
                        if (typeof files[key] !== 'string' || !files[key].trim()) delete files[key];
                    }
                    if (files.program || files.circuit) catalog.push({...entry, files});
                }
                if (!this._unmounted) this.setState({catalog, catalogError: null});
                return catalog;
            }).catch(error => {
                if (!this._unmounted) this.setState({catalogError: error.message});
                return null;
            }).finally(() => { this._catalogLoading = null; });
        }
        return this._catalogLoading;
    }

    // Normalize a device id for matching the catalog's `devices` values against
    // the Device dropdown's ids. Both sides are lowercase-with-dashes today
    // ('arduino-uno', 'stc12c5a60s2', 'attiny88', 'pico', 'eater6502'); the
    // normalization keeps a case or underscore drift from silently emptying the list.
    _normDevice (id) {
        return normalizeDeviceId(id);
    }

    beginCodeExampleSelection () {
        this._asmStarterRequest = null;
        this._makeCodeRequest = null;
        if (this._codeExampleSelection) this.cancelCodeExampleSelection();
        const request = {vm: this.props.vm, buffers: this.state.buffers, route: this._codeRunRoute,
            controller: new AbortController()};
        this._codeExampleSelection = request;
        return request;
    }

    ownsCodeExampleSelection (request, state = this.state) {
        if (this._unmounted || this._codeExampleSelection !== request || this.props.vm !== request.vm ||
            request.isGalleryCurrent?.() === false ||
            (request.learner && request.learner !== (state.basicLearner || '1'))) return false;
        if (request.next) return state.buffers === request.next.buffers && state.lang === request.next.lang;
        // A trainer bench this selection is loading replaces the project and
        // moves the route: from the pick's starting machine to the trainer, and
        // briefly away again while the new board attaches (its first
        // board-ready has no trainer part yet). Those changes are the
        // selection's own; once the bench is in, an edit still disowns it.
        if (request.loadingCadProject || request.trainerBench === 'loading' ||
            (request.trainerBench === 'loaded' && state.buffers === request.buffers)) return true;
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

    applyCodeExamplePatch (request, patch, isCurrent = () => true) {
        return new Promise(resolve => this.setState(state => {
            if (!isCurrent() || !this.ownsCodeExampleSelection(request, state)) return null;
            request.next = patch;
            return patch;
        }, () => {
            const accepted = Boolean(request.next && this.ownsCodeExampleSelection(request));
            request.next = null;
            if (accepted) {
                request.buffers = this.state.buffers;
                request.route = this._codeRunRoute;
                // The example's source is in the editor. From here the pick is
                // the user's program: closing the picker no longer cancels it.
                request.sourceApplied = true;
            }
            resolve(accepted);
        }));
    }

    ownCodeExampleConversion (request, patch, state) {
        if (!request || !this.ownsCodeExampleSelection(request, state)) return null;
        // The compiler publishes new derived buffers with the same authored
        // source. Admit that exact commit before componentDidUpdate sees it.
        request.next = patch;
        return () => {
            if (request.next !== patch) return;
            const accepted = this.ownsCodeExampleSelection(request);
            request.next = null;
            if (accepted) {
                request.buffers = this.state.buffers;
                request.route = this._codeRunRoute;
            }
        };
    }

    compileCodeExample (...args) { return importerAction(this, 'compileCodeExample', args); }

    replaceCatalogExample (example = null) {
        const runtime = this.props.vm?.runtime;
        if (this._lastCatalogExample !== example && retireExampleController(runtime, this._lastCatalogExample)) {
            const panel = runtime.controllerPanel;
            try {
                if (panel.getWidgetNames().length) localStorage.setItem('bw-ctl-widgets', JSON.stringify(serializeControllerPanel(panel)));
                else localStorage.removeItem('bw-ctl-widgets');
            } catch { /* the live panel was already updated */ }
        }
        this._lastCatalogExample = example;
    }

    /**
     * Show what a freshly loaded example has to show. `idle` ({machine}) is
     * passed when the example brings no circuit of its own: then neither the
     * circuit view nor its instruments (scope, meter, analysis) stay open, and a
     * program for a machine (no Scratch stage to watch) closes the right pane
     * altogether. The Debugger stays one click away.
     */
    revealCodeExampleOutput (language, source, hasBench = false, hasController = false, idle = null) {
        if (language === 'pseudocode' && hasArcadeConsole(codeTargetFromSource(language, source))) {
            setCircuitView({fullWidth: true, dock: 'arcade'});
        } else if (hasController) {
            setCircuitView({fullWidth: false, dock: 'controller'});
        } else if (hasBench || (language === 'pseudocode' && /^[ \t]*(?:PIN|PART)\s+/im.test(source))) {
            setCircuitView({fullWidth: true, dock: 'off'});
            window.dispatchEvent(new CustomEvent('bw-focus-example-canvas'));
        } else if (idle) {
            // f43b94ca8: an idle stage example docks the Scratch stage on top, so Run shows it.
            setCircuitView({fullWidth: false, dock: idle.machine ? 'off' : 'top', rightPaneVisible: !idle.machine});
        }
    }

    loadCatalogExample (...args) { return importerAction(this, 'loadCatalogExample', args); }

    applyCodeExampleController (...args) { return importerAction(this, 'applyCodeExampleController', args); }

    restoreCodeExampleController (runtime, layout) {
        return installControllerLayout(runtime, layout);
    }

    loadExample (...args) { return importerAction(this, 'loadExample', args); }

    publishGameControls (gameKey) {
        this._gameControlRequest = null;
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
    handleFiles (...args) { return importerAction(this, 'handleFiles', args); }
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

    runViaBlocksOnDevice (...args) { return importerAction(this, 'runViaBlocksOnDevice', args); }
    compile (...args) { return importerAction(this, 'compile', args); }
    fromBlocks (...args) { return importerAction(this, 'fromBlocks', args); }

    bindCodeIde () {
        this._unsubscribeCodeIde?.();
        const vm = this.props.vm;
        const runtime = vm?.runtime;
        const session = vm ? codeIdeSessionFor(vm) : null;
        this._ideSession = session;
        const ownsView = () => !this._unmounted && this.props.vm === vm && vm?.runtime === runtime && this._ideSession === session;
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

    codeLanguageServiceContext () {
        const language = this.state.lang;
        const device = this.codeDevice();
        const savedRuntime = this.state.codeDocument?.runtime;
        const profile = this.state.basicProfile;
        if (language === 'basic' && !device && !this.state.libraryProgram && basic6502Cpu(profile)) {
            return {language, profile, runtime: profile,
                environment: JSON.stringify([device, this.state.driverMode, savedRuntime])};
        }
        // Services are qualified for the selected in-app console runtime.
        // Board generation, simulator prompt replay and guest interpreters
        // have different APIs, even though their editor language is identical.
        const inApp = !device && !this.state.libraryProgram;
        const javascriptConsole = language === 'javascript' && inApp &&
            this.state.driverMode !== 'simulator' && (!savedRuntime || savedRuntime === 'javascript');
        const pythonProfile = language === 'python' ?
            selectedPythonCodeProfile(this.pythonProfiles(device), this.state.pythonRunProfile) : null;
        const pythonConsole = inApp && pythonProfile?.id === 'skulpt' &&
            (!savedRuntime || savedRuntime === 'skulpt');
        // LLVM-13: C on a Clang route completes from the installed pack's Clang.
        const pack = language === 'c' && !device ? llvmPackRecord() : null;
        const savedPin = this.state.codeDocument?.llvm?.manifestSha256;
        const llvmChoice = pack ?
            Object.values(LLVM_PROFILES).find(profile => profile.action === this.codeActionPreference('run:c:')) : null;
        return {
            language,
            runtime: javascriptConsole ? 'javascript-console' : pythonConsole ? 'skulpt' : llvmChoice ? 'crispllvm' : null,
            profile: llvmChoice ? llvmChoice.id :
                language === 'python' ? pythonProfile?.id || '' : this.state.jsExecution || 'classic',
            ...(llvmChoice ? {llvmSignature: llvmSignatureAvailable(pack),
                llvmManifest: pack.integrity.manifest.sha256,
                llvmNavigation: llvmNavigationAvailable(pack) && (!savedPin || savedPin === pack.integrity.manifest.sha256)} : {}),
            environment: JSON.stringify([device, this.state.driverMode, savedRuntime,
                this.state.libraryTarget, this.state.libraryProgram?.interpreter, this.state.pythonRunProfile])
        };
    }

    codeProblemContext (state = this.state) {
        const language = state.lang;
        const target = state.libraryTarget || resolveCodeTarget(state.codeDocument?.target) ||
            codeTargetFromSource('pseudocode', state.buffers?.pseudocode || '');
        const basic = language === 'basic' &&
            (state.libraryProgram?.basicProfile || basicProfileFor(target, state.basicProfile));
        const bufferKey = basic?.standalone ? basic.id : language;
        const source = language === 'asm' && state.asmMode === 'listing' ? state.asmListing || '' :
            state.buffers?.[bufferKey] || '';
        // Include selectors independently of syncCodeRunRoute(), which runs
        // after render. A profile change must hide old Problems immediately.
        const profile = JSON.stringify([target, state.basicProfile, state.basicEngine, state.pythonRunProfile,
            state.asmMode, state.asmDialect, state.jsExecution, state.riscvCRoute,
            state.logoProfile, state.sqlProfile, state.codeDocument?.pascal,
            this._codeRunRoute?.profile, this._codeRunRoute?.action]);
        const clang = language === 'c' && !target && Object.values(LLVM_PROFILES)
            .find(candidate => candidate.action === this.codeActionPreference('run:c:'));
        const filename = clang?.filename || (language === 'basic' ? state.basicFilename || 'editor.bas' :
            language === 'python' ? 'editor.py' : language === 'pseudocode' ? 'editor.bw' : `editor.${language || 'txt'}`);
        return captureCodeProblemContext({sourceIdentity: this.ideEditorIdentity(), source, language, profile, filename,
            revision: state.codeDocument?.revision ?? null, vm: this.props.vm, route: this._codeRunRoute,
            document: state.codeDocument, buffers: state.buffers});
    }

    beginCodeProblems () {
        if (!this._codeProblems) this._codeProblems = new CodeProblemsSession();
        return this._codeProblems.begin(this.codeProblemContext());
    }

    codeProblemPatch (ticket, error, options, state = this.state) {
        if (this._unmounted) return {};
        const batch = this._codeProblems?.publish(ticket, this.codeProblemContext(state), error, options);
        return batch ? {codeProblems: batch} : {};
    }

    visibleCodeProblems () {
        const batch = this.state.codeProblems;
        return !this._unmounted && this._codeProblems?.isCurrent(batch, this.codeProblemContext()) ?
            batch.problems : NO_CODE_PROBLEMS;
    }

    revealCodeProblem = problem => {
        if (this.props.isVisible === false || !this.visibleCodeProblems().includes(problem)) return false;
        return this._cmEditor?.revealDiagnostic(problem) || false;
    };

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
        return Boolean(this._assemblyRun || this.state.crispBasicActive || this._codeSession || this._retroBasicRun ||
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
        if (this.state.lang === 'basic' && basic6502Cpu(this.state.basicProfile) && !this.codeDevice() &&
            !this.state.libraryProgram && ['F5', 'F10', 'F11'].includes(event.key)) {
            if (event.shiftKey && event.key !== 'F5') return;
            event.preventDefault();
            if (event.shiftKey) this.stopBasic6502();
            else this.commandBasic6502(({F5: 'continue', F10: 'basic', F11: 'step'})[event.key]);
            return;
        }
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
        // The editor's inline ref is called with null and then the same node on
        // every render. Detaching at once dropped the observer and the widths the
        // tiers were measured at, so the bar stepped down, overflowed and stepped
        // up again on every render. A detach waits for the commit to finish.
        if (!node) {
            this._codeBarDetach = true;
            queueMicrotask(() => {
                if (!this._codeBarDetach) return;
                this._codeBarDetach = false;
                this._codeBarObserver?.disconnect();
                this._codeBarObserver = null;
                this._codeBarNode = null;
            });
            return;
        }
        this._codeBarDetach = false;
        if (node === this._codeBarNode) return;
        this._codeBarObserver?.disconnect();
        this._codeBarNode = node;
        this._codeBarNeeds = [];
        if (typeof ResizeObserver !== 'function') return;
        this._codeBarObserver = new ResizeObserver(() => this.fitCodeBar());
        this._codeBarObserver.observe(node);
    };

    /**
     * Step the tier by what actually overflows, not by fixed widths: the bar's
     * contents differ per language and machine. Stepping up records the width the
     * tier below needed; the bar steps back down once it is that wide again.
     */
    fitCodeBar () {
        const node = this._codeBarNode;
        if (!node || this._unmounted) return;
        const row = node.querySelector('[data-testid="bw-lang-row"] [data-bw-scroll-row]');
        const width = node.getBoundingClientRect().width;
        if (!row || !width) return;
        const tier = this.state.codeBarTier;
        // Even with downloads and edit commands in the menu, the pinned group
        // can consume the entire row. Leave room for the compact device picker
        // by moving the remaining controls into the same horizontal scroller.
        const overflow = tier === 2 ? 92 - row.clientWidth : row.scrollWidth - row.clientWidth;
        if (overflow > 1 && tier < 3) {
            this._codeBarNeeds[tier] = width + overflow;
            this.setState({codeBarTier: tier + 1});
        } else if (tier > 0 && width >= (this._codeBarNeeds[tier - 1] || 0)) {
            this.setState({codeBarTier: tier - 1});
        }
    }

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

    codeDebuggerHost () {
        if (!this._codeDebuggerHost) {
            this._codeDebuggerHost = document.createElement('div');
            this._codeDebuggerHost.dataset.bwCodeDebuggerHost = '';
            const slot = [...(this._ideSlots || [])].find(node => node.hasAttribute('data-bw-code-debugger-slot'));
            slot?.appendChild(this._codeDebuggerHost);
        }
        return this._codeDebuggerHost;
    }

    renderBasicCpuDebugger (cpu, panel) {
        return cpu.machine === 'electron' ? createPortal(panel, this.codeDebuggerHost(), 'electron-debugger') : panel;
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
        const debuggerSlot = live.find(item => item.hasAttribute('data-bw-code-debugger-slot'));
        if (debuggerSlot) {
            const host = this.codeDebuggerHost();
            if (host.parentNode !== debuggerSlot) debuggerSlot.appendChild(host);
        } else this._codeDebuggerHost?.remove();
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
        this.setState({maximized: next, actionsOpen: false, showArt: false, showInfo: false});
        try { localStorage.setItem('bw-editor-max', next ? '1' : '0'); } catch { /* noop */ }
        // Toggle the right pane via the existing mechanic
        window.dispatchEvent(new CustomEvent('bw-settings-change', {
            detail: {key: 'bw-right-pane-hidden', value: next ? '1' : '0'}
        }));
    }

    loadCodeExampleLibrary (...args) { return importerAction(this, 'loadCodeExampleLibrary', args); }

    openTrainerCodeExample (...args) { return importerAction(this, 'openTrainerCodeExample', args); }

    codeActionPreference (key) {
        if (key.startsWith('run:pascal:')) {
            const profile = pascalRunProfile(this.state.codeDocument, key.slice('run:pascal:'.length));
            if (profile) return profile;
        }
        // A C project saved with a CrispLLVM build reopens on that route (choices are
        // keyed by the Run button's test id, not the matrix route id).
        if (key === 'run:c:' && this.state.codeDocument?.llvm && llvmPackRecord()) {
            return (llvmProfile(this.state.codeDocument.llvm.profile) || llvmProfile(DEFAULT_LLVM_PROFILE)).action;
        }
        if (this.state[key]) return this.state[key];
        try { return localStorage.getItem(`bw-${key}`); } catch { return null; }
    }

    setCodeActionPreference (key, selected) {
        if (key.startsWith('run:pascal:') && this.state.lang === 'pascal') {
            const target = key.slice('run:pascal:'.length);
            this.setState(state => ({[key]: selected,
                codeDocument: selectPascalRunProfile(this.codeDocumentSnapshot(state), target, selected)}));
        } else if (key === 'run:c:' && this.state.codeDocument?.llvm &&
            selected !== (llvmProfile(this.state.codeDocument.llvm.profile) || llvmProfile(DEFAULT_LLVM_PROFILE)).action) {
            this.setState(state => ({[key]: selected, llvmPackMismatch: null,
                codeDocument: clearLlvmBuild(state.codeDocument)}));
        } else this.setState({[key]: selected});
        try { localStorage.setItem(`bw-${key}`, selected); } catch { /* session choice remains active */ }
    }

    chooseCodeExample (...args) { return importerAction(this, 'chooseCodeExample', args); }

    // Closing the picker (Escape, its toggle, an outside click such as the green
    // flag) cancels a pick only before the example's source reaches the editor.
    // Afterwards the load and its compile continue with busy set, so a green
    // flag pressed meanwhile queues runAfterLoad and runs the new program.
    cancelCatalogPick () {
        const request = this._codeExampleSelection;
        if (request?.fromPicker && this._catalogPicking && !request.sourceApplied) this.cancelCodeExampleSelection();
        if (this._catalogPicking) this._asmStarterRequest = null;
    }

    closeCodeCatalog = () => {
        this.cancelCatalogPick();
        this.setState({showCatalogFull: false, quickExamplesOpen: false, catalogVariantKey: null,
            catalogPickError: ''}, () => {
            if (this.props.isVisible !== false) this.focusCodeCatalogTrigger();
        });
    };

    focusCodeCatalogTrigger () {
        const trigger = this.catalogOpener?.isConnected && this.catalogOpener.getClientRects().length ?
            this.catalogOpener : this.codeExamplesTrigger;
        trigger?.focus({preventScroll: true});
    }

    setCodeCatalogDialog = node => {
        if (node && !node.open) node.showModal();
    };

    handleCatalogSearchKeys = event => {
        if (event.key !== 'ArrowDown' || !this.catalogScrollArea) return;
        const first = this.catalogScrollArea.querySelector('[data-testid="bw-catalog-item"]:not([disabled])');
        if (!first) return;
        event.preventDefault();
        event.stopPropagation();
        first.focus();
    };

    handleCatalogResultKeys = event => {
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        const buttons = Array.from(event.currentTarget.querySelectorAll(
            ':is([data-testid="bw-catalog-item"], [data-testid="bw-catalog-variant"]):not([disabled])'));
        const current = buttons.indexOf(event.target);
        if (current < 0 && event.target !== event.currentTarget) return;
        if (!buttons.length) return;
        const next = {ArrowDown: current + 1, ArrowUp: current - 1, Home: 0, End: buttons.length - 1}[event.key];
        event.preventDefault();
        event.stopPropagation();
        if (next < 0) this.catalogSearch?.focus({preventScroll: true});
        else buttons[Math.min(next, buttons.length - 1)].focus();
    };

    selectCatalogVariant (...args) { return importerAction(this, 'selectCatalogVariant', args); }

    renderExamplePicker (compact, machine, language, runProfile) {
        const de = pickLocale(this.props.locale) === 'de';
        const label = de ? 'Beispiele' : 'Examples';
        const open = this.props.isVisible !== false && this.state.quickExamplesOpen;
        return <Popup id="code-examples" overflowMenu open={open} width={310} closeOnPick={false}
            label={label} testId="bw-code-examples-picker" onClose={() => {
                this.cancelCatalogPick();
                this.setState({quickExamplesOpen: false});
            }}
            onToggle={() => {
                if (this.state.quickExamplesOpen) this.cancelCatalogPick();
                this.loadCodeExampleLibrary();
                this.catalogOpener = this.codeExamplesTrigger;
                this.setState(state => ({quickExamplesOpen: !state.quickExamplesOpen, actionsOpen: false,
                    exampleFilter: '', catalogVariantKey: null, catalogLimit: CATALOG_BATCH_SIZE, catalogPickError: ''}),
                () => { if (this.state.quickExamplesOpen) this.catalogSearch?.focus({preventScroll: true}); });
            }}
            button={<button type="button" style={toolStyles(false).button} disabled={this.state.busy && !open}
                ref={node => { this.codeExamplesTrigger = node; }}
                data-testid="bw-code-examples-trigger" aria-label={label} title={this.state.codeExampleTitle || label}>
                <Icon name="example" />{!compact && <span data-code-examples-label style={{display: 'inline-flex', alignItems: 'center', gap: 4}}>{label}<Icon name="caret" size={12} /></span>}
            </button>}>
            {open && this.renderCatalogControl(false, machine, language, runProfile)}
        </Popup>;
    }

    renderCatalogControl (full, activeMachine, activeLanguage, runProfile) {
        const {catalog, codeExampleLibrary: library, codeExampleLibraryError, catalogError, exampleFilter,
            catalogMachineFilter, catalogLanguageFilter, catalogSurfaceFilters, catalogLimit, bundledExamplesStatus,
            catalogPicking, catalogPickError} = this.state;
        const locale = pickLocale(this.props.locale);
        const de = locale === 'de';
        const label = de ? 'Beispielbibliothek' : 'Examples library';
        const local = (en, german) => de ? german : en;
        const query = (exampleFilter || '').trim().toLowerCase();
        const activeId = activeMachine || 'stage';
        const searchAll = !full && Boolean(query);
        const machine = full ? catalogMachineFilter || '' : searchAll ? '' : activeId;
        const language = full ? catalogLanguageFilter || '' : searchAll ? '' : activeLanguage;
        const tags = full ? catalogSurfaceFilters || [] : [];
        const quickBasic = !full && language === 'basic' ? this.selectedBasicProfile() : null;
        const quickProfile = quickBasic?.id;
        const quickRunProfile = searchAll || quickProfile === 'crispbasic-sdl' || quickProfile === PYBADGE_BASIC_PROFILE ||
            quickProfile === MICROBIT_BASIC_SOURCE_PROFILE ? undefined :
            language === 'cowgol' ? cowgolExampleRunProfile(runProfile) : runProfile;
        const names = {stage: this.L.noChips, 'kosmos-cp1': 'Kosmos CP1', kim1: 'KIM-1', cardiac: 'CARDIAC',
            microtronic: 'Busch Microtronic', rcx: 'LEGO RCX', blocks: 'Blocks'};
        const machineLabel = id => names[id] || DEVICE_CHIP_LABELS[id] || DEVICE_BY_ID[id]?.label ||
            codeProfileMachines.find(entry => entry.id === id)?.label || id;
        const languageLabel = id => id === 'micropython' ? 'MicroPython' :
            LANG_LABEL[id] || names[id === 'cp1' ? 'kosmos-cp1' : id] || id;
        const surfaceNames = {stage: local('Scratch stage', 'Scratch-Bühne'), circuit: local('Circuit', 'Schaltung'),
            simulator: 'Simulator', cad: 'CAD', robots: local('Robots', 'Roboter')};
        const localizedTitle = value => typeof value === 'string' ? value : value?.[locale] || value?.en;
        const title = example => localizedTitle(example.title) || example.id;
        const getMachines = example => library.codeExampleMachines(example);
        const getProfile = example => library.codeExampleBasicProfile(example);
        const getLanguages = example => library.codeExampleLanguages(example);
        const asmStarters = [];
        if (full || language === 'asm' || !language) {
            const environment = this.codeProfileEnvironment();
            const asmMachines = full ? codeProfileMachines.filter(target => target.id &&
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
        const asmKey = (example, target) => JSON.stringify([target, example.source?.trim(), title(example)]);
        const localAsmKeys = new Set(asmStarters.map(example => asmKey(example, example.machine)));
        const available = library ? [
            ...asmStarters,
            ...library.examplesForCode.filter(example =>
                (Object.hasOwn(LANG_LABEL, example.language) ||
                    ['blocks', 'cp1', 'cardiac', 'kim1', 'microtronic'].includes(example.language)) &&
                (example.language !== 'cowgol' || !example.compilerTarget || cowgolCompilerAvailable(example.compilerTarget))),
            ...library.existing,
            ...(catalog || []).filter(example => example.files?.program || example.files?.circuit)
                .map(library.describeCircuitFirmware)
        ].filter(example => example.riscvCompiler !== 'server' || Boolean(RISCV_CC_ENDPOINT) && remoteToolchainsAllowed())
            .filter(example => example.requires !== 'isolated-sdl' || crispBasicSdlAvailable()) : [];
        const machines = [...new Set([
            ...available.flatMap(getMachines), ...(full && machine && machine !== 'stage' ? [machine] : [])
        ])].sort((a, b) => machineLabel(a).localeCompare(machineLabel(b)));
        const languages = [...new Set([...available.flatMap(getLanguages), ...(full && language ? [language] : [])])]
            .sort((a, b) => languageLabel(a).localeCompare(languageLabel(b)));
        const inScope = example => library.matchesCodeExampleScope(example, {
            machine, language, tags, basicProfile: quickProfile, runProfile: quickRunProfile, includeBasicDialects: full,
            riscvCompiler: !full && !searchAll && activeMachine === 'riscv32' && language === 'c' ? this.state.riscvCRoute : undefined
        });
        const candidates = available.filter(example => {
            const targets = getMachines(example);
            if (library.codeExampleDuplicatesAsmStarter(example, machine,
                (entry, target) => localAsmKeys.has(asmKey(entry, target)))) return false;
            if (!full && language === 'basic' && !quickBasic) return false;
            return inScope(example) &&
                (!query || library.matchesCodeExampleSearch(query, [
                    title(example), example.title?.en, example.title?.de, example.id, example.collection,
                    example.summary?.en, example.summary?.de, example.editionLabel?.en, example.editionLabel?.de,
                    ...((example.keywords && Array.isArray(example.keywords)) ? example.keywords : []),
                    getProfile(example) && this.basicProfileLabel(getProfile(example)), example.runProfile,
                    ...(Array.isArray(example.routes) ? example.routes : []),
                    ...(machine ? [machine, machineLabel(machine)] : targets.flatMap(id => [id, machineLabel(id)])),
                    ...(language ? [language, languageLabel(language)] :
                        getLanguages(example).flatMap(id => [id, languageLabel(id)])),
                    ...library.codeExampleSurfaces(example).map(surface => surfaceNames[surface])
                ]));
        });
        const rows = library ? library.groupCodeExamples(candidates, title,
            example => localizedTitle(example.groupTitle) || title(example)) : [];
        const visibleRows = rows.slice(0, catalogLimit || CATALOG_BATCH_SIZE);
        const filterCatalog = filters => {
            if (this.catalogScrollArea) this.catalogScrollArea.scrollTop = 0;
            this.setState({...filters, catalogLimit: CATALOG_BATCH_SIZE, catalogVariantKey: null, catalogPickError: ''});
        };
        const appendRows = () => this.setState(state => (full ? state.showCatalogFull : state.quickExamplesOpen) &&
            state.catalogLimit === catalogLimit && state.exampleFilter === exampleFilter &&
            state.catalogMachineFilter === catalogMachineFilter && state.catalogLanguageFilter === catalogLanguageFilter &&
            state.catalogSurfaceFilters === catalogSurfaceFilters ?
            {catalogLimit: Math.min(visibleRows.length + CATALOG_BATCH_SIZE, rows.length)} : null);
        const button = {...toolStyles(false).button, justifyContent: 'flex-start'};
        const field = {minWidth: 0, padding: '6px 8px', border: '1px solid #cbd5e1', borderRadius: 6, font: 'inherit'};
        const list = <div data-testid="bw-catalog-panel" data-device={activeMachine || ''}
            data-catalog={codeExampleLibraryError ? 'error' : library ? 'ready' : 'loading'}
            data-bundled-examples={library?.bundledReady ? 'ready' : bundledExamplesStatus}
            style={{display: 'flex', flexDirection: 'column', minHeight: 0, flex: 1, gap: 8}}>
            {!full && <button type="button" onClick={() => this.openFullCatalog({query: exampleFilter})} style={button}
                data-testid="bw-open-full-example-library" data-overflow-action>
                <Icon name="open" />{label}<Icon name="chevronRight" size={12} />
            </button>}
            {quickProfile && <small style={{padding: '0 8px', color: '#475569'}}>
                {local('Examples for', 'Beispiele für')} {this.basicProfileLabel(quickProfile)}
            </small>}
            <input type="search" autoFocus={full} value={exampleFilter || ''}
                ref={node => { this.catalogSearch = node; }}
                onKeyDown={this.handleCatalogSearchKeys}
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
            <div ref={node => { this.catalogScrollArea = node; }}
                role="region" aria-busy={catalogPicking || false} onKeyDown={this.handleCatalogResultKeys}
                tabIndex={full ? 0 : undefined} aria-label={local('Example results', 'Beispielergebnisse')}
                data-testid="bw-catalog-results"
                style={{overflowY: 'auto', minHeight: 0, scrollbarWidth: 'thin', display: 'grid',
                maxHeight: full ? undefined : 370,
                gridTemplateColumns: full ? 'repeat(auto-fill, minmax(min(100%, 230px), 1fr))' : '1fr',
                gap: 6, alignContent: 'start'}}>
                {codeExampleLibraryError ? <button type="button" style={button}
                    onClick={() => this.loadCodeExampleLibrary()} data-testid="bw-code-example-library-retry"
                    title={this.L.catalogUnavailable(codeExampleLibraryError)}>{this.L.examplesRetry}</button> :
                    !library ? this.L.catalogLoading : visibleRows.length ? visibleRows.map(group => {
                        const {key, variants: groupVariants} = group;
                        const example = groupVariants[0];
                        const localized = groupVariants.every(variant => variant.sourceLocale);
                        const boards = full && machine ? [] : library.codeExampleBoardChoices(groupVariants);
                        const chooseBoard = boards.length > 1;
                        const remembered = this.state.catalogVariantKey === key && this.state.catalogVariantMachine;
                        const selectedMachine = chooseBoard ?
                            [remembered, activeId, ...boards].find(id => boards.includes(id)) : machine || null;
                        const variants = chooseBoard ?
                            groupVariants.filter(variant => library.codeExampleAcceptsTarget(variant, selectedMachine)) : groupVariants;
                        const multiple = localized || groupVariants.length > 1 || chooseBoard;
                        const expanded = this.state.catalogVariantKey === key;
                        const load = variant => this.selectCatalogVariant(async () => {
                            if (variant.asmStarter && this.state.lang === 'asm' && activeMachine === variant.machine) {
                                return this.loadAsmExample(variant.id);
                            }
                            const selection = library.codeExampleForSelection(
                                variant, selectedMachine, this.activeCodeMachine(), language || this.state.lang, Boolean(language));
                            return this.chooseCodeExample(selection.example, selection.machine, undefined, true);
                        });
                        const describe = variant => {
                            const targets = getMachines(variant);
                            const surfaces = library.codeExampleSurfaces(variant);
                            const device = selectedMachine && selectedMachine !== 'stage' ? selectedMachine : !machine && targets.length === 1 ? targets[0] : null;
                            const target = selectedMachine ? machineLabel(selectedMachine) : targets.length > 1 ?
                                local(`${targets.length} machines`, `${targets.length} Maschinen`) :
                                device ? machineLabel(device) : surfaces.includes('stage') ? this.L.noChips : null;
                            if (variant.sourceLocale) {
                                const edition = variant.editionLabel?.[locale] || variant.editionLabel?.en;
                                const profile = getProfile(variant) && this.basicProfileLabel(getProfile(variant));
                                const route = variant.routeLabel ? [variant.routeLabel] : [target, profile];
                                return [...new Set([...(full || searchAll ? route : []), edition].filter(Boolean))].join(' · ');
                            }
                            const ackPlatform = variant.routes?.find(route => route.startsWith('ack:'))?.slice(4);
                            const ackRoute = ackPlatform && (device ? ackRouteFor(variant.language, device, ackPlatform) :
                                ackInAppRoutes(variant.language).find(route => route.platform === ackPlatform));
                            return [
                                ...(variant.firmwareLabel ? [variant.firmwareLabel, local('Firmware', 'Firmware')] :
                                    full || multiple ? getLanguages(variant).map(languageLabel) : []),
                                ackRoute && ackProfileLabel(ackRoute, locale),
                                getProfile(variant) && this.basicProfileLabel(getProfile(variant)),
                                variant.language === 'cowgol' && variant.compilerTarget && cowgolCompilerLabel(
                                    cowgolEm22BootRoutes().find(route => variant.routes?.includes(route.profile))?.profile ||
                                        variant.compilerTarget),
                                !chooseBoard && (full || multiple) && (!ackRoute || !device) && target,
                                variant.riscvCompiler && (variant.riscvCompiler === 'server' ? 'GCC' : 'shecc'),
                                ...surfaces.filter(id => id !== 'stage').map(id => surfaceNames[id])
                            ].filter(Boolean).join(' · ');
                        };
                        const subtitle = localized ? [example.collection, example.summary?.[locale]].filter(Boolean).join(' · ') : multiple ? [
                            ...(full ? [...new Set(groupVariants.flatMap(getLanguages))].map(languageLabel) : []),
                            chooseBoard && local(`${boards.length} machines`, `${boards.length} Maschinen`)
                        ].filter(Boolean).join(' · ') :
                            (full ? describe(example) : '');
                        const descriptions = variants.map(variant => describe(variant));
                        const counts = descriptions.reduce((map, description) =>
                            map.set(description, (map.get(description) || 0) + 1), new Map());
                        return <div key={key} data-testid="bw-catalog-card" data-group-id={example.groupId}
                            style={full ? {minWidth: 0, gridColumn: expanded && localized ? '1 / -1' : undefined,
                                alignSelf: 'start', border: '1px solid #cbd5e1', borderRadius: 6} :
                                {minWidth: 0}}>
                            <button type="button" disabled={catalogPicking && !multiple} data-keep-open={multiple || undefined}
                                aria-expanded={multiple ? expanded : undefined}
                                onClick={() => multiple ? this.setState({catalogVariantKey: expanded ? null : key, catalogVariantMachine: null}) : load(example)}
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
                                ...(full ? {padding: 6, borderTop: '1px solid #cbd5e1',
                                    gridTemplateColumns: localized ? 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))' : undefined} :
                                    {paddingInlineStart: 12, marginBlock: 4})}}>
                                {chooseBoard && <label style={{display: 'grid', gap: 4}}>
                                    {local('Machine', 'Maschine')}
                                    <select value={selectedMachine} style={field} data-testid="bw-catalog-variant-machine"
                                        disabled={catalogPicking}
                                        onChange={event => this.setState({catalogVariantMachine: event.target.value})}>
                                        {boards.slice().sort((a, b) => machineLabel(a).localeCompare(machineLabel(b)))
                                            .map(id => <option key={id} value={id}>{machineLabel(id)}</option>)}
                                    </select>
                                </label>}
                                {localized ? <CodeExampleVariants title={group.title} variants={variants} describe={describe} load={load}
                                    disabled={catalogPicking} locale={locale} quick={!full}
                                    current={item => inScope(item) && (item.machine === activeId) &&
                                        (!getProfile(item) || getProfile(item) === this.selectedBasicProfile()?.id)}
                                    unavailable={item => this.exampleUnavailable(item)} /> :
                                    variants.map((variant, index) => <button type="button"
                                    key={`${index}:${library.codeExampleVariantKey(variant)}`} disabled={catalogPicking}
                                    style={{...button, height: 'auto', whiteSpace: 'normal', textAlign: 'left'}}
                                    title={variant.id} data-testid="bw-catalog-variant" data-overflow-action={!full || undefined}
                                    onClick={() => load(variant)}>
                                    {descriptions[index] || variant.id}
                                    {descriptions[index] && counts.get(descriptions[index]) > 1 && <small>{variant.id}</small>}
                                </button>)}
                            </div>}
                        </div>;
                    }) : (query ? this.L.catalogNoMatch : this.L.catalogNoExamples)}
                {rows.length > visibleRows.length && <CatalogScrollEnd onReach={appendRows} />}
            </div>
            {catalogPickError && <small role="alert">{catalogPickError}</small>}
            {library && !library.bundledReady && bundledExamplesStatus === 'loading' &&
                <small role="status">{this.L.examplesLoading}</small>}
            {library && !library.bundledReady && bundledExamplesStatus === 'error' && <button type="button" style={button}
                onClick={() => this.loadCodeExampleLibrary()} data-testid="bw-code-example-bundled-retry"
                data-keep-open>{this.L.examplesRetry}</button>}
            {catalogError && <div role="status">
                <span>{this.L.catalogUnavailable(catalogError)}</span>
                <button type="button" onClick={() => this.loadCatalog()} style={button}
                    data-testid="bw-code-example-catalog-retry" data-keep-open>{this.L.examplesRetry}</button>
            </div>}
        </div>;
        if (!full) return list;
        return createPortal(<dialog ref={this.setCodeCatalogDialog} onClose={this.closeCodeCatalog} aria-label={label}
            onCancel={event => {
                if (!this.catalogTargets?.open) return;
                event.preventDefault();
                this.catalogTargets.open = false;
                this.catalogTargets.firstElementChild.focus();
            }}
            onPointerDownCapture={event => {
                if (this.catalogTargets?.open && !this.catalogTargets.contains(event.target)) this.catalogTargets.open = false;
            }}
            style={{width: 'min(1000px, calc(100vw - 32px))', height: 'min(720px, calc(100dvh - 32px))',
                boxSizing: 'border-box', border: '1px solid #94a3b8', borderRadius: 10, padding: 14, color: '#1e293b'}}>
            <div style={{height: '100%', display: 'flex', flexDirection: 'column', gap: 8}}>
                <div style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between'}}>
                    <strong>{label}</strong>
                    <button type="button" onClick={this.closeCodeCatalog} style={toolStyles(false).button}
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

    openFullCatalog ({machine = '', language = '', query = ''} = {}) {
        if (!this.state.quickExamplesOpen) this.catalogOpener = document.activeElement;
        this.loadCodeExampleLibrary();
        this.setState({showCatalogFull: true, catalogMachineFilter: machine, catalogLanguageFilter: language,
            catalogSurfaceFilters: [], catalogLimit: CATALOG_BATCH_SIZE, exampleFilter: query, catalogVariantKey: null,
            catalogPickError: '', actionsOpen: false, quickExamplesOpen: false});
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
        ) : isRetroProfile(standalone?.id) ? local(
            standalone.id === 'compact-c64' ?
                'Use numbered lines (up to 80 characters). Run boots a Commodore 64 on open ROMs, loads CrispBASIC Compact, Brickwright\'s own clean-room BASIC, and runs your program in it. Keywords work in either case. CLS, MODE, INK, BORDER, PEN, PAPER, LOCATE, PLOT, DRAW, MOVE, SOUND, ENV and ENT take CPC-style arguments (PLOT/DRAW on a 320x200 bitmap, shown after RUN until a key); TIME, INKEY$, PEEK and POKE are available; RUN/STOP breaks.' :
            standalone.id === 'compact-cpc' ?
                'Use numbered lines. Run boots an Amstrad CPC 6128 on open ROMs only: Open CPC firmware and CrispBASIC Compact, Brickwright\'s own clean-room BASIC. CLS, MODE (0, 1, 2), INK, BORDER, PEN, PAPER, LOCATE, PLOT, DRAW, MOVE, SOUND, ENV and ENT take Locomotive-style arguments; TIME and INKEY$ are available; ESC breaks.' :
            standalone.id === 'crispbasic-cpc' ?
                'Use numbered lines with upper-case keywords (BBC BASIC style). Run boots an Amstrad CPC 6128 on open ROMs only: Open CPC firmware and CrispBASIC CPC, built from R.T. Russell\'s BBCZ80. MODE, VDU, MOVE, DRAW, PLOT, GCOL, SOUND, ENVELOPE and WAIT work as on a BBC Micro (graphics in BBC units: 1280 x 1024 on the whole screen, origin bottom left); SAVE, LOAD and *CAT keep programs in this browser; [ ... ] assembles Z80 code inline; ESC breaks.' :
            RETRO_PROFILES[standalone.id].machine === 'c64' ?
                'Use numbered Commodore BASIC lines. Run boots a C64 on open ROMs (Pascual\'s BASIC and KERNAL, MIT), types the program in and runs it. Click the screen to type; Esc is RUN/STOP.' :
                'Use numbered Locomotive BASIC lines of up to 64 characters. Run boots a CPC 6128 on ROMs you load once in this browser, types the program in and runs it. Click the screen to type.',
            standalone.id === 'compact-c64' ?
                'Zeilennummern (bis 80 Zeichen). Ausführen startet einen Commodore 64 mit offenen ROMs, lädt CrispBASIC Compact, Brickwrights eigenes Clean-Room-BASIC, und führt dein Programm darin aus. Schlüsselwörter in beliebiger Schreibweise. CLS, MODE, INK, BORDER, PEN, PAPER, LOCATE, PLOT, DRAW, MOVE, SOUND, ENV und ENT nehmen CPC-Argumente (PLOT/DRAW auf einer 320x200-Grafik, nach RUN sichtbar bis zu einem Tastendruck); TIME, INKEY$, PEEK und POKE sind verfügbar; RUN/STOP bricht ab.' :
            standalone.id === 'compact-cpc' ?
                'Zeilennummern. Ausführen startet einen Amstrad CPC 6128 nur mit offenen ROMs: Open CPC firmware und CrispBASIC Compact, Brickwrights eigenes Clean-Room-BASIC. CLS, MODE, INK, BORDER, PEN, PAPER, LOCATE, PLOT, DRAW, MOVE, SOUND, ENV und ENT nehmen Locomotive-Argumente (MODE 0, 1, 2); TIME und INKEY$ sind verfügbar; ESC bricht ab.' :
            standalone.id === 'crispbasic-cpc' ?
                'Zeilennummern und großgeschriebene Schlüsselwörter (BBC-BASIC-Stil). Ausführen startet einen Amstrad CPC 6128 nur mit offenen ROMs: Open CPC firmware und CrispBASIC CPC, gebaut aus R.T. Russells BBCZ80. MODE, VDU, MOVE, DRAW, PLOT, GCOL, SOUND, ENVELOPE und WAIT arbeiten wie auf einem BBC Micro (Grafik in BBC-Einheiten: 1280 x 1024 auf dem ganzen Bildschirm, Ursprung unten links); SAVE, LOAD und *CAT speichern Programme in diesem Browser; [ ... ] assembliert Z80-Code direkt im Programm; ESC bricht ab.' :
            RETRO_PROFILES[standalone.id].machine === 'c64' ?
                'Commodore-BASIC mit Zeilennummern. Ausführen startet einen C64 mit offenen ROMs (Pascual\'s BASIC und KERNAL, MIT), tippt das Programm ein und startet es. Klicke auf den Bildschirm zum Tippen; Esc ist RUN/STOP.' :
                'Locomotive-BASIC mit Zeilennummern, höchstens 64 Zeichen pro Zeile. Ausführen startet einen CPC 6128 mit den ROMs, die du einmal in diesem Browser lädst, tippt das Programm ein und startet es. Klicke auf den Bildschirm zum Tippen.'
        ) : basicProfile?.id === 'bbc' ? local(
            'Run starts BBC BASIC on the Z80. Click Direct keys for INPUT and GET. The Electron examples use VDU graphics and a live clock. Choose a learner before Run to continue saved activities.',
            'Ausführen startet BBC BASIC auf dem Z80. Klicke für INPUT und GET auf „Direkte Tasten“. Die Electron-Beispiele nutzen VDU-Grafik und eine laufende Uhr. Wähle vor dem Start eine Person, um Gespeichertes fortzusetzen.'
        ) : standalone?.id === 'cpcbasic' ? local(
            'Use numbered Locomotive BASIC 1.1 source. Run displays CPC graphics here and supports INPUT and LINE INPUT. Audio, files, direct keyboard and joystick access, and Blocks conversion are unavailable in this profile.',
            'Locomotive BASIC 1.1 verwendet Zeilennummern. Ausführen zeigt CPC-Grafik an und unterstützt INPUT und LINE INPUT. Audio, Dateien, direkter Tastatur- und Joystick-Zugriff sowie Blockumwandlung sind hier nicht verfügbar.'
        ) : standalone?.ackTarget ? local(
            'Run compiles the compact integer BASIC program offline and shows its output in Controller. INPUT sees end-of-file.',
            'Ausführen kompiliert das kompakte Ganzzahl-BASIC-Programm offline und zeigt die Ausgabe im Controller. INPUT erreicht sofort das Eingabeende.'
        ) : standalone?.inlineCpu?.machine === 'electron' ? local(
            'Watch &3000, then press F5. The Electron display updates at every stop. Toggle keys before running or continuing. F11 steps the 6502. F10 stops before the next BASIC statement.',
            'Beobachte &3000 und drücke F5. Bei jedem Halt wird das Electron-Bild aktualisiert. Wähle vor dem Start oder Fortsetzen die gedrückten Tasten. F11 führt einen 6502-Befehl aus. F10 hält vor der nächsten BASIC-Anweisung.'
        ) : standalone?.inlineCpu ? local(
            `BBC BASIC with inline ${standalone.inlineCpu.label} code and private RAM. Set a BASIC breakpoint with F9. F11 steps into USR or CALL, F10 returns to BASIC, F5 continues and Shift+F5 stops.`,
            `BBC BASIC mit ${standalone.inlineCpu.label}-Assembler und eigenem RAM. F9 setzt einen BASIC-Haltepunkt. F11 springt in USR oder CALL, F10 zurück zu BASIC. F5 setzt fort, Umschalt+F5 stoppt.`
        ) : standalone?.id === 'crispbasic-sdl' ? local(
            'Choose a Wasm example for offline compiled play. Edits run in the SDL interpreter. Press Start in Controller for keys and sound. Run SDL in app with Arcade controls opens a 4:3 Controller screen and a D-pad. Hosts without isolation show a VDU preview.',
            'Wasm-Beispiele laufen offline als kompilierte Programme. Änderungen laufen im SDL-Interpreter. Start im Controller aktiviert Tastatur und Ton. SDL in der App mit Arcade-Tasten zeigt einen 4:3-Bildschirm und ein Steuerkreuz. Ohne Isolation gibt es eine VDU-Vorschau.'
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
        ) : standalone?.id === 'basic-ii' ? local(
            'Select your Electron OS and BASIC II ROMs together (16 KiB each). They stay in memory until reload. Run the numbered listing and click the screen to type. Export UEF works without ROMs.',
            'Eigene ROMs für Electron OS und BASIC II gemeinsam wählen (je 16 KiB). Sie bleiben bis zum Neuladen im Speicher. Programm starten und zum Tippen auf den Bildschirm klicken. UEF-Export geht auch ohne ROMs.'
        ) : standalone ? notes[standalone.library || standalone.dialect] + ' ' + local(
            'Run BASIC sends your source to the Pico UART console. Block conversion is unavailable for this dialect.',
            'BASIC ausführen sendet den Quelltext an die UART-Konsole des Pico. Für diesen Dialekt ist keine Blockumwandlung verfügbar.'
        ) : {basic: this.L.basicNote, asm: this.L.asmNote, nqc: this.L.nqcNote, c: this.L.cNote}[lang]);
        const note = basicProfile?.id === 'pico-bbcbasic' ? languageNote + ' ' + local(
            'SAVE and LOAD use LittleFS. Files survive reruns and are included when you save the CrispWright project.',
            'SAVE und LOAD verwenden LittleFS. Dateien bleiben bei Neustarts erhalten und werden mit dem CrispWright-Projekt gespeichert.'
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
                    <div data-testid="bw-representation-status">{representationNotice(lang, asmMode, this.props.locale, this.state.codeDocument?.lang)}</div>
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
                    {basicProfile?.media === 'picobb-rp2040' && navigator.serial && picoEdition(this.activeCode()) &&
                        <div>{local('For the Electron workshops, disconnect the plain UART first. In Actions, choose the graphics and audio option, reset when prompted, then click Direct keys. Learner files stay off. Stop closes the serial port.',
                            'Für die Electron-Workshops zuerst die normale UART-Verbindung trennen. Unter Aktionen die Option mit Grafik und Ton wählen, bei Aufforderung zurücksetzen und auf Direkte Tasten klicken. Lerndateien bleiben deaktiviert. Stopp trennt die Verbindung.')}</div>}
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

    resetCode (...args) { return importerAction(this, 'resetCode', args); }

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
        const boardTargets = lang === 'pseudocode' ? [...(this.state.buffers.pseudocode || '')
            .matchAll(/^DEVICE[ \t]+([\w-]+)[ \t]+AS[ \t]+\S/gim)].map(match => makeCodeTargetOf(match[1])) : [];
        const makeCodeBoards = boardTargets.length > 1 && boardTargets.every(Boolean);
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
                    {(microPython || makeCode || makeCodeBoards) && <div data-code-menu-group role="group" aria-label={this.L.actionPrograms}>
                    {microPython ? (
                        <button type="button" onClick={() => this.downloadMicrobitHex()} data-overflow-action style={item}
                            disabled={this.state.busy || !this.state.buffers.micropython.trim() || /^# ===/.test(this.state.buffers.micropython)}
                            title={this.L.microbitNeedFirmware} data-testid="bw-microbit-download-hex">
                            {this.L.downloadHex}
                        </button>
                    ) : null}
                    {(makeCode || makeCodeBoards) && <>
                    <button type="button" onClick={this.openMakeCodeShare} data-overflow-action style={item}
                        title={this.L.mcShareTitle} data-testid="bw-makecode-share">
                        <Icon name="link" />{this.L.mcShare.replace(/^🔗\s*/, '')}
                    </button>
                    {makeCodeBoards || ['microbit', 'calliopemini', 'ev3'].includes(this.currentDevice()) ? (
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
                    {(makeCodeBoards && boardTargets.every(target => this.makeCodeRunOffered(target))) || (((this._makeCodeProject && MAKECODE_RUNNABLE.includes(this._makeCodeProject.target)) ||
                        ['microbit', 'calliopemini'].includes(this.currentDevice())) &&
                        this.makeCodeRunOffered(this._makeCodeProject ? this._makeCodeProject.target :
                            (this.currentDevice() === 'calliopemini' ? 'calliopemini' : 'microbit'))) ? (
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
                    {makeCodeBoards || (this._makeCodeProject && MAKECODE_FIRMWARE[this._makeCodeProject.target]) ||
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
                    {stage && lang === 'pseudocode' && !libraryProgram &&
                    (!this.state.codeDocument || this.state.codeDocument.lang === 'pseudocode') &&
                    this.state.buffers.pseudocode?.trim() && <>
                        <button type="button" onClick={() => this.exportPlayableGame('web', 'pseudocode')}
                            data-overflow-action style={item} title={this.L.gamePseudocodeTitle}
                            disabled={this.state.busy} data-testid="bw-game-export-pseudocode-web">
                            <Icon name="save" />{this.L.gamePseudocodeWeb}</button>
                        <button type="button" onClick={() => this.exportPlayableGame('pygame', 'pseudocode')}
                            data-overflow-action style={item} title={this.L.gamePseudocodeTitle}
                            disabled={this.state.busy} data-testid="bw-game-export-pseudocode-pygame">
                            <Icon name="save" />{this.L.gamePseudocodePython}</button>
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

    closeCodeMatrix = () => {
        this.setState({showMatrix: false, actionsOpen: false}, () => {
            if (this.props.isVisible === false) return;
            const trigger = this.matrixOpener;
            const fallback = document.querySelector('[data-testid="bw-code-actions-trigger"]');
            (trigger?.isConnected && trigger.getClientRects().length ? trigger : fallback)?.focus({preventScroll: true});
        });
    };

    renderMatrixPanel () {
        return <CodeLanguageMatrix
            current={this.activeCodeMachine()}
            environment={this.codeProfileEnvironment()}
            german={pickLocale(this.props.locale) === 'de'}
            heading={this.L.matrixHeading}
            stageLabel={this.L.noChips}
            initialFilters={this.matrixFilters}
            onFilters={filters => { this.matrixFilters = filters; }}
            onClose={this.closeCodeMatrix}
            onExamples={(machine, language) => this.openFullCatalog({machine, language})}
        />;
    }

    render () {
        const standaloneProfile = this.standaloneBasicProfile();
        const inlineCpu = !this.state.libraryProgram && standaloneProfile?.inlineCpu;
        const cpcFrameProfile = this._retroSession?.request?.lang === 'asm' ? 'crispbasic-cpc' : standaloneProfile?.id;
        const cpcFrame = (cpcFrameProfile === 'cpcbasic' || isRetroProfile(cpcFrameProfile)) && this.state.cpcFrame;
        const basicOnScreen = this.state.lang === 'basic' && Boolean(this.state.basicOnScreen);
        const showBasicVdu = this.state.lang === 'basic' && this.state.basicIsBbc && !this.state.basicOnScreen &&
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
        const basicRunDisabled = Boolean(this.state.codeDocument?.generationOptions?.exampleId &&
            this.state.codeDocument.generationOptions.exampleId !== this.state.basicEdition?.key) ||
            (basicRunProfile?.id === 'basic-ii' && !this._electronRoms) ||
            (openSeBasic && !openSeBasicReady) || compilerActionDisabled || this.state.basicResetting ||
            this.state.basicGenerationFailed || this.basicGenerationPlaceholder(
                basicRunProfile?.inlineCpu ? this.activeCode() : this.state.buffers.basic);
        const basicSourceTarget = basicRunProfile?.sourceTarget;
        const basicSourceLabel = crispBasicSourceTargets.find(target => basicSourceTarget ?
            target.id === basicSourceTarget : basicRunProfile?.compiled && target.devices.includes(codeDevice)
        )?.label ?? null;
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
                <span aria-hidden="true" style={{...actionBtn, boxSizing: 'border-box', width: 26,
                    textAlign: 'center', borderRadius: '0 6px 6px 0', paddingInline: 0}}>▾</span>
                <select title={label} aria-label={label} data-testid={`${id}-options`} value={choice.id}
                    onChange={event => this.setCodeActionPreference(stateKey, event.target.value)}
                    style={{position: 'absolute', insetBlock: 0, insetInlineEnd: 0, width: 26, opacity: 0, cursor: 'pointer'}}>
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
        const sdlRoutes = basicRunProfile?.id === CRISPBASIC_SDL_ARCADE_ROUTE.editorProfile ?
            codeLanguageRoutes('basic', codeDevice, profileEnvironment).filter(route => route.available) : [];
        const sdlActionAvailable = id => sdlRoutes.some(route => route.id === id);
        const sdlArcadeRoute = sdlRoutes.find(route => route.id === CRISPBASIC_SDL_ARCADE_ROUTE.id);
        const pybadgeRoutes = basicRunProfile?.id === PYBADGE_BASIC_PROFILE ?
            codeLanguageRoutes('basic', codeDevice, profileEnvironment).filter(route => route.available &&
                route.editorProfile === PYBADGE_BASIC_PROFILE) : [];
        const pybadgeSerialRoute = pybadgeRoutes.find(route => route.runAction === PYBADGE_BASIC_RUN_ACTION);
        const pybadgeTftRoute = pybadgeRoutes.find(route => route.runAction === PYBADGE_TFT_RUN_ACTION);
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
                        {fromBlocks && <button onClick={this.fromBlocks} disabled={this.state.busy || (this.state.lang === 'basic' && Boolean(this.standaloneBasicProfile()))}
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
                                data-testid="bw-pico-basic-hardware-send" disabled={this.state.busy || this.state.running || !this.activeCode().trim()}
                                onClick={() => {
                                    this.setState({actionsOpen: false});
                                    this.sendPicoBasicToHardware(picoBasicHardware);
                                }}>
                                {this.picoBasicHardwareText('send')}
                            </button>}
                            {navigator.serial && picoBasicHardware.media === 'picobb-rp2040' && picoEdition(this.activeCode()) &&
                                <button type="button" data-testid="bw-pico-basic-companion"
                                    disabled={this.state.busy || this.state.running || this.state.picoBasicConnected || basicRunDisabled}
                                    title={this.picoBasicHardwareText('live')}
                                    onClick={() => this.runPicoCompanion(picoBasicHardware)}>
                                    {this.picoBasicHardwareText('companion')}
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
                        {hasCProfile(LLVM_ROUTE_ID) ? (
                                <span style={{display: 'inline-flex', alignItems: 'center', gap: 8}}>
                                    <button data-code-action="run" type="button" onClick={() => this.runCWithLlvm(DEFAULT_LLVM_PROFILE)}
                                        disabled={this.state.busy || this.state.running || Boolean(this._llvmRequest) ||
                                            !this.activeCode().trim()}
                                        data-testid={menu ? 'bw-run-c-llvm-menu' : 'bw-run-c-llvm'}
                                        title={german ? 'Mit Clang zu WebAssembly übersetzen und main() ausführen' :
                                            'Compile with Clang to WebAssembly and call main()'}
                                        style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}>
                                        ▶ {german ? 'Clang · WebAssembly' : 'Clang · WebAssembly'}
                                    </button>
                                    {this.state.llvmPackMismatch ? (
                                        <button type="button" data-testid={menu ? 'bw-llvm-adopt-pack-menu' : 'bw-llvm-adopt-pack'}
                                            onClick={() => this.adoptCurrentLlvmPack()} style={actionBtn}>
                                            {german ? `CrispLLVM ${llvmPackRecord()?.version} verwenden` : `Use CrispLLVM ${llvmPackRecord()?.version}`}
                                        </button>
                                    ) : null}
                                    {remoteToolchainsAllowed() && this.state.llvmPackState && !this.state.llvmPackState.complete ? (
                                        <button data-code-action="download" type="button" onClick={() => this.installLlvmPackNow()}
                                            disabled={Boolean(this.state.llvmInstalling)}
                                            data-testid={menu ? 'bw-install-llvm-pack-menu' : 'bw-install-llvm-pack'}
                                            style={actionBtn}>
                                            {this.state.llvmInstalling ? (german ? 'Clang-Paket wird geladen…' : 'Downloading Clang pack…') :
                                                (german ? 'Clang-Paket installieren' : 'Install Clang pack')}
                                        </button>
                                    ) : null}
                                </span>
                            ) : null}
                        {hasCProfile('llvm-mos') ? (
                            <span style={{display: 'inline-flex', alignItems: 'center', gap: 8}}>
                                <button data-code-action="run" type="button" onClick={() => this.runCOnEaterWithLlvm()}
                                    disabled={this.state.busy || this.state.running || !this.activeCode().trim()}
                                    data-testid={menu ? 'bw-run-c-llvm-mos-menu' : 'bw-run-c-llvm-mos'}
                                    title={german ? 'Für den Eater W65C02 übersetzen und starten' : 'Compile and run on the Eater W65C02'}
                                    style={actionBtn}>▶ LLVM-MOS · Eater W65C02</button>
                                {remoteToolchainsAllowed() && this.state.mosPackInstalled === false &&
                                    <button data-code-action="download" type="button" disabled={Boolean(this.state.llvmInstalling)}
                                        onClick={() => this.installLlvmPackNow(mosPackRecord())}
                                        data-testid={menu ? 'bw-install-llvm-mos-menu' : 'bw-install-llvm-mos'}
                                        style={actionBtn}>{german ? 'LLVM-MOS installieren' : 'Install LLVM-MOS'}</button>}
                            </span>
                        ) : null}
                        {hasCProfile('llvm-stm32') ? (
                                <button data-code-action="run" type="button" onClick={() => this.runCOnStm32WithLlvm()}
                                    disabled={this.state.busy || this.state.running || !this.activeCode().trim()}
                                    data-testid={menu ? 'bw-run-c-llvm-stm32-menu' : 'bw-run-c-llvm-stm32'}
                                    title={german ? 'Mit Clang für den STM32F103 übersetzen und im LabWired-Simulator starten (Serial = USART1)' :
                                        'Compile with Clang for the STM32F103 and run it on the LabWired simulator (Serial = USART1)'}
                                    style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}>
                                    ▶ {german ? 'Clang · STM32F103' : 'Clang · STM32F103'}
                                </button>
                            ) : null}
                        {hasCProfile('llvm-wasi') ? (
                                <button data-code-action="run" type="button" onClick={() => this.runCWithLlvm('wasm32-wasi-console')}
                                    disabled={this.state.busy || this.state.running || Boolean(this._llvmRequest) || !this.activeCode().trim()}
                                    data-testid={menu ? 'bw-run-c-llvm-wasi-menu' : 'bw-run-c-llvm-wasi'}
                                    title={german ? 'Mit Clang übersetzen und als Konsolenprogramm ausführen (printf, malloc …)' :
                                        'Compile with Clang and run as a console program (printf, malloc, …)'}
                                    style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}>
                                    ▶ {german ? 'Clang · C-Konsole' : 'Clang · C console'}
                                </button>
                            ) : null}
                        {hasCProfile('llvm-cxx') ? (
                                <button data-code-action="run" type="button" onClick={() => this.runCWithLlvm('wasm32-wasi-cxx')}
                                    disabled={this.state.busy || this.state.running || Boolean(this._llvmRequest) || !this.activeCode().trim()}
                                    data-code-action-selectable-while-disabled
                                    data-testid={menu ? 'bw-run-c-llvm-cxx-menu' : 'bw-run-c-llvm-cxx'}
                                    style={actionBtn}>
                                    ▶ {german ? 'Clang · C++20 (WASI, ohne Standardbibliothek)' : 'Clang · C++20 (WASI, lite)'}
                                </button>
                            ) : null}
                        {hasCProfile('llvm-libcxx') ? (
                                <button data-code-action="run" type="button" onClick={() => this.runCWithLlvm('wasm32-wasi-libcxx')}
                                    disabled={this.state.busy || this.state.running || Boolean(this._llvmRequest) || !this.activeCode().trim()}
                                    data-code-action-selectable-while-disabled
                                    data-testid={menu ? 'bw-run-c-llvm-libcxx-menu' : 'bw-run-c-llvm-libcxx'}
                                    style={actionBtn}>
                                    ▶ {LLVM_PROFILES['wasm32-wasi-libcxx'].label}
                                </button>
                            ) : null}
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
                                    <button data-code-action="run" data-code-explicit-run
                                        data-testid="bw-debug-c-riscv" disabled={this.state.busy || !this.activeCode().trim()}
                                        onClick={() => this.runCOnRiscv(undefined, undefined, {startPaused: true})}>
                                        {german ? 'RISC-V debuggen (am Einstieg anhalten)' : 'Debug on RISC-V (pause at entry)'}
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
                        {/* The first AVR action is also the default Examples filter.
                            Preserve Arduino sketches until the user chooses Clang. */}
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
                        {hasCProfile('llvm-avr') ? (
                                <button data-code-action="run" type="button" onClick={() => this.runSketchOnAvr('llvm')}
                                    disabled={this.state.busy || this.state.running || !this.activeCode().trim()}
                                    data-testid={menu ? 'bw-run-c-llvm-avr-menu' : 'bw-run-c-llvm-avr'}
                                    title={german ? 'Mit Clang (CrispLLVM) für den ATmega328P übersetzen und starten' :
                                        'Compile with Clang (CrispLLVM) for the ATmega328P and run'}
                                    style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}>
                                    ▶ Clang · ATmega328P
                                </button>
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
                            this._basicCompileRequest?.runOnBoard || this._llvmRequest ||
                            (this.state.lang === 'c' && this._codeBuild?.stopOnCodeStop) ? (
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
                        {basicRunProfile && !basicRunProfile.compiled &&
                            (!basicRunProfile.guestLibrary || remoteMachineImagesAllowed()) ? (
                            <button data-code-action="run" onClick={() => this.runBasic()} disabled={basicRunDisabled}
                                style={{...actionBtn, background: 'linear-gradient(135deg,#37b24d,#2f9e44)'}}
                                data-testid={menu ? "bw-basic-run-menu" : "bw-basic-run"}>
                                {basicRunProfile.id === 'crispbasic-sdl' && this.compiledElectronActive() ?
                                    (german ? '▶ Wasm ausführen' : '▶ Run Wasm') :
                                    picoBasicMachine ? `▶ ${german ? 'Ausführen auf' : 'Run on'} ${machineLabel}` :
                                    guestBasic ? `▶ ${this.state.libraryProgram.title}` :
                                    basicRunProfile.ackTarget ? `▶ ${this.basicProfileLabel(basicRunProfile.id)}` :
                                        basicRunProfile.circuitHost ? (german ? '▶ In der Schaltung ausführen' : '▶ Run in Circuit') :
                                        (basicRunProfile.id === 'cpcbasic' || isRetroProfile(basicRunProfile.id)) ? (german ? '▶ Im Simulator ausführen' : '▶ Run in simulator') :
                                        basicInBrowser ? (german ? '▶ BASIC in der App ausführen' : '▶ Run BASIC in app') :
                                            this.L.runBasic}
                            </button>
                        ) : null}
                        {sdlArcadeRoute && !this.compiledElectronActive() &&
                            <button type="button" data-code-action="run" data-testid={menu ?
                                sdlArcadeRoute.runAction + '-menu' : sdlArcadeRoute.runAction}
                                onClick={() => this.runCrispBasicSdl(this.activeCode(), {arcade: true})}
                                disabled={basicRunDisabled} style={actionBtn}>
                                {german ? 'SDL in der App mit Arcade-Tasten' : sdlArcadeRoute.label}
                            </button>}
                        {this.state.lang === 'pseudocode' && !codeDevice && this.activeCode().trim() &&
                            <button type="button" data-code-action="download" data-testid="bw-export-sdl-pen"
                                style={actionBtn} onClick={() => this.exportCrispBasicSdl(true)}>
                                {german ? 'SDL-Stiftzeichnung (HTML)' : 'SDL pen drawing (HTML)'}
                            </button>}
                        {sdlRoutes.length > 0 && this.activeCode().trim() &&
                            <React.Fragment>
                                {CRISPBASIC_WASM_RUNS.filter(route => sdlActionAvailable(route.id)).map(route => (
                                    <button key={route.id} type="button" data-code-action="run" data-code-explicit-run
                                        data-testid={route.id} style={actionBtn} disabled={this.state.busy || this.state.running}
                                        onClick={() => this.buildEditorCrispBasicWasm(route.target, false, {arcade: route.arcade})}>
                                        {german ? route.german : route.label}
                                    </button>
                                ))}
                                {CRISPBASIC_WASM_EXPORTS.filter(route => sdlActionAvailable(route.id)).map(route => (
                                    <button key={route.id} type="button" data-code-action="download"
                                        data-testid={route.id} style={actionBtn} disabled={this.state.busy || this.state.running}
                                        onClick={() => this.buildEditorCrispBasicWasm(route.target, true)}>
                                        {route.label}
                                    </button>
                                ))}
                            </React.Fragment>}
                        {basicRunProfile?.id === 'crispbasic-sdl' && this.activeCode().trim() &&
                            <button type="button" data-code-action="download" data-testid="bw-crispbasic-sdl-export"
                                style={actionBtn} onClick={() => this.exportCrispBasicSdl()}>
                                {german ? 'Eigenständiges SDL-HTML' : 'Standalone SDL HTML'}
                            </button>}
                        {this._codeBuild?.stopOnCodeStop && this.state.busy &&
                            <button type="button" data-code-action="stop" data-testid="bw-basic-stop-pybadge"
                                style={actionBtn} onClick={() => this.stopCodeRun()}>■ {this.L.stop}</button>}
                        {pybadgeSerialRoute &&
                            <button type="button" data-code-action="run" data-testid={PYBADGE_BASIC_RUN_ACTION}
                                style={actionBtn} disabled={basicRunDisabled} onClick={() => this.runPybadgeBasic()}>
                                {german ? '▶ PyBadge · Seriell' : '▶ PyBadge · Serial'}
                            </button>}
                        {pybadgeTftRoute &&
                            <button type="button" data-code-action="run" data-testid={PYBADGE_TFT_RUN_ACTION}
                                style={actionBtn} disabled={basicRunDisabled} onClick={() => this.runPybadgeBasic({tft: true})}>
                                {german ? '▶ PyBadge · TFT und seriell' : '▶ ' + pybadgeTftRoute.label}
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
                                style={actionBtn} disabled={basicRunDisabled} onClick={() => this.runMicrobitBasic()}>
                                {german ? '▶ CrispBASIC auf micro:bit V2 ausführen' : '▶ Run CrispBASIC on micro:bit V2'}
                            </button>}
                        {basicRunProfile?.id === MICROBIT_BASIC_SOURCE_PROFILE && microbitTftRunAvailable(codeDevice) &&
                            <button type="button" data-code-action="run"
                                data-testid={menu ? `${MICROBIT_TFT_RUN_ACTION}-menu` : MICROBIT_TFT_RUN_ACTION}
                                style={actionBtn} disabled={basicRunDisabled} onClick={() => this.runMicrobitBasic({tft: true})}>
                                {german ? '▶ micro:bit V2 · Externes TFT und seriell' : '▶ micro:bit V2 · External TFT and serial'}
                            </button>}
                        {basicRunProfile?.id === MICROBIT_BASIC_SOURCE_PROFILE && microbitTftWiredRunAvailable(codeDevice) &&
                            this.activeMicrobitTftCircuit() &&
                            <button type="button" data-code-action="run"
                                data-testid={menu ? `${MICROBIT_TFT_WIRED_RUN_ACTION}-menu` : MICROBIT_TFT_WIRED_RUN_ACTION}
                                style={actionBtn} disabled={basicRunDisabled} onClick={() => this.runMicrobitBasic({tft: 'wired'})}>
                                {german ? '▶ micro:bit V2 · TFT-Schaltung ausführen' : '▶ micro:bit V2 · Run wired TFT circuit'}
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
                        {compiledBoardBasicCanRun(basicRunProfile?.id, codeDevice) &&
                            <button type="button" data-code-action="run"
                                style={actionBtn} disabled={compilerActionDisabled} data-testid={COMPILED_BOARD_BASIC_RUN_ACTION}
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
                                onClick={() => this.compileCrispBasic({download: Boolean(basicSourceLabel)})}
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
                        {menu && this.state.lang === 'basic' && (this.selectedBasicProfile()?.compiled ||
                            this.usesCrispBasicInterpreter()) && this.activeCode().trim() && (
                            <button type="button" onClick={() => this.exportCrispBasicFirmware()}
                                disabled={compilerActionDisabled || this.state.basicGenerationFailed ||
                                    this.basicGenerationPlaceholder(this.activeCode())}
                                style={actionBtn} data-testid="bw-basic-export-circuit-firmware">
                                {german ? 'CrispLib-Firmwareprojekt exportieren…' : 'Export CrispLib firmware project…'}
                            </button>
                        )}
                        {menu && this.state.lang === 'basic' && (this.selectedBasicProfile()?.compiled ||
                            this.usesCrispBasicInterpreter()) && this.activeCode().trim() && (
                            <button type="button" style={actionBtn} data-testid="bw-basic-load-circuit-firmware"
                                data-overflow-action disabled={compilerActionDisabled}
                                onClick={() => this.openCrispBasicFirmwarePicker()}>
                                {german ? 'Neu gebaute CrispLib-Firmware laden…' : 'Load rebuilt CrispLib firmware…'}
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
                        <button type="button" onClick={event => {
                            if (this.state.showMatrix) this.closeCodeMatrix();
                            else {
                                this.matrixOpener = event.currentTarget;
                                this.setState({showMatrix: true, actionsOpen: false});
                            }
                        }} aria-controls="bw-language-matrix" aria-expanded={this.state.showMatrix}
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
            !libraryBuildCanCancel && !this._libraryProgramRun && !this._basicCompileRequest && !this._sqliteRequest;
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
                disabled={this.state.busy || (this.state.lang === 'basic' && Boolean(this.standaloneBasicProfile()))}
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
                    action: () => codeDevice === 'z80' ? this.runCOnZ80() :
                        codeDevice === 'riscv32' ? this.runPseudocodeOnRiscv() : this.runDirectC({pseudocode: true}),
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
            // Every device the circuit simulator models keeps its simulator run,
            // first, whatever hardware actions (Deploy to Pico, SPIKE USB…) sit
            // beside it. Hardware is an extra, never a replacement: offering the
            // simulator only when nothing else was listed left a Pico program
            // with "Deploy to Pico" as its one way to run.
            const simulated = primary.run.some(option =>
                option.id === nativeProfile?.id || option.id === 'microbit-pseudocode');
            if (this.activeRobotLabCodeExample()) {
                primary.run.unshift({...stage, id: 'robot-lab-pseudocode',
                    label: german ? 'In Roboter ausführen' : 'Run in Robots'});
            } else if (!codeDevice) primary.run.unshift(stage);
            else if (!simulated && codeLanguageRoutes('pseudocode', codeDevice, profileEnvironment)
                .some(route => route.id === 'blocks-circuit' && route.available !== false)) {
                primary.run.unshift({...stage, label: primary.run.length ?
                    (german ? 'Im Simulator ausführen' : 'Run in simulator') : this.L.run});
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
        const nativeRiscv = codeDevice === 'riscv32' ?
            (this.state.lang === 'c' ? 'bw-run-c-riscv' : `bw-${this.state.lang}-run-riscv`) : null;
        const defaultC = !codeDevice && this.state.lang === 'c' && !this.state.libraryProgram &&
            !/^\/\* @bw-program\b/m.test(this.activeCode()) ? 'bw-ack-in-app-cpm-run' : null;
        // A circuit may coexist with a board-specific BASIC editor. Keep the
        // profile's Run action ahead of optional explicit Circuit actions.
        const defaultBoardBasic = codeDevice && basicRunProfile && codeLanguageRoutes('basic', codeDevice, profileEnvironment)
            .find(route => route.editorProfile === basicRunProfile.id && route.available !== false)?.runAction;
        const defaultRun = [defaultBoardBasic, defaultC, nativeRiscv, 'bw-basic-run', 'bw-run-8086', 'bw-code-run', 'bw-library-code-run']
            .find(id => primary.run.some(option => option.id === id));
        if (defaultRun) primary.run.sort((left, right) => Number(right.id === defaultRun) - Number(left.id === defaultRun));
        const runChoiceKey = 'run:' + (machine || this.state.lang) + ':' + (codeDevice || '');
        const downloadKey = 'download:' + (machine || this.state.lang) + ':' + (codeDevice || '');
        const downloadOptions = primary.download.map(option => ({...option, testId: undefined,
            id: is8086Pseudocode && /^bw-export-8086-(com|img)$/.test(option.id) ? option.id.split('-').at(-1) : option.id}));
        // Exports that build a separate artifact (SDL pages, Wasm builds) follow
        // the ordinary save: the split button's default must keep saving source.
        const secondaryDownload = option => /^bw-(export-sdl-pen|crispbasic-sdl-export|crispbasic-build-)/.test(option.id);
        downloadOptions.sort((left, right) => Number(secondaryDownload(left)) - Number(secondaryDownload(right)));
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
                isAckSourceLanguage(language) ||
                // Any other language gets the bar only when there is something
                // to choose: a lone "Run" is no profile. Pseudocode has none.
                (language !== 'basic' && language !== 'pseudocode' && primary.run.length > 0 &&
                    genericProfiles.length + machineProfiles.length > 1)) ?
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
                {!menuOnlyProfile && <button type="button" onClick={() => this.setState({[collapseKey]: !menu})}
                    aria-label={german ? `${profileName}-Optionen ${menu ? 'einblenden' : 'ausblenden'}` :
                        `${menu ? 'Show' : 'Hide'} ${profileName} options row`}>
                    {menu ? (german ? 'Optionsleiste einblenden' : 'Show options row') : '×'}
                </button>}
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
        const showEdition = !this.academyOwnsDocument() && this.state.basicEdition &&
            this.state.basicEdition.key === this.state.codeDocument?.generationOptions?.exampleId;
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
                                    (german ? 'CrispBASIC · Schaltungs-Host' : 'CrispBASIC · Circuit host') :
                                        this.basicProfileLabel(profile.id, profile.device)}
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
                {showEdition && basicProfile?.id === 'crispbasic-cpc' && this.state.basicEdition.cpc &&
                    <label title={german ? 'Für Ton und normale Spielzeit ausschalten' :
                        'Turn off for sound and normal game timing'}>
                        <input type="checkbox" data-testid="bw-cpc-fast" checked={Boolean(this.state.cpcFast)}
                            onChange={event => this.setState({cpcFast: event.target.checked})} />
                        {german ? '10× · stumm' : '10× · muted'}
                    </label>}
                {basicProfile?.id === 'basic-ii' && <>
                    <input hidden multiple type="file" data-testid="bw-electron-rom-files"
                        ref={node => { this._electronRomInput = node; }}
                        onChange={event => this.readElectronMedia(event.target)} />
                    {this._electronRoms ?
                        <button type="button" data-testid="bw-electron-forget" disabled={this.state.running}
                            onClick={() => {
                                this._electronPicker = this._electronRoms = this._electronPicture = null;
                                this.setState({electronMediaError: '', electronFast: false, status: ''});
                            }}>{german ? 'ROMs entfernen' : 'Forget ROMs'}</button> :
                        <button type="button" data-testid="bw-electron-roms" disabled={this.state.running}
                            title={german ? 'Beide ROMs auswählen. Sie bleiben lokal bis zum Neuladen.' :
                                'Select both files together. They stay local until reload.'}
                            onClick={() => this._electronRomInput.click()}>
                            {german ? 'OS + BASIC II laden…' : 'Load OS + BASIC II…'}
                        </button>}
                    {this._electronRoms && <label title={german ? 'Schneller rechnen, auch bei Spielen mit Zeitlimit' :
                        'Speed up redraws and timed activities'}>
                        <input type="checkbox" data-testid="bw-electron-fast" checked={Boolean(this.state.electronFast)}
                            onChange={event => this.setState({electronFast: event.target.checked})} />
                        {german ? 'Schnell' : 'Fast'}
                    </label>}
                    {showEdition && ['project', 'project6502'].includes(this.state.basicEdition.tape?.kind) && <>
                        <input hidden type="file" accept=".uef,.gz" data-testid="bw-electron-data-file"
                            ref={node => { this._electronDataInput = node; }}
                            onChange={event => this.readElectronMedia(event.target, true)} />
                        <button type="button" disabled={this.state.running} data-testid="bw-electron-mount"
                            onClick={() => this._electronDataInput.click()}>
                            {this._electronTape?.owner === this.state.basicEdition ?
                                (german ? 'Daten wechseln…' : 'Change data…') : (german ? 'Daten laden…' : 'Mount data…')}
                        </button>
                        {this._electronTape?.owner === this.state.basicEdition && this._electronTape.label &&
                            <button type="button" onClick={() => this.downloadElectronData()} data-testid="bw-electron-data">
                                {this._electronTape.label}.uef ↓
                            </button>}
                    </>}
                    {this.state.electronMediaError && <span role="alert">{this.state.electronMediaError}</span>}
                </>}
                {showEdition && basicProfile?.id === 'basic-ii' && this.state.basicEdition.tape &&
                    <button type="button" data-testid="bw-basic-export-uef" disabled={this.state.running || this.state.busy}
                        title={german ? 'Für externen Electron-Emulator mit eigenen ROMs' : 'For an external Electron emulator with your own ROMs'}
                        onClick={() => this.exportExampleTape()}>
                        {german ? 'UEF exportieren' : 'Export UEF'}
                    </button>}
                {showEdition && basicProfile?.media === 'picobb-rp2040' && picoEdition(this.activeCode()) &&
                    <span data-testid="bw-electron-pico">
                        {german ? 'PicoBB · Grafik und Ton · Direkte Tasten anklicken' :
                            'PicoBB · Graphics and audio · Click Direct keys'}
                    </span>}
                {showEdition && basicProfile?.id === 'crispbasic-sdl' && this._starterWasm &&
                    this._starterWasm.filename === this.state.basicFilename &&
                    <span data-testid="bw-electron-execution">
                        {this.compiledElectronActive() ? (german ? 'Wasm · offline' : 'Offline Wasm') :
                            (german ? 'Bearbeitet · SDL-Interpreter' : 'Edited · SDL interpreter')}
                    </span>}
                {showEdition && this._starterLesson && this._starterLesson.filename === this.state.basicFilename &&
                        basicProfile?.id === this._starterLesson.profile &&
                        (this.electronLessonActive() ? <>
                            <select data-testid="bw-electron-learner" aria-label={this.L.basicLearner}
                                value={this.state.basicLearner} title={this.L.basicProgressHere}
                                disabled={this.state.running || this.state.busy || this.state.basicResetting}
                                onChange={event => this.selectElectronLearner(event.target.value)}>
                                {[1, 2, 3].map(n => <option key={n} value={n}>{this.L.basicLearner} {n}</option>)}
                            </select>
                            <span data-testid="bw-electron-results" title={this.L.basicProgressHere}>
                                {this.electronProgress()}
                                {(this._starterLesson.compiled || this._starterLesson.pico) &&
                                    (german ? ' · Mit Q speichern' : ' · Q to save')}
                                {!(this._starterLesson.shared ? this._z80Book : this._starterBook).persistent &&
                                    ' · ' + this.L.basicProgressTemporary}
                            </span>
                            {this._starterLesson.shared && ['intro', 'greeter'].includes(this._starterLesson.id) &&
                                <label data-basic-toggle title={this.L.basicVisitors}>
                                    <input type="checkbox" data-testid="bw-electron-visitors"
                                        checked={Boolean(this.state.basicRememberVisitors)}
                                        disabled={this.state.running || this.state.busy || this.state.basicResetting}
                                        onChange={e => this.setState({basicRememberVisitors: e.target.checked})} />
                                    <span data-basic-option-label>{this.L.basicVisitors}</span>
                                </label>}
                            {this._starterLesson.shared && !this.state.running && !this.state.busy && !this.state.basicResetting &&
                                <ElectronFiles key={this.state.basicFilename + this.state.basicLearner}
                                    german={german} labels={this.L} slot={this.state.basicLearner}
                                    lesson={this._starterLesson} book={this._z80Book}
                                    onImport={() => this.selectElectronLearner(this.state.basicLearner)} />}
                            {this.state.basicResults && <button type="button" data-testid="bw-electron-clear"
                                disabled={this.state.running || this.state.busy || this.state.basicResetting}
                                onClick={() => this.selectElectronLearner(this.state.basicLearner, true)}>
                                {this._starterLesson.shared ? this.L.basicClearWork : this.L.basicClearScores}
                            </button>}
                        </> : <span data-testid="bw-electron-paused">{this.L.basicProgressPaused}</span>)}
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
                {(!singleRuntimeProfile || menu) && <label>{ackBasicActive ? (german ? 'Ziel' : 'Target') : this.L.profile}{' '}
                    <select data-testid={`bw-${language}-profile`} value={choice?.id || ''}
                        disabled={(this.state.busy && !libraryBuildCanCancel) || this.state.running || (!choice && !machineProfiles.length)}
                        onChange={event => selectRuntimeProfile(event.target.value, selected => this.setCodeActionPreference(key, selected))}>
                        {pascalRefusal && !genericProfiles.some(item => item.id === choice?.id) &&
                            <option value={choice?.id || ''}>{choice?.label || pascalRefusal}</option>}
                        {!choice && <option value="">{german ? 'Kein Compiler für diese Maschine' : 'No compiler for this machine'}</option>}
                        {renderRuntimeProfileChoices(genericProfiles.filter(profile => !profile.explicit))}
                    </select>
                </label>}
                {language === 'c' && !codeDevice && hasCProfile('llvm-cxx') &&
                    [LLVM_PROFILES['wasm32-wasi-cxx'].action, LLVM_PROFILES['wasm32-wasi-libcxx'].action].includes(choice?.id) &&
                    <small data-testid="bw-cxx-limits">{choice.id === LLVM_PROFILES['wasm32-wasi-libcxx'].action ?
                        (german ? 'libc++ mit vector, string und algorithm' : 'libc++ with vector, string and algorithm') :
                        (german ? 'Ohne C++-Standardbibliothek' : 'No C++ standard library')}
                        {german ? ' · printf · keine Ausnahmen, RTTI oder Threads' : ' · printf · no exceptions, RTTI or threads'}
                    </small>}
                {language === 'c' && codeDevice === 'riscv32' && <label title={this.L.runCRiscvRouteTitle}>
                    Compiler{' '}
                    <select value={this.state.riscvCRoute}
                        data-testid={menu ? "bw-riscv-c-route-menu" : "bw-riscv-c-route"}
                        onChange={e => this.setState({riscvCRoute: e.target.value})} disabled={this.state.busy}>
                        <option value="browser">{this.L.runCRiscvRouteBrowser}</option>
                        <option value="server" disabled={!RISCV_CC_ENDPOINT || !remoteToolchainsAllowed()}>
                            {this.L.runCRiscvRouteServer}
                        </option>
                        {llvmRv32Available() ? <option value="llvm">
                            {german ? 'Clang (CrispLLVM-Paket, im Browser)' : 'Clang (CrispLLVM pack, in the browser)'}
                        </option> : null}
                    </select>
                </label>}
            </>;
        })();
        const singlePythonProfile = profileKind === 'python' && pythonProfiles.length < 2;
        const singleRuntimeProfile = profileKind === language && !hasBasicOptions && !hasAsmOptions &&
            !['javascript', 'logo', 'sql', 'pascal', 'python', 'micropython'].includes(language) &&
            genericProfiles.filter(profile => !profile.explicit).length < 2;
        const hasCompilerChoice = language === 'c' && codeDevice === 'riscv32';
        const menuOnlyProfile = (singlePythonProfile && !showDriverOptions) ||
            (singleRuntimeProfile && !hasCompilerChoice);
        const profileInMenu = menuOnlyProfile || Boolean(this.state[collapseKey]);
        const profileOptions = profileKind && renderProfileOptions(profileInMenu,
            hasBasicOptions ? renderBasicOptions() : hasAsmOptions ? renderAsmOptions(profileInMenu) :
                profileKind === 'python' ? renderPythonOptions() :
                    profileKind === 'sql' ? renderSqlProfile() : profileKind === 'logo' ? renderLogoProfile() :
                        renderRuntimeOptions(profileInMenu));
        const hasProfileMenuChoice = !menuOnlyProfile ||
            (singlePythonProfile ? otherPythonProfiles.length > 0 : machineProfiles.length > 0);
        const profileOptionsInMenu = profileKind && profileInMenu && hasProfileMenuChoice ? {
            label: german ? `${profileName}-Optionen` : `${profileName} options`,
            content: profileOptions
        } : null;
        const editorReadOnly = !TWO_WAY.has(this.state.lang) && !EDITABLE_ONE_WAY(this.state.lang, this.state.asmMode, this.state.codeDocument?.lang) || academyReadOnly;
        const service = this.codeLanguageServiceContext();
        const codeTools = <>
            {service.runtime === 'crispllvm' && !editorReadOnly && (
                <button type="button" data-testid="bw-llvm-check" style={actionBtn}
                    disabled={this.state.busy || this.state.running || !this.activeCode().trim()}
                    onClick={() => this.runCWithLlvm(service.profile, true)}
                    title={german ? 'Mit Clang prüfen, ohne das Programm zu starten' : 'Check with Clang without running the program'}>
                    {german ? 'Syntax prüfen' : 'Check syntax'}
                </button>
            )}
            {this.renderCodeIdeEditTools(editorReadOnly, this.state.codeBarTier === 0)}
            {this.renderCodeInfo(machine)}
        </>;
        const scrollTools = this.state.codeBarTier === 3;
        const actionMenu = this.renderActionMenu(csel, () => controls, renderLanguages, machine, renderDeviceSelect, profileOptionsInMenu, {
            editorReadOnly: this.state.codeBarTier > 0 ? editorReadOnly : null,
            downloads: this.state.codeBarTier > 1 ? downloadOptions : null
        });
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
        const codeProblems = this.visibleCodeProblems();
        const onEditorChange = text => this.setActiveCode(language === 'pascal' ?
            applyPascalEditorText(authoredText, text) : text);
        const compactTools = <div data-code-max-tools>
            {renderLanguages(false, true)}
            {toolbarActions}
            {renderCodeExamplePicker(true)}
            {codeTools}
            {actionMenu}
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
                <input type="file" hidden accept=".json,application/json"
                    ref={input => { this.crisplibFirmwareInput = input; }}
                    onCancel={() => { this._crisplibFirmwarePicker = null; }}
                    onChange={event => this.loadCrispBasicFirmwareResult(event)} />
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
                    @container bw-code-toolbar (max-width: 830px) {
                        [data-testid="bw-device-picker-trigger"], [data-testid="bw-device-select"] {max-width: 150px !important}
                        [data-testid="bw-lang-row"] [data-bw-scroll-row],
                        [data-testid="bw-lang-row"] [data-bw-scroll-row-end] {gap: 3px !important}
                    }
                    @container bw-code-toolbar (max-width: 540px) {
                        /* Bound the pinned group while ResizeObserver moves controls after a resize. */
                        [data-testid="bw-lang-row"] [data-bw-scroll-row-end] {
                            max-width: calc(100% - 6px);
                            overflow-x: auto;
                        }
                        [data-testid="bw-device-picker-trigger"], [data-testid="bw-device-select"] {max-width: 92px !important}
                    }
                `}</style>
                {usesMacDevicePicker && this.renderMacDevicePicker(selectedMachine || codeDevice || '', picoBasicMachine)}
                {compactCode ? (compactToolsSlot ? createPortal(compactTools, compactToolsSlot) : compactTools) :
                    <ScrollRow testId="bw-lang-row" label={this.L.toolbarLabel} mouseScroll
                        style={{marginBottom: -1, container: 'bw-code-toolbar / inline-size'}} scrollerStyle={{paddingBottom: 1, userSelect: 'none', scrollbarWidth: 'auto'}}
                        trailing={<>{!scrollTools && toolbarActions}{!scrollTools && codeTools}{actionMenu}{maximizeButton}</>}>
                        {scrollTools && toolbarActions}
                        {renderDeviceSelect(false)}
                        {renderCodeExamplePicker(this.state.codeBarTier > 0)}
                        {renderLanguages(false)}
                        {scrollTools && codeTools}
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
                {this.renderCpcRomDialog()}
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
                {this.props.isVisible !== false && this.state.showMatrix && this.renderMatrixPanel()}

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
                            {this.state.codeDocument?.lang === 'micropython' ? this.L.micropythonImported : this.L.micropythonReadonly}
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
                {this.state.revealed && this.state.codeEditorReady ? (
                    <React.Suspense fallback={
                        <FallbackEditor
                        value={editorText}
                        onChange={onEditorChange}
                        readOnly={!TWO_WAY.has(this.state.lang) && !EDITABLE_ONE_WAY(this.state.lang, this.state.asmMode, this.state.codeDocument?.lang) || academyReadOnly}
                    />
                    }>
                        <CMEditor
                            ref={this.captureCodeIdeEditor}
                            value={editorText}
                            onChange={onEditorChange}
                            readOnly={!TWO_WAY.has(this.state.lang) && !EDITABLE_ONE_WAY(this.state.lang, this.state.asmMode, this.state.codeDocument?.lang) || academyReadOnly}
                            lang={this.state.lang}
                            isVisible={this.props.isVisible}
                            sourceIdentity={this.ideEditorIdentity()}
                            languageToolsHost={this.codeDebuggerHost()}
                            languageServiceContext={service}
                            locale={this.props.locale}
                            diagnostics={codeProblems}
                            highlightedLine={this.codeIdeSourceMatches() && this.state.ideSnapshot.line ? this.state.ideSnapshot.line :
                                this.state.ideHighlightIdentity === this.ideEditorIdentity() ? this.state.ideHighlightedLine : null}
                            onCursorChange={this.onCodeIdeCursor}
                            {...(inlineCpu ? {
                                breakpoints: this.state.assemblyBreakpoints || [],
                                onBreakpointsChange: assemblyBreakpoints => this.setState({assemblyBreakpoints})
                            } : this.codeSourceDebugLanguage() && !this.state.libraryProgram ? {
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
                        readOnly={!TWO_WAY.has(this.state.lang) && !EDITABLE_ONE_WAY(this.state.lang, this.state.asmMode, this.state.codeDocument?.lang) || academyReadOnly}
                    />
                )}

                {inlineCpu && this.renderBasicCpuDebugger(inlineCpu, (
                    <React.Suspense fallback={null}>
                        <Basic6502Debugger key={standaloneProfile.id + (this._electronProject || 0)}
                            cpuLabel={inlineCpu.label} machine={inlineCpu.machine}
                            source={inlineCpu.machine === 'electron' && !academyReadOnly ? this.activeCode() : undefined}
                            compilerAvailable={inlineCpu.machine === 'electron' && crispBasicWasmBuildAvailable()}
                            lessons={this.state.codeExampleLibrary?.examplesForCode}
                            starterState={this._electronStarterState} savedStarter={this.state.savedStarter}
                            onStarter={inlineCpu.machine === 'electron' && !academyReadOnly ?
                                (action, visits, file) => this.starterProgress(action, visits, file) : undefined}
                            localCheckpoint={this.state.savedElectron?.local}
                            checkpoint={this.state.savedElectron?.source === this.activeCode() ?
                                this.state.savedElectron.record : null}
                            onWorkshop={async lesson => {
                                if (await this.chooseCodeExample(lesson, 'stage') && this.activeCode() === lesson.source) {
                                    this.commandBasic6502('live');
                                }
                            }}
                            exampleInput={this.state.assemblyExampleInput?.profile === standaloneProfile.id ?
                                this.state.assemblyExampleInput : null}
                            ref={panel => { this._assemblyPanel = panel; }}
                            locale={this.props.locale} busy={Boolean(this.state.running || this.state.busy)}
                            // A profile switch renders the new register panel before
                            // componentDidUpdate retires the previous CPU snapshot.
                            snapshot={this.state.ideHighlightIdentity === this.ideEditorIdentity() ?
                                this.state.assemblySnapshot || null : null}
                            onLine={line => this.setHighlightedLine(line)}
                            liveDisplay={Boolean(this._assemblyRun?.player)}
                            onResume={(command, options) => this.resumeBasic6502(command, options)}
                            onStop={() => this.stopBasic6502()} />
                    </React.Suspense>))}
                <CodeIdeProblems problems={codeProblems} locale={this.props.locale}
                    batchId={this.state.codeProblems?.ticket.generation} onSelect={this.revealCodeProblem} />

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

                {cpcFrame && <canvas data-testid="bw-cpcbasic-display"
                    aria-label={`${RETRO_PROFILES[cpcFrameProfile]?.machine === 'c64' ? 'C64' : 'CPC'}${german ? '-Bildschirm' : ' display'}`}
                    width={cpcFrame.width} height={cpcFrame.height}
                    style={{display: 'block', maxWidth: '100%', maxHeight: '28%', objectFit: 'contain',
                        objectPosition: 'left', imageRendering: 'pixelated'}}
                    ref={canvas => {
                        if (!canvas) return;
                        const {width, height, pixels} = cpcFrame;
                        canvas.getContext('2d').putImageData(new ImageData(pixels, width, height), 0, 0);
                    }} />}
                {this.state.lang === 'basic' && this.selectedBasicProfile()?.id === 'basic-ii' && this._electronPicture &&
                    !this._electronPicture.controller && this._electronPicture.source === this.activeCode() && this._electronPicture.owner === this.state.basicEdition &&
                    <div style={{minHeight: 0, flex: '1 1 42%', display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
                        <canvas tabIndex={0} aria-label={german ? 'Electron-Bildschirm und Tastatur' : 'Electron screen and keyboard'}
                            data-testid="bw-electron-display" data-program={this._electronPicture.current}
                            ref={canvas => { this._electronCanvas = canvas; }} onKeyDown={event => this.directBasicKey(event)}
                            style={{minHeight: 0, maxWidth: '100%', height: '100%', aspectRatio: '4/3', imageRendering: 'pixelated'}} />
                        {this._electronPicture.line != null && <code>{this._electronPicture.line}_</code>}
                    </div>}
                {/* VDU terminal for BBC BASIC — renders DRAW/MOVE/PLOT graphics */}
                {showBasicVdu ? (
                    <React.Suspense fallback={null}>
                        <VduTerminal output={this.state.basicRawOutput} resetKey={this.state.basicOutputRunId} />
                    </React.Suspense>
                ) : null}
                {(this.state.crispBasicActive || this._retroBasicRun?.live) && this.state.basicDirectKeys ? (
                    <div style={{display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8}}>
                        <button type="button" data-testid="bw-crispbasic-direct-keys"
                            onClick={event => event.currentTarget.focus()}
                            onKeyDown={event => this.directBasicKey(event)}
                            style={{padding: '6px 10px', cursor: 'pointer'}}>
                            {this.L.basicKeys}
                        </button>
                        <span style={{fontSize: 12}}>{this.L.basicKeysHelp}</span>
                        {this._retroBasicRun?.live && this.state.basicInputError &&
                            <span role="alert" style={{color: '#b91c1c'}}>{this.state.basicInputError}</span>}
                    </div>
                ) : null}
                {this.state.crispBasicActive && this.state.basicInputMethod && !basicOnScreen ? (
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
                        <div style={{display: 'flex', alignItems: 'start', justifyContent: 'space-between', gap: 8}}>
                            <span>{this.state.basicDiagnostic.message}</span>
                            <button type="button" onClick={() => this.setState({basicDiagnostic: null})}
                                aria-label={german ? 'Meldung schließen' : 'Dismiss warning'}>×</button>
                        </div>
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
                {this.state.output != null && !showBasicVdu && !basicOnScreen ? (
                    <pre data-testid={['basic', 'fe', 'tcl'].includes(this.state.lang) ? `bw-${this.state.lang}-output` : 'bw-code-output'}
                        style={{marginTop: 10, padding: 12, background: '#0c3a44', color: '#c7f0e0', borderRadius: 8,
                        fontFamily: 'monospace', fontSize: 13, maxHeight: cpcFrame ? '18%' : 220,
                            overflow: 'auto', whiteSpace: 'pre-wrap'}}>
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
                        <input id="bw-code-input-answer" type="text"
                            autoFocus={cpcFrameProfile !== 'cpcbasic' || !this._retroScreenRelease}
                            autoComplete="off" maxLength={65536}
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

// Shared with the asynchronously loaded Code actions.
export {
    CODE_FILES,
    DEVICE_BY_ID,
    DOS_LANG,
    GROUPS,
    LANG_LABEL,
    MAKECODE_EDITOR,
    MAKECODE_FIRMWARE,
    TWO_WAY,
    arcadeBoardKey,
    classifyConversionWarnings,
    dosLangBuffersFor,
    hasArcadeConsole,
    loadPascalCrcSources,
    pickLocale
};
