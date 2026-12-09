// SPDX-License-Identifier: BSD-3-Clause
// Headless legs of the BASIC example sweep (scripts/basic-example-sweep.mjs):
// run one BBC-dialect listing through each Code-tab BASIC profile whose
// runtime works in Node, with a scripted key/line story, and classify the
// outcome. Every leg uses the same engine and entry point as the app.
import {readFile} from 'node:fs/promises';
import {VduDecoder} from 'bw-board/vdu-decoder.js';
import {BbcZ80Runner} from 'bw-board/bbc-z80-runner.js';
import {BasicMachineRunner} from 'bw-board/basic-machine-runner.js';
import {editBasicLineNumbers} from '../../overlay/scratch-gui/src/lib/basic-line-numbers.js';
import {bbcTextHost} from '../../overlay/scratch-gui/src/lib/bbc-z80-text-host.js';
import {basicDialectRefusal} from '../../overlay/scratch-gui/src/lib/basic-dialect-check.js';
import {explainCompileRefusal} from '../../overlay/scratch-gui/src/lib/crispbasic-compiler.js';

const ROOT = new URL('../../', import.meta.url);
const statics = new URL('overlay/scratch-gui/static/', ROOT);
const bytes = async path => new Uint8Array(await readFile(new URL(path, statics)));

// Key/line stories. Each chunk is delivered after the previous one, spaced in
// the leg's own clock. Programs end on Q, so a clean exit proves that keys
// reached INKEY$/GET/INPUT.
export const STORIES = {
    biorhythms: ['01/01/2000\r', '09/12/2026\r', 'r', '01/01/2001\r', '01/02/2001\r', 'q'],
    bugzap: ['d', 'd', ' ', 'a', ' ', 'r', 'q'],
    clock: ['12\r', '30\r', '00\r', 'x', 'q'],
    dodgems: ['d', 's', 'a', 'w', 'q'],
    gomoku: ['d', 'd', 's', ' ', 'q'],
    greeter: [' ', 'Ada\r', '1', 'hello\r', 'q', 'q\r', 'q'],
    intro: [' ', 'n\r', 'q\r', 'q'],
    island: ['x', 'q'],
    keyboard: ['t', 'h', 'e', 'Q', 'q'],
    marslander: ['w', 'a', 'd', 'q'],
    message: [' ', ' ', 'q'],
    patterns: ['n', 'r', 'q'],
    piano: ['a', 's', 'd', 'q'],
    planets: ['x', 'q'],
    rivergame: ['c', '1', 'q'],
    sketch: ['d', 'p', 'd', '2', 's', 'q'],
    solver: ['d', ' ', 'b', 'e', 'p', 'q'],
    turtle: ['F 100\r', 'R 90\r', 'F 50\r', 'Q\r', 'q']
};
export const storyFor = id => STORIES[id] ?? [' ', 'q', 'q\r'];

/** What the in-app VDU preview (vdu-terminal.jsx) cannot render, plus what a
 * program asked of the screen at all. Mirrors that component's switch. */
export function vduSummary (text) {
    const decoder = new VduDecoder();
    const unsupported = new Set();
    const used = new Set();
    let cx = 0, cy = 0;
    for (let i = 0; i < text.length; i++) {
        for (const ev of decoder.push(text.charCodeAt(i))) {
            if (ev.type === 'char') {
                if (cx < 0 || cx >= 40 || cy < 0 || cy >= 16) unsupported.add('text outside 40x16');
                cx = (cx + 1) % 40; if (cx === 0) cy++;
            } else if (ev.type === 'newline') cy++;
            else if (ev.type === 'cr') cx = 0;
            else if (ev.type === 'cls' || ev.type === 'mode') { cx = 0; cy = 0; used.add(ev.type === 'mode' ? `MODE ${ev.n}` : 'CLS'); }
            else if (ev.type === 'tab') { cx = ev.x; cy = ev.y; }
            else if (ev.type === 'home') { cx = 0; cy = 0; }
            else if (['move', 'draw', 'plot'].includes(ev.type)) {
                const family = ev.mode & ~7, action = ev.mode & 3;
                used.add('graphics');
                if (action && (![0, 64, 80, 96].includes(family) || action === 2)) unsupported.add(`PLOT ${ev.mode}`);
            } else if (ev.type === 'gcol') {
                used.add('GCOL');
                if (ev.mode) unsupported.add(`GCOL ${ev.mode}`);
            } else if (ev.type === 'colour') used.add('COLOUR');
            else if (ev.type === 'vdu' && ![0, 4, 6].includes(ev.code)) unsupported.add(`VDU ${ev.code}`);
        }
    }
    return {used: [...used].sort(), unsupported: [...unsupported].sort()};
}

