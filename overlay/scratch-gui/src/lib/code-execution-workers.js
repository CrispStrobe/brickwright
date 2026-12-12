// SPDX-License-Identifier: BSD-3-Clause
// Copyright (c) 2026 Brickwright contributors

import {CRISPLIB_SKULPT_SOURCE, CRISPLIB_WORKER_SOURCE} from './crisplib-worker.js';
import {createLineEventCore} from './bw-debug/line-event-core.js';

// Literal worker programs, independent of Babel's generated helpers. They expose
// only console/input for the generic preview. Device/simulator runs have their
// own adapters. These workers are execution isolation, not a security sandbox.
const WORKER_START = String.raw`(function () {
    'use strict';
    var runId = null;
    var started = false;
    var finished = false;
    var limit = 65536;
    var outputCount = 0;
    var outputBuffer = '';
    var outputTimer = null;
    var inputSequence = 0;
    var pendingInput = null;
    var canPauseForInput = function () { return true; };
    // A runtime that supports source debugging installs a handler for the
    // debug-* messages of its run (the Python worker, with run.debug set).
    var debugControl = null;
    var keyboardControl = null;
    var outputLimitSignal = {};

    function post(type, fields) {
        var message = fields || {};
        message.type = type;
        message.runId = runId;
        self.postMessage(message);
    }
    function flush() {
        if (outputTimer !== null) clearTimeout(outputTimer);
        outputTimer = null;
        while (outputBuffer.length) {
            var chunk = outputBuffer.slice(0, 4096);
            outputBuffer = outputBuffer.slice(chunk.length);
            post('out', {text: chunk});
        }
    }
    function errorText(error) {
        return String(error && error.stack || error || 'Worker error').slice(0, 4096);
    }
    function finish(type, text) {
        if (finished) return;
        flush();
        finished = true;
        post(type, text === undefined ? {} : {text: text});
    }
    function fail(error) {
        if (error === outputLimitSignal) finish('output-limit');
        else finish('error', errorText(error));
    }
    function write(text) {
        if (finished) return;
        text = String(text);
        var available = Math.max(0, limit - outputCount);
        var accepted = text.slice(0, available);
        outputCount += accepted.length;
        outputBuffer += accepted;
        if (outputBuffer.length >= 4096) flush();
        else if (outputBuffer.length && outputTimer === null) outputTimer = setTimeout(flush, 16);
        if (text.length > available) {
            finish('output-limit');
            throw outputLimitSignal;
        }
    }
    function resetOutput() {
        flush();
        post('output-reset');
        // outputCount deliberately survives replay: reset cannot evade the cap.
    }
    function ask(question) {
        if (finished) return Promise.reject(new Error('This code run has ended.'));
        if (pendingInput) return Promise.reject(new Error('Only one input request can be pending.'));
        var prompt = question === undefined || question === null ? '' : String(question);
        if (prompt.length > 4096) return Promise.reject(new Error('Input prompt exceeds the preview limit.'));
        if (inputSequence >= 1000) return Promise.reject(new Error('The program asked more than 1000 questions.'));
        return new Promise(function (resolve) {
            pendingInput = {requestId: ++inputSequence, resolve: resolve, pauseBudget: canPauseForInput()};
            flush();
            post('input', {requestId: pendingInput.requestId, prompt: prompt,
                pauseBudget: pendingInput.pauseBudget});
        });
    }
    function log() {
        var parts = Array.prototype.map.call(arguments, function (value) {
            if (typeof value === 'string') return value;
            try {
                var text = JSON.stringify(value);
                return text === undefined ? String(value) : text;
            } catch (error) { return String(value); }
        });
        write(parts.join(' ') + '\n');
    }
    var previewConsole = {log: log, error: log, warn: log, info: log, debug: log};
`;

