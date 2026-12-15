import React from 'react';
import PropTypes from 'prop-types';
import {connect} from 'react-redux';

import {usesMicrobitSensors} from '../../lib/microbit-sensor-use.js';
import {createMicrobitDebugController} from '../../lib/bw-debug/microbit-debug.js';
import {codeIdeSessionFor} from '../../lib/code-ide-session.js';
import {codeDebugSlotRef} from '../../lib/bw-debug/debug-view.js';
import {sourceDigest} from '../../lib/code-debug-info.js';

const L10N = {
    en: {
        simTitle: 'micro:bit simulator',
        calliopeTitle: 'Calliope mini simulator',
        stop: '⏹ Stop', reset: '🔄 Reset', clear: '🗑 Clear',
        running: 'Running', ready: 'Ready', loading: 'Loading…',
        serialPlaceholder: '(serial output appears here)',
        step: '⏭ Step', continue: '▶ Continue',
        paused: 'Paused', debugging: 'Debugging', pausedAt: 'Paused at block',
        vars: 'Variables', board: 'Board', trace: 'Trace', stack: 'Stack',
        topLevel: '(top level)',
        noVars: '(no variables)', pauseToInspect: 'Pause to inspect state',
        sensors: 'Sensors',
        sensorsReset: '↺ Defaults',
        sensorsHint: 'Range and default come from the simulator, not from this panel.'
    },
    de: {
        simTitle: 'micro:bit-Simulator',
        calliopeTitle: 'Calliope-mini-Simulator',
        stop: '⏹ Stopp', reset: '🔄 Zurücksetzen', clear: '🗑 Leeren',
        running: 'Läuft', ready: 'Bereit', loading: 'Wird geladen…',
        serialPlaceholder: '(serielle Ausgabe erscheint hier)',
        step: '⏭ Schritt', continue: '▶ Weiter',
        paused: 'Angehalten', debugging: 'Debugging', pausedAt: 'Angehalten bei Block',
        vars: 'Variablen', board: 'Board', trace: 'Verlauf', stack: 'Stapel',
        topLevel: '(oberste Ebene)',
        noVars: '(keine Variablen)', pauseToInspect: 'Zum Inspizieren anhalten',
        sensors: 'Sensoren',
        sensorsReset: '↺ Standardwerte',
        sensorsHint: 'Bereich und Standardwert kommen vom Simulator, nicht von diesem Panel.'
    }
};
const pickLocale = () => { try { return /^de/i.test(navigator.language) ? 'de' : 'en'; } catch { return 'en'; } };

/**
 * MicrobitSimPane — hosts the self-hosted micro:bit MicroPython simulator
 * in an iframe and wires the postMessage protocol.
 *
 * Protocol (simulator → parent):
 *   {kind: 'ready', state}          sim loaded, waiting for flash
 *   {kind: 'request_flash'}         play button pressed, send code
 *   {kind: 'serial_output', data}   serial print output
 *   {kind: 'state_change', change}  LED/button/sensor state
 *
 * Protocol (parent → simulator):
 *   {kind: 'flash', filesystem}     send {filename: Uint8Array} to run
 *   {kind: 'serial_input', data}    write a string to the program's serial-IN
 *   {kind: 'stop'}                  stop the program
 *   {kind: 'reset'}                 reset and re-run
 *
 * ## Debugging (MICROBIT-NATIVE Stage 3, Path A)
 *
 * A DEBUG flash carries `{code, debug:true, positions}`: the code is the
 * instrumented build from `generateMicroPython(project, {debug:true,
 * breakpoints})`, which prints RS(0x1e)-prefixed position markers over serial
 * and HALTS at breakpoints on `input()`. This pane owns the iframe — hence both
 * serial directions — so it hosts the micro:bit debug controller: it feeds every
 * serial_output chunk through the controller (which splits the markers from real
 * output and highlights `positions[n].block` via `vm.runtime.glowBlock`, the
 * SAME call the 8051 debugger uses), and its Step/Continue buttons resume the
 * halted program by writing `\x1es` / `\x1ec` back over serial_input. The
 * controller is a SEPARATE lightweight thing, NOT forced into the emulator's
 * `runFor` boundary-D contract (the sim has no program clock) — see
 * microbit-debug.js.
 */

/**
 * The sensors this pane offers a control for, in display order.
 *
 * DELIBERATELY a subset. The simulator's `setValue` accepts fifteen ids, but
 * `buttonA`/`buttonB`/`pinLogo` already have controls drawn inside the iframe —
 * a second, desynchronised set of them in the parent would be worse than none.
 * What is left is exactly the set with NO in-iframe control, which is the set
 * a learner could not vary at all. That includes `pin0..2`: this bundle builds
 * them as `TouchPin("pin0", null, …)`, with no element, so a lesson that reads
 * "pin P0 touched" had no way to be touched.
 *
 * The RANGES, UNITS and DEFAULTS are not listed here on purpose: they arrive
 * in the simulator's own `ready` message, where each sensor is a serialised
 * `RangeSensor`/`EnumSensor` carrying `{type, id, min, max, unit, value}` (or
 * `choices`). Hard-coding them here would be a second declaration of the same
 * contract, free to drift from the bundle it describes — and the whole point
 * of `interactive-sensor-capability` is that a learner can read a sensor's
 * unit, range and default off the thing that implements it.
 */
const SENSOR_IDS = [
    'temperature', 'lightLevel', 'soundLevel',
    'accelerometerX', 'accelerometerY', 'accelerometerZ',
    'compassHeading', 'gesture', 'pin0', 'pin1', 'pin2'
];

