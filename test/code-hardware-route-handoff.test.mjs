// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {picoBasicProfileCommands, picoBasicConsoleSpec} from '../overlay/scratch-gui/src/lib/bw-machines/pico-basic-source.js';
import {selectPort} from '../overlay/scratch-gui/src/lib/pico-tauri-transport.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const source = readPseudocodeImporterSource();
const methods = [
    'beginCodeBuild (readSource, {running = false, allowLanguageSwitch = false} = {}) {',
    'syncCodeRunRoute () {',
    'async deployToPico (pythonSource = null) {',
    'async writePicoProgram (build, transport, createPicoRepl, source) {',
    'async writeFirmwareWhenAvailable (build, write) {',
    'async deployPicoUf2 () {',
    'async runSpikeUsb (probeOnly = false) {',
    'async downloadPicoBasicFirmware (profile) {',
    'closePicoBasicHardware = error => {',
    'async sendPicoBasicToHardware (profile) {'
].map(signature => codeEditorMethod(source, signature)).join('\n').replace(
    /\bimport\(\s*(?:\/\*[\s\S]*?\*\/\s*)?(['"])(?:\.\.\/\.\.\/lib\/)?([^'"]+)\1\s*\)/g,
    (_match, _quote, name) => `loadHardware(${JSON.stringify(name)})`
);

function deferred () {
    let resolve, reject;
    const promise = new Promise((ok, fail) => { resolve = ok; reject = fail; });
    return {promise, resolve, reject};
}

function fixture ({lang, device = 'pico', code, state = {}, modules = {}, bindings = {}, native = true}) {
    const downloads = [];
    const mirrors = [];
    const window = {
        ...(native ? {__TAURI__: {core: {}}} : {}),
        addEventListener () {}, removeEventListener () {},
        bwMirrorMachineTerminal (terminal) {
            const mirror = {terminal, detached: false};
            mirrors.push(mirror);
            return () => { mirror.detached = true; };
        }
    };
    const Editor = codeDocumentEditorClass(source, methods, {
        window, picoBasicProfileCommands, picoBasicConsoleSpec, setCircuitView () {},
        loadHardware: async name => { assert.ok(modules[name], name); return modules[name]; },
        downloadBlob: async (name, blob) => downloads.push({name, blob}),
        ...bindings
    });
    const editor = new Editor();
    editor.props = {vm: {runtime: {}}, isVisible: false};
    editor.state = {lang, libraryTarget: device, buffers: {[lang]: code}, ...state};
    editor.activeCode = () => editor.state.buffers[editor.state.lang];
    editor.picoBasicHardwareText = key => key;
    editor.L = {usbSerialChoosePort: 'Choose a USB device', deployPicoDone: 'Deployed', deployPicoFail: String, flashCompiling: 'Compiling',
        deployPicoUf2Done: 'UF2 saved', deployPicoUf2Fail: String, spikeUsbProbing: 'Probing',
        spikeUsbRunning: 'Running', spikeUsbFail: String, spikeUsbDone: String};
    editor.setState = update => {
        Object.assign(editor.state, typeof update === 'function' ? update(editor.state) : update);
        editor.syncCodeRunRoute();
    };
    editor.syncCodeRunRoute();
    return {editor, downloads, mirrors};
}

test('returning to the Pico USB profile cannot write through a port opened by its previous selection', async () => {
    const opening = deferred();
    const requested = deferred();
    let closes = 0;
    const writes = [];
    const {editor} = fixture({lang: 'python', code: 'print(42)', state: {pythonRunProfile: 'pico-usb'},
        modules: {
            'pico-tauri-transport.js': {available: () => true, listPorts: async () => ['/dev/cu.usbmodem1'],
                openTransport: (_path, _baud, {signal}) => { requested.resolve(signal); return opening.promise; }},
            'pico-repl.js': {createPicoRepl: () => ({deployMainPy: code => writes.push(code)})}
        }});
    const old = editor.deployToPico(editor.activeCode());
    const signal = await requested.promise;
    editor.setState({pythonRunProfile: 'pico-simulator'});
    assert.equal(signal.aborted, true);
    assert.equal(editor.state.busy, false);
    editor.setState({pythonRunProfile: 'pico-usb', status: 'Current profile'});
    opening.resolve({close: async () => { closes++; }});
    await old;
    assert.equal(closes, 1);
    assert.deepEqual(writes, []);
    assert.equal(editor.state.status, 'Current profile');
});

test('a late Web Serial picker from the Pico USB profile never opens its port', async () => {
    const picker = deferred();
    const requested = deferred();
    let opens = 0;
    const {editor} = fixture({lang: 'python', code: 'print(42)', state: {pythonRunProfile: 'pico-usb'}, native: false,
        modules: {'pico-tauri-transport.js': {available: () => false}},
        bindings: {navigator: {serial: {requestPort: () => { requested.resolve(); return picker.promise; }}}}});
    const run = editor.deployToPico(editor.activeCode());
    await requested.promise;
    editor.setState({pythonRunProfile: 'pico-simulator'});
    picker.resolve({open: async () => { opens++; }});
    await run;
    assert.equal(opens, 0);
    assert.equal(editor.state.busy, false);
});

for (const stage of ['compile', 'convert']) {
    test(`Pico C UF2 download cancels the ${stage} request when switching machines`, async () => {
        const pending = deferred();
        const started = deferred();
        let conversions = 0;
        const {editor, downloads} = fixture({lang: 'c', code: 'int main(void) {}',
            bindings: {fetch: (_url, {signal}) => {
                conversions++;
                started.resolve(signal);
                return {json: () => pending.promise};
            }}});
        editor.hostedCompileC = (_source, target, _format, _lang, _extra, signal) => {
            assert.equal(target, 'rp2040');
            if (stage === 'compile') {
                started.resolve(signal);
                return pending.promise;
            }
            return {base64: 'AQ=='};
        };
        const old = editor.deployPicoUf2();
        const signal = await started.promise;
        editor.setState({libraryTarget: 'stm32f030'});
        assert.equal(signal.aborted, true);
        assert.equal(editor.state.busy, false);
        editor.setState({status: 'STM32 ready'});
        pending.resolve({success: true, base64: 'AQ=='});
        await old;
        assert.equal(conversions, stage === 'compile' ? 0 : 1);
        assert.deepEqual(downloads, []);
        assert.equal(editor.state.status, 'STM32 ready');
    });
}

test('BASIC firmware download only saves the UF2 for the current Pico profile', async () => {
    const loads = [];
    const {editor, downloads} = fixture({lang: 'basic', code: '10 PRINT 42', state: {basicProfile: 'pico-bbcbasic'},
        bindings: {loadPicoBasicFirmware: (profile, {signal}) => {
            const request = {...deferred(), profile, signal};
            loads.push(request);
            return request.promise;
        }}});
    const old = editor.downloadPicoBasicFirmware(editor.selectedBasicProfile());
    editor.setState({basicProfile: 'pico-piccolo'});
    assert.equal(loads[0].signal.aborted, true);
    const current = editor.downloadPicoBasicFirmware(editor.selectedBasicProfile());
    loads[0].resolve(Uint8Array.of(1));
    await old;
    assert.deepEqual(downloads, []);
    assert.equal(editor.state.busy, true);
    loads[1].resolve(Uint8Array.of(2));
    await current;
    assert.equal(downloads[0].name, `${loads[1].profile.media}.uf2`);
    assert.deepEqual(new Uint8Array(await downloads[0].blob.arrayBuffer()), Uint8Array.of(2));
    assert.equal(editor.state.busy, false);
});

test('changing Pico BASIC profile detaches its UART and keeps a late send from clearing a new operation', async () => {
    const opened = deferred();
    const send = deferred();
    let closes = 0;
    const commands = [];
    const {editor, mirrors} = fixture({lang: 'basic', code: '10 PRINT 42', state: {basicProfile: 'pico-bbcbasic'},
        modules: {
            'pico-tauri-transport.js': {listPorts: async () => ['port'], openTransport: async () => ({})},
            'pico-repl.js': {},
            '@xterm/xterm': {Terminal: class {}},
            'bw-machines/pico-basic-console.js': {createPicoBasicConsole: () => ({
                terminal: {},
                close: async () => { closes++; },
                run: listing => { commands.push(listing); opened.resolve(); return send.promise; }
            })}
        }, bindings: {promptAsync: async () => '1'}});
    const old = editor.sendPicoBasicToHardware(editor.selectedBasicProfile());
    await opened.promise;
    assert.equal(mirrors[0].detached, false);
    assert.deepEqual(commands[0], ['10 PRINT 42', 'RUN']);
    editor.setState({basicProfile: 'pico-piccolo'});
    assert.equal(mirrors[0].detached, true);
    assert.equal(editor.state.picoBasicConnected, false);
    assert.equal(editor.state.busy, false);
    editor.setState({busy: true, status: 'New profile is loading'});
    send.reject(new Error('old UART closed'));
    await old;
    assert.equal(closes, 1);
    assert.equal(editor.state.busy, true);
    assert.equal(editor.state.status, 'New profile is loading');
});

test('switching SPIKE USB transport aborts a pending run and discards late output', async () => {
    const started = deferred();
    const closing = deferred();
    const {editor} = fixture({lang: 'pseudocode', device: 'spike', code: 'display text "hello"',
        state: {spikeUsbRoute: 'direct'}, modules: {'spike-usb-stream.js': {
            runSpikeUsbDirect: (_source, options) => { started.resolve(options); return closing.promise; }
        }}});
    const old = editor.runSpikeUsb();
    const {signal, onLine} = await started.promise;
    onLine('active output');
    assert.equal(editor.state.output, 'active output');
    editor.setState({spikeUsbRoute: 'bridge'});
    assert.equal(signal.aborted, true);
    assert.equal(editor.state.busy, false);
    onLine('obsolete output');
    closing.reject(new Error('old serial port closed'));
    await old;
    assert.equal(editor.state.output, null);
    assert.equal(editor.state.status, '');
});

test('Pico completes an already started main.py write without publishing into its replacement profile', async () => {
    const started = deferred();
    const written = deferred();
    let closes = 0;
    const {editor} = fixture({lang: 'python', code: 'print(42)', state: {pythonRunProfile: 'pico-usb'},
        modules: {
            'pico-tauri-transport.js': {available: () => true, listPorts: async () => ['port'],
                openTransport: async () => ({close: async () => { closes++; }})},
            'pico-repl.js': {createPicoRepl: () => ({
                deployMainPy: text => { started.resolve(text); return written.promise; }
            })}
        }});
    const old = editor.deployToPico(editor.activeCode());
    assert.equal(await started.promise, 'print(42)');
    editor.setState({pythonRunProfile: 'pico-simulator'});
    assert.equal(closes, 0);
    editor.setState({busy: true, status: 'Simulating'});
    written.resolve();
    await old;
    assert.equal(closes, 1);
    assert.equal(editor.state.busy, true);
    assert.equal(editor.state.status, 'Simulating');
});

test('a late Pico BASIC UART picker cannot open an adapter after a machine switch', async () => {
    const picked = deferred();
    let opens = 0;
    const {editor, mirrors} = fixture({lang: 'basic', code: '10 PRINT 42', state: {basicProfile: 'pico-bbcbasic'},
        native: false, bindings: {navigator: {serial: {requestPort: () => picked.promise}}}});
    const run = editor.sendPicoBasicToHardware(editor.selectedBasicProfile());
    assert.equal(editor.state.busy, true);
    editor.setState({libraryTarget: 'z80'});
    assert.equal(editor.state.busy, false);
    editor.setState({busy: true, status: 'Z80 loading'});
    picked.resolve({open: async () => { opens++; }});
    await run;
    assert.equal(opens, 0);
    assert.deepEqual(mirrors, []);
    assert.equal(editor.state.busy, true);
    assert.equal(editor.state.status, 'Z80 loading');
});

test('cancelling the middle firmware upload releases its caller without letting a later write pass', async () => {
    const {editor} = fixture({lang: 'python', code: 'print(42)'});
    const release = deferred();
    const owner = () => {
        const controller = new AbortController();
        const {signal} = controller;
        return {signal, current: () => !signal.aborted, cancel: () => controller.abort()};
    };
    const first = editor.writeFirmwareWhenAvailable(owner(), () => release.promise);
    const middle = owner();
    const second = editor.writeFirmwareWhenAvailable(middle, () => assert.fail('cancelled upload started'));
    let started = false;
    const third = editor.writeFirmwareWhenAvailable(owner(), () => { started = true; return 'new'; });
    middle.cancel();
    assert.equal(await second, null);
    assert.equal(started, false);
    release.resolve('old');
    assert.equal(await first, 'old');
    assert.equal(await third, 'new');
});

test('Pico main.py waits for a previous connection to close before opening its replacement', async () => {
    const closing = deferred();
    const reached = deferred();
    let opens = 0;
    const uploads = [];
    const {editor} = fixture({lang: 'python', code: 'print(1)', state: {pythonRunProfile: 'pico-usb'},
        modules: {
            'pico-tauri-transport.js': {available: () => true, listPorts: async () => ['port'],
                openTransport: async () => {
                    const number = ++opens;
                    return {close: async () => {
                        if (number === 1) { reached.resolve(); await closing.promise; }
                    }};
                }},
            'pico-repl.js': {createPicoRepl: () => ({deployMainPy: async source => uploads.push(source)})}
        }});
    const first = editor.deployToPico('print(1)');
    await reached.promise;
    editor.setState({pythonRunProfile: 'pico-simulator'});
    editor.setState({pythonRunProfile: 'pico-usb', buffers: {python: 'print(2)'}});
    const second = editor.deployToPico('print(2)');
    await new Promise(resolve => setImmediate(resolve));
    assert.deepEqual(uploads, ['print(1)']);
    assert.equal(opens, 1);
    closing.resolve();
    await Promise.all([first, second]);
    assert.deepEqual(uploads, ['print(1)', 'print(2)']);
});

test('Pico UF2 build rejects a successful conversion response with no bytes', async () => {
    const {editor, downloads} = fixture({lang: 'c', code: 'int main(void) {}',
        bindings: {fetch: async () => ({json: async () => ({success: true, base64: ''})})}});
    editor.hostedCompileC = async () => ({base64: 'AQ=='});
    await editor.deployPicoUf2();
    assert.match(editor.state.status, /empty image/);
    assert.equal(editor.state.busy, false);
    assert.deepEqual(downloads, []);
});

for (const firmware of [false, true]) {
    test(`Pico ${firmware ? 'UF2' : 'main.py'} fallback save follows the owning Code selection`, async () => {
        const picked = deferred();
        const finish = deferred();
        const {editor} = fixture({lang: firmware ? 'c' : 'python', native: false,
            code: firmware ? 'int main(void) {}' : 'print(42)',
            modules: {'pico-tauri-transport.js': {available: () => false}},
            bindings: {navigator: {},
                fetch: async () => ({json: async () => ({success: true, base64: 'AQ=='})}),
                downloadBlob: async (name, blob, {isCurrent}) => {
                    picked.resolve({name, blob, isCurrent});
                    return finish.promise;
                }}});
        editor.hostedCompileC = async () => ({base64: 'AQ=='});
        const pending = firmware ? editor.deployPicoUf2() : editor.deployToPico('print(42)');
        const file = await picked.promise;
        assert.equal(file.name, firmware ? 'firmware.uf2' : 'main.py');
        assert.equal(file.isCurrent(), true);
        editor.setState({libraryTarget: 'stm32f030'});
        assert.equal(file.isCurrent(), false);
        finish.resolve();
        await pending;
        assert.equal(editor.state.busy, false);
    });
}

test('the physical Pico route prompts for multiple Raspberry Pi USB ports and opens only the selection', async () => {
    const calls = [];
    const {editor} = fixture({lang: 'python', code: 'print(3)', state: {pythonRunProfile: 'pico-usb'},
        bindings: {promptAsync: async label => {
            assert.equal(label, 'Choose a USB device\n1. Pico 1\n2. Pico 2');
            return '2';
        }},
        modules: {
            'pico-tauri-transport.js': {available: () => true, selectPort,
                listPorts: async vendor => { calls.push(['list', vendor]); return ['Pico 1', 'Pico 2']; },
                openTransport: async (path, baud, {usbVendorId}) => {
                    calls.push(['open', path, usbVendorId]);
                    return {close: async () => calls.push(['close'])};
                }},
            'pico-repl.js': {createPicoRepl: () => ({deployMainPy: async source => calls.push(['deploy', source])})}
        }});
    await editor.deployToPico(editor.activeCode());
    assert.deepEqual(calls, [
        ['list', 0x2e8a], ['open', 'Pico 2', 0x2e8a], ['deploy', 'print(3)'], ['close']
    ]);
});