const WORKER_END = String.raw`
    self.onmessage = function (event) {
        var message = event.data || {};
        if (message.type === 'input-ping') {
            if (!finished && started && message.runId === runId && pendingInput &&
                message.requestId === pendingInput.requestId && Number.isSafeInteger(message.probeId) &&
                message.probeId > 0) {
                post('input-pong', {requestId: pendingInput.requestId, probeId: message.probeId});
            }
            return;
        }
        if (message.type === 'input-reply') {
            if (!finished && message.runId === runId && pendingInput &&
                message.requestId === pendingInput.requestId && typeof message.value === 'string') {
                var request = pendingInput;
                pendingInput = null;
                request.resolve(message.value);
            }
            return;
        }
        if (message.type === 'key') {
            if (keyboardControl && !finished && !pendingInput && message.runId === runId) keyboardControl(message.key);
            return;
        }
        if (typeof message.type === 'string' && message.type.indexOf('debug-') === 0) {
            if (debugControl && !finished && message.runId === runId) debugControl(message);
            return;
        }
        if (message.type !== 'run' || started) return;
        started = true;
        runId = message.runId;
        if (typeof message.code !== 'string' || !Number.isSafeInteger(message.maxOutputChars) ||
            message.maxOutputChars <= 0) {
            fail(new Error('Invalid code run configuration.'));
            return;
        }
        limit = message.maxOutputChars;
        self.console = previewConsole;
        Promise.resolve().then(function () { return execute(message.code, message.debug); }).then(function () {
            if (pendingInput) {
                fail(new Error('Await input(question) before the program completes.'));
                return;
            }
            finish('done');
        }, fail);
    };
    self.onerror = function (message, source, line, column, error) {
        if (started) fail(error || new Error(String(message)));
        return true;
    };
    self.onunhandledrejection = function (event) {
        if (event.preventDefault) event.preventDefault();
        if (started) fail(event.reason);
    };
})();`;

