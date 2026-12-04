import PropTypes from 'prop-types';
import {makeT, browserLocale} from '../../lib/bw-i18n.js';
import React from 'react';
import {mirrorArcadeDeviceFrame, paintArcadeDeviceFrame} from '../../lib/bw-arcade-device-frame.js';
import VM from 'scratch-vm';
import {createArcadeStatsOutput} from '../../lib/bw-arcade-stats-output.js';
import styles from './arcade-device-pane.css';
const ArcadeStatsOutput=createArcadeStatsOutput(React,PropTypes);

// Our component, so a local table rather than react-intl — see lib/bw-i18n.js.
const A11Y_L10N = {
    en: {
        'a11y.player': 'Player',
        'a11y.settings': 'Sensors and display details',
        'a11y.run': 'Run Arcade program',
        'a11y.neopixels': 'NeoPixels',
        'a11y.lightSensor': 'Light sensor',
        'a11y.tiltX': 'Tilt X',
        'a11y.tiltY': 'Tilt Y',
        'a11y.serial': 'Arcade serial',
        'runtime.physicsStepNoProgress': 'Physics could not advance with minimum step {minStep} and maximum step {maxStep}. Use positive step sizes and a maximum step at least as large as the minimum step.'
    },
    de: {
        'a11y.player': 'Spieler',
        'a11y.settings': 'Sensoren und Displaydetails',
        'a11y.run': 'Arcade-Programm starten',
        'a11y.neopixels': 'NeoPixel-LEDs',
        'a11y.lightSensor': 'Lichtsensor',
        'a11y.tiltX': 'Neigung X',
        'a11y.tiltY': 'Neigung Y',
        'a11y.serial': 'Arcade-Seriell',
        'runtime.physicsStepNoProgress': 'Die Physik konnte mit minimaler Schrittweite {minStep} und maximaler Schrittweite {maxStep} nicht fortfahren. Verwende positive Schrittweiten und eine maximale Schrittweite, die mindestens so groß wie die minimale ist.'
    }
};
const at = makeT(A11Y_L10N);


const BUTTONS = {
    up: {label: '▲', key: 'ArrowUp'},
    down: {label: '▼', key: 'ArrowDown'},
    left: {label: '◀', key: 'ArrowLeft'},
    right: {label: '▶', key: 'ArrowRight'},
    a: {label: 'A', key: ' '},
    b: {label: 'B', key: 'z'},
    start: {label: 'START', key: 'Enter'},
    select: {label: 'SELECT', key: 'm'}
};

const buttonStyle = (kind, down) => ({
    appearance: 'none', WebkitAppearance: 'none', touchAction: 'none', userSelect: 'none',
    border: '2px solid rgba(255,255,255,.34)', color: '#fff', fontWeight: 800,
    background: down ? '#38bdf8' : (kind === 'action' ? '#e11d48' : '#172033'),
    boxShadow: down ? 'inset 0 2px 5px rgba(0,0,0,.5)' : '0 2px 0 #070b12',
    padding: 0, cursor: 'pointer'
});

const ControlButton = ({button, kind, down, onDown, onUp, style}) => (
    <button
        aria-label={button}
        data-testid={`bw-arcade-${button}`}
        onContextMenu={event => event.preventDefault()}
        onPointerDown={event => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); onDown(button); }}
        onPointerUp={event => { event.preventDefault(); onUp(button); }}
        onPointerCancel={() => onUp(button)}
        style={{...buttonStyle(kind, down), ...style}}
        type="button"
    >{BUTTONS[button].label}</button>
);

ControlButton.propTypes = {
    button: PropTypes.oneOf(Object.keys(BUTTONS)).isRequired,
    down: PropTypes.bool.isRequired,
    kind: PropTypes.string,
    onDown: PropTypes.func.isRequired,
    onUp: PropTypes.func.isRequired,
    style: PropTypes.object
};

/**
 * A functional MakeCode Arcade / PyBadge console surface. The display mirrors
 * Scratch's 480x360 renderer into Arcade's 160x120 viewport; the extra four
 * rows above and below model the PyBadge's physical 160x128 TFT. Controls post
 * through Scratch's keyboard IO, so imported games and ordinary key blocks use
 * exactly the same input path.
 */
