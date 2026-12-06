// SPDX-License-Identifier: BSD-3-Clause
// Interactive and scriptable CLI debugger for compiled CrispBASIC native programs.
import {mkdtemp, readFile, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join, resolve} from 'node:path';
import {createInterface} from 'node:readline';
import {parseArgs} from 'node:util';
import {CompileError, compileSource} from './compiler/index.mjs';
import {buildCompiledC} from './compiler-targets.mjs';
import {createCompiledDebugSession, DEFAULT_DEBUG_PAGE_CELLS, MAX_DEBUG_PAGE_CELLS} from './compiled-debug-session.mjs';
import {encodeDebugCommand, MAX_DEBUG_COMMAND_BYTES, MAX_DEBUG_LINE, validateBreakpoints} from './debug-protocol.mjs';
import {sourceFromFileBytes} from './file-source.mjs';
import {SOURCE_LIMITS} from './source.mjs';

const MAX_TRANSCRIPT_BYTES = 8 * 1024 * 1024;
const MAX_WATCHES = 64;
const COMMAND_NAMES = Object.freeze({
    b: 'break', break: 'break', clear: 'clear', del: 'clear',
    c: 'continue', continue: 'continue', s: 'step', step: 'step',
    n: 'next', next: 'next', o: 'stepout', out: 'stepout', stepout: 'stepout',
    v: 'inspect', vars: 'inspect', inspect: 'inspect', p: 'print', print: 'print',
    arrays: 'arrays', dims: 'dims', page: 'page',
    w: 'watch', watch: 'watch', unwatch: 'unwatch', where: 'where', bt: 'where',
    l: 'list', list: 'list', q: 'quit', quit: 'quit', h: 'help', help: 'help'
});

function commandError(message) {
    return Object.assign(new Error(message), {code: 'debug-command'});
}

function validateInspectionCommand(cmd, payload) {
    try { encodeDebugCommand(cmd, payload); }
    catch (error) { throw commandError(error.message); }
}

function parseArrayElement(selector) {
    const match = /^([^\s()]+)\s*\(\s*(\d+(?:\s*,\s*\d+)*)\s*\)$/.exec(selector);
    if (!match) throw commandError('Expected an array name and literal decimal indices, such as grid%(1,2)');
    const element = {name: match[1], indices: match[2].split(',').map(Number)};
    validateInspectionCommand('inspectElement', element);
    return element;
}

function parseCommand(raw, lineKind = 'physical') {
    if (Buffer.byteLength(raw) >= MAX_DEBUG_COMMAND_BYTES)
        throw commandError(`Debug command must be shorter than ${MAX_DEBUG_COMMAND_BYTES} bytes`);
    const [name, ...rest] = raw.trim().split(/\s+/);
    const key = name.toLowerCase();
    if (!Object.hasOwn(COMMAND_NAMES, key)) throw commandError(`Unknown debug command "${name}"`);
    const verb = COMMAND_NAMES[key];
    if (verb === 'page') {
        const args = /^([^\s()]+(?:\s*\([^()]*\))?)(?:\s+(\S+))?$/.exec(rest.join(' '));
        if (!args) throw commandError('Expected page NAME [COUNT] or page NAME(i,j) [COUNT]');
        const [, selector, count] = args;
        const limit = count === undefined ? DEFAULT_DEBUG_PAGE_CELLS : Number(count);
        if (count !== undefined && (!/^\d+$/.test(count) || !Number.isSafeInteger(limit) || limit < 1 || limit > MAX_DEBUG_PAGE_CELLS))
            throw commandError(`Page count must be an integer from 1 to ${MAX_DEBUG_PAGE_CELLS}`);
        const element = selector.includes('(') ? parseArrayElement(selector) : null;
        if (!element) validateInspectionCommand('inspectElement', {name: selector, indices: [0]});
        return {verb, rest: [element?.name ?? selector], element, limit};
    }
    if (['print', 'watch', 'unwatch'].includes(verb)) {
        const selector = rest.join(' ');
        if (selector.includes('.')) {
            const parts = /^([^\s.]+)\.([^\s.]+)$/.exec(selector);
            if (!parts) throw commandError('Expected a scalar structure field, such as record.count%');
            const selection = {name: parts[1], field: parts[2]};
            validateInspectionCommand('inspectField', selection);
            return {verb, rest: [selector], selection};
        }
        if (/[()]/.test(selector)) {
            const element = parseArrayElement(selector);
            // Equivalent spellings share one watch slot and one transcript key.
            return {verb, rest: [`${element.name}(${element.indices.join(',')})`], selection: element};
        }
    }
    const required = ['break', 'print', 'watch', 'dims'].includes(verb);
    const optional = ['clear', 'unwatch'].includes(verb);
    if (rest.length < (required ? 1 : 0) || rest.length > (required || optional ? 1 : 0))
        throw commandError(`Invalid arguments for debug command "${name}"`);
    if (verb === 'dims') validateInspectionCommand('inspectArray', {name: rest[0]});
    const maxLine = lineKind === 'basic' ? SOURCE_LIMITS.maxBasicLine : MAX_DEBUG_LINE;
    if (['break', 'clear'].includes(verb) && rest.length &&
        (!/^[0-9]+$/.test(rest[0]) || !Number.isSafeInteger(Number(rest[0])) ||
            Number(rest[0]) < 1 || Number(rest[0]) > maxLine))
        throw commandError(`${lineKind === 'basic' ? 'BASIC breakpoint' : 'Breakpoint'} line must be an integer from 1 to ${maxLine}`);
    return {verb, rest};
}