/** Short labels; the raw ids are long and the strip is narrow. */
const SENSOR_LABELS = {
    temperature: 'temp', lightLevel: 'light', soundLevel: 'sound',
    accelerometerX: 'accel X', accelerometerY: 'accel Y', accelerometerZ: 'accel Z',
    compassHeading: 'heading', gesture: 'gesture', pin0: 'P0 touch', pin1: 'P1 touch', pin2: 'P2 touch'
};

/**
 * Pull the settable sensors out of a simulator state frame.
 *
 * `ready` carries the whole state; `state_change` carries only what moved, so
 * this is written to tolerate a partial frame and is merged rather than
 * replacing.
 */
const readSensors = frame => {
    const out = {};
    if (!frame || typeof frame !== 'object') return out;
    for (const id of SENSOR_IDS) {
        const s = frame[id];
        if (!s || typeof s !== 'object') continue;
        if (s.type === 'range' && Number.isFinite(s.min) && Number.isFinite(s.max) &&
            Number.isFinite(s.value) && s.min <= s.max) out[id] = s;
        else if (s.type === 'enum' && Array.isArray(s.choices) && s.choices.every(choice => typeof choice === 'string') &&
            s.choices.includes(s.value)) out[id] = s;
    }
    return out;
};

const SIM_URL = 'static/microbit-sim/simulator.html';
// The line-level (settrace) debugger loads a separate page that pulls the
// settrace-enabled debug firmware. Switching to it reloads the iframe.
const SIM_DEBUG_URL = 'static/microbit-sim/simulator-debug.html';
const SERIAL_CHARS = 65536;
const isSimDevice = device => device === 'microbit' || device === 'calliopemini';
const simulatorDevice = runtime => [runtime?.bwCodeRunRoute?.device, runtime?.bwDeviceId, runtime?.stc?.device]
    .find(isSimDevice) || 'microbit';

class MicrobitSimPane extends React.Component {
    announceCodeDebugSlot = codeDebugSlotRef();

    constructor (props) {
        super(props);
        const runtime = props.vm?.runtime;
        this._sensorProgram = runtime?.bwMicrobitSensorSource || '';
        this._device = simulatorDevice(runtime);
        this._simUrl = SIM_URL;
        this.state = {
            serial: '',
            simReady: false,
            frameId: 0,
            simUrl: this._simUrl,   // switched to SIM_DEBUG_URL for a line-level (trace) run
            running: false,
            // Settable sensors, keyed by id, as the SIMULATOR declares them:
            // {type, id, min, max, unit, value} for a range, {choices} for an
            // enum. Empty until the first `ready` frame arrives.
            sensors: {},
            sensorsOpen: usesMicrobitSensors(this._sensorProgram),
            device: this._device,
            // Mirror of the debug controller, for the render.
            dbg: {active: false, running: false, halted: false, block: null, index: null,
                vars: null, board: null, trace: [], stack: []}
        };
        // The DEFAULTS, captured from the first `ready` frame and never
        // rewritten — a learner who has moved three sliders needs a way back
        // to the values the simulator started with, and `reset` reloads the
        // program too, which is a different and heavier thing.
        this._sensorDefaults = null;
        this._iframeRef = React.createRef();
        this._pendingCode = null;
        this._pendingDebug = null;   // {positions} when the pending flash is a debug run
        this._autostart = false;
        this._hasProgram = false;
        this._unmounted = false;
        this._ideDebug = null;
        this._onMessage = this._onMessage.bind(this);
        this._onFlashEvent = this._onFlashEvent.bind(this);
        this._onSettingsChange = this._onSettingsChange.bind(this);
        this._onCodeRunRouteChange = this._onCodeRunRouteChange.bind(this);

        // The debug controller. Its highlight sink is vm.runtime.glowBlock —
        // read at call time so it survives a late-arriving vm — and its
        // serial-IN sink posts into the iframe. Kept off React state; it is a
        // controller, not render data (the render reads its snapshot via dbg).
        this._dbg = createMicrobitDebugController({
            glow: (blockId, on) => {
                const rt = this.props.vm && this.props.vm.runtime;
                if (rt && typeof rt.glowBlock === 'function') {
                    try { rt.glowBlock(blockId, on); } catch { /* stale block id */ }
                }
            },
            sendSerialIn: (text) => this._serialIn(text),
            onChange: (dbg) => {
                if (this._unmounted) return;
                this.setState({dbg});
                this._publishIdeDebug(dbg);
            }
        });
    }

