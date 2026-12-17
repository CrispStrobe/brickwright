// SPDX-License-Identifier: BSD-3-Clause
import {isDrawingOnlyExample} from '../../overlay/scratch-gui/src/lib/example-bench.js';
import {exampleControllerNames, installControllerLayout, retireExampleController} from '../../overlay/scratch-gui/src/lib/controller-inputs.js';
import {diagnosticErrorFields, recordDiagnostic} from '../../overlay/scratch-gui/src/lib/bw-diagnostic-log.js';
import {ROBOT_LAB_EVENTS} from '../../overlay/scratch-gui/src/lib/robot-lab-events.js';
// Source-method fixtures use the production document implementation and the
// importer's actual adapter methods. Only their external VM/transport edges
// belong to the individual fixture; no replacement document model lives here.
import {ACK_SOURCE_LANGUAGES, isAckSourceLanguage} from '../../overlay/scratch-gui/src/lib/bw-lang/ack.js';
import {usesMicrobitPythonSimulator} from '../../overlay/scratch-gui/src/lib/python-code-profiles.js';
import {LLVM_PROFILES, llvmProfile, llvmSignatureAvailable, llvmNavigationAvailable, DEFAULT_LLVM_PROFILE} from '../../overlay/scratch-gui/src/lib/llvm-wasm/llvm-route.js';
import {llvmPackRecord} from '../../overlay/scratch-gui/src/lib/llvm-wasm/llvm-pack.js';
import * as documentApi from '../../overlay/scratch-gui/src/lib/code-source-document.js';
import {CodeProblemsSession, captureCodeProblemContext, sameCodeProblemContext}
    from '../../overlay/scratch-gui/src/lib/code-problems.js';
import {balancedFrom} from './js-scope.mjs';
import {
    basicProfileFor, basicProfilesFor, basicProfileChoices, basicProfileAvailable, compiledBoardBasicCanRun, ACK_BASIC_PROFILE,
    hiddenCodeDrafts, standaloneBasicDrafts, codeRunsInApp, codeProfileMachines, codeLanguageAvailable, isSpectrumDevice,
    gwBasicProfile, crispBasicSdlAvailable
} from '../../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';
import {remoteMachineImagesAllowed} from '../../overlay/scratch-gui/src/lib/distribution-policy.js';
import {isRetroProfile} from '../../overlay/scratch-gui/src/lib/retro-chips.js';
import {blinkFamily, blinkSource, blinkStarter} from '../../overlay/scratch-gui/src/lib/bw-asm/blink-machines.js';
import {validateCrispBasicPseudocode, crispBasicModeError}
    from '../../overlay/scratch-gui/src/lib/sb3-creator-crispbasic-mode.js';
import {portableBasicConsoleSource} from '../../overlay/scratch-gui/src/lib/crispbasic-console-source.js';

// Machine-mode hooks the importer calls around retargeting (CP1, CARDIAC,
// maximized chrome). Fixtures that observe them define their own; otherwise
// they are neutral here, as they are for an editor with no machine attached.
import {basicCompilerTarget, compiledBasicTarget, crispBasicAvrAvailable, crispBasicStcAvailable, crispBasicEmTargets, isCrispBasicConsoleRunProfile,
    crispBasicSpectrumProfile, CRISPBASIC_RISCV_PROFILE, CRISPBASIC_SPECTRUM_TARGET}
    from '../../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {PYBADGE_BASIC_PROFILE, PYBADGE_TFT_RUN_ACTION} from '../../overlay/scratch-gui/src/lib/bw-debug/pybadge-compile.js';
import {KIM1_BASIC_PROFILE} from '../../overlay/scratch-gui/src/lib/bw-machines/kim1-basic.js';
import {KIM1_PASCAL_TARGET} from '../../overlay/scratch-gui/src/lib/bw-machines/kim1-pascal-worksheet.js';
import {avrBasicRunAvailable} from '../../overlay/scratch-gui/src/lib/bw-debug/avr-basic-firmware.js';
import {esp8266BasicRunAvailable, ESP8266_BASIC_PROFILE} from '../../overlay/scratch-gui/src/lib/bw-debug/esp8266-basic-firmware.js';
import {CALLIOPE_BASIC_PROFILE} from '../../overlay/scratch-gui/src/lib/bw-debug/calliope-basic-firmware.js';
import {MICROBIT_BASIC_SOURCE_PROFILE, MICROBIT_V2_LABWIRED_BOARD} from '../../overlay/scratch-gui/src/lib/bw-debug/microbit-basic-firmware.js';
import {editBasicLineNumbers} from '../../overlay/scratch-gui/src/lib/basic-line-numbers.js';
import {M68K_SERIAL_MACHINE} from '../../overlay/scratch-gui/src/lib/bw-machines/m68k-terminal.js';
import {LOGO_BERKELEY_PROFILE, logoEmAvailable, logoEmProfile, logoEmTargetFor}
    from '../../overlay/scratch-gui/src/lib/logo-compact-compiler.js';