const printable = text => text.replace(/\x1b\[[0-9;]*[A-Za-z]/g, '').replace(/[^\x20-\x7e\n]/g, '').replace(/\n{2,}/g, '\n').trim();

/** CrispBASIC (in app): the restricted BBCSDL WASM session in a Node worker. */
export async function runInApp (source, {id, timeoutMs = 8000, gapMs = 350} = {}) {
    const {createWasmSession} = await import(new URL('packages/crisp-basic/src/wasm-session.mjs', ROOT));
    const story = [...storyFor(id)];
    const requests = [];
    const session = createWasmSession({timeoutMs, onEvent: event => {
        if (event.type === 'input') requests.push(event.method);
    }});
    const done = session.run(source, {filename: `${id}.bas`, interactive: true});
    let fed = 0;
    const timer = setInterval(() => {
        if (!story.length) return;
        try { session.writeInput(story.shift()); fed++; } catch { /* run ended */ }
    }, gapMs);
    const result = await done.finally(() => clearInterval(timer));
    const vdu = vduSummary(result.text || '');
    const base = {output: printable(new VduDecoderText(result.text || '').text).slice(-400), vdu, inputs: [...new Set(requests)]};
    if (result.status === 'completed') return {...base, status: story.length ? 'ok-early' : 'ok', keysConsumed: fed};
    if (result.status === 'error') {
        return {...base, status: 'error', error: `${result.error.message} (line ${result.error.line ?? '?'})`};
    }
    if (result.status === 'timeout') return {...base, status: 'timeout', keysConsumed: fed};
    return {...base, status: result.status, error: result.error?.message};
}

class VduDecoderText {
    constructor (raw) {
        const decoder = new VduDecoder();
        let text = '';
        for (let i = 0; i < raw.length; i++) {
            for (const ev of decoder.push(raw.charCodeAt(i))) {
                if (ev.type === 'char') text += ev.char;
                else if (ev.type === 'newline') text += '\n';
            }
        }
        this.text = text;
    }
}

/** BBC BASIC (Z80) on the Z80 bench: BBCBASIC.COM over the CP/M BDOS shim,
 * numbered exactly as the importer numbers an unnumbered buffer. */
export async function runZ80 (source, {id, textHost = true, maxSteps = 120_000_000, gapSteps = 3_000_000} = {}) {
    const com = await bytes('roms/bbcbasic.com');
    const numbered = /^\s*[+-]?\d/m.test(source) ? source : editBasicLineNumbers(source.replace(/\r\n?/g, '\n'), true);
    const runner = new BbcZ80Runner({com});
    if (textHost) bbcTextHost(runner, {interactive: true});
    runner.start(numbered, {maxSteps, inputs: []});
    const story = [...storyFor(id)];
    let result;
    let sinceKey = 0;
    do {
        result = runner.pump(250_000);
        if (runner.phase === 'running') {
            sinceKey += 250_000;
            if (sinceKey >= gapSteps && story.length) {
                for (const ch of story.shift()) runner._keys.push(ch.charCodeAt(0));
                sinceKey = 0;
            }
        }
    } while (!result.done);
    const output = printable(result.output);
    const error = /^(.*?) at line (\d+)$/m.exec(output) ||
        /^(Sorry|Mistake|Syntax error|No such [A-Z]+|Bad call|Escape|Missing .*|Type mismatch|Not in a .*|No room)$/m.exec(output);
    const vdu = vduSummary(runner.rawOutput.slice(runner._runMark > 0 ? runner._runMark : 0));
    const base = {output: output.slice(-400), vdu, ignored: runner.bbcTextHost?.ignored ?? []};
    if (error) return {...base, status: 'error', error: error[0]};
    if (result.reason === 'budget') return {...base, status: 'timeout', error: `still running after ${maxSteps} Z80 instructions`};
    return {...base, status: story.length ? 'ok-early' : 'ok'};
}

/** 6502 BASIC (Microsoft BASIC on the Eater 6502): the importer's dialect
 * guard first, then the ROM exactly as before when the guard admits it. */
export async function runEater (source, {id, guard = true} = {}) {
    if (guard) {
        const refusal = basicDialectRefusal(source, 'ms', '6502 BASIC (Microsoft)');
        if (refusal) return {status: 'refused', error: refusal.message, output: ''};
    }
    const rom = await bytes('roms/basic.rom');
    const runner = new BasicMachineRunner({rom}).start(source, {maxMs: 8000, inputs: storyFor(id)});
    const result = runner.runToCompletion();
    const output = printable(result.output);
    const error = /\?[A-Z]{2} ERROR(?: IN \d+)?/.exec(output);
    return {status: error ? 'error' : result.reason === 'budget' ? 'timeout' : 'ok', error: error?.[0],
        output: output.slice(-300)};
}

/** CrispBASIC CPC (open ROMs): the chips CPC 6128 with CrispBASIC CPC typed in. */
export async function runCpc (source, {id, frames = 900, gapFrames = 60} = {}) {
    const {createRetroSession} = await import('../../overlay/scratch-gui/src/lib/retro-chips.js');
    const {default: create} = await import(new URL('chips/bw-chips.mjs', statics).href);
    const core = await create();
    const roms = {os: await bytes('cpc-open/cpc-firmware.rom'), basic: await bytes('cpc-open/crispbasic-cpc.rom'), amsdos: null,
        upper: [{slot: 1, bytes: await bytes('cpc-open/crispbasic-cpc-asm.rom')}]};
    let tick = null;
    let session;
    try {
        session = await createRetroSession({profile: 'crispbasic-cpc', roms, core, audio: false, source,
            schedule: fn => { tick = fn; return 1; }, unschedule: () => {}});
    } catch (error) {
        return {status: 'refused', error: error.message, output: ''};
    }
    const charset = await readFile(new URL('cpcbasic/cpcCharset.js', statics), 'utf8');
    // eslint-disable-next-line no-eval
    const glyphs = eval(charset.match(/var cpcBasicCharset = (\[[\s\S]*?\]);/)[1]);
    const byRows = new Map(glyphs.slice(32, 127).map((g, i) => [g.join(','), String.fromCharCode(32 + i)]).reverse());
    const screen = () => Array.from({length: 25}, (_, row) => Array.from({length: 40}, (_, col) => byRows.get(
        Array.from({length: 8}, (_, line) => {
            const a = 0xC000 + line * 0x800 + row * 80 + col * 2;
            return (session.screen(a) & 0xF0) | (session.screen(a + 1) >> 4);
        }).join(',')) ?? ' ').join('').trimEnd()).join('\n');
    const story = [...storyFor(id)];
    const typed = text => {
        for (const ch of text) {
            const key = ch === '\r' ? 'Enter' : ch;
            session.keyDown(key); session.keyUp(key);
        }
    };
    const errorPattern = /^(.*(?:Sorry|Mistake|No such|Bad |Missing|Syntax|Escape|not available|Type mismatch|Not in a)[^\n]*)$/m;
    let error = null;
    let shown = '';
    for (let frame = 1; frame <= frames && !error; frame++) {
        tick();
        if (frame > 240 && frame % gapFrames === 0 && story.length) typed(story.shift());
        if (frame % 30 === 0) {
            const text = screen();
            error = errorPattern.exec(text)?.[1].trim() ?? null;
            if (text.replace(/\s/g, '').length > shown.replace(/\s/g, '').length) shown = text;
        }
    }
    session.stop();
    // The screen is decoded with the MODE 1 font; other modes show no text.
    return {status: error ? 'error' : shown.trim() ? 'ok' : 'unclear', error, output: printable(shown).slice(-400)};
}

/** The CrispBASIC compiler as the app calls it (prepareCompiledBasic): one
 * compile per target, with the refusal the app now shows. */
export async function compileFor (source, target, label) {
    const {compileSource} = await import(new URL('packages/crisp-basic/src/compiler/index.mjs', ROOT));
    try {
        compileSource(source, {target, filename: 'editor.bas'});
        return {status: 'compiles'};
    } catch (error) {
        const explained = explainCompileRefusal(error, {source, target, label});
        return {status: 'refused', code: error.code, raw: error.message, error: explained.message};
    }
}
