// SPDX-License-Identifier: BSD-3-Clause
// A small browser shell around the actual editor lifecycle and BASIC controls.
// This qualifies those seams without claiming to build the complete Scratch GUI.

function extract(source, start, end) {
    const first = source.indexOf(start);
    const last = source.indexOf(end, first);
    if (first < 0 || last <= first) throw new Error(`CrispBASIC editor harness boundary changed: ${start.trim()}`);
    return source.slice(first, last);
}

// Keep both the Node lifecycle fixture and the browser shell on the same
// production methods, including the profile/draft and unmount dependencies.
export function extractCrispBasicEditorMethods(sourceText) {
    return [
        ['    async compileCrispBasic ({runOnBoard = false, chooseTarget = false, download = false} = {}) {', '    async runCrispBasic ('],
        ['    async runCrispBasic (', '    // Fetch examples/index.json once'],
        ['    componentWillUnmount () {', '    // Current-locale string table'],
        ['    releaseCodeStopRuntime () {', '    bindCodeStopRuntime () {'],
        ['    activeCode () {', '    // Lazily import the compiler'],
        // Editing and teardown consult this production ownership predicate.
        // The BASIC-only shell has no active Academy workspace.
        ['    academyOwnsDocument (state = this.state) {', '    async openAcademyRequest (request) {'],
        ['    codeDevice () {', '    // Publish the device of the successfully loaded project'],
        ['    selectedPicoBasicMachine () {', '    picoBasicHardwareText (key) {'],
        ['    disposeCodeRun (', '    submitCodeInput (event, expectedInput = this.state.codeInput) {'],
        ['    closePicoBasicHardware = error => {', '    async sendPicoBasicToHardware (profile) {'],
        ['    invalidateArcadeReport () {', '    beginArcadeReport () {'],
        ['    ideEditorIdentity () {', '    captureCodeIdeEditor = '],
        ['    setHighlightedLine (n) {', '    /** Toggle maximize:']
    ].map(([start, end]) => extract(sourceText, start, end)).join('\n');
}

/** Return an ESM/JSX module for esbuild's jsx loader. /adapter.js and
 * /terminal.js are served by the real-worker browser qualification harness. */