const isDosSourceLanguage = lang => lang === 'sql' || lang === 'logo';

const machineHookDefaults = {
    'ensurePseudocodeMachine': 'async ensurePseudocodeMachine () { return true; }',
    // An ordinary Code fixture has no Academy panel or retained trial document.
    'academyOwnsDocument': 'academyOwnsDocument () { return false; }',
    'updateAcademyOwnership': 'updateAcademyOwnership () {}',
    'leaveCp1': 'leaveCp1 () {}',
    'leaveCardiac': 'leaveCardiac () {}',
    'detachCardiac': 'detachCardiac () {}',
    'setMaximizedChrome': 'setMaximizedChrome () {}',
    // No machine filter attached: every Code language stays available.
    'allowsCodeLanguage': 'allowsCodeLanguage () { return true; }',
    'closePicoBasicHardware': 'closePicoBasicHardware () {}',
    // No owned Code console attached.
    'disposeCodeRun': 'disposeCodeRun () {}',
    'replaceCatalogExample': 'replaceCatalogExample () {}',
    // No CrispBASIC session attached.
    'disposeCrispBasic': 'async disposeCrispBasic () {}'
};

const importerUrl = new URL('../../overlay/scratch-gui/src/components/tw-pseudocode/pseudocode-importer.jsx',
    import.meta.url);
const adapterSignatures = [
    'codeRuntimeFor (lang, target) {',
    'beginCodeConsoleRun () {',
    'ownsCodeConsole (request) {',
    'releaseCodeStopRuntime () {',
    'currentDevice () {',
    'currentMakeCodeRequest (request) {',
    'codeModeSupported (lang, device) {',
    'beginCodeFileRead () {',
    'readCodeFile (file, method, onLoad, onFailure) {',
    'checkedSourceFileText (name, text) {',
    'adoptSourceFile (name, lang, code) {',
    'clearImportedCodeContext () {',
    'codeGenerationOptions (state = this.state) {',
    'ideEditorIdentity () {',
    'codeLanguageServiceContext () {',
    'codeProblemContext (state = this.state) {',
    'beginCodeProblems () {',
    'codeProblemPatch (ticket, error, options, state = this.state) {',
    'visibleCodeProblems () {',
    'revealCodeProblem = problem => {',
    'codeDocumentSnapshot (state = this.state) {',
    'codeDocumentState (document) {',
    'authoredCodeState (lang, code, target = undefined) {',
    'codeDocumentForRetarget () {',
    'retargetCodeState (source, selectedLang = this.state.lang) {',
    'codeProjectionState (state, document, buffers, lang, code) {',
    'codeDocumentWithBuffers (buffers, sourceLang, selectedLang = this.state.lang, diagnostics = null,\n        authoredDocument = null) {',
    'genOpts (lang = this.state.lang) {',
    // Drafts that live beside the authored document (retro workbench lane):
    // independent ASM/NQC/standalone BASIC buffers and machine-hidden drafts.
    'withRetainedDrafts (next, state, lang = state.lang, target = this.codeDevice()) {',
    'restoreStandaloneBasic (state, document) {',
    'restoreCodeBuffer (state, saved) {',
    'codeDevice () {',
    'selectedLogoProfile () {',
    'codeActionPreference (key) {',
    'cancelLibraryBuild () {',
    'beginCodeExampleSelection () {',
    'ownsCodeExampleSelection (request, state = this.state) {',
    'cancelCodeExampleSelection () {',
    'finishCodeExampleSelection (request) {',
    'applyCodeExamplePatch (request, patch, isCurrent = () => true) {',
    'async compileCodeExample (request, options) {',
    'finishLibraryBuild (build, isCurrent) {',
    'cancelLibraryProgramRun () {',
    'activeTrainer () {',
    'activeCodeMachine () {',
    'applyBasicProfile (profile, retargeted = false) {',
    'basicProfileForState (device, state = this.state) {',
    'selectedBasicProfile () {',
    'selectedPicoBasicMachine () {',
    'usesCrispBasicInterpreter (profile = this.selectedBasicProfile(), state = this.state) {',
    'standaloneBasicProfile (lang = this.state.lang) {',
    // BASIC generation options and the generation-error banner (CrispBASIC lane).
    'basicGenerationOptions (state = this.state) {',
    'basicGenerationPlaceholder (text) {'
];

export const codeDocumentLabels = Object.fromEntries(documentApi.CODE_DOCUMENT_LANGUAGES.map(lang => [lang, lang]));

export const codeCompileSignature = `async compile ({strict = false, pseudocode = null, scratchExample = false, preserveHistory = false, sourceIsCurrent,
        exampleSelection = null} = {}) {`;

export const codeEditorMethod = (source, signature) => {
    const at = source.indexOf(signature);
    if (at < 0) throw new Error(`Actual Code method is missing: ${signature}`);
    const body = at + signature.lastIndexOf('{');
    return source.slice(at, body) + balancedFrom(source, body, '{', '}', signature);
};

