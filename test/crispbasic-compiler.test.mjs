// SPDX-License-Identifier: BSD-3-Clause
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {prepareCompiledBasic, basicCompilerTarget, compiledBasicTarget,
    assertCompiledBasicRoute, requestCompiledBasicBuild, crispBasicSourceTargets}
    from '../overlay/scratch-gui/src/lib/crispbasic-compiler.js';
import {codeDocumentEditorClass, codeEditorMethod} from './helpers/code-document-editor.mjs';
import {listCompilerTargets} from '../packages/crisp-basic/src/compiler-targets.mjs';
import {createCodeDocument} from '../overlay/scratch-gui/src/lib/code-source-document.js';
import {readPseudocodeImporterSource} from '../scripts/lib/pseudocode-importer-source.mjs';

const source = readPseudocodeImporterSource();
const methods = ['async compileCrispBasic ({runOnBoard = false, chooseTarget = false, download = false} = {}) {',
    'cancelBasicCompilation () {', 'syncCodeRunRoute () {', 'activeCode () {', 'crispBasicDiagnostic (error, filename) {']
    .map(signature => codeEditorMethod(source, signature)).join('\n');
const c = '/* CrispBASIC C99 target: arduino-uno */\nint main(void) { return 0; }\n';

function fixture(compile) {
    const Editor = codeDocumentEditorClass(source, methods, {prepareCompiledBasic: compile});
    const editor = new Editor();
    const basic = '10 PRINT "untouched"\n';
    editor.props = {vm: {runtime: {}}, isVisible: false};
    editor.L = {basicC99Compiling: 'compiling', basicC99Ready: 'ready', basicC99Pico: 'SDK required',
        basicKim1ExportReady: 'KIM-1 C89 source downloaded'};
    editor.state = {lang: 'basic', basicProfile: 'bbc', basicEngine: 'crispbasic', basicFilename: 'lesson.bas',
        basicGenerationFailed: false, basicResetting: false, running: false, busy: false,
        basicLineNumbers: false, libraryTarget: null, authoredSources: {}, driverMode: 'shim', asyncMode: false, eventsMode: false,
        buffers: {basic}, codeDocument: createCodeDocument({lang: 'basic', code: basic,
            target: 'arduino-uno', generationOptions: {basicProfile: 'bbc', basicLineNumbers: false}})};
    editor.setState = (update, done) => {
        const patch = typeof update === 'function' ? update(editor.state) : update;
        if (patch) Object.assign(editor.state, patch);
        editor.syncCodeRunRoute();
        done?.();
    };
    editor.highlights = [];
    editor.setHighlightedLine = line => editor.highlights.push(line);
    editor.syncCodeRunRoute();
    return editor;
}

test('Compile BASIC passes the exact editor text to C99 and retains the authored BASIC document', async () => {
    let request;
    const editor = fixture(async options => { request = options; return {c, target: 'arduino-uno'}; });
    const before = editor.state.codeDocument;
    await editor.compileCrispBasic();
    const {signal, ...compilerInput} = request;
    assert.ok(signal instanceof AbortSignal);
    assert.deepEqual(compilerInput, {source: before.code, device: 'arduino-uno', filename: 'lesson.bas'});
    assert.equal(editor.state.lang, 'c', editor.state.status);
    assert.equal(editor.state.codeDocument.lang, 'basic');
    assert.equal(editor.state.codeDocument.code, before.code);
    assert.equal(editor.state.buffers.basic, before.code);
    assert.equal(editor.state.buffers.c, c);
    assert.equal(editor.state.codeDocument.projections.c.sourceRevision, before.revision);
    assert.equal(editor.state.status, 'ready', 'entering the generated C view must preserve its completion feedback');
    assert.equal(editor.state.busy, false);
});

test('switching a C profile still clears feedback from the previous route', () => {
    const editor = fixture(async () => ({c, target: 'arduino-uno'}));
    editor.setState({lang: 'c'});
    editor.setState({status: 'old C result'});
    assert.equal(editor.state.status, 'old C result');
    editor.setState({'run:c:arduino-uno': 'another-c-profile'});
    assert.equal(editor.state.status, '');
    assert.equal(editor.props.vm.runtime.bwCodeRunRoute.profile, 'another-c-profile');
});

