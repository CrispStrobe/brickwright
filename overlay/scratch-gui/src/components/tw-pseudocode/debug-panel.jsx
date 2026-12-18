import {reopenCpmDrive} from '../../lib/bw-machines/cpm-drive-image.js';
import {PYBADGE_UART_SIM} from '../../lib/bw-debug/pybadge-compile.js';
import {MICROBIT_V2_LABWIRED_BOARD} from '../../lib/bw-debug/microbit-basic-firmware.js';
import {pickLocale} from '../../lib/bw-i18n.js';
import React from 'react';
import {codeDebugSlotRef, setCircuitView} from '../../lib/bw-debug/debug-view.js';
import {s040PartIds} from '../../lib/bw-debug/s040-part-ids.js';
import ReactDOM from 'react-dom';
import PropTypes from 'prop-types';
import {connect} from 'react-redux';

import DebugDrawer from './debug-drawer.jsx';
import Cp1Host from './cp1-host.jsx';
import CardiacHost from './cardiac-host.jsx';
import DebugInspector from './debug-inspector.jsx';
import DebugPipeline from './debug-pipeline.jsx';
import DebugFrames from './debug-frames.jsx';
import DebugTimingWaveform from './debug-timing-waveform.jsx';
import DebugSessionTransfer from './debug-session-transfer.jsx';
import DebugDivergenceBisection from './debug-divergence-bisection.jsx';
import DebugCorrelatedTargets from './debug-correlated-targets.jsx';
import {mergeTargetKinds} from '../../lib/bw-debug/target-kinds.js';
import {reverseCycleControlStatus} from '../../lib/bw-debug/reverse-cycle-ui.js';
import {createRunnerOwnership} from '../../lib/bw-debug/runner-ownership.js';
import {codeIdeSessionFor} from '../../lib/code-ide-session.js';
import {createCodeDebugAdapter} from '../../lib/code-ide-debug-adapter.js';
import {confirmAsync, promptAsync} from '../../lib/native-dialog.js';
import {saveDiskImage} from '../../lib/bw-machines/disk-image-download.js';
import {createRawHddDownload} from '../../lib/bw-machines/raw-hdd-download.js';
import {captureMinixCompilerDisk} from '../../lib/bw-machines/minix-native-cc.js';
import {runLiveSqlite} from '../../lib/bw-machines/sqlite-live.js';
import {recordDiagnostic} from '../../lib/bw-diagnostic-log.js';
import {runTaliRecovery} from '../../lib/bw-machines/tali-recovery.js';
import {exportSqliteWorksheet} from '../../lib/bw-machines/sqlite-dos.js';
import {add6502ControllerDevices} from '../../lib/bw-debug/6502-controller-devices.js';
import {CONSOLE_6502_CHANGED, isConsoleMonitor, sendConsoleLine} from '../../lib/bw-debug/console-6502.js';

// VDP screen — lazy-loaded, only renders when the runner has video output.
const PortLeds = React.lazy(() =>
    import(/* webpackChunkName: "bw-debug-faces" */ 'bw-circuit-ui/components/PortLeds.jsx')
        .then(m => ({default: m.PortLeds}))
);
const SwitchPanel = React.lazy(() =>
    import(/* webpackChunkName: "bw-debug-faces" */ 'bw-circuit-ui/components/SwitchPanel.jsx')
        .then(m => ({default: m.SwitchPanel}))
);
/**
 * The debugger's controls: ⚑ ⏸ ⏭ ⏹, a speed dial, and what the program is doing.
 *
 * Design: `sb3-creator/reference/debugger-ui.md`. Two things it deliberately gets right:
 *
 * 1. **`block` is the only step verb here.** It is the one kind every target supports —
 *    emulator, ucsim, and the on-chip monitor — and "run to the next yield" is what a
 *    Scratch user means by "next". `insn` / `over` / `out` belong in the advanced drawer,
 *    which does not exist yet; `line` is refused outright by the target and is not offered.
 * 2. **A control that cannot work says why.** Capabilities are queried, never assumed, and
 *    a disabled button carries its reason in the tooltip. A dead button that explains
 *    itself teaches the hardware; a dead button that does not reads as a bug.
 *
 * **Why it lives in the Circuit tab rather than the stage header**, which is what the design
 * note describes: the stage header is shown for EVERY project, including pure Scratch ones,
 * where a debugger strip is meaningless. Putting it there means teaching shared chrome to
 * detect hardware projects. The Circuit tab is already the hardware surface, already gated,
 * and already shows the board you want to watch while stepping. The glow lands in the Blocks
 * tab either way — `vm.runtime.glowBlock` does not care which tab is open. Moving the strip
 * into the stage header, once the chrome knows what an STC project is, changes nothing here.
 */

const L10N = {
    en: {
        markGood: 'Mark good',
        markBad: 'Mark bad',
        bisect: 'Bisect divergence',
        cancelBisect: 'Cancel bisection',
        firstMismatch: 'First mismatch',
        exportSession: 'Export session',
        importSession: 'Import session',
        consoleController: 'Controller terminal',
        run: 'Run', pause: 'Pause', step: 'Step', reverseStep: 'Reverse Step', reverseCycle: 'Reverse Cycle',
        reverseContinue: 'Reverse Continue', stop: 'Stop',
        speed: 'Speed', idle: 'not running', building: 'building…', attaching: 'starting…',
        ready: 'ready', running: 'running', paused: 'paused', stepping: 'stepping…',
        error: 'error',
        hddDownload: 'Download HDD image + JSON',
        hddDownloadHint: 'Download a detached paused master-disk copy and its geometry/hash metadata',
        hddDownloadPreparing: 'Preparing HDD image and metadata…',
        hddDownloadInitiated: 'HDD image and JSON downloads initiated; check browser downloads. This is not a guest flush.',
        stepHint: 'Run to the next block boundary', stepInstructionHint: 'Execute one instruction',
        stepUnavailable: 'This target has no forward step',
        serialHint: 'type a line, Enter sends it',
        xv6TerminalHint: 'At the $ prompt, try bwlesson. Save at the prompt and reopen the .img from Machines.',
        xv6Save: 'Save filesystem',
        terminalHint: 'Click the terminal and type a command at the bwb# prompt (try uname -a). ' +
            'Ctrl-C interrupts, arrows recall history, and Ctrl-Shift-V pastes.',
        picoTerminalHint: 'Click the terminal and type a BBC BASIC command at the > prompt. Try PRINT 2+2.',
        serialSend: 'Send this line to the machine (ends with CR)',
        modem: 'Blinkenrocket audio modem',
        modemHint: 'message for the badge',
        modemSend: 'Encode and transmit this message on PA0/ADC6',
        modemSent: 'transmitted',
        firmwareRunning: 'running',
        firmwareLoaded: 'loaded',
        noImageLoaded: 'No program or firmware loaded in the debugger.',
        savePoint: 'Save point',
        engineReverse: 'Reverse (slower)',
        engineReverseTitle: 'Record every instruction so Reverse Step / Reverse Continue work here — the run is much slower while this is on',
        savePointTitle: 'Remember this exact moment; ↺ returns here',
        restorePointTitle: 'Return the chip to this save point',
        engineFault: 'Firmware fault',
        engineFidelity: 'The engine skipped something here — the run may not match the chip',
        labwiredChipProject: 'project board',
        labwiredChipTitle: 'Choose the project board, an addressed ELF, a supported Cortex-M UF2, or explicit ESP32-S3 merged-flash boot',
        esp32s3Flash: 'ESP32-S3 ROM boot (merged .bin)',
        esp32s3Console: 'Console output',
        esp32s3Both: 'Both (diagnostics)',
        esp32s3FlashHint: 'Merged ESP32-S3 .bin at flash offset zero: bootloader, partition table and application. App-only images are refused.',
        firmwareBack: 'Blocks',
        firmwareBackTitle: 'Stop running this image and go back to debugging the blocks program',
        firmwareBareChip: 'No circuit is drawn, so this image runs on the bare chip: pins, serial and stepping all work. Draw a circuit in the Circuit tab to wire parts to its pins.',
        consumes: 'Debugging this board uses:',
        lwCaveats: 'Heavy tier, one known limit: analog inputs are not injected — a pot or ' +
            'LDR reads the engine’s own counter, not the voltage this board solves. ' +
            'Use the light tier for analog work.',
        pausedAt: 'Paused at', afterMs: 'after',
        noPins: 'Declare pins in the Code tab to debug this project.',
        bps: 'Pause points', noBps: 'Right-click a block and choose “Pause here”.',
        skipped: 'hits passed over — a wait is re-entered constantly, and conditions filter the rest',
        unreachable: 'cannot be stopped at',
        unreachableWhy: 'The program only stops at a wait or a loop, so these marks have ' +
            'nowhere to land in this build. They are kept in case a later edit gives them one.',
        sourceAt: 'Source', sourceLine: 'line', sourceInside: 'inside line', sourceUnmapped: 'no source line here (runtime or library code)',
        sourceDiverged: 'code memory here no longer matches the compiled program',
        sourceReasons: {breakpoint: 'breakpoint', step: 'step', 'run-to': 'reached', return: 'returned to caller',
            pause: 'paused', 'step-limit': 'step limit reached'},
        yieldNote: 'The program can only stop at a wait or a loop — so the highlight marks ' +
            'the last one it passed, not every block in between.',
        watchHit: 'Stopped on a write to',
        watchWas: 'was',
        watchNow: 'now',
        watchNote: 'A watchpoint here reports a CHANGE, not every store: writing the value ' +
            'that is already there is invisible, and a byte the peripherals move fires ' +
            'with no instruction of yours responsible.',
        record: 'Record', recording: 'Recording', checkpoint: 'Checkpoint', restore: 'Restore',
        recordUnsupported: 'This target cannot capture a complete deterministic checkpoint',
        reverseHint: 'Restore and replay to the previous recorded instruction',
        reverseCycleHint: 'Restore and verify replay to the previous recorded hardware cycle',
        reverseContinueHint: 'Restore and replay to the previous recorded breakpoint halt',
        timeline: 'Timeline', timelineRefresh: 'Read events', timelineOlder: 'Older',
        timelineNewer: 'Newer', timelineLatest: 'Latest', timelineCheckpoint: 'Last checkpoint',
        timelineGoSelected: 'Go to selected',
        controlsHelp: 'Debugger controls', closeHelp: 'Close',
        transportHelp: 'Run loads or resumes the selected target. Pause freezes execution, Step advances it, and Stop ends the current run.',
        sessionHelp: 'History contains recording and reverse controls. Session files preserve recordings. Mark a good and a bad history point to look for the first divergence.',
        valuesHelp: 'Run a program with inspectable variables to show their values.',
        history: 'History', target: 'Target', firmwareFile: 'Load firmware file',
        emptyFirmware: 'The firmware file is empty.', invalidHexFirmware: 'Expected Intel HEX records in this firmware file.',
        timelineGoSelectedHint: 'Restore and replay to the selected event boundary',
        actionActivity: 'Breakpoint actions', actionFailures: 'Failures',
        actionLog: 'Log', actionCounters: 'Counters', actionEvent: 'event'
    },
    de: {
        markGood: 'Als korrekt markieren',
        markBad: 'Als fehlerhaft markieren',
        bisect: 'Abweichung eingrenzen',
        cancelBisect: 'Eingrenzung abbrechen',
        firstMismatch: 'Erste Abweichung',
        exportSession: 'Sitzung exportieren',
        importSession: 'Sitzung importieren',
        consoleController: 'Controller-Terminal',
        run: 'Start', pause: 'Pause', step: 'Schritt', reverseStep: 'Zurück', reverseCycle: 'Takt zurück',
        reverseContinue: 'Zurück fortsetzen', stop: 'Stopp',
        speed: 'Tempo', idle: 'läuft nicht', building: 'wird gebaut…', attaching: 'startet…',
        ready: 'bereit', running: 'läuft', paused: 'angehalten', stepping: 'Schritt…',
        error: 'Fehler',
        stepHint: 'Bis zur nächsten Blockgrenze laufen', stepInstructionHint: 'Einen Befehl ausführen',
        stepUnavailable: 'Dieses Ziel unterstützt keinen Vorwärtsschritt',
        serialHint: 'Zeile eingeben, Enter sendet',
        xv6TerminalHint: 'Am $-Prompt bwlesson eingeben. Dort das Dateisystem speichern und das .img unter Maschinen öffnen.',
        xv6Save: 'Dateisystem speichern',
        terminalHint: 'Klicke ins Terminal und tippe am bwb#-Prompt einen Befehl ein (z. B. uname -a). ' +
            'Strg-C bricht ab, Pfeiltasten holen frühere Befehle, Strg-Umschalt-V fügt ein.',
        picoTerminalHint: 'Klicke ins Terminal und gib am >-Prompt einen BBC-BASIC-Befehl ein, zum Beispiel PRINT 2+2.',
        serialSend: 'Diese Zeile an die Maschine senden (endet mit CR)',
        modem: 'Blinkenrocket-Audiomodem',
        modemHint: 'Nachricht für das Badge',
        modemSend: 'Diese Nachricht kodieren und an PA0/ADC6 senden',
        modemSent: 'gesendet',
        firmwareRunning: 'läuft',
        firmwareLoaded: 'geladen',
        noImageLoaded: 'Im Debugger ist noch kein Programm oder Firmware-Abbild geladen.',
        savePoint: 'Speicherpunkt',
        engineReverse: 'Rückwärts (langsamer)',
        engineReverseTitle: 'Jeden Befehl aufzeichnen, damit Rückwärts-Schritt / -Fortsetzen hier gehen — der Lauf ist dabei deutlich langsamer',
        savePointTitle: 'Diesen Moment merken; ↺ kehrt hierher zurück',
        restorePointTitle: 'Den Chip auf diesen Speicherpunkt zurücksetzen',
        engineFault: 'Firmware-Fehler',
        engineFidelity: 'Die Engine hat hier etwas übersprungen — der Lauf entspricht evtl. nicht dem Chip',
        labwiredChipProject: 'Projekt-Board',
        labwiredChipTitle: 'Projekt-Board, adressiertes ELF, unterstütztes Cortex-M-UF2 oder ESP32-S3-ROM-Start mit zusammengeführtem Flash-Abbild wählen',
        esp32s3Flash: 'ESP32-S3-ROM-Start (zusammengeführte .bin)',
        esp32s3Console: 'Konsolenausgabe',
        esp32s3Both: 'Beide (Diagnose)',
        esp32s3FlashHint: 'Zusammengeführte ESP32-S3-.bin ab Flash-Adresse null: Bootloader, Partitionstabelle und Anwendung. Reine App-Abbilder werden abgelehnt.',
        firmwareBack: 'Blöcke',
        firmwareBackTitle: 'Dieses Abbild beenden und wieder das Blockprogramm debuggen',
        firmwareBareChip: 'Es ist keine Schaltung gezeichnet, daher läuft dieses Abbild auf dem nackten Chip: Pins, Seriell und Einzelschritte funktionieren. Zeichne im Circuit-Tab eine Schaltung, um Bauteile an seine Pins anzuschließen.',
        consumes: 'Das Debuggen dieser Platine belegt:',
        lwCaveats: 'Schwere Stufe, eine bekannte Grenze: Analogeingänge werden nicht ' +
            'eingespeist — ein Poti oder LDR liest den internen Zähler der Engine, nicht die ' +
            'Spannung, die diese Platine löst. Für Analoges die leichte Stufe verwenden.',
        pausedAt: 'Angehalten bei', afterMs: 'nach',
        noPins: 'Für das Debuggen im Code-Tab Pins deklarieren.',
        bps: 'Haltepunkte', noBps: 'Rechtsklick auf einen Block, dann „Hier anhalten“.',
        skipped: 'übergangene Treffer — ein Warten wird ständig neu betreten, Bedingungen filtern den Rest',
        unreachable: 'nicht anhaltbar',
        unreachableWhy: 'Das Programm hält nur bei einem Warten oder einer Schleife an; diese ' +
            'Markierungen haben in diesem Build keinen Platz. Sie bleiben erhalten, falls eine ' +
            'spätere Änderung einen schafft.',
        sourceAt: 'Quelltext', sourceLine: 'Zeile', sourceInside: 'innerhalb Zeile', sourceUnmapped: 'hier keine Quelltextzeile (Laufzeit- oder Bibliothekscode)',
        sourceDiverged: 'der Programmspeicher stimmt hier nicht mehr mit dem übersetzten Programm überein',
        sourceReasons: {breakpoint: 'Haltepunkt', step: 'Schritt', 'run-to': 'erreicht', return: 'zurück beim Aufrufer',
            pause: 'angehalten', 'step-limit': 'Schrittgrenze erreicht'},
        yieldNote: 'Das Programm kann nur bei einem Warten oder einer Schleife anhalten — die ' +
            'Markierung zeigt also die letzte solche Stelle, nicht jeden Block dazwischen.',
        watchHit: 'Angehalten bei einem Schreibzugriff auf',
        watchWas: 'war',
        watchNow: 'jetzt',
        watchNote: 'Ein Watchpoint meldet hier eine ÄNDERUNG, nicht jeden Schreibzugriff: ' +
            'denselben Wert erneut zu schreiben bleibt unsichtbar, und ein Byte, das die ' +
            'Peripherie bewegt, löst aus, ohne dass eine deiner Anweisungen schuld ist.',
        record: 'Aufzeichnen', recording: 'Aufzeichnung', checkpoint: 'Prüfpunkt', restore: 'Wiederherstellen',
        recordUnsupported: 'Dieses Ziel kann keinen vollständigen deterministischen Prüfpunkt erfassen',
        reverseHint: 'Zum vorherigen aufgezeichneten Befehl zurückkehren und verifiziert abspielen',
        reverseCycleHint: 'Zum vorherigen aufgezeichneten Hardwaretakt zurückkehren und verifiziert abspielen',
        reverseContinueHint: 'Zum vorherigen aufgezeichneten Haltepunkt zurückkehren und verifiziert abspielen',
        timeline: 'Zeitleiste', timelineRefresh: 'Ereignisse lesen', timelineOlder: 'Älter',
        timelineNewer: 'Neuer', timelineLatest: 'Neueste', timelineCheckpoint: 'Letzter Prüfpunkt',
        timelineGoSelected: 'Zur Auswahl springen',
        controlsHelp: 'Debugger-Steuerung', closeHelp: 'Schließen',
        transportHelp: 'Start lädt das ausgewählte Ziel oder setzt es fort. Pause hält es an, Schritt führt es weiter und Stopp beendet den Lauf.',
        sessionHelp: 'Der Verlauf enthält Aufnahme und Rückwärtssteuerung. Sitzungsdateien speichern Aufnahmen. Markiere zwei Verlaufspunkte, um die erste Abweichung zu suchen.',
        valuesHelp: 'Starte ein Programm mit inspizierbaren Variablen, um ihre Werte anzuzeigen.',
        history: 'Verlauf', target: 'Zielsystem', firmwareFile: 'Firmwaredatei laden',
        emptyFirmware: 'Die Firmwaredatei ist leer.', invalidHexFirmware: 'Diese Firmwaredatei muss Intel-HEX-Datensätze enthalten.',
        timelineGoSelectedHint: 'Bis zur ausgewählten Ereignisgrenze wiederherstellen und abspielen',
        actionActivity: 'Haltepunkt-Aktionen', actionFailures: 'Fehler',
        actionLog: 'Protokoll', actionCounters: 'Zähler', actionEvent: 'Ereignis'
    }
};

const BTN = {
    padding: '6px 12px', borderRadius: 4, border: '1px solid #2c3e50',
    background: '#16213e', color: '#ecf0f1', fontFamily: 'monospace', fontSize: 12,
    cursor: 'pointer'
};
const OFF = {...BTN, color: '#4a5568', cursor: 'not-allowed'};

class DebugPanel extends React.Component {
    constructor (props) {
        super(props);
        // The target is chosen BEFORE a runner exists, so it lives here rather
        // than in the runner: picking "Live board" and then pressing Run is the
        // order a user works in.
        this.state = {runner: null, ui: {phase: 'idle', message: ''}, kind: 'emulator', kinds: null, speed: 1,
            labwiredChip: '', labwiredChips: null, esp32S040McuId: '', esp32s3Console: 'uart0', samdInputError: null,
            machineConfig: null, consoleDestination: 'controller', modemInput: '', modemStatus: null,
            firmwareName: null,
            recordingStatus: null, reverseStatus: null, timelineStatus: null,
            sessionTransferStatus: null, hddDownloadStatus: null, hddDownloadBusy: false};
        // Only the runner the panel currently owns may publish into it; see
        // lib/bw-debug/runner-ownership.js for the replaced-runner race.
        this._runnerOwnership = createRunnerOwnership();
        this._samdPressed = new Set();
        this._hddDownloadMounted = false;
        this._hddDownloadToken = {};
        this._hddDownloadRunner = null;
        this._hddDownloadPhase = 'idle';
        this._hddDownloadHalt = undefined;
        this._hddDownload = null;
        this._hddDownloadPending = false;
        this.onHddDownload = this.onHddDownload.bind(this);
        this.onStart = this.onStart.bind(this);
        this.onPause = this.onPause.bind(this);
        this.onStep = this.onStep.bind(this);
        this.onReverseStep = this.onReverseStep.bind(this);
        this.onReverseCycle = this.onReverseCycle.bind(this);
        this.onReverseContinue = this.onReverseContinue.bind(this);
        this.onStop = this.onStop.bind(this);
        this.onSpeed = this.onSpeed.bind(this);
        this.onModemInput = this.onModemInput.bind(this);
        this.onModemKeyDown = this.onModemKeyDown.bind(this);
        this.onModemSend = this.onModemSend.bind(this);
        this.onRecord = this.onRecord.bind(this);
        this.onCheckpoint = this.onCheckpoint.bind(this);
        this.onRestoreLast = this.onRestoreLast.bind(this);
        this.onTimelineRefresh = this.onTimelineRefresh.bind(this);
        this.onTimelineOlder = this.onTimelineOlder.bind(this);
        this.onTimelineNewer = this.onTimelineNewer.bind(this);
        this.onTimelineLatest = this.onTimelineLatest.bind(this);
        this.onTimelineCheckpoint = this.onTimelineCheckpoint.bind(this);
        this.onTimelineGoSelected = this.onTimelineGoSelected.bind(this);
        this.onWaveformSelect = this.onWaveformSelect.bind(this);
        this.onWaveformZoom = this.onWaveformZoom.bind(this);
        this.onWaveformPan = this.onWaveformPan.bind(this);
        this.onWaveformSetTrigger = this.onWaveformSetTrigger.bind(this);
        this.onWaveformPreviousTrigger = this.onWaveformPreviousTrigger.bind(this);
        this.onWaveformNextTrigger = this.onWaveformNextTrigger.bind(this);
        this.onWaveformExport = this.onWaveformExport.bind(this);
        this.onDebugSessionExport = this.onDebugSessionExport.bind(this);
        this.onDebugSessionImport = this.onDebugSessionImport.bind(this);
        this.onBisectionMarkGood = this.onBisectionMarkGood.bind(this);
        this.onBisectionMarkBad = this.onBisectionMarkBad.bind(this);
        this.onBisectionStart = this.onBisectionStart.bind(this);
        this.onBisectionCancel = this.onBisectionCancel.bind(this);
        this.onCorrelatedTarget = this.onCorrelatedTarget.bind(this);
        this.onCorrelatedEvent = this.onCorrelatedEvent.bind(this);
        this.onCorrelatedTrigger = this.onCorrelatedTrigger.bind(this);
        this.onCorrelatedCause = this.onCorrelatedCause.bind(this);
        this.onCorrelatedCheckpoint = this.onCorrelatedCheckpoint.bind(this);
        this.onCorrelatedRestore = this.onCorrelatedRestore.bind(this);
        this.syncProjectTokens = this.syncProjectTokens.bind(this);
        this.onGreenFlag = this.onGreenFlag.bind(this);
        this._onMachineExtracted = this._onMachineExtracted.bind(this);
        this._onMachineInvalidated = this._onMachineInvalidated.bind(this);
        this._onMediaLoad = this._onMediaLoad.bind(this);
        this._onAsmRomReady = this._onAsmRomReady.bind(this);
        /** Boot image handed over by the Machine Loader / ASM tab —
         *  {slot, bytes, profile, name, romAt}. Kept off state: the bytes are
         *  runner input, not render input. */
        this._bootMedia = null;
        /** STABLE identity, bound once -- PortLeds calls it on every render
         *  and an inline arrow would defeat any memoisation above it. */
        this._outputsFn = () => {
            const r = this.state.runner;
            return r && typeof r.outputs === 'function' ? r.outputs() : null;
        };
    }

