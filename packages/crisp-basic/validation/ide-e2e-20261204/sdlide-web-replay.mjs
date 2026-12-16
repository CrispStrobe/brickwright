// SPDX-License-Identifier: BSD-3-Clause
// Headless replay of a prebuilt SDLIDE WASM binary using a pinned SDL web pack.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {isAbsolute, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const [application, runtimeDirectory, checkout, mode] = process.argv.slice(2);
const modes = ['--debug', '--profile', '--menus', '--menus-baseline', '--menus-backdrop', '--mouse', '--display-cli',
    '--inkey', '--toolbar', '--startup-failure', '--caret', '--readback', '--burst', '--ring', '--lifecycle', '--idle-escape',
    '--key-wait', '--wait', '--foreground', '--write-wait', '--debug-startup-stop', '--debug-escape',
    '--debug-background-stop', '--source-wait', '--source-key-wait', '--source-sound'];
assert.ok(application && runtimeDirectory && checkout && (!mode || modes.includes(mode)),
    'Usage: node sdlide-web-replay.mjs SDLIDE.wasm SDL_WEB_PACK BBCSDL_CHECKOUT [' + modes.join('|') + ']');
const root = fileURLToPath(new URL('../..', import.meta.url));
const sha256 = bytes => createHash('sha256').update(bytes).digest('hex');
const lock = JSON.parse(await readFile(join(root, 'ide/upstream.lock.json'), 'utf8'));
const receipt = JSON.parse(await readFile(join(runtimeDirectory, 'build.json'), 'utf8'));
assert.equal(receipt.upstreamCommit, lock.bbcSDL.commit);
assert.ok(receipt.capabilities.compiledGraphics.revision >= 25);
if (mode?.startsWith('--debug')) assert.ok(receipt.capabilities.interpreterDebug?.version >= 4);
if (mode === '--profile') assert.equal(receipt.capabilities.interpreterProfile?.version, 1);
if (mode === '--menus-backdrop') assert.equal(receipt.capabilities.compiledGraphics.vduBackdropOperation, 92);
const app = await readFile(application);
const routes = new Map([['/ide.wasm', ['application/wasm', app]]]);
for (const [file, route, type] of [
    [receipt.module, '/runtime.js', 'text/javascript'], [receipt.wasm, '/runtime.wasm', 'application/wasm']
]) {
    const bytes = await readFile(join(runtimeDirectory, file));
    assert.equal(sha256(bytes), receipt.files.find(entry => entry.path === file).sha256);
    routes.set(route, [type, bytes]);
}
for (const [folder, files] of [
    ['lib', ['DejaVuSans.ttf', 'DejaVuSansMono.ttf']],
    ['examples/tools', ['SDLIDE.bmp', 'SDLIDEdark.bmp']]
]) {
    for (const name of files) {
        const bytes = execFileSync('git', ['-C', checkout, 'show', `${lock.bbcSDL.commit}:${folder}/${name}`]);
        routes.set('/' + name, ['application/octet-stream', bytes]);
    }
}
const child = `<!doctype html><link rel="icon" href="data:,"><canvas id="canvas" tabindex="0"></canvas>
<script src="/runtime.js"></script><script>
let runtime;
window.runBasic = async ({path, program, workspace}, environment) => {
    runtime = await createCrispBasicSDL({
        canvas, arguments: [path], mainScriptUrlOrBlob: location.origin + '/runtime.js',
        locateFile: () => '/runtime.wasm',
        preRun: [module => {
            for (const [name, bytes] of [...Object.entries(workspace).map(([name, data]) =>
                ['/workspace/' + name, data]), [path, program]]) {
                module.FS.mkdirTree(name.slice(0, name.lastIndexOf('/')));
                module.FS.writeFile(name, bytes);
            }
            module.FS.writeFile('/program.bas', new TextEncoder().encode('10 CHAIN "' + path + '"\\r'));
            Object.assign(module.ENV, {
                CRISP_BASIC_SOURCE: '/program.bas', CRISP_BASIC_PROGRAM_PATH: path,
                CRISP_BASIC_CWD: '/workspace', CRISP_BASIC_BATCH: '1', CRISP_BASIC_CAPTURE_VDU: '1'
            }, environment);
        }]
    });
    return runtime;
};
function output() {
    const start = runtime._crisp_sdl_output();
    const length = runtime._crisp_sdl_output_length();
    return new TextDecoder().decode(runtime.HEAPU8.slice(start, start + length));
}
window.result = () => {
    if (!runtime?._crisp_sdl_finished()) return null;
    return {exitCode: runtime._crisp_sdl_exit_code(), output: output()};
};
window.debugState = () => runtime && ({state: runtime._crisp_sdl_debug_state(),
    position: runtime._crisp_sdl_debug_position(), output: output()});
window.pushLifecycleEvent = kind => runtime._crisp_sdl_test_push_event(kind, 0, 0, 0);
window.writeKey = value => runtime._crisp_sdl_write_key(value);
window.stopDebugRun = () => runtime._crisp_sdl_debug_command(4);
window.dispose = () => {
    if (!runtime) return;
    runtime._crisp_sdl_stop();
    runtime._crisp_sdl_dispose();
    runtime.PThread.terminateAllThreads();
};
</script>`;
const editor = `<!doctype html><meta charset="utf-8"><link rel="icon" href="data:,">
<style>
#editor { display:flex; align-items:flex-start; gap:20px }
#canvas { flex:none }
#editor aside { box-sizing:border-box; width:320px; font:14px system-ui,sans-serif; color:#20242a }
#editor aside h2 { font-size:17px; margin:0 0 12px }
.report-scroll { max-height:560px; overflow:auto }
#editor table { border-collapse:collapse; width:100%; table-layout:fixed }
#editor th { background:#f3f5f7; position:sticky; top:0 }
#variables th:first-child { width:35% }
#editor td, #editor th { border-bottom:1px solid #dfe3e8; padding:6px; text-align:left }
#editor td { font-family:monospace; overflow-wrap:anywhere }
</style>
<main id="editor">
<canvas id="canvas" tabindex="0"></canvas>
<aside id="variables" aria-labelledby="variables-title" hidden>
  <h2 id="variables-title">Variables</h2>
  <p id="variable-status" role="status">Pause the program to inspect variables.</p>
  <div class="report-scroll"><table id="variable-table" hidden>
    <thead><tr><th scope="col">Variable</th><th scope="col">Value</th></tr></thead>
    <tbody></tbody>
  </table></div>
</aside>
<aside id="profiler" aria-labelledby="profile-title" hidden>
  <h2 id="profile-title">Program profile</h2>
  <p id="profile-status" role="status"></p>
  <div class="report-scroll"><table id="profile-table" hidden>
    <thead><tr><th scope="col">Line</th><th scope="col">Statements</th><th scope="col">Elapsed</th></tr></thead>
    <tbody></tbody>
  </table></div>
</aside>
</main>
<script src="/runtime.js"></script><script type="module">
import {createSDLStream} from '/src/sdl-stream.mjs';
import {createCompiledWasmSession} from '/src/compiled-wasm-session.mjs';
import {GRAPHICS_OPERATIONS} from '/src/graphics-protocol.mjs';
const graphicsNames = new Map(Object.entries(GRAPHICS_OPERATIONS).map(([name, value]) => [value, name]));
import {createSDLIDEWebDebugger, prepareSDLIDEDebugProgram, prepareSDLIDEProfileProgram,
    sdlideDebugMailbox, writeSDLIDEDebugCommand} from '/src/sdlide-web-debug.mjs';
const binary = async path => new Uint8Array(await (await fetch(path)).arrayBuffer());
const variableTable = document.querySelector('#variable-table');
const variableRows = variableTable.querySelector('tbody');
const variableStatus = document.querySelector('#variable-status');
function displayVariables(snapshot) {
    variableTable.hidden = !snapshot;
    variableStatus.hidden = Boolean(snapshot && !snapshot.limited);
    variableStatus.textContent = snapshot ? 'Showing a partial snapshot.' : 'Pause the program to inspect variables.';
    const isStatic = name => /^[@A-Z]%$/.test(name);
    const variables = [...(snapshot?.variables ?? [])].sort((a, b) =>
        Number(isStatic(a.name)) - Number(isStatic(b.name)) || a.name.localeCompare(b.name));
    variableRows.replaceChildren(...variables.map(({name, value}) => {
        const row = document.createElement('tr');
        row.insertCell().textContent = name;
        row.insertCell().textContent = value;
        return row;
    }));
}
const profilePanel = document.querySelector('#profiler');
const profileTable = document.querySelector('#profile-table');
const profileStatus = document.querySelector('#profile-status');
function displayProfile(report) {
    window.profile = report;
    profilePanel.hidden = false;
    profileTable.hidden = !report?.lines.length;
    const status = [];
    if (!report) status.push('Profiling program…');
    if (report?.limited) status.push('Showing a partial report.');
    if (report?.unattributedMs >= 0.05)
        status.push(report.unattributedMs.toFixed(1) + ' ms outside the profiled program.');
    if (report && !report.lines.length) status.push('No statements recorded.');
    profileStatus.textContent = status.join(' ');
    profileStatus.hidden = status.length === 0;
    const lines = [...(report?.lines ?? [])].sort((a, b) => b.elapsedMs - a.elapsedMs);
    profileTable.querySelector('tbody').replaceChildren(...lines.map(({row, line, statements, elapsedMs}) => {
        const element = document.createElement('tr');
        element.insertCell().textContent = line || 'Row ' + row;
        element.insertCell().textContent = statements;
        element.insertCell().textContent = elapsedMs.toFixed(1) + ' ms';
        return element;
    }));
}
window.start = async ({saved, useChooser, debug, profile, tailProgram, probe, burstProbe, lifecycleProbe, requestProbe,
    stopBeforeConnect}) => {
    const workspace = {'demo.bbc': Uint8Array.from(saved)};
    if (tailProgram) workspace['tail.bbc'] = Uint8Array.from(tailProgram);
    for (const name of ['SDLIDE.bmp', 'SDLIDEdark.bmp']) workspace[name] = await binary('/' + name);
    const fonts = await Promise.all(['DejaVuSans.ttf', 'DejaVuSansMono.ttf'].map(async name =>
        [name, await binary('/' + name)]));
    const bridge = debug || profile ? createSDLIDEWebDebugger({
        onVariables: debug ? displayVariables : undefined,
        onProfile: profile ? displayProfile : undefined
    }) : null;
    if (debug) document.querySelector('#variables').hidden = false;
    let frame, disconnect, pendingDebug;
    async function launch(program, prepared, profiling = false) {
        disconnect?.();
        frame?.contentWindow.dispose();
        frame?.remove();
        frame = document.createElement('iframe');
        const loaded = new Promise(resolve => frame.addEventListener('load', resolve, {once: true}));
        frame.src = '/child';
        document.body.append(frame);
        await loaded;
        const runtime = await frame.contentWindow.runBasic(
            prepared ? {...program, program: prepared.program} : program, prepared?.environment);
        if (prepared && stopBeforeConnect) await new Promise(resolve => {
            window.finishDebugLaunch = () => {
                const command = new Uint8Array(8);
                new DataView(command.buffer).setInt32(0, -1, true);
                writeSDLIDEDebugCommand(sdlideDebugMailbox(bridge.editorOptions.sdlideDebugMailbox), command);
                resolve();
            };
        });
        if (prepared) disconnect = bridge.connect(runtime, {profiling});
    }
    let stagingCalls = 0, blockedWrites = 0, waitsArmed = 0, spaceAlreadyAvailable = 0, immediateRetries = 0;
    let spaceOpenedDuringArm = false, lifecycleChecks = 0, lifecycle, requestChecks = 0;
    const stream = await createSDLStream({
        canvas, workspace, commandLine: useChooser ? '' : 'demo.bbc', startupTimeoutMs: 45000,
        mainScriptUrlOrBlob: location.origin + '/runtime.js',
        locateFile: () => '/runtime.wasm',
        async createModule(options) {
            const module = await createCrispBasicSDL({...options, preRun: [...options.preRun, runtime => {
                runtime.FS.mkdirTree('/lib');
                for (const [name, bytes] of fonts) runtime.FS.writeFile('/lib/' + name, bytes);
            }]});
            if (burstProbe) {
                const buffer = module._crisp_sdl_stream_buffer;
                module._crisp_sdl_stream_buffer = () => {
                    stagingCalls++;
                    return buffer();
                };
                const writeExport = module._crisp_sdl_stream_write_slice
                    ? '_crisp_sdl_stream_write_slice' : '_crisp_sdl_stream_write';
                const write = module[writeExport];
                module[writeExport] = (...args) => {
                    if (spaceOpenedDuringArm) {
                        immediateRetries++;
                        spaceOpenedDuringArm = false;
                    }
                    const written = write(...args);
                    if (written === 0) blockedWrites++;
                    return written;
                };
                const arm = module._crisp_sdl_stream_wait_space;
                if (arm) module._crisp_sdl_stream_wait_space = () => {
                    const address = arm();
                    if (address) waitsArmed++;
                    else {
                        spaceAlreadyAvailable++;
                        spaceOpenedDuringArm = true;
                        queueMicrotask(() => { spaceOpenedDuringArm = false; });
                    }
                    return address;
                };
            }
            if (lifecycleProbe) {
                if (module._crisp_sdl_stream_lifecycle_address) {
                    lifecycle = new Int32Array(module.HEAPU8.buffer, module._crisp_sdl_stream_lifecycle_address(), 1);
                }
                const finished = module._crisp_sdl_finished;
                module._crisp_sdl_finished = () => {
                    lifecycleChecks++;
                    return finished();
                };
            }
            if (requestProbe) {
                window.pushLifecycleEvent = kind => module._crisp_sdl_test_push_event(kind, 0, 0, 0);
                const requestState = module._crisp_sdl_request_state;
                module._crisp_sdl_request_state = () => {
                    requestChecks++;
                    return requestState();
                };
                const submit = module._crisp_sdl_request_submit;
                module._crisp_sdl_request_submit = (...args) => {
                    const result = submit(...args);
                    if (result === 1) window.requestSubmitted = true;
                    return result;
                };
            }
            return module;
        },
        onRun(program) {
            window.saved = [...program.workspace['demo.bbc']];
            if (debug && prepareSDLIDEDebugProgram(program)) {
                bridge.reset();
                pendingDebug = program;
                // SDLIDE writes Run to Cursor's range after WEB_RUN returns.
                return;
            }
            const profiled = profile && prepareSDLIDEProfileProgram(program);
            if (profiled) displayProfile(null);
            return launch(program, profiled, Boolean(profiled));
        }
    });
    if (probe) {
        window.stop = () => stream.dispose();
        stream.closed.catch(error => { window.streamFailure = {code: error.code, state: stream.state}; });
        if (burstProbe) {
            window.beginBlockedWrite = length => {
                waitsArmed = 0;
                window.writeResult = null;
                stream.write(new Uint8Array(length)).then(
                    () => { window.writeResult = {bytes: stream.bytesWritten}; },
                    error => { window.writeResult = {code: error.code}; });
            };
            window.writeBackpressure = () => ({waitsArmed, bytes: stream.bytesWritten, queued: stream.queuedBytes});
        }
        if (requestProbe) window.beginGraphicsRequest = ({operation, args}) => {
            window.requestResult = null;
            window.requestSubmitted = false;
            requestChecks = 0;
            const start = performance.now();
            stream.request(GRAPHICS_OPERATIONS[operation], args)
                .then(values => { window.requestResult = {values, ms: performance.now() - start, requestChecks}; },
                    error => { window.requestResult = {code: error.code}; });
        };
        window.probeLifecycle = async () => {
            lifecycleChecks = 0;
            const start = performance.now();
            await new Promise(resolve => setTimeout(resolve, 750));
            const idle = {ms: performance.now() - start, checks: lifecycleChecks, state: stream.state};
            const {exitCode} = await stream.close();
            const generation = lifecycle && Atomics.load(lifecycle, 0);
            await new Promise(resolve => setTimeout(resolve, 250));
            const notificationsAfterClose = lifecycle && Atomics.load(lifecycle, 0) - generation;
            return {idle, exitCode, finalState: stream.state, notificationsAfterClose};
        };
        window.displayCLI = async command => {
            const start = performance.now();
            const [status] = await stream.request(GRAPHICS_OPERATIONS.OS_COMMAND, new TextEncoder().encode(command));
            return {status, ms: performance.now() - start};
        };
        window.displayWrite = bytes => stream.write(Uint8Array.from(bytes));
        window.displayTint = (x, y) => stream.request(GRAPHICS_OPERATIONS.TINT, [x, y]);
        window.displayWidth = text => stream.request(GRAPHICS_OPERATIONS.WIDTH, new TextEncoder().encode(text));
        window.displayHeight = () => stream.request(GRAPHICS_OPERATIONS.VDU_FIELD_GET, [220]);
        window.probeBurst = async plotsPerSample => {
            await stream.write(Uint8Array.of(22, 8, 19, 1, 16, 18, 52, 86, 19, 2, 16, 21, 43, 65));
            const refresh = await window.displayCLI('REFRESH OFF');
            if (refresh.status) throw Error('Cannot suspend automatic refresh');
            const plots = new Uint8Array(plotsPerSample * 6);
            for (let index = 0; index < plotsPerSample - 1; index++) {
                const x = 40 + (index % 64) * 2;
                const y = 40 + (Math.floor(index / 64) % 32) * 2;
                plots.set([25, 69, x & 255, x >> 8, y & 255, y >> 8], index * 6);
            }
            plots.set([25, 69, 200, 0, 112, 0], plots.length - 6);
            const output = new Uint8Array(3 + plots.length);
            output[0] = 18;
            output.set(plots, 3);
            stagingCalls = blockedWrites = waitsArmed = spaceAlreadyAvailable = immediateRetries = 0;
            const samples = [];
            for (let index = 0; index < 10; index++) {
                output[2] = index % 2 + 1;
                const start = performance.now();
                const drawing = stream.write(output);
                const [rgb] = await stream.request(GRAPHICS_OPERATIONS.TINT, [200, 112]);
                const ms = performance.now() - start;
                await drawing;
                if (index >= 2) samples.push({rgb, ms});
            }
            return {samples, stagingCalls, blockedWrites, waitsArmed, spaceAlreadyAvailable, immediateRetries};
        };
        window.probeReadback = async () => {
            const read = async () => {
                const start = performance.now();
                const [character] = await stream.request(GRAPHICS_OPERATIONS.SCREEN_GET, [2, 1]);
                const [rgb] = await stream.request(GRAPHICS_OPERATIONS.TINT, [40, 40]);
                const [colour] = await stream.request(GRAPHICS_OPERATIONS.POINT, [40, 40]);
                return {character, rgb, colour, ms: performance.now() - start};
            };
            const first = stream.write(Uint8Array.of(23, 22, 128, 2, 0, 2, 8, 16, 16, 8, 4,
                31, 2, 1, 65, 19, 1, 16, 18, 52, 86, 18, 0, 1, 25, 69, 40, 0, 40, 0));
            const ordered = [await read()];
            await first;
            const idle = [];
            for (let index = 0; index < 24; index++) {
                const sample = await read();
                if (index >= 4) idle.push(sample);
            }
            const second = stream.write(Uint8Array.of(31, 2, 1, 0xC2, 0xA3,
                19, 2, 16, 21, 43, 65, 18, 0, 2, 25, 69, 40, 0, 40, 0));
            ordered.push(await read());
            await second;
            const outside = await Promise.all([
                stream.request(GRAPHICS_OPERATIONS.SCREEN_GET, [1000, 1000]),
                stream.request(GRAPHICS_OPERATIONS.TINT, [100000, 100000]),
                stream.request(GRAPHICS_OPERATIONS.POINT, [100000, 100000])
            ]);
            return {idle, ordered, outside};
        };
        window.probeCaret = async () => {
            const position = async () => {
                const start = performance.now();
                const [column] = await stream.request(GRAPHICS_OPERATIONS.POS);
                const [row] = await stream.request(GRAPHICS_OPERATIONS.VPOS);
                return {column, row, ms: performance.now() - start};
            };
            const first = stream.write(Uint8Array.of(22, 8, 4, 31, 6, 4));
            const ordered = [await position()];
            await first;
            const idle = [];
            for (let index = 0; index < 36; index++) {
                const sample = await position();
                if (index >= 4) idle.push(sample);
            }
            const second = stream.write(Uint8Array.of(31, 2, 9));
            ordered.push(await position());
            await second;
            return {idle, ordered};
        };
        window.probeIdleInkey = async () => {
            const samples = [];
            for (let index = 0; index < 72; index++) {
                const start = performance.now();
                const [key] = await stream.request(GRAPHICS_OPERATIONS.INKEY, [0]);
                if (index >= 8) samples.push({key, ms: performance.now() - start});
            }
            return samples;
        };
        window.probeInkey = async () => {
            const font = await window.displayCLI('FONT "/lib/DejaVuSans",12');
            if (font.status) throw Error('Cannot stage the probe font');
            const plot = (x, y) => [25, 4, x & 255, x >> 8, y & 255, y >> 8];
            const label = [...new TextEncoder().encode('File  Edit  Utilities  Options  Run  Help')];
            const samples = [];
            for (let index = 0; index < 16; index++) {
                const output = [5, 18, 0, index % 2 + 1];
                for (let row = 0; row < 20; row++) output.push(...plot(32, 800 - 32 * row), ...label);
                const drawing = stream.write(Uint8Array.from(output));
                const start = performance.now();
                const [key] = await stream.request(GRAPHICS_OPERATIONS.INKEY, [0]);
                const ms = performance.now() - start;
                await drawing;
                await stream.request(GRAPHICS_OPERATIONS.TINT, [2, 2]);
                if (index >= 4) samples.push({key, ms});
            }
            return samples;
        };
        window.probeMouse = async () => {
            const results = [];
            for (let index = 0; index < 36; index++) {
                const start = performance.now();
                const position = await stream.request(GRAPHICS_OPERATIONS.MOUSE, []);
                if (index >= 4) results.push({position, ms: performance.now() - start});
            }
            return results;
        };
        return;
    }
    // The full edit or menu sequence can span many individually bounded
    // input and paint steps on a busy runner.
    const session = createCompiledWasmSession({timeoutMs: 240000});
    window.waits = 0;
    window.keys = [];
    window.menuPolls = 0;
    window.menuWidthBatches = 0;
    window.trackBackdrops = false;
    window.backdrops = [];
    window.startPaintSample = (toolbar = false) => {
        window.menuSample = window.toolbarSample = undefined;
        window.menuStarted = {time: performance.now(), toolbar, batches: window.menuWidthBatches,
            graphics: {}, commands: {}, inkey: {}, fieldsBeforeCapture: {}, fieldsAfterCapture: {}};
    };
    window.chooserReady = false;
    window.chooserPolls = 0;
    let tail = '', listed = false;
    window.childResult = () => frame?.contentWindow.result?.();
    window.childDebug = () => frame?.contentWindow.debugState?.();
    window.stop = async () => {
        pendingDebug = undefined;
        try { await session.dispose(); }
        finally {
            try {
                disconnect?.();
                frame?.contentWindow.dispose?.();
            }
            finally { await stream.dispose(); }
        }
    };
    session.run(await binary('/ide.wasm'), {
        workspace, ...bridge?.editorOptions,
        onStdout(bytes) {
            if (useChooser && !listed) {
                tail += new TextDecoder('latin1').decode(bytes);
                // The list box draws the name followed by CR/LF. The
                // spooled *DIR entry instead pads the name with spaces.
                listed = tail.includes('demo.bbc\\r\\n');
                tail = tail.slice(-'demo.bbc\\r\\n'.length);
            }
            return stream.write(bytes);
        },
        async onGraphics(operation, args, options) {
            const sample = window.menuStarted;
            const start = sample && performance.now();
            const reply = await stream.request(operation, args, options);
            if (sample) {
                const name = graphicsNames.get(operation);
                const item = sample.graphics[name] ??= {count: 0, ms: 0};
                item.count++;
                const elapsed = performance.now() - start;
                item.ms += elapsed;
                if (operation === GRAPHICS_OPERATIONS.INKEY) {
                    const entry = sample.inkey[args[0]] ??= {count: 0, ms: 0};
                    entry.count++;
                    entry.ms += elapsed;
                }
                if (operation === GRAPHICS_OPERATIONS.VDU_FIELD_GET) {
                    const fields = sample.backdrop ? sample.fieldsAfterCapture : sample.fieldsBeforeCapture;
                    const entry = fields[args[0]] ??= {count: 0, ms: 0};
                    entry.count++;
                    entry.ms += elapsed;
                }
                if (operation === GRAPHICS_OPERATIONS.VDU_BACKDROP && args[0] === 0) sample.backdrop = true;
                if (operation === GRAPHICS_OPERATIONS.OS_COMMAND) {
                    const prefix = new TextDecoder().decode(args.subarray(0, 8)).trimStart().toUpperCase();
                    const command = ['FONT', 'REFRESH', 'GSAVE', 'DISPLAY'].find(name =>
                        prefix.startsWith(name)) ?? 'other';
                    const entry = sample.commands[command] ??= {count: 0, ms: 0};
                    entry.count++;
                    entry.ms += elapsed;
                    if (args.length === 7 && prefix === 'REFRESH') {
                        if (sample.backdrop && sample.presentedMs === undefined)
                            sample.presentedMs = performance.now() - sample.time;
                        if (sample.toolbar && sample.commands.DISPLAY) {
                            window.toolbarSample = {ms: performance.now() - sample.time,
                                viewportReads: sample.fieldsBeforeCapture[212]};
                            window.menuStarted = undefined;
                        }
                    }
                }
            }
            if (operation === GRAPHICS_OPERATIONS.WAIT) {
                window.waits++;
                if (pendingDebug && args[0] === 1) {
                    const program = pendingDebug;
                    pendingDebug = undefined;
                    const prepared = bridge.prepareDebugProgram(program);
                    window.initialDebugRange = [prepared.environment.CRISP_BASIC_DEBUG_RANGE_START,
                        prepared.environment.CRISP_BASIC_DEBUG_RANGE_END];
                    launch(program, prepared).catch(error => { window.failure = error.message; });
                }
            }
            if (operation === GRAPHICS_OPERATIONS.WIDTH_BATCH) window.menuWidthBatches++;
            if (window.trackBackdrops && operation === GRAPHICS_OPERATIONS.VDU_BACKDROP)
                window.backdrops.push([args[0], args[1], reply[0]]);
            if (operation === GRAPHICS_OPERATIONS.INKEY && args[0] >= 0) {
                if (args[0] === 4) {
                    window.menuPolls++;
                    if (window.menuStarted && !window.menuStarted.toolbar) {
                        window.menuSample = {ms: performance.now() - window.menuStarted.time,
                            presentedMs: window.menuStarted.presentedMs,
                            batches: window.menuWidthBatches - window.menuStarted.batches, graphics: window.menuStarted.graphics,
                            commands: window.menuStarted.commands, inkey: window.menuStarted.inkey,
                            fieldsBeforeCapture: window.menuStarted.fieldsBeforeCapture,
                            fieldsAfterCapture: window.menuStarted.fieldsAfterCapture};
                        window.menuStarted = undefined;
                    }
                }
                if (args[0] === 5 && listed) {
                    window.chooserReady = true;
                    window.chooserPolls++;
                }
                if (reply[0] >= 0) window.keys.push([reply[0], window.waits]);
            }
            return reply;
        }
    }).then(result => { window.failure = 'Editor exited with status ' + result.exitCode; })
        .catch(error => { window.failure = error.message; });
};
</script>`;
routes.set('/', ['text/html', editor]);
routes.set('/child', ['text/html', child]);