test('micro:bit BASIC downloads SDK C source and keeps the BASIC editor and machine', async () => {
    const sdkSource = '/* CrispBASIC C99 target: microbit-v2 */\n';
    let request;
    const editor = fixture(async options => {
        request = options;
        return {c: sdkSource, target: 'microbit-v2'};
    });
    editor.setState({codeDocument: createCodeDocument({
        lang: 'basic', code: editor.state.buffers.basic, target: 'microbit'
    })});
    const document = editor.state.codeDocument;
    let download;
    editor.saveBlob = (...args) => { download = args; };
    await editor.compileCrispBasic();
    const {signal, ...compilerInput} = request;
    assert.ok(signal instanceof AbortSignal);
    assert.deepEqual(compilerInput, {source: document.code, device: 'microbit', filename: 'lesson.bas'});
    assert.deepEqual(download.slice(0, 3), [sdkSource, 'microbit-v2-basic.c', 'text/x-c']);
    assert.equal(download[3].allowBrowserShare, false);
    assert.equal(download[3].isCurrent(), false);
    assert.equal(editor.state.codeDocument, document);
    assert.equal(editor.state.lang, 'basic');
    assert.equal(editor.state.busy, false);
});

test('expanded KIM-1 exports C89 and leaves the authored listing and profile selected', async () => {
    const source = 'PRINT "KIM-1"\nEND\n';
    const exported = '/* CrispBASIC C89 target: kim1 */\n';
    const editor = fixture(async request => {
        const {signal, ...compilerInput} = request;
        assert.ok(signal instanceof AbortSignal);
        assert.deepEqual(compilerInput, {source, device: 'kim1', filename: 'lesson.bas'});
        return {c: exported, target: 'kim1', standard: 'C89'};
    });
    const document = createCodeDocument({lang: 'basic', code: source, target: 'kim1',
        generationOptions: {basicProfile: 'source:kim1'}});
    editor.setState({...editor.codeDocumentState(document), basicFilename: 'lesson.bas'});
    const authored = editor.state.codeDocument;
    let download;
    editor.saveBlob = (...args) => { download = args; };
    await editor.compileCrispBasic();
    assert.deepEqual(download.slice(0, 3), [exported, 'kim1-basic.c', 'text/x-c']);
    assert.equal(download[3].allowBrowserShare, false);
    assert.equal(download[3].isCurrent(), false);
    assert.equal(editor.state.codeDocument, authored);
    assert.equal(editor.state.lang, 'basic');
    assert.equal(editor.selectedBasicProfile().id, 'source:kim1');
    assert.equal(editor.state.status, 'KIM-1 C89 source downloaded');
});

test('source diagnostics keep the BASIC document and mark Problems separately from the execution line', async () => {
    const editor = fixture(async () => { throw Object.assign(new Error('EVAL requires run-time parsing'), {line: 4, column: 7}); });
    const before = editor.state.codeDocument;
    await editor.compileCrispBasic();
    assert.equal(editor.state.codeDocument, before);
    assert.equal(editor.state.lang, 'basic');
    assert.deepEqual(editor.highlights, []);
    const [problem] = editor.visibleCodeProblems();
    assert.equal(problem.line, 4);
    assert.equal(problem.from, null, 'the fixture has no physical line four to navigate');
    assert.match(editor.state.status, /lesson\.bas:4:7:.*EVAL/);
    assert.equal(editor.state.buffers.c, undefined);
});

test('an asynchronous compiler load cannot overwrite an edited or replaced document', async () => {
    let resolve;
    const pending = new Promise(done => { resolve = done; });
    const editor = fixture(() => pending);
    const work = editor.compileCrispBasic();
    editor.state.buffers = {basic: 'PRINT "new source"'};
    const newer = editor.state.buffers;
    resolve({c, target: 'arduino-uno'});
    await work;
    assert.equal(editor.state.buffers, newer);
    assert.equal(editor.state.lang, 'basic');
    assert.equal(editor.state.busy, false);
});

test('Code offers every exact supplier source target with the correct C standard', () => {
    const listed = Object.fromEntries(crispBasicSourceTargets.map(route => [route.id, route.compact ? 'crispbasic-c89' : 'crispbasic-c99']));
    assert.equal(Object.keys(listed).length, crispBasicSourceTargets.length);
    assert.deepEqual(listed, {
        ...Object.fromEntries(listCompilerTargets().map(route => [route.id, route.backend])),
        'calliope-mini-v1': 'crispbasic-c99'
    });
});