export function createCrispBasicEditorHarness(sourceText) {
    const locale = extract(sourceText, 'const L10N = {', 'const pickLocale = ');
    const labels = extract(sourceText, 'const LANG_LABEL = ', '\n');
    const directKeys = extract(sourceText, 'const BASIC_DIRECT_KEYS = ', 'const CATALOG_BATCH_SIZE = ');
    // The shell edits the same authored Code document as the full component.
    // Keep these adapters out of extractCrispBasicEditorMethods: its Node caller
    // already receives them from the shared codeDocumentEditorClass fixture.
    const methods = extractCrispBasicEditorMethods(sourceText)
        .replace("'../../lib/bw-basic/electron-full-intro.js'", "'/test-gui/lib/bw-basic/electron-full-intro.js'")
        .replace("'../../lib/bw-basic/live-bbc-z80.js'", "'/test-gui/lib/bw-basic/live-bbc-z80.js'") +
        extract(sourceText, '    async chooseCodeExample (', '    // Closing the picker') +
        extract(sourceText, '    beginCodeExampleSelection () {', '    async compileCodeExample (') +
        extract(sourceText, '    codeRuntimeFor (lang, target) {', '    authoredCodeState (') +
        extract(sourceText, '    withRetainedDrafts (', '    restoreStandaloneBasic (') +
        extract(sourceText, '    cancelLibraryBuild () {', '    finishLibraryBuild (') +
        extract(sourceText, '    cancelLibraryProgramRun () {', '    runActiveCode = ') +
        extract(sourceText, '    genOpts (lang = this.state.lang) {', '    // The portable pin library is a preference') +
        extract(sourceText, '    compiledElectronAvailable () {', '    async loadPicoEdition (');
    // End at BASIC's reset control so another language's actions can move independently.
    const resetStart = "                        {this.state.lang === 'basic' && this.usesCrispBasicInterpreter() ? (";
    const resetEnd = '                        ) : null}';
    const controls = extract(sourceText,
        '                        {basicRunProfile && !basicRunProfile.compiled', resetStart) +
        extract(sourceText, resetStart, resetEnd) + resetEnd;
    const circuitControls = extract(sourceText,
        "                {basicProfile?.id === 'basic-ii' && <>",
        '                {!this.standaloneBasicProfile() && <label');
    const diagnosticStart = "                {this.state.lang === 'basic' && this.state.basicDiagnostic ? (";
    const diagnosticEnd = '                ) : null}';
    const terminal = extract(sourceText, '                {/* VDU terminal for BBC BASIC', diagnosticStart);
    const diagnostic = extract(sourceText, diagnosticStart, diagnosticEnd) + diagnosticEnd;
    const textOutput = extract(sourceText, '                {this.state.output != null && !showBasicVdu && !basicOnScreen ? (',
        '                {this.state.codeRunLabel ? (');
    const output = [terminal, diagnostic, textOutput].join('\n');
    const browserBasic = extract(sourceText, '        const basicInBrowser = ', '\n');
    const basicRunBindings = extract(sourceText, '        const basicRunProfile = ', '        const picoBasicHardware = ');
    const routeBindings = extract(sourceText, '        const profileEnvironment = this.codeProfileEnvironment();',
        '        const compiledBasicC = ');
    const guestBasicProfile = extract(sourceText, '        const guestBasic = ', '\n');
    const basicVduVisibility = extract(sourceText, '        const showBasicVdu = ', '        const codeInput = ');
    const displayBindings = extract(sourceText, '        const standaloneProfile = ', '        const showBasicVdu = ');
    return `
import React from 'react';
import {createRoot} from 'react-dom/client';
import {createCrispBasicRunner} from '/adapter.js';
import {modernExamples} from '/test-gui/lib/code-example-electron.js';
import {codeExampleAcceptsTarget, codeExampleBasicProfile, codeExampleMachines, resolveCodeExampleTarget}
    from '/test-gui/lib/code-example-library.js';
import {readAsset} from '/test-gui/lib/bw-basic/electron-wasm.js';
import {confirmAsync} from '/test-gui/lib/native-dialog.js';
const pickLocale = () => 'en';
const setProjectTitle = String;
const isDrawingOnlyExample = () => false;
const exampleCircuitWithoutBench = () => null;
import {cpcLearners} from '/test-gui/lib/bw-basic/electron-cpc-work.js';
import {openLearnerBook, recordsActivity} from '/test-gui/lib/bw-basic/z80-work.js';
import {prepareCompiledBasic, isCrispBasicConsoleRunProfile, basicCompilerTarget, crispBasicAvrAvailable, crispBasicCpmAvailable, CRISPBASIC_CPM_PROFILE,
    crispBasicConsoleRoute, crispBasicSpectrumProfile, CRISPBASIC_SPECTRUM_TARGET,
    CRISPBASIC_RISCV_PROFILE, crispBasicSourceTargets} from '/test-gui/lib/crispbasic-compiler.js';
import {pybadgeBasicRunAvailable, PYBADGE_BASIC_PROFILE, PYBADGE_BASIC_RUN_ACTION, PYBADGE_TFT_RUN_ACTION}
    from '/test-gui/lib/bw-debug/pybadge-compile.js';
import {CALLIOPE_BASIC_PROFILE, CALLIOPE_BASIC_RUN_ACTION, calliopeBasicRunAvailable}
    from '/test-gui/lib/bw-debug/calliope-basic-firmware.js';
import {KIM1_BASIC_PROFILE, KIM1_BASIC_RUN_ACTION, kim1BasicRunAvailable}
    from '/test-gui/lib/bw-machines/kim1-basic.js';
import {AVR_BASIC_RUN_ACTION, avrBasicRunAvailable}
    from '/test-gui/lib/bw-debug/avr-basic-firmware.js';
import {ESP8266_BASIC_PROFILE, ESP8266_BASIC_RUN_ACTION, esp8266BasicRunAvailable}
    from '/test-gui/lib/bw-debug/esp8266-basic-firmware.js';
import {microbitBasicFirmwareAvailable, microbitBasicRunAvailable, microbitTftRunAvailable, microbitTftWiredRunAvailable,
    MICROBIT_BASIC_SOURCE_PROFILE, MICROBIT_BASIC_FIRMWARE_ACTION, MICROBIT_BASIC_RUN_ACTION,
    MICROBIT_TFT_RUN_ACTION, MICROBIT_TFT_WIRED_RUN_ACTION}
    from '/test-gui/lib/bw-debug/microbit-basic-firmware.js';
import {remoteMachineImagesAllowed, remoteToolchainsAllowed} from '/test-gui/lib/distribution-policy.js';
import {ACK_SOURCE_LANGUAGES} from '/test-gui/lib/bw-lang/ack.js';
import {recordDiagnostic, diagnosticErrorFields} from '/test-gui/lib/bw-diagnostic-log.js';
import {CodeProblemsSession, captureCodeProblemContext, sameCodeProblemContext} from '/test-gui/lib/code-problems.js';
import {isRetroProfile} from '/test-gui/lib/retro-chips.js';
import {Icon} from '/test/toolbar/sim-lab-toolbar.js';
import ElectronFiles from '/test-gui/components/tw-pseudocode/electron-files.js';
import VduTerminal from '/terminal.js';
import {gwBasicProfile, codeProfileMachines, isSpectrumDevice, basicProfileFor, basicProfilesFor, basicProfileChoices, basicProfileName, hiddenCodeDrafts, standaloneBasicDrafts,
    retroCodeTarget, codeLanguageRoutes, CRISPBASIC_SDL_ARCADE_ROUTE,
    compiledBoardBasicCanRun, COMPILED_BOARD_BASIC_RUN_ACTION, ACK_BASIC_PROFILE}
    from '/test-gui/lib/bw-matrix/code-languages.js';
import {createCodeDocument, retainPascalExampleDrafts, editCodeDocument, selectCodeDocumentLanguage, addCodeProjection,
    restoreCodeDocumentState, codeTargetFromSource, OWNED_CONSOLE_EXECUTION, resolveCodeTarget}
    from '/test-gui/lib/code-source-document.js';
import {crispBasicWasmBuildAvailable, crispBasicWasmRunAvailable, CRISPBASIC_WASM_RUNS, CRISPBASIC_WASM_EXPORTS}
    from '/test-gui/lib/crispbasic-wasm-build.js';
import {validateCrispBasicPseudocode} from '/test-gui/lib/sb3-creator-crispbasic-mode.js';
// This focused shell has no CAD pane. Its full-editor counterpart qualifies CAD.
const process = {env: {BW_ENABLE_CAD: false}};
const isDosSourceLanguage = lang => lang === 'sql' || lang === 'logo';
const NO_CODE_PROBLEMS = Object.freeze([]);
${locale}
${labels}
${directKeys}

export default class CrispBasicEditorHarness extends React.Component {
    constructor(props) {
        super(props);
        this.state = {
            lang: 'basic', basicProfile: 'bbc', basicEngine: 'crispbasic', basicConnectCircuit: false,
            basicConnectCad: false, basicPortableLibrary: false, basicLineNumbers: false,
            libraryTarget: null, authoredSources: {}, academy: null,
            basicFilename: props.filename || 'browser-editor.bas', basicOutputRunId: 0,
            basicInputMethod: null, basicInputValue: '', basicInputError: '', basicDiagnostic: null,
            basicWarnings: [], basicGenerationFailed: false,
            buffers: {...Object.fromEntries(Object.keys(LANG_LABEL).map(language => [language, ''])),
                basic: props.source || 'PRINT "CrispBASIC"\\n'},
            output: '', basicRawOutput: '', basicIsBbc: false, running: false,
            crispBasicActive: false, basicResetting: false, ideHighlightedLine: null, ideHighlightIdentity: null,
            codeProblems: null,
            codeExampleLibrary: {examplesForCode: modernExamples, codeExampleAcceptsTarget, codeExampleBasicProfile,
                codeExampleMachines, resolveCodeExampleTarget}
        };
    }
    componentDidMount() {
        this._unmounted = false;
        window.crispBasicEditor = this;
        this.props.onReady?.(this);
    }
    activeCodeMachine() { return this.codeDevice() || null; }
    codeProfileEnvironment() {
        return {remoteToolchains: remoteToolchainsAllowed(), remoteImages: remoteMachineImagesAllowed()};
    }
    activeMicrobitTftCircuit() { return null; }
    codeActionPreference() { return null; }
    leaveCardiac() {}
    leaveCp1() {}
    publishGameControls() {}
    replaceCatalogExample() {}
    retireStaleTrainers() {}
    revealCodeExampleOutput() {}
    get highlightedLine() {
        return this.state.ideHighlightIdentity === this.ideEditorIdentity() ? this.state.ideHighlightedLine : null;
    }
    get L() { return L10N[this.props.locale === 'de' ? 'de' : 'en']; }
    basicProfileLabel(id) { return basicProfileName(id); }
    async loadCrispBasicRunner() { return {createCrispBasicRunner}; }
${methods}
    render() {
        const actionBtn = {padding: '6px 10px', margin: 4};
        const menu = false;
        const picoBasicMachine = null, german = false;
        ${guestBasicProfile}
        const codeDevice = this.codeDevice();
${browserBasic}
${displayBindings}
${basicVduVisibility}
        const basicProfile = this.selectedBasicProfile();
        const showEdition = this.state.basicEdition;
        const compilerActionDisabled = this.state.busy || this.state.running || !this.activeCode().trim();
        const retroTarget = retroCodeTarget(codeDevice);
${basicRunBindings}
${routeBindings}
        return <main>
            <h1>CrispBASIC editor integration qualification</h1>
            <textarea data-testid="bw-crispbasic-source" aria-label="BASIC source"
                value={this.activeCode()} onChange={event => this.setActiveCode(event.target.value)}
                rows={10} cols={72} spellCheck={false} />
            <div>${controls}${circuitControls}</div>
            <output data-testid="bw-crispbasic-status">{this.state.status}</output>
            <output data-testid="bw-crispbasic-highlight">{this.highlightedLine}</output>
            <p>{this.L.basicCrispScope}</p>
            ${output}
        </main>;
    }
}

export function mountCrispBasicEditor(element, props = {}) {
    const root = createRoot(element);
    root.render(<CrispBasicEditorHarness dispatch={() => {}} {...props} />);
    return () => root.unmount();
}
`;
}