const server = createServer(async (request, response) => {
    const path = new URL(request.url, 'http://127.0.0.1').pathname;
    let entry = routes.get(path);
    if (!entry && /^\/src\/(?:[\w-]+\/)*[\w-]+\.m?js$/.test(path)) {
        const module = join(root, path.slice(1));
        try { entry = ['text/javascript', await readFile(module)]; }
        catch (error) { if (error.code !== 'ENOENT') return response.writeHead(500).end(); }
    }
    response.writeHead(entry ? 200 : 404, {
        'Content-Type': entry?.[0] ?? 'text/plain', 'Cross-Origin-Opener-Policy': 'same-origin',
        'Cross-Origin-Embedder-Policy': 'require-corp', 'Cross-Origin-Resource-Policy': 'same-origin'
    });
    response.end(entry?.[1]);
});
const playwright = process.env.CRISP_BASIC_PLAYWRIGHT;
const {chromium} = await import(playwright && isAbsolute(playwright) ?
    pathToFileURL(playwright).href : playwright || 'playwright');
const executablePath = process.env.CRISP_BASIC_CHROMIUM || process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
const browser = await chromium.launch({headless: true, executablePath,
    args: ['--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
        ...(mode === '--startup-failure' ? ['--disable-webgl'] : []),
        ...(mode === '--source-sound' ? ['--autoplay-policy=no-user-gesture-required'] : [])]});
