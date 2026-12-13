// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {hasArduinoEntryPoint, requestSketchBuild} from '../overlay/scratch-gui/src/lib/bw-debug/arduino-sketch.js';
import {usesMicrobitSensors} from '../overlay/scratch-gui/src/lib/microbit-sensor-use.js';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const read = file => readFileSync(new URL(`../overlay/scratch-gui/src/components/tw-pseudocode/${file}.jsx`,
    import.meta.url), 'utf8');
const importer = readPseudocodeImporterSource();
const methods = [
    'beginCodeBuild (readSource, {running = false, allowLanguageSwitch = false} = {}) {',
    'syncCodeRunRoute () {',
    'async downloadMicrobitHex () {',
    'async flashMicrobitViaSwd () {',
    'async prepareMicrobitHex (script, device, build) {',
    '_askForFirmware (build) {',
    'async firmwareCSource (source, authoredC, isCurrent) {',
    'async flashStm32ViaSwd () {',
    'async flashToBoard () {',
    'async writeFirmwareWhenAvailable (build, write) {',
    'flashFamily (device) {',
    'flashMicrobitSim (options = {}) {',
    'publishMicrobitFlash (request) {',
    'clearCodeMicrobitFlash () {',
    // The debug action branches on authored MicroPython before regenerating it.
    'typedMicrobitPython () {',
    'async flashMicrobitSimDebug () {'
].map(signature => codeEditorMethod(importer, signature)).join('\n').replace(
    /\bimport\(\s*(?:\/\*[\s\S]*?\*\/\s*)?(['"])\.\.\/\.\.\/lib\/([^'"]+)\1\s*\)/g,
    (_match, _quote, name) => `loadModule(${JSON.stringify(name)})`
);

function deferred () {
    let resolve, reject;
    const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
    return {promise, resolve, reject};
}

const script = 'print(42)\n';
class Creator {
    parse () {}
    generateC () { return 'int main(void) {}'; }
    generateMicroPython () { return {ok: true, py: script, lineMap: {2: 'block'}}; }
}

function fixture ({device = 'microbit', lang = 'micropython', modules = {}, bindings = {}, compile} = {}) {
    const events = [], downloads = [];
    const storage = new Map();
    const window = {dispatchEvent: event => events.push(event)};
    const Editor = codeDocumentEditorClass(importer, methods, {
        hasArduinoEntryPoint, requestSketchBuild, compiledBasicTarget: () => null,
        window, CustomEvent: class { constructor(type, {detail}) { Object.assign(this, {type, detail}); } },
        localStorage: {getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value)},
        loadModule: async name => ({
            'bw-debug/breakpoints.js': {listBreakpoints: () => []},
            'bw-makecode/micropython-hex.js': {appendScript: (firmware, source) => firmware + source},
            ...modules
        }[name]),
        downloadBlob: async (name, blob) => downloads.push({name, blob}),
        ...bindings
    });
    const editor = new Editor();
    editor.props = {vm: {runtime: {}, toJSON: () => '{"targets":[]}'}, isVisible: false};
    editor.state = {lang, libraryTarget: device, buffers: {pseudocode: `DEVICE ${device.toUpperCase()}`, micropython: script},
        pythonRunProfile: 'microbit-simulator', debugLevel: 'line'};
    editor.L = {microbitNeedFirmware: 'Choose firmware', microbitFirmwareBad: String, microbitHexReady: String,
        microbitFlashPick: 'Choose probe', microbitFlashPrep: 'Preparing', microbitFlashing: 'Flashing',
        microbitFlashDone: bytes => `Wrote ${bytes}`, flashDone: bytes => `Wrote ${bytes}`,
        flashNoPort: 'No probe', flashCompiling: 'Compiling', flashFail: String, stError: String};
    editor.activeCode = () => editor.state.buffers[editor.state.lang];
    editor.lib = async () => ({default: Creator});
    editor.hostedCompileC = compile || (async () => ({base64: 'AQ=='}));
    editor._download = async (name, text, type, options) => downloads.push({name, text, type, options});
    editor.setState = update => {
        Object.assign(editor.state, typeof update === 'function' ? update(editor.state) : update);
        editor.syncCodeRunRoute();
    };
    editor.syncCodeRunRoute();
    return {editor, window, storage, events, downloads};
}

test('cancelling the actual micro:bit runtime file picker releases the Code build', async () => {
    const input = {click () {}};
    const {editor, downloads} = fixture({bindings: {document: {createElement: () => input}}});
    const old = editor.downloadMicrobitHex();
    assert.equal(editor.state.busy, true);
    assert.equal(input.accept, '.hex');
    input.oncancel();
    await old;
    assert.equal(editor.state.busy, false);
    assert.deepEqual(downloads, []);
});

test('a late firmware file read cannot populate the cache or save a hex on a replacement machine', async () => {
    const input = {files: [{name: 'microbit.hex'}], click () {}};
    let reader;
    const {editor, downloads} = fixture({bindings: {
        document: {createElement: () => input},
        FileReader: class {
            readAsText () { reader = this; }
        }
    }});
    const old = editor.downloadMicrobitHex();
    input.onchange();
    assert.ok(reader);
    editor.setState({libraryTarget: 'calliopemini'});
    editor.setState({status: 'Calliope ready'});
    reader.result = ':020000040000FA\n';
    reader.onload();
    await old;
    assert.equal(editor._microbitFirmwareHex, undefined);
    assert.deepEqual(downloads, []);
    assert.equal(editor.state.status, 'Calliope ready');
    assert.equal(editor.state.busy, false);
});

test('a stale micro:bit WebUSB chooser never opens the firmware picker or starts a write', async () => {
    const selected = deferred();
    const {editor} = fixture({bindings: {navigator: {usb: {requestDevice: () => selected.promise}}}});
    editor.prepareMicrobitHex = () => assert.fail('obsolete MicroPython preparation');
    const old = editor.flashMicrobitViaSwd();
    assert.equal(editor.state.status, 'Choose probe');
    editor.setState({libraryTarget: 'z80'});
    editor.setState({status: 'Z80 ready'});
    selected.resolve({});
    await old;
    assert.equal(editor.state.status, 'Z80 ready');
    assert.equal(editor.state.busy, false);
});

test('changing STM32 profile aborts its SWD compiler and avoids the probe chooser', async () => {
    const reached = deferred();
    const compiled = deferred();
    const {editor} = fixture({device: 'stm32f030', lang: 'pseudocode', bindings: {
        navigator: {usb: {requestDevice: () => assert.fail('obsolete SWD chooser')}}
    }, compile: (_source, device, format, _language, _opts, signal) => {
        assert.equal(device, 'stm32f030');
        assert.equal(format, 'bin');
        reached.resolve(signal);
        return compiled.promise;
    }});
    const old = editor.flashStm32ViaSwd();
    const signal = await reached.promise;
    editor.setState({libraryTarget: 'microbit'});
    assert.equal(signal.aborted, true);
    assert.equal(editor.state.busy, false);
    compiled.resolve({base64: 'AQ=='});
    await old;
});

test('a serial port that opens late is closed without flashing the obsolete firmware', async () => {
    const opening = deferred();
    const entered = deferred();
    let closed = 0;
    const port = {close: async () => { closed++; }};
    const {editor} = fixture({device: 'stm32f030', lang: 'pseudocode',
        bindings: {navigator: {serial: {requestPort: async () => port}}},
        modules: {'flasher.js': {
            openStm32Port: selected => { entered.resolve(selected); return opening.promise; },
            flashStm32: () => assert.fail('obsolete serial write')
        }}});
    const old = editor.flashToBoard();
    assert.equal(await entered.promise, port);
    editor.setState({libraryTarget: 'arduino-uno'});
    editor.setState({status: 'Uno ready'});
    opening.resolve();
    await old;
    assert.equal(closed, 1);
    assert.equal(editor.state.status, 'Uno ready');
});

test('USBasp works without Web Serial, and an accepted write can finish without publishing stale feedback', async () => {
    const entered = deferred();
    const writing = deferred();
    const probe = {};
    let selectedFilters;
    const {editor, downloads} = fixture({device: 'attiny85', lang: 'pseudocode',
        bindings: {navigator: {usb: {requestDevice: async ({filters}) => { selectedFilters = filters; return probe; }}}},
        modules: {'flasher.js': {flashUsbasp: (device, _hex, {log}) => {
            assert.equal(device, probe);
            entered.resolve(log);
            return writing.promise;
        }}}});
    const old = editor.flashToBoard();
    const log = await entered.promise;
    assert.deepEqual(selectedFilters, [{vendorId: 0x16c0}]);
    log('old flashing log');
    assert.equal(editor.state.output, 'old flashing log');
    editor.setState({libraryTarget: 'pico'});
    editor.setState({status: 'Pico ready', busy: true});
    log('late old flashing log');
    writing.resolve({bytes: 1});
    await old;
    assert.deepEqual(downloads, []);
    assert.equal(editor.state.status, 'Pico ready');
    assert.equal(editor.state.busy, true);
    assert.equal(editor.state.output, null);
});

test('the physical Pico action deploys the visible authored MicroPython listing', async () => {
    const {editor} = fixture({device: 'pico'});
    let flashed;
    editor.deployToPico = code => { flashed = code; };
    await editor.flashToBoard();
    assert.equal(flashed, script);
});

test('an obsolete micro:bit debug compile cannot open the simulator; its replacement carries the current route', async () => {
    const ready = deferred();
    const loaded = deferred();
    const {editor, events, window, storage} = fixture();
    editor.lib = () => { ready.resolve(); return loaded.promise; };
    const old = editor.flashMicrobitSimDebug();
    await ready.promise;
    editor.setState({libraryTarget: 'z80'});
    loaded.resolve({default: Creator});
    await old;
    assert.deepEqual(events, []);
    editor.setState({libraryTarget: 'microbit'});
    await editor.flashMicrobitSimDebug();
    const detail = events.find(event => event.type === 'bw-microbit-flash').detail;
    assert.equal(detail.codeRoute, editor._codeRunRoute);
    assert.deepEqual(detail.lineMap, {2: 'block'});
    assert.equal(window.__bwMicrobitPendingFlash, detail);
    editor.setState({libraryTarget: 'pico'});
    assert.equal(window.__bwMicrobitPendingFlash, undefined);
    assert.equal(events.find(event => event.type === 'bw-microbit-unload').detail, detail);
    assert.equal(storage.get('bw-debug-dock'), 'right');
});

function paneFixture () {
    const source = read('microbit-sim-pane');
    const methods = source.slice(source.indexOf('    _onCodeRunRouteChange ({detail})'), source.indexOf('    /**\n     * Wire conditional'));
    const isSimDevice = source.slice(source.indexOf('const isSimDevice ='), source.indexOf('const simulatorDevice ='));
    const window = {};
    const Pane = new Function('window', 'SIM_URL', 'SIM_DEBUG_URL', 'readSensors', 'usesMicrobitSensors',
        `${isSimDevice} return class {${methods}}`)(window, 'plain', 'trace', () => ({}), usesMicrobitSensors);
    const pane = new Pane();
    const posts = [];
    const frame = {postMessage: message => posts.push(message)};
    const codeRoute = {};
    let stopped = 0;
    Object.assign(pane, {
        props: {vm: {runtime: {bwCodeRunRoute: codeRoute}}},
        _iframeRef: {current: {contentWindow: frame}},
        _device: 'microbit',
        _simUrl: 'plain',
        _dbg: {stop () { stopped++; }, beginTrace () {}, feedSerial: () => assert.fail('stale serial output')},
        _wireConditions () {},
        _releaseIdeDebug () {},
        _registerIdeDebug () {},
        state: {simReady: false, simUrl: 'plain', frameId: 0},
        setState (update) { Object.assign(this.state, typeof update === 'function' ? update(this.state) : update); }
    });
    const send = (kind, sender = frame) => pane._onMessage({source: sender, data: {kind, data: 'old output'}});
    return {pane, codeRoute, frame, posts, send, get stopped () { return stopped; }};
}

test('micro:bit unload discards late ready and serial events and stops the previous debug session', () => {
    const f = paneFixture();
    const detail = {code: script, codeRoute: f.codeRoute, autostart: true};
    f.pane._handleFlash(detail);
    f.pane.props.vm.runtime.bwCodeRunRoute = {};
    f.send('ready');
    assert.deepEqual(f.posts, []);
    f.pane._onUnload({detail});
    f.send('serial_output');
    f.send('ready');
    assert.deepEqual(f.posts, [{kind: 'stop'}]);
    assert.equal(f.stopped, 1);
    assert.equal(f.pane._pendingCode, null);
    assert.equal(f.pane.state.running, false);
});

test('a micro:bit flash queued for a different simulator page waits for its own frame', () => {
    const f = paneFixture();
    f.pane.state.simReady = true;
    f.pane._handleFlash({code: script, codeRoute: f.codeRoute, trace: true, autostart: true});
    f.send('ready');
    assert.deepEqual(f.posts, [{kind: 'stop'}]);
    const newFrame = {postMessage: message => f.posts.push(message)};
    f.pane._iframeRef.current = {contentWindow: newFrame};
    f.send('ready', newFrame);
    assert.equal(f.posts[1].kind, 'flash');
    assert.equal(new TextDecoder().decode(f.posts[1].filesystem['main.py']), script);
    assert.equal(f.pane._pendingCode, null);
});

test('a replacement physical flash waits for the accepted write before taking over a probe', async () => {
    const first = deferred(), reached = deferred(), selected = deferred();
    const writes = [];
    let picks = 0;
    const {editor} = fixture({device: 'attiny85', lang: 'pseudocode',
        bindings: {navigator: {usb: {requestDevice: async () => {
            picks++;
            if (picks === 2) selected.resolve();
            return {};
        }}}},
        modules: {'flasher.js': {flashUsbasp: () => {
            writes.push(writes.length);
            if (writes.length === 1) { reached.resolve(); return first.promise; }
            return {bytes: 2};
        }}}});
    const old = editor.flashToBoard();
    await reached.promise;
    editor.setState({libraryTarget: 'attiny88'});
    const replacement = editor.flashToBoard();
    await selected.promise;
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(writes, [0]);
    first.resolve({bytes: 1});
    await Promise.all([old, replacement]);
    assert.deepEqual(writes, [0, 1]);
    assert.equal(editor.state.status, 'Wrote 2');
    assert.equal(editor.state.busy, false);
});

test('STM32 SWD compiles the active C listing and sends the resulting BIN to the chosen probe', async () => {
    const source = 'int main(void) { for (;;) {} }';
    const probe = {};
    let writes = 0;
    const {editor} = fixture({device: 'stm32f030', lang: 'c',
        bindings: {navigator: {usb: {requestDevice: async () => probe}}},
        modules: {'flasher.js': {flashSwdStm32: async (selected, bytes) => {
            assert.equal(selected, probe);
            assert.deepEqual([...bytes], [42]);
            writes++;
            return {bytes: bytes.length};
        }}},
        compile: async (code, target, type, language) => {
            assert.deepEqual([code, target, type, language], [source, 'stm32f030', 'bin', 'c']);
            return {base64: 'Kg=='};
        }});
    editor.lib = () => assert.fail('C must not be regenerated from Pseudocode');
    editor.setState({buffers: {...editor.state.buffers, c: source}});
    await editor.flashStm32ViaSwd();
    assert.equal(writes, 1);
    assert.equal(editor.state.status, 'Wrote 1');
});

test('STM32 SWD rejects an empty binary before showing the USB picker', async () => {
    const {editor} = fixture({device: 'stm32f030', lang: 'pseudocode',
        bindings: {navigator: {usb: {requestDevice: () => assert.fail('empty firmware reached the USB picker')}}},
        compile: async () => ({base64: ''})});
    await editor.flashStm32ViaSwd();
    assert.match(editor.state.status, /empty image/);
    assert.equal(editor.state.busy, false);
});

for (const [source, expected] of [
    ['void setup(void) {}\nvoid loop() {}', ['arduino-nano', 'hex', 'arduino', 'sketch.hex']],
    ['/* void setup() {} */\nint main(void) { return 0; }', ['atmega328p', 'ihx', 'c', 'firmware.hex']]
]) {
    test(`physical Nano C falls back to owned ${expected[3]} with the correct compiler`, async () => {
        const picked = deferred();
        const finish = deferred();
        const hex = ':0100000042BD\n:00000001FF\n';
        const {editor} = fixture({device: 'arduino-nano', lang: 'c',
            bindings: {navigator: {}, downloadBlob: async (name, blob, {isCurrent}) => {
                picked.resolve({name, text: await blob.text(), isCurrent});
                await finish.promise;
            }},
            compile: async (code, target, type, language, options) => {
                assert.equal(code, source);
                assert.deepEqual([target, type, language], expected.slice(0, 3));
                assert.deepEqual(options, {});
                return {base64: btoa(hex)};
            }});
        editor.lib = () => assert.fail('C must not be regenerated from Pseudocode');
        editor.setState({buffers: {...editor.state.buffers, c: source}});
        const saving = editor.flashToBoard();
        const file = await picked.promise;
        try {
            assert.equal(file.name, expected[3]);
            assert.equal(file.text, hex);
            assert.equal(file.isCurrent(), true);
            editor.setState({libraryTarget: 'stm32f030'});
            editor.setState({status: 'STM32 ready'});
            assert.equal(file.isCurrent(), false);
        } finally {
            finish.resolve();
            await saving;
        }
        assert.equal(editor.state.status, 'STM32 ready');
    });
}

test('direct 8051 flash installs the bundled compiler route before compiling', async () => {
    const ready = deferred();
    const reached = deferred();
    let builds = 0;
    const {editor, downloads} = fixture({device: 'stc89c52rc', lang: 'c', bindings: {navigator: {}},
        compile: async (source, target, type) => {
            assert.deepEqual([source, target, type], ['int main(void) { return 42; }', 'stc89c52rc', 'ihx']);
            builds++;
            return {base64: 'Kg=='};
        }});
    editor.installLocalCompilerRouting = () => { reached.resolve(); return ready.promise; };
    editor.setState({buffers: {...editor.state.buffers, c: 'int main(void) { return 42; }'}});
    const pending = editor.flashToBoard();
    await reached.promise;
    assert.equal(builds, 0);
    ready.resolve();
    await pending;
    assert.equal(builds, 1);
    assert.equal(downloads[0].name, 'firmware.hex');
});

test('micro:bit HEX save loses ownership when selecting a different machine', async () => {
    const {editor} = fixture();
    const picked = deferred();
    const finish = deferred();
    editor.prepareMicrobitHex = async () => ':00000001FF\n';
    editor._download = async (_name, _hex, _type, {isCurrent}) => {
        picked.resolve(isCurrent);
        return finish.promise;
    };
    const pending = editor.downloadMicrobitHex();
    const isCurrent = await picked.promise;
    assert.equal(isCurrent(), true);
    editor.setState({libraryTarget: 'calliope'});
    assert.equal(isCurrent(), false);
    finish.resolve();
    await pending;
    assert.equal(editor.state.busy, false);
});