const ArcadeDevicePane = ({vm}) => {
    const canvasRef = React.useRef(null);
    const heldRef = React.useRef(new Set());
    const playerRef = React.useRef(1);
    const [player, setPlayer] = React.useState(1);
    const [held, setHeld] = React.useState({});
    const device = String(vm.runtime.bwDeviceId || vm.runtime.stc?.device || 'arcade').toLowerCase();
    const compact = device === 'pybadge-lc';
    const [light, setLight] = React.useState(50);
    const [tiltX, setTiltX] = React.useState(0);
    const [tiltY, setTiltY] = React.useState(0);
    const [, setRevision] = React.useState(0);
    const [runtimeDiagnostic, setRuntimeDiagnostic] = React.useState(null);

    const publishState = React.useCallback(next => {
        // Runtime frames and suspended scenes retain this world's identity.
        // Buttons are physical input shared by those scenes, so update their
        // existing map rather than replacing either object on pointer events.
        const state = vm.runtime.bwArcadeDeviceState || (vm.runtime.bwArcadeDeviceState = {
            buttons: {}, neopixels: Array(compact ? 1 : 5).fill('#111827'),
            battery: 100, light: 50, tiltX: 0, tiltY: 0
        });
        for (const [key, value] of Object.entries(next)) {
            if (key === 'buttons') Object.assign(state.buttons || (state.buttons = {}), value);
            else state[key] = value;
        }
    }, [compact, vm]);

    const setButton = React.useCallback((name, isDown) => {
        if (isDown) heldRef.current.add(name); else heldRef.current.delete(name);
        const buttons = {};
        Object.keys(BUTTONS).forEach(key => { buttons[key] = heldRef.current.has(key); });
        setHeld(buttons);
        if (playerRef.current === 1) publishState({buttons});
        else {
            const state = vm.runtime.bwArcadeDeviceState || (vm.runtime.bwArcadeDeviceState = {});
            const controllers = state.controllerButtons || (state.controllerButtons = {});
            Object.assign(controllers[playerRef.current] || (controllers[playerRef.current] = {}), buttons);
        }
        vm.runtime.emit('ARCADE_CONTROLLER_INPUT', playerRef.current, name, isDown);
        // Legacy keyboard blocks, dialog controls and button hats belong to player one.
        if (playerRef.current !== 1) {
            vm.runtime.emit('ARCADE_PLAYER_BUTTON_EDGE', playerRef.current, name, isDown);
            return;
        }
        if (vm.runtime.bwArcadeDialogOpen && vm.runtime.bwArcadeDialogType === 'ask') {
            vm.runtime.emit('ARCADE_DIALOG_BUTTON_EDGE', name, isDown);
            return;
        }
        if (isDown && vm.runtime.bwArcadeDialogOpen) {
            vm.runtime.emit('ARCADE_BUTTON_DOWN', name);
            return;
        }
        vm.postIOData('keyboard', {key: BUTTONS[name].key, isDown});
        if (isDown && vm.runtime.startHats) vm.runtime.startHats('arcade_whenButton', {BUTTON: name});
    }, [publishState, vm]);

    const selectPlayer = event => {
        [...heldRef.current].forEach(name => setButton(name, false));
        playerRef.current = Number(event.target.value);
        setPlayer(playerRef.current);
    };

    React.useEffect(() => () => {
        [...heldRef.current].forEach(name => setButton(name, false));
    }, [setButton]);

    React.useEffect(() => {
        publishState({light, tiltX, tiltY});
    }, [light, publishState, tiltX, tiltY]);

    React.useEffect(() => {
        const changed = () => setRevision(value => value + 1);
        vm.runtime.on('ARCADE_DEVICE_CHANGED', changed);
        vm.runtime.on('ARCADE_DEVICE_STATS', changed);
        return () => {
            vm.runtime.removeListener('ARCADE_DEVICE_CHANGED', changed);
            vm.runtime.removeListener('ARCADE_DEVICE_STATS', changed);
        };
    }, [vm]);

    React.useEffect(() => {
        // The renderer can be replaced across stage/project transitions; follow it,
        // but only to re-attach. Pixels are copied right after renderer.draw()
        // (see bw-arcade-device-frame.js), never from this loop.
        let frame;
        let attached = null;
        let release = null;
        const follow = () => {
            const renderer = vm.runtime.renderer || null;
            // The Scratch stage can have no layout box behind Controller.
            // Keep a drawable backing buffer for the console in that case.
            const canvas = renderer?.canvas;
            const needsBuffer = canvas && (!canvas.width || !canvas.height);
            if (needsBuffer) renderer.resize(480, 360);
            if (renderer !== attached) {
                if (release) release();
                attached = renderer;
                release = mirrorArcadeDeviceFrame(renderer, () => canvasRef.current);
                if (!renderer) paintArcadeDeviceFrame(canvasRef.current, null);
            } else if (needsBuffer) {
                renderer.draw();
            }
            frame = requestAnimationFrame(follow);
        };
        follow();
        return () => {
            cancelAnimationFrame(frame);
            if (release) release();
        };
    }, [vm]);

    React.useEffect(() => {
        const diagnosed = issue => {
            if (issue?.code !== 'physics-step-no-progress') return;
            setRuntimeDiagnostic(previous => previous &&
                ['code', 'engine', 'maxSpeed', 'minStep', 'maxStep'].every(key => previous[key] === issue[key]) ? previous : issue);
        };
        const reset = () => setRuntimeDiagnostic(null);
        vm.runtime.on('ARCADE_RUNTIME_DIAGNOSTIC', diagnosed);
        vm.runtime.on('PROJECT_START', reset);
        vm.runtime.on('PROJECT_LOADED', reset);
        return () => {
            vm.runtime.removeListener('ARCADE_RUNTIME_DIAGNOSTIC', diagnosed);
            vm.runtime.removeListener('PROJECT_START', reset);
            vm.runtime.removeListener('PROJECT_LOADED', reset);
        };
    }, [vm]);

    const pixels = vm.runtime.bwArcadeDeviceState?.neopixels || [];
    const serial = vm.runtime.bwArcadeDeviceState?.serial || '';
    const locale = browserLocale();
    const title = {arcade: 'MakeCode Arcade', pybadge: 'PyBadge', 'pybadge-lc': 'PyBadge LC',
        samd51: 'SAMD51', microbit: 'micro:bit Arcade'}[device] || 'MakeCode Arcade';
    const run = () => {
        const route = new CustomEvent('bw-run-active-code', {cancelable: true, detail: {}});
        if (window.dispatchEvent(route)) {
            vm.start();
            vm.greenFlag();
        }
    };
    const control = (button, style, kind) => <ControlButton button={button} kind={kind}
        down={Boolean(held[button])} onDown={name => setButton(name, true)} onUp={name => setButton(name, false)}
        style={style} />;
    return (
        <div data-testid="bw-arcade-device" className={styles.pane}>
            <div className={styles.console}>
                <div className={styles.toolbar}>
                    <strong className={styles.title} title={title}>{title}</strong>
                    <button type="button" title={at(locale, 'a11y.run')} aria-label={at(locale, 'a11y.run')}
                        data-testid="bw-arcade-run" onClick={run}>▶</button>
                    <select aria-label={at(locale, 'a11y.player')} title={at(locale, 'a11y.player')}
                        data-testid="bw-arcade-player" value={player} onChange={selectPlayer}>
                        {[1, 2, 3, 4].map(number => <option key={number} value={number}>P{number}</option>)}
                    </select>
                    <details className={styles.settings}>
                        <summary title={at(locale, 'a11y.settings')} aria-label={at(locale, 'a11y.settings')}
                            data-testid="bw-arcade-settings">⋯</summary>
                        <div className={styles.settingsPanel}>
                            <small>160 × 120 game · 160 × 128 TFT</small>
                            <label>{at(locale, 'a11y.lightSensor')}: {light}<input aria-label={at(locale, 'a11y.lightSensor')}
                                type="range" min="0" max="100" value={light} onChange={e => setLight(Number(e.target.value))} /></label>
                            {!compact && <label>{at(locale, 'a11y.tiltX')}: {tiltX}<input aria-label={at(locale, 'a11y.tiltX')}
                                type="range" min="-1024" max="1024" value={tiltX} onChange={e => setTiltX(Number(e.target.value))} /></label>}
                            {!compact && <label>{at(locale, 'a11y.tiltY')}: {tiltY}<input aria-label={at(locale, 'a11y.tiltY')}
                                type="range" min="-1024" max="1024" value={tiltY} onChange={e => setTiltY(Number(e.target.value))} /></label>}
                        </div>
                    </details>
                </div>
                <div className={styles.chassis}>
                    <div className={styles.screen}>
                        <canvas ref={canvasRef} width="160" height="128" data-testid="bw-arcade-display" />
                        <ArcadeStatsOutput runtime={vm.runtime} />
                    </div>
                    <div className={styles.controls}>
                        <div className={styles.dpad}>
                            {control('up', {gridColumn: 2, gridRow: 1})}
                            {control('left', {gridColumn: 1, gridRow: 2})}
                            {control('right', {gridColumn: 3, gridRow: 2})}
                            {control('down', {gridColumn: 2, gridRow: 3})}
                        </div>
                        <div style={{display: 'flex', justifyContent: 'center', flexWrap: 'wrap', gap: 4}}
                            aria-label={at(locale, 'a11y.neopixels')}>
                            {Array.from({length: compact ? 1 : 5}, (_, index) => <span key={index}
                                data-testid={`bw-arcade-pixel-${index}`} style={{width: 7, height: 7, borderRadius: '50%',
                                    background: pixels[index] || '#111827', border: '1px solid #fff8',
                                    boxShadow: `0 0 6px ${pixels[index] || 'transparent'}`}} />)}
                        </div>
                        <div className={styles.actions}>
                            {control('b', undefined, 'action')}
                            {control('a', undefined, 'action')}
                        </div>
                    </div>
                    <div className={styles.system}>
                        {control('select')}
                        {control('start')}
                    </div>
                </div>
                {runtimeDiagnostic && <div role="alert" data-testid="bw-arcade-runtime-diagnostic"
                    style={{marginTop: 12, padding: 12, borderRadius: 8, background: '#451a03', color: '#fef3c7'}}>
                    {at(browserLocale(), 'runtime.physicsStepNoProgress', runtimeDiagnostic)}
                </div>}
                {serial && <pre data-testid="bw-arcade-serial" aria-label={at(browserLocale(), 'a11y.serial')}
                    style={{maxHeight: 180, overflow: 'auto', marginTop: 12, padding: 12,
                        borderRadius: 8, background: '#0f172a', color: '#e2e8f0', whiteSpace: 'pre-wrap'}}>{serial}</pre>}
            </div>
        </div>
    );
};

ArcadeDevicePane.propTypes = {vm: PropTypes.instanceOf(VM).isRequired};

export default ArcadeDevicePane;