function program(text) {
    const line = Buffer.from(' "' + text + '"', 'ascii');
    return [...Buffer.concat([Buffer.of(line.length + 5, 10, 0, 0xf1), line,
        Buffer.of(13, 5, 20, 0, 0xe0, 13, 0, 255, 255)])];
}
async function waitForEditorIdle(page) {
    // The full WASM editor can take longer to draw its first frame on a busy runner.
    await page.waitForFunction(() => window.failure || window.waits >= 4, undefined, {timeout: 60000});
    assert.equal(await page.evaluate(() => window.failure), undefined);
}
async function sendEditorKey(page, key, code, idle = true) {
    const start = await page.evaluate(() => window.keys.length);
    await page.keyboard.press(key, {delay: 100});
    await page.waitForFunction(({start, code, idle}) => {
        const seen = window.keys.slice(start).find(([value]) => value === code);
        return window.failure || seen && (!idle || window.waits >= seen[1] + 4);
    }, {start, code, idle}, {timeout: 30000});
    assert.equal(await page.evaluate(() => window.failure), undefined);
}

async function typeChooserFilename(page, name) {
    for (const char of name) {
        await sendEditorKey(page, char === '.' ? 'Period' : char, char.charCodeAt(0), false);
        // Let the chooser process this character and update the field.
        const polls = await page.evaluate(() => window.chooserPolls);
        await page.waitForFunction(previous => window.failure || window.chooserPolls >= previous + 2,
            polls, {timeout: 30000});
        assert.equal(await page.evaluate(() => window.failure), undefined);
    }
}