    componentDidMount () {
        this._simRuntime = this.props.vm?.runtime;
        window.addEventListener('message', this._onMessage);
        window.addEventListener('bw-microbit-flash', this._onFlashEvent);
        window.addEventListener('bw-microbit-unload', this._onUnload);
        window.addEventListener('bw-settings-change', this._onSettingsChange);
        window.addEventListener('bw-code-run-route-change', this._onCodeRunRouteChange);
        window.addEventListener('bw-microbit-sensor-source', this._onSensorSource);
        // Mount race: the importer opens the dock (mounting THIS pane) and
        // dispatches the flash in the SAME tick — before this listener exists,
        // so the event is lost and only a second Debug click worked. The
        // importer also parks the detail on a module latch; pick it up on mount
        // so the FIRST Debug click runs.
        let pending = null;
        try { pending = window.__bwMicrobitPendingFlash || null; } catch { /* noop */ }
        if (pending) this._handleFlash(pending);
        if (this.props.mountControllerSerial) {
            this._serialListeners = new Set();
            this._removeControllerSerial = this.props.mountControllerSerial({
                title: 'Serial', simulator: true,
                send: line => {
                    if (this._unmounted || this._simRuntime !== this.props.vm?.runtime ||
                        !this.state.running || !this._hasProgram || this._pendingCode || this._dbg.halted ||
                        typeof line !== 'string' || /[\x00\r\n\x1e]/.test(line)) return false;
                    // The simulator bridge writes one byte per JS code unit.
                    const bytes = new TextEncoder().encode(line + '\r');
                    return this._serialIn(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
                },
                subscribe: listener => {
                    this._serialListeners.add(listener);
                    listener(this.state.serial);
                    return () => this._serialListeners.delete(listener);
                }
            });
        }
    }

    componentWillUnmount () {
        this._removeControllerSerial?.();
        this._unmounted = true;
        this._activeFlash = null;
        this._releaseIdeDebug();
        this._pendingCode = null;
        this._pendingDebug = null;
        this._autostart = false;
        window.removeEventListener('message', this._onMessage);
        window.removeEventListener('bw-microbit-flash', this._onFlashEvent);
        window.removeEventListener('bw-microbit-unload', this._onUnload);
        window.removeEventListener('bw-settings-change', this._onSettingsChange);
        window.removeEventListener('bw-code-run-route-change', this._onCodeRunRouteChange);
        window.removeEventListener('bw-microbit-sensor-source', this._onSensorSource);
        // Clear any lingering block highlight when the pane goes away.
        this._dbg.stop();
    }

    componentDidUpdate (previous, previousState) {
        const runtime = this.props.vm?.runtime;
        if (previous.vm !== this.props.vm || runtime !== this._simRuntime) {
            this._simRuntime = runtime;
            this._retireFrame(simulatorDevice(runtime), SIM_URL);
            this._showProgramSensors(runtime?.bwMicrobitSensorSource);
        }
        if (previousState.serial !== this.state.serial) {
            for (const listener of this._serialListeners || []) listener(this.state.serial);
        }
    }

    _onFlashEvent (e) { this._handleFlash((e && e.detail) || {}); }

    _onCodeRunRouteChange ({detail}) {
        if (detail?.vm !== this.props.vm) return;
        const runtime = detail?.vm?.runtime;
        const device = runtime?.bwCodeRunRoute?.device;
        if (isSimDevice(device) && device !== this._device) this._selectDevice(device);
        else if (!this._ownsFlash(this._activeFlash)) this._retireFrame();
        else if (this._ideDebug && this._ideDebug.route !== runtime?.bwCodeRunRoute) this._releaseIdeDebug();
    }

    _releaseIdeDebug () {
        const owner = this._ideDebug;
        this._ideDebug = null;
        owner?.handle?.release();
    }

    _ideDebugCurrent (owner) {
        return !this._unmounted && this._ideDebug === owner && this.props.vm === owner.vm &&
            owner.route === owner.vm?.runtime?.bwCodeRunRoute &&
            this._iframeRef.current?.contentWindow === owner.frame && owner.handle?.isCurrent();
    }

    _ideDebugSnapshot (owner, dbg = this._dbg.state()) {
        const current = !this._unmounted && this._ideDebug === owner && this.props.vm === owner.vm &&
            owner.route === owner.vm?.runtime?.bwCodeRunRoute &&
            this._iframeRef.current?.contentWindow === owner.frame;
        const snapshot = {
            phase: current && dbg.active ? (dbg.halted ? 'paused' : 'running') : 'idle',
            attached: current && dbg.active,
            capabilities: this._dbg.capabilities()
        };
        // Trace mode stops on lines of the EXACT program that was flashed
        // (instrumentation markers are stripped without changing the line
        // count). That program is published as a generated source, never as
        // the authored Code buffer.
        if (!owner.source || !current || !dbg.active) return snapshot;
        const sourceDebug = {source: {id: owner.source}, steps: [], lines: owner.lines,
            breakpoints: owner.bindings || []};
        // A typed program's map stays published while it runs, so breakpoint
        // changes can be accepted (and applied at the next stop).
        if (!dbg.halted || !Number.isSafeInteger(dbg.index)) {
            return owner.authored ? {...snapshot, sourceDebug: {...sourceDebug, stop: null}} : snapshot;
        }
        const key = `${dbg.trace?.length || 0}:${dbg.index}`;
        if (owner.stopKey !== key) {
            owner.stopKey = key;
            owner.stop = Object.freeze({id: ++owner.stopSeq, reason: owner.lastCommand === 'step' ? 'step' : 'breakpoint',
                block: dbg.block || null});
            owner.lastCommand = null;
        }
        return {...snapshot,
            location: {source: owner.source, line: dbg.index, exact: true},
            sourceDebug: {...sourceDebug, stop: owner.stop}};
    }

    /**
     * Typed programs: the tracer reads serial input only while halted (the
     * program's own input() owns it otherwise), so a breakpoint change is
     * sent at once when paused and held until the next stop when running.
     */
    _setIdeBreakpoints (owner, lines) {
        if (!this._ideDebugCurrent(owner)) return {unsupported: 'The micro:bit debug session has changed.'};
        const last = owner.lines[owner.lines.length - 1] || 0;
        const requested = [...new Set((lines || []).filter(Number.isSafeInteger))].sort((a, b) => a - b);
        owner.pendingBreaks = requested.filter(line => line >= 1 && line <= last);
        owner.bindings = Object.freeze(requested.map(line => Object.freeze({requested: line,
            status: line >= 1 && line <= last ? 'requested' : 'unbound', line: line <= last ? line : null, addresses: []})));
        if (this._dbg.halted) this._flushIdeBreakpoints(owner);
        owner.handle.publish(this._ideDebugSnapshot(owner));
        return owner.bindings;
    }

    _flushIdeBreakpoints (owner) {
        if (!owner.pendingBreaks) return;
        this._serialIn(`${'\x1e'}b${owner.pendingBreaks.join(',')}\r`);
        owner.pendingBreaks = null;
        owner.bindings = Object.freeze((owner.bindings || []).map(binding => binding.status === 'requested'
            ? Object.freeze({...binding, status: 'bound'}) : binding));
    }

    _publishIdeDebug (dbg) {
        const owner = this._ideDebug;
        if (!owner) return;
        if (!this._ideDebugCurrent(owner)) {
            this._releaseIdeDebug();
            return;
        }
        if (owner.authored && dbg.halted) this._flushIdeBreakpoints(owner);
        owner.handle.publish(this._ideDebugSnapshot(owner, dbg));
    }

    _registerIdeDebug (debug, code) {
        const vm = this.props.vm;
        const frame = this._iframeRef.current?.contentWindow;
        if (!debug || !vm || !frame || this._unmounted || !this._dbg.active) return;
        const owner = {vm, route: vm.runtime?.bwCodeRunRoute, frame, handle: null,
            ...(debug.trace && typeof code === 'string' ? {
                // Typed MicroPython runs under the tracer with the editor's own
                // line numbers, so its stops belong to the authored source.
                source: debug.authoredSource || `micropython-generated:${sourceDigest(code)}`,
                authored: Boolean(debug.authoredSource), text: code, stopSeq: 0, stopKey: null,
                stop: null, lastCommand: null,
                lines: Object.freeze(Object.keys(debug.lineMap || {}).map(Number).filter(Number.isSafeInteger)
                    .sort((a, b) => a - b))
            } : {})};
        this._ideDebug = owner;
        const kind = debug.trace ? 'line' : 'block';
        owner.handle = codeIdeSessionFor(vm).register({
            target: debug.trace ? 'microbit-generated-python' : 'microbit-generated-blocks',
            route: owner.route,
            controls: {pause: false, continue: true, stop: true},
            ...(owner.source ? {source: owner.source,
                ...(owner.authored ? {setBreakpoints: lines => this._setIdeBreakpoints(owner, lines)} :
                    {sourceKind: 'generated', sourceText: owner.text})} : {}),
            // Read the controller, not React state: a halt and an IDE command
            // can arrive before the queued setState has committed.
            read: () => this._ideDebugSnapshot(owner),
            execute: command => {
                if (!this._ideDebugCurrent(owner)) return {accepted: false, code: 'stale-session',
                    reason: 'The micro:bit debug session has changed.'};
                if (command === 'stop') {
                    this._stop();
                    return {accepted: true, stopped: true};
                }
                if (!this._dbg.active || !this._dbg.halted) return {accepted: false,
                    code: 'not-paused', reason: 'Pause at a micro:bit breakpoint before continuing or stepping.'};
                if (command === 'continue') this._dbg.cont();
                else if (command === `step:${kind}`) { owner.lastCommand = 'step'; this._dbg.step(); }
                else return {accepted: false, code: 'unsupported-command',
                    reason: 'This micro:bit debug mode does not support that operation.'};
                return {accepted: true};
            }
            // Trace line numbers locate the generated program published above,
            // not the authored Code buffer; marker indices identify blocks only.
        });
    }

    _onSettingsChange (event) {
        const detail = (event && event.detail) || {};
        if (detail.key === 'bw-device-id' && ['microbit', 'calliopemini'].includes(detail.value)) {
            this._selectDevice(detail.value);
        }
    }

    _onSensorSource = event => {
        if (event.detail && event.detail === this.props.vm?.runtime) {
            this._showProgramSensors(event.detail.bwMicrobitSensorSource);
        }
    };

    _showProgramSensors (source) {
        const program = typeof source === 'string' ? source : '';
        if (this._sensorProgram === program) return;
        this._sensorProgram = program;
        this.setState({sensorsOpen: usesMicrobitSensors(program)});
    }

    _retireFrame (device = this._device, simUrl = this._simUrl) {
        this._device = device;
        this._simUrl = simUrl;
        this._activeFlash = null;
        this._releaseIdeDebug();
        this._pendingCode = null;
        this._pendingDebug = null;
        this._autostart = false;
        this._hasProgram = false;
        const frame = this._iframeRef.current?.contentWindow;
        if (frame && frame !== this._retiredFrame) {
            this._retiredFrame = frame;
            frame.postMessage({kind: 'stop'}, '*');
        }
        this._sensorDefaults = null;
        this._dbg.stop();
        this.setState(state => ({
            device, simUrl, simReady: false, running: false, serial: '', sensors: {}, frameId: state.frameId + 1
        }));
    }

    _selectDevice (device) {
        if (isSimDevice(device) && device !== this._device) this._retireFrame(device);
    }

    _ownsFlash (detail) {
        return !detail?.codeRoute || detail.codeRoute === this.props.vm?.runtime?.bwCodeRunRoute;
    }

    _onUnload = event => {
        if (this._activeFlash && this._activeFlash === event.detail) this._retireFrame();
    };

    _currentFrame () {
        const frame = this._iframeRef.current?.contentWindow;
        return !this._unmounted && frame && frame !== this._retiredFrame && this._ownsFlash(this._activeFlash) ? frame : null;
    }

    _handleFlash (detail) {
        if (this._unmounted) return;
        if (window.__bwMicrobitPendingFlash === detail) delete window.__bwMicrobitPendingFlash;
        const code = detail.code;
        if (typeof code !== 'string' || !code || !this._ownsFlash(detail) || this._activeFlash === detail) return;
        const debug = detail.trace
            ? {trace: true, lineMap: detail.lineMap || {},
                ...(typeof detail.authoredSource?.id === 'string' ? {authoredSource: detail.authoredSource.id} : {})}
            : detail.debug
                ? {positions: detail.positions || [], procNames: detail.procNames || []}
                : null;
        // A line-level (trace) run needs the settrace debug firmware — a
        // different sim page. Switching src reloads the iframe.
        const targetUrl = (debug && debug.trace) ? SIM_DEBUG_URL : SIM_URL;
        const device = isSimDevice(detail.codeRoute?.device) ? detail.codeRoute.device : this._device;
        const sameFrame = this._simUrl === targetUrl && device === this._device;
        if (!sameFrame) this._retireFrame(device, targetUrl);
        this._showProgramSensors(code);
        this._activeFlash = detail;
        // Staging a replacement retires the previous Code debugger immediately.
        this._releaseIdeDebug();
        // Park the run; the FLASH happens on the play gesture (request_flash),
        // never on 'ready'. board.flash before a real in-iframe user gesture
        // throws "Context must be pre-created from a user event" — the sim's own
        // audio guard, for BOTH firmwares. The play button is that gesture.
        this._pendingCode = code;
        this._pendingDebug = debug;
        this._autostart = Boolean(detail.autostart);
        if (sameFrame && this._autostart && this.state.simReady && this._currentFrame()) this._flushPendingFlash();
    }

    _flushPendingFlash () {
        if (!this._pendingCode || !this._flash(this._pendingCode, this._pendingDebug)) return;
        this._pendingCode = null;
        this._pendingDebug = null;
        this._autostart = false;
    }

    _onMessage (e) {
        const frame = this._currentFrame();
        if (!frame || e.source !== frame) return;
        const {kind} = e.data || {};
        switch (kind) {
        case 'ready': {
            // Do NOT auto-flash here: board.flash before an in-iframe user
            // gesture throws (the sim's AudioContext guard). The play button
            // (request_flash) is that gesture and drives every flash.
            //
            // The frame also carries every sensor with its range, unit and
            // starting value, which is where this pane's controls come from.
            const sensors = readSensors(e.data.state);
            if (!this._sensorDefaults && Object.keys(sensors).length) {
                this._sensorDefaults = Object.fromEntries(
                    Object.entries(sensors).map(([id, s]) => [id, s.value]));
            }
            this.setState(() => this._currentFrame() === frame ? {simReady: true, sensors} : null);
            if (this._autostart && this._pendingCode) {
                // A global green-flag click may have opened this pane from an
                // unmounted state. The simulator can start with a suspended
                // (muted) audio context and unlock sound on its own later
                // play gesture, so do not turn that first Run into a no-op.
                this._flushPendingFlash();
            }
            break;
        }
        case 'request_flash':
            // User clicked the play button inside the sim
            if (!this._pendingCode) {
                // Opening the pane directly used to leave Play with nothing to
                // run. Ask the mounted editor for its current generated code;
                // DOM event dispatch is synchronous, so its flash event stages
                // the program before this same click continues.
                window.dispatchEvent(new CustomEvent('bw-microbit-run-request', {
                    detail: {source: 'simulator-play'}
                }));
            }
            if (this._pendingCode) {
                this._flushPendingFlash();
            }
            break;
        case 'serial_output':
            if (typeof e.data.data === 'string') {
                // Route through the debug controller: it splits RS-prefixed
                // markers out (driving the highlight/halt state) and returns
                // only the real program output. Outside a debug run it is a
                // passthrough, so this is unconditional.
                const text = this._dbg.feedSerial(e.data.data);
                if (text) this.setState(s => this._currentFrame() === frame ?
                    {serial: (s.serial + text).slice(-SERIAL_CHARS)} : null);
            }
            break;
        case 'state_change': {
            // A PARTIAL frame: only what moved. The program itself can move a
            // sensor (setRange rewrites the accelerometer's min/max), so the
            // controls must follow the simulator rather than assume they are
            // the only writer.
            const moved = readSensors(e.data.change);
            if (Object.keys(moved).length) {
                this.setState(st => this._currentFrame() === frame ? {sensors: {...st.sensors, ...moved}} : null);
            }
            break;
        }
        }
    }

    _flash (code, debug) {
        if (this._unmounted || !this._ownsFlash(this._activeFlash)) return;
        this._releaseIdeDebug();
        this._dbg.stop();
        const frame = this._currentFrame();
        if (!frame) return;
        if (debug && debug.trace) { this._dbg.beginTrace(debug.lineMap); this._wireConditions(); }
        else if (debug) { this._dbg.begin(debug.positions, debug.procNames); this._wireConditions(); }
        const encoder = new TextEncoder();
        const filesystem = {'main.py': encoder.encode(code)};
        try { frame.postMessage({kind: 'flash', filesystem}, '*'); }
        catch (error) { this._dbg.stop(); throw error; }
        this._hasProgram = true;
        this._registerIdeDebug(debug, code);
        this.setState({running: true, serial: ''});
        return true;
    }

    /**
     * Wire conditional breakpoints for this run: the controller auto-continues
     * past a breakpoint whose condition is unmet. Reuses the SAME right-click
     * condition store (breakpoints.js) and parser (condition.js) as the 8051
     * debugger — lazy-loaded so a non-debug session never pulls the chunk.
     */
    _wireConditions () {
        const detail = this._activeFlash;
        Promise.all([
            import(/* webpackChunkName: "bw-debug" */ '../../lib/bw-debug/breakpoints.js'),
            import(/* webpackChunkName: "bw-debug" */ '../../lib/bw-debug/condition.js')
        ]).then(([bp, cond]) => {
            if (this._activeFlash !== detail || !this._ownsFlash(detail)) return;
            const conditionOf = bp.conditionOf || (() => null);
            const parse = cond.parseCondition;
            const cache = new Map();
            this._dbg.setConditionFn(blockId => {
                const src = conditionOf(blockId);
                if (!src) return null;
                if (cache.has(src)) return cache.get(src);
                let parsed = null;
                try { parsed = parse(src); } catch { parsed = null; }
                // parseCondition returns {error} on bad input — no test(); treat
                // as unconditional (halt), never as a silent skip.
                const usable = parsed && typeof parsed.test === 'function' ? parsed : null;
                cache.set(src, usable);
                return usable;
            });
        }).catch(() => { /* no bw-debug chunk -> plain breakpoints only */ });
    }

    /**
     * Move a simulated sensor.
     *
     * `RangeSensor.setValue` THROWS on an out-of-range value, and the
     * simulator's message listener has no try/catch around the dispatch — so
     * an unclamped write does not just fail, it takes the listener down and
     * every later message with it. Clamp here, against the range the
     * simulator itself declared.
     *
     * The local mirror is updated optimistically: the simulator answers with
     * a `state_change` and that is authoritative, but a slider that waits a
     * round trip for its own thumb to move feels broken.
     */
    _setSensor (id, raw) {
        const frame = this._currentFrame();
        const s = this.state.sensors[id];
        if (!frame || !this.state.simReady || !s) return;
        let value = raw;
        if (s.type === 'range') {
            if (typeof raw !== 'number' && (typeof raw !== 'string' || !raw.trim())) return;
            const n = Number(raw);
            if (!Number.isFinite(n)) return;
            value = Math.max(s.min, Math.min(s.max, Math.round(n)));
        } else if (!Array.isArray(s.choices) || !s.choices.includes(raw)) {
            return;
        }
        frame.postMessage({kind: 'set_value', id, value}, '*');
        this.setState(st => this._currentFrame() === frame && st.sensors[id]?.type === s.type ?
            {sensors: {...st.sensors, [id]: {...st.sensors[id], value}}} : null);
    }

    /** Return every sensor to the value the simulator started it at. */
    _resetSensors () {
        const defaults = this._sensorDefaults;
        if (!defaults) return;
        for (const [id, value] of Object.entries(defaults)) this._setSensor(id, value);
    }

    /** Write a string to the program's serial-IN (the debug resume bytes). */
    _serialIn (text) {
        const frame = this._currentFrame();
        if (!frame) return false;
        frame.postMessage({kind: 'serial_input', data: String(text)}, '*');
        return true;
    }

    _stop () {
        this._releaseIdeDebug();
        this._pendingCode = null;
        this._pendingDebug = null;
        this._autostart = false;
        const iframe = this._iframeRef.current;
        try { iframe?.contentWindow?.postMessage({kind: 'stop'}, '*'); }
        finally {
            this._dbg.stop();
            if (!this._unmounted) this.setState({running: false});
        }
    }

    _reset () {
        this._releaseIdeDebug();
        this._pendingCode = null;
        this._pendingDebug = null;
        this._autostart = false;
        const frame = this._currentFrame();
        try { frame?.postMessage({kind: 'reset'}, '*'); }
        finally {
            this._dbg.stop();
            if (!this._unmounted) this.setState({serial: '', running: Boolean(frame && this._hasProgram)});
        }
    }

    render () {
        const t = L10N[pickLocale()];
        const simTitle = this.state.device === 'calliopemini' ? t.calliopeTitle : t.simTitle;
        const calliope = this.state.device === 'calliopemini';
        const {dbg, sensorsOpen} = this.state;
        const hasSensors = Object.keys(this.state.sensors).length > 0;
        const faceUrl = this.state.simUrl + (calliope ? '?board=calliopemini' : '');
        const btn = {
            padding: '4px 12px', borderRadius: 6, border: 'none',
            cursor: 'pointer', fontWeight: 600, fontSize: 12, color: '#fff'
        };
        // Inspector pane styles (the 8051-parity state view).
        const inspHead = {fontWeight: 700, color: '#475569', marginBottom: 4,
            textTransform: 'uppercase', letterSpacing: '0.03em', fontSize: 10};
        const inspKey = {color: '#7c3aed', fontFamily: 'ui-monospace,Menlo,monospace',
            padding: '1px 6px 1px 0', verticalAlign: 'top', whiteSpace: 'nowrap'};
        const inspVal = {color: '#0f172a', fontFamily: 'ui-monospace,Menlo,monospace',
            padding: '1px 0', wordBreak: 'break-all'};
        const inspHint = {color: '#94a3b8', fontStyle: 'italic'};
        const inspBoardRow = {display: 'flex', flexWrap: 'wrap', gap: 3};
        const inspChip = {background: '#e2e8f0', color: '#334155', borderRadius: 4,
            padding: '1px 5px', fontFamily: 'ui-monospace,Menlo,monospace', fontSize: 10};
        return (
            <div style={{display: 'flex', flexDirection: 'column', height: '100%', overflowY: 'auto', background: '#f8fafc'}}
                data-testid="bw-microbit-sim-pane">
                {/* Simulator iframe */}
                <div style={{flex: '0 0 auto', alignSelf: 'center', width: '100%', maxWidth: calliope ? 224 : 240,
                    aspectRatio: calliope ? '581 / 511' : '191.27 / 155.77', position: 'relative'}}>
                    <iframe
                        key={this.state.frameId}
                        ref={this._iframeRef}
                        src={faceUrl}
                        title={simTitle}
                        data-testid="bw-microbit-iframe"
                        style={{
                            position: 'absolute', inset: 0, width: '100%', height: '100%', border: 'none'
                        }}
                        sandbox="allow-scripts allow-same-origin"
                    />
                </div>
                {/* Code's source stepper renders here while the micro:bit runs Code. */}
                <div data-bw-code-debug-slot ref={this.announceCodeDebugSlot} style={{padding: '0 8px', color: '#334155', flexShrink: 0}} />
                {/* Debug controls — only while a debug run is active. Step and
                    Continue are enabled only when the program is HALTED at a
                    breakpoint; otherwise the program is free-running and there
                    is nothing to resume. Block-level only, matching
                    capabilities().steps = ['block']. */}
                {dbg.active ? (
                    <div style={{display: 'flex', gap: 8, padding: '6px 8px', alignItems: 'center',
                        flexShrink: 0, background: '#fef3c7', borderTop: '1px solid #fcd34d'}}
                    data-testid="bw-microbit-debug-bar">
                        <button type="button" onClick={() => this._dbg.step()}
                            disabled={!dbg.halted}
                            style={{...btn, background: dbg.halted ? '#7c3aed' : '#c4b5fd'}}
                            data-testid="bw-microbit-debug-step">
                            {t.step}
                        </button>
                        <button type="button" onClick={() => this._dbg.cont()}
                            disabled={!dbg.halted}
                            style={{...btn, background: dbg.halted ? '#16a34a' : '#86efac'}}
                            data-testid="bw-microbit-debug-continue">
                            {t.continue}
                        </button>
                        <span style={{fontSize: 11, fontWeight: 700,
                            color: dbg.halted ? '#b45309' : '#166534'}}
                        data-testid="bw-microbit-debug-status">
                            {dbg.halted
                                ? `${t.pausedAt} #${dbg.index}`
                                : t.debugging}
                        </span>
                    </div>
                ) : null}
                {/* Inspector — the 8051-parity panes. Populated on halt from the
                    \x1eV/\x1eB state frames; the trace fills as the program steps.
                    Shown only during a debug run. */}
                {dbg.active ? (
                    <div style={{display: 'flex', gap: 0, flexShrink: 0, maxHeight: 150,
                        borderTop: '1px solid #e5e7eb', background: '#f8fafc', fontSize: 11}}
                    data-testid="bw-microbit-debug-inspector">
                        {/* Variables — the memory/register-equivalent pane. */}
                        <div style={{flex: '1 1 34%', overflow: 'auto', padding: '6px 8px',
                            borderRight: '1px solid #e5e7eb'}}
                        data-testid="bw-microbit-debug-vars">
                            <div style={inspHead}>{t.vars}</div>
                            {dbg.vars && Object.keys(dbg.vars).length ? (
                                <table style={{borderCollapse: 'collapse', width: '100%'}}>
                                    <tbody>
                                        {Object.keys(dbg.vars).map(k => (
                                            <tr key={k}>
                                                <td style={inspKey}>{k}</td>
                                                <td style={inspVal}>{JSON.stringify(dbg.vars[k])}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <div style={inspHint}>{dbg.halted ? t.noVars : t.pauseToInspect}</div>
                            )}
                        </div>
                        {/* Board — the pin/sensor-status pane (micro:bit only). */}
                        <div style={{flex: '1 1 24%', overflow: 'auto', padding: '6px 8px',
                            borderRight: '1px solid #e5e7eb'}}
                        data-testid="bw-microbit-debug-board">
                            <div style={inspHead}>{t.board}</div>
                            {dbg.board ? (
                                <div>
                                    {Array.isArray(dbg.board.display) ? (
                                        <div style={{display: 'inline-grid',
                                            gridTemplateColumns: 'repeat(5, 9px)', gap: 2, marginBottom: 4}}>
                                            {dbg.board.display.map((row, y) => row.map((b, x) => (
                                                <div key={`${x}-${y}`} style={{width: 9, height: 9, borderRadius: 2,
                                                    background: `rgba(220,38,38,${Math.max(0, Math.min(9, b)) / 9})`,
                                                    outline: '1px solid #fecaca'}} />
                                            )))}
                                        </div>
                                    ) : null}
                                    <div style={inspBoardRow}>
                                        {'buttonA' in dbg.board ? <span style={inspChip}>A:{dbg.board.buttonA}</span> : null}
                                        {'buttonB' in dbg.board ? <span style={inspChip}>B:{dbg.board.buttonB}</span> : null}
                                        {'temp' in dbg.board ? <span style={inspChip}>{dbg.board.temp}°C</span> : null}
                                        {Array.isArray(dbg.board.accel)
                                            ? <span style={inspChip}>xyz:{dbg.board.accel.join(',')}</span> : null}
                                    </div>
                                </div>
                            ) : (
                                <div style={inspHint}>{dbg.halted ? '—' : t.pauseToInspect}</div>
                            )}
                        </div>
                        {/* Stack — the procedure call frames (outermost first). */}
                        <div style={{flex: '1 1 22%', overflow: 'auto', padding: '6px 8px',
                            borderRight: '1px solid #e5e7eb'}}
                        data-testid="bw-microbit-debug-stack">
                            <div style={inspHead}>{t.stack}</div>
                            {dbg.stack && dbg.stack.length ? (
                                <div style={{display: 'flex', flexDirection: 'column', gap: 2}}>
                                    {dbg.stack.map((f, i) => (
                                        <span key={i} style={{...inspChip, alignSelf: 'flex-start',
                                            marginLeft: i * 8,
                                            background: i === dbg.stack.length - 1 ? '#7c3aed' : '#e2e8f0',
                                            color: i === dbg.stack.length - 1 ? '#fff' : '#334155'}}>
                                            {f.name}
                                        </span>
                                    ))}
                                </div>
                            ) : (
                                <div style={inspHint}>{t.topLevel}</div>
                            )}
                        </div>
                        {/* Trace — the execution history (position markers, in order). */}
                        <div style={{flex: '1 1 22%', overflow: 'auto', padding: '6px 8px'}}
                        data-testid="bw-microbit-debug-trace">
                            <div style={inspHead}>{t.trace}</div>
                            <div style={{display: 'flex', flexWrap: 'wrap', gap: 3}}>
                                {dbg.trace.slice(-24).map((tr, i, a) => (
                                    <span key={i} style={{...inspChip,
                                        background: i === a.length - 1 ? '#7c3aed' : '#e2e8f0',
                                        color: i === a.length - 1 ? '#fff' : '#334155'}}>
                                        #{tr.n}
                                    </span>
                                ))}
                            </div>
                        </div>
                    </div>
                ) : null}
                <div style={{display: 'flex', flexWrap: 'wrap', gap: 4, padding: '6px 8px',
                    alignItems: 'center', flexShrink: 0}} data-testid="bw-microbit-run-controls">
                    <button type="button" onClick={() => this._stop()}
                        disabled={!this.state.running}
                        style={{...btn, padding: '4px 6px', background: this.state.running ? '#dc2626' : '#94a3b8'}}
                        data-testid="bw-microbit-stop">
                        {t.stop}
                    </button>
                    <button type="button" onClick={() => this._reset()}
                        style={{...btn, padding: '4px 6px', background: '#2563eb'}}
                        data-testid="bw-microbit-reset">
                        {t.reset}
                    </button>
                    <button type="button" onClick={() => this.setState({serial: ''})}
                        style={{...btn, padding: '4px 6px', background: '#6b7280'}}
                        data-testid="bw-microbit-clear-serial">
                        {t.clear}
                    </button>
                    {hasSensors && (
                        <button type="button" aria-expanded={sensorsOpen}
                            onClick={() => this.setState(st => ({sensorsOpen: !st.sensorsOpen}))}
                            data-testid="bw-microbit-sensors-toggle"
                            style={{...btn, padding: '4px 6px', background: '#475569'}}>
                            {sensorsOpen ? '▾' : '▸'} {t.sensors}
                        </button>
                    )}
                    <span style={{marginLeft: 'auto', fontSize: 11, color: '#64748b'}}>
                        {this.state.simReady ? (this.state.running ? t.running : t.ready) : t.loading}
                    </span>
                </div>
                {hasSensors && sensorsOpen && (
                    <div style={{flexShrink: 0, maxHeight: 150, overflow: 'auto', padding: '4px 8px 6px',
                        borderTop: '1px solid #e5e7eb', background: '#fff'}}
                        data-testid="bw-microbit-sensors">
                        <button type="button"
                            onClick={() => this._resetSensors()}
                            disabled={!this._sensorDefaults}
                            data-testid="bw-microbit-sensors-reset"
                            style={{...btn, background: '#64748b', padding: '2px 8px', fontSize: 11}}>
                            {t.sensorsReset}
                        </button>
                        {SENSOR_IDS.filter(id => this.state.sensors[id]).map(id => {
                            const sensor = this.state.sensors[id];
                            const label = SENSOR_LABELS[id] || id;
                            return (
                                <div key={id} style={{display: 'flex', alignItems: 'center',
                                    gap: 6, fontSize: 11, padding: '1px 0'}}>
                                    <span style={{width: 56, flexShrink: 0, color: '#475569',
                                        fontWeight: 600}}>{label}</span>
                                    {sensor.type === 'range' ? (
                                        <React.Fragment>
                                            <span style={{width: 34, textAlign: 'right', color: '#94a3b8',
                                                fontFamily: 'ui-monospace,Menlo,monospace'}}>
                                                {sensor.min}
                                            </span>
                                            <input type="range"
                                                min={sensor.min} max={sensor.max} step={1}
                                                value={sensor.value}
                                                data-testid={`bw-microbit-sensor-${id}`}
                                                onChange={ev => this._setSensor(id, ev.target.value)}
                                                style={{flex: 1, minWidth: 60}} />
                                            <span style={{width: 34, color: '#94a3b8',
                                                fontFamily: 'ui-monospace,Menlo,monospace'}}>
                                                {sensor.max}
                                            </span>
                                            <span style={{width: 62, textAlign: 'right', color: '#0f172a',
                                                fontWeight: 700,
                                                fontFamily: 'ui-monospace,Menlo,monospace'}}>
                                                {sensor.value}{sensor.unit || ''}
                                            </span>
                                        </React.Fragment>
                                    ) : (
                                        <select value={sensor.value}
                                            data-testid={`bw-microbit-sensor-${id}`}
                                            onChange={ev => this._setSensor(id, ev.target.value)}
                                            style={{flex: 1, minWidth: 60, fontSize: 11}}>
                                            {(sensor.choices || []).map(choice => (
                                                <option key={choice} value={choice}>{choice}</option>
                                            ))}
                                        </select>
                                    )}
                                </div>
                            );
                        })}
                        <div style={{...inspHint, fontSize: 10, paddingTop: 2}}>{t.sensorsHint}</div>
                    </div>
                )}
                {/* Serial terminal */}
                {!this.props.mountControllerSerial && <div style={{
                    flex: '1 1 0', minHeight: 96, overflow: 'auto',
                    padding: '6px 8px', background: '#1e293b', color: '#e2e8f0',
                    fontFamily: 'ui-monospace,SFMono-Regular,Menlo,monospace',
                    fontSize: 12, lineHeight: 1.4, borderTop: '1px solid #334155',
                    whiteSpace: 'pre-wrap', wordBreak: 'break-all'
                }}
                    data-testid="bw-microbit-serial">
                    {this.state.serial || t.serialPlaceholder}
                </div>}
            </div>
        );
    }
}

MicrobitSimPane.propTypes = {
    vm: PropTypes.shape({runtime: PropTypes.object}),
    mountControllerSerial: PropTypes.func
};

export default connect(state => ({
    vm: state.scratchGui.vm
}))(MicrobitSimPane);
