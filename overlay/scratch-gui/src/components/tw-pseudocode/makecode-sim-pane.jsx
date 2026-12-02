/**
 * The MakeCode simulator pane: a MakeCode project run in MakeCode's OWN
 * simulator — the micro:bit board or the Arcade console — as MakeCode wrote it.
 *
 * The Code tab compiles the project with pxt (lib/bw-makecode/pxt-runtime.js)
 * and announces the result on `bw-makecode-load` {target, js, name}; the pane
 * may not be mounted yet (switching the dock and running are one gesture), so
 * the program is also parked on `window.__bwMakeCodePending` for the pane to
 * collect on mount — the Arduboy pane's contract.
 *
 * The simulator itself runs in static/makecode/<target>/sim/host.html (see its
 * header for why a host page), which this pane frames and talks to by
 * postMessage. Keyboard input goes to the simulator frame when it has focus,
 * the way MakeCode's editor does it.
 *
 * THE CIRCUIT. The host page reports the program's pin changes (named by the
 * target's own DigitalPin enum: p0, p1, … c16; on the Circuit Playground, which
 * has none, by the simulator's CPlayPinName: a0 … a7). Those are the board
 * parts' pad names (test/makecode-pin-bridge.test.mjs). With a circuit open
 * (vm.runtime.circuitBoard), an output pin drives the board part's terminal of
 * that name — the same setPin the micro:bit+ extension uses — and every pin the
 * program reads is sampled from the circuit and written back, so a button on
 * the breadboard reaches `pins.digitalReadPin`. An ANALOG output is a PWM and
 * goes to the board's setPwm (lib/bw-makecode/pin-drive.js), so an LED dims and
 * a motor slows with the program's duty.
 */
import PropTypes from 'prop-types';
import React from 'react';
import {makeT, browserLocale} from '../../lib/bw-i18n.js';
import {driveMakeCodeOutput} from '../../lib/bw-makecode/pin-drive.js';
import MakeCodeMultiPane from './makecode-multi-pane.jsx';

const L10N = {
    en: {
        'mc.title.microbit': 'MakeCode micro:bit',
        'mc.title.arcade': 'MakeCode Arcade',
        'mc.title.calliopemini': 'MakeCode Calliope mini',
        'mc.title.ev3': 'MakeCode LEGO MINDSTORMS EV3',
        'mc.title.adafruit': 'MakeCode Circuit Playground Express',
        'mc.stop': '■ Stop',
        'mc.restart': '↻ Restart',
        'mc.empty': 'Run a MakeCode project from the Code tab: ⋯ → ▶ Run in MakeCode simulator.',
        'mc.loading': 'Starting the simulator…',
        'mc.running': 'Running',
        'mc.stopped': 'Stopped',
        'mc.serial': 'Serial',
        'mc.keys': 'Keys: arrows, Z/Space = A, X = B (click the screen first).',
        'mc.error': 'Simulator error: {msg}',
        'mc.radio': 'Radio packets: {n}',
        'mc.motor': 'Motor {m}'
    },
    de: {
        'mc.title.microbit': 'MakeCode micro:bit',
        'mc.title.arcade': 'MakeCode Arcade',
        'mc.title.calliopemini': 'MakeCode Calliope mini',
        'mc.title.ev3': 'MakeCode LEGO MINDSTORMS EV3',
        'mc.title.adafruit': 'MakeCode Circuit Playground Express',
        'mc.stop': '■ Stopp',
        'mc.restart': '↻ Neu starten',
        'mc.empty': 'Starte ein MakeCode-Projekt im Code-Tab: ⋯ → ▶ Im MakeCode-Simulator ausführen.',
        'mc.loading': 'Simulator startet…',
        'mc.running': 'Läuft',
        'mc.stopped': 'Gestoppt',
        'mc.serial': 'Seriell',
        'mc.keys': 'Tasten: Pfeile, Z/Leertaste = A, X = B (erst auf den Bildschirm klicken).',
        'mc.error': 'Simulatorfehler: {msg}',
        'mc.radio': 'Funkpakete: {n}',
        'mc.motor': 'Motor {m}'
    }
};
const t = makeT(L10N);

class MakeCodeSimPane extends React.Component {
    constructor (props) {
        super(props);
        this.state = {program: null, hostReady: false, running: false, serial: '', error: null, runId: 0, pins: 0};
        this.inputs = new Map();        // pin name -> analog?  (pins the program reads)
        this._frame = React.createRef();
        this.outputs = new Map();
        this.onLoad = this.onLoad.bind(this);
        this.onMessage = this.onMessage.bind(this);
        this.restart = this.restart.bind(this);
        this.stop = this.stop.bind(this);
    }