async function replay(seed, key, keyCode, expected, useChooser = false) {
    const page = await browser.newPage({viewport: {width: 1100, height: 840}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('response', response => {
        if (response.status() >= 400) errors.push(`HTTP ${response.status()} for ${response.url()}`);
    });
    try {
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => typeof window.start === 'function', undefined, {timeout: 10000});
        await page.evaluate(options => window.start(options), {saved: seed, useChooser});
        const ready = async predicate => {
            await page.waitForFunction(predicate, undefined, {timeout: 30000});
            assert.equal(await page.evaluate(() => window.failure), undefined);
        };
        await waitForEditorIdle(page);
        await page.locator('#canvas').focus();
        const input = (key, code, idle) => sendEditorKey(page, key, code, idle);
        if (useChooser) {
            await input('Control+l', 12, false);
            await ready(() => window.failure || window.chooserReady);
            await typeChooserFilename(page, 'demo.bbc');
            await input('Enter', 13);
        }
        // SDLIDE drains the keyboard queue after cursor movement. Wait for
        // actual idle passes after each key before submitting the next input.
        await input('End', 131);
        await input('ArrowLeft', 136);
        await input(key, keyCode);
        await input('Control+s', 19);
        await input('F9', 153, false);
        await ready(() => window.failure || window.childResult());
        const {saved, child} = await page.evaluate(() => ({saved: window.saved, child: window.childResult()}));
        assert.deepEqual(saved, program(expected), 'saved tokenized bytes passed to the Run host');
        assert.deepEqual(child, {exitCode: 0, output: expected + '\r\n'});
        assert.deepEqual(errors, [], 'no browser page errors');
        return saved;
    } catch (error) {
        if (errors.length) throw new Error(errors.join('\n'), {cause: error});
        throw error;
    } finally {
        try { await page.evaluate(() => window.stop?.()); }
        finally { await page.close(); }
    }
}
function debugProgram(runToCursor) {
    const print = text => [0xf1, ...Buffer.from(' "' + text + '"')];
    const initial = [
        ...Buffer.from('A%=7:count%=42:wide%%=9007199254740992:wide%%+=1:speed#=3.25:label$="alpha"+'),
        0xbd, ...Buffer.from('1+"<tag>":'),
        0xde, ...Buffer.from(' samples%(2):'),
        0xde, ...Buffer.from(' record{value%}:'),
        ...print('before')
    ];
    const lines = [
        [10, initial], [20, [0xf2, ...Buffer.from('sub')]],
        [30, print('after')], [40, [0xfc, 0x88]], [50, print('unreached')], [60, [0xe0]],
        [100, [0xdd, 0xf2, ...Buffer.from('sub')]],
        [110, [...Buffer.from('count%=43:'), ...print('nested')]], [120, [0xe1]]
    ];
    return [...lines.filter(([, body]) => !runToCursor || body[0] !== 0xfc)
        .flatMap(([number, body]) => [body.length + 4, number, 0, ...body, 13]), 0, 255, 255];
}

async function selectRunMenu(page, mnemonic) {
    const {x, y} = await page.locator('#canvas').boundingBox();
    const polls = await page.evaluate(() => window.menuPolls);
    await page.mouse.click(x + 253, y + 14, {delay: 260});
    await page.waitForFunction(previous => window.failure || window.menuPolls > previous, polls,
        {timeout: 30000});
    // Select the menu item once SDLIDE has drawn it and begun polling.
    await page.keyboard.press(mnemonic, {delay: 140});
}

async function replayDebugger({
    runToCursor = false, stopBeforeConnect = false, escapeWhilePaused = false, stopInBackground = false
} = {}) {
    const page = await browser.newPage({viewport: {width: 1340, height: 840}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => typeof window.start === 'function', undefined, {timeout: 10000});
        await page.evaluate(options => window.start(options),
            {saved: debugProgram(runToCursor), debug: true, stopBeforeConnect});
        const canvas = page.locator('#canvas');
        const ready = async predicate => {
            await page.waitForFunction(predicate, undefined, {timeout: 30000});
            assert.equal(await page.evaluate(() => window.failure), undefined);
        };
        async function paused(output, previous = -1) {
            try {
                await page.waitForFunction(previous => {
                    const child = window.childDebug();
                    return window.failure || window.childResult() || child?.state === 2 && child.position > previous;
                }, previous, {timeout: 30000});
            } catch (cause) {
                const state = await page.evaluate(() => ({failure: window.failure, child: window.childDebug(),
                    result: window.childResult(), menuPolls: window.menuPolls}));
                throw new Error('Debugger did not pause. ' + JSON.stringify(state), {cause});
            }
            const state = await page.evaluate(() => ({failure: window.failure, child: window.childDebug(),
                result: window.childResult()}));
            assert.equal(state.failure, undefined);
            assert.equal(state.result, null, 'debug child should still be paused');
            assert.equal(state.child.output, output);
            // Wait for SDLIDE's timer to read the child's new status.
            const waits = await page.evaluate(() => window.waits);
            await page.waitForFunction(previous => window.failure || window.waits > previous + 4, waits,
                {timeout: 30000});
            return page.evaluate(() => window.childDebug().position);
        }
        async function variables(expected) {
            try {
                await page.waitForFunction(expected => {
                    const rows = new Map(Array.from(document.querySelectorAll('#variable-table tbody tr'),
                        row => [row.cells[0].textContent, row.cells[1].textContent]));
                    return Object.entries(expected).every(([name, value]) => rows.get(name) === value);
                }, expected, {timeout: 10000});
            } catch (cause) {
                const seen = await page.locator('#variable-table tbody').innerText();
                throw new Error('Inspector values did not match. Rows shown:\n' + seen, {cause});
            }
        }
        await waitForEditorIdle(page);
        await canvas.focus();
        if (runToCursor) {
            for (let i = 0; i < 2; i++) {
                const start = await page.evaluate(() => window.keys.length);
                await page.keyboard.press('ArrowDown', {delay: 120});
                await page.waitForFunction(start => {
                    const seen = window.keys.slice(start).find(([key]) => key === 138);
                    return window.failure || seen && window.waits > seen[1] + 4;
                }, start, {timeout: 30000});
            }
            await page.keyboard.press('F6', {delay: 120});
            const position = await paused('before\r\nnested\r\n');
            const [start, end] = await page.evaluate(() => window.initialDebugRange);
            assert.ok(start !== undefined && +start <= position && position < +end);
            await variables({'count%': '43'});
            await page.keyboard.press('F8', {delay: 120});
            await ready(() => window.failure || window.childResult());
            assert.deepEqual(await page.evaluate(() => window.childResult()),
                {exitCode: 0, output: 'before\r\nnested\r\nafter\r\nunreached\r\n'});
            assert.deepEqual(errors, [], 'no browser page errors');
            return position;
        }
        const start = await page.evaluate(() => window.keys.length);
        await page.keyboard.press('Control+b', {delay: 140});
        await page.waitForFunction(start => {
            const seen = window.keys.slice(start).find(([key]) => key === 2);
            return window.failure || seen && window.waits > seen[1] + 4;
        }, start, {timeout: 30000});
        await selectRunMenu(page, 'd');
        const entry = await paused('before\r\n');
        if (stopInBackground) {
            const posted = await page.evaluate(() => {
                const child = document.querySelector('iframe').contentWindow;
                return {background: child.pushLifecycleEvent(4), key: child.writeKey(65)};
            });
            assert.ok(posted.background >= 0);
            assert.equal(posted.key, 1);
            // The key wakes the paused interpreter after SDL marks it backgrounded.
            await page.waitForTimeout(300);
            assert.equal(await page.evaluate(() => window.childDebug().state), 2);
            await selectRunMenu(page, 's');
            await ready(() => window.failure || window.childDebug()?.state === 3);
            assert.equal(await page.evaluate(() => window.childResult()), null);
            assert.ok(await page.evaluate(() => document.querySelector('iframe').contentWindow.pushLifecycleEvent(5)) >= 0);
            await ready(() => window.failure || window.childResult());
            const result = await page.evaluate(() => window.childResult());
            assert.deepEqual(result, {exitCode: 0, output: 'before\r\n'});
            assert.deepEqual(errors, [], 'no browser page errors');
            return {entry, finishedInBackground: true, ...result};
        }
        if (escapeWhilePaused) {
            await page.frameLocator('iframe').locator('#canvas').focus();
            await page.keyboard.press('Escape');
            await ready(() => window.failure || window.childResult());
            const result = await page.evaluate(() => window.childResult());
            assert.equal(result.exitCode, 17);
            assert.match(result.output, /^before\r\n.*Escape/s);
            assert.deepEqual(errors, [], 'no browser page errors');
            return {entry, ...result};
        }
        if (stopBeforeConnect) {
            await ready(() => window.failure || window.finishDebugLaunch);
            await page.evaluate(() => window.finishDebugLaunch());
            await ready(() => window.failure || window.childResult());
            const result = await page.evaluate(() => window.childResult());
            assert.deepEqual(result, {exitCode: 0, output: 'before\r\n'});
            assert.deepEqual(errors, [], 'no browser page errors');
            return {entry, ...result};
        }
        await variables({'A%': '7', 'count%': '42', 'wide%%': '9007199254740993', 'speed#': '3.25',
            'label$': '"alpha\\x01<tag>"', 'samples%()': '<array>', 'record{}': '<structure>'});
        await page.keyboard.press('F5', {delay: 120});
        const over = await paused('before\r\nnested\r\n', entry);
        await variables({'count%': '43'});
        await page.keyboard.press('F7', {delay: 120});
        const into = await paused('before\r\nnested\r\nafter\r\n', over);
        await page.keyboard.press('F8', {delay: 120});
        const resumed = await paused('before\r\nnested\r\nafter\r\n', into);
        await selectRunMenu(page, 's');
        await ready(() => window.failure || window.childResult());
        assert.deepEqual(await page.evaluate(() => window.childResult()),
            {exitCode: 0, output: 'before\r\nnested\r\nafter\r\n'});
        await page.locator('#variable-table').waitFor({state: 'hidden'});
        assert.deepEqual(errors, [], 'no browser page errors');
        return [entry, over, into, resumed];
    } finally {
        try { await page.evaluate(() => window.stop?.()); }
        finally { await page.close(); }
    }
}
async function replayProfiler() {
    const page = await browser.newPage({viewport: {width: 1340, height: 840}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const tokenized = lines => [
        ...lines.flatMap(([number, body]) => [body.length + 4, number, 0, ...body, 13]), 0, 255, 255
    ];
    const saved = tokenized([
        [10, [0xe3, ...Buffer.from(' I%=1 '), 0xb8, ...Buffer.from(' 3')]],
        [20, [0x0b, ...Buffer.from(' 4')]],
        [30, [0xed, ...Buffer.from(' I%')]],
        [40, [0xf1, ...Buffer.from(' "profile complete"')]],
        [50, [0xd7, ...Buffer.from(' "/workspace/tail.bbc"')]]
    ]);
    const tailProgram = tokenized([
        [10, [0x0b, ...Buffer.from(' 8')]],
        [20, [0xf1, ...Buffer.from(' "chained"')]],
        [30, [0xe0]]
    ]);
    try {
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => typeof window.start === 'function', undefined, {timeout: 10000});
        await page.evaluate(({saved, tailProgram}) => window.start({saved, tailProgram, profile: true}),
            {saved, tailProgram});
        await waitForEditorIdle(page);
        await selectRunMenu(page, 'f');
        try {
            await page.waitForFunction(() => window.failure || window.profile && window.childResult(),
                undefined, {timeout: 30000});
        } catch (cause) {
            const status = await page.evaluate(() => ({failure: window.failure, profile: window.profile,
                child: window.childDebug(), result: window.childResult()}));
            throw new Error('Profiler did not complete. ' + JSON.stringify({status, errors}), {cause});
        }
        assert.equal(await page.evaluate(() => window.failure), undefined);
        assert.deepEqual(await page.evaluate(() => window.childResult()),
            {exitCode: 0, output: 'profile complete\r\nchained\r\n'});
        const report = await page.evaluate(() => window.profile);
        assert.equal(report.limited, false);
        const wait = report.lines.find(line => line.line === 20);
        assert.equal(wait?.statements, 3, JSON.stringify(report));
        assert.ok(wait.elapsedMs >= 90, JSON.stringify(report));
        assert.equal(report.lines.find(line => line.line === 10)?.statements, 1, JSON.stringify(report));
        assert.ok(report.unattributedMs >= 65, JSON.stringify(report));
        await page.locator('#profile-table').waitFor({state: 'visible'});
        const expectedOrder = [...report.lines].sort((a, b) => b.elapsedMs - a.elapsedMs)
            .map(({line}) => String(line));
        assert.deepEqual(await page.locator('#profile-table tbody tr td:first-child').allTextContents(), expectedOrder);
        assert.deepEqual(errors, [], 'no browser page errors');
        return report;
    } finally {
        try { await page.evaluate(() => window.stop?.()); }
        finally { await page.close(); }
    }
}

async function replayDisplayCLI() {
    const page = await browser.newPage({viewport: {width: 1100, height: 840}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => typeof window.start === 'function', undefined, {timeout: 10000});
        await page.evaluate(saved => window.start({saved, probe: true}), program('SDLIDE RUN OK'));
        async function command(text, expected = 0) {
            const result = await page.evaluate(text => window.displayCLI(text), text);
            assert.equal(result.status, expected, text);
            return result.ms;
        }
        const write = bytes => page.evaluate(bytes => window.displayWrite(bytes), bytes);
        const tint = () => page.evaluate(() => window.displayTint(40, 40));
        const pixels = async () => sha256(await page.locator('#canvas').screenshot());
        // Hide the caret and set the background to black before sampling.
        await write([22, 8, 23, 1, 0, 0, 0, 0, 0, 0, 0, 0, 18, 0, 128, 16]);
        await command('REFRESH');
        const black = await pixels();
        await command('REFRESH OFF');
        await write([18, 0, 129, 16]);
        assert.notEqual((await tint())[0], 0);
        assert.equal(await pixels(), black, 'REFRESH OFF leaves presented pixels unchanged');
        await command('REFRESH');
        const changed = await pixels();
        assert.notEqual(changed, black, 'bare REFRESH presents before it returns');
        await write([18, 0, 128, 16]);
        assert.equal((await tint())[0], 0);
        assert.equal(await pixels(), changed, 'bare REFRESH preserves automatic refresh being off');
        await command('REFRESH ON');
        await page.waitForFunction(previous => window.displayTint(40, 40).then(([value]) => value === previous),
            0, {timeout: 10000});
        // Allow the compositor to present the automatic refresh.
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        assert.equal(await pixels(), black, 'REFRESH ON presents pending drawing');

        const font = name => 'FONT "/lib/' + name + '",12';
        await command(font('DejaVuSans'));
        const sans = (await page.evaluate(() => window.displayWidth('iiii')))[0];
        await command(font('DejaVuSansMono'));
        const mono = (await page.evaluate(() => window.displayWidth('iiii')))[0];
        assert.ok(sans > 0 && mono > sans, JSON.stringify({sans, mono}));
        const inherited = await page.evaluate(async () => {
            const values = [];
            for (const cellHeight of [16, 24]) {
                const drawing = window.displayWrite([23, 22, 128, 2, 0, 2, 8, cellHeight, 16, 0, 5]);
                const {status} = await window.displayCLI('FONT "/lib/DejaVuSans"');
                await drawing;
                const [height] = await window.displayHeight();
                values.push({status, height});
            }
            return values;
        });
        assert.ok(inherited.every(({status, height}) => status === 0 && height > 0), JSON.stringify(inherited));
        assert.ok(inherited[1].height > inherited[0].height, JSON.stringify(inherited));
        await command(font('not-a-staged-font'), 246);
        const samples = {font: [], refreshOff: [], refreshOn: [], explicitRefresh: []};
        for (let index = 0; index < 24; index++) {
            samples.font.push(await command(font(index % 2 ? 'DejaVuSans' : 'DejaVuSansMono')));
            samples.refreshOff.push(await command('REFRESH OFF'));
            samples.explicitRefresh.push(await command('REFRESH'));
            samples.refreshOn.push(await command('REFRESH ON'));
        }
        const timings = Object.fromEntries(Object.entries(samples).map(([name, values]) => {
            const sorted = values.slice(4).sort((a, b) => a - b);
            const middle = sorted.length / 2;
            return [name, {samples: sorted.length, medianMs: (sorted[middle - 1] + sorted[middle]) / 2}];
        }));
        assert.deepEqual(errors, [], 'no browser page errors');
        return {widths: {sans, mono}, inherited, timings, pixels: {black, changed}};
    } finally {
        try { await page.evaluate(() => window.stop?.()); }
        finally { await page.close(); }
    }
}

async function replayInkey() {
    const page = await browser.newPage({viewport: {width: 1100, height: 840}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => typeof window.start === 'function', undefined, {timeout: 10000});
        await page.evaluate(saved => window.start({saved, probe: true}), program('SDLIDE RUN OK'));
        const idle = await page.evaluate(() => window.probeIdleInkey());
        const {rows, frameGaps} = await page.evaluate(async () => {
            const frameGaps = [];
            let previous, handle;
            function frame(time) {
                if (previous !== undefined) frameGaps.push(time - previous);
                previous = time;
                handle = requestAnimationFrame(frame);
            }
            await new Promise(resolve => requestAnimationFrame(time => { frame(time); resolve(); }));
            try { return {rows: await window.probeInkey(), frameGaps}; }
            finally { cancelAnimationFrame(handle); }
        });
        assert.ok([...idle, ...rows].every(({key}) => key === -1), 'no key was queued during the probe');
        assert.deepEqual(errors, [], 'no browser page errors');
        function summarize(samples) {
            const times = samples.map(({ms}) => ms).sort((a, b) => a - b);
            const middle = times.length / 2;
            return {samples: times.length, medianMs: (times[middle - 1] + times[middle]) / 2,
                p90Ms: times[Math.ceil(times.length * 0.9) - 1]};
        }
        assert.ok(frameGaps.length > 0, 'browser ran animation callbacks during the VDU probe');
        frameGaps.sort((a, b) => a - b);
        return {...summarize(rows), idle: summarize(idle),
            animationFrames: {samples: frameGaps.length, p90GapMs: frameGaps[Math.ceil(frameGaps.length * 0.9) - 1],
                maxGapMs: frameGaps.at(-1)}};
    } finally {
        try { await page.evaluate(() => window.stop?.()); }
        finally { await page.close(); }
    }
}

async function replayBurst(plotsPerSample) {
    const page = await browser.newPage({viewport: {width: 1100, height: 840}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => typeof window.start === 'function', undefined, {timeout: 10000});
        await page.evaluate(saved => window.start({saved, probe: true, burstProbe: true}), program('SDLIDE RUN OK'));
        const {samples, stagingCalls, blockedWrites, waitsArmed, spaceAlreadyAvailable, immediateRetries} =
            await page.evaluate(plots => window.probeBurst(plots), plotsPerSample);
        if (plotsPerSample * 6 > 65536) assert.ok(blockedWrites > 0, 'large burst encounters a full ring');
        assert.deepEqual(samples.map(({rgb}) => rgb), Array.from({length: 8}, (_, index) =>
            index % 2 ? 0x412B15 : 0x563412), 'readback sees the last point in each burst');
        assert.deepEqual(errors, [], 'no browser page errors');
        const times = samples.map(({ms}) => ms).sort((a, b) => a - b);
        const middle = times.length / 2;
        return {samples: times.length, plotsPerSample, stagingCalls, blockedWrites, waitsArmed,
            spaceAlreadyAvailable, immediateRetries,
            medianMs: (times[middle - 1] + times[middle]) / 2,
            p90Ms: times[Math.ceil(times.length * 0.9) - 1]};
    } finally {
        try { await page.evaluate(() => window.stop?.()); }
        finally { await page.close(); }
    }
}

async function replayLifecycle() {
    const page = await browser.newPage({viewport: {width: 1100, height: 840}});
    try {
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => typeof window.start === 'function', undefined, {timeout: 10000});
        await page.evaluate(saved => window.start({saved, probe: true, lifecycleProbe: true}), program('SDLIDE RUN OK'));
        const result = await page.evaluate(() => window.probeLifecycle());
        assert.equal(result.idle.state, 'open');
        assert.equal(result.exitCode, 0);
        assert.equal(result.finalState, 'completed');
        if (result.notificationsAfterClose !== undefined) assert.equal(result.notificationsAfterClose, 0);
        return result;
    } finally {
        try { await page.evaluate(() => window.stop?.()); }
        finally { await page.close(); }
    }
}

async function replayIdleEscape() {
    const page = await browser.newPage({viewport: {width: 1100, height: 840}});
    try {
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => typeof window.start === 'function', undefined, {timeout: 10000});
        await page.evaluate(saved => window.start({saved, probe: true}), program('SDLIDE RUN OK'));
        const canvas = page.locator('#canvas');
        await canvas.focus();
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => window.streamFailure, undefined, {timeout: 10000});
        const result = await page.evaluate(() => window.streamFailure);
        assert.deepEqual(result, {code: 'escape', state: 'failed'});
        return result;
    } finally {
        try { await page.evaluate(() => window.stop?.()); }
        finally { await page.close(); }
    }
}