const JAVASCRIPT_BODY = String.raw`
    function execute(code) {
        // The body is an async function: explicit top-level await and returned
        // Promises belong to this run. Additional tasks must use codeRun.spawn;
        // arbitrary detached timers/promises are not discovered automatically.
        var AsyncFunction = Object.getPrototypeOf(new Function('return async function () {};')()).constructor;
        var program = new AsyncFunction('console', 'prompt', 'input', 'Math', code);
        var answers = [];
        var randoms = [];
        var attempts = 0;
        var nativeRandom = Math.random;
        var activeScope;
        // A global API avoids reserving a new parameter in existing authored
        // source. Generated owned-console source reserves its own codeRun name.
        Object.defineProperty(self, 'codeRun', {value: Object.freeze({
            version: 1,
            spawn: function (task) { return activeScope.spawn(task); },
            input: function (question) { return activeScope.input(question); },
            sleep: function (milliseconds) { return activeScope.sleep(milliseconds); }
        })});

        function attempt() {
            if (finished) return;
            if (attempts++) resetOutput();
            var nextAnswer = 0;
            var nextRandom = 0;
            var replayQuestion = null;
            var usedPrompt = false;
            var ownedUsed = false;
            var closed = false;
            var spawned = 0;
            var tasks = new Set();
            var sleeps = new Set();
            var root = {closed: false, input: null, sleeps: new Set()};
            var inputOwner = null;
            var resolveLifetime;
            var rejectLifetime;
            var lifetime = new Promise(function (resolve, reject) {
                resolveLifetime = resolve;
                rejectLifetime = reject;
            });
            canPauseForInput = function () {
                // Sleeping siblings still consume the console budget. Only a
                // sole tracked owner may wait for a human without that charge.
                return !ownedUsed || (inputOwner && !inputOwner.closed &&
                    tasks.size + (root.closed ? 0 : 1) === 1);
            };
            function inputState() {
                if (finished || !pendingInput) return;
                var pause = canPauseForInput();
                if (pendingInput.pauseBudget === pause) return;
                pendingInput.pauseBudget = pause;
                post('input-state', {requestId: pendingInput.requestId, pauseBudget: pause});
            }
            function failScope(error) {
                if (closed) return;
                closed = true;
                root.closed = true;
                tasks.forEach(function (task) { task.closed = true; });
                sleeps.forEach(function (timer) { clearTimeout(timer); });
                sleeps.clear();
                rejectLifetime(error);
            }
            function settleScope() {
                if (closed) return;
                inputState();
                if (!root.closed || tasks.size) return;
                if (pendingInput || sleeps.size) {
                    failScope(new Error('Await input and codeRun.sleep inside the entry or a registered task.'));
                    return;
                }
                closed = true;
                resolveLifetime();
            }
            function activateOwned(owner) {
                if (closed || finished || owner.closed) throw new Error('This code task has ended. Use the API supplied to the active task.');
                if (owner.input) throw new Error('Await the pending input in its owning entry or task before starting more work.');
                if (usedPrompt) throw new Error('Synchronous prompt replay cannot be mixed with codeRun tasks. Use codeRun.input.');
                if (pendingInput && !inputOwner) throw new Error('Finish the entry input before registering codeRun tasks.');
                ownedUsed = true;
            }
            function completeOwner(owner) {
                if (closed || owner.closed) return;
                owner.closed = true;
                if (owner !== root) tasks.delete(owner);
                if (owner.input || owner.sleeps.size) {
                    failScope(new Error('Await input and codeRun.sleep inside their owning entry or task.'));
                    return;
                }
                settleScope();
            }
            function apiFor(owner) { return Object.freeze({
                version: 1,
                spawn: function (task) {
                    activateOwned(owner);
                    if (typeof task !== 'function') throw new Error('codeRun.spawn requires a function.');
                    if (tasks.size >= 256 || spawned >= 10000) throw new Error('The codeRun task limit was exceeded.');
                    spawned++;
                    var child = {closed: false, input: null, sleeps: new Set()};
                    var childApi = apiFor(child);
                    tasks.add(child);
                    var promise = Promise.resolve().then(function () { return task(childApi); });
                    // Attach both handlers immediately. A task rejection fails
                    // the whole run. spawn is registration-only (returns void),
                    // not a join primitive: sequential work awaits local async
                    // functions within the same owner. No promise graph guessing.
                    promise.then(function () { completeOwner(child); }, failScope);
                    inputState();
                },
                input: function (question) {
                    activateOwned(owner);
                    if (pendingInput) throw new Error('Only one input request can be pending.');
                    if (owner.sleeps.size) throw new Error('Await pending sleeps in this task before requesting input.');
                    var token = {};
                    owner.input = token;
                    inputOwner = owner;
                    function releaseInput() {
                        if (owner.input === token) owner.input = null;
                        if (inputOwner === owner) inputOwner = null;
                    }
                    return ask(question).then(function (answer) {
                        releaseInput();
                        return answer;
                    }, function (error) {
                        releaseInput();
                        failScope(error);
                        throw error;
                    });
                },
                sleep: function (milliseconds) {
                    activateOwned(owner);
                    if (!Number.isFinite(milliseconds) || milliseconds < 0 || milliseconds > 2147483647) {
                        throw new Error('codeRun.sleep requires finite milliseconds between 0 and 2147483647.');
                    }
                    if (sleeps.size >= 256) throw new Error('The codeRun sleep limit was exceeded.');
                    return new Promise(function (resolve) {
                        var timer = setTimeout(function () {
                            sleeps.delete(timer);
                            owner.sleeps.delete(timer);
                            resolve();
                        }, milliseconds);
                        sleeps.add(timer);
                        owner.sleeps.add(timer);
                    });
                }
            }); }
            activeScope = apiFor(root);
            function prompt(question) {
                if (ownedUsed) throw new Error('Synchronous prompt replay cannot be mixed with codeRun tasks. Use codeRun.input.');
                usedPrompt = true;
                if (nextAnswer < answers.length) return answers[nextAnswer++];
                if (!replayQuestion) replayQuestion = {question: question};
                throw replayQuestion;
            }
            function input(question) {
                if (ownedUsed) return activeScope.input(question);
                if (replayQuestion) return Promise.reject(new Error('An unanswered prompt must finish before async input.'));
                if (nextAnswer < answers.length) return Promise.resolve(answers[nextAnswer++]);
                if (pendingInput) return Promise.reject(new Error('Only one input request can be pending.'));
                nextAnswer++;
                return ask(question).then(function (answer) { answers.push(answer); return answer; });
            }
            var replayMath = Object.create(Math, {random: {value: function () {
                if (nextRandom === randoms.length) randoms.push(nativeRandom());
                return randoms[nextRandom++];
            }}});
            function afterAttempt() {
                if (finished || !replayQuestion) return;
                return ask(replayQuestion.question).then(function (answer) {
                    answers.push(answer);
                    return attempt();
                });
            }
            Promise.resolve().then(function () { return program(previewConsole, prompt, input, replayMath); }).then(function () {
                completeOwner(root);
            }, function (error) {
                failScope(error);
            });
            return lifetime.then(afterAttempt, function (error) {
                if (!replayQuestion || error !== replayQuestion) throw error;
                return afterAttempt();
            });
        }
        return attempt();
    }
`;