    componentDidMount () {
        window.addEventListener('bw-makecode-load', this.onLoad);
        window.addEventListener('bw-makecode-unload', this.onUnload);
        window.addEventListener('message', this.onMessage);
        this.inputTimer = setInterval(() => this.sampleInputs(), 50);
        const pending = window.__bwMakeCodePending;
        if (pending) this.take(pending);
    }

    componentWillUnmount () {
        window.removeEventListener('bw-makecode-load', this.onLoad);
        window.removeEventListener('bw-makecode-unload', this.onUnload);
        window.removeEventListener('message', this.onMessage);
        clearInterval(this.inputTimer);
        this._program = null;
        this.releasePins();
    }

    onLoad (event) {
        if (event && event.detail) this.take(event.detail);
    }

    ownsProgram (program) {
        return Boolean(program && (!program.codeRoute || program.codeRoute === this.props.vm?.runtime?.bwCodeRunRoute));
    }

    onUnload = event => {
        if (event.detail !== this._program) return;
        this._program = null;
        this.stop();
        this.releasePins();
        this.setState({program: null, serial: '', error: null, running: false, hostReady: false, pins: 0});
    };

    take (program) {
        if (window.__bwMakeCodePending === program) delete window.__bwMakeCodePending;
        if (!this.ownsProgram(program)) return;
        this._program = program;
        this.releasePins();
        this.setState(state => {
            if (this._program !== program || !this.ownsProgram(program)) return null;
            // Keep the frame only while the same Code route still owns it.
            const sameHost = state.program?.target === program.target &&
                state.program?.codeRoute === program.codeRoute;
            return {program, serial: '', error: null, running: false, pins: 0,
                hostReady: sameHost && state.hostReady, runId: state.runId + Number(!sameHost)};
        }, () => {
            if (this._program === program && this.ownsProgram(program) && this.state.hostReady) {
                this.post({type: 'bw-makecode-run', js: program.js});
            }
        });
    }

    releasePins () {
        this.inputs.clear();
        for (const [board, names] of this.outputs) {
            for (const name of names) {
                try { board.setPin(name, 'input', false); } catch { /* the old board may already be disposed */ }
            }
        }
        this.outputs.clear();
    }

    post (msg) {
        const frame = this._frame.current;
        if (frame && frame.contentWindow) frame.contentWindow.postMessage(msg, '*');
    }

    onMessage (event) {
        const frame = this._frame.current;
        if (this.state.program !== this._program || !this.ownsProgram(this._program) ||
            !frame || event.source !== frame.contentWindow) return;
        const m = event.data || {};
        if (m.type === 'bw-makecode-host-ready') {
            this.setState({hostReady: true});
            if (this.state.program) this.post({type: 'bw-makecode-run', js: this.state.program.js});
        } else if (m.type === 'bw-makecode-state') {
            // pxsim.SimulatorState (pxtsim.d.ts): 0 Unloaded, 1 Stopped, 2 Pending,
            // 3 Starting, 4 Running, 5 Paused, 6 Suspended — the number pxtsim sends.
            this.setState({running: m.state === '4'});
        } else if (m.type === 'bw-makecode-serial') {
            this.setState(state => ({serial: (state.serial + m.data).slice(-8000)}));
        } else if (m.type === 'bw-makecode-error') {
            this.setState({error: m.message});
        } else if (m.type === 'bw-makecode-pins') {
            this.drivePins(m.pins || {});
        }
    }

    board () {
        const vm = this.props.vm;
        return (vm && vm.runtime && vm.runtime.circuitBoard) || null;
    }

    /** The program's pin changes onto the circuit's board part. */
    drivePins (pins) {
        const board = this.board();
        let driven = 0;
        for (const [name, p] of Object.entries(pins)) {
            if (p.out) {
                this.inputs.delete(name);
                if (!board) continue;
                try {
                    driveMakeCodeOutput(board, name, p);
                    if (!this.outputs.has(board)) this.outputs.set(board, new Set());
                    this.outputs.get(board).add(name);
                    driven++;
                } catch (e) { /* no such terminal on this circuit's board part */ }
            } else {
                this.inputs.set(name, !!p.analog);
                if (board) {
                    try {
                        board.setPin(name, 'input', false);
                        this.outputs.get(board)?.delete(name);
                    } catch { /* not wired */ }
                }
            }
        }
        if (driven) this.setState(state => ({pins: state.pins + driven}));
    }