async function replayInputWait(run, options = {}) {
    const page = await browser.newPage({viewport: {width: 1100, height: 840}});
    try {
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => typeof window.start === 'function', undefined, {timeout: 10000});
        await page.evaluate(({saved, options}) => window.start({saved, probe: true, requestProbe: true, ...options}),
            {saved: program('SDLIDE RUN OK'), options});
        await page.locator('#canvas').focus();
        async function request(operation, args, input) {
            await page.evaluate(value => window.beginGraphicsRequest(value), {operation, args});
            await page.waitForFunction(() => window.requestSubmitted, undefined, {timeout: 10000});
            if (input) {
                assert.equal(await page.evaluate(() => window.requestResult), null, 'the request is pending before input');
                await page.keyboard.press(input);
            }
            await page.waitForFunction(() => window.requestResult, undefined, {timeout: 10000});
            return page.evaluate(() => window.requestResult);
        }
        return await run(request, page);
    } finally {
        try { await page.evaluate(() => window.stop?.()); }
        finally { await page.close(); }
    }
}

async function replayKeyWait() {
    return replayInputWait(async request => {
        const get = await request('GET', [], 'x');
        const timed = await request('INKEY', [300], 'y');
        const timeout = await request('INKEY', [20]);
        const escape = await request('GET', [], 'Escape');
        assert.deepEqual(get.values, [120]);
        assert.deepEqual(timed.values, [121]);
        assert.deepEqual(timeout.values, [-1]);
        assert.ok(timeout.ms >= 190, 'INKEY observes its 200 ms deadline');
        assert.deepEqual(escape, {code: 'escape'});
        return {get, timed, timeout, escape};
    });
}