test('compiler adapter maps only exact supported targets and preserves compiler diagnostics', async () => {
    assert.equal(basicCompilerTarget(null), 'native');
    assert.equal(basicCompilerTarget('pico'), 'pico');
    assert.equal(basicCompilerTarget('arduino-uno'), 'arduino-uno');
    assert.equal(basicCompilerTarget('arduino-mega'), 'arduino-mega');
    assert.equal(basicCompilerTarget('z80'), 'cpm8080');
    assert.equal(basicCompilerTarget('microbit'), 'microbit-v2');
    assert.equal(basicCompilerTarget('calliopemini'), 'calliope-mini-v1');
    assert.throws(() => basicCompilerTarget('stm32f030'), /no platform adapter/);
    let received;
    const result = await prepareCompiledBasic({source: 'PRINT "ok"', device: 'pico', filename: 'board.bas',
        baseURL: 'https://example.invalid/prefix/compiler/',
        loadCompiler: async url => {
            assert.equal(url, 'https://example.invalid/prefix/compiler/src/compiler/index.mjs');
            return {compileSource(text, options) { received = {text, options}; return {c: 'int main(void) { return 0; }'}; }};
        }});
    assert.deepEqual(received, {text: 'PRINT "ok"', options: {filename: 'board.bas', target: 'pico'}});
    assert.equal(compiledBasicTarget(result.c), 'pico');
    assert.equal(result.evidence.build, 'not-run');
    const failure = Object.assign(new Error('EVAL unsupported'), {line: 3});
    await assert.rejects(prepareCompiledBasic({source: 'EVAL', baseURL: 'https://example.invalid/',
        loadCompiler: async () => ({compileSource() { throw failure; }})}), error => error === failure);
});

test('Pico SDK output and wrong Uno targets are refused before the hosted route', () => {
    assert.throws(() => assertCompiledBasicRoute('/* CrispBASIC C99 target: pico */\n', 'rp2040'), /requires the Pico SDK/);
    assert.throws(() => assertCompiledBasicRoute(c, 'atmega2560'), /atmega328p C route/);
    assert.throws(() => assertCompiledBasicRoute(c, 'atmega328p', 'arduino'), /atmega328p C route/);
    assert.doesNotThrow(() => assertCompiledBasicRoute(c, 'atmega328p', 'c'));
    assert.doesNotThrow(() => assertCompiledBasicRoute('void setup() {}', 'arduino-uno', 'arduino'));
});

test('Uno uses the existing C compiler seam with binary64 requirements and unchanged firmware handoff shape', async () => {
    let args;
    const hex = ':020000000000FE\n:00000001FF\n';
    const built = await requestCompiledBasicBuild({source: c, device: 'arduino-uno', compile: async (...values) => {
        args = values; return {base64: btoa(hex), f_cpu: 16000000};
    }});
    assert.deepEqual(args.slice(0, 4), [c, 'atmega328p', 'hex', 'c']);
    assert.deepEqual(args[4].options, ['-mdouble=64', '-mlong-double=64', '-Wl,-u,vfprintf', '-lprintf_flt', '-lm']);
    assert.equal(built.kind, 'avr8js');
    assert.equal(built.clockHz, 16000000);
    assert.equal(built.hex, hex);
    assert.equal(built.evidence.simulator, 'not-run');
    await assert.rejects(requestCompiledBasicBuild({source: c, device: 'arduino-uno', compile: async () => ({base64: btoa('bad')})}), /complete Intel HEX/);
});

test('checked-in editor and compiler adapter mirrors remain exact', () => {
    for (const name of ['src/components/tw-pseudocode/pseudocode-importer.jsx', 'src/lib/crispbasic-compiler.js',
        'src/lib/bw-matrix/code-languages.js', 'src/lib/codemirror-languages.js']) {
        const canonical = readFileSync(new URL(`../overlay/scratch-gui/${name}`, import.meta.url));
        const mirror = readFileSync(new URL(`../packages/scratch-gui/${name}`, import.meta.url));
        assert.ok(mirror.equals(canonical), `Package mirror differs from overlay: ${name}`);
    }
    assert.match(source, /data-testid=\{menu \? 'bw-basic-compile-menu' : 'bw-basic-compile'\}/);
});