    /** Build Machine succeeded: the bus extractor's {regions, chips}.
     *  Stored, and any live runner destroyed, so the NEXT boot threads
     *  the config into createDebugTarget — the machine the user wired,
     *  not a hardcoded preset. */
    /** UI-02: the circuit wiring changed after Build Machine, so the old
     *  decoded map and any machine running from it are invalid. Stop the
     *  runner, drop the extracted config/media and return to idle. */
    _onMachineInvalidated () {
        this._teardownRunner();
        this._bootMedia = null;
        if (typeof window !== 'undefined' && window.__bwMachineExtracted) {
            delete window.__bwMachineExtracted;
        }
        this.setState({machineConfig: null, runner: null,
            ui: {phase: 'idle', message: ''}});
    }

    _onMachineExtracted (e) {
        const detail = e.detail || {};
        if (!detail.config) return;
        this._teardownRunner();
        // Build Machine can happen AFTER an example has already delivered its
        // ROM. Extraction changes the wiring/config, not the disk/ROM sitting
        // in the loader; dropping _bootMedia here made the visible Sim control
        // run an all-zero image. Keep the media and recreate the runner so the
        // newly extracted machine and the already loaded image boot together.
        if (detail.kind === 'cp1' && (this.state.kind !== 'cp1' || detail.useDefaultMonitor)) {
            this._lastMediaDetail = null;
            this._userFirmware = null;
            this._codeFirmware = false;
            this._bootMedia = detail.resumeCp1 ? this._suspendedCp1Media : null;
            this._suspendedCp1Media = null;
        }
        if (detail.clearLoadedMedia) this._bootMedia = null;
        const media = this._bootMedia;
        const hasBootMedia = !!media;
        const kind = detail.kind === 'cardiac' ? 'cardiac' : detail.kind === 'cp1' ? 'cp1' : detail.kind === 'z80' ? 'z80'
            : detail.kind === 'eater6502' || detail.kind === '6502' ? 'eater6502'
                : detail.kind === 'i8086' || detail.kind === 'i8088' ? 'i8086' : this.state.kind;
        this.setState({machineConfig: detail.config, kind, runner: null,
            cardiacGeneration: (this.state.cardiacGeneration || 0) + 1,
            ui: {phase: 'idle', message: hasBootMedia ?
                'machine extracted — loaded program ready' :
                'machine extracted — load a program (presets, file, or ASM tab)'}}, () => {
            if (detail.runLoadedMedia && media && this._bootMedia === media &&
                (detail.kind === '6502' || detail.kind === 'eater6502') && this.state.machineConfig === detail.config) {
                this.onStart();
            }
        });
    }

    /** Machine Loader (presets / file picker) delivered an image. The
     *  runner is recreated rather than hot-patched: config and image
     *  must boot TOGETHER so the CPU reads its reset vector from the
     *  real bytes, not from a zero-filled ROM it booted with earlier. */
    async _onMediaLoad (e) {
        let accepted = false;
        try {
            const consumed = await this._bootFromMedia(e);
            const boot = this._mediaBoot;
            if (consumed && boot?.event === e) {
                if (boot.isCurrent()) {
                    boot.completion?.resolve();
                    accepted = true;
                } else boot.cancel();
            }
        } catch (error) {
            const boot = this._mediaBoot;
            if (boot?.event !== e) return;
            if (!boot.isCurrent()) {
                boot.cancel();
                return;
            }
            if (this.state.ui.phase === 'attaching') {
                this._teardownRunner(boot);
                if (!boot.isCurrent()) {
                    boot.cancel();
                    return;
                }
                this.setState({runner: null, ui: {phase: 'error', message: error.message}});
            }
            // DOM dispatch does not await an async listener. Report failures
            // only to the manager request that is still active.
            if (boot.completion) {
                boot.completion.reject(error);
                return;
            }
            throw error;
        } finally {
            const boot = this._mediaBoot;
            if (boot?.event === e) {
                const queuedRun = accepted && boot.isCurrent() && boot.queuedRunToken;
                this._mediaBoot = null;
                if (queuedRun && queuedRun === this.props.runToken) this.syncProjectTokens({}, true);
            }
        }
    }

    _ownsCodeMedia (detail) {
        return !detail?.codeRoute || detail.codeRoute === this.props.vm?.runtime?.bwCodeRunRoute;
    }