async function replayWait() {
    return replayInputWait(async request => {
        const zero = await request('WAIT', [0]);
        const negative = await request('WAIT', [-1]);
        const timed = await request('WAIT', [35], 'z');
        const queued = await request('INKEY', [0]);
        const escape = await request('WAIT', [300], 'Escape');
        assert.deepEqual(zero.values, []);
        assert.deepEqual(negative.values, []);
        assert.deepEqual(timed.values, []);
        assert.ok(timed.ms >= 340, 'ordinary input leaves the 350 ms WAIT deadline in effect');
        assert.deepEqual(queued.values, [122]);
        assert.deepEqual(escape, {code: 'escape'});
        return {zero, negative, timed, queued, escape};
    });
}

async function replaySourceWait(keyReads = false) {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const ascii = text => [...Buffer.from(text, 'ascii')];
    const lines = [
        [10, [0x0b, ...ascii(' -1')]],
        [20, [0x0b, ...ascii(' 0')]],
        [30, [0xf1, ...ascii(' "waiting"')]],
        [40, [...ascii('T%='), 0x91]],
        [50, [0x0b, ...ascii(' 200')]],
        [60, [0xf1, ...ascii(' ;'), 0x91, ...ascii('-T%')]],
        [70, [0xf1, ...ascii(' ;'), 0xa6, ...ascii('(0)')]]
    ];
    lines.push(...(keyReads ? [
        [80, [0xf1, ...ascii(' "get"')]],
        [90, [0xf1, ...ascii(' ;'), 0xa5]],
        [100, [0xf1, ...ascii(' "inkey"')]],
        [110, [0xf1, ...ascii(' ;'), 0xa6, ...ascii('(200)')]],
        [120, [...ascii('T%='), 0x91]],
        [130, [0xf1, ...ascii(' ;'), 0xa6, ...ascii('(20)')]],
        [140, [0xf1, ...ascii(' ;'), 0x91, ...ascii('-T%')]],
        [150, [0xf1, ...ascii(' "interrupt"')]],
        [160, [0xf1, ...ascii(' ;'), 0xa5]],
        [170, [0xe0]]
    ] : [
        [80, [0xf1, ...ascii(' "interrupt"')]],
        [90, [0x0b, ...ascii(' 1000')]],
        [100, [0xf1, ...ascii(' "unreached"')]],
        [110, [0xe0]]
    ]));
    const program = lines.flatMap(([number, body]) => [body.length + 4, number, 0, ...body, 13]);
    program.push(0, 255, 255);
    try {
        await page.goto('http://127.0.0.1:' + server.address().port + '/child');
        await page.evaluate(async program => {
            await window.runBasic({path: '/workspace/demo.bbc', program: Uint8Array.from(program), workspace: {}}, {});
        }, program);
        const inputs = keyReads ? [['waiting', 122], ['get', 120], ['inkey', 121]] : [['waiting', 122]];
        for (const [marker, key] of inputs) {
            await page.waitForFunction(marker => window.debugState()?.output.includes(marker + '\r\n'),
                marker, {timeout: 10000});
            if (marker === 'get') await page.waitForTimeout(100);
            assert.equal(await page.evaluate(key => window.writeKey(key), key), 1);
        }
        await page.waitForFunction(() => window.debugState()?.output.includes('interrupt\r\n'),
            undefined, {timeout: 10000});
        await page.locator('#canvas').focus();
        await page.keyboard.press('Escape');
        await page.waitForFunction(() => window.result(), undefined, {timeout: 5000});
        const {exitCode, output} = await page.evaluate(() => window.result());
        const [, elapsed, key, , get, , inkey, timeout, timeoutElapsed] = output.split('\r\n');
        assert.ok(/^\s*\d+$/.test(elapsed) && Number(elapsed) >= 199, 'WAIT observes its 200 centisecond deadline');
        assert.equal(Number(key), 122);
        assert.equal(exitCode, 17);
        assert.deepEqual(errors, [], 'no browser page errors');
        const evidence = {elapsedCentiseconds: Number(elapsed), key: Number(key), exitCode, output};
        if (keyReads) {
            assert.deepEqual([get, inkey, timeout].map(Number), [120, 121, -1]);
            assert.ok(/^\s*\d+$/.test(timeoutElapsed) && Number(timeoutElapsed) >= 19, 'INKEY observes its deadline');
            assert.match(output, /Escape at line 160/);
            return {...evidence, timeoutCentiseconds: Number(timeoutElapsed)};
        }
        assert.match(output, /Escape at line 90/);
        return evidence;
    } finally {
        try { await page.evaluate(() => window.dispose?.()); }
        finally { await page.close(); }
    }
}

async function replaySourceSound() {
    const ascii = text => [...Buffer.from(text, 'ascii')];
    async function exercise(duration, interruption) {
        const page = await browser.newPage();
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        const sound = [0xd4, ...ascii(' 1,0,100,' + duration)];
        const lines = [
            [10, [...ascii('T%='), 0x91]],
            ...[20, 30, 40, 50].map(number => [number, sound]),
            [60, [0xf1, ...ascii(' "waiting"')]],
            ...[70, 80, 90, 100].map(number => [number, sound]),
            [110, [0xf1, ...ascii(' ;'), 0x91, ...ascii('-T%')]],
            [120, [0xe0]]
        ];
        const program = lines.flatMap(([number, body]) => [body.length + 4, number, 0, ...body, 13]);
        program.push(0, 255, 255);
        try {
            await page.goto('http://127.0.0.1:' + server.address().port + '/child');
            await page.evaluate(async ({program, debugging}) => {
                const environment = debugging ? {CRISP_BASIC_DEBUG: '1'} : {};
                await window.runBasic({path: '/workspace/demo.bbc', program: Uint8Array.from(program), workspace: {}}, environment);
            }, {program, debugging: interruption === 'stop'});
            await page.waitForFunction(() => window.debugState()?.output.includes('waiting\r\n'), undefined,
                {timeout: 10000});
            if (interruption) {
                await page.waitForTimeout(200);
                assert.equal(await page.evaluate(() => window.result()), null);
            }
            if (interruption === 'escape') {
                await page.locator('#canvas').focus();
                await page.keyboard.press('Escape');
            }
            if (interruption === 'stop') assert.equal(await page.evaluate(() => window.stopDebugRun()), 1);
            await page.waitForFunction(() => window.result(), undefined, {timeout: 10000});
            const result = await page.evaluate(() => window.result());
            assert.deepEqual(errors, [], 'no browser page errors');
            if (interruption === 'escape') {
                assert.equal(result.exitCode, 17);
                assert.match(result.output, /^waiting\r\n.*Escape at line 70/s);
                return result;
            }
            if (interruption === 'stop') {
                assert.deepEqual(result, {exitCode: 0, output: 'waiting\r\n'});
                return result;
            }
            assert.equal(result.exitCode, 0);
            const [, elapsed] = result.output.split('\r\n');
            assert.ok(/^\s*\d+$/.test(elapsed) && Number(elapsed) >= 10, 'playback had to free queue entries');
            return {...result, elapsedCentiseconds: Number(elapsed)};
        } finally {
            try { await page.evaluate(() => window.dispose?.()); }
            finally { await page.close(); }
        }
    }
    return {drained: await exercise(6), escaped: await exercise(255, 'escape'), stopped: await exercise(255, 'stop')};
}

