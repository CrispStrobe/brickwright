/**
 * The Code tab's actions: compiling, running, flashing, exporting and the
 * other work a learner starts with a button. They are methods of
 * PseudocodeImporter, moved here verbatim so the tab's first paint does not
 * parse them (and the runtimes only they import). The importer keeps a stub per
 * method that calls the one below with the component as `this`; it loads this
 * chunk on the first action, and prefetches it once the tab has painted.
 */
import {diagnosticErrorFields, recordDiagnostic} from '../../lib/bw-diagnostic-log.js';
import {remoteMachineImagesAllowed, remoteToolchainsAllowed} from '../../lib/distribution-policy.js';
import {showDebuggerOnStage} from '../../lib/bw-debug/show-debugger-on-stage.js';
import {usesScratchStage} from './code-example-view.js';
import {ROBOT_LAB_EVENTS} from '../../lib/robot-lab-events.js';
import {sameCodeProblemContext} from '../../lib/code-problems.js';
import {LLVM_PRODUCER, LLVM_FILENAME, llvmProblemValue} from '../../lib/llvm-wasm/llvm-route.js';
import {compileAvrWithLlvm} from '../../lib/llvm-wasm/llvm-avr.js';
import {firmwareLineDebugInfo} from '../../lib/code-debug-info.js';
import {codeIdeSessionFor} from '../../lib/code-ide-session.js';
import {CARDIAC_WORKSPACE_KEY, createCardiacWorkspace, serializeCardiacWorkspace} from '../../lib/cardiac-project.js';
import {CP1_WORKSPACE_KEY, cp1WorkspaceWithSource, readCp1Workspace} from '../../lib/cp1-project.js';
import {confirmTrainerDraftReplacement} from '../../lib/trainer-draft-replacement.js';
import {
    exampleControllerNames, installControllerLayout, serializeControllerPanel
} from '../../lib/controller-inputs.js';
import {setProjectTitle} from '../../reducers/project-title';
import {
    fetchExampleBench, isDrawingOnlyExample, requestExampleHandoff, resolveExampleBench
} from '../../lib/example-bench.js';
import {isSpectrumAssemblyTarget, spectrumAssemblyMedia} from '../../lib/bw-asm/spectrum-assembly.js';
import {buildKim1BasicHex, createKim1BasicTerminal, kim1BasicRunAvailable} from '../../lib/bw-machines/kim1-basic.js';
import {
    blinkChoices, blinkMachineLabel, blinkFamily, blinkMachines, blinkProgramSource, blinkSource
} from '../../lib/bw-asm/blink-machines.js';
import {hasArduinoEntryPoint, requestSketchBuild, sketchFirmware} from '../../lib/bw-debug/arduino-sketch.js';
import {
    prepareCompiledBasic, compiledBasicTarget, basicCompilerTarget, assertCompiledBasicRoute,
    requestCompiledBasicBuild, crispBasicAvrAvailable, crispBasicAvrEndpoint, crispBasicSourceTargets,
    requestCompiledBasicStcBuild, crispBasicCpmAvailable, crispBasicEmTargets, crispBasicConsoleRoute,
    crispBasicConsoleLabel, isCrispBasicConsoleRunProfile, prepareCrispBasicRiscv,
    CRISPBASIC_SPECTRUM_TARGET, buildCrispBasicSpectrumImage
} from '../../lib/crispbasic-compiler.js';
import {buildEsp8266BasicFirmware, esp8266BasicRunAvailable} from '../../lib/bw-debug/esp8266-basic-firmware.js';
import {avrBasicRunAvailable, buildAvrBasicFirmware} from '../../lib/bw-debug/avr-basic-firmware.js';
import {microbitV2HexToElf} from '../../lib/bw-debug/microbit-basic-firmware.js';
import {armRunFor, imageFromIntelHex} from '../../lib/bw-asm/arm-image.js';
import {asmAvrFirmware} from '../../lib/bw-asm/editor-profiles.js';
import {stcRunFor, stcAssemblyFirmware} from '../../lib/bw-asm/stc-image.js';
import {STC_FIRMWARE_EXAMPLES, loadStcFirmwareExample} from '../../lib/bw-asm/stc-firmware-examples.js';
import {
    requestAssembly, requestCBuild, asmRouteFor, cRouteFor, requestRiscvCBuild, requestBasicBuild,
    asmTargetForDevice, RISCV_CC_ENDPOINT, runDosToolchain
} from '../../lib/bw-asm/assemble-route.js';
import {DEVICE_GROUPS} from '../../lib/bw-matrix/capabilities.js';
import {
    basicProfileFor, basicProfilesFor, basicProfileChoices, basicProfileCompatible,
    codeLanguageAvailable, standaloneBasicDrafts, codeRunsInApp, basicProfileAvailable,
    codeProfileMachines, codeProfileMachineOptions, asmBenchLabel, ACK_BASIC_PROFILE, ackBasicAvailable
} from '../../lib/bw-matrix/code-languages.js';
import {
    lowerMachineBlockProject, lowerMachinePseudocode, machinePseudocodeProfileFor
} from '../../lib/machine-pseudocode.js';
import {readLocalCodeProgram} from '../../lib/bw-machines/local-code-program.js';
import {
    libraryMedia, loadLibraryFloppy, loadPicoBasicFirmware, openLibraryMedia
} from '../../lib/bw-machines/library-media.js';
import {GPASCAL_ROM_SHA256, gPascalSource} from '../../lib/bw-machines/gpascal.js';
import {getMachineStore} from '../../lib/bw-machines/machine-store-instance.js';
import {runCpmForth, runMachineConfig} from '../../lib/bw-machines/run-machine.js';
import {compileOpenSeBasic, OPENSE_BASIC_PROFILE} from '../../lib/bw-machines/opense-code.js';
import {readOpenSeMedia} from '../../lib/bw-machines/opense-basic.js';
import {
    LOGO_BERKELEY_PROFILE, logoDiagnostic, logoEmAvailable, logoEmLabel, logoEmProfile, logoEmRoute,
    logoEmTargetFor, logoEmTargets, prepareCompactLogo
} from '../../lib/logo-compact-compiler.js';
import {loadProjectPreservingHistory} from '../../lib/bw-project-history.js';
import {
    exampleCircuitWithoutBench, planCircuitMachineSwitch, sketchBoardCircuit
} from '../../lib/circuit-machine-switch.js';
import {
    ACK_PASCAL_C89_PROVIDER, ackRouteAvailable, ackRouteFor, ackAvailableRoutes, ackArtifactExportRoutes,
    ackArtifactFormat, compileAck, compileAckPascalDebug, ackMachineConfig, ackDiskImage, ackFirmware,
    ackExternalEmSourceLanguage, ackUsesPackagedCompiler, isAckEm, isAckSourceLanguage, ackEntryFile,
    ackLineStopAuthored
} from '../../lib/bw-lang/ack.js';
import {ackWasmHasPascalDebug} from '../../lib/bw-lang/ack-packaged-profiles.js';
import {createAckEmDebugSession, runAckEmWorker, runAckExternalEm} from '../../lib/bw-lang/ack-em-console.js';
import {ACK_EM_MAX_IMAGE_BYTES, readAckEmImagePlatform} from '../../../static/ack-em22/runtime.mjs';
import {PDP11_DEVICE, downloadPdp11Disk, readPdp11Disk, runAckPdp11} from '../../lib/bw-lang/ack-pdp11.js';
import {runAck8052Worker} from '../../lib/bw-lang/ack-8052.js';
import {runLinux68kWorker} from '../../lib/bw-lang/musashi.js';
import {
    cowgolCompilerAvailable, cowgolTargetForDevice, cowgolInAppAvailable, cowgolExampleRunProfile,
    cowgolCompilerLabel, cowgolApplicationAvailable, isCowgolEmTarget, cowgolEmExportRoute,
    cowgolEm22BootRoutes
} from '../../lib/bw-lang/cowgol-compile.js';
import {picoBasicProfileCommands, picoBasicConsoleSpec} from '../../lib/bw-machines/pico-basic-source.js';
import {setCircuitView, showCircuitDebugger} from '../../lib/bw-debug/debug-view.js';
import downloadBlob from '../../lib/download-blob.js';
import {conversionFailure} from '../../lib/bw-conversion-error.js';
import {validateCrispBasicPseudocode, crispBasicModeError} from '../../lib/sb3-creator-crispbasic-mode.js';
import {portableBasicConsoleSource} from '../../lib/crispbasic-console-source.js';
import {selectedPythonCodeProfile} from '../../lib/python-code-profiles.js';
import {CODE_AUTOSAVE_KEY as BW_AUTOSAVE_KEY} from '../../lib/hard-reload.js';
import {getCostumeDocument, inspectArtwork, applyArtwork} from '../../lib/bw-artwork-bundle.js';
import {
    captureCodeArtwork, codeArtworkMatches, retainCodeArtwork, captureCodeArtworkRevision,
    codeArtworkRevisionMatches
} from '../../lib/bw-code-artwork.js';
import {isSpike3Program, runSpike3OnVirtualHub} from '../../lib/spike3-python-run.js';
import {createCodeRunFeedback} from '../../lib/spike-arena/code-run-feedback.js';
import {confirmAsync, promptAsync} from '../../lib/native-dialog.js';
import {mathWithRandom, runWithReplayedInput} from '../../lib/replay-input.js';
import {
    createRetroSession, joystickPorts, loadCompactC64Roms, loadCompactCpcRoms, loadOpenC64Roms,
    loadOpenCpcRoms, RETRO_PROFILES, retroErrorMessage, storedCpcRoms
} from '../../lib/retro-chips.js';
import {createFrameChannel, SCREEN_FACE_KEYS} from '../../lib/screen-session.js';
import {createCrispBasicCircuitSession} from '../../lib/crispbasic-circuit-session.js';
import {resolveCrispBasicPinMap} from '../../lib/crispbasic-board-host.js';
import {buildCrispBasicWasm, crispBasicWasmBuildAvailable} from '../../lib/crispbasic-wasm-build.js';
import {createCodeExecutionSession} from '../../lib/code-execution-session.js';
import {createP5CodeSession} from '../../lib/bw-lang/pascal-p5.js';
import {PASCUAL_EXPORT_ACTION, exportPascalDesktopC, pascualExportSummary} from '../../lib/bw-lang/pascual-export.js';
import {
    JAVASCRIPT_WORKER_SOURCE, createCpcBasicWorkerSource, createPythonWorkerSource
} from '../../lib/code-execution-workers.js';
import {academyLocale, academyUI} from '../../lib/academy-ui-text.mjs';
import {exportAcademyProgress} from '../../lib/academy-progress.mjs';
import {exportAcademySource} from '../../lib/academy-export.mjs';
import {
    ACADEMY_RECOVERY_MAX_BYTES, parseAcademyRecovery, prepareAcademyRecoveryImport
} from '../../lib/academy-recovery.mjs';
import {
    createCodeDocument, editCodeDocument, selectCodeDocumentLanguage, addCodeProjection,
    codeDocumentConversionRefusal, codeTargetFromSource, resolveCodeTarget, OWNED_CONSOLE_EXECUTION, pascalRouteRefusal,
    savedPascalRunRoute, retainPascalExampleDrafts, selectPascalCrcProvider, isDosSourceLanguage
} from '../../lib/code-source-document.js';
import makeCodeOriginal from 'scratch-vm/src/serialization/bw-makecode-original.js';
import {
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
} from './pseudocode-importer.jsx';