const HELP = `Usage: crispbasic debug program.bas [options]

Compile a BBC BASIC program with source-level debug hooks (native POSIX C99)
and run an interactive or scripted debugging session.

  --break LINE        Set an initial breakpoint in the selected kind (repeatable)
  --line-kind KIND    Break/clear use physical (default) or basic line numbers
  --commands LIST     Semicolon-separated debug commands (non-interactive)
  --input FILE        Supply program stdin bytes from a file
  --allow-file-io     Opt in to native managed file I/O
  --cc PATH           C compiler executable (passed without a shell)
  --timeout MS        Compilation and debug session timeout (default 30000 ms each)
  --json              Emit machine-readable session transcript as JSON
  --help              Show this help

Interactive commands:
  b, break LINE       Add a breakpoint in the selected line-number kind
  clear [LINE]        Remove one breakpoint or all breakpoints
  c, continue         Resume execution until next breakpoint or exit
  s, step             Step into the next statement
  n, next             Step over PROC/FN calls
  o, out, stepout     Step out of the current PROC/FN
  v, vars, inspect    Inspect live defined scalar variables
  p, print VAR        Read a scalar, array element grid%(1,2), or field record.count%
  arrays              List dimensioned ordinary arrays visible at this stop
  dims NAME           Show the inclusive upper bound of each array dimension
  page NAME [COUNT]   Show up to COUNT cells (default ${DEFAULT_DEBUG_PAGE_CELLS}, maximum ${MAX_DEBUG_PAGE_CELLS})
                      Use page NAME(i,j) [COUNT] to start at specific indices
  w, watch VAR        Auto-display VAR at every subsequent stop
  unwatch [VAR]       Remove one watch or all watches
  where, bt           Show current source file, line, call depth, and text
  l, list             Show source lines around the current stop
  q, quit             Terminate the debugged program
  h, help             Show command help

Limits: 64 breakpoints, 64 watches, commands below 2048 UTF-8 bytes,
and 8 MiB of accumulated stop, snapshot and watch payloads.
BASIC lines range from 1 to ${SOURCE_LIMITS.maxBasicLine}; unnumbered source uses
its automatically assigned BASIC numbers. Source listings retain physical rows.
Malformed scripts fail before compilation. SIGINT/SIGTERM clean up the session.
`;

function formatListing(sourceLines, currentLine, breakpoints) {
    const start = Math.max(1, currentLine - 2);
    const end = Math.min(sourceLines.length, currentLine + 2);
    const out = [];
    for (let ln = start; ln <= end; ln++) {
        const mark = ln === currentLine ? '->' : '  ';
        const bp = breakpoints.has(ln) ? '*' : ' ';
        out.push(`${mark}${bp} ${String(ln).padStart(4)} | ${sourceLines[ln - 1]}`);
    }
    return out.join('\n') + '\n';
}