async function replayForeground() {
    return replayInputWait(async (_request, page) => {
        async function beginBackgroundRead() {
            const posted = await page.evaluate(() => {
                const result = window.pushLifecycleEvent(4);
                window.beginGraphicsRequest({operation: 'TINT', args: [40, 40]});
                return result;
            });
            assert.ok(posted >= 0);
            await page.waitForFunction(() => window.requestSubmitted, undefined, {timeout: 10000});
            await page.waitForTimeout(100);
            assert.equal(await page.evaluate(() => window.requestResult), null);
        }
        await beginBackgroundRead();
        assert.ok(await page.evaluate(() => window.pushLifecycleEvent(5)) >= 0);
        await page.waitForFunction(() => window.requestResult, undefined, {timeout: 10000});
        const resumed = await page.evaluate(() => window.requestResult);
        assert.equal(typeof resumed.values?.[0], 'number');
        const {status} = await page.evaluate(() => window.displayCLI('REFRESH'));
        assert.equal(status, 0);
        await beginBackgroundRead();
        await page.evaluate(() => window.stop());
        await page.waitForFunction(() => window.requestResult, undefined, {timeout: 10000});
        const shutdown = await page.evaluate(() => window.requestResult);
        assert.deepEqual(shutdown, {code: 'cancelled'});
        return {resumed, shutdown};
    });
}

async function replayWriteWait() {
    return replayInputWait(async (_request, page) => {
        const size = 96 * 1024;
        const startBlockedWrite = async () => {
            const posted = await page.evaluate(length => {
                const result = window.pushLifecycleEvent(4);
                window.beginBlockedWrite(length);
                return result;
            }, size);
            assert.ok(posted >= 0);
            await page.waitForFunction(() => window.writeBackpressure().waitsArmed > 0, undefined, {timeout: 10000});
        };
        await startBlockedWrite();
        await page.waitForTimeout(300);
        const paused = await page.evaluate(() => window.writeBackpressure());
        assert.ok(paused.bytes >= 65536 && paused.bytes < size);
        assert.equal(paused.queued, size);
        assert.equal(await page.evaluate(() => window.writeResult), null);
        assert.ok(await page.evaluate(() => window.pushLifecycleEvent(5)) >= 0);
        await page.waitForFunction(() => window.writeResult, undefined, {timeout: 10000});
        const resumed = await page.evaluate(() => window.writeResult);
        assert.deepEqual(resumed, {bytes: size});
        await startBlockedWrite();
        await page.evaluate(() => window.stop());
        await page.waitForFunction(() => window.writeResult, undefined, {timeout: 10000});
        const shutdown = await page.evaluate(() => window.writeResult);
        assert.deepEqual(shutdown, {code: 'cancelled'});
        assert.equal(await page.evaluate(() => window.writeBackpressure().queued), 0);
        return {paused, resumed, shutdown};
    }, {burstProbe: true});
}

async function replayReadback() {
    const page = await browser.newPage({viewport: {width: 1100, height: 840}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => typeof window.start === 'function', undefined, {timeout: 10000});
        await page.evaluate(saved => window.start({saved, probe: true}), program('SDLIDE RUN OK'));
        const {idle, ordered, outside} = await page.evaluate(() => window.probeReadback());
        const values = ordered.map(({character, rgb, colour}) => [character, rgb, colour]);
        assert.deepEqual(values, [[65, 0x563412, 1], [0xA3C2, 0x412B15, 2]], 'reads observe queued VDU changes');
        assert.ok(idle.every(({character, rgb, colour}) => character === 65 && rgb === 0x563412 && colour === 1));
        assert.deepEqual(outside, [[-1], [-1], [-1]]);
        assert.deepEqual(errors, [], 'no browser page errors');
        const times = idle.map(({ms}) => ms).sort((a, b) => a - b);
        const middle = times.length / 2;
        return {values, samples: times.length, medianMs: (times[middle - 1] + times[middle]) / 2,
            p90Ms: times[Math.ceil(times.length * 0.9) - 1]};
    } finally {
        try { await page.evaluate(() => window.stop?.()); }
        finally { await page.close(); }
    }
}

async function replayCaret() {
    const page = await browser.newPage({viewport: {width: 1100, height: 840}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => typeof window.start === 'function', undefined, {timeout: 10000});
        await page.evaluate(saved => window.start({saved, probe: true}), program('SDLIDE RUN OK'));
        const {idle, ordered} = await page.evaluate(() => window.probeCaret());
        const positions = ordered.map(({column, row}) => [column, row]);
        assert.deepEqual(positions, [[6, 4], [2, 9]], 'caret reads observe earlier VDU bytes');
        assert.ok(idle.every(({column, row}) => column === 6 && row === 4));
        assert.deepEqual(errors, [], 'no browser page errors');
        const times = idle.map(({ms}) => ms).sort((a, b) => a - b);
        const middle = times.length / 2;
        return {positions, samples: times.length, medianMs: (times[middle - 1] + times[middle]) / 2,
            p90Ms: times[Math.ceil(times.length * 0.9) - 1]};
    } finally {
        try { await page.evaluate(() => window.stop?.()); }
        finally { await page.close(); }
    }
}

async function replayMouse() {
    const page = await browser.newPage({viewport: {width: 1100, height: 840}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => typeof window.start === 'function', undefined, {timeout: 10000});
        await page.evaluate(saved => window.start({saved, probe: true}), program('SDLIDE RUN OK'));
        const {x, y} = await page.locator('#canvas').boundingBox();
        await page.mouse.move(x + 80, y + 100);
        const first = await page.evaluate(() => window.probeMouse());
        await page.mouse.move(x + 118, y + 140);
        const second = await page.evaluate(() => window.probeMouse());
        const assertStationary = rows => {
            assert.equal(rows[0].position[2], 0);
            for (const row of rows) assert.deepEqual(row.position, rows[0].position);
        };
        assertStationary(first);
        assertStationary(second);
        assert.ok(second[0].position[0] > first[0].position[0]);
        assert.ok(second[0].position[1] < first[0].position[1]);
        const times = [...first, ...second].map(({ms}) => ms).sort((a, b) => a - b);
        assert.deepEqual(errors, [], 'no browser page errors');
        const middle = times.length / 2;
        return {samples: times.length, medianMs: (times[middle - 1] + times[middle]) / 2,
            p90Ms: times[Math.ceil(times.length * 0.9) - 1], points: [first[0].position, second[0].position]};
    } finally {
        try { await page.evaluate(() => window.stop?.()); }
        finally { await page.close(); }
    }
}

async function replayStartupFailure() {
    const page = await browser.newPage();
    const dialogs = [];
    page.on('dialog', async dialog => {
        dialogs.push(dialog.message());
        await dialog.dismiss();
    });
    try {
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => typeof window.start === 'function', undefined, {timeout: 10000});
        const failure = await page.evaluate(async saved => {
            try { await window.start({saved, probe: true}); }
            catch (error) { return {code: error.code, message: error.message}; }
            await window.stop();
        }, program('SDLIDE RUN OK'));
        assert.deepEqual(dialogs, [], 'startup failure does not show a modal dialog');
        assert.equal(failure?.code, 'startup-failed');
        assert.match(failure.message, /render driver|WebGL/i);
        return failure;
    } finally { await page.close(); }
}

async function replayToolbar() {
    const page = await browser.newPage({viewport: {width: 1100, height: 840}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => typeof window.start === 'function', undefined, {timeout: 10000});
        await page.evaluate(saved => window.start({saved, useChooser: true}), program('SDLIDE RUN OK'));
        await waitForEditorIdle(page);
        const canvas = page.locator('#canvas');
        await canvas.focus();
        const {x, y} = await canvas.boundingBox();
        const clip = {x, y, width: 900, height: 64};
        const samples = [];
        for (const [dx, dy] of [[15, 14], [330, 170], [253, 14], [330, 170], [15, 14], [330, 170]]) {
            await page.evaluate(() => window.startPaintSample(true));
            await page.mouse.move(x + dx, y + dy);
            await page.waitForFunction(() => window.failure || window.toolbarSample, undefined, {timeout: 30000});
            assert.equal(await page.evaluate(() => window.failure), undefined);
            const sample = await page.evaluate(() => window.toolbarSample);
            assert.ok(sample.viewportReads.count > 0, 'toolbar reads the viewport height');
            samples.push({...sample, pixels: sha256(await page.screenshot({clip}))});
        }
        assert.notEqual(samples[0].pixels, samples[1].pixels, 'hover highlights the File label');
        assert.notEqual(samples[0].pixels, samples[2].pixels, 'File and Run highlight different labels');
        assert.equal(samples[0].pixels, samples[4].pixels, 'hovering File again restores its highlight');
        assert.equal(samples[1].pixels, samples[5].pixels, 'moving away restores the toolbar');
        assert.deepEqual(errors, [], 'no browser page errors');
        return samples;
    } finally {
        try { await page.evaluate(() => window.stop?.()); }
        finally { await page.close(); }
    }
}