test('STC89 BASIC runs on the emulator with a BASIC source map and the editor stays on BASIC', async () => {
    const {requestCompiledBasicStcBuild} = await import('../overlay/scratch-gui/src/lib/crispbasic-compiler.js');
    const {stcAssemblyFirmware} = await import('../overlay/scratch-gui/src/lib/bw-asm/stc-image.js');
    const {sdccSourceDebugInfo, sdccDataSymbols, sourceDigest} = await import('../overlay/scratch-gui/src/lib/code-debug-info.js');
    const stcMethods = [methods, ...["withSourceDebugInfo (detail, listing, source, {authoredFile = 'main.c', lang = 'c', statementStride = 0} = {}) {",
        "codeSourceDebugIdentity (text = this.activeCode(), lang = 'c') {"].map(signature => codeEditorMethod(source, signature))].join('\n');
    const generated = '/* CrispBASIC C89 target: stc89c52rc */\nstatic void cb_program(void) {\n    {\n        cb_line = 1UL;\n        go();\n    }\n}\n';
    const basic = 'PRINT 1\n';
    const image = ':0100000000FF\n:00000001FF\n';
    const listing = {format: 'sdcc', v: 1, lineMap: [], asm: [
        '                                    1 ;\t/work/editor.bas:1: PRINT 1',
        '      000040 12 00 50         [24]  2 \tlcall\t_go'].join('\n')};
    const calls = [];
    const Editor = codeDocumentEditorClass(source, stcMethods, {
        prepareCompiledBasic: async () => ({c: generated, target: 'stc89c52rc', standard: 'C89'}),
        requestCompiledBasicStcBuild, stcAssemblyFirmware, sdccSourceDebugInfo, sdccDataSymbols, sourceDigest,
        showDebuggerOnStage: () => calls.push('debugger shown')});
    const editor = new Editor();
    editor.props = {vm: {runtime: {}}, isVisible: false};
    editor.L = {basicC99Compiling: 'compiling', basicC99Ready: 'ready'};
    editor.state = {lang: 'basic', basicProfile: 'bbc', basicEngine: 'crispbasic', basicFilename: 'lesson.bas',
        basicGenerationFailed: false, basicResetting: false, running: false, busy: false, ideBreakpoints: [1],
        basicLineNumbers: false, libraryTarget: null, authoredSources: {}, driverMode: 'shim', asyncMode: false, eventsMode: false,
        buffers: {basic}, codeDocument: createCodeDocument({lang: 'basic', code: basic, target: 'stc89c52rc',
            generationOptions: {basicProfile: 'bbc', basicLineNumbers: false}})};
    editor.setState = (update, done) => {
        const patch = typeof update === 'function' ? update(editor.state) : update;
        if (patch) Object.assign(editor.state, patch);
        editor.syncCodeRunRoute();
        done?.();
    };
    editor.setHighlightedLine = () => {};
    editor.installLocalCompilerRouting = async () => calls.push('local routing');
    editor.hostedCompileC = async (code, target, format, language, options) => {
        calls.push({target, format, language, options: {...options, sources: Object.keys(options.sources)}});
        assert.match(code, /#line 1 "\/work\/editor.bas"\n {8}go\(\);/, 'statement lines carry their BASIC line');
        assert.equal(options.sources['/work/editor.bas'], basic);
        return {base64: btoa(image), f_cpu: 11059200, listing};
    };
    editor.deliverAssembly = detail => calls.push({delivered: detail});
    editor.syncCodeRunRoute();
    await editor.compileCrispBasic({runOnBoard: true});
    assert.deepEqual(calls.slice(0, 2), ['local routing', {target: 'stc89c52rc', format: 'ihx', language: 'c',
        options: {disassemble: true, model: 'large', xramLoc: 8, sources: ['/work/editor.bas']}}]);
    const {firmware, kind} = calls.find(call => call.delivered).delivered;
    assert.equal(kind, 'emulator');
    assert.equal(firmware.device, 'stc89c52rc');
    assert.equal(firmware.focusController, true, 'PRINT output is a console: the serial terminal comes forward');
    assert.deepEqual(firmware.sourceBreakpoints, [1]);
    assert.equal(firmware.debugInfo.describes({id: `basic-source:${sourceDigest(basic)}`, digest: sourceDigest(basic)}), true);
    assert.deepEqual(firmware.debugInfo.resolveLine(1).sites.map(site => site.start), [0x40]);
    assert.equal(editor.state.lang, 'basic', 'the editor stays on the authored BASIC');
});

test('compiled STC89 BASIC is a later choice and never the machine default', async () => {
    const {basicProfilesFor, basicProfileFor} = await import('../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js');
    // The machine's default stays the board's CrispBASIC source export; the
    // compiled STC89 route is appended after it and never selected implicitly.
    assert.deepEqual(basicProfilesFor('stc89c52rc').map(profile => profile.id), ['source:stc89c52rc', 'bbc-c89', 'crispbasic-circuit']);
    assert.equal(basicProfileFor('stc89c52rc').id, 'source:stc89c52rc');
    assert.equal(basicProfileFor('stc89c52rc', 'bbc-c89').compiled, true);
});

test('a cancelled BASIC request skips code generation after the compiler module finishes loading', async () => {
    const controller = new AbortController();
    const ready = Promise.withResolvers();
    const pending = prepareCompiledBasic({source: 'PRINT 42\n', device: 'native',
        baseURL: 'https://test.invalid/', signal: controller.signal, loadCompiler: () => ready.promise});
    controller.abort();
    ready.resolve({compileSource: () => assert.fail('obsolete BASIC program reached code generation')});
    await assert.rejects(pending, {name: 'AbortError'});
});