export const codeDocumentEditorClass = (source, methods, bindings = {}) => {
    // The importer's own two-way language set, read from the source under test.
    const twoWay = source.match(/^const TWO_WAY = (new Set\(\[[^\]]*\]\));$/m);
    // The importer's own conversion-warning classifier, read from the source.
    const classifier = source.indexOf('const classifyConversionWarnings = warnings => {');
    const classifyConversionWarnings = classifier < 0 ? undefined : new Function(`return ${
        source.slice(source.indexOf('warnings =>', classifier), source.indexOf('\n};\n', classifier) + 2)};`)();
    const keyCode = source.match(/^const BASIC_DIRECT_KEYS = [\s\S]*?^const basicDirectKeyCode = [\s\S]*?;$/m);
    const basicDirectKeyCode = keyCode ? new Function(`${keyCode[0]}\nreturn basicDirectKeyCode;`)() : undefined;
    const environment = {LLVM_PROFILES, llvmProfile, llvmSignatureAvailable, llvmNavigationAvailable, DEFAULT_LLVM_PROFILE, llvmPackRecord,
        ...documentApi, CodeProblemsSession, captureCodeProblemContext, sameCodeProblemContext, ROBOT_LAB_EVENTS,
        NO_CODE_PROBLEMS: Object.freeze([]),
        isDrawingOnlyExample, exampleControllerNames, installControllerLayout, retireExampleController, LANG_LABEL: codeDocumentLabels, basicProfileFor, basicProfilesFor,
        basicProfileChoices, basicProfileAvailable, compiledBoardBasicCanRun, ACK_BASIC_PROFILE,
        gwBasicProfile, crispBasicSdlAvailable,
        ...(classifyConversionWarnings ? {classifyConversionWarnings} : {}),
        ...(basicDirectKeyCode ? {basicDirectKeyCode} : {}),
        hiddenCodeDrafts, standaloneBasicDrafts, remoteMachineImagesAllowed, codeLanguageAvailable, isRetroProfile,
        remoteToolchainsAllowed: () => false, RISCV_CC_ENDPOINT: null, blinkFamily, blinkSource, blinkStarter,
        // The portable CrispBASIC source guard the conversion methods call (production module).
        validateCrispBasicPseudocode, crispBasicModeError, portableBasicConsoleSource, isDosSourceLanguage,
        basicCompilerTarget, compiledBasicTarget, crispBasicAvrAvailable, crispBasicStcAvailable, editBasicLineNumbers, ACK_SOURCE_LANGUAGES, isAckSourceLanguage, codeRunsInApp, codeProfileMachines, usesMicrobitPythonSimulator,
        crispBasicEmTargets, isCrispBasicConsoleRunProfile, crispBasicSpectrumProfile, CRISPBASIC_RISCV_PROFILE,
        CRISPBASIC_SPECTRUM_TARGET,
        KIM1_BASIC_PROFILE, KIM1_PASCAL_TARGET, PYBADGE_BASIC_PROFILE, PYBADGE_TFT_RUN_ACTION, avrBasicRunAvailable, ESP8266_BASIC_PROFILE, esp8266BasicRunAvailable, CALLIOPE_BASIC_PROFILE, MICROBIT_BASIC_SOURCE_PROFILE, MICROBIT_V2_LABWIRED_BOARD, diagnosticErrorFields, recordDiagnostic,
        // chooseEditorMachine hands the 68000 serial bench to the machine manager (8dcd0f62c).
        M68K_SERIAL_MACHINE, isSpectrumDevice,
        // Logo's in-app EM profiles choose whether Logo runs on the DOS guest.
        LOGO_BERKELEY_PROFILE, logoEmAvailable, logoEmProfile, logoEmTargetFor,
        TWO_WAY: twoWay ? new Function(`return ${twoWay[1]};`)() : new Set(), ...bindings};
    const adapters = adapterSignatures.map(signature => codeEditorMethod(source, signature)).join('\n');
    // A Function-compiled fixture has no importer module location. Resolve only
    // relative dynamic-import specifiers to the actual production modules;
    // the methods, readers and asset helpers themselves are left unchanged.
    const hooks = Object.entries(machineHookDefaults)
        .filter(([name]) => !new RegExp(`(^|\\n)\\s*${name}\\s*\\(`).test(methods)).map(([, method]) => method).join('\n');
    const body = `${adapters}\n${hooks}\n${methods}`.replace(
        /\bimport\((\s*(?:\/\*[\s\S]*?\*\/\s*)?)(['"])(\.\.?\/[^'"]+)\2(\s*)\)/g,
        (_match, comment, _quote, path, after) => `import(${comment}${JSON.stringify(new URL(path, importerUrl).href)}${after})`
    );
    return new Function(...Object.keys(environment), `return class {${body}}`)(...Object.values(environment));
};