async function replayMenus(baseline, backdrop) {
    const page = await browser.newPage({viewport: {width: 1100, height: 840}});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    try {
        await page.goto('http://127.0.0.1:' + server.address().port);
        await page.waitForFunction(() => typeof window.start === 'function', undefined, {timeout: 10000});
        await page.evaluate(saved => window.start({saved, useChooser: true}), program('SDLIDE RUN OK'));
        await waitForEditorIdle(page);
        const canvas = page.locator('#canvas');
        await canvas.focus();
        const {x, y} = await canvas.boundingBox();
        await page.evaluate(() => { window.trackBackdrops = true; });
        async function show(offset) {
            await page.mouse.move(x + offset, y + 14);
            const idle = await page.evaluate(() => window.waits);
            await page.waitForFunction(previous => window.failure || window.waits >= previous + 4, idle,
                {timeout: 30000});
            await page.evaluate(() => {
                window.backdrops = [];
                window.startPaintSample();
            });
            await page.mouse.click(x + offset, y + 14, {delay: 140});
            await page.waitForFunction(() => window.failure || window.menuSample, undefined, {timeout: 30000});
            assert.equal(await page.evaluate(() => window.failure), undefined);
            return page.evaluate(() => window.menuSample);
        }
        async function open(offset, clip) {
            const sample = await show(offset);
            const pixels = sha256(await page.screenshot({clip}));
            await sendEditorKey(page, 'Escape', 27);
            const restored = {...clip, y: clip.y + 72, height: clip.height - 72};
            const restoredPixels = sha256(await page.screenshot({clip: restored}));
            const backdrops = await page.evaluate(() => window.backdrops);
            if (backdrop) {
                assert.ok(Number.isFinite(sample.presentedMs) && sample.presentedMs <= sample.ms,
                    'the renderer completed a frame refresh before the menu key poll');
                assert.equal(backdrops.length, 2, JSON.stringify(backdrops));
                const ticket = backdrops[0][2];
                assert.ok(ticket > 0, 'capture succeeds on the normal menu rectangle');
                assert.deepEqual(backdrops, [[0, 0, ticket], [1, ticket, 0]]);
            }
            return {...sample, pixels, restoredPixels};
        }
        const file = {x: x + 2, y: y + 32, width: 207, height: 385};
        const run = {x: x + 235, y: y + 32, width: 150, height: 198};
        const firstFile = await open(15, file);
        const secondFile = await open(15, file);
        assert.equal(secondFile.pixels, firstFile.pixels, 'File menu screenshot on reopening');
        const firstRun = await open(253, run);
        const secondRun = await open(253, run);
        assert.equal(secondRun.pixels, firstRun.pixels, 'Run menu screenshot on reopening');

        await show(15);
        const polls = await page.evaluate(() => window.menuPolls);
        await page.mouse.move(x + 75, y + 60);
        // Wait until SDLIDE has read the motion and redrawn the selected item.
        await page.waitForFunction(previous => window.failure || window.menuPolls >= previous + 2,
            polls, {timeout: 30000});
        await page.mouse.click(x + 75, y + 60, {delay: 140});
        await page.waitForFunction(() => window.failure || window.chooserReady, undefined, {timeout: 30000});
        // The menu click can leave focus in the list box. Focus the filename
        // field before typing.
        const beforeFocus = await page.evaluate(() => window.chooserPolls);
        await page.mouse.click(x + 446, y + 483, {delay: 140});
        await page.waitForFunction(previous => window.failure || window.chooserPolls >= previous + 2,
            beforeFocus, {timeout: 30000});
        await typeChooserFilename(page, 'demo.bbc');
        await sendEditorKey(page, 'Enter', 13);
        const recentFile = await open(15, file);
        const repeatRecentFile = await open(15, file);
        assert.notEqual(recentFile.pixels, firstFile.pixels, 'opening a file changes the File menu');
        assert.equal(repeatRecentFile.pixels, recentFile.pixels, 'the updated File menu renders identically on reopening');
        assert.ok(firstFile.batches > 1 && firstRun.batches > 1);
        assert.equal(secondFile.batches, baseline ? firstFile.batches : 0);
        assert.equal(secondRun.batches, baseline ? firstRun.batches : 0);
        assert.equal(recentFile.batches, baseline ? firstFile.batches : 1);
        assert.equal(repeatRecentFile.batches, baseline ? firstFile.batches : 0);
        assert.deepEqual(errors, [], 'no browser page errors');
        return {firstFile, secondFile, firstRun, secondRun, recentFile, repeatRecentFile};
    } finally {
        try { await page.evaluate(() => window.stop?.()); }
        finally { await page.close(); }
    }
}

try {
    await new Promise((ok, fail) => {
        server.once('error', fail);
        server.listen(0, '127.0.0.1', ok);
    });
    let verified, positions, profile, menus, mouse, displayCLI, inkey, toolbar, startupFailure, caret, readback, burst, sound,
        lifecycle, idleEscape, keyWait, timedWait, foreground, writeWait;
    if (mode === '--startup-failure') {
        startupFailure = await replayStartupFailure();
        verified = ['SDLIDE graphics initialization reports the SDL error without a dialog'];
    } else if (mode === '--toolbar') {
        toolbar = await replayToolbar();
        verified = ['File and Run toolbar hover highlights and restored background'];
    } else if (mode === '--inkey') {
        inkey = await replayInkey();
        verified = ['Nonblocking INKEY after submitting a batch of VDU text'];
    } else if (mode === '--display-cli') {
        displayCLI = await replayDisplayCLI();
        verified = ['Ordered FONT, REFRESH OFF, explicit REFRESH and automatic refresh'];
    } else if (mode === '--mouse') {
        mouse = await replayMouse();
        verified = ['Idle MOUSE queries follow pointer movement in BASIC coordinates'];
    } else if (mode === '--caret') {
        caret = await replayCaret();
        verified = ['Idle POS and VPOS and ordered VDU caret movement'];
    } else if (mode === '--readback') {
        readback = await replayReadback();
        verified = ['Idle and ordered TINT, POINT and screen GET, including UTF-8'];
    } else if (mode === '--lifecycle') {
        lifecycle = await replayLifecycle();
        verified = ['Idle SDL stream lifecycle checks and normal end-of-stream drain'];
    } else if (mode === '--idle-escape') {
        idleEscape = await replayIdleEscape();
        verified = ['Physical Escape wakes and stops an idle SDL renderer'];
    } else if (mode === '--key-wait') {
        keyWait = await replayKeyWait();
        verified = ['SDL GET and timed INKEY receive physical keys, honor timeouts and wake on Escape'];
    } else if (mode === '--wait') {
        timedWait = await replayWait();
        verified = ['SDL WAIT preserves zero and negative yields, keeps ordinary input queued, and wakes on Escape'];
    } else if (mode === '--source-wait') {
        timedWait = await replaySourceWait();
        verified = ['Interpreted WAIT observes its deadline, keeps ordinary input queued, and wakes on Escape'];
    } else if (mode === '--source-key-wait') {
        keyWait = await replaySourceWait(true);
        verified = ['Interpreted GET and timed INKEY receive keys, honor timeouts, and wake on Escape'];
    } else if (mode === '--source-sound') {
        sound = await replaySourceSound();
        verified = ['Playback releases a full SOUND queue, and both Escape and debugger Stop interrupt it'];
    } else if (mode === '--foreground') {
        foreground = await replayForeground();
        verified = ['Foreground resumes a pending SDL request and presentation, and shutdown releases a background wait'];
    } else if (mode === '--write-wait') {
        writeWait = await replayWriteWait();
        verified = ['Foreground and shutdown release a writer parked on a full VDU buffer'];
    } else if (mode === '--burst' || mode === '--ring') {
        burst = await replayBurst(mode === '--ring' ? 16384 : 2048);
        verified = [`Ordered TINT after ${burst.plotsPerSample} VDU plots`];
    } else if (mode?.startsWith('--menus')) {
        menus = await replayMenus(mode === '--menus-baseline', mode === '--menus-backdrop');
        verified = ['File and Run menu opening and reopening, File menu update after loading a recent file'];
    } else if (mode === '--profile') {
        profile = await replayProfiler();
        verified = ['Profile Program via the Run menu, per-line counts and timing, CHAIN time reported separately'];
    } else if (mode === '--debug-background-stop') {
        positions = {backgroundStop: await replayDebugger({stopInBackground: true})};
        verified = ['Stop exits the debug interpreter while it waits for the foreground'];
    } else if (mode === '--debug-escape') {
        positions = {escape: await replayDebugger({escapeWhilePaused: true})};
        verified = ['Physical Escape wakes and exits a paused debug child'];
    } else if (mode === '--debug-startup-stop') {
        positions = {startupStop: await replayDebugger({stopBeforeConnect: true})};
        verified = ['Stop posted before the running child connects to the debugger mailbox'];
    } else if (mode === '--debug') {
        positions = {breakpoint: await replayDebugger(), runToCursor: await replayDebugger({runToCursor: true})};
        verified = ['Toggle Breakpoint, variable inspector, Step Over, Step Into, Continue and Stop',
            'Run to Cursor, variable inspector and Continue'];
    } else {
        const initial = 'SDLIDE RUN OK';
        const inserted = await replay(program(initial), 'x', 120, initial + 'x');
        await replay(inserted, 'Backspace', 8, initial, true);
        verified = ['insert, save and Run', 'list and reopen saved file in Load dialog, Backspace, save and Run'];
    }
    console.log(JSON.stringify({browser: browser.version(), applicationSha256: sha256(app),
        runtimeSha256: receipt.files.find(file => file.path === receipt.wasm).sha256,
        verified, positions, profile, menus, mouse, displayCLI, inkey, toolbar, startupFailure, caret, readback, burst, sound,
        lifecycle, idleEscape, keyWait, timedWait, foreground, writeWait}, null, 2));
} finally {
    await browser.close();
    server.closeAllConnections();
    server.close();
}