    async _bootFromMedia (e) {
        if (!this._ownsCodeMedia(e.detail)) return false;
        const {slotId, bytes, kind, profile, name, romAt, chips, widgets, geometry} = e.detail || {};
        // A RISC-V program from the local RV32IM assembler carries a loadable
        // {entry, segments} image, not a flat ROM — the one media that is not
        // `bytes`. Read on their own line so the fixed field-list gate above
        // (i8086-chips-wiring) still sees the canonical destructure unchanged.
        const {riscvImage, riscvEcallTraps} = e.detail || {};
        const {riscvDebugInfo, sourceBreakpoints} = e.detail || {};
        // A Z80 ROM or CP/M program from Code's SDCC or ACK build, an Eater cc65 ROM
        // or an ACK DOS .COM may carry its source map.
        const {romDebugInfo} = e.detail || {};
        const stashed = typeof window !== 'undefined' ? window.__bwPendingMedia : null;
        const stashedDetail = stashed?.type === 'asm' ? e.asmDetail : e.detail;
        const retained = stashedDetail && stashed?.detail === stashedDetail ? stashed : null;
        const replayPaused = retained?.stoppedAtRunToken !== undefined;
        const restoringMedia = replayPaused || retained?.attached === true;
        // The accepted image can be restored after its original launch request has settled.
        const launchControl = restoringMedia ? null : e.detail?.launchControl;
        const completion = restoringMedia ? null : e.detail?.bootCompletion;
        const worksheet = !restoringMedia && kind === 'eater6502' && e.detail?.taliRecovery;
        // The boot runner releases its launch-control reference at attachment.
        const worksheetSignal = worksheet ? e.detail.taliRecoverySignal || launchControl?.signal : null;
        const worksheetOwner = worksheet ? e.detail.taliRecoveryIsCurrent || launchControl?.isCurrent : null;
        const stopGeneration = this._stopGeneration;
        const runToken = this.props?.runToken || 0;
        const ownsLaunch = () => stopGeneration === this._stopGeneration && completion?.isCurrent?.() !== false &&
            !worksheetSignal?.aborted && (!worksheetOwner || worksheetOwner()) &&
            (!launchControl || (!launchControl.cancelled && !launchControl.signal?.aborted &&
                (!launchControl.isCurrent || launchControl.isCurrent())));
        let cancelled = false;
        const cancelLaunch = () => {
            if (!cancelled) {
                cancelled = true;
                completion?.cancel?.();
            }
            return false;
        };
        // A Linux kernel boots WITH its initramfs (the Machine Manager's
        // `kernel` + `initrd` slots, both sha256-checked by activateConfig).
        // Its own line, for the same fixed-field-list reason as above.
        const {linuxInitrd} = e.detail || {};
        // Its post-boot snapshot (the lesson's default Run), likewise.
        const {linuxSnapshot} = e.detail || {};
        const {nativeBlocks, machinePreset, i80386Media, machineConfig6502, machineConfig8086} = e.detail || {};
        const {i8086Assembly, i8086Bios, i80386HddGeometry} = e.detail || {};
        const {dosArgs, dosFiles, dosVariant, x86Variant, spectrum, dosFastStart, cpmLaunch, cpmFiles, picoWakeOnPrompt, picoBasicConsole, picoBasicCommands, picoFlashStorage} = e.detail || {};
        if (!bytes && !riscvImage) return;
        if (!ownsLaunch()) return cancelLaunch();
        // THE SAME LOAD, DELIVERED TWICE. circuit-tab stashes every media-load
        // and, when that flips it to "machine booted", re-dispatches the very
        // same detail object a frame later (for a panel that was not mounted
        // the first time). A panel that already took it would tear down the
        // machine it is booting and boot a second one — for Linux, a second
        // 64 MiB kernel. Identity, not equality: a new Run makes a new detail.
        if (e.detail && e.detail === this._lastMediaDetail) return false;
        this._lastMediaDetail = e.detail || null;
        const vm = this.props?.vm;
        const boot = {event: e, completion, cancel: cancelLaunch, isCurrent: () =>
            this._mediaBoot === boot && !cancelled && this._lastMediaDetail === e.detail &&
            this.props?.vm === vm && this._ownsCodeMedia(e.detail) && ownsLaunch()};
        const previous = this._mediaBoot;
        this._mediaBoot = boot;
        previous?.cancel();
        if (!boot.isCurrent()) return cancelLaunch();
        let i8086Hardware;
        let i8086WiredCircuit;
        let wired8086CircuitCurrent;
        if (['i8086', 'i8088', '8086', '8088'].includes(kind) && slotId === 'rom') {
            const {i8086CanUseBreadboard, isI8086Rom} =
                await import('../../lib/bw-debug/i8086-media-hardware.js');
            if (!boot.isCurrent()) return cancelLaunch();
            if (isI8086Rom({kind, slotId, profile})) {
                const machine = window.__bwMachineExtracted;
                const cpuKinds = ['i8086', '8086', 'i8088', '8088'];
                const board = cpuKinds.includes(machine?.kind) ? machine.config : null;
                const circuitBoard = this.props.vm?.runtime?.circuitBoard;
                const circuit = {board: circuitBoard, parts: circuitBoard?.parts,
                    nets: circuitBoard?.getNets?.(), config: board};
                const matchesWiredCircuit = saved => {
                    const live = this.props.vm?.runtime?.circuitBoard;
                    const extracted = window.__bwMachineExtracted;
                    return live === saved.board && live?.parts === saved.parts && live?.getNets?.() === saved.nets &&
                        cpuKinds.includes(extracted?.kind) && extracted.config === saved.config &&
                        live?.getParts?.().some(part => cpuKinds.includes(part.kind));
                };
                let image = {profile, romAt, bytes, machineConfig8086};
                if (board && bytes?.[0] === 0x3a) {
                    try {
                        const {parseIhex} = await import('bw-board/machine-media.js');
                        const decoded = parseIhex(new TextDecoder().decode(bytes));
                        image = {...image, bytes: decoded.bytes, romAt: decoded.origin};
                    } catch { /* The runner reports malformed Intel HEX in the Debugger. */ }
                }
                if (!boot.isCurrent()) return cancelLaunch();
                if (e.detail?.wired8086Board && this.props.vm?.runtime?.circuitBoard !== e.detail.wired8086Board) {
                    throw new Error('The 8086 circuit changed before boot.');
                }
                const hasWiredRoute = matchesWiredCircuit(circuit) && i8086CanUseBreadboard(board, image);
                const wiredExample = e.detail.wiredExample === true;
                if (wiredExample && !hasWiredRoute) throw new Error('The example ROM requires its wired 8086 breadboard.');
                const hardware = retained?.i8086Hardware;
                if (hardware?.kind === 'wired' && (!hasWiredRoute || !matchesWiredCircuit(hardware))) {
                    throw new Error('The 8086 circuit changed before boot.');
                }
                // A retained ROM keeps its original hardware choice when the panel remounts.
                const useWired = hardware ? hardware.kind === 'wired' : hasWiredRoute && (wiredExample ||
                    await confirmAsync('Run on the wired breadboard? Choose Cancel to use the virtual PC.'));
                if (!boot.isCurrent()) return cancelLaunch();
                if (useWired && !matchesWiredCircuit(circuit)) throw new Error('The 8086 circuit changed before boot.');
                if (useWired) {
                    i8086WiredCircuit = circuit;
                    wired8086CircuitCurrent = () => matchesWiredCircuit(circuit);
                }
                i8086Hardware = useWired ? 'wired' : 'virtual';
            }
            if (!boot.isCurrent()) return cancelLaunch();
        }
        const wired8086Board = i8086Hardware ? i8086WiredCircuit?.board : e.detail?.wired8086Board;
        const replacementBoard = wired8086Board ?? e.detail?.wired6502Board ?? e.detail?.wiredZ80Board;
        this._teardownRunner(boot, replacementBoard);
        if (!boot.isCurrent()) return cancelLaunch();
        const media = {
            slot: slotId,
            bytes: bytes ? (bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)) : null,
            riscvImage: riscvImage || null,
            riscvEcallTraps: riscvEcallTraps || false,
            riscvDebugInfo: riscvImage && riscvDebugInfo || null,
            romDebugInfo: !riscvImage && ['z80', 'eater6502', 'i8086'].includes(kind) && bytes && romDebugInfo || null,
            sourceBreakpoints: (riscvImage || romDebugInfo) && Array.isArray(sourceBreakpoints) ? sourceBreakpoints : null,
            linuxInitrd: linuxInitrd
                ? (linuxInitrd instanceof Uint8Array ? linuxInitrd : new Uint8Array(linuxInitrd)) : null,
            linuxSnapshot: linuxSnapshot
                ? (linuxSnapshot instanceof Uint8Array ? linuxSnapshot : new Uint8Array(linuxSnapshot)) : null,
            profile: profile || null,
            i8086Hardware,
            wired8086Board,
            wired8086CircuitCurrent,
            i8086Assembly,
            asmBlink: e.detail?.asmBlink,
            codeRoute: e.detail?.codeRoute || null,
            keepCircuitView: Boolean(e.detail?.keepCircuitView || e.detail?.wiredZ80Board),
            dosArgs,
            dosFiles,
            dosVariant,
            x86Variant,
            spectrum,
            dosFastStart,
            cpmLaunch,
            cpmFiles,
            cpmDiskImage: e.detail?.cpmDiskImage === true,
            launchControl,
            picoWakeOnPrompt,
            picoConvertEol: e.detail?.picoConvertEol === true,
            picoBasicConsole,
            picoBasicCommands,
            picoFlashStorage,
            machineConfig8086,
            name: name || null,
            nativeBlocks: kind === 'i80386' && nativeBlocks === true,
            ackDos386: kind === 'i80386' && machinePreset === 'freedos-vga' ? e.detail?.ackDos386 : null,
            machinePreset: kind === 'i80386' || kind === 'z80' ||
                (kind === 'i8086' && machinePreset === 'PCXT8086_FIRMWARE') ||
                (kind === 'eater6502' && machinePreset === 'ack-eater65c02') ? machinePreset || null : null,
            i8086Bios: kind === 'i8086' && slotId === 'floppy' ? i8086Bios || null : null,
            i80386Media: kind === 'i80386' ? i80386Media || null : null,
            i80386HddGeometry: kind === 'i80386' ? i80386HddGeometry || null : null,
            machineConfig6502: kind === 'eater6502' ? machineConfig6502 || null : null,
            sdImage: kind === 'eater6502' ? e.detail?.sdImage : undefined,
            wiredCircuitCurrent: e.detail?.wiredCircuitCurrent,
            wired6502Board: kind === 'eater6502' ? e.detail?.wired6502Board : null,
            wiredRp2040Board: kind === 'rp2040js' ? e.detail?.wiredRp2040Board : null,
            machineConfigZ80: kind === 'z80' ? e.detail?.machineConfigZ80 : null,
            wiredZ80Board: kind === 'z80' ? e.detail?.wiredZ80Board : null,
            // HARDWARE THE PROGRAM ASKED FOR, and it has to be listed here
            // explicitly: this destructure is a fixed field list, so a new
            // field on the event is silently dropped unless it is named in
            // both places. An ANALOG pin's converter and a scheduled
            // program's interrupt controller both arrive this way.
            chips: chips || null,
            geometry: geometry || null,
            // WHERE the image is mapped, when the sender knows and we cannot
            // infer it. A raw .bin carries no origin, so without this the
            // runner falls back to the machine's default ROM base — and for
            // an 8086 that is wrong for every image that is not exactly 64K.
            // The loader computes `0x100000 - length` so the reset vector at
            // FFFF0h lands INSIDE the image: a 32K monitor maps at F8000h, a
            // 64K BIOS at F0000h. Dropped silently before this, and the
            // symptom is a machine that starts executing open bus and looks
            // identical to one that failed to start.
            romAt: typeof romAt === 'number' ? romAt : null
        };
        const nextKind = kind === 'cp1' ? 'cp1' : kind === 'riscv32' ? 'riscv32'
            // The RP2040 media bundle (a pico-sdk .uf2 in a `flash` slot) boots
            // on the rp2040js target from flash — debug-runner's
            // attachRp2040jsBundle, UART0 REPL on the serial terminal below.
            : kind === 'rp2040js' || kind === 'rp2040' || kind === 'pico' ? 'rp2040js'
            : kind === 'z80' ? 'z80'
            : kind === 'eater6502' || kind === '6502' ? 'eater6502'
                // All four spellings. The 8088 is an 8086 with an eight-bit
                // bus -- same ISA, same registers, same core here -- so
                // refusing it by name would refuse a machine we can run.
                : kind === 'i8086' || kind === '8086' || kind === 'i8088' || kind === '8088' ? 'i8086'
                    // The fully-free 386 is its OWN target kind, not the 8086
                    // tier: it boots the LGPL Bochs BIOS on the experimental
                    // 80386 AT machine (debug-runner's attachI80386). Mapping it
                    // onto i8086 would run a 386 boot floppy on the XT map.
                    : kind === 'i80286' || kind === '80286' ? 'i80286'
                    : kind === 'i80386' || kind === '80386' ? 'i80386'
                        : this.state.kind;
        await new Promise(resolve => this.setState(() => boot.isCurrent() ?
            {kind: nextKind, runner: null, ui: {phase: 'attaching', message: ''},
                ...(i8086WiredCircuit ? {machineConfig: i8086WiredCircuit.config} : {})} : null, resolve));
        if (!boot.isCurrent()) return cancelLaunch();
        if (this._userFirmware?.blinkOutputOnly) this._userFirmware = null;
        // Restore the widgets while leaving the selected pane in focus.
        if (restoringMedia) media.keepCircuitView = true;
        this._bootMedia = media;
        const pending = this.runner();
        const owner = this._runnerPromise;
        const runner = await pending;
        const discardLaunch = () => {
            // A cancelled older attach must never tear down its replacement.
            if (this._mediaBoot === boot && this._runnerPromise === owner) {
                this._teardownRunner();
            }
            return cancelLaunch();
        };
        if (!boot.isCurrent() || this._runnerPromise !== owner) {
            return discardLaunch();
        }
        const started = await this._startRunner(runner, {paused: replayPaused || nextKind === 'cp1' || e.detail.startPaused === true});
        // The runner reports attachment failures in state() rather than
        // rejecting start(). Promote that failure to the media completion
        // promise before the manager closes or a dead screen is mirrored.
        if (!boot.isCurrent() || this._runnerPromise !== owner ||
            (started?.accepted === false && ['cancelled', 'destroyed'].includes(started.code))) {
            return discardLaunch();
        }
        const cpmBoot = !replayPaused && e.detail?.cpmDiskImage;
        const bootState = retained || completion || cpmBoot || i8086Hardware ? runner.state() : null;
        if ((completion || cpmBoot || i8086Hardware) && bootState?.phase === 'error') {
            throw new Error(bootState.message || 'The machine failed to attach');
        }
        // A machine that declares a screen widget (a source:'video' display in
        // its config/manifest) mirrors its framebuffer into the Widgets pane —
        // a machine's screen is a widget (design §4.2). gui.jsx owns the pump
        // (window.bwMirrorMachineVideo); guard in case this panel mounts without
        // it. A bare image with no declared screen keeps its video in the Debug
        // instrument, exactly as before — this only adds a surface, never removes
        // one. The video-widget declaration rides the media-load event's
        // `widgets` field (the machine-manager activate action supplies it).
        const io = ['i8086', 'i80386'].includes(nextKind) ? runner.i8086MediaIo : null;
        const displayName = io?.display && `PC ${io.display === 'hercules' ? 'Hercules' : io.display.toUpperCase()}`;
        const declaredScreen = Array.isArray(widgets) ? widgets.find(w => w && w.source === 'video') : null;
        const screen = declaredScreen ||
            (['i80286', 'i80386'].includes(nextKind) && !io?.dosKeyboard ? {name: 'AT VGA', type: 'simplevga', source: 'video',
                config: {width: 640, height: 480}} : null) ||
            (displayName ? {name: displayName, type: 'simplevga', source: 'video',
                config: {width: 640, height: 480}} : null);
        if (nextKind === 'eater6502' && !screen) {
            add6502ControllerDevices(this.props.vm?.runtime?.controllerPanel, runner.board());
        }
        if (e.detail?.asmBlink) {
            this._installBlinkController(runner, e.detail.asmBlink);
        }
        if (io) this._installPcController(runner, {displayName: screen?.name,
            focusController: !media.keepCircuitView, blinkLed: e.detail.wiredExample === true});
        const hasBbcKeyboard = machineConfig6502?.chips?.some(chip => chip.kind === 'bbcvideo');
        let captureFloppy = runner.captureFloppy;
        if (nextKind === 'i80386' && declaredScreen?.name === 'SQLite · VGA' &&
            declaredScreen.config?.floppyExportFile === 'LAB.DB' && typeof runner.keyIn === 'function') {
            const runtime = this.props.vm?.runtime;
            if (runtime) {
                const session = this._sqliteSession = {runtime, source: null,
                    // Stop, a new example or another machine leaves this object
                    // behind; the Code tab must then boot a fresh machine.
                    alive: () => runtime.bwSqliteSession === session && this._runnerPromise === owner &&
                        runner.state()?.phase === 'running',
                    run: async (source, isCurrent) => {
                        await runLiveSqlite(runner, source, {
                            isCurrent: () => runtime.bwSqliteSession === session &&
                                this.props.vm?.runtime === runtime && this._runnerPromise === owner && isCurrent()
                        });
                        if (runtime.bwSqliteSession === session && isCurrent()) session.source = source;
                    }};
                runtime.bwSqliteSession = session;
                if (captureFloppy) captureFloppy = () => {
                    const image = runner.captureFloppy();
                    return session.source == null ? image : exportSqliteWorksheet(image, session.source);
                };
            }
        }
        const cpmDrive = machinePreset === 'CPM64K_TMS9918' && runner.cpmDrive;
        const diskActions = cpmDrive ? {
            capture: cpmDrive.capture,
            open: (file, isCurrent, signal) => reopenCpmDrive(file, {
                read: cpmDrive.read, signal,
                isCurrent: () => isCurrent() && this._runnerPromise === owner && this._lastMediaDetail === e.detail,
                boot: detail => this._bootFromMedia({detail}),
                detail: e.detail
            })
        } : null;
        if (screen && typeof runner.video === 'function' &&
            typeof window !== 'undefined' &&
            typeof window.bwMirrorMachineVideo === 'function') {
            const keyboardSet = spectrum ? 'spectrum'
                : ['i80286', 'i80386'].includes(nextKind) ? 'at-set1'
                    : nextKind === 'z80' && typeof runner.keyIn === 'function' ? 'ps2-set2'
                        : 'xt-set1';
            window.bwMirrorMachineVideo({videoFn: () => runner.video(), widget: screen, transient: !declaredScreen,
                keyboardSet,
                // The Controller screen face it shows in (controller-machine-faces.js).
                face: spectrum ? 'zx' : ['i8086', 'i80286', 'i80386'].includes(nextKind) ? 'pc' :
                    machinePreset === 'CPM64K_TMS9918' ? 'tms9918' : undefined,
                keyInFn: spectrum ? names => runner.setSpectrumKeys(names)
                    : typeof runner.keyIn === 'function' ? sc => runner.keyIn(sc) : null,
                serialInFn: machinePreset === 'CPM64K_TMS9918' || hasBbcKeyboard || io?.dosKeyboard
                    ? byte => runner.sendSerial(byte) : null,
                mouseInFn: typeof runner.mouseIn === 'function' ? event => runner.mouseIn(event) : null,
                captureSpectrumSnapshot: spectrum && runner.captureSpectrumSnapshot,
                captureFloppy,
                captureDisk: declaredScreen?.config?.minixNativeCc === true && this._supportsHddDownload(runner)
                    ? () => captureMinixCompilerDisk(runner) : null,
                cpmDrive: diskActions,
                focusController: nextKind !== 'i8086' && !media.keepCircuitView});
            if (nextKind === 'i8086' && !media.keepCircuitView) this._showPcController();
        }
        const focusWorksheet = Boolean(worksheet);
        this._mountGuestTerminal(runner, runner.state(),
            focusWorksheet || (!screen && !media.keepCircuitView), focusWorksheet);
        // A declared keyboard widget (source:'keyIn') steers the machine: its
        // keys are drained and fed runner.keyIn (design §4.5, the input side of
        // the screen mirror). Only when the machine can actually take keys.
        const declaredKeyboard = Array.isArray(widgets) ? widgets.find(w => w && w.source === 'keyIn') : null;
        const kbd = declaredKeyboard || (io && runner.keyIn ? {name: 'PC keyboard', type: 'keyboard',
            layout: {x: 8, y: 8, w: 266}} : null);
        if (kbd && typeof runner.keyIn === 'function' &&
            typeof window !== 'undefined' &&
            typeof window.bwSteerMachineKeyboard === 'function') {
            window.bwSteerMachineKeyboard({keyInFn: sc => runner.keyIn(sc), widget: kbd, transient: !declaredKeyboard});
        }
        // A machine with a sound chip plays through the browser speakers: its
        // audio() (an array of {hz,on} voices) drives Web Audio (design §4.5).
        // Automatic — a silent machine reports on:false and makes no sound; the
        // Run/boot click is the gesture that lets the browser start audio.
        if (typeof runner.audio === 'function' &&
            typeof window !== 'undefined' &&
            typeof window.bwPlayMachineAudio === 'function') {
            const audioPeripheral = kind => (typeof runner.peripheralState === 'function'
                ? runner.peripheralState(kind) : null);
            window.bwPlayMachineAudio({audioFn: () => runner.audio(), peripheralFn: audioPeripheral});
        }
        if (typeof runner.peripheralState === 'function' &&
            typeof window !== 'undefined' &&
            typeof window.bwMirrorMachineStatus === 'function') {
            const statusState = () => {
                const lines = [];
                const hex = (v) => '$' + (Number(v) & 0xff).toString(16).toUpperCase().padStart(2, '0');
                const via = runner.peripheralState('via');
                if (via) {
                    lines.push(`VIA A keys = ${hex(via.portA)} · DDR A = ${hex(via.ddrA)}`);
                    lines.push(`VIA B = ${hex(via.portB)} · DDR B = ${hex(via.ddrB)}`);
                }
                const crtc = runner.peripheralState('crtc');
                if (crtc) {
                    lines.push(`CRTC ${crtc.cols}×${crtc.rows} · ${crtc.charH}px`
                        + (crtc.fontMissing ? ' · FONT MISSING' : ''));
                    lines.push(`frame ${crtc.frame} · cursor ${crtc.cursorAddr} · start ${crtc.startAddr}`);
                    const cells = (crtc.cells || []).slice(0, 4).map(v => v >= 32 && v < 127
                        ? String.fromCharCode(v) : `$${(Number(v) & 0xff).toString(16).toUpperCase().padStart(2, '0')}`).join(' ');
                    lines.push(`cells: ${cells}`);
                }
                const ps2 = runner.peripheralState('ps2');
                if (ps2) {
                    lines.push(`PS/2 byte: $${(Number(ps2.byte) & 0xff).toString(16).toUpperCase().padStart(2, '0')}`
                        + (ps2.parityOk ? '' : ' · parity error'));
                }
                return {title: 'Machine status', lines};
            };
            window.bwMirrorMachineStatus({linesFn: statusState});
        }
        if (e.detail?.onGPascalReady && profile === 'gpascal') {
            if (!runner.gPascalSerial) throw new Error('The G-Pascal serial port is unavailable.');
            const ownsRunner = () => this._lastMediaDetail === e.detail && this._runnerPromise === owner;
            e.detail.onGPascalReady({
                run: (source, options) => runner.gPascalSerial.run(source, {...options,
                    isCurrent: () => ownsRunner() && options.isCurrent()}),
                reset: () => { if (ownsRunner()) runner.resetCpu(); }
            });
            delete e.detail.onGPascalReady;
        }
        if (worksheet) {
            const isCurrent = () => boot.isCurrent() && this._runnerPromise === owner;
            if (!await runTaliRecovery(runner, worksheet, isCurrent)) return discardLaunch();
        }
        if (retained && bootState?.phase !== 'error' && window.__bwPendingMedia === retained && boot.isCurrent()) {
            retained.claimed = true;
            if (started?.accepted !== false) {
                retained.attached = true;
                retained.lastRunToken ??= retained.stoppedAtRunToken ?? runToken;
            }
            if (i8086Hardware) retained.i8086Hardware = {kind: i8086Hardware, ...i8086WiredCircuit};
        }
        if (boot.queuedRunToken && (started?.accepted === false || runner.state()?.phase === 'error')) {
            boot.queuedRunToken = null;
        }
        return true;
    }

    /**
     * ASM tab assembled a binary — same delivery path as the loader.
     *
     * `slotId` and `profile` are carried rather than hardcoded to 'rom'
     * because a .COM/.EXE from the local 8086 assembler is NOT a ROM: the
     * runner has to know to build the DOS bench for it, and a .COM loaded as
     * a ROM at F0000 executes nothing while looking exactly like a machine
     * that failed to start. The default stays 'rom' so a hosted 6502/Z80
     * build behaves as it always did.
     */
    _onAsmRomReady (e) {
        if (!this._ownsCodeMedia(e.detail) || e.detail?.bootCompletion?.isCurrent?.() === false) return false;
        // THE SAME PROGRAM, DELIVERED TWICE — the media-load guard in
        // _bootFromMedia, for the ASM hand-off. circuit-tab re-dispatches the
        // stashed detail a frame later (machineBooted / re-entering Circuit),
        // and every route below wraps it in a FRESH detail, so that guard never
        // matched: each assembled Run booted twice, the first runner torn down
        // mid-attach. Its late `ready` then landed over the second runner's
        // `running` ("not running — assembled image on the Searle map") — the
        // intermittent verify-debug-run-to-inspection timeout. A new Run sends
        // a new detail object, so identity is the right key here as well. Only
        // while the runner it booted lives. An explicit Stop also suppresses
        // the queued replay of this same delivery.
        if (e.detail && e.detail === this._lastAsmDetail &&
            (this._lastAsmDetailStopped || this._mediaBoot || this._runnerPromise || this.state.runner)) return false;
        this._lastAsmDetail = e.detail || null;
        this._lastAsmDetailStopped = false;
        const pending = typeof window !== 'undefined' ? window.__bwPendingMedia : null;
        const isPending = pending?.type === 'asm' && pending.detail === this._lastAsmDetail;
        if (isPending) pending.claimed = true;
        const startPaused = isPending && pending.stoppedAtRunToken !== undefined;
        const {rom, target, slotId, profile, chips} = e.detail || {};
        // A local RV32IM build is a loadable {entry, segments} image, not a flat
        // ROM — boot it on the RISC-V bench through _onMediaLoad's riscvImage
        // path. Read on their own line so the canonical destructure above stays
        // exactly as the i8086-chips-wiring source gate asserts it.
        const {format, image} = e.detail || {};
        if (format === 'riscv' && image) {
            return this._onMediaLoad({asmDetail: e.detail, detail: {
                kind: 'riscv32', riscvImage: image, riscvEcallTraps: false,
                name: 'assembled RISC-V program', codeRoute: e.detail?.codeRoute,
                // A hosted GCC build's source map (pseudocode-importer runCOnRiscv).
                riscvDebugInfo: e.detail?.debugInfo || null, sourceBreakpoints: e.detail?.sourceBreakpoints || null,
                keepCircuitView: e.detail?.keepCircuitView,
                startPaused: startPaused || e.detail?.startPaused === true
            }});
        }
        // A compiled Arduino sketch (the C tab's ▶ Run sketch) is an Intel HEX
        // image with no symbol table: exactly what "Load firmware" takes. It
        // goes through that same path, on the board's own engine.
        // 'firmware' is the same hand-off for any engine that runs an image
        // the page built elsewhere (N4: hosted ARM assembly on the STM32F030
        // light tier or rp2040js).
        if (format === 'avr-sketch' || format === 'firmware') {
            return this._runSketch(startPaused ? {...e.detail, startPaused, bootCompletion: undefined} : e.detail);
        }
        if (!rom) return;
        return this._onMediaLoad({asmDetail: e.detail, detail: {
            slotId: slotId || 'rom', bytes: rom,
            profile: profile || null,
            i8086Assembly: e.detail?.i8086Assembly === true,
            // The chips the program's own declarations require. Carried with
            // the image because they are a property of the PROGRAM, not of
            // the board the user happened to draw.
            chips: chips || null,
            // The CPU the compiler targeted: SmallerC emits 80186 code
            // (opcode FE forms, PUSH imm), which the default 8086 core refuses.
            ...(e.detail?.dosVariant ? {dosVariant: e.detail.dosVariant} : {}),
            // A native ROM may require a fixed RAM/ROM/peripheral map. Carry
            // it through the ASM event so an older extracted circuit cannot
            // move the image or its console to different addresses.
            ...(e.detail?.machineConfig6502 ? {machineConfig6502: e.detail.machineConfig6502} : {}),
            wiredCircuitCurrent: e.detail?.wiredCircuitCurrent,
            ...(e.detail?.wired6502Board ? {wired6502Board: e.detail.wired6502Board} : {}),
            ...(e.detail?.wiredZ80Board ? {
                wiredZ80Board: e.detail.wiredZ80Board, machineConfigZ80: e.detail.machineConfigZ80
            } : {}),
            kind: target === 'z80' ? 'z80'
                : target === 'i8086' ? 'i8086' : 'eater6502',
            name: 'assembled image', asmBlink: e.detail?.asmBlink, codeRoute: e.detail?.codeRoute,
            // A hosted SDCC or cc65 build's source map (runCOnZ80, the Eater C route).
            ...(target !== 'i8086' && e.detail?.debugInfo ? {
                romDebugInfo: e.detail.debugInfo, sourceBreakpoints: e.detail.sourceBreakpoints || null
            } : {}),
            keepCircuitView: e.detail?.keepCircuitView,
            bootCompletion: startPaused ? undefined : e.detail?.bootCompletion,
            ...(startPaused && {startPaused})
        }});
    }

    componentDidMount () {
        this._hddDownloadMounted = true;
        this.syncDeviceKind();
        // A NEW PROGRAM must not debug through the OLD program's runner:
        // loading an example kept the previous runner alive whenever the
        // device stayed the same, and the PINS panel showed the former
        // example's pins (owner report, 2026-08-17). Keyed on the pin
        // A live run survives same-pin edits. Once stopped, however, its
        // session still holds the old image; the next Run would skip build().
        // Code/Circuit navigation no longer unmounts this panel, so an edit
        // must invalidate that stopped session explicitly.
        const rt0 = this.props.vm && this.props.vm.runtime;
        this._pinSig = JSON.stringify((rt0 && rt0.stc && rt0.stc.pins) || []);
        this._onProjectChanged = () => {
            const rt = this.props.vm && this.props.vm.runtime;
            const sig = JSON.stringify((rt && rt.stc && rt.stc.pins) || []);
            const pinsChanged = sig !== this._pinSig;
            const stoppedImage = this._runnerStoppedExplicitly &&
                (this.state.runner || this._runnerPromise);
            if (this._projectChangeInvalidating || (!pinsChanged && !stoppedImage)) return;
            this._projectChangeInvalidating = true;
            this._pinSig = sig;
            this._teardownRunner();
            this.setState({runner: null, ui: {phase: 'idle', message: ''}}, () => {
                this._projectChangeInvalidating = false;
            });
        };
        if (rt0 && rt0.on) rt0.on('PROJECT_CHANGED', this._onProjectChanged);
        // The runner announces WHICH board it drives (designer / example /
        // inferred). An inferred LED-per-pin board must announce itself in
        // red instead of impersonating the example's circuit.
        this._onBoardSource = (e) => this.setState({boardSource: (e.detail && e.detail.source) || null});
        window.addEventListener('bw-board-source', this._onBoardSource);
        if (window.__bwBoardSource) this.setState({boardSource: window.__bwBoardSource.source});
        // The machine-bench pipeline: Build Machine → config; Machine
        // Loader / ASM tab → image; both meet in _onMediaLoad's reboot.
        window.addEventListener('bw-machine-extracted', this._onMachineExtracted);
        window.addEventListener('bw-machine-invalidated', this._onMachineInvalidated);
        window.addEventListener('bw-circuit-replaced', this._onCircuitReplaced);
        this._onCp1CircuitDetached = event => {
            this._suspendedCp1Media = event.detail?.suspended ? this._bootMedia : null;
            if (this.state.kind !== 'cp1') return;
            this._teardownRunner();
            this._bootMedia = null;
            this.setState({kind: 'emulator', machineConfig: null, runner: null,
                ui: {phase: 'idle', message: ''}}, () => this.syncDeviceKind());
        };
        window.addEventListener('bw-cp1-circuit-detached', this._onCp1CircuitDetached);
        this._onCardiacDetached = () => {
            if (this.state.kind !== 'cardiac') return;
            this._teardownRunner();
            this.setState({kind: 'emulator', machineConfig: null, runner: null,
                ui: {phase: 'idle', message: ''}}, () => this.syncDeviceKind());
        };
        window.addEventListener('bw-cardiac-detached', this._onCardiacDetached);
        this._onCardiacRun = event => {
            if (this.state.kind !== 'cardiac' || event.detail?.partId !== this.state.machineConfig?.partId) return;
            this.onStart().catch(error => this.setState({ui: {phase: 'error', message: error.message}}));
        };
        this._onCardiacPause = event => {
            if (this.state.kind === 'cardiac' && event.detail?.partId === this.state.machineConfig?.partId) this.state.runner?.pause();
        };
        window.addEventListener('bw-cardiac-run', this._onCardiacRun);
        window.addEventListener('bw-cardiac-pause', this._onCardiacPause);
        window.addEventListener('bw-code-run-route-change', this._onCodeRunRouteChange);
        window.addEventListener('bw-run-project-in-debugger', this.onRunProjectInDebugger);
        window.addEventListener('bw-machine-media-load', this._onMediaLoad);
        window.addEventListener('bw-asm-rom-ready', this._onAsmRomReady);
        // Replay what was dispatched before this panel existed: the panel
        // mounts LAZILY in response to bw-machine-extracted, so the first
        // of these events is structurally always gone by the time the
        // listeners above are registered. circuit-tab stashes them.
        if (window.__bwMachineExtracted && window.__bwMachineExtracted.config &&
            !this.state.machineConfig) {
            this._onMachineExtracted({detail: window.__bwMachineExtracted});
        }
        // The stash is deliberately NOT cleared on consumption: the runner
        // dies with this panel (tab switches remount the whole designer),
        // and a bench that forgets its program on every tab switch is a
        // bench the ASM workflow cannot use. Replaying the last program is
        // the bench's continuity — same stance as the config replay above.
        const pending = window.__bwPendingMedia;
        let pendingReplay = null;
        if (pending) {
            this._initialMediaReplay = pending;
            pendingReplay = pending.type === 'asm'
                ? this._onAsmRomReady({detail: pending.detail})
                : this._onMediaLoad({detail: pending.detail});
        }
        // AFTER the replays: an example's auto-run token fired onStart()
        // here, BEFORE the config/media replays ran — so the token built a
        // second runner with neither, and on a machine bench that runner
        // booted the extracted machine with an EMPTY ROM, won state.runner,
        // and put a black VDP on screen while the real program ran unseen.
        // _onMediaLoad awaits setState before constructing its runner. Do not
        // let either the initial token or a prop update start a runner
        // before replay finishes. Stop still reaches the pending attachment.
        const syncInitialRun = () => {
            if (pending && this._initialMediaReplay !== pending) return;
            this._initialMediaReplay = null;
            const runToken = this.props.runToken || 0;
            const retained = window.__bwPendingMedia === pending ? pending : null;
            // Attachment has already handled the original Run. A later flag is still actionable.
            if (retained?.lastRunToken === runToken || retained?.stoppedAtRunToken === runToken ||
                this._stoppedRunToken === runToken) return;
            this.syncProjectTokens({}, true);
        };
        if (pendingReplay) {
            Promise.resolve(pendingReplay).then(syncInitialRun, error => {
                if (this._initialMediaReplay === pending) this._initialMediaReplay = null;
                throw error;
            });
        } else syncInitialRun();
        // The menu comes from bw-board, not from a list duplicated here: it owns
        // which targets exist and what each one is called.
        import(/* webpackChunkName: "bw-debug-target-kinds" */ 'bw-board/target-kinds.js')
            .then(async m => {
                if (!m.getTargetKinds) return;
                // ...plus the kinds the app can SELECT and bw-board does not
                // yet LIST. A <select> whose value matches no option shows
                // the first one instead, so an 8086 run would have read
                // "Simulated (STC12 / 8051)". See lib/bw-debug/target-kinds.js
                // — the merge is idempotent, so the upstream fix costs
                // nothing here.
                const kinds = mergeTargetKinds(m.getTargetKinds(), this.props.locale);
                // The heavy tier is offered only if its engine is actually
                // here. It is a 20 MB artifact fetched at deploy time and
                // loaded on demand, so unlike every other kind it can be
                // genuinely absent — and an entry that fails when clicked is
                // worse than one that is not there. The probe never throws:
                // absence is an answer.
                try {
                    const {isLabwiredAvailable} = await import(
                        /* webpackChunkName: "labwired-probe" */ '../../lib/labwired-engine.js');
                    if (await isLabwiredAvailable() && m.LABWIRED_KIND) kinds.push(m.LABWIRED_KIND);
                } catch (e) {
                    // Probe module missing entirely — same outcome, no entry.
                }
                this.setState({kinds});
            })
            .catch(e => {
                // Degrading to "no picker" is the right call for a genuine
                // failure, but swallowing the reason is not: if the chunk is
                // missing because the deploy moved on, this catch hides it from
                // the global stale-build recovery (which only sees UNHANDLED
                // rejections) and the user gets a silently reduced UI. Ask the
                // recovery first, and if it declines, at least say why the
                // picker is absent instead of pretending it was never there.
                const recovering = typeof window !== 'undefined' &&
                    window.__bwRecoverFromStaleBuild &&
                    window.__bwRecoverFromStaleBuild(e && e.message);
                if (!recovering) console.warn('[brickwright] target picker unavailable:', e);
            });
    }

    componentDidUpdate (prevProps) {
        this.syncDeviceKind();
        this.syncProjectTokens(prevProps, false);
        this.ensureLabwiredChips();
    }

    // The chip list for "your own firmware on the LabWired engine" — the
    // engine's own chip descriptors, a 160 KB chunk, so fetched only once the
    // LabWired engine is actually picked. Failure leaves the picker absent
    // (the project-board route still works) and says why in the console.
    ensureLabwiredChips () {
        if (this.state.kind !== 'labwired' || this.state.labwiredChips || this._labwiredChipsLoading) return;
        this._labwiredChipsLoading = true;
        import(/* webpackChunkName: "labwired-catalog" */ 'bw-board/labwired-catalog.js')
            .then(m => {
                const chips = [
                    {value: 'software:samd51-no-asf-simulation', label: 'SAMD51 software simulation (ELF / UF2)'},
                    {value: 'firmware:esp32s3-merged-flash', labelKey: 'esp32s3Flash'},
                    ...((m.LABWIRED_BOARDS || {})['esp32-4848s040'] ? [
                        {value: 'firmware:esp32-4848s040-merged-flash', label: 'ESP32-4848S040 ROM boot (merged .bin)'}
                    ] : []),
                    ...Object.values(m.LABWIRED_CATALOG || {}).map(c => ({value: c.name, label: `${c.name} (${c.arch})`})),
                    // Boards: the chip plus the devices its manifest wires, a
                    // display among them — what the firmware draws reaches Widgets.
                    ...Object.values(m.LABWIRED_BOARDS || {}).map(b => ({value: `board:${b.name}`,
                        label: b.softdevice
                            ? `${b.name} (${b.chip}, emulated ${b.softdevice.toUpperCase()} SoftDevice — .hex)`
                            : `${b.name} (${b.chip} + ${b.displays.map(d => d.type).join(', ')})`}))
                ];
                this.setState({labwiredChips: chips});
            })
            .catch(e => console.warn('[brickwright] LabWired chip list unavailable:', e))
            .finally(() => { this._labwiredChipsLoading = false; });
    }

    _onCircuitReplaced = event => {
        const {detail} = event;
        if (!detail || detail.vm !== this.props.vm) return;
        if (!detail.retireRunner) {
            this.setState({machineConfig: null});
            return;
        }
        this._lastMediaDetail = null;
        this._lastAsmDetail = null;
        this._suspendedCp1Media = null;
        this._bootMedia = null;
        this._codeFirmware = false;
        this._userFirmware = null;
        this._lastCore = null;
        this._teardownRunner();
        this.setState({kind: 'emulator', machineConfig: null, runner: null, firmwareName: '',
            boardSource: null, ui: {phase: 'idle', message: ''}}, () => this.syncDeviceKind());
    };

    // When the project's DEVICE declaration changes, switch the default
    // target kind to match the architecture. The user can still override
    // it via the picker — this only sets the default so an Arduino project
    // does not start with "Simulated (emu8051)" selected.
    _onCodeRunRouteChange = ({detail}) => {
        if (detail?.vm !== this.props.vm) return;
        const {deviceChanged, trainer} = detail;
        const codeMedia = this._bootMedia?.codeRoute || this._codeFirmware || this._lastMediaDetail?.codeRoute;
        if (!deviceChanged && !codeMedia) return;
        // Machines publishes its selected target to Code after the guest starts.
        // That echo must keep the runner, its keyboard and its mounted disk.
        const device = this.props.vm.runtime?.bwCodeDebuggerTarget?.device;
        const mediaKind = this._lastMediaDetail?.kind;
        if (this._bootMedia && !codeMedia && mediaKind &&
            (device === mediaKind || (device === 'pico' && mediaKind === 'rp2040js'))) return;
        this._teardownRunner();
        this._bootMedia = null;
        this._codeFirmware = false;
        this._codeFirmwareRoute = null;
        this._userFirmware = null;
        this._lastMediaDetail = null;
        this._lastAsmDetail = null;
        this._lastCore = null;
        const extracted = window.__bwMachineExtracted;
        this.setState({runner: null, firmwareName: '', ui: {phase: 'idle', message: ''},
            ...(this.state.labwiredChip === PYBADGE_UART_SIM ? {labwiredChip: ''} : {}),
            ...(deviceChanged ? {machineConfig: trainer ? extracted?.config ?? null : null} : {})},
        () => this.syncDeviceKind());
    };

    syncDeviceKind () {
        const rt = this.props.vm && this.props.vm.runtime;
        if (!rt) return;
        const selected = rt.bwCodeDebuggerTarget;
        const core = selected ? selected.core : rt.bwDeviceCore;
        const dev = selected ? selected.device : rt.bwDeviceId;
        const cardiacSelected = window.__bwMachineExtracted?.kind === 'cardiac';
        const cp1Selected = window.__bwMachineExtracted?.kind === 'cp1';
        const key = `${core}/${dev}/${cp1Selected}/${cardiacSelected}`;
        if (key === this._lastCore) return;
        this._lastCore = key;
        // Device-specific engines first: an ATtiny88 on the coarse
        // core→kind map landed on avr8js (ATmega328P memory map) — or,
        // when no core was published at all, stayed on the 8051 emulator
        // and the pendant's matrix never lit (owner report, 3791c09).
        const DEVICE_TO_KIND = {
            cp1: 'cp1', 'kosmos-cp1': 'cp1',
            attiny88: 'attiny88', attiny85: 'attiny85',
            'arduino-mega': 'atmega2560', atmega2560: 'atmega2560',
            pico: 'rp2040js', stm32f030: 'stm32f0', esp8266: 'esp8266', eater6502: 'eater6502',
            z80: 'z80', zx48: 'z80', zx128: 'z80', i8086: 'i8086', i80286: 'i80286', i80386: 'i80386',
            riscv32: 'riscv32',
        };
        // i8086 was MISSING from this map while the 8086 debug target,
        // extractor and machine were all present: choosing the 8086 (or
        // seating one on the board, which publishes bwDeviceCore = 'i8086')
        // left the panel on whatever engine it already had — the 8051
        // emulator by default — and the 8086 image would have been run as
        // 8051 opcodes. Plausible and wrong, which is the same shape as the
        // ATtiny88 note above.
        const CORE_TO_KIND = { cp1: 'cp1', '8049': 'cp1', '8051': 'emulator', arduino: 'avr8js', rp2040: 'rp2040js', arm: 'stm32f0', esp8266: 'esp8266', micropython: 'rp2040js', w65c02: 'eater6502', z80: 'z80', i8086: 'i8086' };
        // The user's remembered pick for THIS device wins over the map:
        // choosing an engine in the picker persists per device (see
        // onChange below), so "I always debug my Uno on the 2560 engine"
        // survives a reload. An unknown stored kind (an engine that no
        // longer exists) falls back to the map rather than a dead panel.
        let stored = null;
        try { stored = localStorage.getItem(`bw-emulator-pref:${dev}`); } catch { /* private mode */ }
        const preferred = stored || DEVICE_TO_KIND[dev] || CORE_TO_KIND[core] || (selected && 'emulator');
        const kind = cardiacSelected ? 'cardiac' : cp1Selected ? 'cp1' : (['cp1', 'cardiac'].includes(preferred) ? 'emulator' : preferred);
        if (kind && kind !== this.state.kind) {
            // Changing the kind while a runner exists would leave it on the
            // wrong engine. Destroy it so the next Start creates a fresh one.
            if (this._runnerPromise || this.state.runner) this._teardownRunner();
            this.setState({ kind, runner: null, ui: { phase: 'idle', message: '' } });
        }
    }

    _beginFirmwareRead () {
        const {vm} = this.props;
        const {kind, machineConfig, labwiredChip, esp32S040McuId, esp32s3Console, ui} = this.state;
        const runnerPromise = this._runnerPromise;
        const current = () => this._firmwareRead === current && this.props.vm === vm &&
            this.state.kind === kind && this.state.machineConfig === machineConfig &&
            this.state.labwiredChip === labwiredChip && this.state.esp32S040McuId === esp32S040McuId &&
            this.state.esp32s3Console === esp32s3Console && this.state.ui.phase === ui.phase &&
            !['running', 'paused', 'stepping', 'building', 'attaching'].includes(ui.phase) &&
            this._runnerPromise === runnerPromise && !this._startingRunner;
        this._firmwareRead = current;
        return current;
    }

    _openFirmwarePicker () {
        if (!this.firmwareInput || this.firmwareInput.disabled) return;
        this._firmwarePick = this._beginFirmwareRead();
        this.firmwareInput.click();
    }

    async onFirmwareFile (e) {
        const file = e.target.files?.[0];
        e.target.value = ''; // same file again should re-trigger
        const picked = this._firmwarePick;
        this._firmwarePick = null;
        if (!file) {
            if (picked && this._firmwareRead === picked) this._firmwareRead = null;
            return;
        }
        const current = picked || this._beginFirmwareRead();
        if (!current()) return;
        try {
            const buf = new Uint8Array(await file.arrayBuffer());
            if (!current()) return;
            if (!buf.length) throw new Error(this.tx('emptyFirmware'));
            const ext = (file.name.split('.').pop() || '').toLowerCase();
            const isText = ['hex', 'ihx'].includes(ext) ||
                (!['bin', 'elf', 'uf2'].includes(ext) && buf[0] === 0x3a);
            const text = isText ? new TextDecoder().decode(buf).trim() : null;
            if (isText && !text.startsWith(':')) throw new Error(this.tx('invalidHexFirmware'));
            this._keepFirmwareView = false;
            this._userFirmware = {name: file.name, bytes: isText ? null : buf, text};
            this._bootMedia = null;
            this._codeFirmware = false;
            this._codeFirmwareRoute = null;
            const pending = globalThis.window?.__bwPendingMedia;
            if (pending?.detail && [this._lastMediaDetail, this._lastAsmDetail].includes(pending.detail)) {
                delete window.__bwPendingMedia;
            }
            this._lastAsmDetail = null;
            this._lastMediaDetail = null;
        } catch (error) {
            if (current()) {
                this._firmwareRead = null;
                this.setState({ui: {phase: 'error', message: error?.message || String(error)}});
            }
            return;
        }
        // The next Start must attach fresh with this image.
        this._teardownRunner();
        this.setState({firmwareName: file.name, runner: null, ui: {phase: 'idle', message: ''}});
    }

    /**
     * Boot a compiled sketch as the user firmware and start it. The detail
     * names the engine (`kind`) because the sketch route knows the board: an
     * image built for an ATtiny88 must not run on the ATmega328P engine just
     * because the panel was last left there. The firmware stays loaded, shown
     * by name with its clear button, exactly as a picked .hex file would be —
     * clearing it returns the panel to debugging the blocks.
     */
    /** A run that never starts says why in the diagnostic log, not only 'Stopped'. */
    _recordBootRefusal (event, fields) {
        recordDiagnostic('debug', event, fields, 'warn');
    }

    async _runSketch (detail) {
        const {firmware, kind, labwiredChip, asmBlink} = detail || {};
        const stashed = typeof window !== 'undefined' ? window.__bwPendingMedia : null;
        const retained = stashed?.type === 'asm' && stashed.detail === this._lastAsmDetail ? stashed : null;
        const bootCompletion = retained?.attached ? null : detail?.bootCompletion;
        if (!firmware || (!firmware.text && !(firmware.bytes && firmware.bytes.length))) return;
        // A replay of this image should keep the existing runner.
        if (this._userFirmware === firmware && this._runnerPromise &&
            !this._runnerStoppedExplicitly && this.state.ui.phase !== 'error') return;
        const vm = this.props?.vm;
        const stopGeneration = this._stopGeneration;
        const runToken = this.props?.runToken || 0;
        let cancelled = false;
        let accepted = false;
        const boot = {
            isCurrent: () => this._mediaBoot === boot && !cancelled && this.props?.vm === vm &&
                this._stopGeneration === stopGeneration && bootCompletion?.isCurrent?.() !== false && this._ownsCodeMedia(detail),
            cancel: () => {
                if (!cancelled) {
                    // A firmware that never starts must say why in the diagnostic log:
                    // otherwise the machine only reads 'Stopped'.
                    this._recordBootRefusal?.('firmware boot cancelled', {
                        firmware: firmware?.name || null, kind: kind || null,
                        replaced: this._mediaBoot !== boot, vmChanged: this.props?.vm !== vm,
                        stopped: this._stopGeneration !== stopGeneration,
                        completionStale: bootCompletion?.isCurrent?.() === false,
                        foreignMedia: !this._ownsCodeMedia(detail)
                    });
                    cancelled = true;
                    bootCompletion?.cancel?.();
                }
                return false;
            }
        };
        const previous = this._mediaBoot;
        this._mediaBoot = boot;
        previous?.cancel();
        try {
            if (!boot.isCurrent()) return boot.cancel();
            this._teardownRunner(boot);
            if (!boot.isCurrent()) return boot.cancel();
            await new Promise(resolve => this.setState(() => boot.isCurrent() ? {
                firmwareName: firmware.name,
                kind: kind || this.state.kind,
                ...(kind === 'labwired' && typeof labwiredChip === 'string' ? {labwiredChip} : {}),
                runner: null,
                ui: {phase: 'attaching', message: ''}
            } : null, resolve));
            if (!boot.isCurrent()) return boot.cancel();
            this._bootMedia = null;
            this._keepFirmwareView = Boolean(retained?.attached || detail.startPaused || detail.keepCircuitView);
            this._userFirmware = firmware;
            this._codeFirmware = Boolean(detail.codeRoute);
            this._codeFirmwareRoute = detail.codeRoute || null;
            const started = this.onStart({isCurrent: boot.isCurrent, mediaBoot: boot, paused: detail.startPaused});
            const owner = this._runnerPromise;
            const runner = await started;
            if (!boot.isCurrent()) {
                if (this._mediaBoot === boot && this._runnerPromise === owner) this._teardownRunner();
                return boot.cancel();
            }
            if (runner === false) return boot.cancel();
            const state = asmBlink || bootCompletion || retained || boot.queuedRunToken ? runner?.state() : null;
            if (asmBlink || bootCompletion) {
                if (!state || state.phase === 'error') {
                    throw new Error(state?.message || 'The firmware could not start');
                }
                if (asmBlink) this._installBlinkController(runner, asmBlink);
                if (!boot.isCurrent()) return boot.cancel();
                bootCompletion?.resolve();
            }
            if (retained && state && state.phase !== 'error' && window.__bwPendingMedia === retained && boot.isCurrent()) {
                retained.attached = true;
                retained.lastRunToken ??= retained.stoppedAtRunToken ?? runToken;
            }
            accepted = state?.phase !== 'error';
            return runner;
        } catch (error) {
            if (!boot.isCurrent()) return boot.cancel();
            if (!bootCompletion) throw error;
            bootCompletion.reject(error);
            return false;
        } finally {
            if (this._mediaBoot === boot) {
                const queuedRun = accepted && boot.isCurrent() && boot.queuedRunToken;
                this._mediaBoot = null;
                if (queuedRun && queuedRun === this.props.runToken) this.syncProjectTokens({}, true);
            }
        }
    }

    onFirmwareClear () {
        this._userFirmware = null;
        this._codeFirmwareRoute = null;
        this._teardownRunner();
        this.setState({firmwareName: null, runner: null, ui: {phase: 'idle', message: ''}});
    }

    syncProjectTokens (prevProps, initial) {
        if (!this._initialMediaReplay && this.props.runToken && (initial || this.props.runToken !== prevProps.runToken) &&
            this.props.runMachineOnFlag !== false) {
            this.onGreenFlag();
        }
        if (!initial && this.props.stopToken && this.props.stopToken !== prevProps.stopToken) {
            this.onStop();
        }
    }

    /**
     * The green flag is ONE run, by ONE runtime, on ONE board (task B8).
     *
     * When this runner would compile the project's own blocks, the Scratch VM
     * is already running that same program on the designer's board — the
     * board the designer shows and the VM's blocks write. Starting it here as
     * well was a second copy of the program on a private board, and once it had
     * built (seconds in) the designer displayed THAT board while the VM's
     * writes went to one that was neither shown nor clocked — from the second
     * green flag on, every run (measured in a real browser on production,
     * 54-motor-driver). So the flag starts this runner only when it runs
     * something the VM does not: a machine bench, boot media, the user's
     * firmware. Otherwise the flag ends any debug session of the blocks, which
     * hands the display back to the designer's board; the Debug pane's own
     * Start is the explicit way to run the blocks on the emulator, and the
     * designer labels that board as the emulator's while it is shown.
     */
    onRunProjectInDebugger = event => {
        const {vm, isCurrent, complete} = event.detail;
        if (!this.props.projectRunInDebugger || this.props.vm !== vm || !isCurrent()) return;
        event.preventDefault();
        this.startProjectInDebugger(vm, isCurrent).then(complete, error => {
            if (isCurrent()) this.setState({ui: {phase: 'error', message: error.message}});
            complete(true);
        });
    };

    async startProjectInDebugger (vm, isCurrent) {
        const stopGeneration = this._stopGeneration;
        const {runnerCompilesProjectBlocks, selectDebugTargetKind} = await import(
            /* webpackChunkName: "bw-debug" */ '../../lib/bw-debug/debug-runner.js');
        if (!isCurrent() || stopGeneration !== this._stopGeneration) return true;
        const selectedKind = selectDebugTargetKind(vm.runtime.stc?.device, this.state.kind);
        if (!this.props.projectRunInDebugger ||
            !runnerCompilesProjectBlocks({selectedKind, bootMedia: this._bootMedia, userFirmware: this._userFirmware})) {
            return false;
        }
        // Code Run owns the current source revision. Discard any stopped or
        // paused image before the Debugger builds it from the applied blocks.
        await this.onStart({restart: true, isCurrent});
        return true;
    }

    async onGreenFlag () {
        const stopGeneration = this._stopGeneration;
        const runToken = this.props.runToken;
        const queueWhileAttaching = () => {
            if (!this._mediaBoot) return false;
            this._mediaBoot.queuedRunToken = runToken;
            return true;
        };
        if (queueWhileAttaching()) return;
        const {runnerCompilesProjectBlocks, selectDebugTargetKind} = await import(
            /* webpackChunkName: "bw-debug" */ '../../lib/bw-debug/debug-runner.js');
        if (stopGeneration !== this._stopGeneration || runToken !== this.props.runToken || queueWhileAttaching()) return;
        const rt = this.props.vm && this.props.vm.runtime;
        const device = String((rt && rt.stc && rt.stc.device) || '').toLowerCase();
        const selectedKind = selectDebugTargetKind(device, this.state.kind);
        if (runnerCompilesProjectBlocks({selectedKind, bootMedia: this._bootMedia, userFirmware: this._userFirmware})) {
            this.onStop();
            return;
        }
        return this.onStart();
    }

    componentWillUnmount () {
        this._initialMediaReplay = null;
        this._stopGeneration = (this._stopGeneration || 0) + 1;
        this._hddDownloadMounted = false;
        const rt = this.props.vm && this.props.vm.runtime;
        if (rt && rt.off && this._onProjectChanged) rt.off('PROJECT_CHANGED', this._onProjectChanged);
        else if (rt && rt.removeListener && this._onProjectChanged) rt.removeListener('PROJECT_CHANGED', this._onProjectChanged);
        window.removeEventListener('bw-machine-extracted', this._onMachineExtracted);
        window.removeEventListener('bw-machine-invalidated', this._onMachineInvalidated);
        window.removeEventListener('bw-circuit-replaced', this._onCircuitReplaced);
        window.removeEventListener('bw-cp1-circuit-detached', this._onCp1CircuitDetached);
        window.removeEventListener('bw-cardiac-detached', this._onCardiacDetached);
        window.removeEventListener('bw-cardiac-run', this._onCardiacRun);
        window.removeEventListener('bw-cardiac-pause', this._onCardiacPause);
        if (this._onBoardSource) window.removeEventListener('bw-board-source', this._onBoardSource);
        window.removeEventListener('bw-code-run-route-change', this._onCodeRunRouteChange);
        window.removeEventListener('bw-run-project-in-debugger', this.onRunProjectInDebugger);
        window.removeEventListener('bw-machine-media-load', this._onMediaLoad);
        window.removeEventListener('bw-asm-rom-ready', this._onAsmRomReady);
        this._teardownRunner();
    }

    tx (key) {
        const table = L10N[pickLocale(this.props.locale, L10N)];
        return table[key] || L10N.en[key];
    }

    /** Destroy whatever runner exists OR is still being created. The
     *  creation is async (a chunk import), so a plain state check races —
     *  two concurrent runner() calls once produced two live machines. */
    _teardownRunner (mediaBoot = null, replacementBoard = null) {
        const previousMediaBoot = this._mediaBoot;
        if (previousMediaBoot !== mediaBoot) {
            this._mediaBoot = null;
            previousMediaBoot?.cancel();
        }
        this._firmwareRead = null;
        this._stepRequest = null;
        const sql = this._sqliteSession;
        if (sql && sql.runtime.bwSqliteSession === sql) delete sql.runtime.bwSqliteSession;
        this._sqliteSession = null;
        const p = this._runnerPromise;
        this._runnerPromise = null;
        this._startingRunner = null;
        this._runnerOwnership.release();
        this._ideDebug?.release();
        this._ideDebug = null;
        this._consolePanel?.removeListener(this._onConsoleWidgetsChanged);
        this._consolePanel = null;
        if (this._routed6502Console) this._publish6502Console();
        this._guestTerminal?.close();
        this._guestTerminal = null;
        this._pcControllerCleanup?.();
        this._pcControllerCleanup = null;
        // Accepted release writes publish synchronously. Silence the old
        // runner first, while its target is still alive to receive touch-up.
        this.releaseSamdButtons();
        this._cancelSessionImport();
        this._invalidateHddDownload();
        this._hddDownloadRunner = null;
        this._hddDownloadPhase = 'idle';
        this._runnerStoppedExplicitly = false;
        // The host shows a runner's board only while that runner lives (B8).
        if (this.props.onRunnerGone) this.props.onRunnerGone(replacementBoard);
        // Stop mirroring the old machine's video / draining its keyboard into the
        // Widgets pane before it is destroyed; the next boot starts its own.
        // An idle debugger owns no machine outputs and must not stop an external mirror.
        if ((p || this.state.runner) && typeof window !== 'undefined' && typeof window.bwStopMachineVideo === 'function') {
            window.bwStopMachineVideo();
        }
        if ((p || this.state.runner) && typeof window !== 'undefined' && typeof window.bwStopMachineKeyboard === 'function') {
            window.bwStopMachineKeyboard();
        }
        if ((p || this.state.runner) && typeof window !== 'undefined' && typeof window.bwStopMachineAudio === 'function') {
            window.bwStopMachineAudio();
        }
        if (p) {
            p.then(r => { if (r) r.destroy(); }).catch(() => {});
        } else if (this.state.runner) {
            this.state.runner.destroy();
        }
    }

    async runner () {
        if (this._runnerPromise) return this._runnerPromise;
        this._runnerPromise = this._createRunner(this._runnerOwnership.claim());
        return this._runnerPromise;
    }

    async _createRunner (claim) {
        // This claim owns the configuration at creation time. Reading the
        // panel's mutable media after the lazy import could give a stale
        // runner its replacement's launch control, which teardown would cancel.
        const vm = this.props.vm;
        const {kind, machineConfig, labwiredChip, esp32s3Console, esp32S040McuId} = this.state;
        const bootMedia = this._bootMedia;
        const userFirmware = this._userFirmware;
        const codeRoute = bootMedia ? bootMedia.codeRoute || null : userFirmware ? this._codeFirmwareRoute || null : null;
        let idePublication = null;
        const {createDebugRunner} = await import(
            /* webpackChunkName: "bw-debug" */ '../../lib/bw-debug/debug-runner.js');
        const runner = createDebugRunner({
            vm,
            targetKind: kind,
            machineConfig,
            bootMedia,
            labwiredChip: kind === 'labwired' ? (labwiredChip || null) : null,
            esp32s3Console,
            esp32S040McuId: esp32S040McuId || null,
            ownsRunner: () => this._runnerOwnership.isCurrent(claim),
            // A replaced runner still inside its attach await publishes
            // attaching/ready when that await resolves; dropped, not applied
            // over its replacement's phase.
            onChange: this._runnerOwnership.guard(claim, (ui) => {
                this._updateHddDownloadSession(runner, ui);
                // Runner notifications arrive from rAF/target callbacks, outside
                // React 16's event batching. The local panel and its CircuitTab
                // parent both consume the same snapshot; without an explicit
                // batch their two setState calls cause two complete legacy-root
                // render/commit passes. Batching changes only when React flushes
                // these synchronous consumers, not which snapshot either sees.
                ReactDOM.unstable_batchedUpdates(() => {
                    idePublication?.publish(ui);
                    if (runner.console6502Source) {
                        this._watchConsoleWidgets(runner);
                        this._publish6502Console(runner, ui);
                    }
                    this._updatePcController?.(runner);
                    if (this._guestTerminal?.runner === runner && this._guestTerminal.raw === runner.terminal) {
                        this._guestTerminal.update(ui);
                    }
                    else if (runner.terminal || runner.pybadgeGpio || runner.microbitGpio || runner.calliopeGpio || ui.serialOutput?.length) {
                        this._mountGuestTerminal(runner, ui, !bootMedia?.keepCircuitView);
                    }
                    this.setState({ui});
                    // The board only exists after attach, and the tab has to be told:
                    // until it is, the designer is showing a board of its own that
                    // nothing drives. See circuit-tab.jsx.
                    if (this.props.onRunnerChange) this.props.onRunnerChange(runner, ui);
                });
            })
        });
        runner.blinkOutputOnly = Boolean(bootMedia?.asmBlink || userFirmware?.blinkOutputOnly);
        if (userFirmware && typeof runner.setFirmware === 'function') {
            runner.setFirmware(userFirmware);
        }
        // Torn down while the chunk import was pending: the teardown destroys
        // this instance, so it must not become the panel's runner either.
        if (!this._runnerOwnership.isCurrent(claim)) return runner;
        idePublication = codeIdeSessionFor(vm).register(createCodeDebugAdapter({
            runner, target: kind, route: codeRoute,
            // Only an image delivered by Code WITH its debug map names the
            // authored source; picked files and blocks builds stay unmapped.
            source: codeRoute && (userFirmware?.debugInfo || bootMedia?.riscvDebugInfo || bootMedia?.romDebugInfo)?.source?.id || null,
            onStop: () => this.onStop(),
            beforeCommand: () => this._invalidateHddDownload()
        }));
        runner.setSpeed?.(this.state.speed ?? 1);
        this._ideDebug = idePublication;
        if (this.props.onRunnerChange) this.props.onRunnerChange(runner, this.state.ui);
        // setState is async, so hand the instance back directly rather than
        // reading it out of state on the very next line.
        this.setState({runner});
        return runner;
    }

    async _startRunner (runner, options) {
        if (this._startingRunner === runner) return {accepted: false, code: 'pending'};
        this._startingRunner = runner;
        try {
            return await runner.start(options);
        } finally {
            if (this._startingRunner === runner) this._startingRunner = null;
        }
    }

    async onStart ({restart = false, isCurrent = () => true, mediaBoot = null, paused = false} = {}) {
        if (!isCurrent()) return false;
        if (restart) this._teardownRunner();
        this._invalidateHddDownload();
        this._runnerStoppedExplicitly = false;
        const stopGeneration = this._stopGeneration;
        const runToken = this.props.runToken || 0;
        if (!this._runnerPromise && !this.state.runner) {
            this.setState({ui: {phase: 'attaching', message: ''}});
        }
        if (!isCurrent()) return false;
        const pending = this.runner();
        const owner = this._runnerPromise;
        const ownsStart = () => this._runnerPromise === owner && this._stopGeneration === stopGeneration && isCurrent();
        try {
            const runner = await pending;
            if (!ownsStart()) return false;
            if (!paused && !restart && this.state.ui.phase === 'paused') runner.resume();
            else {
                const started = await this._startRunner(runner, paused ? {paused: true} : undefined);
                if (started?.accepted === false && started.code !== 'pending') {
                    this._recordBootRefusal?.('machine start refused', {code: started.code || null,
                        reason: started.reason || null, kind: this.state.kind || null});
                }
                if (!ownsStart() || started?.accepted === false) return false;
                if (this.state.kind === 'labwired') this.mirrorRunnerDisplay(runner);
                else if (!this._bootMedia && ['i8086', 'i80286', 'i80386'].includes(this.state.kind)) {
                    this.mirrorRunnerDisplay(runner, this.state.kind === 'i8086' ? 'xt-set1' : 'at-set1');
                }
                if (!ownsStart()) return false;
                this._mountGuestTerminal(runner, runner.state(), !this._bootMedia?.keepCircuitView,
                    Boolean(this._userFirmware?.focusController));
            }
            if (!ownsStart()) return false;
            const retained = typeof window !== 'undefined' ? window.__bwPendingMedia : null;
            const detail = retained?.type === 'asm' ? this._lastAsmDetail : this._lastMediaDetail;
            if (!mediaBoot && !paused && retained && retained.detail === detail) {
                retained.lastRunToken = runToken;
                delete retained.stoppedAtRunToken;
            }
            return runner;
        } catch (error) {
            if (!ownsStart()) return false;
            if (this.state.ui.phase === 'attaching') {
                this._teardownRunner(mediaBoot);
                this.setState({runner: null, ui: {phase: 'error', message: error.message}});
            }
            throw error;
        }
    }

    async readyCardiac () {
        const pending = this.runner();
        const owner = this._runnerPromise;
        const runner = await pending;
        if (this._runnerPromise !== owner) throw new Error('The selected machine changed.');
        if (!runner.cardiacSnapshot()) await this._startRunner(runner, {paused: true});
        if (this._runnerPromise !== owner || !runner.cardiacSnapshot()) {
            throw new Error(this.state.ui.message || 'CARDIAC could not start.');
        }
        return runner;
    }

    async runCp1Program (assembly, signal) {
        if (signal.aborted) return;
        const pending = this.runner();
        const owner = this._runnerPromise;
        const runner = await pending;
        if (signal.aborted || this._runnerPromise !== owner) return;
        if (!runner.cp1Snapshot()) {
            await this._startRunner(runner, {paused: true});
            if (signal.aborted || this._runnerPromise !== owner) return;
            if (!runner.cp1Snapshot()) throw new Error(this.state.ui.message || 'The CP1 monitor could not start.');
        }
        runner.cp1RunProgram(assembly);
    }

    // Direct launches lack a declared screen widget, so size one from the
    // frame the hardware reports. The mirror tracks subsequent mode changes.
    mirrorRunnerDisplay (runner, keyboardSet) {
        // A placed S040 already owns its display and touch face in the circuit.
        // Do not replace that view with the generic controller mirror.
        if (runner?.esp32S040PartId) return;
        const selected = String(this.state.labwiredChip || '');
        if (!keyboardSet && !(runner?.microbitTft || selected.startsWith('board:') ||
            selected === 'firmware:esp32-4848s040-merged-flash' ||
            selected === 'software:samd51-no-asf-simulation' || selected === PYBADGE_UART_SIM)) return;
        if (typeof runner.video !== 'function' || typeof window === 'undefined' ||
            typeof window.bwMirrorMachineVideo !== 'function') return;
        const first = runner.video();
        // The micro:bit console must remain visible for run state and serial;
        // Widgets still receives its live display and can be opened on demand.
        const keepCircuitView = !this._bootMedia && this._userFirmware && this._keepFirmwareView;
        window.bwMirrorMachineVideo({videoFn: () => runner.video(),
            ...(keepCircuitView && {focusController: false}),
            keyboardSet,
            ...(keyboardSet ? {face: 'pc'} : {}),
            keyInFn: typeof runner.keyIn === 'function' ? byte => runner.keyIn(byte) : null,
            mouseInFn: typeof runner.mouseIn === 'function' ? event => runner.mouseIn(event) : null,
            ...(selected === PYBADGE_UART_SIM || runner.microbitTft ? {transient: true} : {}),
            ...(selected === 'board:microbit-v2' || selected === PYBADGE_UART_SIM || runner.calliopeGpio ? {focusController: false} : {}), widget: {
            name: keyboardSet ? (keyboardSet === 'xt-set1' ? 'PC screen' : 'AT VGA') :
                selected === PYBADGE_UART_SIM ? 'PyBadge TFT' : runner.microbitTft ? 'micro:bit External TFT' : 'LabWired display',
            type: 'simplevga', source: 'video',
            config: {width: (first && first.width) || (selected.includes('esp32-4848s040') ? 480 : 128),
                height: (first && first.height) || (selected.includes('esp32-4848s040') ? 480 :
                    selected.startsWith('software:') || runner.microbitTft ? 160 : 64)}
        }});
    }

    setSamdButton (name, pressed) {
        const runner = this.state.runner;
        if (!runner || typeof runner.setInputs !== 'function' || this._samdPressed.has(name) === pressed) return;
        const result = runner.setInputs([{component: 'buttons', channel: name, value: pressed ? 1 : 0}]);
        if (result.accepted) {
            if (pressed) this._samdPressed.add(name); else this._samdPressed.delete(name);
        }
        this.setState({samdInputError: result.accepted ? null : result.reason || result.code});
    }

    releaseSamdButtons () {
        const runner = this.state.runner;
        if (runner && typeof runner.setInputs === 'function' && this._samdPressed.size) {
            runner.setInputs([...this._samdPressed].map(channel => ({component: 'buttons', channel, value: 0})));
        }
        this._samdPressed.clear();
    }

    _mountGuestTerminal (runner, ui, preferController = true, focusOnOpen = false, {userRequested = false} = {}) {
        if (runner.blinkOutputOnly || ['cp1', 'cardiac'].includes(this.state.kind)) return;
        const keepFirmwareView = !userRequested && !this._bootMedia && this._userFirmware && this._keepFirmwareView;
        const focusRequested = focusOnOpen && !keepFirmwareView;
        if ((!focusRequested && this._guestTerminal?.runner === runner && this._guestTerminal.raw === runner.terminal) ||
            typeof window.bwMirrorMachineTerminal !== 'function' ||
            !['ready', 'running', 'paused', 'stepping', 'exited'].includes(ui.phase)) return;
        const raw = runner.terminal;
        const captureFilesystem = runner.captureXv6Filesystem;
        const writable = typeof runner.sendSerial === 'function';
        const pc = ['i8086', 'i80286', 'i80386'].includes(this.state.kind);
        if (!raw && !runner.firmwareVdu && !ui.serialOutput?.length &&
            (!writable || (pc && !runner.i8086MediaIo?.serial))) return;
        const sink = new Set();
        const gpio = runner.pybadgeGpio || runner.microbitGpio || runner.calliopeGpio;
        const gpioSink = new Set();
        let release = null;
        const getText = snapshot => {
            const serial = (snapshot.serialOutput || []).join('\n');
            return serial.trim() ? serial : runner.dosScreenText?.().join('\n').trimEnd() || serial;
        };
        let text = getText(ui);
        let phase = ui.phase;
        let pins = gpio?.snapshot(phase === 'running');
        const updatePins = () => {
            if (!gpio) return;
            const next = gpio.snapshot(phase === 'running');
            if (Object.keys(next).every(key => next[key] === pins[key])) return;
            pins = next;
            for (const listener of gpioSink) listener(pins);
        };
        const session = {
            raw,
            vdu: runner.firmwareVdu,
            focusOnOpen: focusRequested,
            title: raw ? `Terminal ${raw.cols}×${raw.rows}`
                : runner.terminalName || runner.i8086MediaIo?.terminalName || (pc ? 'PC serial' : this.state.kind === 'eater6502' ? 'ACIA' : 'Serial'),
            help: this.tx(raw?.kind === 'xv6' ? 'xv6TerminalHint' :
                raw?.kind === 'pico' ? 'picoTerminalHint' : raw ? 'terminalHint' : 'serialHint'),
            ...(captureFilesystem && {
                exportImageLabel: this.tx('xv6Save'),
                exportImage: (isCurrent = () => true) => {
                    const ownsExport = () => Boolean(release) && isCurrent();
                    if (ownsExport()) return saveDiskImage('xv6-filesystem.img', captureFilesystem(), ownsExport);
                }
            }),
            ...(gpio && {gpio: {
                kind: runner.calliopeGpio ? 'calliope' : runner.microbitGpio ? 'microbit' : 'pybadge',
                subscribe: listener => {
                    gpioSink.add(listener);
                    listener(pins);
                    return () => gpioSink.delete(listener);
                },
                ...(gpio.setPressed && {setPressed: pressed => {
                    if (pressed && phase !== 'running') return;
                    gpio.setPressed(pressed);
                    if (phase !== 'closed') updatePins();
                }})
            }}),
            ...(runner.microbitGpio && typeof runner.video === 'function' && {
                microbitMatrix: () => phase === 'closed' ? null : gpio.matrix ? gpio.matrix() : runner.video(),
                ...(gpio.setButton && {microbitButton: (button, pressed) => {
                    if (phase !== 'closed' && (!pressed || phase === 'running')) gpio.setButton(button, pressed);
                }})
            }),
            inputLabel: this.tx('serialSend'),
            send: writable ? line => sendConsoleLine(runner, line) : null,
            subscribe: listener => {
                sink.add(listener);
                listener(text);
                return () => sink.delete(listener);
            }
        };
        const canFocusOutput = !keepFirmwareView && preferController;
        let focused = focusRequested || (canFocusOutput &&
            (Boolean(raw) || Boolean(text.trim()) || this._userFirmware?.focusController ||
            ['eater6502', 'z80', 'riscv32'].includes(this.state.kind) ||
            pc && !runner.i8086MediaIo?.display || this.state.kind === 'rp2040js' && Boolean(this._bootMedia)));
        this._guestTerminal?.close();
        const route = enabled => {
            if (enabled && !release) release = window.bwMirrorMachineTerminal(session, focused);
            if (!enabled && release) {
                release();
                release = null;
            }
        };
        this._guestTerminal = {runner, raw, route, close: () => {
            phase = 'closed';
            gpio?.release?.();
            route(false);
        }, update: snapshot => {
            phase = snapshot.phase;
            updatePins();
            if (raw) return;
            const next = getText(snapshot);
            if (next === text) return;
            text = next;
            for (const listener of sink) listener(text);
            if (canFocusOutput && !focused && release && text.trim()) {
                focused = true;
                this._showPcController();
            }
        }};
        route(!runner.console6502Source || this.state.consoleDestination === 'controller');
    }

    _showPcController () {
        this.props.vm?.runtime?.controllerPanel?.setMode('play');
        window.dispatchEvent(new CustomEvent('bw-settings-change',
            {detail: {key: 'bw-debug-dock', value: 'controller'}}));
    }

    _installBlinkController (runner, blink) {
        const panel = this.props.vm?.runtime?.controllerPanel;
        if (!panel) return;
        const name = `Blink 0 · ${blink.label}`;
        const existing = panel.getWidget(name);
        const widget = existing ?? panel.addWidget(name, 'bargraph', {segments: 1, min: 0, max: 1}, {x: 8, y: 8});
        const attached = () => panel.getWidget(widget.name) === widget;
        this._updatePcController = active => {
            if (active !== runner || widget.type !== 'bargraph' || !attached()) return;
            const value = blink.led ? Number((runner.board()?.ledBrightnessNow(blink.led) || 0) > 0.01) :
                runner.asmBlinkValue();
            if (widget.state.value !== value) panel.setBargraphValue(widget.name, value);
        };
        this._updatePcController(runner);
        this._pcControllerCleanup = () => {
            this._updatePcController = null;
            if (!existing && attached()) panel.removeWidget(widget.name);
        };
        panel.setMode('play');
        setCircuitView({fullWidth: false, dock: 'controller'});
    }

    _switchInputFor (runner) {
        const routes = this._switchInputRoutes ??= new WeakMap();
        const cached = routes.get(runner);
        if (cached) return cached;
        const send = (chip, port, bit, level) => {
            if (this.state.runner !== runner || typeof runner.setInput !== 'function') return false;
            const accepted = runner.setInput(chip, port, bit, level);
            if (accepted !== false && this.state.runner === runner) {
                this._updatePcController?.(runner);
                this.forceUpdate();
            }
            return accepted;
        };
        // Keep SwitchPanel's callbacks stable across frame updates.
        routes.set(runner, send);
        return send;
    }

    _installPcController (runner, {displayName, blinkLed, focusController = true}) {
        const runtime = this.props.vm?.runtime;
        const panel = runtime?.controllerPanel;
        if (!panel) return;
        const {gpio} = runner.i8086MediaIo;
        const blinkBoard = gpio && blinkLed ? runner.board() : null;
        const wiredBlinkLed = blinkBoard?.parts?.some(part => part.id === 'led0' && part.kind === 'led');
        let syncPcSwitch;
        let gpioWidget;
        let ownedGpio;
        if (gpio && runner.outputs) {
            gpioWidget = panel.getWidget('PC GPIO');
            if (!gpioWidget) {
                ownedGpio = panel.addWidget('PC GPIO', 'bargraph', {
                    segments: blinkLed ? 1 : 8, min: 0, max: blinkLed ? 1 : 255,
                    ...(blinkLed ? {label: 'PB0'} : {})
                }, {x: 8, y: 8});
                gpioWidget = ownedGpio;
            }
            const input = runner.inputs?.find(item => String(item.port).toUpperCase() === 'C');
            if (input && runner.setInput && !runner.board()) {
                const name = 'PC switch';
                if (!panel.getWidget(name)) {
                    const widget = panel.addWidget(name, 'button', {label: 'PC0', toggle: true}, {x: 8, y: 104});
                    const attached = () => panel.getWidget(widget.name) === widget;
                    const portState = () => runner.outputs().find(port => port.chip === input.chip && port.port === input.port);
                    let syncing = false;
                    syncPcSwitch = () => {
                        if (!attached() || !widget.config.toggle) return;
                        const port = portState();
                        const disabled = !port || Boolean(port.dir & 1);
                        if (Boolean(widget.config.inputDisabled) !== disabled) {
                            panel.setWidgetConfig(widget.name, {inputDisabled: disabled});
                        }
                        const closed = !disabled && !(port.pins & 1);
                        if (widget.state.pressed === closed) return;
                        syncing = true;
                        try { panel.setButtonInput(widget.name, true); }
                        finally { syncing = false; }
                    };
                    const onInput = (kind, event) => {
                        if (syncing || kind !== 'input' || event.name !== widget.name || !attached()) return;
                        const port = portState();
                        if (port && !(port.dir & 1)) runner.setInput(input.chip, input.port, 0, event.pressed ? 0 : 1);
                        syncPcSwitch();
                        this.forceUpdate();
                    };
                    panel.addListener(onInput);
                    this._removePcSwitch = () => {
                        panel.removeListener(onInput);
                        if (attached()) panel.removeWidget(widget.name);
                    };
                }
            }
        }
        this._updatePcController = active => {
            if (active !== runner) return;
            syncPcSwitch?.();
            if (gpioWidget?.type === 'bargraph' && panel.getWidget(gpioWidget.name) === gpioWidget) {
                let mask;
                if (wiredBlinkLed) {
                    mask = Number(blinkBoard.isPowered() && blinkBoard.ledBrightnessNow('led0') > 0.01);
                } else {
                    const port = runner.outputs?.().find(item => String(item.port).toUpperCase() === (gpio === 'A' ? 'A' : 'B'));
                    mask = (port?.value ?? 0) & (port?.dir ?? 0) & (blinkLed ? 1 : 255);
                }
                if (gpioWidget.state.value !== mask) panel.setBargraphValue(gpioWidget.name, mask);
            }
        };
        const onPowerChange = event => {
            if (event.type === 'power') this._updatePcController?.(runner);
        };
        if (wiredBlinkLed) blinkBoard.onChange(onPowerChange);
        this._updatePcController(runner);
        this._pcControllerCleanup = () => {
            if (wiredBlinkLed) blinkBoard.offChange(onPowerChange);
            this._updatePcController = null;
            this._removePcSwitch?.();
            this._removePcSwitch = null;
            if (ownedGpio && panel.getWidget(ownedGpio.name) === ownedGpio) panel.removeWidget(ownedGpio.name);
        };
        if (focusController && !displayName && gpio) this._showPcController();
    }

    _watchConsoleWidgets (runner) {
        if (!runner.console6502Source || this._consolePanel) return;
        this._consolePanel = this.props.vm?.runtime?.controllerPanel;
        this._onConsoleWidgetsChanged = (event, detail) => {
            if (!['add', 'remove', 'rename', 'bind', 'layout'].includes(event)) return;
            const destination = this.state.consoleDestination;
            const renamed = event === 'rename' && detail.oldName === destination ? detail.newName : destination;
            const next = renamed === 'controller' ||
                isConsoleMonitor(this._consolePanel.getWidget(renamed)) ? renamed : 'controller';
            if (next === destination) this.forceUpdate();
            else this.setState({consoleDestination: next},
                () => this._publish6502Console(this.state.runner, this.state.ui));
        };
        this._consolePanel?.addListener(this._onConsoleWidgetsChanged);
    }

    _publish6502Console (runner, ui) {
        const runtime = this.props.vm?.runtime;
        if (!runtime) return;
        const previous = runtime.bw6502Console;
        const destination = this.state.consoleDestination;
        if (runner?.console6502Source && this._guestTerminal?.runner === runner) {
            this._guestTerminal.route(destination === 'controller');
        }
        const widget = runtime.controllerPanel?.getWidget(destination);
        if (!runner?.console6502Source || !['ready', 'running', 'paused', 'stepping'].includes(ui?.phase) ||
            !isConsoleMonitor(widget)) {
            if (this._routed6502Console && previous === this._routed6502Console) {
                delete runtime.bw6502Console;
                runtime.emit(CONSOLE_6502_CHANGED);
            }
            this._routed6502Console = null;
            return;
        }
        const text = (ui.serialOutput || []).join('\n');
        if (previous && previous === this._routed6502Console &&
            previous.runner === runner && previous.destination === destination && previous.text === text) return;
        this._routed6502Console = {runner, destination, text, source: runner.console6502Source};
        runtime.bw6502Console = this._routed6502Console;
        runtime.emit(CONSOLE_6502_CHANGED);
    }

    onModemInput (e) { this.setState({modemInput: e.target.value, modemStatus: null}); }

    onModemKeyDown (e) {
        if (e.key !== 'Enter') return;
        e.preventDefault();
        this.onModemSend();
    }

    async onModemSend () {
        const runner = this.state.runner;
        const message = this.state.modemInput;
        if (!runner || typeof runner.sendBlinkenrocket !== 'function' || !message) return;
        try {
            const result = await runner.sendBlinkenrocket(message);
            this.setState({modemInput: '', modemStatus: result});
        } catch (error) {
            this.setState({modemStatus: {accepted: false, reason: error.message}});
        }
    }

    _supportsHddDownload (runner) {
        return !!(runner && typeof runner.snapshotAtaMaster === 'function' &&
            typeof runner.ataSnapshotIdentity === 'function' &&
            typeof runner.supports === 'function' && runner.supports('snapshotAtaMaster') === true);
    }

    _invalidateHddDownload () {
        this._hddDownloadToken = {};
        if (this._hddDownload) this._hddDownload.dispose();
        this._hddDownload = null;
        this._hddDownloadPending = false;
        if (this._hddDownloadMounted && (this.state.hddDownloadBusy || this.state.hddDownloadStatus)) {
            this.setState({hddDownloadBusy: false, hddDownloadStatus: null});
        }
    }

    _updateHddDownloadSession (runner, ui) {
        if (runner !== this._hddDownloadRunner ||
            (this._hddDownloadPhase === 'paused' && ui.phase !== 'paused') ||
            (this._hddDownloadPhase === 'paused' && ui.phase === 'paused' &&
                ui.session?.why !== this._hddDownloadHalt)) {
            this._invalidateHddDownload();
        }
        this._hddDownloadRunner = runner;
        this._hddDownloadPhase = ui.phase;
        this._hddDownloadHalt = ui.session?.why;
    }

    _hddDownloadSession () {
        const runner = this.state.runner;
        if (!this._hddDownloadMounted || this.state.ui.phase !== 'paused' ||
            this._hddDownloadPhase !== 'paused' || runner !== this._hddDownloadRunner ||
            !this._supportsHddDownload(runner)) return null;
        const identity = runner.ataSnapshotIdentity();
        return identity ? {target: runner, identity, panelToken: this._hddDownloadToken} : null;
    }

    async onHddDownload () {
        const session = this._hddDownloadSession();
        if (!session || this._hddDownloadPending) return;
        if (!this._hddDownload) this._hddDownload = createRawHddDownload({
            getActiveSession: () => this._hddDownloadSession()
        });
        const helper = this._hddDownload;
        this._hddDownloadPending = true;
        this.setState({hddDownloadBusy: true, hddDownloadStatus: this.tx('hddDownloadPreparing')});
        let result;
        try { result = await helper.download(); }
        catch (error) { result = {refused: {reason: String(error?.message || error)}}; }
        if (!this._hddDownloadMounted || this._hddDownload !== helper ||
            this._hddDownloadToken !== session.panelToken || this.state.runner !== session.target) return;
        this._hddDownloadPending = false;
        const current = this._hddDownloadSession()?.identity === session.identity;
        const status = result.refused ? result.refused.reason : this.tx('hddDownloadInitiated');
        this.setState({hddDownloadBusy: false, hddDownloadStatus: current ? status : null});
    }

    // Code's source stepper renders into this node; tell Code when it appears or goes.
    announceCodeDebugSlot = codeDebugSlotRef();

    onPause () { if (this.state.runner) this.state.runner.pause(); }
    onStop () {
        const mediaBoot = this._mediaBoot;
        this._stoppedRunToken = this.props.runToken || 0;
        this._stopGeneration = (this._stopGeneration || 0) + 1;
        this._firmwareRead = null;
        this._cancelSessionImport();
        this._lastAsmDetailStopped = true;
        const pending = typeof window !== 'undefined' ? window.__bwPendingMedia : null;
        const detail = pending?.type === 'asm' ? this._lastAsmDetail : this._lastMediaDetail;
        if (pending && pending.detail === detail) {
            if (pending.type === 'asm' || pending.claimed) pending.stoppedAtRunToken = this._stoppedRunToken;
            else delete window.__bwPendingMedia;
        }
        this._invalidateHddDownload();
        const microbitBasic = this.state.labwiredChip === MICROBIT_V2_LABWIRED_BOARD && this._userFirmware?.device === 'microbit';
        if (this._codeFirmware && (this._userFirmware?.clearOnStop || this.state.labwiredChip === PYBADGE_UART_SIM ||
            microbitBasic)) {
            if (window.__bwPendingMedia?.detail?.firmware === this._userFirmware) delete window.__bwPendingMedia;
            this._teardownRunner();
            this._userFirmware = null;
            this._codeFirmware = false;
            this.setState({runner: null, firmwareName: null, labwiredChip: '', ui: {phase: 'idle', message: ''}});
            return;
        }
        const {runner, ui} = this.state;
        if (this._startingRunner || (!runner && this._runnerPromise) ||
            ui.phase === 'building' || ui.phase === 'attaching') {
            this._teardownRunner();
            this._runnerStoppedExplicitly = true;
            this.setState({runner: null, ui: {phase: 'idle', message: ''}});
        } else if (runner) {
            this.releaseSamdButtons();
            this._runnerStoppedExplicitly = true;
            runner.stop();
        } else {
            this.setState({ui: {phase: 'idle', message: ''}});
        }
        if (this._mediaBoot === mediaBoot) this._mediaBoot = null;
        mediaBoot?.cancel();
    }

    onToolbarStop = () => {
        const {runToken, onDebuggerStop} = this.props;
        this.onStop();
        // Keep this flag stopped even if the panel instance is replaced.
        onDebuggerStop?.(runToken || 0);
    };

    async onStep () {
        const {phase} = this.state.ui;
        if (this._stepRequest || ['running', 'stepping', 'building', 'attaching'].includes(phase)) return;
        const vm = this.props.vm;
        const generation = this._stopGeneration;
        const request = this._stepRequest = {};
        const current = () => this._stepRequest === request && this.props.vm === vm &&
            this._stopGeneration === generation;
        this._invalidateHddDownload();
        try {
            if (phase !== 'paused' && !await this.onStart({paused: true, isCurrent: current})) return;
            if (!current()) return;
            const pending = this.runner();
            const owner = this._runnerPromise;
            const runner = await pending;
            if (!current() || this._runnerPromise !== owner) return;
            const snapshot = runner.state();
            if (snapshot.phase !== 'paused') return;
            const kind = this.stepKind(snapshot.capabilities);
            if (kind) runner.step(kind);
        } catch (error) {
            if (current()) this.setState({ui: {phase: 'error', message: error.message}});
        } finally {
            if (this._stepRequest === request) this._stepRequest = null;
        }
    }

    stepKind (capabilities) {
        const steps = capabilities?.steps;
        const machineCode = Boolean(this._userFirmware || this._bootMedia);
        if (!steps) return machineCode ? 'insn' : 'block';
        if (steps.includes('insn') && (machineCode || !steps.includes('block'))) return 'insn';
        return steps.includes('block') ? 'block' : null;
    }
    onReverseStep () {
        this._invalidateHddDownload();
        const runner = this.state.runner;
        if (!runner) return;
        const result = runner.reverseStepDebugInstruction();
        this.setState({reverseStatus: result.accepted ? null : result});
    }

    onReverseCycle () {
        this._invalidateHddDownload();
        const runner = this.state.runner;
        if (!runner || typeof runner.reverseStepDebugCycle !== 'function') return;
        const result = runner.reverseStepDebugCycle();
        this.setState({reverseStatus: result.accepted ? null : result});
    }

    onReverseContinue () {
        this._invalidateHddDownload();
        const runner = this.state.runner;
        if (!runner) return;
        const result = runner.reverseContinueDebug();
        this.setState({reverseStatus: result.accepted ? null : result});
    }
    onSpeed (e) {
        const speed = Number(e.target.value);
        if (![0.1, 0.5, 1, 4].includes(speed)) return;
        this.setState({speed});
        this.state.runner?.setSpeed(speed);
    }

    onRecord () {
        const runner = this.state.runner;
        if (!runner) return;
        const current = runner.debugRecordingStatus();
        const result = current.active ? runner.stopDebugRecording() : runner.startDebugRecording();
        this.setState({recordingStatus: result.accepted === false ? result : runner.debugRecordingStatus()});
    }

    onCheckpoint () {
        const runner = this.state.runner;
        if (!runner) return;
        const result = runner.checkpointDebugRecording();
        this.setState({recordingStatus: result.accepted === false ? result : runner.debugRecordingStatus()});
    }

    onRestoreLast () {
        this._invalidateHddDownload();
        const runner = this.state.runner;
        if (!runner) return;
        const checkpoints = runner.debugRecorder().checkpointSummary();
        const latest = checkpoints.at(-1);
        if (!latest) return;
        const result = runner.restoreDebugCheckpoint(latest.eventCursor);
        this.setState({recordingStatus: result.accepted === false ? result : runner.debugRecordingStatus()});
    }

    onTimelineRefresh () {
        const runner = this.state.runner;
        if (!runner) return;
        runner.drainDebugEvents(512);
        this.setState({timelineStatus: null});
    }

    navigateTimeline (operation) {
        const runner = this.state.runner;
        if (!runner) return;
        const result = operation(runner.debugTimeline());
        if (result.accepted && result.event) runner.debugTimingWaveform().selectEvent(result.event.seq);
        this.setState({timelineStatus: result.accepted ? null : result});
    }

    onTimelineOlder () { this.navigateTimeline(timeline => timeline.older()); }
    onTimelineNewer () { this.navigateTimeline(timeline => timeline.newer()); }
    onTimelineLatest () { this.navigateTimeline(timeline => timeline.latest()); }
    onTimelineCheckpoint () {
        const runner = this.state.runner;
        const latest = runner?.debugRecorder().checkpointSummary().at(-1);
        if (!latest) return;
        this.navigateTimeline(timeline => timeline.seekCursor(latest.eventCursor));
    }

    onTimelineGoSelected () {
        this._invalidateHddDownload();
        const runner = this.state.runner;
        if (!runner) return;
        const result = runner.seekSelectedDebugEvent();
        this.setState({timelineStatus: result.accepted ? null : result});
    }

    selectedHistoryCursor () {
        const runner = this.state.runner;
        const event = runner?.debugTimeline().state().selectedEvent;
        const branch = runner?.debugBranchSummaries().find(item => item.active);
        const boundary = event && runner.debugTimeline().selectedBoundaryCursor();
        return boundary?.accepted && branch ?
            {branchId: branch.branchId, eventCursor: boundary.boundaryCursor} : null;
    }

    async onAddBookmark () {
        const {runner} = this.state;
        const identity = runner?.debugEditIdentity();
        const cursor = this.selectedHistoryCursor();
        if (!cursor || !identity) return;
        const label = await promptAsync('Bookmark label');
        if (label === null || this.state.runner !== runner || runner.debugEditIdentity() !== identity) return;
        const result = runner.addDebugBookmark({cursor, label});
        this.setState({historyStatus: result});
    }

    async onAddAnnotation () {
        const {runner} = this.state;
        const identity = runner?.debugEditIdentity();
        const cursor = this.selectedHistoryCursor();
        if (!cursor || !identity) return;
        const annotation = await promptAsync('Annotation');
        if (annotation === null || this.state.runner !== runner || runner.debugEditIdentity() !== identity) return;
        const result = runner.addDebugAnnotation({cursor, annotation});
        this.setState({historyStatus: result});
    }

    onCompareCheckpoints () {
        const runner = this.state.runner;
        if (!runner) return;
        const branch = runner.debugBranchSummaries().find(item => item.active);
        const checkpoints = branch?.checkpoints || [];
        if (checkpoints.length < 2) return;
        const cursor = checkpoint => ({branchId: branch.branchId, eventCursor: checkpoint.eventCursor});
        this.setState({historyStatus: runner.compareDebugCheckpoints(
            cursor(checkpoints.at(-2)), cursor(checkpoints.at(-1)))});
    }

    onWaveformSelect (seq) {
        const runner = this.state.runner;
        if (!runner) return;
        const result = runner.debugTimeline().selectEvent(seq);
        if (result.accepted) runner.debugTimingWaveform().selectEvent(seq);
        this.setState({timelineStatus: result.accepted ? null : result});
    }

    updateWaveform (operation) {
        const waveform = this.state.runner?.debugTimingWaveform();
        if (!waveform) return;
        const result = operation(waveform);
        if (result.accepted && result.selectedSeq !== undefined) {
            this.state.runner.debugTimeline().selectEvent(result.selectedSeq);
        }
        this.setState({timelineStatus: result.accepted ? null : result});
    }

    onWaveformZoom (factor) { this.updateWaveform(waveform => waveform.zoom(factor)); }
    onWaveformPan (delta) { this.updateWaveform(waveform => waveform.pan(delta)); }
    onWaveformSetTrigger (lane) {
        if (lane) this.updateWaveform(waveform => waveform.setTrigger({lane, edge: 'change'}));
    }
    onWaveformPreviousTrigger () { this.updateWaveform(waveform => waveform.previousTrigger()); }
    onWaveformNextTrigger () { this.updateWaveform(waveform => waveform.nextTrigger()); }
    onWaveformExport (format) {
        const waveform = this.state.runner?.debugTimingWaveform();
        if (!waveform) return;
        try {
            const body = format === 'vcd' ? waveform.exportVCD() : waveform.exportJSON();
            const blob = new Blob([body], {type: format === 'vcd' ? 'text/plain' : 'application/json'});
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url; anchor.download = `debug-timing.${format}`; anchor.click();
            URL.revokeObjectURL(url);
            this.setState({timelineStatus: null});
        } catch (error) {
            this.setState({timelineStatus: {accepted: false, code: 'waveform-export-refused',
                reason: error?.message || String(error)}});
        }
    }

    async onDebugSessionExport () {
        const runner = this.state.runner;
        if (!runner) return;
        this.setState({sessionTransferStatus: {message: 'Preparing session…'}});
        try {
            const result = await runner.exportDebugSession();
            if (!result.accepted) return this.setState({sessionTransferStatus: result});
            const blob = new Blob([result.text], {type: 'application/json'});
            const url = URL.createObjectURL(blob);
            const anchor = document.createElement('a');
            anchor.href = url; anchor.download = result.filename || 'debug-session.bwdebug'; anchor.click();
            URL.revokeObjectURL(url);
            this.setState({sessionTransferStatus: {accepted: true, message: 'Session exported'}});
        } catch (error) {
            this.setState({sessionTransferStatus: {accepted: false, code: 'session-export-failed',
                reason: error?.message || String(error)}});
        }
    }

    _cancelSessionImport () {
        if (!this._sessionImport) return;
        this._sessionImport = null;
        if (this._hddDownloadMounted) this.setState({sessionTransferStatus: null});
    }

    async onDebugSessionImport (file) {
        const {runner} = this.state;
        const identity = runner?.debugEditIdentity();
        if (!identity) return;
        const current = () => this._sessionImport === current &&
            this.state.runner === runner && runner.debugEditIdentity() === identity;
        this._sessionImport = current;
        this.setState({sessionTransferStatus: {message: 'Validating session…'}});
        try {
            const text = await file.text();
            if (!current()) return;
            this._invalidateHddDownload();
            const result = await runner.importDebugSession(text, current);
            if (!current()) return;
            this.setState({sessionTransferStatus: result.accepted ?
                {accepted: true, message: 'Session imported'} : result});
        } catch (error) {
            if (current()) this.setState({sessionTransferStatus: {accepted: false, code: 'session-import-failed',
                reason: error?.message || String(error)}});
        } finally {
            if (this._sessionImport === current) {
                if (!current()) this._cancelSessionImport();
                else this._sessionImport = null;
            }
        }
    }

    onBisectionMarkGood () { this.state.runner?.markDebugBisectionEndpoint('good'); }
    onBisectionMarkBad () { this.state.runner?.markDebugBisectionEndpoint('bad'); }
    onBisectionStart () { this.state.runner?.startDebugBisection(); }
    onBisectionCancel () { this.state.runner?.cancelDebugBisection(); }
    onCorrelatedTarget (targetId) { this.state.runner?.selectCorrelatedDebugTarget(targetId); }
    onCorrelatedEvent (cursor) { this.state.runner?.selectCorrelatedDebugEvent(cursor); }
    onCorrelatedTrigger () { this.state.runner?.addCorrelatedDebugTrigger(); }
    onCorrelatedCause () { this.state.runner?.followCorrelatedDebugCause(); }
    onCorrelatedCheckpoint () { this.state.runner?.checkpointCorrelatedDebugTargets(); }
    onCorrelatedRestore () { this._invalidateHddDownload(); this.state.runner?.restoreCorrelatedDebugTargets(); }

    render () {
        const {ui} = this.state;
        const {phase, message} = ui;
        const running = phase === 'running' || phase === 'stepping';
        const paused = phase === 'paused';
        const canDownloadHdd = this._supportsHddDownload(this.state.runner);
        const busy = phase === 'building' || phase === 'attaching';
        const noImageLoaded = phase === 'idle' && !this.state.runner &&
            !this._userFirmware && !this._bootMedia;
        const s040Selected = this.state.kind === 'labwired' &&
            ['board:esp32-4848s040', 'firmware:esp32-4848s040-merged-flash'].includes(this.state.labwiredChip);
        const s040Parts = this.props.s040PartIds || s040PartIds(this.props.vm?.runtime?.circuitBoard);
        const why = ui.session && ui.session.why;

        // Capabilities decide what is offered — never an assumption about which
        // target is attached. Before one is attached there is nothing to ask,
        // so the buttons reflect the phase alone.
        const caps = ui.capabilities;
        const stepKind = this.stepKind(caps);
        const canStep = Boolean(stepKind) && !running && !busy;
        const consoleMonitors = this.state.runner?.console6502Source ?
            (this.props.vm?.runtime?.controllerPanel?.getWidgets().filter(isConsoleMonitor) || []) : [];
        const consoleDestination = consoleMonitors.some(widget => widget.name === this.state.consoleDestination) ?
            this.state.consoleDestination : 'controller';

        const canSendBlinkenrocket = !!(this.state.runner &&
            typeof this.state.runner.sendBlinkenrocket === 'function');
        const recording = this.state.runner && this.state.runner.debugRecordingStatus();
        const recordingCaps = caps && (caps.recording || []);
        const canCheckpoint = !!(recordingCaps && recordingCaps.includes('checkpoint'));
        const canRestore = !!(recordingCaps && recordingCaps.includes('restore'));
        // Summary deliberately excludes the potentially-megabyte target
        // snapshots; render runs at live UI cadence and must not clone RAM.
        const checkpoints = this.state.runner ?
            this.state.runner.debugRecorder().checkpointSummary() : [];
        const recordingRefusal = this.state.recordingStatus?.accepted === false ?
            this.state.recordingStatus.reason : null;
        const reverse = this.state.runner && this.state.runner.reverseStepDebugStatus();
        const canReverse = !!(reverse && reverse.accepted);
        const reverseCycleRunner = this.state.runner &&
            typeof this.state.runner.reverseStepDebugCycleStatus === 'function' ?
            this.state.runner.reverseStepDebugCycleStatus() : null;
        const reverseCycle = reverseCycleControlStatus({provider: ui.cycleProvider,
            capabilities: caps, runnerStatus: reverseCycleRunner});
        const canReverseCycle = reverseCycle.accepted;
        const reverseContinue = this.state.runner && this.state.runner.reverseContinueDebugStatus();
        const canReverseContinue = !!(reverseContinue && reverseContinue.accepted);
        const reverseRefusal = this.state.reverseStatus?.accepted === false ?
            this.state.reverseStatus.reason : null;
        const timeline = this.state.runner ? this.state.runner.debugTimeline().state() : null;
        const timelineEvent = timeline?.selectedEvent;
        const canTimelineOlder = !!(timeline?.retained &&
            String(timeline.selectedSeq) !== String(timeline.firstSeq));
        const canTimelineNewer = !!(timeline?.retained &&
            String(timeline.selectedSeq) !== String(timeline.lastSeq));
        const selectedSeek = this.state.runner ? this.state.runner.seekSelectedDebugStatus() : null;
        const canSeekSelected = !!(selectedSeek && selectedSeek.accepted);
        const timelineRefusalResult = this.state.timelineStatus?.accepted === false ?
            this.state.timelineStatus : selectedSeek?.accepted === false ? selectedSeek : null;
        const timelineRefusal = timelineRefusalResult ?
            (timelineRefusalResult.reason || timelineRefusalResult.code) : null;
        const historyEntries = this.state.runner ? this.state.runner.debugHistoryAnnotations() : [];
        // Asked at render rather than subscribed to. Refusals accumulate while
        // the program runs, so "on each new refusal" is what re-rendering
        // already gives us; a subscription would be a second source of the
        // same truth. Empty on every bench that is not the 8086, which is the
        // honest answer rather than a header over nothing.
        // `?? []` because the handle returns null on a bench with no collector,
        // which renders the same as nothing refused but is a different fact.
        const chipRefusalsRaw = this.state.runner ? this.state.runner.debugChipRefusals() : null;
        const chipRefusals = chipRefusalsRaw ?? [];
        // Stated on the panel root because the two states LOOK identical — no
        // block either way — and a reader who cannot tell them apart blames the
        // panel when the answer is the machine config. 'none' means this bench
        // has no collector at all; 'empty' means it has one and nothing has been
        // refused yet. Cheap, and it is the first thing anyone debugging this
        // will want to know.
        const chipRefusalState = chipRefusalsRaw === null ? 'none'
            : chipRefusals.length === 0 ? 'empty' : String(chipRefusals.length);
        const historyStatus = this.state.historyStatus;
        const selectedInspection = timelineEvent && this.state.runner ?
            this.state.runner.selectedEventInspection() : null;
        const timingWaveform = this.state.runner ? this.state.runner.debugTimingWaveform().view() : null;
        const correlatedView = this.state.runner ? this.state.runner.correlatedDebugView() : null;
        // This is a bounded summary API: no event bodies, target snapshots or
        // checkpoint payloads cross the render path. Cap the visible tail too,
        // so a crowded action setup cannot grow the panel without bound.
        const actionStatus = this.state.runner ?
            this.state.runner.eventBreakpointActionStatus() : null;
        const actionFailures = (actionStatus?.failures || []).slice(-3);
        const actionLog = (actionStatus?.log || []).slice(-3);
        const actionCounters = Object.entries(actionStatus?.counters || {}).slice(-4);
        const hasActionStatus = actionFailures.length || actionLog.length || actionCounters.length;

        if (this.state.kind === 'cardiac') return <div data-debug-panel data-debug-phase={phase}>
            <CardiacHost key={this.state.cardiacGeneration || 0} runner={this.state.runner} running={running} locale={this.props.locale}
                configuration={this.state.machineConfig} onReady={() => this.readyCardiac()} />
        </div>;

        if (this.state.kind === 'cp1') return <div data-debug-panel data-debug-phase={phase}>
            <Cp1Host
                    runner={this.state.runner} running={running} locale={this.props.locale}
                    configuration={this.state.machineConfig}
                    onConfigure={config => {
                        const machine = window.__bwMachineExtracted;
                        if (machine?.kind === 'cp1') window.__bwMachineExtracted = {...machine, config};
                        this._onMachineExtracted({detail: {kind: 'cp1', config}});
                        return new Promise(resolve => this.setState({machineConfig: config}, resolve));
                    }}
                    onImportRom={image => this._onMediaLoad({detail: {kind: 'cp1', slotId: 'rom',
                        bytes: image.bytes, name: image.name}})}
                    onRun={() => this.onStart()}
                    onRunProgram={(assembly, signal) => this.runCp1Program(assembly, signal)} />
        </div>;

        // The red "improvised board" alert exists because a BLOCKS program has
        // an example circuit the inferred bench can be mistaken for. Firmware
        // (a compiled sketch, a picked .hex) has no example and no PIN lines:
        // the inferred bench is simply the bare chip, which is true and worth
        // saying calmly rather than as an error.
        const inferredBoard = this.state.boardSource === 'inferred' && !this.state.firmwareName;
        const bareChipFirmware = this.state.boardSource === 'inferred' && !!this.state.firmwareName;
        return (
            <div data-debug-panel data-debug-phase={phase} data-debug-chip-refusal-state={chipRefusalState} style={{
                display: 'flex', flexDirection: 'column', gap: 8, padding: 10,
                background: '#1a1a2e', border: '1px solid #2c3e50', borderRadius: 8,
                fontFamily: 'monospace', fontSize: 12, color: '#bdc3c7'
            }}>
                {inferredBoard ? (
                    <div data-inferred-board-warning role="alert" style={{
                        display: 'flex', gap: 8, alignItems: 'flex-start',
                        background: '#7f1d1d', border: '1px solid #ef4444',
                        borderRadius: 6, padding: '6px 8px', color: '#fecaca',
                        fontWeight: 700
                    }}>
                        <span aria-hidden style={{fontSize: 14}}>{'\u26a0'}</span>
                        <span>
                            {/^de/i.test(String(this.props.locale || (typeof navigator !== 'undefined' && navigator.language) || 'en'))
                                ? 'IMPROVISIERTES Testboard: Der Debugger hat aus den PIN-Zeilen ein Ersatzboard erraten — das ist NICHT die Schaltung des Beispiels. Öffne den Circuit-Tab, um das echte Board zu laden.'
                                : 'IMPROVISED test board: the debugger guessed a stand-in from the PIN lines — this is NOT the example\u2019s circuit. Open the Circuit tab to load the real board.'}
                        </span>
                    </div>
                ) : null}
                <div data-debug-transport style={{position: 'sticky', top: 0, zIndex: 2,
                    display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center',
                    background: '#1a1a2e', borderBottom: '1px solid #2c3e50', padding: '4px 0'}}>
                    <button
                        data-debug-run
                        style={running || busy ? OFF : {...BTN, borderColor: '#2ecc71', color: '#2ecc71'}}
                        disabled={running || busy}
                        onClick={this.onStart}
                        title={paused ? 'Resume' : 'Build, load and run'}
                        aria-label={this.tx('run')}
                    >{'▶'}</button>

                    <button
                        style={running ? BTN : OFF}
                        disabled={!running}
                        onClick={this.onPause}
                        title={this.tx('pause')}
                        aria-label={this.tx('pause')}
                    >{'⏸'}</button>

                    <button
                        style={canStep ? BTN : OFF}
                        disabled={!canStep}
                        onClick={this.onStep}
                        title={this.tx(stepKind === 'insn' ? 'stepInstructionHint' : stepKind ? 'stepHint' : 'stepUnavailable')}
                        aria-label={this.tx('step')}
                    >{'⏭'}</button>

                    <button
                        style={running || paused || busy ? {...BTN, borderColor: '#c0392b', color: '#e74c3c'} : OFF}
                        disabled={!running && !paused && !busy}
                        onClick={this.onToolbarStop}
                        title={this.tx('stop')}
                        aria-label={this.tx('stop')}
                    >{'⏹'}</button>

                    <span style={{display: 'inline-flex', alignItems: 'center', gap: 4}}>
                        <button type="button" style={{...BTN, padding: '3px 6px'}}
                            title={this.tx('firmwareFile')} aria-label={this.tx('firmwareFile')}
                            disabled={running || paused || busy} onClick={() => this._openFirmwarePicker()}>
                            {'📂'}
                        </button>
                        <input
                            ref={input => { this.firmwareInput = input; }}
                            type="file"
                            accept={s040Selected ? '.elf,.bin' : this.state.kind === 'labwired'
                                ? '.elf,.uf2,.bin,.hex,.ihx' : '.bin,.hex,.ihx'}
                            hidden
                            disabled={running || paused || busy}
                            onChange={e => this.onFirmwareFile(e)}
                        />
                    </span>
                    <button type="button" style={{...BTN, marginLeft: 'auto'}} aria-label={this.tx('controlsHelp')}
                        title={this.tx('controlsHelp')} onClick={() => this.debugControlsHelp?.showModal()}>?</button>
                </div>
                {/* Code's source stepper renders here (pseudocode-importer portals into it). */}
                <div data-bw-code-debug-slot data-bw-code-debugger-slot ref={this.announceCodeDebugSlot} />
                <div data-debug-controls style={{display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center'}}>
                <div data-debug-target-controls style={{display: 'flex', gap: 4, alignItems: 'center', flex: '1 1 180px', minWidth: 0}}>
                    {this.state.kinds && this.state.kinds.length > 1 ? (
                        <span style={{display: 'flex', flexWrap: 'wrap', flex: '1 1 0', minWidth: 0, alignItems: 'center', gap: 6}}>
                            <select
                                aria-label={this.tx('target')}
                                value={this.state.kind}
                                disabled={running || paused || busy}
                                title={(this.state.kinds.find(k => k.kind === this.state.kind) || {}).description}
                                onChange={e => {
                                    const kind = e.target.value;
                                    if (kind === 'cardiac') {
                                        window.dispatchEvent(new CustomEvent('bw-cardiac-code-selection', {detail: {active: true}}));
                                        return;
                                    }
                                    // Persist per device — the setting the
                                    // picker IS. Cleared by picking the
                                    // device's default again.
                                    try {
                                        const rt = this.props.vm && this.props.vm.runtime;
                                        const dev = rt && rt.bwDeviceId;
                                        if (dev) localStorage.setItem(`bw-emulator-pref:${dev}`, kind);
                                    } catch { /* private mode */ }
                                    if (kind !== this.state.kind) {
                                        this._teardownRunner();
                                        this.setState({kind, runner: null, ui: {phase: 'idle', message: ''}});
                                    }
                                }}
                                style={{...BTN, padding: '3px 6px', minWidth: 0, maxWidth: '100%'}}
                            >
                                {this.state.kinds.map(k => (
                                    <option key={k.kind} value={k.kind}>{k.label}</option>
                                ))}
                            </select>
                            {this.state.kind === 'labwired' && this.state.labwiredChips ? (
                                <select
                                    value={this.state.labwiredChip}
                                    disabled={running || paused || busy}
                                    title={this.tx('labwiredChipTitle')}
                                    onChange={e => {
                                        // A different chip is a different machine:
                                        // the next Start must attach fresh.
                                        this._teardownRunner();
                                        this.setState({labwiredChip: e.target.value, runner: null,
                                            ui: {phase: 'idle', message: ''}});
                                    }}
                                    style={{...BTN, padding: '3px 6px', minWidth: 0, maxWidth: '100%'}}
                                >
                                    <option value="">{this.tx('labwiredChipProject')}</option>
                                    {this.state.labwiredChip === PYBADGE_UART_SIM &&
                                        <option value={PYBADGE_UART_SIM}>CrispBASIC · PyBadge</option>}
                                    {this.state.labwiredChips.map(c => (
                                        <option key={c.value} value={c.value}>{c.labelKey ? this.tx(c.labelKey) : c.label}</option>
                                    ))}
                                </select>
                            ) : null}
                            {s040Selected ? (
                                <label style={{display: 'flex', alignItems: 'center', gap: 4}}>
                                    {String(this.props.locale || 'en').startsWith('de') ? 'Platine' : 'Circuit board'}
                                    <select data-esp32s040-part value={this.state.esp32S040McuId}
                                        disabled={running || paused || busy}
                                        onChange={e => {
                                            this._teardownRunner();
                                            this.setState({esp32S040McuId: e.target.value, runner: null,
                                                ui: {phase: 'idle', message: ''}});
                                        }} style={{...BTN, padding: '3px 6px', minWidth: 0, maxWidth: '100%'}}>
                                        <option value="">{String(this.props.locale || 'en').startsWith('de')
                                            ? 'Automatisch (eine Platine)' : 'Automatic (one board)'}</option>
                                        {s040Parts.map(id => <option key={id} value={id}>{id}</option>)}
                                    </select>
                                </label>
                            ) : null}
                            {this.state.kind === 'labwired' &&
                                ['firmware:esp32s3-merged-flash', 'firmware:esp32-4848s040-merged-flash'].includes(this.state.labwiredChip) ? (
                                <label title={this.tx('esp32s3FlashHint')} style={{display: 'flex', alignItems: 'center', gap: 4}}>
                                    {this.tx('esp32s3Console')}
                                    <select data-esp32s3-console value={this.state.esp32s3Console}
                                        disabled={running || paused || busy}
                                        onChange={e => {
                                            this._teardownRunner();
                                            this.setState({esp32s3Console: e.target.value, runner: null,
                                                ui: {phase: 'idle', message: ''}});
                                        }}
                                        style={{...BTN, padding: '3px 6px', minWidth: 0, maxWidth: '100%'}}
                                    >
                                        <option value="uart0">{'UART0'}</option>
                                        <option value="usb_serial_jtag">{'USB Serial/JTAG'}</option>
                                        <option value="both">{this.tx('esp32s3Both')}</option>
                                    </select>
                                </label>
                            ) : null}
                        </span>
                    ) : null}

                    <span style={{marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 6}}>
                        <select
                            id="bw-debug-speed"
                            aria-label={this.tx('speed')}
                            title={this.tx('speed')}
                            value={this.state.speed}
                            onChange={this.onSpeed}
                            style={{...BTN, padding: '3px 6px'}}
                        >
                            <option value="0.1">{'0.1×'}</option>
                            <option value="0.5">{'0.5×'}</option>
                            <option value="1">{'1×'}</option>
                            <option value="4">{'4×'}</option>
                        </select>
                    </span>
                </div>
                </div>
                {this.state.firmwareName ? (
                    <span data-firmware-chip style={{fontSize: 11, opacity: 0.9}}>
                        {this.state.firmwareName}{' '}{this.tx(running ? 'firmwareRunning' : 'firmwareLoaded')}
                        <button
                            data-firmware-back
                            style={{...BTN, padding: '0 6px', marginLeft: 6}}
                            title={this.tx('firmwareBackTitle')}
                            aria-label={this.tx('firmwareBackTitle')}
                            onClick={() => this.onFirmwareClear()}
                        >⟲</button>
                    </span>
                ) : null}
                {canDownloadHdd ? (
                    <button
                        data-debug-hdd-download
                        style={paused && !this.state.hddDownloadBusy ? BTN : OFF}
                        disabled={!paused || this.state.hddDownloadBusy}
                        onClick={this.onHddDownload}
                        title={this.tx('hddDownloadHint')}
                    >{this.tx('hddDownload')}</button>
                ) : null}
                {this.state.hddDownloadStatus ? (
                    <span data-debug-hdd-download-status role="status">{this.state.hddDownloadStatus}</span>
                ) : null}

                <div data-debug-tools style={{display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center'}}>
                <details data-debug-history onToggle={event =>
                    this.setState({historyOpen: event.currentTarget.open})}
                    style={{flexBasis: this.state.historyOpen ? '100%' : 'auto', minWidth: 0}}>
                    <summary style={{...BTN, display: 'inline-block', padding: '4px 8px'}}
                        aria-label={this.tx('history')} title={this.tx('history')}>
                        {'↶'}{recording?.active ? ' ●' : ''}
                    </summary>
                    <div style={{display: 'flex', flexWrap: 'wrap', gap: 4, marginTop: 6}}>
                        <button
                            data-debug-reverse-step
                            style={canReverse && !busy ? BTN : OFF}
                            disabled={!canReverse || busy}
                            onClick={this.onReverseStep}
                            title={canReverse ? this.tx('reverseHint') : (reverse?.reason || this.tx('reverseHint'))}
                        >{'⏮ '}{this.tx('reverseStep')}</button>

                        <button
                            data-debug-reverse-cycle
                            style={canReverseCycle && !busy ? BTN : OFF}
                            disabled={!canReverseCycle || busy}
                            onClick={this.onReverseCycle}
                            title={canReverseCycle ? this.tx('reverseCycleHint') : reverseCycle.reason}
                        >{'↤ '}{this.tx('reverseCycle')}</button>

                        <button
                            data-debug-reverse-continue
                            style={canReverseContinue && !busy ? BTN : OFF}
                            disabled={!canReverseContinue || busy}
                            onClick={this.onReverseContinue}
                            title={canReverseContinue ? this.tx('reverseContinueHint') :
                                (reverseContinue?.reason || this.tx('reverseContinueHint'))}
                        >{'◀ '}{this.tx('reverseContinue')}</button>

                        <button
                            data-debug-record
                            style={canCheckpoint ? (recording && recording.active ?
                                {...BTN, borderColor: '#e74c3c', color: '#e74c3c'} : BTN) : OFF}
                            disabled={!canCheckpoint}
                            onClick={this.onRecord}
                            title={canCheckpoint ? this.tx('record') : this.tx('recordUnsupported')}
                        >{'● '}{recording && recording.active ? this.tx('recording') : this.tx('record')}</button>

                        <button
                            data-debug-checkpoint
                            style={canCheckpoint && recording && recording.active ? BTN : OFF}
                            disabled={!canCheckpoint || !recording || !recording.active}
                            onClick={this.onCheckpoint}
                        >{'◆ '}{this.tx('checkpoint')}</button>

                        <button
                            data-debug-restore
                            style={canRestore && checkpoints.length ? BTN : OFF}
                            disabled={!canRestore || !checkpoints.length}
                            onClick={this.onRestoreLast}
                        >{'↶ '}{this.tx('restore')}</button>
                        {recordingRefusal ? (
                            <span data-debug-recording-refusal role="status">{recordingRefusal}</span>
                        ) : null}
                        {reverseRefusal ? (
                            <span data-debug-reverse-refusal role="status">{reverseRefusal}</span>
                        ) : null}

                    </div>
                    <div data-debug-history-annotations style={{display: 'flex', gap: 6, marginTop: 6,
                        alignItems: 'center', flexWrap: 'wrap'}}>
                        <button data-debug-add-bookmark style={timelineEvent ? BTN : OFF}
                            disabled={!timelineEvent} onClick={() => this.onAddBookmark()}>{'🔖 Bookmark'}</button>
                        <button data-debug-add-annotation style={timelineEvent ? BTN : OFF}
                            disabled={!timelineEvent} onClick={() => this.onAddAnnotation()}>{'✎ Note'}</button>
                        <button data-debug-compare-checkpoints style={checkpoints.length > 1 ? BTN : OFF}
                            disabled={checkpoints.length < 2}
                            onClick={() => this.onCompareCheckpoints()}>{'⇄ Compare checkpoints'}</button>
                        <span data-debug-history-count>{`${historyEntries.length} saved`}</span>
                        {historyStatus?.accepted === false ? <span role="status" data-debug-history-refusal>
                            {historyStatus.reason || historyStatus.code}
                        </span> : null}
                        {historyStatus?.accepted && Object.hasOwn(historyStatus, 'identical') ?
                            <span role="status" data-debug-checkpoint-comparison>
                                {historyStatus.identical ? 'Checkpoints identical' :
                                    `${historyStatus.differences.length} changed fields`}
                            </span> : null}
                    </div>

                    <div data-debug-timeline-controls style={{display: 'flex', gap: 6, marginTop: 6,
                        alignItems: 'center', flexWrap: 'wrap'}}>
                        <span>{`${this.tx('timeline')}: ${timelineEvent ?
                            `#${String(timelineEvent.seq)} ${timelineEvent.kind}${timelineEvent.phase ?
                                `/${timelineEvent.phase}` : ''}` : '—'}`}</span>
                        <button data-debug-timeline-refresh style={this.state.runner ? BTN : OFF}
                            disabled={!this.state.runner} onClick={this.onTimelineRefresh}>
                            {this.tx('timelineRefresh')}
                        </button>
                        <button data-debug-timeline-older style={canTimelineOlder ? BTN : OFF}
                            disabled={!canTimelineOlder} onClick={this.onTimelineOlder}>
                            {'← '}{this.tx('timelineOlder')}
                        </button>
                        <button data-debug-timeline-newer style={canTimelineNewer ? BTN : OFF}
                            disabled={!canTimelineNewer} onClick={this.onTimelineNewer}>
                            {this.tx('timelineNewer')}{' →'}
                        </button>
                        <button data-debug-timeline-latest style={timeline?.retained ? BTN : OFF}
                            disabled={!timeline?.retained} onClick={this.onTimelineLatest}>
                            {this.tx('timelineLatest')}
                        </button>
                        <button data-debug-timeline-checkpoint
                            style={timeline?.retained && checkpoints.length ? BTN : OFF}
                            disabled={!timeline?.retained || !checkpoints.length}
                            onClick={this.onTimelineCheckpoint}>{this.tx('timelineCheckpoint')}</button>
                        <button data-debug-timeline-go-selected
                            style={canSeekSelected ? BTN : OFF}
                            disabled={!canSeekSelected}
                            title={selectedSeek?.reason || this.tx('timelineGoSelectedHint')}
                            onClick={this.onTimelineGoSelected}>{this.tx('timelineGoSelected')}</button>
                        {timelineRefusal ? <span role="status" data-debug-timeline-refusal>
                            {timelineRefusal}
                        </span> : null}
                    </div>

                    {!ui.breakpoints?.length ? (
                        <p style={{margin: '6px 0 0'}}>{this.tx('noBps')}</p>
                    ) : null}
                </details>

                {this.state.runner ? <DebugSessionTransfer
                    t={key => this.tx(key)}
                    disabled={running || busy}
                    status={this.state.sessionTransferStatus}
                    onExport={this.onDebugSessionExport}
                    onImport={this.onDebugSessionImport}
                /> : null}

                {this.state.runner ? <DebugDivergenceBisection
                    t={key => this.tx(key)}
                    disabled={running || busy}
                    status={this.state.runner.debugBisectionStatus()}
                    onMarkGood={this.onBisectionMarkGood}
                    onMarkBad={this.onBisectionMarkBad}
                    onStart={this.onBisectionStart}
                    onCancel={this.onBisectionCancel}
                /> : null}

                <div data-debug-status style={{display: 'flex', gap: 6, alignItems: 'baseline', minWidth: 0}}>
                    <strong style={{color: phase === 'error' ? '#e74c3c'
                        : running ? '#2ecc71' : paused ? '#f39c12' : '#7f8c8d'}}>
                        {this.tx(phase) || phase}
                    </strong>
                    {message ? <span title={message} style={{color: phase === 'error' ? '#fca5a5' : '#a6b4c2',
                        overflow: 'hidden', whiteSpace: 'nowrap', textOverflow: 'ellipsis'}}>{message}</span> : null}
                    {noImageLoaded ? <span data-debug-no-image style={{color: '#7f8c8d'}}>
                        {this.tx('noImageLoaded')}
                    </span> : null}
                </div>

                </div>
                <dialog ref={element => { this.debugControlsHelp = element; }} aria-label={this.tx('controlsHelp')}
                    style={{maxWidth: 420}}>
                    <form method="dialog"><button type="submit" aria-label={this.tx('closeHelp')}>×</button></form>
                    <p>{this.tx('transportHelp')}</p>
                    <p>{this.tx('sessionHelp')}</p>
                    <p>{this.tx('valuesHelp')}</p>
                    {bareChipFirmware && <p data-bare-chip-note>{this.tx('firmwareBareChip')}</p>}
                </dialog>

                {this.state.kind === 'labwired' && this.state.labwiredChip === 'software:samd51-no-asf-simulation' ?
                    <div data-samd-software-buttons style={{display: 'flex', gap: 4, flexWrap: 'wrap'}}>
                        {['left', 'up', 'down', 'right', 'select', 'start', 'a', 'b'].map(name =>
                            <button key={name} style={this.state.runner ? BTN : OFF} disabled={!this.state.runner}
                                aria-pressed={this._samdPressed.has(name)}
                                onPointerDown={e => { e.preventDefault(); if (e.currentTarget.setPointerCapture) e.currentTarget.setPointerCapture(e.pointerId); this.setSamdButton(name, true); }}
                                onPointerUp={() => this.setSamdButton(name, false)}
                                onPointerCancel={() => this.setSamdButton(name, false)}
                                onLostPointerCapture={() => this.setSamdButton(name, false)}
                                onBlur={() => this.setSamdButton(name, false)}
                                onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.setSamdButton(name, true); } }}
                                onKeyUp={e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); this.setSamdButton(name, false); } }}
                            >{name.toUpperCase()}</button>)}
                        {this.state.samdInputError ? <span role="status">{this.state.samdInputError}</span> : null}
                    </div> : null}

                {chipRefusals.length > 0 ? <div data-debug-chip-refusals
                    style={{display: 'flex', flexDirection: 'column', gap: 2, margin: '6px 0'}}>
                    {/* One line per collector row. The block is absent, not empty,
                        when nothing was refused: a heading over no rows tells a
                        learner the bench has a problem it does not have. */}
                    {chipRefusals.map(r => <div key={r.key} role="status"
                        data-debug-chip-refusal data-debug-chip-refusal-part={r.part}
                        style={{color: '#92400e', fontSize: 12}}>{r.text}</div>)}
                </div> : null}

                {correlatedView ? <DebugCorrelatedTargets
                    view={correlatedView}
                    selectedTarget={this.state.runner.selectedCorrelatedDebugTarget()}
                    status={this.state.runner.correlatedDebugStatus()}
                    onSelectTarget={this.onCorrelatedTarget}
                    onSelectEvent={this.onCorrelatedEvent}
                    onAddTrigger={this.onCorrelatedTrigger}
                    onFollowCause={this.onCorrelatedCause}
                    onCheckpoint={this.onCorrelatedCheckpoint}
                    onRestore={this.onCorrelatedRestore}
                /> : null}

                {selectedInspection?.accepted ? (
                    <div data-debug-selected-inspection data-inspection-provenance="recorded-event"
                        style={{display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                            gap: 8, border: '1px solid #2c3e50', borderRadius: 4, padding: 7}}>
                        <div data-debug-selected-registers>
                            <strong>{`${this.tx('now')} · recorded event`}</strong>
                            {selectedInspection.registers.full.available ?
                                Object.entries(selectedInspection.registers.full.values).slice(0, 16)
                                    .map(([name, value]) => <div key={name}>{`${name}: ${String(value)}`}</div>) :
                                <div role="status">{selectedInspection.registers.full.refusal}</div>}
                            {Object.entries(selectedInspection.registers.changes.values).slice(0, 8)
                                .map(([name, value]) => <div key={`change-${name}`}>
                                    {`${name}: ${String(value.before)} → ${String(value.after)}`}
                                </div>)}
                        </div>
                        <div data-debug-selected-disassembly>
                            <strong>{`${this.tx('code')} · recorded event`}</strong>
                            {selectedInspection.disassembly ? <div>
                                {selectedInspection.disassembly.instruction?.text ||
                                    selectedInspection.disassembly.instruction?.mnemonic || '—'}
                            </div> : <div role="status">{'No recorded instruction evidence'}</div>}
                            {selectedInspection.disassembly?.instruction?.bytes ? <div>
                                {selectedInspection.disassembly.instruction.bytes.map(byte =>
                                    Number(byte).toString(16).padStart(2, '0')).join(' ')}
                            </div> : null}
                        </div>
                        <div data-debug-selected-memory>
                            <strong>{`${this.tx('memory')} · recorded writes`}</strong>
                            {selectedInspection.memory.changes.slice(-8).map(change =>
                                <div key={`${change.seq}:${change.memory.space}:${change.memory.address}`}>
                                    {`${change.memory.space || 'mem'}:${Number(change.memory.address)
                                        .toString(16)} ${String(change.memory.before ?? '—')} → ` +
                                        `${String(change.memory.value)}`}
                                </div>)}
                            {selectedInspection.memory.changes.length ? null :
                                <div role="status">{'No recorded memory writes'}</div>}
                        </div>
                    </div>
                ) : null}

                {timingWaveform?.samples.length ? (
                    <DebugTimingWaveform
                        view={timingWaveform}
                        selectedSeq={timeline?.selectedSeq}
                        refusal={timelineRefusal}
                        onSelect={this.onWaveformSelect}
                        onZoom={this.onWaveformZoom}
                        onPan={this.onWaveformPan}
                        onSetTrigger={this.onWaveformSetTrigger}
                        onPreviousTrigger={this.onWaveformPreviousTrigger}
                        onNextTrigger={this.onWaveformNextTrigger}
                        onExport={this.onWaveformExport}
                    />
                ) : null}

                {hasActionStatus ? (
                    <div data-debug-event-action-status style={{display: 'flex', gap: 10,
                        alignItems: 'flex-start', flexWrap: 'wrap', fontSize: 11,
                        border: '1px solid #2c3e50', borderRadius: 4, padding: '5px 7px'}}>
                        <strong>{this.tx('actionActivity')}</strong>
                        {actionFailures.length ? (
                            <span data-debug-event-action-failures role="status" style={{color: '#ff9f8f'}}>
                                {`${this.tx('actionFailures')}: ${actionFailures.map(item =>
                                    `${item.breakpointId || '?'} ${item.actionType || '?'} ` +
                                    `${item.code || item.message || '?'}`).join(' · ')}`}
                            </span>
                        ) : null}
                        {actionLog.length ? (
                            <span data-debug-event-action-log>
                                {`${this.tx('actionLog')}: ${actionLog.map(item =>
                                    `${item.breakpointId || '?'} (${this.tx('actionEvent')} ` +
                                    `${item.eventSeq == null ? '—' : String(item.eventSeq)})`).join(' · ')}`}
                            </span>
                        ) : null}
                        {actionCounters.length ? (
                            <span data-debug-event-action-counters>
                                {`${this.tx('actionCounters')}: ${actionCounters.map(([name, value]) =>
                                    `${name}=${String(value)}`).join(' · ')}`}
                            </span>
                        ) : null}
                    </div>
                ) : null}

                {/* What this target cannot do, named rather than left as greyed
                    buttons with no explanation. The capability matrix is a teaching
                    surface: a live chip has no code breakpoints because the part has
                    no PSEN, and saying so is the point. */}
                {caps && caps.consumes && caps.consumes.length ? (
                    <div style={{color: '#f39c12', fontSize: 11}}>
                        {`${this.tx('consumes')} ${caps.consumes.join(', ')}`}
                    </div>
                ) : null}

                {/* THE HEAVY TIER'S CAVEATS, STATED WHERE THE ENGINE IS PICKED.
                    Both are properties of the engine and both are measured (the
                    light tier is the control in each case — bw-board
                    LABWIRED-BRIDGE.md §4 and §4c), so they are true before the
                    first Run and must be readable before it, not discovered
                    afterwards from a blink that comes out at half the asked
                    period. Once a session attaches, ui.engineNotes carries the
                    same two plus this bench's own refusal ledger, so this static
                    pair steps aside rather than being said twice. */}
                {this.state.kind === 'labwired' && !(ui.engineNotes || []).length ? (
                    <div style={{color: '#f39c12', fontSize: 11}}>
                        {this.tx('lwCaveats')}
                    </div>
                ) : null}
                {(ui.engineNotes || []).length ? (
                    <div style={{color: '#f39c12', fontSize: 11}}>
                        {ui.engineNotes.map((n, i) => (
                            <div key={i}>{`• ${n}`}</div>
                        ))}
                    </div>
                ) : null}

                {/* WHAT THE ENGINE KNOWS AND THE RUN DOES NOT SHOW. A fault looks
                    like firmware idling in its handler, and a skipped instruction
                    like firmware running correctly — the engine knows both, so
                    say them. Red for the fault (the run stopped because of it),
                    amber for the skipped instructions (the run may be wrong). */}
                {ui.engineDiagnostics && ui.engineDiagnostics.fault ? (
                    <div data-engine-fault style={{color: '#e74c3c', fontSize: 11}}>
                        {`${this.tx('engineFault')}: ${ui.engineDiagnostics.fault.summary}`}
                    </div>
                ) : null}
                {/* SAVE POINTS (LabWired, your own firmware on a chip). The engine
                    rebuilds the machine and replays to the point, refusing when
                    the replay does not match — so a restore either lands exactly
                    or says why. Shown only while stopped; a bench with a circuit
                    gets none (the circuit cannot be rewound with the firmware). */}
                {ui.savePoints && !ui.savePoints.unavailable && this.state.runner ? (
                    <div data-save-points style={{display: 'flex', flexWrap: 'wrap', gap: 4, alignItems: 'center', fontSize: 11}}>
                        <button
                            style={{...BTN, padding: '2px 6px'}}
                            title={this.tx('savePointTitle')}
                            onClick={() => {
                                const r = this.state.runner.saveSnapshot(`#${ui.savePoints.points.length + 1}`);
                                if (r && r.unsupported) this.setState({savePointError: r.unsupported});
                                else this.setState({savePointError: null});
                            }}
                        >{`💾 ${this.tx('savePoint')}`}</button>
                        {ui.savePoints.points.map(p => (
                            <button
                                key={p.id}
                                style={{...BTN, padding: '2px 6px'}}
                                title={`${this.tx('restorePointTitle')} (${p.cycles} cycles)`}
                                onClick={() => {
                                    this._invalidateHddDownload();
                                    const r = this.state.runner.restoreSnapshot(p.id);
                                    this.setState({savePointError: r && r.unsupported ? r.unsupported : null});
                                }}
                            >{`↺ ${p.label || p.id}`}</button>
                        ))}
                        <label style={{display: 'inline-flex', alignItems: 'center', gap: 3}}
                            title={this.tx('engineReverseTitle')}>
                            <input
                                type="checkbox"
                                checked={!!this.state.runner.engineRecording}
                                onChange={e => {
                                    const r = this.state.runner.setEngineRecording(e.target.checked);
                                    this.setState({savePointError: r && r.unsupported ? r.unsupported : null});
                                }}
                            />
                            {this.tx('engineReverse')}
                        </label>
                        {this.state.savePointError ? (
                            <span style={{color: '#e74c3c'}}>{this.state.savePointError}</span>
                        ) : null}
                    </div>
                ) : null}
                {ui.engineDiagnostics && ui.engineDiagnostics.consoleMismatch ? (
                    <div data-engine-console style={{color: '#f39c12', fontSize: 11}}>
                        {`• ${ui.engineDiagnostics.consoleMismatch}`}
                    </div>
                ) : null}
                {ui.engineDiagnostics && ui.engineDiagnostics.fidelityGapCount ? (
                    <div data-engine-fidelity style={{color: '#f39c12', fontSize: 11}}>
                        <div>{`${this.tx('engineFidelity')} (${ui.engineDiagnostics.fidelityGapCount})`}</div>
                        {ui.engineDiagnostics.fidelityGaps.map((g, i) => (
                            <div key={i}>{`• ${typeof g === 'string' ? g : JSON.stringify(g)}`}</div>
                        ))}
                    </div>
                ) : null}

                {/* WHERE THIS IMAGE CAME FROM, when it was not compiled just now.
                    Neutral grey and not amber: a prebuilt image is provenance,
                    not a refusal, and the amber block above is where a learner
                    reads "something here does not work". The sentence says all
                    three parts — nothing was compiled, what it was built from
                    and when, and that an edit makes it stop applying — because
                    a reader who edits the program must not be left believing
                    the prebuilt image still describes it. See D2 in
                    docs/WAVE-OPEN-DEFECTS.md. */}
                {ui.imageProvenance ? (
                    <div
                        data-image-provenance={ui.imageProvenance.exampleId}
                        data-image-toolchain={ui.imageProvenance.toolchain || ''}
                        style={{color: '#7f8c8d', fontSize: 11}}
                    >{ui.imageProvenance.sentence}</div>
                ) : null}

                {/* What the user has marked, and what this build can actually do
                    with it. A mark on a block with no yield point is kept rather
                    than refused (block-menu.js), so it has to be VISIBLE — an
                    invisible mark that never fires is the worst of both. */}
                {ui.breakpoints?.length ? (
                    <div style={{borderTop: '1px solid #2c3e50', paddingTop: 8}}>
                        <div style={{color: '#7f8c8d', marginBottom: 4}}>
                            {this.tx('bps')}{` (${ui.breakpoints.length})`}
                        </div>
                        <div style={{color: '#95a5a6'}}>
                            {ui.breakpoints.map(id => {
                                const dead = (ui.unreachableBreakpoints || []).includes(id);
                                return (
                                    <div key={id} style={{color: dead ? '#7f8c8d' : '#ecf0f1'}}>
                                        {'● '}
                                        {(ui.yieldKinds && ui.yieldKinds[id]) || id.slice(0, 8)}
                                        {/* The condition belongs NEXT TO the mark:
                                            a pause point that has one and does not
                                            say so is the hardest kind to debug. */}
                                        {ui.conditions && ui.conditions[id] ? (
                                            <span style={{color: '#3498db', marginLeft: 6}}>
                                                {`when ${ui.conditions[id]}`}
                                            </span>
                                        ) : null}
                                        {ui.conditionErrors && ui.conditionErrors[id] ? (
                                            <span style={{color: '#e74c3c', marginLeft: 6}}>
                                                {ui.conditionErrors[id]}
                                            </span>
                                        ) : null}
                                        {dead ? ` — ${this.tx('unreachable')}` : ''}
                                    </div>
                                );
                            })}
                            {ui.skippedHits ? (
                                <div style={{fontSize: 11, marginTop: 4, color: '#5d6d7e'}}>
                                    {`${ui.skippedHits.toLocaleString()} ${this.tx('skipped')}`}
                                </div>
                            ) : null}
                            {(ui.unreachableBreakpoints || []).length ? (
                                <div style={{fontSize: 11, marginTop: 4, color: '#7f8c8d'}}>
                                    {this.tx('unreachableWhy')}
                                </div>
                            ) : null}
                        </div>
                    </div>
                ) : null}

                {/* LEDS. Mounted only when the machine has ports to show --
                    eight lamps that never light read as a broken program
                    rather than an absent chip. */}
                {this.state.runner && typeof this.state.runner.outputs === 'function' ? (
                    <React.Suspense fallback={null}>
                        <PortLeds outputsFn={this._outputsFn} />
                    </React.Suspense>
                ) : null}

                {/* Virtual 8255 switches drive the emulator directly. A wired
                    machine reads its inputs from the circuit instead. */}
                {this.state.runner && !this.state.runner.board() && Array.isArray(this.state.runner.inputs)
                    && this.state.runner.inputs.length ? (
                        <React.Suspense fallback={null}>
                            <SwitchPanel
                                inputs={this.state.runner.inputs}
                                pinStates={this._outputsFn()}
                                setInputFn={this._switchInputFor(this.state.runner)}
                            />
                        </React.Suspense>
                    ) : null}

                {/* What is happening, in the user's own nouns. This comes FIRST
                    and the machine's view comes underneath — the order every
                    mature debugger uses, and the one this could not offer until
                    the symbol table learned which memory holds `counter`. */}
                {this.state.runner ? (
                    <DebugInspector runner={this.state.runner} locale={this.props.locale} />
                ) : null}

                {/* Where the program is, and what may honestly be said about
                    how it got there (D28). Sits between the user's nouns and
                    the machine's view because that is what it is: the position
                    in the user's terms, with the addresses that make it
                    checkable. On the C target it leads with the reason there
                    is no call stack to list. */}
                {this.state.runner ? (
                    <DebugFrames
                        runner={this.state.runner}
                        ui={ui}
                        kind={this.state.kind}
                        locale={this.props.locale}
                    />
                ) : null}

                {/* CPU internals (E8): a pipeline diagram with cache and
                    branch-predictor statistics, for a target that offers timing
                    models (the RISC-V bench). An instrument, so it lives here in
                    Debug; closed by default, and off until the user turns it on. */}
                {this.state.runner ? (
                    <DebugPipeline runner={this.state.runner} locale={this.props.locale} />
                ) : null}

                {/* Parity with emu8051's TUI, closed by default: opening it is
                    the user declaring they want the engineer's view. */}
                {this.state.runner ? (
                    <DebugDrawer
                        runner={this.state.runner}
                        ui={ui}
                        locale={this.props.locale}
                        clockHz={this.props.clockHz}
                    />
                ) : null}

                {this._guestTerminal || consoleMonitors.length > 0 ? (
                    <div style={{borderTop: '1px solid #2c3e50', paddingTop: 8, display: 'flex', gap: 8}}>
                        {this._guestTerminal && <button type="button" style={BTN}
                            onClick={() => this.setState({consoleDestination: 'controller'}, () => {
                                this._mountGuestTerminal(this.state.runner, this.state.ui, true, true, {userRequested: true});
                                this._publish6502Console(this.state.runner, this.state.ui);
                            })}>{this.tx('consoleController')}</button>}
                        {consoleMonitors.length > 0 && (
                            <select aria-label={this.tx('esp32s3Console')} value={consoleDestination}
                                onChange={event => {
                                    this.setState({consoleDestination: event.target.value},
                                        () => this._publish6502Console(this.state.runner, this.state.ui));
                                }}>
                                <option value="controller">{this.tx('consoleController')}</option>
                                {consoleMonitors.map(widget => (
                                    <option key={widget.name} value={widget.name}>
                                        {widget.layout?.label || widget.name} (Controller)
                                    </option>
                                ))}
                            </select>
                        )}
                    </div>
                ) : null}

                {/* Blinkenrocket has no command UART. Its phone/web editor
                    sends an FSK audio packet to PA0/ADC6, so present that
                    hardware input as its own debugger capability. */}
                {canSendBlinkenrocket ? (
                    <div data-testid="bw-blinkenrocket-modem"
                        style={{borderTop: '1px solid #2c3e50', paddingTop: 8}}>
                        <div style={{color: '#7f8c8d', marginBottom: 4}}>
                            {this.tx('modem')}
                        </div>
                        <div style={{display: 'flex', gap: 6, alignItems: 'center'}}>
                            <input
                                data-testid="bw-blinkenrocket-modem-input"
                                type="text"
                                value={this.state.modemInput}
                                onChange={this.onModemInput}
                                onKeyDown={this.onModemKeyDown}
                                placeholder={this.tx('modemHint')}
                                aria-label={this.tx('modemSend')}
                                style={{
                                    flex: '1 1 auto', minWidth: 0, padding: '4px 6px',
                                    background: '#0d1117', color: '#f1c40f',
                                    border: '1px solid #2c3e50', borderRadius: 4,
                                    fontFamily: 'monospace', fontSize: 11
                                }}
                            />
                            <button
                                data-testid="bw-blinkenrocket-modem-send"
                                style={{...BTN, padding: '3px 10px'}}
                                disabled={!this.state.modemInput}
                                onClick={this.onModemSend}
                                title={this.tx('modemSend')}
                            >{'▶'}</button>
                        </div>
                        {this.state.modemStatus ? (
                            <div data-testid="bw-blinkenrocket-modem-status"
                                style={{fontSize: 10, color: this.state.modemStatus.accepted ? '#2ecc71' : '#e74c3c'}}>
                                {this.state.modemStatus.accepted ?
                                    `${this.tx('modemSent')} (${this.state.modemStatus.samples} samples)` :
                                    this.state.modemStatus.reason}
                            </div>
                        ) : null}
                    </div>
                ) : null}

                {/* Level 1 is yield-to-yield. Say so, rather than letting the
                    highlight imply a precision the position does not have. */}
                {paused && why ? (
                    <div style={{color: '#95a5a6'}}>
                        <div>
                            {this.tx('pausedAt')}
                            {' '}
                            <code style={{color: '#ecf0f1'}}>
                                {`PC ${Number.isFinite(why.pc) ? '0x' + why.pc.toString(16).padStart(4, '0') : '?'}`}
                            </code>
                            {' '}
                            {this.tx('afterMs')}
                            {' '}
                            {`${(Number(why.tNs) / 1e6).toFixed(2)} ms`}
                        </div>
                        {/* A watchpoint halt is the one stop whose subject is
                            an ADDRESS rather than a PC. "Paused at PC 0x0142"
                            is not an answer to "what wrote my variable?", so
                            the byte and its transition are reported here. The
                            previous value travels with the new one because the
                            transition is the evidence — a value with no before
                            is half a measurement. */}
                        {why.cause === 'watchpoint' && Number.isFinite(why.addr) ? (
                            <div style={{marginTop: 4}} data-watch-hit>
                                <span style={{color: '#f39c12'}}>{this.tx('watchHit')}</span>
                                {' '}
                                <code style={{color: '#ecf0f1'}}>
                                    {`${why.space || 'iram'} 0x${why.addr.toString(16).toUpperCase().padStart(2, '0')}`}
                                </code>
                                {Number.isFinite(why.value) ? (
                                    <span>
                                        {' — '}
                                        {this.tx('watchWas')}
                                        {' '}
                                        <code style={{color: '#95a5a6'}}>
                                            {`0x${(why.prev >>> 0).toString(16).toUpperCase().padStart(2, '0')}`}
                                        </code>
                                        {', '}
                                        {this.tx('watchNow')}
                                        {' '}
                                        <code style={{color: '#2ecc71'}}>
                                            {`0x${(why.value >>> 0).toString(16).toUpperCase().padStart(2, '0')}`}
                                        </code>
                                        {` (${why.value})`}
                                    </span>
                                ) : null}
                                <div style={{fontSize: 11, marginTop: 2, color: '#7f8c8d'}}>
                                    {this.tx('watchNote')}
                                </div>
                            </div>
                        ) : null}
                        {ui.sourceDebug ? (
                            // The same stop Code shows: the image's own source map,
                            // stop reason and identity. The block-yield note does
                            // not apply to a mapped program.
                            <div style={{fontSize: 11, marginTop: 4}} data-debug-source-stop
                                data-stop-id={ui.sourceDebug.stop?.id ?? undefined}>
                                {`${this.tx('sourceAt')}: `}
                                {ui.location?.line ? `${ui.sourceDebug.source?.path || ''} ${this.tx('sourceLine')} ${ui.location.line}` +
                                    (ui.location.exact ? '' : ` (${this.tx('sourceInside')})`) :
                                    this.tx(ui.location?.diverged ? 'sourceDiverged' : 'sourceUnmapped')}
                                {ui.sourceDebug.stop?.reason ? ` · ${this.tx('sourceReasons')[ui.sourceDebug.stop.reason] ||
                                    ui.sourceDebug.stop.reason}` : ''}
                            </div>
                        ) : <div style={{fontSize: 11, marginTop: 4}}>{this.tx('yieldNote')}</div>}
                    </div>
                ) : null}
            </div>
        );
    }
}

DebugPanel.propTypes = {
    clockHz: PropTypes.number,
    onRunnerChange: PropTypes.func,
    onRunnerGone: PropTypes.func,
    onDebuggerStop: PropTypes.func,
    runToken: PropTypes.number,
    runMachineOnFlag: PropTypes.bool,
    projectRunInDebugger: PropTypes.bool,
    stopToken: PropTypes.number,
    locale: PropTypes.string,
    vm: PropTypes.shape({toJSON: PropTypes.func, runtime: PropTypes.object}).isRequired
};

export default connect(state => ({
    vm: state.scratchGui.vm,
    locale: state.locales.locale
}))(DebugPanel);