    /** What the circuit puts on the pins the program reads, back into the simulator. */
    sampleInputs () {
        const board = this.board();
        if (!this.ownsProgram(this._program) || !board || !this.inputs.size) return;
        const values = {};
        for (const [name, analog] of this.inputs) {
            try {
                values[name] = analog ?
                    Math.max(0, Math.min(1023, Math.round((board.readAnalog(name) / 3.3) * 1023))) :
                    (board.readPin(name) ? 1023 : 0);
            } catch (e) { /* not wired */ }
        }
        if (Object.keys(values).length) this.post({type: 'bw-makecode-pin-in', pins: values});
    }

    restart () {
        if (this.state.program !== this._program || !this.ownsProgram(this._program)) return;
        this.setState({serial: '', error: null});
        this.post({type: 'bw-makecode-run', js: this.state.program.js});
    }

    stop () {
        this.post({type: 'bw-makecode-stop'});
    }

    render () {
        const locale = this.props.locale || browserLocale();
        const {program, hostReady, running, serial, error} = this.state;
        const btn = {padding: '4px 10px', borderRadius: 6, border: '1px solid #cbd5e1', background: '#fff',
            cursor: 'pointer', fontSize: 13};
        if (!program) {
            return (
                <div data-testid="bw-makecode-pane" style={{padding: 24, color: '#64748b'}}>
                    {t(locale, 'mc.empty')}
                </div>
            );
        }
        if (Array.isArray(program.boards)) {
            return (
                <MakeCodeMultiPane
                    key={this.state.runId}
                    program={program}
                    isCurrent={() => program === this._program && this.ownsProgram(program)}
                    labels={{
                        error: msg => t(locale, 'mc.error', {msg}),
                        loading: t(locale, 'mc.loading'),
                        motor: m => t(locale, 'mc.motor', {m}),
                        radio: n => t(locale, 'mc.radio', {n}),
                        restart: t(locale, 'mc.restart'),
                        running: t(locale, 'mc.running'),
                        stop: t(locale, 'mc.stop'),
                        stopped: t(locale, 'mc.stopped'),
                        target: target => t(locale, `mc.title.${target}`)
                    }}
                />
            );
        }
        return (
            <div data-testid="bw-makecode-pane" data-target={program.target}
                style={{display: 'flex', flexDirection: 'column', height: '100%', background: '#f8fafc'}}>
                <div style={{display: 'flex', alignItems: 'center', gap: 8, padding: '6px 10px',
                    borderBottom: '1px solid #e2e8f0'}}>
                    <strong style={{fontSize: 13}}>{t(locale, `mc.title.${program.target}`)}</strong>
                    <span style={{fontSize: 12, color: '#475569', flex: 1, overflow: 'hidden',
                        textOverflow: 'ellipsis', whiteSpace: 'nowrap'}} title={program.name}>{program.name}</span>
                    <span data-testid="bw-makecode-state" style={{fontSize: 12, color: running ? '#15803d' : '#64748b'}}>
                        {hostReady ? t(locale, running ? 'mc.running' : 'mc.stopped') : t(locale, 'mc.loading')}
                    </span>
                    <button type="button" style={btn} onClick={this.stop} data-testid="bw-makecode-stop">
                        {t(locale, 'mc.stop')}</button>
                    <button type="button" style={btn} onClick={this.restart} data-testid="bw-makecode-restart">
                        {t(locale, 'mc.restart')}</button>
                </div>
                <iframe
                    key={this.state.runId}
                    ref={this._frame}
                    title={t(locale, `mc.title.${program.target}`)}
                    data-testid="bw-makecode-frame"
                    src={`static/makecode/${program.target}/sim/host.html`}
                    style={{flex: 1, minHeight: 240, border: 0, width: '100%'}}
                />
                {program.target === 'arcade' ? (
                    <div style={{fontSize: 11, color: '#64748b', padding: '2px 10px'}}>{t(locale, 'mc.keys')}</div>
                ) : null}
                {error ? (
                    <div style={{fontSize: 12, color: '#b91c1c', padding: '4px 10px'}}>
                        {t(locale, 'mc.error', {msg: error})}</div>
                ) : null}
                {serial ? (
                    <pre data-testid="bw-makecode-serial" aria-label={t(locale, 'mc.serial')}
                        style={{margin: 0, maxHeight: 120, overflow: 'auto', fontSize: 11, padding: '4px 10px',
                            background: '#0f172a', color: '#e2e8f0'}}>{serial}</pre>
                ) : null}
            </div>
        );
    }
}

MakeCodeSimPane.propTypes = {
    locale: PropTypes.string,
    vm: PropTypes.shape({runtime: PropTypes.object})
};

export default MakeCodeSimPane;