export async function runDebugCli(
    args,
    {
        writeOut = text => process.stdout.write(text),
        writeError = text => process.stderr.write(text),
        stdin = process.stdin,
        onSession = () => {}
    } = {}
) {
    const json = args.includes('--json');
    let dir;
    let session;
    let activeControl = false;
    let interruptedBy = null;
    const cancellation = new AbortController();
    const cancel = () => {
        cancellation.abort();
        if (session) void session.terminate().catch(() => {});
    };
    const onInterrupt = () => { interruptedBy ||= 'SIGINT'; cancel(); };
    const onTerminate = () => { interruptedBy ||= 'SIGTERM'; cancel(); };
    try {
        const {values, positionals} = parseArgs({
            args,
            strict: true,
            allowPositionals: true,
            options: {
                break: {type: 'string', multiple: true},
                'line-kind': {type: 'string'},
                commands: {type: 'string'},
                input: {type: 'string'},
                'allow-file-io': {type: 'boolean'},
                cc: {type: 'string'},
                timeout: {type: 'string'},
                json: {type: 'boolean'},
                help: {type: 'boolean'}
            }
        });
        if (values.help) {
            writeOut(HELP);
            return {status: 'help'};
        }
        if (positionals.length !== 1) throw new Error('Expected one .bas source file. Use debug --help.');
        if (process.platform === 'win32')
            throw new Error('Compiled debug sessions require a POSIX host; Windows CRT pipe inheritance is not supported');

        const timeoutMs = values.timeout === undefined ? 30000 : Number(values.timeout);
        if (!Number.isSafeInteger(timeoutMs) || timeoutMs < 1 || timeoutMs > 3600000)
            throw new Error('--timeout must be an integer from 1 to 3600000');

        const lineKind = values['line-kind'] ?? 'physical';
        if (!['physical', 'basic'].includes(lineKind))
            throw new Error('--line-kind must be physical or basic');
        const breakpointOptions = {lineKind};

        const breakpoints = new Set();
        for (const raw of values.break || []) {
            const ln = Number(raw);
            if (!/^[0-9]+$/.test(raw) || !Number.isSafeInteger(ln) || ln < 1)
                throw new Error(`--break must be a positive integer line number, got "${raw}"`);
            breakpoints.add(ln);
        }
        validateBreakpoints([...breakpoints], breakpointOptions);
        let breakpointsChanged = breakpoints.size > 0;
        const scripted = values.commands !== undefined
            ? values.commands.split(';').map(s => s.trim()).filter(Boolean)
            : null;
        // Refuse malformed scripts before compiling or running user code.
        scripted?.forEach(command => parseCommand(command, lineKind));

        process.on('SIGINT', onInterrupt);
        process.on('SIGTERM', onTerminate);
        activeControl = true;
        onSession({cancel});

        const filename = resolve(positionals[0]);
        const rawBytes = await readFile(filename);
        const source = sourceFromFileBytes(rawBytes);
        if (source instanceof Uint8Array) {
            throw new CompileError(
                'tokenized .bbc binaries use the interpreter format; supply plain-text .bas source to debug',
                null,
                filename,
                'invalid-source-type'
            );
        }
        const sourceLines = source.replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n');
        const programInput = values.input ? await readFile(resolve(values.input)) : '';

        const compiled = compileSource(source, {
            filename,
            target: 'native',
            debug: true,
            allowFileIO: !!values['allow-file-io']
        });
        // The compiler owns BASIC-to-editor mapping, including numbered blank
        // separators. Listings always show physical rows, even in BASIC mode.
        const listingBreakpoints = () => lineKind === 'basic'
            ? new Set([...breakpoints].map(line => compiled.sourceMap[line]))
            : breakpoints;
        const stopMessage = stop => lineKind === 'basic'
            ? `Stopped (${stop.reason}) at BASIC line ${stop.basicLine} (physical line ${stop.line}, depth ${stop.depth})\n`
            : `Stopped (${stop.reason}) at line ${stop.line} (depth ${stop.depth})\n`;

        dir = await mkdtemp(join(tmpdir(), 'crispbasic-debug-cli-'));
        const cPath = join(dir, 'program.c');
        const exePath = join(dir, 'program');
        await writeFile(cPath, compiled.c);
        await buildCompiledC({
            sourcePath: cPath,
            target: 'native',
            output: exePath,
            cc: values.cc,
            timeoutMs,
            signal: cancellation.signal
        });

        cancellation.signal.throwIfAborted();
        session = createCompiledDebugSession(exePath, {input: programInput, timeoutMs});
        const stops = [];
        const snapshots = [];
        const watches = new Map();
        const watchHistory = [];
        let transcriptBytes = 0;
        const chargeTranscript = bytes => {
            if (bytes > MAX_TRANSCRIPT_BYTES - transcriptBytes)
                throw Object.assign(new RangeError(`Debug transcript exceeded ${MAX_TRANSCRIPT_BYTES} bytes`),
                    {code: 'debug-transcript-limit'});
            transcriptBytes += bytes;
        };
        const record = (entries, value) => {
            chargeTranscript(Buffer.byteLength(JSON.stringify(value)));
            entries.push(value);
        };

        const readSelection = selection => selection.field === undefined
            ? session.inspectElement(selection.name, selection.indices)
            : session.inspectField(selection.name, selection.field);

        const emitWatches = async stop => {
            if (!watches.size) return;
            const entry = {line: stop.line, depth: stop.depth, values: Object.create(null)};
            chargeTranscript(Buffer.byteLength(JSON.stringify(entry)));
            let scalars, separatorBytes = 0;
            for (const [name, selection] of watches) {
                let hit;
                if (selection) hit = await readSelection(selection);
                else {
                    scalars ??= new Map((await session.inspect()).map(v => [v.name, v]));
                    hit = scalars.get(name);
                }
                const value = hit ? {kind: hit.kind, value: hit.value} : null;
                // Bound the combined entry as each separate response arrives.
                chargeTranscript(separatorBytes + Buffer.byteLength(JSON.stringify(name)) + 1 +
                    Buffer.byteLength(JSON.stringify(value)));
                separatorBytes = 1;
                entry.values[name] = value;
                if (!json) {
                    writeOut(`  watch ${name} = ${hit ? `${JSON.stringify(hit.value)} (${hit.kind})` : '(undefined)'}\n`);
                }
            }
            watchHistory.push(entry);
        };

        let rl = null;
        let lineIterator = null;
        let sessionFinished = false;
        const completion = session.waitForExit();
        // A timeout or transport failure must release an idle command prompt.
        // Observe both outcomes immediately, even while readline is waiting.
        const closePrompt = () => { sessionFinished = true; rl?.close(); };
        completion.then(closePrompt, closePrompt);
        let currentStop = null;
        try { currentStop = await session.waitForStop(); }
        catch {
            // Empty and comment-only programs can finish before any debug hook.
            // Normal completion still carries its real exit status; transport
            // failures remain rejections of the independently observed exit.
            await completion;
        }
        if (currentStop) {
            record(stops, currentStop);
            if (!json) {
                writeOut(stopMessage(currentStop));
            }
        }
        if (currentStop && !scripted) {
            rl = createInterface({input: stdin, crlfDelay: Infinity});
            lineIterator = rl[Symbol.asyncIterator]();
            if (sessionFinished) rl.close();
        }

        const nextCommand = async () => {
            if (scripted) return scripted.length ? scripted.shift() : 'continue';
            if (!json) writeOut('(cbdbg) ');
            const next = await lineIterator.next();
            return next.done ? (sessionFinished ? null : 'quit') : next.value.trim();
        };

        try {
            let running = currentStop !== null;
            while (running) {
                const rawCmd = await nextCommand();
                if (rawCmd === null) break;
                if (!rawCmd) continue;
                let verb, rest, element, selection, limit;
                try {
                    ({verb, rest, element, selection, limit} = parseCommand(rawCmd, lineKind));
                    if (verb === 'break') {
                        const selected = new Set(breakpoints);
                        selected.add(Number(rest[0]));
                        validateBreakpoints([...selected], breakpointOptions);
                    }
                    if (verb === 'watch' && !watches.has(rest[0]) && watches.size >= MAX_WATCHES)
                        throw commandError(`At most ${MAX_WATCHES} variable watches are supported`);
                }
                catch (error) {
                    if (scripted) throw error;
                    writeError(`${error.message}\n`);
                    continue;
                }

                // The program is paused. Send one replacement before it runs, even
                // when a pasted command list edits the set many times at this stop.
                if (breakpointsChanged && ['step', 'next', 'stepout', 'continue'].includes(verb)) {
                    session.setBreakpoints([...breakpoints], breakpointOptions);
                    breakpointsChanged = false;
                }
                if (verb === 'h' || verb === 'help') {
                    if (!json) writeOut(HELP);
                } else if (verb === 'b' || verb === 'break') {
                    const ln = Number(rest[0]);
                    breakpoints.add(ln);
                    breakpointsChanged = true;
                    if (!json) writeOut(`Breakpoint set at ${lineKind === 'basic' ? 'BASIC ' : ''}line ${ln}\n`);
                } else if (verb === 'clear' || verb === 'del') {
                    if (rest[0]) {
                        const ln = Number(rest[0]);
                        breakpoints.delete(ln);
                    } else {
                        breakpoints.clear();
                    }
                    breakpointsChanged = true;
                    if (!json) writeOut(`${lineKind === 'basic' ? 'BASIC breakpoints' : 'Breakpoints'} updated\n`);
                } else if (verb === 'v' || verb === 'vars' || verb === 'inspect') {
                    const vars = await session.inspect();
                    record(snapshots, {line: currentStop.line, depth: currentStop.depth, variables: vars});
                    if (!json) {
                        if (!vars.length) writeOut('(no defined scalar variables)\n');
                        for (const v of vars) writeOut(`  ${v.name} = ${JSON.stringify(v.value)} (${v.kind})\n`);
                    }
                } else if (verb === 'p' || verb === 'print') {
                    const target = rest[0];
                    let hit;
                    if (selection) {
                        const value = await readSelection(selection);
                        hit = value && {name: target, ...value};
                    } else {
                        hit = (await session.inspect()).find(v => v.name === target);
                    }
                    record(snapshots, {line: currentStop.line, depth: currentStop.depth, query: target, variable: hit ?? null});
                    if (!json) {
                        writeOut(`  ${target} = ${hit ? `${JSON.stringify(hit.value)} (${hit.kind})` : '(undefined)'}\n`);
                    }
                } else if (verb === 'arrays') {
                    const arrays = await session.listArrays();
                    record(snapshots, {line: currentStop.line, depth: currentStop.depth, arrays});
                    if (!json) {
                        if (!arrays.length) writeOut('(no dimensioned arrays)\n');
                        for (const name of arrays) writeOut(`  ${name}\n`);
                    }
                } else if (verb === 'dims') {
                    const name = rest[0];
                    const upperBounds = await session.inspectArray(name);
                    record(snapshots, {line: currentStop.line, depth: currentStop.depth, name, upperBounds});
                    if (!json) writeOut(upperBounds === null ? `  ${name} = (unavailable)\n` :
                        `  DIM ${name}(${upperBounds.join(',')})\n`);
                } else if (verb === 'page') {
                    const name = rest[0];
                    const startIndices = element?.indices ?? null;
                    const page = await session.inspectArrayPage(name, startIndices, limit);
                    record(snapshots, {line: currentStop.line, depth: currentStop.depth, name, startIndices, limit, page});
                    if (!json && page) {
                        writeOut(`  DIM ${name}(${page.upperBounds.join(',')})\n`);
                        for (const {indices, value} of page.cells) {
                            const displayed = value ? `${JSON.stringify(value.value)} (${value.kind})` : '(unavailable)';
                            writeOut(`  ${name}(${indices.join(',')}) = ${displayed}\n`);
                        }
                        writeOut(page.nextIndices ? `  Continue with page ${name}(${page.nextIndices.join(',')}) ${limit}\n` :
                            '  End of array\n');
                    } else if (!json) {
                        const selector = element ? `${name}(${startIndices.join(',')})` : name;
                        writeOut(`  ${selector} = (unavailable)\n`);
                    }
                } else if (verb === 'w' || verb === 'watch') {
                    const target = rest[0];
                    watches.set(target, selection);
                    if (!json) writeOut(`Watching ${target}\n`);
                } else if (verb === 'unwatch') {
                    if (rest[0]) watches.delete(rest[0]);
                    else watches.clear();
                    if (!json) writeOut('Watches updated\n');
                } else if (verb === 'where' || verb === 'bt') {
                    const text = sourceLines[currentStop.line - 1] ?? '';
                    if (!json) {
                        writeOut(`${filename}:${currentStop.line} (BASIC line ${currentStop.basicLine}, depth ${currentStop.depth}): ${text}\n`);
                    }
                } else if (verb === 'l' || verb === 'list') {
                    if (!json) writeOut(formatListing(sourceLines, currentStop.line, listingBreakpoints()));
                } else if (verb === 's' || verb === 'step' || verb === 'n' || verb === 'next' || verb === 'o' || verb === 'out' || verb === 'stepout') {
                    const action = verb === 's' || verb === 'step'
                        ? () => session.step()
                        : verb === 'n' || verb === 'next'
                            ? () => session.next()
                            : () => session.stepOut();
                    try {
                        currentStop = await action();
                    } catch {
                        await completion;
                        running = false;
                        continue;
                    }
                    record(stops, currentStop);
                    if (!json) writeOut(stopMessage(currentStop));
                    await emitWatches(currentStop);
                } else if (verb === 'c' || verb === 'continue') {
                    session.continue();
                    try {
                        currentStop = await session.waitForStop();
                    } catch {
                        await completion;
                        running = false;
                        continue;
                    }
                    record(stops, currentStop);
                    if (!json) writeOut(stopMessage(currentStop));
                    await emitWatches(currentStop);
                } else if (verb === 'q' || verb === 'quit') {
                    await session.terminate();
                    running = false;
                }
            }
        } finally {
            if (rl) { rl.close(); stdin.pause(); }
        }

        const exitInfo = await completion;
        const result = {
            schemaVersion: 1,
            status: exitInfo.terminated ? 'terminated' :
                (exitInfo.exitCode === 0 && exitInfo.signal === null ? 'completed' : 'error'),
            filename,
            breakpointLineKind: lineKind,
            stops,
            snapshots,
            watches: watchHistory,
            exitCode: exitInfo.exitCode,
            signal: exitInfo.signal,
            ...(interruptedBy ? {interruptedBy} : {}),
            stdout: exitInfo.stdout.toString('latin1'),
            stderr: exitInfo.stderr.toString('utf8')
        };
        if (!process.exitCode && interruptedBy) process.exitCode = interruptedBy === 'SIGINT' ? 130 : 143;
        else if (!process.exitCode && result.status === 'error') process.exitCode = exitInfo.exitCode || 1;
        if (json) {
            writeOut(`${JSON.stringify(result)}\n`);
        } else {
            if (result.stdout) writeOut(`--- Program Output ---\n${result.stdout}`);
            if (result.stderr) writeError(result.stderr);
            writeOut(`Exited (code=${result.exitCode}${result.status === 'terminated' ? ', terminated' : ''})\n`);
        }
        return result;
    } catch (error) {
        if (!process.exitCode) process.exitCode = interruptedBy === 'SIGINT' ? 130 : interruptedBy === 'SIGTERM' ? 143 : 1;
        if (json) {
            writeOut(`${JSON.stringify({schemaVersion: 1, status: 'error', ...(interruptedBy ? {interruptedBy} : {}),
                error: {code: error.code || 'debug-error', message: error.message}})}\n`);
        } else {
            writeError(`${error.message}\n`);
        }
        return {status: 'error', error};
    } finally {
        try {
            if (session) await session.dispose();
            if (dir) await rm(dir, {recursive: true, force: true});
        } finally {
            if (activeControl) {
                process.removeListener('SIGINT', onInterrupt);
                process.removeListener('SIGTERM', onTerminate);
                onSession(null);
            }
        }
    }
}
