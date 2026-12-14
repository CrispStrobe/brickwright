// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {test} from 'node:test';
import {runInNewContext} from 'node:vm';
import {createMicrobitDebugController} from '../overlay/scratch-gui/src/lib/bw-debug/microbit-debug.js';
import {usesMicrobitSensors} from '../overlay/scratch-gui/src/lib/microbit-sensor-use.js';
import {codeEditorMethod} from './helpers/code-document-editor.mjs';

const requireGui = createRequire(process.env.BW_INTEGRATED_ROOT
    ? `${process.env.BW_INTEGRATED_ROOT}/package.json`
    : new URL('../packages/scratch-gui/package.json', import.meta.url));
const React = requireGui('react');
const babel = requireGui('@babel/core');
const jsdom = requireGui('jsdom');
const gui = new URL('../overlay/scratch-gui/', import.meta.url);
const read = file => readFileSync(new URL(file, gui), 'utf8');
const readAsset = file => read(`static/microbit-sim/${file}`);
const readPane = name => read(`src/components/tw-pseudocode/${name}.jsx`);

const paneSource = babel.transformSync(readPane('microbit-sim-pane'), {
    configFile: false, babelrc: false, presets: [requireGui.resolve('@babel/preset-react')],
    plugins: [requireGui.resolve('@babel/plugin-transform-modules-commonjs')]
}).code;
// The pane's own library imports, loaded from the overlay it ships with.
const paneLibs = Object.fromEntries(await Promise.all([...paneSource.matchAll(/require\("(\.\.\/\.\.\/lib\/[^"]+)"\)/g)]
    .map(async ([, name]) => [name, await import(new URL(`src/components/tw-pseudocode/${name}`, gui))])));
function paneFixture (device, source = '', controllerSerial = false) {
    let consoleSession;
    const window = {addEventListener () {}, removeEventListener () {}};
    const module = {exports: {}};
    const require = name => {
        if (name === 'react-redux') return {connect: () => Component => Component};
        if (name.endsWith('/microbit-debug.js')) return {createMicrobitDebugController};
        if (name.endsWith('/microbit-sensor-use.js')) return {usesMicrobitSensors};
        if (paneLibs[name]) return paneLibs[name];
        return requireGui(name);
    };
    new Function('require', 'module', 'exports', 'window', paneSource)(require, module, module.exports, window);
    const runtime = {bwCodeRunRoute: {device}, bwMicrobitSensorSource: source};
    const mountControllerSerial = controllerSerial ? session => {
        consoleSession = session;
        return () => { if (consoleSession === session) consoleSession = null; };
    } : undefined;
    const pane = new module.exports.default({vm: {runtime}, mountControllerSerial});
    pane.setState = update => Object.assign(pane.state, typeof update === 'function' ? update(pane.state) : update);
    const messages = [];
    const attach = () => {
        const contentWindow = {postMessage: message => messages.push(message)};
        pane._iframeRef.current = {contentWindow};
        return contentWindow;
    };
    const ready = frame => pane._onMessage({source: frame, data: {kind: 'ready', state: {
        temperature: {id: 'temperature', type: 'range', min: -5, max: 50, value: 21, unit: '°C'}
    }}});
    return {pane, runtime, attach, ready, messages, session: () => consoleSession};
}

function find (node, id) {
    if (node?.props?.['data-testid'] === id) return node;
    for (const child of React.Children.toArray(node?.props?.children)) {
        const found = find(child, id);
        if (found) return found;
    }
    return null;
}

const output = 'print("ready")\n';
const temperature = 'from microbit import *\nprint(temperature())\n';

for (const device of ['microbit', 'calliopemini']) {
    test(`${device} keeps sensors in the run bar and reserves the remaining height for serial`, () => {
        const {pane, runtime, attach, ready, messages} = paneFixture(device);
        ready(attach());
        const view = pane.render();
        const bar = find(view, 'bw-microbit-run-controls');
        const toggle = find(bar, 'bw-microbit-sensors-toggle');
        const serial = find(view, 'bw-microbit-serial');
        assert.equal(toggle.props['aria-expanded'], false);
        assert.equal(find(view, 'bw-microbit-sensors'), null);
        assert.ok(find(bar, 'bw-microbit-stop'));
        assert.equal(serial.props.style.flex, '1 1 0');
        assert.equal(serial.props.style.maxHeight, undefined);
        assert.ok(view.props.children.find(child => find(child, 'bw-microbit-iframe')).props.style.aspectRatio);

        toggle.props.onClick();
        const sensor = find(pane.render(), 'bw-microbit-sensor-temperature');
        sensor.props.onChange({target: {value: '28'}});
        find(pane.render(), 'bw-microbit-sensors-reset').props.onClick();
        assert.deepEqual(messages, [
            {kind: 'set_value', id: 'temperature', value: 28},
            {kind: 'set_value', id: 'temperature', value: 21}
        ]);
        runtime.bwMicrobitSensorSource = temperature;
        pane._onSensorSource({detail: runtime});
        assert.ok(find(pane.render(), 'bw-microbit-sensor-temperature'));
        runtime.bwMicrobitSensorSource = output;
        pane._onSensorSource({detail: runtime});
        assert.equal(find(pane.render(), 'bw-microbit-sensors'), null);
    });
}

test('direct and generated sensor programs are recognised without opening on prose', () => {
    for (const code of [temperature, 'display.read_light_level()', 'accelerometer.was_gesture("shake")',
        'compass.heading()', 'microphone.current_event()', 'from microbit import temperature as read']) {
        assert.equal(usesMicrobitSensors(code), true, code);
    }
    for (const code of [output, 'display.show(Image.HEART)', 'print("temperature()")',
        '# compass.heading()\nbutton_a.was_pressed()', "'''microphone.sound_level()'''\npin0.read_digital()"]) {
        assert.equal(usesMicrobitSensors(code), false, code);
    }
    const {pane, attach, ready} = paneFixture('calliopemini', temperature);
    ready(attach());
    assert.ok(find(pane.render(), 'bw-microbit-sensor-temperature'));
});

test('the editor publishes the sensor source from the current board and language before Run', () => {
    const method = codeEditorMethod(readPane('pseudocode-importer'), 'syncMicrobitSensorSource () {');
    const events = [];
    const window = {dispatchEvent: event => events.push(event)};
    class CustomEvent {
        constructor (type, options) { Object.assign(this, {type, ...options}); }
    }
    const Editor = new Function('window', 'CustomEvent', `return class {${method}}`)(window, CustomEvent);
    const editor = new Editor();
    const runtime = {};
    editor.props = {vm: {runtime}};
    editor.state = {buffers: {micropython: temperature, python: output}};
    editor._codeRunRoute = {device: 'calliopemini', lang: 'pseudocode'};
    editor.syncMicrobitSensorSource();
    assert.equal(runtime.bwMicrobitSensorSource, temperature);
    editor._codeRunRoute = {device: 'microbit', lang: 'python'};
    editor.syncMicrobitSensorSource();
    assert.equal(runtime.bwMicrobitSensorSource, output);
    editor._codeRunRoute = {device: 'z80', lang: 'python'};
    editor.syncMicrobitSensorSource();
    assert.equal(runtime.bwMicrobitSensorSource, '');
    assert.equal(events.length, 3);
    assert.ok(events.every(event => event.type === 'bw-microbit-sensor-source' && event.detail === runtime));
});

test('switching boards retires the previous frame before autostart, including trace runs', () => {
    const {pane, runtime, attach, ready, messages} = paneFixture('microbit');
    const original = attach();
    ready(original);
    const iframe = () => find(pane.render(), 'bw-microbit-iframe').props;
    assert.equal(iframe().src, 'static/microbit-sim/simulator.html');
    runtime.bwCodeRunRoute = {device: 'calliopemini'};
    pane._handleFlash({code: temperature, codeRoute: runtime.bwCodeRunRoute, trace: true, autostart: true});
    assert.equal(iframe().src, 'static/microbit-sim/simulator-debug.html?board=calliopemini');
    ready(original);
    assert.deepEqual(messages.map(message => message.kind), ['stop']);
    ready(attach());
    assert.deepEqual(messages.map(message => message.kind), ['stop', 'flash']);
    assert.ok(find(pane.render(), 'bw-microbit-sensor-temperature'));

    pane._onSettingsChange({detail: {key: 'bw-device-id', value: 'microbit'}});
    assert.equal(iframe().src, 'static/microbit-sim/simulator-debug.html');
});

test('changing boards before the old frame is ready discards the queued program', () => {
    const {pane, attach, ready, messages} = paneFixture('calliopemini');
    attach();
    pane._handleFlash({code: temperature, autostart: true});
    pane._onSettingsChange({detail: {key: 'bw-device-id', value: 'microbit'}});
    ready(attach());
    assert.equal(pane.state.simReady, true);
    assert.deepEqual(messages.map(message => message.kind), ['stop']);
});

function simulatorFixture (page, search) {
    const html = readAsset(page);
    const url = `https://test.invalid/${page}${search}`;
    const dom = jsdom.JSDOM ? new jsdom.JSDOM(html, {url}) : null;
    const document = dom?.window.document || jsdom.jsdom(html, {url});
    const window = document.defaultView;
    const messages = [];
    window.postMessage = data => messages.push(data);
    const fetch = async path => {
        const expected = page === 'simulator-debug.html' ? 'build-debug/firmware.wasm' : './build/firmware.wasm';
        assert.equal(path, expected);
        return {ok: true, arrayBuffer: () => readFileSync(new URL(`static/microbit-sim/${path}`, gui))};
    };
    const context = {window, self: window, document, navigator: window.navigator, location: window.location,
        URLSearchParams, TextEncoder, TextDecoder, fetch};
    for (const script of document.querySelectorAll('script')) {
        const src = script.getAttribute('src');
        if (src?.endsWith('firmware.js')) continue;
        const code = src ? readAsset(src) : script.textContent;
        runInNewContext(code.replace('window.addEventListener("message", createMessageListener(board));',
            'window.testDisplay = board.display; window.testFirmware = compiledWasmPromise; ' +
            'window.testMessage = createMessageListener(board); window.testReadSerial = () => board.readSerialInput(); ' +
            'window.testState = () => board.getState();'), context);
    }
    return {window, document, messages, close: () => window.close()};
}

for (const page of ['simulator.html', 'simulator-debug.html']) {
    test(`${page} starts the Calliope face with live A/B switches and a column-ordered LED matrix`, async () => {
        const f = simulatorFixture(page, '?board=calliopemini');
        try {
            const {document, window, messages} = f;
            await window.testFirmware;
            const face = document.querySelector('svg[data-board="calliopemini"]');
            assert.ok(face);
            assert.match(readAsset(face.querySelector('image').getAttribute('href')), /Calliope mini board face/);
            const leds = face.querySelectorAll('#LEDsOn use');
            assert.equal(leds.length, 25);
            window.testDisplay.setPixel(4, 1, 9);
            assert.equal(leds[21].getAttribute('x'), '314.6');
            assert.equal(leds[21].getAttribute('y'), '171.7');
            assert.equal(leds[21].style.display, 'inline');
            assert.equal(leds[9].style.display, 'none');
            for (const name of ['A', 'B']) {
                const button = face.querySelector(`#Button${name}`);
                assert.equal(button.getAttribute('role'), 'button');
                button.dispatchEvent(new window.MouseEvent('mousedown'));
                assert.equal(messages.at(-1).change[`button${name}`].value, 1);
                button.dispatchEvent(new window.MouseEvent('mouseup'));
                assert.equal(messages.at(-1).change[`button${name}`].value, 0);
            }
        } finally {
            f.close();
        }
    });
}

test('the default simulator still loads the micro:bit artwork', async () => {
    const f = simulatorFixture('simulator.html', '');
    try {
        await f.window.testFirmware;
        assert.equal(f.document.querySelector('svg[data-board="calliopemini"]'), null);
        assert.equal(f.document.querySelector('svg').getAttribute('viewBox'), '0 0 191.27 155.77');
        assert.equal(f.messages[0].kind, 'ready');
    } finally {
        f.close();
    }
});

for (const [label, code] of [
    ['touch sensor on P0', 'from microbit import *\nwhile True:\n    print(pin0.is_touched())'],
    ['touch sensor through a qualified board import', 'import microbit as mb\nprint(mb.pin2.is_touched())'],
    ['touch sensor with an alias', 'from microbit import pin1 as touch\nprint(touch.is_touched())'],
    ['parenthesized sensor import', 'from microbit import (\n    compass as compass_sensor, # actual hardware\n)\nprint(compass_sensor.heading())'],
    ['continued sensor import', 'from microbit import \\\n    temperature as read\nprint(read())']
]) {
    test(`the sensor tray opens for ${label}`, () => {
        assert.equal(usesMicrobitSensors(code), true);
    });
}

test('sensor detection ignores a missing source and an unrelated import alias', () => {
    assert.equal(usesMicrobitSensors(undefined), false);
    assert.equal(usesMicrobitSensors('from microbit import button_a as temperature\nprint(temperature.is_pressed())'), false);
    assert.equal(usesMicrobitSensors('print("pin0.is_touched()")\n# compass.heading()'), false);
});

test('the retained Controller follows the Code route to Calliope before Run', () => {
    const {pane, runtime, attach, ready, messages} = paneFixture('microbit');
    const original = attach();
    ready(original);
    runtime.bwCodeRunRoute = {device: 'calliopemini'};
    pane._onCodeRunRouteChange({detail: {vm: pane.props.vm}});
    assert.equal(find(pane.render(), 'bw-microbit-iframe').props.src, 'static/microbit-sim/simulator.html?board=calliopemini');
    assert.equal(pane.state.simReady, false);
    assert.deepEqual(messages, [{kind: 'stop'}]);
    ready(original);
    assert.equal(pane.state.simReady, false);
    ready(attach());
    assert.equal(pane.state.simReady, true);
});

test('a replaced project clears the old serial output, sensors and debug page and adopts the new board', () => {
    const {pane, runtime, attach, ready} = paneFixture('microbit', temperature);
    const original = attach();
    ready(original);
    pane._onMessage({source: original, data: {kind: 'serial_output', data: 'old message'}});
    pane._handleFlash({code: temperature, codeRoute: runtime.bwCodeRunRoute, trace: true});
    const trace = attach();
    ready(trace);
    const previous = pane.props;
    pane.props = {vm: {runtime: {bwCodeRunRoute: {device: 'calliopemini'}, bwMicrobitSensorSource: output}}};
    pane.componentDidUpdate(previous, {...pane.state});
    assert.deepEqual(pane.state.sensors, {});
    assert.equal(pane.state.sensorsOpen, false);
    assert.equal(pane.state.serial, '');
    assert.equal(pane.state.simReady, false);
    assert.equal(find(pane.render(), 'bw-microbit-iframe').props.src, 'static/microbit-sim/simulator.html?board=calliopemini');
    pane._onMessage({source: trace, data: {kind: 'serial_output', data: 'late message'}});
    assert.equal(pane.state.serial, '');
});

test('normal and debug firmware use their own sensor defaults', () => {
    const {pane, runtime, attach, ready, messages} = paneFixture('microbit', temperature);
    ready(attach());
    pane._handleFlash({code: temperature, codeRoute: runtime.bwCodeRunRoute, trace: true});
    const trace = attach();
    pane._onMessage({source: trace, data: {kind: 'ready', state: {
        temperature: {id: 'temperature', type: 'range', min: -5, max: 50, value: 30}
    }}});
    pane._setSensor('temperature', 41);
    pane._resetSensors();
    assert.deepEqual(messages.at(-1), {kind: 'set_value', id: 'temperature', value: 30});
});

test('an old sensor control cannot post into the retired frame after a route change', () => {
    const {pane, runtime, attach, ready, messages} = paneFixture('microbit');
    ready(attach());
    pane._handleFlash({code: output, codeRoute: runtime.bwCodeRunRoute, autostart: true});
    runtime.bwCodeRunRoute = {device: 'z80'};
    pane._setSensor('temperature', 42);
    assert.deepEqual(messages.map(message => message.kind), ['flash']);
    assert.equal(pane.state.sensors.temperature.value, 21);
});

test('malformed sensor reports do not replace working controls or produce invalid writes', () => {
    const {pane, attach, ready, messages} = paneFixture('microbit');
    const frame = attach();
    ready(frame);
    pane._onMessage({source: frame, data: {kind: 'state_change', change: {
        temperature: {id: 'temperature', type: 'range', min: 50, max: -5, value: 21},
        gesture: {id: 'gesture', type: 'enum', choices: ['shake'], value: 'missing'}
    }}});
    pane._setSensor('temperature', '');
    pane._setSensor('temperature', null);
    assert.deepEqual(messages, []);
    assert.deepEqual(Object.keys(pane.state.sensors), ['temperature']);
    assert.equal(pane.state.sensors.temperature.min, -5);
    pane._setSensor('temperature', '100');
    assert.deepEqual(messages, [{kind: 'set_value', id: 'temperature', value: 50}]);
});

test('rapid debug and normal requests mount the final simulator page', () => {
    const {pane, runtime, attach, ready, messages} = paneFixture('microbit');
    ready(attach());
    const setState = pane.setState;
    const queued = [];
    pane.setState = update => queued.push(update);
    pane._handleFlash({code: temperature, trace: true, autostart: true, codeRoute: runtime.bwCodeRunRoute});
    pane._handleFlash({code: output, autostart: true, codeRoute: runtime.bwCodeRunRoute});
    pane.setState = setState;
    for (const update of queued) setState(update);
    assert.equal(find(pane.render(), 'bw-microbit-iframe').props.src, 'static/microbit-sim/simulator.html');
    ready(attach());
    assert.deepEqual(messages.map(message => message.kind), ['stop', 'flash']);
    assert.equal(new TextDecoder().decode(messages.at(-1).filesystem['main.py']), output);
});

test('resetting an empty simulator keeps its status ready', () => {
    const {pane, attach, ready, messages} = paneFixture('calliopemini');
    ready(attach());
    pane._reset();
    assert.equal(pane.state.running, false);
    assert.equal(messages.at(-1).kind, 'reset');
});

test('continuous MicroPython serial output retains only its newest text', () => {
    const {pane, attach, ready} = paneFixture('microbit');
    const frame = attach();
    ready(frame);
    const send = data => pane._onMessage({source: frame, data: {kind: 'serial_output', data}});
    send('discarded');
    send('x'.repeat(65536));
    send('recent');
    assert.equal(pane.state.serial.length, 65536);
    assert.ok(pane.state.serial.endsWith('recent'));
    assert.equal(pane.state.serial.includes('discarded'), false);
});

test('Controller sends UTF-8 input to the live simulator and preserves debugger resume input', async () => {
    const {pane, attach, ready, messages, session} = paneFixture('calliopemini', '', true);
    pane.componentDidMount();
    const frame = attach();
    ready(frame);
    const terminal = session();
    assert.equal(typeof terminal.send, 'function');
    assert.equal(terminal.send('before Run'), false);
    pane._handleFlash({code: 'print(input())', autostart: true});
    assert.equal(terminal.send('Grüße'), true);
    const wire = messages.at(-1);
    assert.equal(wire.kind, 'serial_input');
    const emulator = simulatorFixture('simulator.html', '?board=calliopemini');
    try {
        await emulator.window.testFirmware;
        emulator.window.testMessage({source: emulator.window.parent, data: wire});
        const expected = [...new TextEncoder().encode('Grüße\r')];
        assert.deepEqual(expected.map(() => emulator.window.testReadSerial()), expected);
        assert.equal(emulator.window.testReadSerial(), -1);
    } finally { emulator.close(); }
    pane._dbg.begin([{block: 'one'}], []);
    pane._onMessage({source: frame, data: {kind: 'serial_output', data: '\x1e!0\n'}});
    assert.equal(pane._dbg.halted, true);
    assert.equal(terminal.send('debugger owns this read'), false);
    pane._stop();
    assert.equal(terminal.send('after Stop'), false);
});

test('queued serial and sensor updates from the old board cannot change the new board', () => {
    const {pane, attach, ready} = paneFixture('microbit');
    const old = attach();
    ready(old);
    const setState = pane.setState;
    const queued = [];
    pane.setState = update => queued.push(update);
    pane._onMessage({source: old, data: {kind: 'serial_output', data: 'old output'}});
    pane._onMessage({source: old, data: {kind: 'state_change', change: {
        temperature: {id: 'temperature', type: 'range', min: -5, max: 50, value: 29}
    }}});
    pane.setState = setState;
    pane._onSettingsChange({detail: {key: 'bw-device-id', value: 'calliopemini'}});
    ready(attach());
    for (const update of queued) setState(update);
    assert.equal(pane.state.serial, '');
    assert.equal(pane.state.sensors.temperature.value, 21);
});

for (const device of ['microbit', 'calliopemini']) {
    test(`${device} touch example exposes a control that changes the shipped board pin`, async () => {
        const sim = simulatorFixture('simulator.html', device === 'calliopemini' ? '?board=calliopemini' : '');
        try {
            await sim.window.testFirmware;
            const {pane, attach, messages} = paneFixture(device, 'print(pin0.is_touched())');
            const frame = attach();
            pane._onMessage({source: frame, data: sim.messages[0]});
            assert.ok(find(pane.render(), 'bw-microbit-sensor-pin0'));
            pane._setSensor('pin0', 1);
            const wire = messages.at(-1);
            assert.deepEqual(wire, {kind: 'set_value', id: 'pin0', value: 1});
            sim.window.testMessage({source: sim.window.parent, data: wire});
            assert.equal(sim.window.testState().pin0.value, 1);
        } finally { sim.close(); }
    });
}

test('an in-place runtime swap resets the board and preserves its mounted Controller serial', () => {
    const {pane, attach, messages, session} = paneFixture('microbit', '', true);
    pane.componentDidMount();
    const frame = attach();
    const terminal = session();
    pane._hasProgram = true;
    pane.state.running = true;
    pane.state.serial = 'old output';
    const printed = [];
    terminal.subscribe(text => printed.push(text));
    const previousState = {...pane.state};
    pane.props.vm.runtime = {bwCodeRunRoute: {device: 'calliopemini'}};
    assert.equal(terminal.send('must not reach the old iframe'), false);
    pane.componentDidUpdate(pane.props, previousState);
    assert.equal(pane.state.device, 'calliopemini');
    assert.equal(session(), terminal);
    assert.deepEqual(printed, ['old output', '']);
    assert.ok(messages.some(message => message.kind === 'stop'));
    pane._onMessage({source: frame, data: {kind: 'serial', text: 'old output again'}});
    assert.equal(pane.state.serial, '');
    pane.componentWillUnmount();
    assert.equal(session(), null);
});