const PYTHON_BODY = String.raw`
    // Source debugging (run.debug = {breakpoints: [line...], stopOnEntry}):
    // Skulpt compiled with debugging asks Sk.breakpoints before every
    // statement; when the line-event core wants a look, the statement
    // suspends with type 'Sk.debug' and the handler below decides. A stop
    // posts debug-stop and holds the suspension until debug-resume.
    var USER_FILE = '<brickwright>.py';
    function debugFrames(suspension) {
        var frames = [];
        for (var at = suspension; at instanceof Sk.misceval.Suspension; at = at.child) {
            if (at.$filename === USER_FILE && typeof at.$lineno === 'number') frames.push(at);
        }
        return frames;
    }
    function reprOf(value) {
        try { return String(Sk.ffi.remapToJs(Sk.builtin.repr(value))).slice(0, 200); }
        catch (error) { return '?'; }
    }
    function debugVariables(frame, moduleLevel) {
        var names = moduleLevel ? frame.$gbl : frame.$tmps;
        var out = [];
        if (!names) return out;
        Object.keys(names).forEach(function (key) {
            var name = key.replace(/_\$rn\$$/, '');
            var value = names[key];
            if (out.length >= 64 || name.charAt(0) === '$' || /^__.*__$/.test(name) || value === undefined) return;
            if (value instanceof Sk.builtin.func || value instanceof Sk.builtin.module ||
                value instanceof Sk.builtin.type) return;
            out.push({name: name, value: reprOf(value)});
        });
        return out;
    }
    function debugHandlers(options) {
        var core = createLineEventCore();
        core.setBreakpoints(options.breakpoints);
        if (options.stopOnEntry) core.pause();
        var held = null;
        debugControl = function (message) {
            if (message.type === 'debug-breakpoints') core.setBreakpoints(message.lines);
            else if (message.type === 'debug-pause') core.pause();
            else if (message.type === 'debug-resume' && held) {
                var release = held;
                held = null;
                core.resume(message.kind, release.at);
                release.go();
            }
        };
        return {
            breakpoints: function (file, line) { return file === USER_FILE && core.wants(line); },
            handlers: {'Sk.debug': function (suspension) {
                var frames = debugFrames(suspension);
                if (!frames.length) return null;
                var inner = frames[frames.length - 1];
                var at = {line: inner.$lineno, depth: frames.length};
                var reason = core.decide(at.line, at.depth);
                if (reason === null) return null;
                flush();
                post('debug-stop', {reason: reason, line: at.line, depth: at.depth,
                    stack: frames.map(function (frame) { return frame.$lineno; }).reverse(),
                    variables: debugVariables(inner, frames.length === 1)});
                return new Promise(function (resolve, reject) {
                    held = {at: at, go: function () {
                        try { resolve(suspension.resume()); } catch (error) { reject(error); }
                    }};
                });
            }}
        };
    }
    function execute(code, debug) {
        var debugging = debug && typeof debug === 'object' ? debugHandlers(debug) : null;
        Sk.configure({
            output: write,
            read: function (file) {
                if (Sk.builtinFiles && Object.prototype.hasOwnProperty.call(Sk.builtinFiles.files, file)) {
                    return Sk.builtinFiles.files[file];
                }
                throw new Error('module ' + file + ' not found');
            },
            inputfun: ask,
            inputfunTakesPrompt: true,
            yieldLimit: 25,
            execLimit: null,
            debugging: Boolean(debugging),
            breakpoints: debugging ? debugging.breakpoints : function () { return true; },
            __future__: Sk.python3
        });
        return Sk.misceval.asyncToPromise(function () {
            return Sk.importMainWithBody('<brickwright>', false, code, true);
        }, debugging ? debugging.handlers : undefined);
    }
`;

/** Console JS: legacy prompt replay, awaited entry, and versioned codeRun tasks. */
export const JAVASCRIPT_WORKER_SOURCE = CRISPLIB_WORKER_SOURCE + '\n' + WORKER_START + JAVASCRIPT_BODY + WORKER_END;

/** Build the existing Skulpt interpreter's console worker from lazily loaded sources. */
export const createPythonWorkerSource = ({core, stdlib}) => {
    if (typeof core !== 'string' || typeof stdlib !== 'string') throw new Error('Skulpt sources must be text.');
    return `${core}\n;\n${stdlib}\n;\n${CRISPLIB_WORKER_SOURCE}\n${CRISPLIB_SKULPT_SOURCE}\n${WORKER_START}` +
        `var createLineEventCore = ${createLineEventCore.toString()};\n${PYTHON_BODY}${WORKER_END}`;
};