/* eslint-disable no-invalid-this */
const pseudocodeImporterActions = {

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
        const build = {signal: controller.signal, abort: () => controller.abort(), matchesSource, allowLanguageSwitch: true, stopOnCodeStop: !download};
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
                await downloadBlob(`logo-${target}.em`, new Blob([image], {type: 'application/octet-stream'}),
                    {isCurrent: current});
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
    },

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
    },

    async loadAcademyPack () {
        const module = await import(/* webpackChunkName: "academy-python-trial" */ '../../lib/academy/pack.json');
        return module.default || module;
    },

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
    },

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
    },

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
    },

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
    },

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
    },

    async openAckEmSource (file) {
        const request = this.beginCodeFileRead();
        try {
            if (file.size > 512 * 1024) throw new Error('ACK source exceeds 512 KiB.');
            const text = await file.text();
            if (!this.currentMakeCodeRequest(request)) return;
            const code = this.checkedSourceFileText(file.name, text);
            const lang = ackExternalEmSourceLanguage(code);
            if (!lang) throw new Error('Open a readable EM22 or EM44 module starting with mes 2,2,2 or mes 2,4,4.');
            this.adoptSourceFile(file.name, lang, code);
        } catch (error) {
            if (this.currentMakeCodeRequest(request)) {
                this._makeCodeRequest = null;
                this.setState({status: this.L.stError(error.message)});
            }
        }
    },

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
    },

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
    },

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
    },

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
    },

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
        if (this._codeExampleSelection) this.cancelCodeExampleSelection();
        this._makeCodeRequest = null;
        const request = this._asmStarterRequest = {};
        const buffers = this.state.buffers;
        const original = buffers.asm || '';
        const family = blinkFamily(example.source || '');
        const device = this.codeDevice();
        const vm = this.props?.vm;
        const route = this._codeRunRoute;
        const current = () => !this._unmounted && this._asmStarterRequest === request &&
            this.props?.vm === vm && this.state.buffers === buffers && this.state.lang === 'asm' &&
            this._codeRunRoute === route && this.codeDevice() === device;
        if (family === 'any') {
            this.chooseBlinkMachine(family, original, example);
            return true;
        }
        let blinkMachine = null;
        if (id === 'blink0' && family) {
            blinkMachine = blinkChoices(family).find(machine => machine.device === device);
            if (!blinkMachine) {
                this.chooseBlinkMachine(family, original, example);
                return true;
            }
            if (blinkMachine.circuit && this.props.vm?.runtime?.circuitBoard?.getParts?.().length) {
                try {
                    const active = await this.activeBlinkMachine(family);
                    if (!current()) return;
                    if (active?.machine.device !== device) {
                        this.chooseBlinkMachine(family, original, example);
                        return true;
                    }
                    // Run should reuse the existing compatible circuit.
                    blinkMachine = null;
                } catch (error) {
                    if (current()) this.setState({status: this.L.stError(error.message)});
                    return;
                }
            }
        }
        if (original.trim() && !(await confirmAsync(this.L.asmExampleReplace))) return;
        if (!current()) return;
        this._asmStarterRequest = null;
        this.applyAsmExample(example, example.source, blinkMachine);
        return true;
    },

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
        const request = this.beginCodeFileRead();
        const current = () => this.currentMakeCodeRequest(request);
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
            if (current()) {
                this._makeCodeRequest = null;
                this.setState({status: this.L.mcFailed(shown || this.L.mcSharePrompt, (err && err.message) || String(err))});
            }
        }
    },

    /** Save the single-board program for its own MakeCode editor. */
    async exportMakeCode () {
        const source = this.state.buffers.pseudocode || '';
        if (!source.trim()) { this.setState({status: this.L.mcExportEmpty}); return; }
        if (this.hasBoards(source)) { await this.exportBoardsMakeCode(source); return; }
        const target = this.codeDevice();
        const build = this.beginMakeCodeBuild();
        if (!build) return;
        this.setState({busy: true, status: ''});
        let status;
        try {
            const {exportToMakeCode, exportToMakeCodeCalliope, exportToMakeCodeEv3, makeCodeProjectFile} = await import(
                /* webpackChunkName: "bw-makecode" */ '../../lib/bw-makecode/index.js');
            if (!build.current()) return;
            const exporter = {microbit: exportToMakeCode, calliopemini: exportToMakeCodeCalliope,
                ev3: exportToMakeCodeEv3}[target];
            if (!exporter) throw new Error(`MakeCode export is not available for ${target || 'this device'}.`);
            const name = (source.match(/^#\s*(.+)$/m) || [])[1] || 'brickwright';
            const original = this.makeCodeOriginalStatus();
            const imported = this._makeCodeProject;
            const editedImport = imported && typeof this._makeCodeImportedCode === 'string' &&
                this._makeCodeImportedCode !== source;
            const staleOriginal = original.status === 'stale' && original.target === imported?.target &&
                original.name === imported?.name;
            let preserved = null;
            if (imported?.target === target && source === this._makeCodeImportedCode && !staleOriginal) preserved = imported;
            else if (!editedImport && original.status === 'current' && original.target === target) preserved = original;
            const exportName = String(preserved?.name || name).trim().slice(0, 40);
            let out;
            if (preserved) {
                out = {files: preserved.files, unsupported: []};
            } else {
                const SB3Creator = (await this.lib()).default;
                if (!build.current()) return;
                const project = new SB3Creator().parse(source);
                out = exporter(project, {name: exportName});
            }
            const basename = preserved ? exportName : String(exportName).replace(/[^A-Za-z0-9_-]+/g, '-').toLowerCase() || 'project';
            const filename = `${basename}.mkcd`;
            await downloadBlob(filename, new Blob([makeCodeProjectFile(out.files, {name: exportName, target})],
                {type: 'application/octet-stream'}), {isCurrent: build.current});
            status = this.L.mcExportDone(filename, out.unsupported.length, MAKECODE_EDITOR[target]);
        } catch (err) {
            status = this.L.mcFailed('MakeCode export', (err && err.message) || String(err));
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    },

    // Save the code ITSELF, comments and all. The .sb3 round-trip preserves a
    // program but not a single comment — blocks carry no file-level text — so
    // a documented source can only survive as its own file.
    async saveCodeFile () {
        if (this.state.academy && this.academyOwnsDocument()) return this.exportAcademyCode();
        const code = this.activeCode() || '';
        if (!code.trim()) { this.setState({status: this.L.saveEmpty}); return; }
        const name = this.saveFileName();
        const mime = name.endsWith('.cpp') ? 'text/x-c++src' : (CODE_FILES[this.state.lang] || CODE_FILES.pseudocode).mime;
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
    },

    async makeCodeSubject () {
        const original = this.makeCodeOriginalStatus();
        const imported = this._makeCodeProject;
        // A fresh import in this tab is the subject, unless it is the very import
        // the loaded project was built from and the program has changed since.
        const source = this.state.buffers.pseudocode || '';
        const device = this.codeDevice();
        const matchesDevice = target => !device || target === device ||
            (target === 'arcade' && hasArcadeConsole(device)) || (target === 'adafruit' && device === 'cpx');
        const builtFromImport = imported && original.target === imported.target && original.name === imported.name;
        const editedImport = imported && typeof this._makeCodeImportedCode === 'string' &&
            this._makeCodeImportedCode !== source;
        if (imported?.files && matchesDevice(imported.target) && !editedImport && !(builtFromImport && original.status === 'stale')) return imported;
        if (original.status === 'current' && !editedImport && matchesDevice(original.target)) {
            return {files: original.files, name: original.name, target: original.target};
        }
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
    },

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
    },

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
                const fw = out.success ? firmwareFile({[`binary.${ext}`]: out.outfiles?.[`binary.${ext}`]}) : null;
                if (out.success && !fw?.bytes.length) throw new Error(`MakeCode returned no firmware for ${subject.name}.`);
                if (!out.success) {
                    const d = out.diagnostics[0];
                    status = this.L.mcBoardCompileErrors(subject.name, out.diagnostics.length,
                        (d && `${d.file}:${d.line + 1} ${d.message}`) || '');
                    return;
                }
                built.push({filename: `${[subject.target, slug(name) || 'program', slug(subject.name) || 'board'].join('-')}.${ext}`, bytes: fw.bytes});
            }
            for (const file of built) {
                if (!build.current()) return;
                await downloadBlob(file.filename, new Blob([file.bytes], {type: 'application/octet-stream'}),
                    {isCurrent: build.current});
            }
            status = this.L.mcBoardsFirmwareDone(built.map(f => f.filename));
        } catch (err) {
            status = this.boardsFailure(err);
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    },

    /** Several boards, several MakeCode projects: one .mkcd per board, for its own editor. */
    async exportBoardsMakeCode (source) {
        const build = this.beginMakeCodeBuild();
        if (!build) return;
        this.setState({busy: true, status: ''});
        let status;
        try {
            const {name, subjects} = await this.boardSubjects(source);
            if (!build.current()) return;
            const {makeCodeProjectFile} = await import(
                /* webpackChunkName: "bw-makecode" */ '../../lib/bw-makecode/index.js');
            const slug = t => String(t).replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase();
            if (!build.current()) return;
            const projects = subjects.map(subject => ({
                filename: `${[slug(name) || 'program', slug(subject.name) || 'board'].join('-')}.mkcd`,
                bytes: makeCodeProjectFile(subject.files, {name: `${name} — ${subject.name}`.slice(0, 40),
                    target: subject.target})
            }));
            for (const project of projects) {
                if (!build.current()) return;
                await downloadBlob(project.filename, new Blob([project.bytes], {type: 'application/octet-stream'}),
                    {isCurrent: build.current});
            }
            status = this.L.mcBoardsExportDone(projects.map(project => project.filename));
        } catch (err) {
            status = this.boardsFailure(err);
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    },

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
                const js = out.outfiles?.['binary.js'];
                if (!js?.trim()) throw new Error(`MakeCode returned no simulator program for ${subject.name}.`);
                boards.push({name: subject.name, target: subject.target, js});
            }
            this.publishMakeCodeProgram({boards, name});
            status = this.L.mcBoardsStarted(boards.map(b => b.name));
        } catch (err) {
            status = this.boardsFailure(err);
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    },

    async runInMakeCode () {
        const boardSource = this.state.buffers.pseudocode || '';
        if (this.hasBoards(boardSource)) { await this.runBoardsInMakeCode(boardSource); return; }
        const build = this.beginMakeCodeBuild();
        if (!build) return;
        this.setState({busy: true, status: ''});
        let target, status;
        try {
            const subject = await this.makeCodeSubject();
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
            const js = out.outfiles?.['binary.js'];
            if (!js?.trim()) throw new Error(`MakeCode returned no simulator program for ${subject.name}.`);
            this.publishMakeCodeProgram({target, js, name: subject.name});
            status = this.L.mcRunStarted(subject.name, target) + this.fetchedNote(out);
        } catch (err) {
            status = err && err.code === 'UNSUPPORTED_TARGET' ?
                this.L.mcUnsupportedTarget(target) : this.makeCodeFailure(err, target);
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    },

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
            const subject = await this.makeCodeSubject();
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
    },

    /**
     * The Arcade boards the firmware download can build for: pxt-arcade's own
     * list, as the sync served it (pxt-runtime.js arcadeBoards). Loaded once,
     * when an Arcade project arrives; absent runtime, an empty list.
     */
    async loadArcadeBoards () {
        if (this.state.arcadeBoards && this.state.arcadeBoards.length) return;
        if (!this._arcadeBoardsRequest) {
            this._arcadeBoardsRequest = import(
                /* webpackChunkName: "bw-makecode-pxt" */ '../../lib/bw-makecode/pxt-runtime.js')
                .then(({arcadeBoards}) => arcadeBoards())
                .then(boards => { if (!this._unmounted) this.setState({arcadeBoards: boards}); })
                .catch(() => { if (!this._unmounted) this.setState({arcadeBoards: []}); })
                .finally(() => { this._arcadeBoardsRequest = null; });
        }
        await this._arcadeBoardsRequest;
    },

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
            const subject = await this.makeCodeSubject();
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
            const fw = out.success ? firmwareFile({[`binary.${ext}`]: out.outfiles?.[`binary.${ext}`]}) : null;
            if (out.success && !fw?.bytes.length) throw new Error(`MakeCode returned no firmware for ${subject.name}.`);
            if (!out.success) {
                const first = (out.diagnostics[0] && `${out.diagnostics[0].file}:${out.diagnostics[0].line + 1} ${out.diagnostics[0].message}`) || '';
                status = this.L.mcCompileErrors(out.diagnostics.length, first);
                return;
            }
            const slug = t => String(t).replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase();
            const filename = `${[subject.target, slug(subject.name) || 'program', board && slug(board.name)].filter(Boolean).join('-')}.${ext}`;
            await downloadBlob(filename, new Blob([fw.bytes], {type: 'application/octet-stream'}),
                {isCurrent: build.current});
            status = (board ? this.L.mcBoardFirmwareDone(filename, board.name) : this.L.mcFirmwareDone(filename)) + this.fetchedNote(out);
        } catch (err) {
            status = this.makeCodeFailure(err, target);
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    },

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
        const draw = costume => new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => {
                try {
                    const width = Math.max(1, img.naturalWidth);
                    const height = Math.max(1, img.naturalHeight);
                    const canvas = document.createElement('canvas');
                    canvas.width = width;
                    canvas.height = height;
                    const ctx = canvas.getContext('2d');
                    ctx.drawImage(img, 0, 0, width, height);
                    resolve({rgba: ctx.getImageData(0, 0, width, height).data, width, height});
                } catch (error) {
                    reject(new Error(`Could not render costume "${costume.name}": ${error.message}`));
                }
            };
            img.onerror = () => reject(new Error(`Could not decode costume "${costume.name}".`));
            img.src = costume.asset.encodeDataURI();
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
                rasters.set(costume.assetId, await draw(costume));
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
    },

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
            const js = built.outfiles?.['binary.js'];
            if (!js?.trim()) throw new Error('MakeCode returned no Arcade simulator program.');
            this.publishMakeCodeProgram({target: 'arcade', js, name: 'Arcade'});
            this.publishArcadeReport(request, out, 'run', 'Arcade source compiled and sent to the player; behavior is not verified.');
            status = this.L.arcStarted(out.unsupported.length);
        } catch (err) {
            if (out && build.current()) this.publishArcadeReport(request, out, 'run',
                'Arcade run failed; the original error is shown in the status.');
            status = this.makeCodeFailure(err, 'arcade');
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    },

    async exportArcade () {
        const build = this.beginMakeCodeBuild(() => this._arcadeReportRevision || 0);
        if (!build) return;
        const request = this.beginArcadeReport();
        this.setState({busy: true, status: '', conversionReport: null});
        let status;
        try {
            const original = this.makeCodeOriginalStatus();
            const imported = this._makeCodeProject;
            const source = this.state.buffers?.pseudocode;
            const matchesImport = typeof source === 'string' && source === this._makeCodeImportedCode;
            const staleOriginal = original.status === 'stale' && original.target === imported?.target &&
                original.name === imported?.name;
            const retained = imported?.target === 'arcade' && matchesImport && !staleOriginal ? imported :
                original.status === 'current' && original.target === 'arcade' ? original : null;
            const out = retained ?
                {files: retained.files, unsupported: [], warnings: [], refusalEvidence: {ownedJsonObservation: {
                    schema: 'arcade-clean-export-observation-v1', origin: 'original-source-passthrough',
                    captureStatus: 'UNAVAILABLE_ORIGINAL_SOURCE_BRANCH'}}} : await this.arcadeFromStage();
            if (!build.current()) return;
            const {makeCodeProjectFile} = await import(
                /* webpackChunkName: "bw-makecode" */ '../../lib/bw-makecode/index.js');
            if (!build.current()) return;
            const name = JSON.parse(out.files['pxt.json']).name;
            const filename = `arcade-${String(name).replace(/[^a-z0-9_-]+/gi, '-').toLowerCase()}.mkcd`;
            const projectFile = makeCodeProjectFile(out.files, {name, target: 'arcade'});
            await downloadBlob(filename, new Blob([projectFile], {type: 'application/octet-stream'}),
                {allowBrowserShare: false, isCurrent: build.current});
            if (!build.current()) return;
            this.publishArcadeReport(request, out, 'export', retained ?
                'Recovered original Arcade source saved; later behavior is not verified.' :
                'Arcade source saved, including all reported unsupported operations; it has not been compiled or run.');
            status = this.L.arcDone(filename, out.unsupported.length);
        } catch (err) {
            status = this.L.mcFailed('MakeCode Arcade', (err && err.message) || String(err));
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    },

    // The current project as a playable, editable game outside the editor:
    // target 'web' (JavaScript, play.html) or 'pygame' (Python). The exporter
    // (sb3-creator src/game, vendored) reads the saved .sb3 — the same bytes
    // File > Save writes — and refuses blocks its runtime cannot reproduce.
    async exportPlayableGame (target, sourceKind = 'blocks') {
        if (this.state.busy) return;
        const fromCode = sourceKind === 'pseudocode';
        const authored = fromCode ? this.codeDocumentSnapshot() : null;
        if (fromCode && (this.state.lang !== 'pseudocode' || authored.lang !== 'pseudocode' ||
            !authored.code.trim() || authored.target || this.state.libraryProgram)) return;
        const buffers = this.state.buffers;
        const document = this.state.codeDocument;
        const vm = this.props.vm;
        const stage = vm.runtime.getTargetForStage?.();
        const build = this.beginCodeBuild(() => this._arcadeReportRevision || 0);
        if (!build) return;
        const projectTitle = this.props.projectTitle;
        const title = projectTitle || 'brickwright-game';
        const current = () => build.current() && vm.runtime.getTargetForStage?.() === stage &&
            this.props.projectTitle === projectTitle &&
            (!fromCode || (this.state.buffers === buffers && this.state.codeDocument === document &&
                this.state.lang === 'pseudocode'));
        this.setState({busy: true, status: '', conversionReport: null});
        let status, report;
        try {
            if (fromCode && (this.state.uploads?.length || this._animationImport)) {
                throw new Error('Apply the pending artwork with To blocks before exporting.');
            }
            const blob = await vm.saveProjectSb3();
            if (!current()) return;
            const [{exportGame, loadSb3, zipExport}, {rasterizeInPage},
                {recordStandaloneGameSource, standaloneGameIssues}] = await Promise.all([
                import(/* webpackChunkName: "bw-game-export" */ '../../lib/sb3-creator-game-export.js'),
                import(/* webpackChunkName: "bw-game-export" */ '../../lib/sb3-creator-game-raster.js'),
                import(/* webpackChunkName: "bw-game-export" */ '../../lib/standalone-game-source.js')]);
            if (!current()) return;
            // Costumes are rasterized with this page's own canvas: pixel collisions and
            // touching colour in the exported game, with no extra dependency.
            let archive = await loadSb3(await blob.arrayBuffer());
            if (!current()) return;
            if (fromCode) {
                const {buildPseudocodeGameSource} = await import(
                    /* webpackChunkName: "bw-pseudocode-game-source" */ '../../lib/pseudocode-game-source.js');
                if (!current()) return;
                archive = await buildPseudocodeGameSource(authored.code, archive);
                if (!current()) return;
            }
            const out = await exportGame(archive, {target, title, rasterize: rasterizeInPage});
            if (!current()) return;
            if (!out.ok) {
                const issues = standaloneGameIssues(out, archive.blockLines);
                status = this.L.gameRefused(issues[0]);
                report = {direction: this.L.gameExportLabel, preserved: false, changed: [], unsupported: issues};
                return;
            }
            await recordStandaloneGameSource(archive, out.files, authored);
            if (!current()) return;
            const filename = `${out.name}-${target === 'pygame' ? 'pygame' : 'web'}.zip`;
            const zip = await zipExport(out.files, out.name);
            if (!current()) return;
            await downloadBlob(filename, new Blob([zip], {type: 'application/zip'}), {isCurrent: current});
            if (!current()) return;
            status = this.L.gameDone(filename, Object.keys(out.report.approximate).length);
        } catch (err) {
            const failure = conversionFailure(err);
            const issues = Array.isArray(err?.lines) ? [
                ...err.lines.map(({line, text, reason}) => `Line ${line} · ${text} · ${reason}`),
                ...(err.warnings || [])
            ] : failure.issues.flatMap(issue => issue.split('\n'));
            status = this.L.gameRefused(issues[0] || failure.message);
            report = {direction: this.L.gameExportLabel, preserved: false, changed: [], unsupported: issues};
        } finally {
            const accepted = current();
            if (build.finish()) this.setState({busy: false, ...(accepted && {status, conversionReport: report || null})});
        }
    },

    // Export the exact source recovered from an imported MakeCode artefact.
    // This is deliberately not labelled as a BrickWright->UF2 compiler: edits
    // made after translation are not reverse-translated into these files.
    async exportMakeCodeSource () {
        const project = this._makeCodeProject;
        if (!project || !project.files) return;
        const build = this.beginMakeCodeBuild();
        if (!build) return;
        const edited = this.makeCodeOriginalStatus().status === 'stale' ||
            (typeof this._makeCodeImportedCode === 'string' && this._makeCodeImportedCode !== this.state.buffers.pseudocode);
        this.setState({busy: true, status: ''});
        let status = '';
        try {
            const imported = await import(/* webpackChunkName: "jszip" */ 'jszip');
            if (!build.current()) return;
            const JSZip = imported.default || imported;
            const zip = new JSZip();
            Object.entries(project.files).forEach(([name, source]) => zip.file(name, source));
            zip.file('BRICKWRIGHT-IMPORT.txt',
                `Recovered ${project.target} source from an imported MakeCode artefact.\n` +
                'These are the original files, not a reverse translation of later BrickWright edits.\n' +
                (edited ?
                    'The program has been changed since it was imported, so these files no longer describe it.\n' : '') +
                'Open the folder with the MakeCode Asset Explorer/PXT toolchain and compile for your exact board.\n');
            const blob = await zip.generateAsync({type: 'blob'});
            if (!build.current()) return;
            await downloadBlob(`${String(project.name || 'makecode-project').replace(/[^a-z0-9_-]+/gi, '-')}.zip`, blob,
                {isCurrent: build.current});
        } catch (error) {
            status = this.L.mcFailed('MakeCode source', error.message);
        } finally {
            if (build.finish()) this.setState({busy: false, status});
        }
    },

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
    },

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
    },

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
    },

    async switchTab (to) {
        if (to === this.state.lang) return;
        if (this.state.busy && this._sqliteRequest) {
            this.stopInAppSql();
        } else if (this.state.busy && this._libraryProgramRun) {
            this.cancelLibraryProgramRun();
        } else if (this.state.busy && this._libraryBuild?.allowLanguageSwitch) {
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
    },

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
    },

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
    },

    async wired6502FirmwareRoute (circuit = this.captureWiredCodeCircuit('w65c02')) {
        if (!circuit) return null;
        circuit.check();
        const config = await this.blinkCircuitConfig('6502', circuit.model);
        circuit.check();
        return config ? {machineConfig6502: config, wired6502Board: circuit.board, wiredCircuitCurrent: circuit.isCurrent} : null;
    },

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
    },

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
        this._codeBuild.stopOnCodeStop = true;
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
        const source = family === 'any' && machine ? blinkSource(machine.family, machine.device) : blinkProgramSource(originalSource || '', family);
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
        if (out.format === 'cpc-ram') {
            if (!build.finish()) return;
            this.setState({busy: false, asmListing: out.listing, asmLineMap: null});
            setCircuitView({fullWidth: false, dock: 'controller'});
            return this.runRetroMachine('crispbasic-cpc', undefined, {cpcAssembly: out.bytes});
        }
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
                this.L.asmBuiltBench(builtLen, routeName, bench) + warn,
            machine ? null : this.L.asmBenchRunning(builtLen, routeName, bench) + warn);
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
                    this.L.asmBuiltBench(out.bytes.length, routeName, 'AVR8js') + warn,
                    this.L.asmBenchRunning(out.bytes.length, routeName, 'AVR8js') + warn);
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
            // The image runs in the debugger, where its registers and SRAM are
            // the output; open it as the compiled-C route does.
            showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
                window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
            window.__bwPendingMedia = {type: 'asm', detail};
            window.dispatchEvent(new CustomEvent('bw-asm-rom-ready', {detail}));
            this.setState({busy: false,
                status: this.L.asmBuiltArm(out.bytes.length, routeName, out.target) + warn});
        } else {
            this.setState({busy: false,
                status: this.L.asmBuiltOnly(out.bytes.length, routeName, target) + warn});
        }
    },

    async prepareBlinkCircuit (machine, isCurrent, checkCircuit, signal) {
        const beforeInstall = checkCircuit || this.captureBlinkCircuitDrawing();
        const response = await fetch(new URL(machine.circuit, document.baseURI), {signal});
        if (!response.ok) throw new Error(`Circuit HTTP ${response.status}`);
        const data = await response.json();
        if (!isCurrent()) return null;
        beforeInstall();
        if (machine.family === '8051') {
            data.parts = data.parts.map(part => part.kind === 'mcu' ?
                {...part, params: {...part.params, chip: machine.device, device: machine.device.toUpperCase()}} : part);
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
    },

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
        const warn = out.warnings.length ? this.L.asmWarnings(out.warnings) : '';
        const status = this.L.run8086Built(out.bytes.length, blocks) + warn;
        this.setState(st => ({...this.codeProjectionState(st, sourceDocument, editorBuffers, 'asm', out.asm)}));
        // "booting…" until the debugger starts the machine, then "running".
        this.deliverAssembly(detail, null, status, this.L.run8086Running(out.bytes.length) + warn);
    },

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
    },

    async installLocalCompilerRouting () {
        const {installWasmCompilerIntercept} = await import(
            /* webpackChunkName: "sdcc-wasm" */ '../../lib/sdcc-wasm/intercept.js');
        installWasmCompilerIntercept();
    },

    async runDirectC ({pseudocode = false} = {}) {
        if (this.state.lang !== (pseudocode ? 'pseudocode' : 'c') || this.state.busy || this.state.running) return;
        const route = this.directCExecutionTarget();
        const device = this.codeDevice();
        const editorSource = this.activeCode();
        if (!route || !editorSource.trim()) return;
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

        const build = this.beginCodeCBuild(pseudocode ? () => this.activeCode() : undefined, {allowLanguageSwitch: true});
        if (!build) return;
        this.setState({busy: true, output: null, status: german ? 'C wird kompiliert…' : 'Compiling C…'});
        let detail;
        try {
            const circuit = route.target === 'eater6502' ? this.captureWiredCodeCircuit('w65c02') : null;
            if (pseudocode && !circuit) throw new Error('Open a wired Eater 6502 example before running this program.');
            const source = pseudocode ? lowerMachinePseudocode((await this.lib()).default, editorSource, device) : editorSource;
            if (!build.current()) { build.finish(); return; }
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
            if (!pseudocode && (route.target === 'rp2040' || route.target === 'eater6502')) options.lines = true;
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
    },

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
            slotId: out.slotId, profile: out.profile, format: out.format, codeRoute: this._codeRunRoute,
            // The bench's CPU must run what the compiler emitted (SmallerC needs the 186).
            ...(out.variant && {dosVariant: out.variant})};
        const warn = out.warnings.length ? this.L.asmWarnings(out.warnings) : '';
        const status = this.L.runC8086Built(out.bytes.length, routeName) + warn;
        this.setState(st => ({...this.codeProjectionState(st, sourceDocument, editorBuffers, 'asm', out.asm)}));
        // "booting…" until the debugger starts the machine, then "running".
        this.deliverAssembly(detail, null, status, this.L.run8086Running(out.bytes.length) + warn);
    },

    /**
     * `debugOrBlocks`: a function is native-bench Blocks' source reader (the
     * program is generated, so it runs unmapped and keeps the Circuit view).
     * Otherwise it is the source-debug request for the editor text: authored C
     * (no `sourceOverride`) is mapped to itself; BASIC passes {debugLanguage:
     * 'basic', debugFile}, the file its #line markers name. Other generated C
     * runs unmapped. GCC returns a decoded table and Clang reads the linked ELF.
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
        // Clang (CrispLLVM) reports located diagnostics: give them a Problems ticket.
        const llvmProblems = route === 'llvm' && !readBlocks ? this.beginCodeProblems() : null;
        this.setState({busy: true, status: this.L.runCRiscvBuilding, output: null,
            riscvCanRetryServer: false, ...(llvmProblems ? {codeProblems: null} : {})});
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
            this.setState(state => ({busy: false, riscvCanRetryServer: canRetryServer, status,
                ...(llvmProblems && e.llvmResult ? {output: e.llvmResult.log || null,
                    ...this.codeProblemPatch(llvmProblems, llvmProblemValue(e.llvmResult),
                        {producer: LLVM_PRODUCER, sourceKind: 'authored', filename: LLVM_FILENAME}, state)} : {})}));
            return;
        }
        if (!build.current()) { build.finish(); return; }
        const detail = {rom: null, image: out.image, listing: null, target: 'riscv32', startPaused: debug.startPaused === true,
            slotId: 'riscv', profile: 'riscv', format: 'riscv', codeRoute: this._codeRunRoute};
        if (debugLanguage === 'c' && sourceOverride === undefined && out.llvm?.debugInfoFor) {
            try {
                const info = await out.llvm.debugInfoFor(this.codeSourceDebugIdentity(editorSource, 'c'));
                if (info) {
                    detail.debugInfo = info;
                    detail.sourceBreakpoints = [...this.state.ideBreakpoints];
                }
            } catch (error) {
                console.warn('No Clang source map for this RISC-V image:', error.message);
            }
        } else if (debugLanguage && out.lineTable) {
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
        const compiler = out.route === 'local-wasm' ? 'shecc' : out.route === 'local-llvm' ? 'clang (CrispLLVM)' : 'gcc';
        this.setState({busy: false, riscvCanRetryServer: false,
            ...(llvmProblems ? this.codeProblemPatch(llvmProblems, null, {producer: LLVM_PRODUCER, sourceKind: 'authored'}) : {}),
            status: this.L.runCRiscvBuilt(bytes, out.image.segments.length,
                out.image.entry >>> 0, compiler)});
    },

    async lowerBenchBlocks (snapshot, stc, device, options) {
        const SB3Creator = (await this.lib()).default;
        const project = JSON.parse(snapshot);
        project.stc = stc;
        return lowerMachineBlockProject(new SB3Creator(), project, device, options);
    },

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
    },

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
    },

    async runSketchOnAvr (mode) {
        // 'llvm' (LLVM-07) builds with the installed CrispLLVM pack; anything else,
        // including a click event, is the hosted sketch build.
        const llvm = mode === 'llvm';
        const source = this.state.buffers.c || '';
        if (!source.trim()) { this.setState({status: this.L.runSketchEmpty}); return; }
        const device = this.currentDevice();
        const drawing = this.props.vm.runtime?.circuitModel?.toJSON();
        const circuitKind = sketchBoardCircuit(device)?.parts[0].kind || device;
        const wired = Boolean(drawing?.wires?.length || drawing?.holeWires?.length) &&
            drawing?.parts?.some(part => part.kind === circuitKind);
        const circuit = this.activeVisualSketchCircuit() || (wired ? this.captureWiredCodeCircuit(circuitKind) : null);
        const build = this.beginCodeCBuild(undefined, {allowLanguageSwitch: true});
        if (!build) return;
        // LLVM-07: the installed CrispLLVM pack instead of the hosted sketch build.
        const llvmProblems = llvm ? this.beginCodeProblems() : null;
        this.setState({busy: true, status: this.L.runSketchBuilding, output: null, ...(llvm ? {codeProblems: null} : {})});
        let built;
        try {
            built = llvm ? await compileAvrWithLlvm(source, {device, signal: build.signal}) :
                await (compiledBasicTarget(source) ? requestCompiledBasicBuild : requestSketchBuild)({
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
            this.setState(state => ({busy: false, output: (e && (e.log || e.result?.log)) || null,
                status: e && e.reason === 'source'
                    ? this.L.runSketchRefused(e.message)
                    : this.L.runSketchUnavailable(e && e.message ? e.message : String(e)),
                ...(llvmProblems && e?.result ? this.codeProblemPatch(llvmProblems, llvmProblemValue(e.result),
                    {producer: LLVM_PRODUCER, sourceKind: 'authored', filename: LLVM_FILENAME}, state) : {})}));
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
            firmware: sketchFirmware(built), rom: null, image: null, listing: null, codeRoute: this._codeRunRoute,
            keepCircuitView: Boolean(circuit)};
        if (circuit) setCircuitView({fullWidth: true, dock: 'off'});
        else showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
            window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
        const mismatch = built.builtForHz && built.builtForHz !== built.clockHz
            ? this.L.runSketchClockMismatch(built.builtForHz, built.clockHz) : '';
        recordDiagnostic('code', 'sketch compiled', {machine: device, bytes: built.bytes,
            generatedPrototypes: built.prototypes.length});
        if (llvmProblems) this.setState(this.codeProblemPatch(llvmProblems, null, {producer: LLVM_PRODUCER, sourceKind: 'authored'}));
        this.deliverAssembly(detail, null, built.compiler ? `${built.bytes} bytes of flash · ${built.compiler}` :
            this.L.runSketchBuilt(built.bytes, built.libraries, built.prototypes.length) + mismatch);
    },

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
            slotId: out.slotId, profile: out.profile, format: out.format, codeRoute: this._codeRunRoute,
            // The bench's CPU must run what the compiler emitted (SmallerC needs the 186).
            ...(out.variant && {dosVariant: out.variant})};
        const warn = out.warnings.length ? this.L.asmWarnings(out.warnings) : '';
        const status = this.L.runC8086Built(out.bytes.length, this.L.runC8086Route) + warn;
        this.setState(st => ({running: false,
            ...this.codeProjectionState(st, sourceDocument, editorBuffers, 'asm', out.asm)}));
        // "booting…" until the debugger starts the machine, then "running".
        this.deliverAssembly(detail, null, status, this.L.run8086Running(out.bytes.length) + warn);
    },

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
    },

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
     * The DOS service bench returns the final console output. Publish it in
     * Controller, with inline output available in embeddings without a dock.
     */
    async runBasicOnDosInterp (code) {
        const source = code != null ? code : this.activeCode();
        if (!source.trim() || this.state.busy || this.state.running) return;
        this.disposeCodeRun();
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
            const output = screen.trim() || this.L.codeNoOutput;
            const display = globalThis.window?.bwMountCodeDisplay?.({
                title: this.basicProfileLabel('i8086-ubasic'), console: true, output
            });
            if (display) this._codeRunRequest = {vm: this.props.vm, lang: 'basic', dosBasicDisplay: true, display};
            this.setState({output: display ? null : output, running: false, busy: false, status: ''});
        } catch (e) {
            if (!build.finish()) return;
            this.setState({output: `Error: ${e.message}`, running: false, busy: false,
                status: this.L.basicUbasicFailed(e.message)});
        }
    },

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
    },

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
    },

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
    },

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
    },

    async retireStaleTrainers (machine, isCurrent = () => true) {
        if (isCurrent()) this.announceMachineChange?.();
        const circuit = this.props.vm?.runtime?.circuitModel?.toJSON?.();
        // A `from` that names no device leaves only trainers stale, never the user's own chips.
        const plan = circuit && planCircuitMachineSwitch(circuit, {from: 'code-example', to: machine || null});
        if (!plan || !isCurrent()) return;
        await this.applyMachineCircuit(plan.removed, {isCurrent});
    },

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
            const savedLayout = structuredClone(snapshot.controller);
            if (snapshot.exampleControllerWidgets?.length) {
                installControllerLayout(vm.runtime, savedLayout,
                    {example: snapshot.catalogExample, ownerNames: snapshot.exampleControllerWidgets});
            } else this.restoreCodeExampleController(vm.runtime, savedLayout);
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
    },

    async setDevice (deviceId, {freshLanguage = null, pythonProfile = null, basicEditor = null, basicProfile = null} = {}) {
        const request = this._machineSwitchRequest = {};
        const restarted = this._machineSwitchRestarting === true;
        this._machineSwitchRestarting = false;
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
        // A circuit can arrive while this switch waits, as an example's does after it loads. Start over
        // once, so the switch asks about that circuit, instead of dropping the learner's choice.
        const restart = () => {
            if (restarted || !owns() || this.state.buffers !== editorAtStart || this._codeRunRoute !== routeAtStart) return;
            recordDiagnostic('code', 'machine switch restarted', {operation, reason: 'circuit-changed'});
            this._machineSwitchRestarting = true;
            return this.setDevice(deviceId, {freshLanguage, pythonProfile, basicEditor, basicProfile});
        };
        const operation = recordDiagnostic('code', 'machine switch started', {
            from: from || 'scratch-stage', to: deviceId || 'scratch-stage', language: document.lang,
            profile: pythonProfile?.id || pythonProfile || basicProfile
        });
        const german = pickLocale(this.props.locale) === 'de';
        const name = DEVICE_BY_ID[deviceId]?.label || (deviceId ? deviceId : this.L.noChips);
        let before;
        let changing = false;
        let outcome = 'cancelled';
        try {
            let replacement;
            let plan;
            if (circuit?.parts?.length && deviceId !== 'kosmos-cp1') {
                let pinMap = [];
                if (deviceId && document.lang === 'pseudocode' && /^\s*(PIN|PART)\s/im.test(document.code)) {
                    const SB3 = (await this.lib()).default;
                    if (!current()) return restart();
                    const result = SB3.retargetPseudocode(document.code, deviceId);
                    if (result.ok) pinMap = result.pinMap || [];
                }
                plan = planCircuitMachineSwitch(circuit, {from, to: deviceId, pinMap, nets: live.board?.getNets?.() || []});
                if (plan) {
                    recordDiagnostic('code', 'machine switch circuit consent requested', {
                        operation, canRewire: Boolean(plan.rewired)
                    });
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
                        recordDiagnostic('code', 'machine switch circuit choice accepted', {operation, choice});
                        replacement = choice === 'rewire' ? plan.rewired : plan.removed;
                    } else {
                        const text = german ? `Zu ${name} wechseln? Der alte Controller wird aus der Schaltung entfernt.` :
                            `Switch to ${name}? This removes the old controller and its connected wires. The rest of the circuit stays.`;
                        if (!await confirmAsync(text) || !current()) return;
                        recordDiagnostic('code', 'machine switch circuit choice accepted', {operation, choice: 'remove'});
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
            before = this.machineHistorySnapshot(historyOptions);
            const saveProject = Boolean(!freshLanguage && vm.bwProjectHistory && document.lang === 'pseudocode' &&
                deviceId && deviceId !== 'kosmos-cp1' && deviceId !== 'cardiac' && deviceId !== 'riscv32' && vm.saveProjectSb3);
            if (saveProject) before.project = await vm.saveProjectSb3();
            if (!current()) return restart();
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
            outcome = 'applied';
        } catch (error) {
            outcome = owns() ? 'failed' : 'superseded';
            if (changing && owns()) {
                try {
                    await this.restoreMachineSnapshot(before, vm);
                    recordDiagnostic('code', 'machine switch rolled back', {operation});
                } catch (rollbackError) {
                    recordDiagnostic('code', 'machine switch rollback failed',
                        {operation, ...diagnosticErrorFields(rollbackError)}, 'error');
                }
            }
            if (owns()) {
                recordDiagnostic('code', 'machine switch failed', {operation, ...diagnosticErrorFields(error)}, 'error');
                this.setState({status: this.L.stError(error.message)});
            }
        } finally {
            recordDiagnostic('code', 'machine switch settled', {
                operation, outcome: outcome === 'cancelled' && !owns() ? 'superseded' : outcome
            });
        }
    },

    async applyDeviceSelection (deviceId, {preserveHistory = false, keepCircuit = false, preserveWiring = false,
        keepPythonDraft = false} = {}) {
        const asmEditor = this.state.lang === 'asm';
        if (deviceId !== '__manage__' && (asmEditor || this.state.asmRunDevice || this.state.asmProfileOverride)) {
            this.setState({asmRunDevice: null, asmProfileOverride: false, asmDialect: 'auto',
                ...(asmEditor && {asmMode: 'source', asmListing: '', asmLineMap: null, activeStcFirmware: null, output: null})});
        }
        if (this.state.libraryProgram && deviceId !== '__manage__') {
            this.cancelLibraryBuild();
            if (this.state.libraryProgram.language === 'pascal-m' ||
                this.state.libraryProgram.compilerTarget === 'kim1-cpm65') this.cancelLibraryProgramRun();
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
                const code = keepSource ? this.activeCode() : (next?.standalone && this.state.buffers[next.id]) || '';
                const generationOptions = {...document.generationOptions};
                if (next) generationOptions.basicProfile = next.id;
                else delete generationOptions.basicProfile;
                if (!keepSource) delete generationOptions.basicMode;
                if (!keepSource || document.target !== (deviceId || null)) delete generationOptions.exampleId;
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
                    const outcome = await requestExampleHandoff(window, 'bw-example-bench', {...detail, isCurrent: ownsRequest});
                    if (ownsRequest() && outcome.ok) window.__bwExampleBench = detail;
                    if (ownsRequest() && outcome.error) this.setState({status: this.L.stError(outcome.error)});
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
                        this.withRetainedDrafts(this.codeDocumentState(selectCodeDocumentLanguage(addCodeProjection(sourceDocument, {
                            lang: 'micropython', code: generated.code, sourceRevision: sourceDocument.revision,
                            options: generated.options || this.genOpts('micropython'), diagnostics: generated.diagnostics || null
                        }), s.lang, {runtime: this.codeRuntimeFor(s.lang, sourceDocument.target)})),
                        s, s.lang, sourceDocument.target) : null, resolve));
                }
            }
        }
        // compile() publishes the applied project's device after loadProject.
        // A refused or failed retarget must retain the running project's hints.
    },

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
                result = await usb.runSpikeUsbDirect(source, {
                    signal: build.signal,
                    choosePort: choices => promptAsync(
                        `${this.L.usbSerialChoosePort}\n${choices.map((name, i) => `${i + 1}. ${name}`).join('\n')}`, ''),
                    onLine: line => {
                        if (!current()) return;
                        lines.push(line);
                        this.setState({output: lines.join('\n')});
                    }
                });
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
    },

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
                const ports = await tauri.listPorts(0x2e8a);
                if (!build.current()) return;
                if (!ports.length) {
                    const inBootsel = await tauri.bootselVolume().catch(() => false);
                    status = inBootsel ? this.L.deployPicoBootsel : this.L.deployPicoNoPort;
                    return;
                }
                const path = ports.length === 1 ? ports[0] : await tauri.selectPort(ports, choices =>
                    promptAsync(`${this.L.usbSerialChoosePort}\n${choices.map((name, i) => `${i + 1}. ${name}`).join('\n')}`, ''));
                if (!path || !build.current()) return;
                const {createPicoRepl} = await import(
                    /* webpackChunkName: "pico-repl" */ '../../lib/pico-repl.js');
                if (!build.current()) return;
                await this.writeFirmwareWhenAvailable(build, async () => {
                    const transport = await tauri.openTransport(path, undefined, {signal: build.signal, usbVendorId: 0x2e8a});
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
    },

    async writePicoProgram (build, transport, createPicoRepl, source) {
        try {
            if (!build.current()) return false;
            // Keep the connection until an accepted write and its cleanup finish.
            await createPicoRepl(transport).deployMainPy(source);
            return true;
        } finally {
            await transport.close().catch(() => {});
        }
    },

    async firmwareCSource (source, authoredC, isCurrent) {
        if (authoredC) return source;
        const SB3Creator = (await this.lib()).default;
        if (!isCurrent()) return null;
        const creator = new SB3Creator();
        creator.parse(source);
        return creator.generateC(creator.project, {debug: false});
    },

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
    },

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
    },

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
    },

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
    },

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
    },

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
    },

    // Skulpt's dist assumes a global `Sk`, so on the main thread we inject it as a
    // <script> rather than importing it as a module.
    async loadSkulpt () {
        if (window.Sk && window.Sk.configure) return window.Sk;
        const {core, stdlib} = await this.skulptSource();
        const inject = (src) => { const s = document.createElement('script'); s.text = src; document.head.appendChild(s); };
        inject(core); inject(stdlib);
        if (!window.Sk || !window.Sk.configure) throw new Error('Skulpt failed to load');
        return window.Sk;
    },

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
    },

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
    },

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
    },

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
        const document = this.codeDocumentSnapshot();
        const code = this.activeCode();
        const pascalDocument = this.state.codeDocument;
        const request = this.beginCodeConsoleRun();
        if (!request || this.state.lang !== lang || (p5 && this.state.codeDocument !== pascalDocument)) return;
        const expectedRuntime = this.codeRuntimeFor(lang, document.target);
        const legacyMicrobitRuntime = expectedRuntime === 'microbit-micropython' && document.runtime === 'skulpt';
        if (document.runtime && document.runtime !== expectedRuntime && !legacyMicrobitRuntime) {
            this.setState({status: `The saved runtime ${document.runtime} is not available for this target. Source is preserved.`});
            if (academyCheck) this.finishAcademyCheck(academyCheck, {status: 'unavailable'});
            return;
        }
        if (lang === 'javascript' && this.state.libraryProgram?.interpreter === 'dojs') return this.runLibraryProgram();
        if (expectedRuntime === 'microbit-micropython') {
            return this.flashMicrobitSim({code, autostart: true});
        }
        // Both Pico destinations use the MicroPython document and the same
        // deployment protocol. The default is the RP2040 simulator.
        if ((lang === 'python' || lang === 'micropython') && this.currentDevice() === 'pico') {
            const profile = selectedPythonCodeProfile(this.pythonProfiles(document.target), this.state.pythonRunProfile);
            return profile.id === 'pico-usb' ? this.deployToPico(code) : this.runPicoSim(code);
        }
        Object.assign(request, {lang, code, runtime: document.runtime, target: document.target, sourceRevision: document.revision});
        if (p5) request.pascalDocument = pascalDocument;
        this._codeRunRequest = request;
        const ownsRequest = () => this.ownsCodeConsole(request) &&
            (!p5 || (this.state.codeDocument === pascalDocument && this.state.lang === 'pascal' && !this.codeDevice()));
        if (p5) {
            const display = window.bwMountCodeDisplay?.({console: true, output: ''});
            if (!ownsRequest()) { display?.close(); return; }
            request.display = display;
        }
        const python = lang === 'python' || lang === 'micropython';
        // Preserve the existing interactive board route until R4 provides the
        // shared worker/board bridge. It has no worker Stop guarantee; do not
        // silently replace its working board access with an empty worker stub.
        const legacySimulator = lang === 'javascript' && this.state.driverMode === 'simulator' &&
            !codeDocumentConversionRefusal(document, lang, code) &&
            /(^|[^.\w])prompt\s*\(/.test(code);
        this.setState(() => ownsRequest() ? {
            output: '', running: true, status: python ? this.L.stLoadingPy : '',
            codeSessionRunning: !legacySimulator, codeSessionDebugging: false, codeInput: null, codeInputValue: '',
            codeRunLabel: p5 ? 'Pascal-P5 1.4' : legacySimulator ? this.L.codeLegacySimulator :
                (python ? this.L.codeConsolePython : this.L.codeConsoleJs)
        } : null);
        if (!ownsRequest()) return;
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
        let debugError = null;
        const ownsSession = () => ownsRequest() && this._codeSession === session;
        const publishIde = () => {
            if (ownsSession() && ideHandle && ideAdapter) ideHandle.publish(ideAdapter.read());
        };
        request.releaseDebug = (publish = false) => {
            const adapter = ideAdapter;
            const handle = ideHandle;
            ideAdapter = null;
            ideHandle = null;
            try {
                adapter?.end();
                if (publish && ownsSession() && handle) handle.publish(adapter.read());
            } finally {
                handle?.release();
            }
        };
        const session = p5 ? createP5CodeSession({code, onOutput}) : createCodeExecutionSession({
            code,
            debug: pythonDebug,
            onDebugStop: publishIde,
            workerSource: async () => {
                if (!ownsSession()) return null;
                if (!python) return JAVASCRIPT_WORKER_SOURCE;
                const sources = await this.skulptSource();
                if (!ownsSession()) return null;
                this.setState(() => ownsSession() ? {status: ''} : null);
                return ownsSession() ? createPythonWorkerSource(sources) : null;
            },
            onOutput,
            onInput: input => {
                if (ownsRequest() && this._codeSession === session) this.setState(() =>
                    ownsRequest() && this._codeSession === session ? {codeInput: input, codeInputValue: ''} : null);
            }
        });
        if (!ownsRequest()) { session.dispose(); return; }
        this._codeSession = session;
        if (pythonDebug && session.debug) {
            // Console completion is independent of the lazy debugger adapter.
            Promise.resolve().then(() => ownsSession() ? this.loadCodeLineDebugAdapter() : null).then(adapterModule => {
                if (!adapterModule || !ownsSession()) return;
                const adapter = adapterModule.createLineEventIdeAdapter({debug: session.debug, breakpoints: pythonDebug.breakpoints,
                    source: this.codeSourceDebugIdentity(code, lang).id, route: request.route, onStop: () => session.stop()});
                if (!ownsSession()) { adapter.end(); return; }
                const handle = codeIdeSessionFor(request.vm).register(adapter);
                if (!ownsSession()) {
                    try { adapter.end(); } finally { handle.release(); }
                    return;
                }
                ideAdapter = adapter;
                ideHandle = handle;
                this.setState(() => ownsSession() ? {codeSessionDebugging: true} : null);
            }).catch(error => {
                if (!ownsSession()) return;
                debugError = error?.message || String(error);
                session.stop('debug-unavailable');
            });
        }
        const result = await session.promise;
        try { request.releaseDebug(true); } catch (error) {
            if (ownsSession()) debugError ||= error?.message || String(error);
        }
        // Academy grades retired attempts as stale using its own project and source identity.
        if (academyCheck) this.finishAcademyCheck(academyCheck, ownsSession() ? result : {status: 'stopped'});
        if (!ownsSession()) return;
        this._codeSession = null;
        const note = debugError || (result.status === 'timeout' ? this.L.codeTimeout :
            result.status === 'stopped' ? this.L.codeStopped :
                result.status === 'output-limit' ? this.L.codeOutputLimit : result.error);
        const output = result.output + (note ? `${result.output ? '\n' : ''}${note}` : '');
        request.display?.update({output});
        this.setState(() => ownsRequest() ? {
            output: output || this.L.codeNoOutput,
            running: false, status: '', codeSessionRunning: false, codeSessionDebugging: false, codeInput: null, codeInputValue: '', codeRunLabel: ''
        } : null);
    },

    /**
     * Run the BASIC listing on a real machine (floooh/chips core): a C64 on
     * open ROMs, or a CPC 6128 on ROMs the user loaded. The program is typed
     * in through the machine's keyboard path and RUN; the screen takes keys.
     */
    async runRetroMachine (profile, code, {cpcAssembly} = {}) {
        const spec = RETRO_PROFILES[profile];
        let roms = null;
        if (spec.machine === 'cpc6128' && !spec.open) {
            roms = storedCpcRoms();
            if (!roms) {
                this.setState({showCpcRomDialog: true});
                return;
            }
        }
        this.disposeCodeRun();
        const lang = cpcAssembly ? 'asm' : 'basic';
        const title = cpcAssembly ? 'Amstrad CPC 6128 · Z80' : this.basicProfileLabel(profile);
        const request = {vm: this.props.vm, lang, profile};
        const owner = this.state.basicEdition;
        const cpc = !cpcAssembly && profile === 'crispbasic-cpc' && owner?.key === this.state.codeDocument?.generationOptions?.exampleId &&
            !this.academyOwnsDocument() && owner?.cpc;
        const run = {request, session: null, controller: new AbortController()};
        this._retroSession = run;
        this._codeRunRequest = request;
        const owns = () => !this._unmounted && this._codeRunRequest === request;
        const frames = createFrameChannel();
        this.setState({running: true, codeSessionRunning: true, codeInput: null, codeInputValue: '', output: '',
            basicIsBbc: false, crispBasicActive: false, basicDiagnostic: null, cpcFrame: null,
            status: pickLocale(this.props.locale) === 'de' ? 'Maschine startet…' : 'Starting the machine…',
            codeRunLabel: title});
        recordDiagnostic('code', cpcAssembly ? 'ASM execution resolved' : 'BASIC execution resolved',
            {profile, machine: spec.machine, execution: 'chips'});
        try {
            if (!cpc && !roms) {
                roms = spec.machine === 'c64' ? await (spec.compact ? loadCompactC64Roms() : loadOpenC64Roms()) :
                    spec.compact ? await loadCompactCpcRoms() : await loadOpenCpcRoms();
            }
            if (!owns()) return;
            // The machine's screen is a Controller screen face; frames reach its
            // canvas through a channel, never through React state. Without a
            // Controller (an embedding without the GUI) the Code tab shows it.
            // A CPC Electron edition (#2668) renders through the same face.
            const face = spec.machine === 'c64' ? 'c64' : 'cpc';
            const de = pickLocale(this.props.locale) === 'de';
            // CPC editions: Escape closes learner work, and in fast mode every key is
            // a single tap (press + release) so accelerated firmware never sees a held key.
            const held = new Map();
            const release = this._retroScreenRelease = window.bwMountScreenSession?.({
                face, title, frames, keys: SCREEN_FACE_KEYS[face],
                help: spec.machine === 'c64' ? (de ?
                    'Klicke auf den Bildschirm und tippe; Esc ist RUN/STOP, Bild-auf ist RESTORE. Joystick schaltet Pfeiltasten und Leertaste auf den Joystick (Port 2 oder 1).' :
                    'Click the screen and type; Esc is RUN/STOP, Page Up is RESTORE. Joystick turns the arrow keys and Space into the joystick (port 2 or 1).') :
                    de ? 'Klicke auf den Bildschirm und tippe; Esc ist ESC. Joystick schaltet Pfeiltasten und Leertaste auf den Joystick.' :
                        'Click the screen and type; Esc is ESC. Joystick turns the arrow keys and Space into the joystick.',
                joystick: {ports: joystickPorts(spec.machine), set: (port, mask) => run.session?.joystick(port, mask)},
                keyDown: key => {
                    const machine = run.session;
                    if (!cpc) return machine?.keyDown(key);
                    if (!machine || held.has(key)) return;
                    if (key === 'Escape') machine.closeWork?.();
                    const tap = Boolean(this.state.cpcFast);
                    held.set(key, tap);
                    machine.keyDown(key);
                    if (tap) machine.keyUp(key);
                },
                keyUp: key => {
                    const machine = run.session;
                    if (!cpc) return machine?.keyUp(key);
                    const tapped = held.get(key);
                    if (!held.delete(key) || tapped || !owns()) return;
                    machine?.keyUp(key);
                }
            }) || null;
            const onFrame = frame => {
                if (!owns()) return;
                if (release) frames.publish(frame);
                else this.setState({cpcFrame: frame});
            };
            const slot = this.state.basicLearner || '1';
            const current = () => owns() && this.state.basicEdition === owner && this.state.basicLearner === slot &&
                this.electronLessonActive();
            const learner = cpc && owner.lesson?.cpc && code === owner.source && current() ?
                {book: this._z80Book, slot, current,
                    changed: () => this.setState({basicResults: this.electronResults(slot)})} : null;
            const session = cpc ?
                await import('../../lib/bw-basic/electron-cpc.js').then(({startCpcEdition}) => startCpcEdition({
                    edition: cpc, source: code, onFrame, signal: run.controller.signal, learner,
                    onWorkError: () => {
                        if (current()) this.setState({status: de ?
                            'CPC-Lernstand konnte nicht übertragen werden.' : 'Could not transfer CPC learner work.'});
                    },
                    german: de, fast: () => this.state.cpcFast,
                    // The screen face is the program's display; tag it with the loaded
                    // program so browser checks can follow CHAIN visits.
                    onLoad: name => {
                        if (owns()) document.querySelector('[data-testid="bw-screen-face"]')?.setAttribute('data-cpc-program', name);
                    }
                })) :
                await createRetroSession({profile, source: code, cpcAssembly, roms, onFrame});
            if (!owns()) {
                session.stop();
                return;
            }
            run.session = session;
            const tab = cpc && ['intro', 'piano', 'keyboard'].includes(cpc.id);
            this.setState({status: pickLocale(this.props.locale) === 'de' ?
                'Läuft. Klicke auf den Bildschirm, um zu tippen.' + (tab ? ' Pos1 für Tab.' : '') :
                'Running. Click the screen to type.' + (tab ? ' Use Home for Tab.' : '')});
            await session.promise;
        } catch (error) {
            if (owns()) {
                this.closeRetroScreen();
                this.setState({cpcFrame: null, status: this.L.stError(retroErrorMessage(error, pickLocale(this.props.locale)))});
            }
        } finally {
            run.session = null;
            if (owns()) {
                this._retroSession = null;
                if (!frames.latest) this.closeRetroScreen();
                this._codeRunRequest = null;
                this.setState({running: false, codeSessionRunning: false, codeRunLabel: ''});
            }
        }
    },

    async runCpcBasicSession (request, code, onFrame) {
        const ownsRequest = () => this.ownsCodeConsole(request);
        if (!ownsRequest()) return;
        const session = createCodeExecutionSession({
            code,
            workerSource: () => createCpcBasicWorkerSource(),
            keyboard: true,
            onFrame: frame => { if (ownsRequest() && this._codeSession === session) onFrame(frame); },
            onOutput: output => {
                if (ownsRequest() && this._codeSession === session) this.setState(() =>
                    ownsRequest() && this._codeSession === session ? {output} : null);
            },
            onInput: input => {
                if (ownsRequest() && this._codeSession === session) this.setState(() =>
                    ownsRequest() && this._codeSession === session ? {codeInput: input, codeInputValue: ''} : null);
            }
        });
        if (!ownsRequest()) { session.dispose(); return; }
        this._codeSession = session;
        const result = await session.promise;
        if (!ownsRequest() || this._codeSession !== session) return;
        this._codeSession = null;
        const note = result.status === 'timeout' ? this.L.codeTimeout :
            result.status === 'stopped' ? this.L.codeStopped :
                result.status === 'output-limit' ? this.L.codeOutputLimit : result.error;
        const output = result.output + (note ? `${result.output ? '\n' : ''}${note}` : '');
        this.setState(() => ownsRequest() ? {
            output: output || this.L.codeNoOutput,
            running: false, status: '', codeSessionRunning: false, codeInput: null, codeInputValue: '', codeRunLabel: ''
        } : null);
    },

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
    },

    async spikeCodeArena (run, name) {
        const deadline = Date.now() + 15000;
        while (run.current() && !window.__bwSpikeArena?.bridge && Date.now() < deadline) {
            await new Promise(resolve => setTimeout(resolve, 50));
        }
        if (!run.current()) return null;
        const pane = window.__bwSpikeArena?._pane;
        if (!pane?.bridge || pane.disposed) throw new Error(`Open the SPIKE arena before running ${name}`);
        return pane;
    },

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
    },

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
    },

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
    },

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
    },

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
    },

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
    },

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
    },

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
    },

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
    },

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
    },

    // Keep engine loading behind an overridable method so lifecycle tests can
    // hold the actual editor at the same asynchronous boundary as a cold tab.
    async loadCrispBasicRunner () {
        return import(/* webpackChunkName: "crispbasic-runner" */ '../../lib/crispbasic-runner.js');
    },

    async loadPdp11Disk (file, hosted = false) {
        const request = this._pdp11DiskRequest;
        if (!request || request.started) return;
        const current = () => !this._unmounted && this._pdp11DiskRequest === request &&
            this._codeRunRoute === request.selection && this.codeDevice() === PDP11_DEVICE;
        try {
            if ((!file && !hosted) || !current()) return;
            request.started = true;
            this.setState({pdp11DiskDownloading: hosted});
            const {signal} = request.controller;
            const disk = hosted ? await downloadPdp11Disk(signal) : await readPdp11Disk(file, signal);
            if (!current()) return;
            this._pdp11Disk = disk;
            this.setState({pdp11DiskLoaded: true, status: ''});
        } catch (error) {
            if (current()) this.setState({status: this.L.stError(error.message)});
        } finally {
            if (this._pdp11DiskRequest === request) {
                this._pdp11DiskRequest = null;
                if (!this._unmounted) this.setState({pdp11DiskDownloading: false});
            }
        }
    },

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
    },

    // Export the authored Pascal (Save code as… keeps the editable source) as
    // a desktop C project. The offline Pascual worker translates exactly the
    // text the project stores; the project and code document are only read.
    // Editing or Stop invalidates the translation, as in the standalone editor.
    async exportPascualDesktopC () {
        const {lang, busy, running} = this.state;
        if (busy || running || lang !== 'pascal') return;
        const source = this.activeCode();
        const vm = this.props.vm;
        const route = this._codeRunRoute;
        const controller = new AbortController();
        const matchesSource = () => this.state.lang === 'pascal' && this.activeCode() === source;
        const build = {signal: controller.signal, stopOnCodeStop: true, allowLanguageSwitch: true, matchesSource, abort: () => controller.abort()};
        this._libraryBuild = build;
        const isCurrent = () => !this._unmounted && !controller.signal.aborted && this._libraryBuild === build &&
            this.props.vm === vm && this._codeRunRoute === route && matchesSource();
        recordDiagnostic('code', 'pascual export started', {action: PASCUAL_EXPORT_ACTION, bytes: source.length});
        this.setState({busy: true, output: null, status: 'Pascual → desktop C · translating offline'});
        try {
            const exported = await exportPascalDesktopC({source, projectTitle: this.props.exportProjectTitle,
                signal: controller.signal});
            if (!isCurrent()) return;
            await downloadBlob(exported.filename, new Blob([exported.bytes], {type: 'application/zip'}),
                {isCurrent});
            if (!isCurrent()) return;
            recordDiagnostic('code', 'pascual export finished', {action: PASCUAL_EXPORT_ACTION, ...exported.receipt});
            this.setState({output: pascualExportSummary(exported), status: 'Pascual → desktop C · exported'});
        } catch (error) {
            recordDiagnostic('code', 'pascual export failed', {action: PASCUAL_EXPORT_ACTION, code: error.code,
                line: error.diagnostic?.line ?? null, column: error.diagnostic?.column ?? null});
            if (isCurrent()) this.setState({output: error.message, status: this.L.stError(error.diagnostic ?
                `Pascual translation failed at main.pas:${error.diagnostic.line ?? '?'}` : error.message)});
        } finally {
            this.finishLibraryBuild(build, isCurrent);
        }
    },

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
    },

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
    },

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
        const disk = !download && route.platform === 'pdpv7' ? this._pdp11Disk : null;
        if (!download && !keepConsole) this._ackConsoleUnmirror?.();
        const selection = this._codeRunRoute;
        const vm = this.props.vm;
        const buffers = this.state.buffers;
        const controller = new AbortController();
        const matchesSource = (state = this.state) => this.props.vm === vm && state.buffers === buffers &&
            state.lang === lang && (!disk || this._pdp11Disk === disk);
        const build = {stopOnCodeStop: !download, allowLanguageSwitch: true, signal: controller.signal,
            abort: () => controller.abort(), matchesSource};
        this._libraryBuild = build;
        const current = (state = this.state) => !this._unmounted && !build.signal.aborted &&
            this._codeRunRoute === selection && this.codeDevice() === device &&
            matchesSource(state);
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
            const compilerOptions = {signal: build.signal,
                onProgress: progress => {
                    if (progress?.event !== 'start' || progress.index !== 0 || !current()) return;
                    this.setState(state => this._libraryBuild === build && current(state) ?
                        {status: `${status} · ${this.L.stCompiling}`} : null);
                }};
            const compile = lineNumbers => compileAck(source, route, {...compilerOptions, pascalProvider,
                ...(lineNumbers && {lineNumbers})});
            // With breakpoints set, an EM22/EM44 program runs under em_int line
            // stops. A package without line information runs it plainly.
            let bytes = null;
            let lined = false;
            let nativeLined = false;
            let pascalDebug;
            if (this.ackNativeDebugRequested?.(route, download)) {
                try {
                    bytes = await compile(true);
                    nativeLined = true;
                } catch (error) {
                    if (error?.code !== 'UNSUPPORTED_OPTION') throw error;
                }
            } else if (this.ackEmDebugRequested?.(route, download)) {
                try {
                    const standalonePascal = lang === 'pascal' &&
                        (!pascalProvider || pascalProvider === 'standalone-pascal');
                    if (ackWasmHasPascalDebug && standalonePascal && route.platform === 'em44') {
                        const compiled = await compileAckPascalDebug(source, compilerOptions);
                        bytes = compiled.artifact;
                        if (compiled.pascalDebug.debugSymbols.procedures.every(procedure => Array.isArray(procedure.locals))) {
                            pascalDebug = compiled.pascalDebug;
                        }
                    } else {
                        bytes = await compile(true);
                    }
                    lined = true;
                } catch (error) {
                    if (error?.code !== 'UNSUPPORTED_OPTION') throw error;
                }
            }
            if (!current()) return;
            if (!bytes) bytes = await compile(false);
            if (!current()) return;
            if (!download && keepConsole) this._ackConsoleUnmirror?.();
            const format = ackArtifactFormat(route);
            const image = format === 'img' ? ackDiskImage(bytes) : bytes;
            if (download) {
                await downloadBlob(`ack-${route.platform}.${format}`, new Blob([image], {type: 'application/octet-stream'}),
                    {isCurrent: () => this._libraryBuild === build && current()});
            } else if (lined) {
                await this.runAckEmDebug(route, image, {source, lang, selection, signal: build.signal, current, pascalDebug});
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
    },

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
    },

    /**
     * Run an ACK program compiled with line information under em_int source
     * line stops. The Code tab's debugger owns it until the program ends or
     * Stop; the console shows the output up to the current stop.
     */
    async runAckEmDebug (route, image, {source, lang, file = ackEntryFile(lang),
        isAuthored = ackLineStopAuthored(lang), emText = null, pascalDebug,
        selection, signal, current}) {
        if (signal.aborted || !current()) return;
        const {createEmIdeAdapter, emModuleCodeLines} = await import('../../lib/bw-lang/em-ide-adapter.js');
        if (signal.aborted || !current()) return;
        const codeLines = emText === null ? null : emModuleCodeLines(emText);
        const identity = this.codeSourceDebugIdentity(source, lang);
        const decoder = new TextDecoder();
        const listeners = new Set();
        let output = '';
        let handle;
        let adapter;
        let session;
        let unmirror;
        let finish;
        const ended = new Promise(resolve => { finish = resolve; });
        const acquired = await createAckEmDebugSession(image, {file, source: identity, isAuthored, pascalDebug,
            onChange: () => {
                if (!session || !current()) return;
                if (handle) handle.publish(adapter.read());
                const next = decoder.decode(session.output.stdout) + decoder.decode(session.output.stderr);
                if (next !== output) {
                    output = next;
                    for (const listener of listeners) listener(output);
                }
            }});
        session = acquired.session;
        let released = false;
        const releaseSession = () => {
            if (released) return;
            released = true;
            acquired.release();
        };
        const clear = () => {
            if (this._ackConsoleUnmirror === clear) this._ackConsoleUnmirror = null;
            unmirror?.();
            unmirror = null;
            listeners.clear();
        };
        const abort = () => {
            clear();
            finish(null);
            releaseSession();
        };
        try {
            if (signal.aborted || !current()) return;
            this._ackConsoleUnmirror?.();
            unmirror = window.bwMirrorMachineTerminal?.({title: route.label, focusOnOpen: true,
                subscribe: listener => {
                    listeners.add(listener);
                    listener(output);
                    return () => listeners.delete(listener);
                }}, true);
            this._ackConsoleUnmirror = clear;
            if (signal.aborted || !current()) { clear(); return; }
            signal.addEventListener('abort', abort, {once: true});
            adapter = createEmIdeAdapter({session, source: identity.id, route: selection,
                onStopped: finish, codeLines});
            handle = codeIdeSessionFor(this.props.vm).register(adapter);
            if (signal.aborted || !current()) { clear(); return; }
            session.setBreakpoints(this.state.ideBreakpoints);
            this.setState({status: `${route.label} · debugging`});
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
            handle?.release();
            releaseSession();
        }
    },

    async runAckConsole (route, image, signal, current) {
        if (signal.aborted || !current()) return;
        this._ackConsoleUnmirror?.();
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
        if (signal.aborted || !current()) { clear(); return; }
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
    },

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
        const vm = this.props.vm;
        const build = new AbortController();
        build.stopOnCodeStop = !download;
        build.allowLanguageSwitch = true;
        build.matchesSource = () => this.props.vm === vm && this.state.lang === 'cowgol' && this.activeCode() === source;
        this._libraryBuild = build;
        const current = () => !this._unmounted && !build.signal.aborted && this._codeRunRoute === route &&
            this.codeDevice() === device && build.matchesSource();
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
                if (!current()) return;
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
                    await downloadBlob(linked.filename, new Blob([linked.bytes], {type: 'application/octet-stream'}),
                        {isCurrent: () => this._libraryBuild === build && current()});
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
                await downloadBlob(artifact.filename,
                    new Blob([artifact.bytes], {type: application ? 'application/wasm' : 'application/octet-stream'}),
                    {isCurrent: () => this._libraryBuild === build && current()});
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
    },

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
    },

    async runStagePseudocode () {
        if (this.state.busy || !this.activeCode().trim()) return;
        if (!await this.ensurePseudocodeMachine(this.codeDocumentSnapshot())) return;
        try {
            const device = this.currentDevice();
            recordDiagnostic('code', 'preparing Pseudocode', {machine: device || 'scratch-stage'});
            const runtime = this.props.vm.runtime;
            const example = this._lastCatalogExample;
            const ownerNames = exampleControllerNames(runtime, example);
            const controllerLayout = ownerNames.length ? serializeControllerPanel(runtime.controllerPanel) : runtime.stc?.controller;
            const hasController = Boolean(controllerLayout?.widgets?.length);
            const robotExample = this.activeRobotLabCodeExample?.();
            const applied = await this.compile({strict: true, scratchExample: !robotExample && !device && !hasController});
            if (!applied?.isCurrent()) {
                recordDiagnostic('code', 'Pseudocode launch superseded');
                return;
            }
            if (robotExample) {
                const isCurrent = () => applied.isCurrent() && this.activeRobotLabCodeExample() === robotExample;
                if (!isCurrent()) return;
                setCircuitView({fullWidth: true, dock: 'robots'});
                const result = await requestExampleHandoff(window, ROBOT_LAB_EVENTS.runCode, {
                    vm: this.props.vm, example: robotExample.id, isCurrent
                }, 'onResult', 'Open the Robots pane before running this example.');
                if (!result.ok && !result.cancelled && isCurrent()) {
                    this.setState({status: this.L.stError(result.error || 'The robot program did not start.')});
                }
                return;
            }
            const arcade = hasArcadeConsole(applied.stc?.device || device);
            if (hasController) {
                if (ownerNames.length) installControllerLayout(runtime, controllerLayout, {example, ownerNames});
                else this.restoreCodeExampleController(runtime, controllerLayout);
            }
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
    },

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
    },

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
        const build = {signal: controller.signal, abort: () => controller.abort(), matchesSource, allowLanguageSwitch: true, stopOnCodeStop: !download};
        this._libraryBuild = build;
        const current = (state = this.state) => !this._unmounted && !build.signal.aborted &&
            this._libraryBuild === build && this._codeRunRoute === codeRoute && !this.codeDevice() && matchesSource(state);
        const filename = basicFilename || 'editor.bas';
        this.setState({busy: true, status: this.L.basicEmCompiling(label), basicDiagnostic: null});
        try {
            const built = await prepareCompiledBasic({source, device: route.sourceTarget ?? target, filename, signal: build.signal});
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
    },

    async compileCrispBasic ({runOnBoard = false, chooseTarget = false, download = false} = {}) {
        const profile = this.selectedBasicProfile();
        if (this._unmounted || this.state.busy || this.state.running || this.state.basicResetting ||
            this.state.lang !== 'basic' || !(profile?.compiled || this.usesCrispBasicInterpreter(profile)) ||
            this.state.basicGenerationFailed) return;
        const source = this.activeCode();
        if (!source.trim() || this.basicGenerationPlaceholder(source)) return;
        const editorAtRequest = this.codeProblemContext();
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
                this.codeDevice() !== programDevice || !sameCodeProblemContext(editorAtRequest, this.codeProblemContext())) return;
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
        const problemTicket = this.beginCodeProblems();
        const request = this._basicCompileRequest = {controller, matchesSource, runOnBoard, problemTicket};
        const owns = () => !this._unmounted && this._basicCompileRequest === request;
        const current = (state = this.state) => owns() && matchesSource(state);
        const compileOnMachine = (code, target, format, language, extra) =>
            this.hostedCompileC(code, target, format, language, extra, signal);
        this.setState({busy: true, status: this.L.basicC99Compiling, basicDiagnostic: null, codeProblems: null});
        let problemStage = {producer: 'crispbasic-compiler', sourceKind: 'authored'};
        try {
            const prepare = basicCompilerTarget(device) === 'riscv32' ? prepareCrispBasicRiscv : prepareCompiledBasic;
            const built = await prepare({source, device, filename: compileState.basicFilename || 'editor.bas', signal});
            if (!current()) return;
            // Later failures belong to generated C, linking or transport. A C
            // line number is not an authored BASIC location without a source map.
            problemStage = {producer: 'generated-c', sourceKind: 'generated', filename: 'generated.c'};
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
            const targetDownload = download || sdkSource;
            if (targetDownload || document.lang === 'c') {
                const filename = targetDownload ? `${built.target}-basic.c` : 'compiled-basic.c';
                await this.saveBlob(built.c, filename, 'text/x-c', {allowBrowserShare: !targetDownload, isCurrent: current});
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
                this.setState(state => current(state) ? {status: diagnostic.message, basicDiagnostic: diagnostic,
                    ...(typeof error.log === 'string' && error.log ? {output: error.log} : {}),
                    ...this.codeProblemPatch(problemTicket, error, problemStage, state)} : null);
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
    },

    async runCrispBasic (code, display = null, connectCircuit = this.state.basicConnectCircuit, {screen = false} = {}) {
        if (this._unmounted || this._crispBasicRun || this._crispBasicReset || this.state.running) return;
        const epoch = this._crispBasicEpoch = (this._crispBasicEpoch || 0) + 1;
        const run = {source: code, filename: this.state.basicFilename || 'editor.bas', runner: null, cancelled: false};
        // The in-app interpreter draws into a Controller screen face that also
        // takes the keys INKEY$, GET and INPUT read; Circuit stays available.
        const onScreen = screen && !display;
        if (onScreen) {
            this.closeCrispBasicScreen();
            const send = text => {
                const active = this._crispBasicRun;
                if (active !== run || !run.runner || run.cancelled) return;
                try {
                    run.runner.writeInput(text);
                } catch (error) {
                    this.setState({basicInputError: error.message});
                }
            };
            display = globalThis.window?.bwMountCodeDisplay?.({vdu: true, output: '', inputMethod: null,
                title: this.basicProfileLabel('crispbasic'),
                keyboard: {
                    sendKey: send,
                    sendLine: line => send(`${line}\n`),
                    endInput: () => { if (this._crispBasicRun === run) this.endCrispBasicInput(); }
                }}) || null;
            this._crispBasicScreen = display;
        }
        const externalDisplay = Boolean(display && !onScreen);
        const useCircuit = !externalDisplay && connectCircuit;
        const standalone = !useCircuit && !externalDisplay;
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
            basicRawOutput: '', basicIsBbc: true, crispBasicActive: true, basicOnScreen: Boolean(onScreen && display),
            basicDirectKeys: false,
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
            // A filename or REM hook alone never authorizes access. Keep
            // the displayed, exported and diagnostic source free of counters.
            const lesson = this._starterLesson;
            let printer;
            let executable = code;
            if (lesson && standalone && lesson.source === code &&
                lesson.filename === run.filename && this.electronLessonActive()) {
                const {id, api} = lesson;
                const slot = this.state.basicLearner || '1';
                const book = this._starterBook;
                executable = api.learningSource(code, id, book.read(id, slot));
                printer = api.receiveProgress(id, values => {
                    if (!owns() || run.cancelled || this._starterLesson !== lesson) return;
                    book.write(id, slot, values);
                    this.setState({basicResults: values});
                });
            }
            run.runner = createCrispBasicRunner({...(printer ? {printer} : {}), ...(circuit ? {circuit} : {}), onEvent: event => {
                if (!owns() || run.cancelled) return;
                if (event.type === 'state' && (event.state === 'loading' || event.state === 'running')) {
                    this.setState(() => ownsOutcome() && !run.cancelled ? {
                        status: event.state === 'loading' ? this.L.basicCrispLoading : this.L.basicCrispRunning
                    } : null);
                    return;
                }
                if (event.type !== 'view') return;
                display?.update(onScreen ? {output: event.rawOutput, inputMethod: event.inputMethod} :
                    {output: event.rawOutput});
                // React may batch the final bytes with completion. The epoch
                // keeps those accepted bytes after the active run is cleared,
                // while Stop, Reset, a newer run and unmount revoke stale work.
                this.setState(() => ownsOutcome() && !run.cancelled ? {
                    output: event.output, basicRawOutput: event.rawOutput,
                    basicInputMethod: event.inputMethod,
                    // Keep the focused target mounted between key requests.
                    // INPUT returns to the ordinary line editor.
                    ...(event.inputMethod ? {basicDirectKeys: event.inputMethod === 'key'} : {})
                } : null);
            }});
            // Board leases and externally supplied displays use the shorter limit.
            const limits = standalone ? {timeoutMs: 600000, maxOutputBytes: 8 * 1024 * 1024} : {timeoutMs: 60000};
            const intro = !useCircuit && this.activeFullIntro();
            if (intro) {
                let first = true;
                result = await intro.run(code, {
                    ...limits,
                    current: () => owns() && !run.cancelled && this.activeFullIntro() === intro,
                    execute: (listing, options) => {
                        if (!first) this.setState(s => ({basicOutputRunId: s.basicOutputRunId + 1, basicRawOutput: '',
                            basicInputMethod: null, basicInputValue: '', basicInputError: ''}));
                        first = false;
                        return run.runner.run(listing, {...options, interactive: true});
                    }
                });
            } else {
                result = await run.runner.run(executable, {filename: run.filename, interactive: true, ...limits});
            }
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
                if (onScreen && !run.cancelled) display?.update({keyboard: null, inputMethod: null});
                const error = failure || (result && result.error);
                let status = this.L.basicCrispError;
                if (!failure && result) {
                    if (result.status === 'completed') status = this.L.basicCrispCompleted(result.exitCode);
                    else if (result.status === 'cancelled') status = this.L.basicCrispStopped;
                    else if (result.status === 'timeout') status = standalone ?
                        this.L.basicActivityTimeout : this.L.basicCrispTimeout;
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
    },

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
    },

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
    },

    /**
     * Run a Brickwright I/O CrispBASIC artifact against the loaded Arduino Uno
     * circuit: the worker's pin calls reach the circuit solver through the
     * shared CrispBASIC circuit session, and output shows in Controller.
     */
    async runCrispBasicWasmCircuit (artifact, circuit) {
        this.disposeCodeRun();
        const abort = new AbortController();
        const {signal} = abort;
        let display, session, invalidation;
        const run = {active: true, session: {
            stop: () => abort.abort(),
            dispose: () => {
                abort.abort();
                display?.close();
            }
        }};
        const owns = () => !this._unmounted && this._crispSdlRun === run;
        this._crispSdlRun = run;
        this.setState({running: true, codeSessionRunning: true, output: null, status: 'Connecting Wasm to the Circuit…',
            codeRunLabel: 'CrispBASIC Wasm · Circuit'});
        let status;
        try {
            const asset = file => new URL(`static/${file}.mjs`, document.baseURI).href;
            const [{runCircuitWasm}, {SimulationError}] = await Promise.all([
                import(/* webpackIgnore: true */ asset('crispbasic-sdl/circuit-client')),
                import(/* webpackIgnore: true */ asset('crispbasic/src/simulation-host'))
            ]);
            signal.throwIfAborted();
            session = await createCrispBasicCircuitSession({...circuit, signal, onInvalidate: error => {
                invalidation = error;
                abort.abort();
            }});
            signal.throwIfAborted();
            const host = session.createHost({signal}, SimulationError);
            display = window.bwMountCodeDisplay?.({vdu: true, output: ''});
            if (!display) throw new Error('The Controller display is unavailable.');
            this.setState({status: 'Compiled BASIC is running on the Circuit.'});
            const decoder = new TextDecoder();
            let output = '';
            const exitCode = await runCircuitWasm(artifact.bytes, host, {signal, onOutput: bytes => {
                output += decoder.decode(bytes, {stream: true});
                display.update({output});
            }});
            display.update({output: output + decoder.decode()});
            status = this.L.basicCrispCompleted(exitCode);
        } catch (error) {
            status = invalidation ? this.L.stError(invalidation.message) :
                signal.aborted ? this.L.codeStopped : this.L.stError(error.message);
        } finally {
            run.active = false;
            try { await session?.whenDisposed(); } catch (error) { status = this.L.stError(error.message); }
            if (owns()) {
                this._crispSdlRun = null;
                this.setState({running: false, codeSessionRunning: false, codeRunLabel: '', status});
            }
        }
    },

    /**
     * Build the edited CrispBASIC SDL listing into Wasm on the configured
     * compiler service, then run it in Controller Widgets or download it.
     * An unchanged source reuses the artifact already built for its target.
     */
    async buildEditorCrispBasicWasm (target, download, {arcade = false} = {}) {
        if (this._crispWasmBuild || this.state.running || this.state.busy || !crispBasicWasmBuildAvailable() ||
            this.selectedBasicProfile()?.id !== 'crispbasic-sdl') return;
        const source = this.activeCode();
        let circuit = null;
        if (!download && target === 'wasm32-brickwright') {
            try {
                const runtime = this.props.vm?.runtime;
                const board = runtime?.circuitBoard;
                if (!globalThis.crossOriginIsolated || typeof SharedArrayBuffer !== 'function') {
                    throw new Error('Compiled Circuit runs need an isolated host.');
                }
                if (!board || resolveCrispBasicPinMap(board).controller.kind !== 'arduino_uno') {
                    throw new Error('Load a circuit with one Arduino Uno to run compiled BASIC.');
                }
                circuit = {runtime, expectedBoard: board, expectedParts: board.parts, expectedNets: board.getNets()};
            } catch (error) {
                this.setState({status: this.L.stError(error.message)});
                return;
            }
        }
        const request = {abort: new AbortController()};
        recordDiagnostic('crispbasic', 'Wasm build requested', {target, download});
        this._crispWasmBuild = request;
        this.setState({busy: true, codeSessionRunning: true, status: pickLocale(this.props.locale) === 'de' ?
            'CrispBASIC-Wasm wird gebaut…' : 'Building CrispBASIC Wasm…'});
        const owns = () => !this._unmounted && this._crispWasmBuild === request;
        try {
            const cached = this._crispWasmArtifact;
            const artifact = cached?.source === source && cached.target === target ? cached :
                await buildCrispBasicWasm(source, target, {signal: request.abort.signal});
            if (!owns()) return;
            if (this.activeCode() !== source || this.selectedBasicProfile()?.id !== 'crispbasic-sdl') {
                this.setState({status: 'BASIC source or profile changed during the build.'});
                return;
            }
            recordDiagnostic('crispbasic', 'Wasm artifact ready', {target, bytes: artifact.bytes.length});
            this._crispWasmArtifact = {...artifact, source};
            if (download) {
                await downloadBlob(`crispbasic-${target}.wasm`, new Blob([artifact.bytes], {type: 'application/wasm'}));
                if (owns()) this.setState({status: 'CrispBASIC Wasm downloaded.'});
            } else {
                this._crispWasmBuild = null;
                this.setState({busy: false, codeSessionRunning: false});
                if (circuit) await this.runCrispBasicWasmCircuit(artifact, circuit);
                else this.mountCompiledWasmApplication(artifact.bytes, {name: `crispbasic-${target}.wasm`,
                    mode: 'graphics', source, arcade});
            }
        } catch (error) {
            if (owns()) this.setState({status: this.L.stError(error.message)});
        } finally {
            if (owns()) {
                this._crispWasmBuild = null;
                this.setState({busy: false, codeSessionRunning: false});
            }
        }
    },

    /**
     * Download a standalone BBCSDL web page: the CrispBASIC SDL listing, or a
     * green-flag pen drawing projected from Pseudocode into BBC BASIC.
     */
    async exportCrispBasicSdl (fromPseudocode = false) {
        const source = this.activeCode();
        const title = this.props.projectTitle || 'CrispBASIC';
        try {
            let code = source;
            if (fromPseudocode) {
                const [lib, {emitSdlPenDrawing}] = await Promise.all([
                    this.lib(), import('../../lib/sb3-creator-game-sdl.js')
                ]);
                const creator = new lib.default();
                creator.parse(source);
                if (creator.warnings?.length) throw new Error(creator.warnings.join(' · '));
                code = emitSdlPenDrawing(creator.project);
            }
            const url = new URL('static/crispbasic-sdl/program.mjs', document.baseURI).href;
            const {makeStandaloneSdl} = await import(/* webpackIgnore: true */ url);
            const intro = !fromPseudocode && this.activeFullIntro();
            const html = await makeStandaloneSdl(intro ? intro.sdl(code) : code, title);
            await downloadBlob(fromPseudocode ? 'pen-drawing-sdl.html' : 'crispbasic-sdl.html',
                new Blob([html], {type: 'text/html;charset=utf-8'}));
        } catch (error) {
            if (!this._unmounted) this.setState({status: this.L.stError(error.message)});
        }
    },

    async resetCrispBasic () {
        if (this._crispBasicReset || this._unmounted) return;
        const reset = this._crispBasicReset = {};
        this.closeCrispBasicScreen();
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
    },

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
    },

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
    },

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
    },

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
    },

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
    },

    async runGuestBasic (source, profile) {
        if (this.state.busy || this.state.running || this._unmounted || !remoteMachineImagesAllowed()) return;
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
    },

    async runCompiledBoardBasic () {
        const device = this.codeDevice();
        const source = this.activeCode();
        const isEsp8266 = esp8266BasicRunAvailable(device);
        if ((!isEsp8266 && !avrBasicRunAvailable(device)) || !source.trim() || this.state.basicGenerationFailed ||
            this.basicGenerationPlaceholder(source)) return;
        const circuit = isEsp8266 ? null : this.activeVisualSketchCircuit();
        const build = this.beginCodeBuild(() => this.activeCode(), {allowLanguageSwitch: true});
        if (!build) return;
        this._codeBuild.stopOnCodeStop = true;
        recordDiagnostic('code', 'BASIC execution resolved', {profile: this.selectedBasicProfile()?.id,
            machine: device, execution: isEsp8266 ? 'esp8266-open-runtime' : 'avr-board-hex'});
        this.setState({busy: true, status: this.L.basicC99Compiling, output: null, basicDiagnostic: null});
        try {
            const built = isEsp8266 ? await buildEsp8266BasicFirmware(source, build.signal) :
                await buildAvrBasicFirmware(source, device, build.signal, {lines: true});
            if (build.current()) circuit?.check();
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
            if (circuit) {
                detail.keepCircuitView = true;
                detail.firmware = {...detail.firmware, focusController: false,
                    wiredBoard: circuit.board, wiredCircuitCurrent: circuit.isCurrent};
                setCircuitView({fullWidth: true, dock: 'off'});
            } else {
                showDebuggerOnStage({storage: globalThis.localStorage, dispatch: (key, value) =>
                    window.dispatchEvent(new CustomEvent('bw-settings-change', {detail: {key, value}}))});
            }
            this.deliverAssembly(detail, null, '');
        } catch (error) {
            if (!build.finish()) return;
            const diagnostic = this.crispBasicDiagnostic(error, this.state.basicFilename || 'editor.bas');
            this.setState({busy: false, status: diagnostic.message, basicDiagnostic: diagnostic});
            this.setHighlightedLine(diagnostic.line);
        }
    },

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
    },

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
    },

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
    },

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
    },

    async loadCatalogExample (ex, deviceOverride, options = {}) {
        const {useAuthoredTarget = false, stageTarget = false, request = this.beginCodeExampleSelection()} = options;
        const isCurrent = () => this.ownsCodeExampleSelection(request);
        const {signal} = request.controller;
        let device = resolveCodeTarget(this._normDevice(deviceOverride)) || null;
        const authored = resolveCodeTarget(this._normDevice(ex.authored || ex.device || ex.machine));
        if (!device && !stageTarget && ex.kind === 'full') device = authored || null;
        if (!device && !stageTarget && !useAuthoredTarget) device = this.currentDevice();
        let readyToRun = false;
        request.busy = true;
        this.setState({showCatalog: false, busy: true, status: ''});
        try {
            const res = await fetch(`examples/${ex.files.program}`, {signal});
            if (!res.ok) throw new Error(`program: HTTP ${res.status}`);
            let src = await res.text();
            if (!isCurrent()) return;
            const sourceDevice = codeTargetFromSource('pseudocode', src);
            if (stageTarget && sourceDevice) throw new Error(`The example "${ex.id}" requires ${sourceDevice.toUpperCase()}.`);
            const exDevice = sourceDevice || (!stageTarget && authored) || null;
            if (ex.files.circuit && src.split(/\r?\n/).every(line => /^\s*(?:#.*)?$/.test(line))) {
                const outcome = await requestExampleHandoff(window, 'bw-start-journey', {
                    id: `code-example:${ex.id}`, exampleId: ex.id, mode: 'circuit-only',
                    device, galleryRequest: request.galleryRequest, isCurrent, signal
                });
                if (!isCurrent()) return false;
                if (outcome.error) throw new Error(outcome.error);
                if (outcome.ok) this.revealCodeExampleOutput('pseudocode', '', true);
                return outcome.ok === true;
            }
            if (ex.files.rom && ex.files.circuit && /^(eater6502|6502|w65c02)$/.test(exDevice) &&
                (!device || device === exDevice)) {
                // The wired loader owns the circuit, faceplate and ROM once
                // it accepts this selection.
                const outcome = await requestExampleHandoff(window, 'bw-open-wired-machine-example',
                    {example: ex, isCurrent, signal}, 'complete');
                if (!isCurrent()) return false;
                if (outcome.error) throw new Error(outcome.error);
                this.setState({status: ''});
                return outcome.ok === true;
            }
            const initialDevice = exDevice || device;
            if (initialDevice && !sourceDevice) src = `DEVICE ${initialDevice.toUpperCase()}\n${src}`;
            let warnings = [];
            if (device && exDevice && exDevice !== device) {
                const SB3Creator = (await this.lib()).default;
                if (!isCurrent()) return;
                const result = SB3Creator.retargetPseudocode?.(src, device);
                if (!result?.ok) {
                    const reason = result?.reasons?.join('; ') || 'No compatible pin mapping is available.';
                    throw new Error(`Cannot load "${ex.id}" for ${device}: ${reason}`);
                }
                src = result.pseudocode;
                warnings = result.warnings || [];
            }
            const resolvedBench = resolveExampleBench(ex, device, exDevice);
            if (resolvedBench.error) throw new Error(resolvedBench.error);
            const bench = resolvedBench.path && {
                benchPath: resolvedBench.path, exampleId: ex.id, device: device || exDevice, isCurrent, signal,
                galleryRequest: request.galleryRequest, openInstruments: ex.openInstruments === true,
                data: await fetchExampleBench(resolvedBench.path, {signal, fetcher: fetch})
            };
            if (!isCurrent()) return false;
            const title = typeof ex.title === 'string' ? ex.title :
                ex.title?.[pickLocale(this.props.locale)] || ex.title?.en || ex.id;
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
            if (typeof window !== 'undefined') delete window.__bwExampleBench;
            if (!await this.compileCodeExample(request, {scratchExample: !device && !exDevice && !ex.files.controller})) return;
            if (bench && typeof window !== 'undefined') {
                this.announceMachineChange?.();
                this.setState({busy: true});
                const result = await requestExampleHandoff(window, 'bw-example-bench', bench);
                if (!isCurrent()) return false;
                if (result.error) throw new Error(result.error);
                if (!result.ok) return false;
                window.__bwExampleBench = {benchPath: bench.benchPath, exampleId: bench.exampleId, device: bench.device};
            } else if (!bench) {
                await this.retireStaleTrainers(device || exDevice || null, isCurrent);
                if (!isCurrent()) return;
                // No circuit of its own: what an earlier example left in Circuit goes,
                // unless PIN/PART lines build the example's own bench when it compiles.
                const ownBench = /^[ \t]*(?:PIN|PART)\s+/im.test(src);
                const live = this.props.vm?.runtime?.circuitModel?.toJSON?.();
                const next = !ownBench && live && exampleCircuitWithoutBench(device || exDevice || null, live);
                if (next && typeof window !== 'undefined') {
                    this.announceMachineChange?.();
                    window.dispatchEvent(new CustomEvent('bw-load-circuit-data', {detail: {data: next}}));
                }
            }
            let hasController = false;
            if (ex.files.controller) {
                this.setState({busy: true});
                hasController = await this.applyCodeExampleController(ex, request);
            }
            if (!isCurrent()) return false;
            this.revealCodeExampleOutput('pseudocode', src, Boolean(bench), hasController, {machine: device || exDevice});
            readyToRun = true;
            return true;
        } catch (error) {
            if (isCurrent()) {
                request.error = error;
                this.setState({status: this.L.stError(error.message)});
            }
        } finally {
            if (!readyToRun) request.runAfterLoad = false;
            this.finishCodeExampleSelection(request);
        }
    },

    async applyCodeExampleController (example, request) {
        const runtime = request.vm?.runtime;
        const panel = runtime?.controllerPanel;
        const current = state => this.ownsCodeExampleSelection(request, state) &&
            request.vm?.runtime === runtime && runtime?.controllerPanel === panel;
        const notice = message => this.setState(state => current(state) ?
            {status: [state.status, message].filter(Boolean).join(' · ')} : null);
        try {
            const res = await fetch(`examples/${example.files.controller}`, {signal: request.controller.signal});
            if (!res.ok) throw new Error(`Controller layout HTTP ${res.status}`);
            const layout = await res.json();
            if (!current()) return false;
            const result = installControllerLayout(runtime, layout, {example});
            if (result.warning) notice(result.warning);
            return result.applied;
        } catch (error) {
            if (current()) notice(this.L.stError(error.message));
            return false;
        }
    },

    async loadExample (key, options = {}) {
        const {deviceOverride, useAuthoredTarget = false, strictTarget = false,
            request = this.beginCodeExampleSelection()} = options;
        try {
            const loaded = key && (await this._loadBundledExamples());
            const src = loaded && loaded[key];
            if (!this.ownsCodeExampleSelection(request)) return;
            if (!src) throw new Error(`The example "${key}" could not be loaded.`);
            const device = deviceOverride ?? (useAuthoredTarget ? null : this.currentDevice());
            const exampleDevice = codeTargetFromSource('pseudocode', src);
            if (strictTarget && !device && exampleDevice) throw new Error(`The example "${key}" requires ${exampleDevice}.`);
            let source = device && !exampleDevice ? `DEVICE ${device.toUpperCase()}\n${src}` : src;
            let status = '';
            if (device && exampleDevice && device !== exampleDevice) {
                const SB3Creator = (await this.lib()).default;
                if (!this.ownsCodeExampleSelection(request)) return;
                if (!SB3Creator.RETARGET_POOLS?.[device] && !/^[ \t]*(?:PIN|PART)\s+/im.test(src)) {
                    source = src.replace(/^[ \t]*DEVICE[ \t]+[\w-]+.*$/im, `DEVICE ${device.toUpperCase()}`);
                } else {
                    const result = SB3Creator.retargetPseudocode?.(src, device);
                    if (result?.ok) {
                        source = result.pseudocode;
                        status = (result.warnings || []).join('; ');
                    } else {
                        const reason = result?.reasons?.join('; ') || 'No compatible pin mapping is available.';
                        if (strictTarget) throw new Error(`Cannot load "${key}" for ${device}: ${reason}`);
                        status = `Loaded for ${exampleDevice} (cannot retarget to ${device}: ${reason})`;
                    }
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
            if (this.ownsCodeExampleSelection(request)) {
                request.error = error;
                this.setState({status: this.L.stError(error.message)});
            }
            return false;
        } finally {
            this.finishCodeExampleSelection(request);
        }
    },

    async handleFiles (event) {
        const input = event.target;
        const files = Array.from(input.files || []);
        input.value = '';
        if (!files.length) return;
        const {vm} = this.props;
        const stage = vm.runtime.getTargetForStage();
        const {buffers} = this.state;
        const route = this._codeRunRoute;
        const results = await Promise.allSettled(files.map(async file => {
            if (!/\.svg$/i.test(file.name) && file.type !== 'image/svg+xml') throw new Error('Expected an SVG file.');
            const svg = await file.text();
            const parsed = new DOMParser().parseFromString(svg, 'image/svg+xml');
            const root = parsed.documentElement;
            if (root?.localName !== 'svg' || (root.namespaceURI && root.namespaceURI !== 'http://www.w3.org/2000/svg') ||
                parsed.querySelector('parsererror')) throw new Error('Invalid SVG document.');
            return {sprite: '', filename: file.name, svg, mode: 'replace'};
        }));
        if (this._unmounted || this.props.vm !== vm) return;
        this.setState(state => {
            if (this._unmounted || this.props.vm !== vm || vm.runtime.getTargetForStage() !== stage ||
                state.buffers !== buffers || this._codeRunRoute !== route) return null;
            const uploads = [];
            const errors = [];
            results.forEach((result, index) => {
                if (result.status === 'fulfilled') uploads.push(result.value);
                else errors.push(`${files[index].name}: ${result.reason?.message || String(result.reason)}`);
            });
            return {uploads: [...state.uploads, ...uploads],
                ...(errors.length && {status: this.L.stError(errors.join(' · '))})};
        });
    },

    // The Blocks route lets supported hardware run the program through its normal debugger.
    async runViaBlocksOnDevice () {
        const result = await this.compile();
        if (result?.isCurrent() && this.state.conversionReport?.preserved) showCircuitDebugger();
    },

    async compile ({strict = false, pseudocode = null, scratchExample = false, preserveHistory = false, sourceIsCurrent,
        exampleSelection = null} = {}) {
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
        const problemTicket = this.beginCodeProblems();
        this.setState({busy: true, status: this.L.stCompiling, codeProblems: null});
        const pending = this._animationImport;
        const uploads = this.state.uploads;
        const appliedUploads = new Set();
        const stage = this.props.vm.runtime.getTargetForStage();
        const activeAtStart = this.activeCode();
        let problemStage = {producer: lang === 'python' ? 'python-to-blocks' : 'to-blocks', sourceKind: 'authored'};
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
            const authoredPseudocode = languageAtStart === 'pseudocode' && lang === 'pseudocode' && source === activeAtStart;
            problemStage = {producer: 'pseudocode-to-blocks', sourceKind: authoredPseudocode ? 'authored' : 'generated',
                ...(!authoredPseudocode ? {filename: 'generated.bw'} : {})};
            creator.parse(source);
            const circuitDeclaration = creator.project.stc;
            const pinSpelling = SB3Creator.PIN_SPELLING?.[codeTargetFromSource('pseudocode', source)];
            if (pinSpelling && circuitDeclaration) {
                for (const part of circuitDeclaration.parts || []) {
                    const invalid = (part.claims || []).find(pin => typeof pin === 'string' && !pinSpelling[0].test(pin));
                    if (invalid) throw new Error(`${part.name}: ${invalid} is unavailable on ${circuitDeclaration.device}. Use ${pinSpelling[1]}.`);
                }
            }
            problemStage = {producer: 'to-blocks', sourceKind: 'unknown'};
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
            let finishExample;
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
                if (exampleSelection) finishExample = this.ownCodeExampleConversion(exampleSelection, update, state);
                return update;
            }, () => {
                finishExample?.();
                resolve();
            }));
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
            publishEditor(state => ({status: this.L.stError(failure.message),
                ...this.codeProblemPatch(problemTicket, e, problemStage, state), conversionReport: {
                direction: `${LANG_LABEL[lang] || lang} → Blocks`, preserved: false,
                changed: [], unsupported: failure.issues,
                ...(failure.diagnostics ? {diagnostics: failure.diagnostics, sourceSpan: failure.sourceSpan,
                    code: failure.code} : {})
            }}));
            if (strict) throw e;
        } finally {
            // React may apply this updater after a newer conversion starts.
            this.setState(state => ownsConversion() ? {
                busy: false,
                ...(sourceIsCurrent?.() === false && state.status === this.L.stCompiling ? {status: ''} : {})
            } : null);
        }
    },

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
    },

    async loadCodeExampleLibrary () {
        if (this._unmounted) return;
        this.loadCatalog();
        if (this._exampleLibraryLoading) return this._exampleLibraryLoading;
        if (this.state.codeExampleLibrary?.bundledReady) return;
        const cached = this.state.codeExampleLibrary;
        this.setState({codeExampleLibraryError: ''});
        const core = cached ? Promise.resolve(cached) :
            import(/* webpackChunkName: "code-example-library" */ '../../lib/code-example-library.js').then(library => {
                if (!this._unmounted) this.setState({codeExampleLibrary: {...library, existing: []}});
                return library;
            });
        this._exampleLibraryLoading = Promise.all([core, this._loadBundledExamples()]).then(([library, bundled]) => {
            if (this._unmounted || !bundled) return;
            const existing = GROUPS.flatMap(group => group.items).filter(([id]) => bundled[id]).map(([id, title]) => {
                const machine = codeTargetFromSource('pseudocode', bundled[id]);
                return {id, key: `bundled:${id}`, title, language: 'pseudocode', origin: 'bundled',
                    ...(machine ? {machine} : {surfaces: ['stage']})};
            });
            this.setState({codeExampleLibrary: {...library, existing, bundledReady: true}});
        }).catch(error => {
            if (!this._unmounted) this.setState({codeExampleLibraryError: error.message});
        }).finally(() => { this._exampleLibraryLoading = null; });
        return this._exampleLibraryLoading;
    },

    async openTrainerCodeExample (example, {isCurrent, signal, galleryRequest, onBench}) {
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
        const loadBench = async id => {
            // The bench is a project load this selection started: it replaces
            // the buffers and the route, which must not disown the selection.
            onBench?.('loading');
            let result;
            try {
                result = await requestExampleHandoff(window, 'bw-start-journey', {
                    id: `code-example:${id}`, exampleId: id, mode: 'circuit-only', signal, galleryRequest,
                    isCurrent: () => isCurrent() && ownsDraft(), keepCp1Draft: trainer === 'cp1'
                });
            } finally { onBench?.(result?.ok ? 'loaded' : null); }
            if (result.error) throw new Error(result.error);
            return result.ok;
        };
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
    },

    async chooseCodeExample (example, selectedMachine, circuitRequest, fromPicker = false) {
        const locale = pickLocale(this.props.locale);
        const unavailable = example.requires === 'isolated-sdl' && this.exampleUnavailable?.(example);
        if (unavailable) {
            if (circuitRequest || fromPicker) throw new Error(unavailable);
            this.setState({status: this.L.stError(unavailable)});
            return false;
        }
        const request = this.beginCodeExampleSelection();
        request.fromPicker = fromPicker;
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
        request.galleryRequest = galleryRequest;
        const openCircuit = async (exampleId, options) => {
            const result = await requestExampleHandoff(window, 'bw-start-journey', {
                id: `code-example:${example.id}`, exampleId, mode: 'circuit-only', isCurrent, signal, galleryRequest, ...options
            });
            if (result.error) throw new Error(result.error);
            return result.ok;
        };
        let library;
        try {
            library = this.state.codeExampleLibrary ||
                await import(/* webpackChunkName: "code-example-library" */ '../../lib/code-example-library.js');
        } catch (error) {
            if (isCurrent()) {
                this.setState({status: this.L.stError(error.message)});
                if (fromPicker) throw error;
            }
            return false;
        }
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
            !currentMachine && selectedProfile?.browser && (!exampleProfile || exampleProfile === selectedProfile.id);
        const exampleMachine = standaloneExample ? currentMachine :
            library.resolveCodeExampleTarget(example, selectedMachine, currentMachine);
        if (!library.codeExampleAcceptsTarget(example, selectedMachine)) {
            const message = locale === 'de' ? 'Dieses Beispiel ist für die ausgewählte Maschine nicht verfügbar.' :
                'This example is unavailable for the selected machine.';
            if (circuitRequest || fromPicker) throw new Error(message);
            this.setState({status: this.L.stError(message)});
            return false;
        }
        const catalogCircuit = isDrawingOnlyExample(example);
        const changesTarget = !catalogCircuit && (example.resource || example.source != null || example.files?.program || example.origin === 'bundled') &&
            exampleMachine !== currentMachine;
        if (changesTarget && !example.resource) {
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
        if (!example.resource && exampleProfile && selectedProfile && exampleProfile !== selectedProfile.id) {
            const profile = this.basicProfileLabel(exampleProfile);
            const prompt = locale === 'de' ? `„${title}“ benötigt das Profil ${profile}. Profil wechseln und Beispiel laden?` :
                `“${title}” uses the ${profile} profile. Switch profiles and load the example?`;
            if (!await confirmAsync(prompt) || !isCurrent()) return;
        }
        recordDiagnostic('examples', 'loading variant', {operation, origin: example.origin || 'source',
            example: example.id, machine: exampleMachine || 'scratch-stage'});
        if (!fromPicker) this.setState({actionsOpen: false, showCatalogFull: false, quickExamplesOpen: false});
        try {
            if (catalogCircuit || (example.files?.circuit && !example.files?.program)) {
                if (!await openCircuit(example.id, {device: exampleMachine}) || !isCurrent()) return false;
                this.revealCodeExampleOutput('pseudocode', '', true);
                return true;
            }
            if (example.origin === 'bundled' || example.files?.program) {
                if (example.origin === 'bundled') {
                    const loaded = await this.loadExample(example.id, {
                        deviceOverride: exampleMachine, useAuthoredTarget: !exampleMachine, strictTarget: true, request
                    });
                    if ((circuitRequest || fromPicker) && request.error && isCurrent()) throw request.error;
                    return loaded;
                }
                const loaded = await this.loadCatalogExample(example, exampleMachine, {
                    useAuthoredTarget: !exampleMachine, stageTarget: library.codeExampleAcceptsTarget(example, 'stage') &&
                        !exampleMachine, request
                });
                if ((circuitRequest || fromPicker) && request.error && isCurrent()) throw request.error;
                return loaded;
            }
            if (example.origin === 'cad') {
                try {
                    const outcome = await requestExampleHandoff(window, 'bw-open-cad-code-example', {
                        id: example.id, signal, isCurrent, onCommit: () => { request.loadingCadProject = true; }
                    }, 'onResult', 'The CAD robot project loader is unavailable.');
                    if (outcome.error && isCurrent()) throw new Error(outcome.error);
                    return outcome.ok;
                } finally {
                    if (request.loadingCadProject) {
                        request.loadingCadProject = false;
                        request.buffers = this.state.buffers;
                        request.route = this._codeRunRoute;
                    }
                }
            }
            if (example.origin === 'robots') {
                request.robotLab = true;
                const outcome = await requestExampleHandoff(window, ROBOT_LAB_EVENTS.open, {
                    example: example.id, device: exampleMachine, signal, isCurrent, dock: 'robots',
                    applySource: async (patch, ownsRobotScene) => {
                        const applied = await this.applyCodeExamplePatch(request, {
                            ...patch, codeExampleTitle: title, libraryTarget: null, libraryProgram: null,
                            picoBasicMachine: null, basicProfileDevice: null,
                            cp1Active: false, cardiacActive: false, kim1Active: false, microtronicActive: false
                        }, ownsRobotScene);
                        if (!applied || !ownsRobotScene()) return false;
                        this.leaveCardiac();
                        this.leaveCp1();
                        this.disposeCodeRun();
                        this.replaceCatalogExample();
                        this.publishGameControls(null);
                        delete window.__bwExampleBench;
                        return true;
                    }
                }, 'onResult', 'The Robot Lab example loader is unavailable.');
                if (!isCurrent()) return false;
                if (outcome.error) throw new Error(outcome.error);
                if (!outcome.ok) return false;
                request.robotLab = false;
                if (this.state.lang === 'pseudocode') {
                    this._robotLabCodeExample = {id: example.id, title, vm: this.props.vm,
                        runtime: this.props.vm?.runtime, target: this.state.codeDocument?.target};
                }
                return true;
            }
            if (['cp1', 'cardiac', 'kim1', 'microtronic'].includes(example.language)) {
                const trainerMachine = example.language === 'cp1' ? 'kosmos-cp1' : example.language;
                if (trainerMachine !== this.activeTrainer()) request.trainerMachine = trainerMachine;
                const onBench = phase => {
                    if (this._codeExampleSelection !== request) return;
                    request.trainerBench = phase;
                    if (phase === 'loaded') request.buffers = this.state.buffers;
                };
                if (!await this.openTrainerCodeExample(example, {isCurrent, signal, galleryRequest, onBench}) ||
                    !isCurrent()) {
                    recordDiagnostic('examples', 'trainer example not loaded', {example: example.id,
                        machine: trainerMachine, route: this._codeRunRoute?.machine, current: isCurrent()});
                    return;
                }
                this.setState({codeExampleTitle: title});
                this.props.dispatch(setProjectTitle(title));
                return true;
            }
            let resourceState;
            if (example.resource) {
                request.learner = this.state.basicLearner || '1';
                const previous = this.state.codeDocument;
                const idle = () => isCurrent() && this.state.codeDocument === previous &&
                    this.activeCodeMachine() === currentMachine && (!selectedProfile || this.selectedBasicProfile()?.id === selectedProfile.id) &&
                    !this.state.busy && !this.state.running &&
                    !this.state.basicResetting && !this.academyOwnsDocument();
                if (!idle()) return;
                const prepared = await this.prepareExampleResource(example, signal);
                if (!idle()) return;
                const destination = basicProfileFor(exampleMachine, exampleProfile);
                if (destination?.id !== exampleProfile) throw new Error(this.L.basicExampleError);
                const existing = this.state.buffers[destination.standalone ? destination.id : example.language];
                const replace = (existing?.trim() && existing !== prepared.source) ||
                    (this.activeCode().trim() && this.activeCode() !== prepared.source);
                if (changesTarget || replace || (selectedProfile && exampleProfile !== selectedProfile.id)) {
                    const target = codeProfileMachines.find(row => row.id === exampleMachine)?.label || this.L.noChips;
                    const label = [title, example.sourceLocale.toUpperCase(), target, this.basicProfileLabel(exampleProfile)].join(' · ');
                    const prompt = locale === 'de' ? '„' + label + '“ laden? Vorhandenen Code vorher speichern.' :
                        'Load “' + label + '”? Save any edits you want to keep first.';
                    if (!await confirmAsync(prompt) || !idle()) return;
                }
                example = {...example, source: prepared.source};
                resourceState = prepared.state;
            }
            const sketchBench = example.sketchBoardOutput &&
                sketchBoardCircuit(exampleMachine, example.outputLed, example.inputButton);
            if (sketchBench) {
                await this.applyMachineCircuit(sketchBench, {isCurrent, galleryRequest});
                if (!isCurrent()) return;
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
            const prepareWiredSource = example.language === 'pseudocode' &&
                ['z80', 'eater6502', 'w65c02'].includes(exampleMachine);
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
            const replacesGuestProgram = chosenBasicProfile?.circuitHost || chosenBasicProfile?.inlineCpu ||
                chosenBasicProfile?.sourceTarget === 'cpm8080';
            const libraryProgram = !resourceState && previousProgram?.language === language && currentMachine === machine &&
                !replacesGuestProgram ? previousProgram : null;
            this.leaveCardiac();
            this.leaveCp1();
            this.disposeCodeRun();
            this.replaceCatalogExample(sketchBench ? example : null);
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
                if (!await this.applyCodeExamplePatch(request, {lang: language, libraryTarget: machine,
                    libraryProgram: compactLogoTarget ? null : libraryProgram,
                    ...(logoProfile && {logoProfile}),
                    buffers: {...this.state.buffers, [language]: source}, codeExampleTitle: title, output: null, status: ''})) return;
                this.props.dispatch(setProjectTitle(title));
                return true;
            }
            const options = {basicProfile: profileId, basicLineNumbers: /^\s*\d+\s/m.test(source)};
            if (resourceState) options.exampleId = example.id;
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
                ...editor, codeExampleTitle: title, ...(standalone && {buffers: {...editor.buffers,
                    ...(resourceState && {basic: this.state.buffers.basic || ''}), [profileId]: source}}),
                assemblyExampleInput: chosenBasicProfile?.inlineCpu ?
                    {profile: profileId, value: example.assemblyInput || ''} : null,
                authoredSources: {[language]: source}, libraryTarget: machine, libraryProgram,
                ...(nextRunProfile && {[runKey]: nextRunProfile}),
                ...(example.riscvCompiler && {riscvCRoute: example.riscvCompiler, riscvCanRetryServer: false}),
                basicProfileDevice: language === 'basic' && (exampleProfile || activeProfile) ? machine : null,
                basicPortableLibrary: false,
                basicConnectCircuit: Boolean(example.connectCircuit && (standalone ||
                    basicProfilesFor(machine).some(candidate => candidate.id === profileId && candidate.circuitHost))),
                basicConnectCad: false,
                basicWarnings: [], basicDiagnostic: null, basicGenerationFailed: false,
                asmMode: 'source', asmRunDevice: null, importedPython: language === 'micropython',
                kim1Active: false, microtronicActive: false, output: null, status: '', uploads: [], cpcFrame: null,
                langMenuOpen: false, emptyTabOffer: null, conversionReport: null,
                basicEdition: null, ...resourceState
            })) return;
            if (language === 'pseudocode' && !(machinePseudocodeProfileFor(machine) && example.circuitId) && /^[ 	]*(?:PIN|PART)\s+/im.test(source) &&
                !await this.compileCodeExample(request, {preserveHistory: true})) return;
            if (!sketchBench && !example.circuitPath && !example.circuitId) {
                await this.retireStaleTrainers(machine, isCurrent);
                if (!isCurrent()) return;
                // An example without a circuit of its own runs on its machine's board,
                // or on no circuit at all. Whatever an earlier project left in Circuit
                // (another bench, a restored project's wiring) is not part of it: exchange
                // it for the bare board, or clear it, unless the example deliberately
                // connects to the circuit already there or declared its own pins and
                // parts (pseudocode PIN/PART builds its bench above).
                const ownBench = language === 'pseudocode' && /^[ \t]*(?:PIN|PART)\s+/im.test(source);
                const live = this.props.vm?.runtime?.circuitModel?.toJSON?.();
                const next = !example.connectCircuit && !ownBench && live && exampleCircuitWithoutBench(machine, live);
                if (next && typeof window !== 'undefined') {
                    this.announceMachineChange?.();
                    window.dispatchEvent(new CustomEvent('bw-load-circuit-data', {detail: {data: next}}));
                }
            } else if (example.circuitPath && !example.circuitId) this.announceMachineChange?.();
            const electron = profileId === 'basic-ii' || chosenBasicProfile?.inlineCpu?.machine === 'electron';
            this.revealCodeExampleOutput(language, source, Boolean(sketchBench || example.circuitPath || example.circuitId), electron,
                !example.connectCircuit && {machine});
            this.props.dispatch(setProjectTitle(title));
            recordDiagnostic('examples', 'source loaded', {operation, example: example.id, language,
                machine: machine || 'scratch-stage'});
            return true;
        } catch (error) {
            recordDiagnostic('examples', 'load failed', {operation, example: example.id, ...diagnosticErrorFields(error)}, 'error');
            if (isCurrent()) this.setState({status: this.L.stError(error.message)});
            if ((circuitRequest || fromPicker) && isCurrent()) throw error;
        }
    },

    async selectCatalogVariant (work) {
        if (this._catalogPicking) return;
        this._catalogPicking = true;
        this.setState({catalogPicking: true, catalogPickError: ''});
        try {
            if (await work()) {
                if (!this._unmounted) this.setState({showCatalogFull: false, quickExamplesOpen: false, actionsOpen: false});
            }
        } catch (error) {
            if (!this._unmounted) this.setState({catalogPickError: this.L.stError(error.message)});
        } finally {
            this._catalogPicking = false;
            if (!this._unmounted) this.setState({catalogPicking: false}, () => {
                if (document.activeElement === document.body) {
                    if (this.state.showCatalogFull || this.state.quickExamplesOpen) this.catalogSearch?.focus({preventScroll: true});
                    else if (this.props.isVisible !== false) this.focusCodeCatalogTrigger();
                }
            });
        }
    },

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
};

export default pseudocodeImporterActions;