const CPC_BASIC_BODY = String.raw`
    async function execute(code) {
        const width = 640, height = 400;
        const surface = {width, height, style: {}};
        const context = {
            getImageData: () => ({data: new Uint8ClampedArray(width * height * 4)}),
            putImageData: image => {
                const pixels = image.data.slice();
                self.postMessage({type: 'frame', runId, width, height, pixels}, [pixels.buffer]);
            }
        };
        surface.getContext = () => context;
        // The upstream renderer only needs these DOM objects during construction.
        self.document = {getElementById: id => id === 'cpcCanvas' ? surface : {style: {}}};
        const canvas = new Canvas({aCharset: cpcBasicCharset});
        delete self.document;
        const noop = () => {};
        const keys = [];
        const clearKeys = () => { keys.length = 0; };
        keyboardControl = key => {
            if (typeof key === 'string' && key.length === 1 && keys.length < 64) keys.push(key);
        };
        const unavailableInput = () => { throw new Error('CPC key matrix and joystick access are unavailable in this profile.'); };
        const keyboard = {reset: clearKeys, clearInput: clearKeys, getKeyFromBuffer: () => keys.shift() || '',
            getKeyState: unavailableInput, getJoyState: unavailableInput};
        const noAudio = () => { throw new Error('CPCBasic audio is unavailable in this profile.'); };
        const sound = {reset: noop, resetQueue: noop, scheduler: noop, testCanQueue: () => true,
            sound: noAudio, setToneEnv: noAudio, setVolEnv: noAudio, release: noAudio, sq: () => 4};
        const variables = new Variables();
        const vm = new CpcVm({canvas, keyboard, sound, variables});
        vm.vmReset();

        const compiler = new CodeGeneratorJs({lexer: new BasicLexer(), parser: new BasicParser(),
            rsx: vm.rsx, bQuiet: true});
        const compiled = compiler.generate(code.replace(/\r\n?/g, '\n'), variables);
        if (compiled.error) throw new Error(compiled.error.shortMessage || compiled.error.message);
        const run = new Function('o', compiled.text);
        vm.clear();
        vm.vmReset4Run();
        vm.vmGotoLine(0);
        vm.vmSetStartLine(0);

        let lastFrameTime = 0;
        const present = (forceFrame = false) => {
            const now = Date.now();
            if (canvas.bNeedUpdate && (forceFrame || now - lastFrameTime >= 33)) {
                lastFrameTime = now;
                canvas.bNeedUpdate = false;
                canvas.fnCopy2Canvas();
            }
            const output = vm.sOut;
            vm.sOut = '';
            if (output) write(output.replace(/\r\n|\n\r|\r/g, '\n'));
        };
        while (!finished) {
            try {
                run(vm);
            } catch (error) {
                if (!error.hidden) {
                    present(true);
                    throw error;
                }
            }
            const stop = vm.vmGetStopObject();
            const ended = stop.sReason === 'end' || stop.sReason === 'stop';
            present(ended || stop.sReason === 'waitInput');
            if (ended) return;
            if (stop.sReason === 'waitInput') {
                const input = stop.oParas;
                do {
                    input.sInput = await ask(input.sMessage);
                    vm.print(input.iStream, input.sInput + (input.sNoCRLF ? '' : '\r\n'));
                    if (input.fnInputCallback()) break;
                    present();
                } while (!finished);
                present();
            } else if (stop.sReason === 'waitFrame' || stop.sReason === 'timer') {
                await new Promise(resolve => setTimeout(resolve, stop.sReason === 'timer' ? 0 :
                    Math.max(0, vm.vmGetTimeUntilFrame())));
            } else if (stop.sReason !== 'onError') {
                throw new Error('CPCBasic operation unavailable: ' + (stop.sReason || 'unexpected stop'));
            }
            vm.vmStop('', 0, true);
        }
    }
`;

export const createCpcBasicWorkerSource = async (base = document.baseURI, fetcher = globalThis.fetch) => {
    const directory = new URL('static/cpcbasic/', base);
    const files = ['Utils', 'Variables', 'BasicLexer', 'BasicParser', 'CodeGeneratorJs', 'Random', 'CpcVmRsx',
        'Canvas', 'cpcCharset', 'CpcVm'];
    const sources = await Promise.all(files.map(async file => {
        const response = await fetcher(new URL(file + '.js', directory));
        if (!response.ok) throw new Error('Could not load CPCBasic (' + file + ').');
        return response.text();
    }));
    return 'var global = self;\n' + sources.join('\n;\n') + '\n;\n' + WORKER_START + CPC_BASIC_BODY + WORKER_END;
};
