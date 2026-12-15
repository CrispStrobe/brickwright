#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
/**
 * Browser qualification of every Code example, per machine × language × profile.
 *
 *   node scripts/verify-code-example-matrix.mjs <url> [--shard i/n] [--route machine:language:profile]...
 *       [--limit N] [--offset N] [--out results.json] [--resume] [--cases cases.json] [--extra-cases more.json]
 *       [--ids id,id] [--timeout-scale X] [--max-load L] [--shots dir] [--shot-at S] [--verbose] [--trace]
 *       [--init-script file.js]
 *
 * The inventory is `node scripts/audit-code-example-coverage.mjs --cases` (run here
 * unless --cases names a saved copy). For every case this drives the real UI:
 * choose the machine, the language and the profile; load the example by id
 * from the Examples picker; check the editor holds that example's source; press
 * the route's Run; wait for output that appeared after Run (console or terminal
 * text, the Scratch say bubble or sprite state, LED or board state, a screen
 * canvas); press Stop. One result per case:
 *
 *   pass         fresh output observed after Run
 *   fail         reason ∈ never-started | empty-output | stale-output | wrong-route |
 *                error-diagnostic | timeout | not-offered (the id has no picker entry) | harness-error
 *   unavailable  the route is policy-gated, hardware-only or not configured in this
 *                build (its machine, language, profile or run action is absent or
 *                disabled before any example is loaded). Never counted as a pass.
 *
 * A route row gets a fresh page, and so does the case after any timeout or harness
 * error, so one case's failure does not cascade. Results are appended to
 * <out>.jsonl as they finish and written to <out> at the end.
 *
 * Uses the shared Chromium (PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH); never downloads one.
 */
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {cpus, loadavg} from 'node:os';
import {dirname, join, resolve} from 'node:path';
import {setTimeout as sleep} from 'node:timers/promises';
import {fileURLToPath} from 'node:url';
import {chromium} from 'playwright';
import {openCodeAfterProjectLoad} from './lib-code-actions.mjs';
import {codeLanguageRoutes} from '../overlay/scratch-gui/src/lib/bw-matrix/code-languages.js';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const GUI = join(ROOT, 'overlay/scratch-gui');

// ---------------------------------------------------------------- arguments
const argv = process.argv.slice(2);
const url = argv.find(arg => /^https?:/.test(arg));
const flag = name => argv.includes(`--${name}`);
const values = name => argv.flatMap((arg, index) => arg === `--${name}` ? [argv[index + 1]] : []);
const value = (name, fallback) => values(name).at(-1) ?? fallback;
assert.ok(url, 'Pass the Brickwright URL, e.g. http://127.0.0.1:59183/');
const [shardIndex, shardCount] = (value('shard', '1/1')).split('/').map(Number);
assert.ok(shardIndex >= 1 && shardIndex <= shardCount, '--shard i/n with 1 <= i <= n');
const routeFilters = values('route');
const idFilter = value('ids') ? new Set(value('ids').split(',')) : null;
const limit = value('limit') ? Number(value('limit')) : Infinity;
const offset = Number(value('offset', '0'));
const outPath = resolve(value('out', `code-example-matrix-${shardIndex}of${shardCount}.json`));
const shotDir = value('shots', join(dirname(outPath), 'shots'));
const timeScale = Number(value('timeout-scale', '1'));
const maxLoad = Number(value('max-load', '3'));
const maxLoadWait = Number(value('max-load-wait', '600')) * 1000;
const verbose = flag('verbose');

// ---------------------------------------------------------------- inventory
const readJson = path => JSON.parse(readFileSync(path, 'utf8'));
// gate-shapes-allow: git supplies this checkout's provenance, not a runtime; require a full commit and refuse resumed results from another revision below.
const sourceRevision = execFileSync('git', ['rev-parse', 'HEAD'], {cwd: ROOT, encoding: 'utf8'}).trim();
assert.match(sourceRevision, /^[0-9a-f]{40}$/, 'Git must identify the exact source revision.');
const inventory = value('cases') ? readJson(value('cases')) : JSON.parse(execFileSync(process.execPath,
    [join(ROOT, 'scripts/audit-code-example-coverage.mjs'), '--cases'], {cwd: ROOT, maxBuffer: 1 << 28,
        stdio: ['ignore', 'pipe', 'ignore']}).toString());
for (const extra of values('extra-cases')) inventory.push(...readJson(extra));
const routeKey = row => `${row.machine}:${row.language}:${row.profile}`;
const matchesRoute = row => !routeFilters.length || routeFilters.some(filter => {
    const key = routeKey(row);
    return key === filter || key.startsWith(`${filter}:`) || (filter.endsWith('*') && key.startsWith(filter.slice(0, -1)));
});
const selected = inventory.filter(matchesRoute).map(row => {
    // Older saved inventories carry only the public route ID.
    const route = row.language === 'basic' && !row.editorProfile ?
        codeLanguageRoutes(row.language, row.machine === 'stage' ? null : row.machine).find(item => item.id === row.profile) : null;
    return {
        ...row,
        ...(route?.editorProfile && {editorProfile: route.editorProfile, runAction: route.runAction}),
        examples: row.examples.filter(example => !idFilter || idFilter.has(example.id)).slice(offset, offset + limit)
    };
}).filter(row => row.examples.length);
// Balance shards by case count (largest rows first, each to the lightest shard).
const shards = Array.from({length: shardCount}, () => ({rows: [], cases: 0}));
for (const row of [...selected].sort((a, b) => b.examples.length - a.examples.length || routeKey(a).localeCompare(routeKey(b)))) {
    const lightest = shards.reduce((best, shard) => shard.cases < best.cases ? shard : best);
    lightest.rows.push(row);
    lightest.cases += row.examples.length;
}
const rows = shards[shardIndex - 1].rows.sort((a, b) => routeKey(a).localeCompare(routeKey(b)));

// ---------------------------------------------------------------- example sources
const library = await import(join(GUI, 'src/lib/code-example-library.js'));
const {asmExamplesFor} = await import(join(GUI, 'src/lib/bw-asm/examples.js'));
const sources = new Map(library.examplesForCode.map(example => [example.id, example.source]));
const robotGalleryExamples = new Map(library.examplesForCode.filter(example => example.origin === 'robots')
    .map(example => [example.id, example]));
const sourceFor = async (example, {language, machine}) => {
    if (typeof sources.get(example.id) === 'string') return sources.get(example.id);
    const asm = asmExamplesFor(machine).find(item => item.id === example.id);
    if (asm) return asm.source;
    if (example.program) {
        const path = join(GUI, 'examples', example.program);
        if (existsSync(path)) {
            const source = readFileSync(path, 'utf8');
            const authored = source.match(/^DEVICE\s+([\w-]+)/im)?.[1].toLowerCase();
            if (language === 'pseudocode' && machine !== 'stage' && authored && authored !== machine) {
                const {default: SB3Creator} = await import(join(GUI, 'src/lib/sb3-creator.js'));
                const result = SB3Creator.retargetPseudocode(source, machine);
                if (result.ok) return result.pseudocode;
            }
            return source;
        }
    }
    return null;
};
// A few distinctive lines that survive the editor's own normalisation (BASIC line
// numbers, DEVICE/PIN headers regenerated for the machine, comment headers).
const probeLines = source => {
    if (!source) return [];
    const lines = [...new Set(source.split('\n').map(line => line.replace(/\s+/g, ' ').trim())
        .map(line => line.replace(/^\d+\s+/, ''))
        .filter(line => line.length >= 6 && !/^(DEVICE|CLOCK|PIN|PART|#|;|\/\/|\/\*|\*|REM\b|'|--|\(\*|\{)/i.test(line)))];
    return lines.sort((a, b) => b.length - a.length).slice(0, 4).map(line => line.slice(0, 60));
};

// ---------------------------------------------------------------- route → UI mapping
// Language tabs and their "+" menu entries (pseudocode-importer.jsx languageRows,
// BW_OPTIONAL_LANGS and LANG_LABEL).
const LANGUAGE_NAMES = {
    pseudocode: ['Pseudocode', '🧩 Pseudo'], python: ['Python', '🐍 Py'], javascript: ['JavaScript', '🟨 JS'],
    c: ['C', '🔧 C'], basic: ['BASIC', '📺 BAS'], asm: ['ASM', '🔩 ASM'], micropython: ['micro:bit', 'MicroPython', '🤖 micro:bit', '🤖 Calliope', 'Calliope'],
    fe: ['fe (Lisp)', 'λ fe'], tcl: ['Tcl', '○ Tcl'], forth: ['Forth', '🔺 Forth'], cowgol: ['Cowgol', '🐄 Cowgol'],
    pascal: ['Pascal'], modula2: ['Modula-2'], fortran: ['Fortran'], occam: ['Occam'], algol68: ['Algol 68S'],
    'ack-em22': ['EM22'], 'ack-em44': ['EM44'], nqc: ['NQC'], sql: ['SQL'], logo: ['Logo']
};
const TRAINERS = {cp1: 'kosmos-cp1', cardiac: 'cardiac', kim1: 'kim1', microtronic: 'microtronic'};
const HARDWARE_PROFILES = new Set(['pico-usb']);
// Routes that compile on a server, boot a guest OS or a large emulator get longer.
const runBudget = row => {
    const {language, profile, machine} = row;
    if (/gwbasic|i8086-dos|ubasic|forth-cpm|sqlite-dos|guest-program|pdpv7|opense|gpascal/.test(profile) ||
        (['fe', 'forth', 'tcl'].includes(language) && profile === 'dos') || language === 'logo' && profile === 'guest-program') return 150000;
    if (profile.startsWith('ack:') || language === 'cowgol' || /^crispbasic-(em|pc86|msdos|cpm|riscv|spectrum)/.test(profile) ||
        /sdcc|smallerc|server|browser|direct-c|arduino|bbc-c|riscv|kim1|pico-(bbcbasic|piccolo|stefan|crispbasic)/.test(profile) ||
        ['asm', 'c', 'pascal', 'modula2', 'fortran', 'occam', 'algol68', 'ack-basic'].includes(language) ||
        machine === 'i8086' || machine === 'riscv32') return 90000;
    return 30000;
};

// ---------------------------------------------------------------- in-page monitor
// Installed once per page. start() snapshots the pre-Run state; read() reports
// what changed since start() and what was already there.
const MONITOR = () => {
    if (window.__bwMatrix) return;
    const OUTPUT = ['[data-testid=bw-serial-console]', '[data-testid=bw-code-output]', '[data-testid=bw-machine-terminal]',
        '[data-testid=bw-machine-console]', '[data-testid=bw-vdu-terminal]', '[data-testid=bw-controller-wasm-console]',
        '[data-testid=bw-controller-code-display]', '[data-testid=cardiac-output]', '[data-testid=bw-spike3-console]',
        '[data-testid=bw-microbit-serial]', '[data-testid=bw-makecode-serial]', '[data-testid=bw-arcade-serial]',
        '[data-testid$="-output"]', '[data-testid$="-console"]', '[data-testid$="-terminal"]', '[data-testid$="-stdout"]',
        '[data-testid=bw-sqlite-results]', '[data-testid=bw-arduboy-screen]', '[data-testid=native-benchmark-output]', '[data-testid=native-benchmark-stdout]', '.xterm-rows', '.xterm-screen',
        '[data-cp1-widget-slot]', '[data-testid^=bw-ctl-widget-]', '[data-bw-stage-dock]', '[data-kim1-display]',
        '[data-testid*=kim1][data-testid*=display]', '[data-testid*=microtronic][data-testid*=display]', '[data-testid=bw-debug-console]'
    ].join(',');
    const STATUS = /\b(booting|loading|compiling|assembling|building|linking|starting|connecting|downloading|fetching)\b|^· /i;
    const BANNER = /MicroPython v[\d.]+[^;]*;[^\n]*?with \S+|Type "help\(\)" for more information\.?|>>>|\bKIM>\s?[0-9A-F]{0,4}\s?[0-9A-F]{0,4}\s?[0-9A-F]{0,2}G?|\bKIM\b|^(READY\.?|Ready\.?|Ok|OK)$|\bA>|C:\\>|↵/g;
    const PROGRESS = /^(\s|·|compil|build|assembl|link|load|boot|start|running|run\b|stopp|wait|connect|prepar|download|fetch|queued|flash|reset|ready|idle|\.|…|⏳|■|▶|✓|•|\d+\s*%)/i;
    const ERROR = /\b(error|failed|failure|cannot|can't|unable|exception|panic|trap|fault|abort|undefined reference|not found|syntax)\b/i;
    const state = {active: false, fresh: [], progress: [], errors: [], led: new Map(), ledChanges: 0, vmChanges: 0,
        boardChanges: 0, baseline: null, samples: 0};
    const regionOf = node => {
        const element = node.nodeType === 1 ? node : node.parentElement;
        if (!element || element.closest('button,select,option,[data-testid=bw-code-examples-picker],.cm-editor,[role=tooltip]')) return null;
        const region = element.closest(OUTPUT);
        if (!region) return null;
        return region.getAttribute('data-testid') || region.getAttribute('data-bw-stage-dock') && `dock:${region.getAttribute('data-bw-stage-dock')}` ||
            region.className?.toString().split(' ')[0] || region.tagName.toLowerCase();
    };
    const textOf = node => node.nodeType === 3 ? node.data : node.nodeType === 1 && !['SCRIPT', 'STYLE'].includes(node.tagName) ?
        (node.innerText ?? node.textContent ?? '') : '';
    const note = (node, text) => {
        if (!state.active) return;
        const clean = String(text || '').replace(/\s+/g, ' ').trim();
        if (!clean) return;
        const region = regionOf(node);
        if (!region) return;
        // Dock and widget wrappers mount their own chrome (titles, "Machine: x ·
        // Running", Full screen). There only a text node changing counts, and
        // never the chrome's own wording.
        if (/^(dock:|bw-ctl-widget-)/.test(region) && (node.nodeType !== 3 ||
            /^(Controller|Serial|Full screen|Machine: .*|.*· (Running|Stopped|Paused|Idle|Ready))$/i.test(clean) ||
            /[⛶✎ⓘ]/.test(clean))) return;
        // Interpreter banners and bare prompts come from the machine, not the program.
        const program = clean.replace(BANNER, ' ').replace(/\s+/g, ' ').trim();
        if (!program || /^(K|KI)$/.test(program)) { if (state.progress.length < 20) state.progress.push({region, text: clean.slice(0, 160)}); return; }
        const entry = {region, text: clean.slice(0, 160), at: Math.round(performance.now() - state.startedAt)};
        if (ERROR.test(clean)) state.errors.length < 20 && state.errors.push(entry);
        // "STARTING ... 42" is a runtime banner followed by the program's output.
        // Judged line by line: a console showing "Starting the pause." and then
        // "Pause finished." is the program talking, not a status message.
        const progressLine = line => (PROGRESS.test(line) && line.length < 40) ||
            (STATUS.test(line) && !/\d/.test(line.replace(STATUS, '')));
        const lines = String(text).split('\n').map(line => line.replace(/\s+/g, ' ').trim()).filter(Boolean);
        if ((lines.length ? lines : [clean]).every(progressLine)) state.progress.length < 20 && state.progress.push(entry);
        else if (state.fresh.length < 60) state.fresh.push(entry);
    };
    new MutationObserver(records => {
        for (const record of records) {
            if (record.type === 'characterData') note(record.target, record.target.data);
            else for (const node of record.addedNodes) note(node, textOf(node));
        }
    }).observe(document.documentElement, {subtree: true, childList: true, characterData: true});
    const runtime = () => window.__brickwrightStore?.getState()?.scratchGui?.vm?.runtime;
    const boards = () => {
        const rt = runtime();
        return [window.__circuit?.board, rt?.bwRunBoard, rt?.circuitBoard].filter(Boolean);
    };
    const ledVector = () => {
        const out = {};
        for (const [index, board] of boards().entries()) {
            try {
                for (const id of board.getLeds?.() || []) out[`${index}:${id}`] = Number(board.ledBrightnessNow(id)) || 0;
            } catch { /* A board mid-reset. */ }
        }
        for (const face of document.querySelectorAll('wokwi-arduino-uno,wokwi-arduino-mega,wokwi-arduino-nano')) {
            out[`${face.tagName}:led13`] = face.led13 ? 1 : 0;
        }
        return out;
    };
    const vmVector = () => {
        try {
            return JSON.stringify((runtime()?.targets || []).map(target => [target.x, target.y, target.direction,
                target.currentCostume, target.size, target.visible, target.getCustomState?.('Scratch.looks')?.text ?? null,
                Object.values(target.variables || {}).map(variable => Array.isArray(variable.value) ?
                    variable.value.join('\u0001').slice(0, 200) : String(variable.value).slice(0, 80))]));
        } catch { return ''; }
    };
    const PROPS = ['value', 'brightness', 'values', 'text', 'angle', 'color', 'ledPower', 'led13', 'pixels', 'position', 'hue'];
    const boardVector = () => {
        const parts = [];
        for (const element of document.querySelectorAll('*')) {
            if (!element.tagName.startsWith('WOKWI-')) continue;
            parts.push(element.tagName + PROPS.map(key => {
                try {
                    const prop = element[key];
                    return prop === undefined ? '' : typeof prop === 'object' ? JSON.stringify(prop)?.slice(0, 200) : String(prop);
                } catch { return ''; }
            }).join('|'));
        }
        for (const node of document.querySelectorAll('[data-debug-pin-value],[data-segment-value],[data-led-state],[data-lit],[data-segments],[data-digit]')) {
            parts.push(node.getAttribute('data-debug-pin-value') ?? node.getAttribute('data-segments') ?? node.getAttribute('data-digit') ?? node.getAttribute('data-segment-value') ??
                node.getAttribute('data-led-state') ?? node.getAttribute('data-lit'));
        }
        return parts.join('\n');
    };
    const canvasHash = canvas => {
        try {
            const context = canvas.getContext('2d', {willReadFrequently: true});
            if (!context) return null;
            const {width, height} = canvas;
            if (!width || !height) return null;
            const data = context.getImageData(0, 0, width, height).data;
            let hash = 2166136261;
            const step = Math.max(4, Math.floor(data.length / 20000) * 4);
            for (let index = 0; index < data.length; index += step) hash = Math.imul(hash ^ data[index] ^ data[index + 1] << 8 ^ data[index + 2] << 16, 16777619);
            return hash >>> 0;
        } catch { return null; }
    };
    const canvases = () => [...document.querySelectorAll('canvas')].filter(canvas => canvas.offsetParent &&
        canvas.width * canvas.height >= 1000 && !canvas.closest('.blocklyWorkspace,.injectionDiv,[data-testid=bw-code-editor] .cm-editor'));
    // Canvases with a 2D context: hashed here. WebGL ones (the Scratch stage) are
    // tagged so the harness can compare element screenshots instead.
    const canvasVector = () => {
        const out = {};
        canvases().forEach((canvas, index) => {
            const key = canvas.getAttribute('data-retro-screen') || canvas.closest('[data-testid]')?.getAttribute('data-testid') || `canvas${index}`;
            const hash = canvasHash(canvas);
            if (hash === null) canvas.setAttribute('data-bw-matrix-gl', `${index}`);
            else out[`${key}#${index}`] = hash;
        });
        return out;
    };
    const outputText = () => [...document.querySelectorAll(OUTPUT)].filter(node => node.offsetParent || node.getClientRects().length)
        .map(node => (node.innerText || '').trim()).filter(Boolean).join('\n').slice(-2000);
    let timer = null;
    const sample = () => {
        state.samples++;
        const leds = ledVector();
        for (const [id, level] of Object.entries(leds)) {
            const before = state.led.get(id);
            if (before !== undefined && Math.abs(before - level) > 0.02) state.ledChanges++;
            if (before === undefined && state.baseline && !(id in state.baseline.leds) && level > 0.02) state.ledChanges++;
            state.led.set(id, level);
        }
        try {
            for (const target of runtime()?.targets || []) {
                const said = target.getCustomState?.('Scratch.looks')?.text;
                if (said && state.said.length < 8 && !state.said.includes(said)) state.said.push(String(said).slice(0, 80));
            }
        } catch { /* The VM is between projects. */ }
        const vm = vmVector();
        if (vm !== state.lastVm) { if (state.lastVm !== undefined) state.vmChanges++; state.lastVm = vm; }
        if (state.samples % 4 === 0) {
            const board = boardVector();
            if (board !== state.lastBoard) { if (state.lastBoard !== undefined) state.boardChanges++; state.lastBoard = board; }
        }
    };
    window.__bwMatrix = {
        start () {
            clearInterval(timer);
            Object.assign(state, {active: true, fresh: [], progress: [], errors: [], led: new Map(), ledChanges: 0,
                vmChanges: 0, boardChanges: 0, samples: 0, said: [], startedAt: performance.now(), lastVm: undefined, lastBoard: undefined});
            state.baseline = {leds: ledVector(), canvases: canvasVector(), text: outputText()};
            for (const [id, level] of Object.entries(state.baseline.leds)) state.led.set(id, level);
            state.lastVm = vmVector();
            state.lastBoard = boardVector();
            timer = setInterval(sample, 40);
            return {staleText: state.baseline.text.slice(-300), leds: Object.keys(state.baseline.leds).length};
        },
        read () {
            const now = canvasVector();
            const changedCanvases = Object.keys(now).filter(key => key in state.baseline.canvases ?
                state.baseline.canvases[key] !== now[key] : true);
            const text = outputText();
            return {fresh: state.fresh.slice(), progress: state.progress.slice(), errors: state.errors.slice(),
                said: state.said.slice(), ledChanges: state.ledChanges, vmChanges: state.vmChanges, boardChanges: state.boardChanges,
                changedCanvases, staleText: state.baseline.text.slice(-300), text: text.slice(-600),
                litLeds: [...state.led].filter(([, level]) => level > 0.02).map(([id]) => id).slice(0, 12)};
        },
        stop () { state.active = false; clearInterval(timer); }
    };
};

// ---------------------------------------------------------------- UI helpers
const quick = {timeout: 4000};
const editor = page => page.getByTestId('bw-code-editor');
const diagnostics = page => page.evaluate(() => {
    try { return JSON.parse(sessionStorage.getItem('bw-diagnostic-session-v1') || '[]'); } catch { return []; }
});
const lastDiagnosticId = async page => (await diagnostics(page)).at(-1)?.id ?? 0;
const selectState = page => page.evaluate(() => {
    const read = id => {
        const node = document.querySelector(`[data-testid="${id}"]`);
        return node ? {value: node.value, options: [...node.options].map(option => ({value: option.value,
            label: option.textContent.trim(), disabled: option.disabled}))} : null;
    };
    const ids = [...document.querySelectorAll('[data-testid=bw-code-editor] select[data-testid], [data-testid=bw-code-actions-menu] select[data-testid]')]
        .map(node => node.getAttribute('data-testid'));
    return Object.fromEntries([...new Set(['bw-device-select', 'bw-code-primary-run-options', ...ids])].map(id => [id, read(id)]));
});

async function newPage (context) {
    const page = await context.newPage();
    page.setDefaultTimeout(20000);
    page.__errors = [];
    page.__dialogs = [];
    page.on('pageerror', error => page.__errors.push(error.message.slice(0, 300)));
    // --trace keeps the console so a failed case can show where its run stopped.
    page.__console = [];
    if (flag('trace')) page.on('console', message => page.__console.push(`${message.type()}: ${message.text().slice(0, 300)}`));
    page.on('dialog', dialog => {
        page.__dialogs.push(dialog.message().slice(0, 200));
        dialog.type() === 'prompt' ? dialog.dismiss().catch(() => {}) : dialog.accept().catch(() => {});
    });
    await page.goto(url, {waitUntil: 'domcontentloaded', timeout: 120000});
    await openCodeAfterProjectLoad(page, {timeout: 120000});
    await page.getByTestId('bw-lang-row').waitFor({timeout: 120000});
    await page.evaluate(MONITOR);
    return page;
}

async function chooseMachine (page, machine) {
    const id = machine === 'stage' ? '' : machine;
    const picker = page.getByTestId('bw-device-select');
    if (await picker.inputValue() === id) return {ok: true};
    const option = picker.locator(`option[value="${id}"]`);
    if (!await option.count()) return {ok: false, missing: true, why: `machine ${machine} is not in the machine list`};
    if (await option.first().isDisabled()) {
        await picker.selectOption('__all_machines__');
        try {
            await picker.locator(`option[value="${id}"]:enabled`).first().waitFor({state: 'attached', timeout: 3000});
        } catch (error) {
            if (error.name !== 'TimeoutError') throw error;
            return {ok: false, why: `machine ${machine} stays disabled`};
        }
    }
    const before = await lastDiagnosticId(page);
    await picker.selectOption(id);
    await page.waitForFunction(({after}) => {
        try {
            return JSON.parse(sessionStorage.getItem('bw-diagnostic-session-v1') || '[]')
                .some(entry => entry.id > after && entry.event === 'machine switch settled');
        } catch { return false; }
    }, {after: before}, {timeout: 30000}).catch(() => {});
    const now = await picker.inputValue();
    return now === id ? {ok: true} : {ok: false, why: `machine switch to ${machine} ended on ${now || 'stage'}`};
}

async function chooseLanguage (page, language) {
    const tab = language === 'ack-basic' ? 'basic' : language;
    // MicroPython has its own tab only on micro:bit and Calliope; on the Pico it is
    // the Python tab's Pico profile.
    if (language === 'micropython' && !await page.getByTestId('bw-lang-row').locator('[data-code-language-tab=micropython]').count() &&
        !['microbit', 'calliopemini'].includes(await page.getByTestId('bw-device-select').inputValue())) {
        return chooseLanguage(page, 'python');
    }
    const row = page.getByTestId('bw-lang-row');
    await row.waitFor();
    const inline = row.locator(`[data-code-language-tab="${tab}"]`);
    if (await inline.count()) {
        if (await inline.getAttribute('aria-pressed') !== 'true') await inline.click();
    } else {
        const names = LANGUAGE_NAMES[tab] || [tab];
        await row.getByTestId('bw-lang-more').click();
        const menu = page.getByTestId('bw-lang-more-menu');
        await menu.waitFor(quick).catch(() => {});
        const items = menu.locator('button:not([disabled])');
        const labels = await items.evaluateAll(nodes => nodes.map(node => [node.textContent.trim(), node.title || '']));
        const index = labels.findIndex(([text, title]) => names.includes(text) || names.includes(title) ||
            (tab.startsWith('ack-em') && title.includes(names[0])) || names.some(name => title === `ACK ${name}`));
        if (index < 0) {
            await page.keyboard.press('Escape');
            return {ok: false, why: `language ${language} is not offered (menu: ${labels.map(([text]) => text).join(', ')})`};
        }
        await items.nth(index).click();
    }
    await page.waitForFunction(lang => document.querySelector(`[data-testid=bw-lang-row] [data-code-language-tab="${lang}"][aria-pressed=true]`),
        tab, {timeout: 15000}).catch(() => {});
    const pressed = await row.locator(`[data-code-language-tab="${tab}"][aria-pressed=true]`).count();
    if (!pressed) return {ok: false, why: `language tab ${language} did not become active`};
    if (language === 'ack-basic') {
        const profile = page.getByTestId('bw-basic-profile');
        const option = profile.locator('option[value="ack-basic"]');
        if (!await option.count() || await option.isDisabled()) return {ok: false, why: 'ACK BASIC profile is not offered'};
        if (await profile.inputValue() !== 'ack-basic') await profile.selectOption('ack-basic');
    }
    return {ok: true};
}

// Which select carries the route's profile, and which value it should hold.
const profileTarget = row => {
    const {language, profile} = row;
    if (language === 'basic') return {select: 'bw-basic-profile', value: row.editorProfile || profile};
    if (language === 'python' || language === 'micropython') return {select: 'bw-python-profile', value: profile};
    if (language === 'javascript') return {select: 'bw-js-execution-target', value: profile};
    if (language === 'sql') return {select: 'bw-sql-profile', value: profile};
    if (language === 'logo') return profile === 'guest-program' ? null : {select: 'bw-logo-profile', value: profile};
    if (language === 'c' && row.machine === 'riscv32') return {select: 'bw-riscv-c-route', value: profile};
    if (language === 'pascal' && profile === 'pascal-p5') return {select: 'bw-pascal-engine', value: 'pascal-p5'};
    return null;
};
// The run action id the route's Run should use, when the inventory says so.
const expectedRun = (row, example) => {
    if (example.runProfile) return [example.runProfile];
    const {language, profile, machine} = row;
    if (language === 'pseudocode') return profile === 'blocks-circuit' || profile === 'stage' ? ['stage'] : [profile];
    if (row.runAction) return [row.runAction];
    if (TRAINERS[language]) return [language];
    if (language === 'nqc') return ['robot-lab-rcx'];
    if (language === 'asm') return ['bw-asm-assemble'];
    if (language === 'c' && machine === 'riscv32') return ['bw-run-c-riscv'];
    return null;
};

async function selectByValue (page, testId, wanted) {
    const select = page.locator(`[data-testid="${testId}"]`).filter({visible: true}).first();
    let target = select;
    if (!await select.count()) {
        // The profile row may be folded into the ⋯ menu ("… options").
        const menuSelect = page.locator(`[data-testid="${testId}"], [data-testid="${testId}-menu"]`).first();
        if (!await menuSelect.count()) return {ok: false, notShown: true, why: `${testId} is not shown`};
        const trigger = page.getByTestId('bw-code-actions-trigger');
        if (await trigger.count() && await trigger.getAttribute('aria-expanded') !== 'true') await trigger.click();
        const options = page.getByTestId('bw-code-actions-menu').getByText(/ options$/).first();
        if (await options.count()) await options.click().catch(() => {});
        target = page.locator(`[data-testid="${testId}"], [data-testid="${testId}-menu"]`).filter({visible: true}).first();
        if (!await target.count()) target = menuSelect;
    }
    const option = target.locator(`option[value="${wanted}"]`);
    if (!await option.count()) return {ok: false, missing: true, why: `${testId} has no ${wanted}`};
    if (await option.first().isDisabled()) {
        if (await target.inputValue() === wanted) return {ok: true};
        const override = target.locator('option[value="__all_profiles__"]');
        return {ok: false, disabled: true, why: `${testId} option ${wanted} is disabled${await override.count() ? ' (other-machine profile)' : ''}`};
    }
    if (await target.inputValue() !== wanted) await target.selectOption(wanted, {force: true});
    const trigger = page.getByTestId('bw-code-actions-trigger');
    if (await trigger.count() && await trigger.getAttribute('aria-expanded') === 'true') await trigger.click().catch(() => {});
    return {ok: true};
}

async function openPicker (page) {
    const picker = page.getByTestId('bw-code-examples-picker');
    if (!await picker.isVisible()) await page.getByTestId('bw-code-examples-trigger').click();
    await picker.locator('[data-catalog=ready]').waitFor({timeout: 60000});
    return picker;
}

// Load by id: the quick picker (scoped to the current machine, language and
// profile) first, then the full library filtered to the route.
async function loadExample (page, row, example) {
    const tryScope = async (scope, full) => {
        const search = scope.getByTestId('bw-catalog-search');
        await search.fill('');
        await search.fill(example.id);
        const item = scope.locator(`[data-testid=bw-catalog-item][title="${example.id}"]`);
        const card = scope.getByTestId('bw-catalog-card');
        const deadline = Date.now() + 4000;
        while (Date.now() < deadline) {
            const shown = item.filter({visible: true});
            if (await shown.count()) { await shown.first().click(); return true; }
            const cards = await card.count();
            for (let index = 0; index < cards; index++) {
                const head = card.nth(index).getByTestId('bw-catalog-item');
                if (await head.getAttribute('aria-expanded') === 'false') await head.click();
                const variant = card.nth(index).locator(`[data-testid=bw-catalog-variant]:is([data-variant-id="${example.id}"], [title="${example.id}"])`);
                if (await variant.count()) { await variant.first().click(); return true; }
            }
            await sleep(250);
        }
        return false;
    };
    const picker = await openPicker(page);
    if (await tryScope(picker, false)) return {via: 'quick'};
    await picker.getByTestId('bw-open-full-example-library').click();
    const dialog = page.locator('dialog[open]').filter({has: page.getByTestId('bw-catalog-search')}).last();
    await dialog.waitFor({timeout: 15000});
    const machineFilter = dialog.getByTestId('bw-catalog-machine-filter');
    const languageFilter = dialog.getByTestId('bw-catalog-language-filter');
    const machine = TRAINERS[row.language] || row.machine;
    if (await machineFilter.locator(`option[value="${machine}"]`).count()) await machineFilter.selectOption(machine);
    const language = row.language;
    if (await languageFilter.locator(`option[value="${language}"]`).count()) await languageFilter.selectOption(language);
    if (await tryScope(dialog, true)) return {via: 'library'};
    // Last try: unfiltered.
    await machineFilter.selectOption('').catch(() => {});
    await languageFilter.selectOption('').catch(() => {});
    if (await tryScope(dialog, true)) return {via: 'library-unfiltered'};
    await page.keyboard.press('Escape');
    return null;
}

const editorText = (page, wide) => page.evaluate(wide => {
    const content = document.querySelector('[data-testid=bw-code-editor] .cm-content');
    // CodeMirror renders only the viewport. Read the editor document even
    // when the identifying lines are below the fold. The pinned view uses
    // the same tile root in EditorView.findFromDOM.
    const view = content?.cmTile?.root?.view || content?.cmView?.view || content?.cmView?.rootView?.view;
    const doc = view?.state?.doc?.toString?.();
    const areas = [...document.querySelectorAll('[data-testid=bw-code-editor] textarea, [data-kim1-source], [data-testid*=source] textarea')]
        .map(node => node.value || node.textContent || '').join('\n');
    // Trainers (KIM-1, Microtronic, CP1, CARDIAC) show the program in their own
    // panel rather than the Code editor.
    const trainer = wide ? [...document.querySelectorAll('textarea')].map(node => node.value).join('\n') + '\n' +
        document.body.innerText : '';
    return [doc ?? content?.innerText ?? '', areas, trainer].join('\n');
}, wide);

async function waitForSource (page, lines, previous, wide) {
    const normal = text => text.replace(/\s+/g, ' ');
    let text = '';
    const deadline = Date.now() + 20000;
    while (Date.now() < deadline) {
        text = await editorText(page, wide).catch(() => '');
        const flat = normal(text);
        if (lines.length ? lines.some(line => flat.includes(line)) : flat.trim() && flat !== previous) return {ok: true, text: flat};
        // An example authored for another board is loaded with its pin numbers
        // retargeted (Uno I2C SCL/SDA 19, 18 become 21, 20 on the Mega). Accept a
        // probe line that differs only in its integer literals, and say so.
        const loose = value => value.replace(/\d+/g, '#');
        if (Date.now() > deadline - 14000 && lines.length && text && lines.some(line => /\d/.test(line) && loose(flat).includes(loose(line))) &&
            !(previous && loose(flat) === loose(previous))) {
            return {ok: true, text: flat, retargetedNumbers: true};
        }
        await sleep(300);
    }
    return {ok: false, text: normal(text).slice(0, 200)};
}

// The Run split button; when a route offers no Run the only split is Download.
const runControl = page => editor(page).locator('[data-code-split-action]')
    .filter({hasNot: page.locator('button[data-testid=bw-code-primary-download], button[data-testid=bw-download-8086]')}).first();
async function runSelection (page) {
    const select = runControl(page).locator('select');
    if (!await select.count()) return null;
    return select.evaluate(node => ({value: node.value, options: [...node.options].map(option =>
        ({value: option.value, label: option.textContent.trim(), disabled: option.disabled}))}));
}

async function pressStop (page) {
    const stops = editor(page).locator('button[aria-label^="Stop"], button[title^="Stop"]').filter({visible: true});
    for (let index = 0; index < await stops.count(); index++) {
        await stops.nth(index).click({timeout: 2000}).catch(() => {});
    }
    const flag = page.getByRole('img', {name: 'Stop', exact: true}).filter({visible: true});
    if (await flag.count()) await flag.first().click({timeout: 2000}).catch(() => {});
    await page.keyboard.press('Escape').catch(() => {});
}

// --trace: the mounted debug panel's run state, read from its React fiber.
const debugPanelState = page => page.evaluate(() => {
    const seen = new Set();
    for (const node of document.querySelectorAll('div')) {
        const fiberKey = Object.keys(node).find(key => key.startsWith('__reactFiber') || key.startsWith('__reactInternalInstance'));
        for (let fiber = fiberKey && node[fiberKey]; fiber; fiber = fiber.return) {
            const panel = fiber.stateNode;
            if (!panel || seen.has(panel) || typeof panel._runSketch !== 'function') continue;
            seen.add(panel);
            let runnerPhase = null;
            try { runnerPhase = panel.state.runner?.state?.()?.phase || null; } catch { runnerPhase = 'state() threw'; }
            const pending = window.__bwPendingMedia;
            return JSON.stringify({ui: panel.state.ui?.phase, msg: (panel.state.ui?.message || '').slice(0, 80),
                kind: panel.state.kind, fw: panel.state.firmwareName, runner: Boolean(panel.state.runner), runnerPhase,
                runnerPromise: Boolean(panel._runnerPromise), mediaBoot: Boolean(panel._mediaBoot),
                stopGen: panel._stopGeneration, stoppedExplicitly: panel._runnerStoppedExplicitly,
                pending: pending ? {type: pending.type, attached: pending.attached || false} : null});
        }
    }
    return 'no debug panel';
}).catch(error => `error ${error.message.slice(0, 80)}`);

// Register-only programs (labs whose result is "in R7:R6", "at 0x20000080"):
// the mounted debug panel's runner.inspect(), as plain numbers.
const debugRegisters = page => page.evaluate(() => {
    for (const node of document.querySelectorAll('div')) {
        const fiberKey = Object.keys(node).find(key => key.startsWith('__reactFiber') || key.startsWith('__reactInternalInstance'));
        for (let fiber = fiberKey && node[fiberKey]; fiber; fiber = fiber.return) {
            const panel = fiber.stateNode;
            if (!panel || typeof panel._runSketch !== 'function') continue;
            const runner = panel.state.runner;
            let phase = null, inspected = null;
            try { phase = runner?.state?.()?.phase || null; } catch { /* stale runner */ }
            try { inspected = runner?.inspect?.() || null; } catch { inspected = null; }
            if (!inspected) return phase ? {phase, regs: null} : null;
            const plain = value => Array.isArray(value) || ArrayBuffer.isView(value) ? Array.from(value).slice(0, 32) :
                typeof value === 'number' || typeof value === 'boolean' ? value : undefined;
            const regs = {};
            for (const [key, value] of Object.entries(inspected.regs || {})) {
                const next = plain(value);
                if (next !== undefined) regs[key] = next;
            }
            return {phase, regs, sfr: inspected.sfr || null, flavor: inspected.flavor || null};
        }
    }
    return null;
}).catch(() => null);

// "Observe: R7:R6 = D213 hex" / "Observe: A and P2 = 22 hex" → [{names, value}].
function observedRegisters (source) {
    const out = [];
    for (const match of String(source || '').matchAll(/Observe:\s*((?:R[0-7]|A|B|P[0-3])(?:\s*(?::|and)\s*(?:R[0-7]|A|B|P[0-3]))*)\s*=\s*([0-9A-Fa-f]+)\s*hex/g)) {
        const joined = /:/.test(match[1]);
        out.push({names: match[1].split(/\s*(?::|and)\s*/), value: parseInt(match[2], 16), joined});
    }
    return out;
}

function registerValue (snapshot, name) {
    const {regs = {}, sfr = {}} = snapshot || {};
    if (/^R[0-7]$/.test(name)) return Array.isArray(regs.r) ? regs.r[Number(name[1])] : undefined;
    const key = name.toLowerCase();
    return regs[key] ?? sfr?.[name] ?? sfr?.[key];
}

// The micro:bit / Calliope simulator is a same-origin iframe whose 5x5
// display is `#LEDsOn > *`; its lit pattern is a direct output signal.
async function simulatorLeds (page) {
    const out = {};
    for (const [index, frame] of page.frames().filter(frame => /microbit-sim/.test(frame.url())).entries()) {
        const lit = await frame.evaluate(() => [...document.querySelectorAll('#LEDsOn > *')].map(led => {
            const style = getComputedStyle(led);
            return style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity || 1) > 0.05 ? '1' : '0';
        }).join('')).catch(() => '');
        if (lit) out[`sim${index}`] = lit;
    }
    return out;
}

async function exercisePicoDebounce (page, runButton) {
    await page.waitForFunction(() => {
        const board = window.__brickwrightStore?.getState().scratchGui.vm.runtime.circuitBoard;
        return board?.getLeds().includes('led1') && board.parts.some(part => part.id === 'btn1');
    });
    await page.evaluate(() => {
        const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
        const board = runtime.circuitBoard;
        const ms = 1000000n;
        const contacts = new Map([[10n, 1], [20n, 0], [30n, 1], [70n, 0]]);
        const transitions = [];
        const ledCurrent = [];
        let last = false;
        const onChange = event => {
            if (runtime.bwCrispBasicSimulation?.board !== board) return;
            const ns = board.getTime();
            if (event.type === 'time' && ns % ms === 0n) {
                const time = ns / ms;
                if (contacts.has(time)) board.setControl('btn1', contacts.get(time));
                if (time === 51n || time === 91n) ledCurrent.push(-board.branchCurrent('led1', 'anode'));
            }
            if (event.type === 'pin' && event.detail.pin.toLowerCase() === 'gp15' &&
                event.detail.mode === 'pushpull' && event.detail.driveHigh !== last) {
                last = event.detail.driveHigh;
                transitions.push({time: Number(ns / ms), high: last});
            }
        };
        board.onChange(onChange);
        window.__bwMatrixPicoButton = {dispose: () => board.offChange(onChange), transitions, ledCurrent};
    });
    try {
        await runButton.click();
        await page.waitForFunction(() =>
            window.__bwMatrixPicoButton?.ledCurrent.length === 2, null, {timeout: 20000}).catch(() => {});
        return await page.evaluate(() => {
            const {transitions, ledCurrent} = window.__bwMatrixPicoButton;
            return {transitions, ledCurrent};
        });
    } finally {
        await page.evaluate(() => {
            window.__bwMatrixPicoButton?.dispose();
            delete window.__bwMatrixPicoButton;
        });
        await pressStop(page);
    }
}

async function exerciseMicrobitTilt (page) {
    const widget = page.getByTestId('bw-controller-microbit-widget');
    const toggle = widget.getByTestId('bw-microbit-sensors-toggle');
    await toggle.waitFor();
    if (await toggle.getAttribute('aria-expanded') !== 'true') await toggle.click();
    const axis = widget.getByTestId('bw-microbit-sensor-accelerometerX');
    const frame = await (await widget.getByTestId('bw-microbit-iframe').elementHandle()).contentFrame();
    const expectPixel = index => frame.waitForFunction(expected => {
        const pixels = Array.from(document.querySelectorAll('#LEDsOn > *'));
        if (pixels.length !== 25) return false;
        return pixels.every((pixel, index) => {
            const style = getComputedStyle(pixel);
            const lit = style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0.05;
            return lit === (index === expected);
        });
    }, index, {timeout: 10000}).catch(async cause => {
        throw new Error(`Tilt at ${await axis.inputValue()}: expected pixel ${index}, saw ${JSON.stringify(await simulatorLeds(page))}`, {cause});
    });
    const reset = widget.getByTestId('bw-microbit-sensors-reset');
    await expectPixel(-1);
    try {
        // The simulator SVG orders the LEDs by column, then row.
        await axis.press('End');
        await expectPixel(22);
        await axis.press('Home');
        await expectPixel(2);
    } finally {
        await reset.click();
    }
    await expectPixel(-1);
}

const avrButtonIds = new Set(['avr-input-follow', 'avr-button-latch']);

async function wireAvrButton (page, machine) {
    const bare = machine === 'atmega328p';
    const controller = {
        id: 'mcu', kind: bare ? 'mcu' : machine.replaceAll('-', '_'),
        // The assembly names the chip ports, but the AVR8js 328P adapter
        // exposes PD2 and PB0 to the circuit as D2 and D8 on all three routes.
        params: bare ? {device: machine} : {}, terminals: ['d2', 'd8'],
        x: 180, y: 140
    };
    const [input, output] = controller.terminals;
    const parts = [
        controller,
        {id: 'qualification-button', kind: 'button', terminals: ['a', 'b'], x: 440, y: 130},
        {id: 'qualification-resistor', kind: 'resistor', params: {ohms: 330}, terminals: ['a', 'b'], x: 440, y: 220},
        {id: 'qualification-led', kind: 'led', terminals: ['anode', 'cathode'], x: 540, y: 220},
        {id: 'ground', kind: 'gnd', terminals: ['gnd'], x: 600, y: 300}
    ].map(part => ({params: {}, rotation: 0, ...part}));
    const wires = [
        ['mcu', input, 'qualification-button', 'a'],
        ['qualification-button', 'b', 'ground', 'gnd'],
        ['mcu', output, 'qualification-resistor', 'a'],
        ['qualification-resistor', 'b', 'qualification-led', 'anode'],
        ['qualification-led', 'cathode', 'ground', 'gnd']
    ].map(([from, fromTerminal, to, toTerminal]) => ({from, fromTerminal, to, toTerminal}));
    await page.evaluate(data => new Promise((resolve, reject) => {
        const timer = setTimeout(() => reject(new Error('AVR button circuit did not load')), 12000);
        window.dispatchEvent(new CustomEvent('bw-load-firmware-circuit', {detail: {
            data, syncTrainer: false, onLoaded: ownsCircuit => {
                clearTimeout(timer);
                if (ownsCircuit()) resolve();
                else reject(new Error('AVR button circuit was replaced during load'));
            },
            onError: error => { clearTimeout(timer); reject(error); }
        }}));
    }), {vcc: 5, parts, wires});
    await page.waitForFunction(() => window.__brickwrightStore?.getState().scratchGui.vm.runtime.circuitBoard
        ?.getLeds().includes('qualification-led'), undefined, {timeout: 10000});
}

async function exerciseAvrButton (page, latching) {
    return page.evaluate(async latch => {
        const board = window.__brickwrightStore?.getState().scratchGui.vm.runtime.bwRunBoard;
        if (!board?.getLeds().includes('qualification-led')) return null;
        const settle = () => new Promise(resolve => setTimeout(resolve, 350));
        const light = () => board.ledBrightnessNow('qualification-led') > 0.02;
        const levels = [light()];
        try {
            for (const pressed of [1, 0, 1, 0]) {
                board.setControl('qualification-button', pressed);
                await settle();
                levels.push(light());
            }
        } finally {
            board.setControl('qualification-button', 0);
        }
        const expected = latch ? [false, true, true, false, false] : [false, true, false, true, false];
        return {levels, expected};
    }, latching);
}

async function exerciseArduinoRelease (page) {
    return page.evaluate(async () => {
        const board = window.__brickwrightStore?.getState().scratchGui.vm.runtime.bwRunBoard;
        if (!board?.getParts().some(part => part.id === 'input-button') ||
            board.getPinState('d2')?.mode !== 'input-pullup') return null;
        const sample = async (ms, read) => {
            const until = performance.now() + ms;
            let high = false;
            do {
                high ||= read();
                await new Promise(resolve => setTimeout(resolve, 12));
            } while (performance.now() < until);
            return high;
        };
        const led = () => board.getPinState('d13')?.driveHigh === true;
        const before = led();
        let held;
        try {
            board.setControl('input-button', 1);
            held = await sample(320, led);
        } finally {
            board.setControl('input-button', 0);
        }
        // A simulated millisecond can take longer than wall time when
        // Chromium is busy. Observe the complete high-to-low pulse.
        let released = false;
        const until = performance.now() + 2500;
        let after;
        do {
            after = led();
            released ||= after;
            if (released && !after) break;
            await new Promise(resolve => setTimeout(resolve, 12));
        } while (performance.now() < until);
        return {before, held, released, after};
    });
}

// The other Arduino GPIO lessons that read the D2 button (code-example-avr-gpio.js)
// drive LED_BUILTIN (D13); pin-mirror also drives D3. Press the example's own
// input-button and check the lesson's behaviour, waiting on the LED rather than
// a fixed wall time, because a simulated millisecond can take longer than a real one.
const arduinoButtonLessons = new Set(['button-follow', 'button-toggle', 'long-press', 'pin-mirror']);

async function exerciseArduinoButton (page, lesson) {
    return page.evaluate(async kind => {
        const board = window.__brickwrightStore?.getState().scratchGui.vm.runtime.bwRunBoard;
        if (!board?.getParts().some(part => part.id === 'input-button') ||
            board.getPinState('d2')?.mode !== 'input-pullup') return null;
        const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
        const led = () => board.getPinState('d13')?.driveHigh === true;
        const waitLed = async (want, ms) => {
            const until = performance.now() + ms;
            while (performance.now() < until) {
                if (led() === want) return true;
                await pause(12);
            }
            return led() === want;
        };
        const press = value => board.setControl('input-button', value);
        const steps = {};
        try {
            steps.offBefore = await waitLed(false, 1500);
            if (kind === 'long-press') {
                press(1);
                // Under 600 simulated ms the LED must stay off; simulated time
                // never runs ahead of wall time here.
                let early = false;
                const until = performance.now() + 250;
                while (performance.now() < until) { early ||= led(); await pause(12); }
                steps.offWhileShort = !early;
                steps.onWhenLong = await waitLed(true, 4000);
                press(0);
                steps.offAfterRelease = await waitLed(false, 2500);
            } else if (kind === 'button-toggle') {
                press(1);
                steps.onAfterFirstPress = await waitLed(true, 2500);
                press(0);
                await pause(400);
                steps.stillOnAfterRelease = led();
                press(1);
                steps.offAfterSecondPress = await waitLed(false, 2500);
                press(0);
                await pause(400);
                steps.stillOffAfterRelease = !led();
            } else {
                press(1);
                steps.onWhileHeld = await waitLed(true, 2500);
                if (kind === 'pin-mirror') steps.d3WhileHeld = board.getPinState('d3')?.driveHigh === true;
                press(0);
                steps.offAfterRelease = await waitLed(false, 2500);
                if (kind === 'pin-mirror') steps.d3AfterRelease = board.getPinState('d3')?.driveHigh !== true;
            }
        } finally {
            press(0);
        }
        return {lesson: kind, steps, ok: Object.values(steps).every(Boolean)};
    }, lesson);
}

async function glShots (page, {framesOnly = false} = {}) {
    const out = {};
    const nodes = page.locator('canvas[data-bw-matrix-gl]').filter({visible: true});
    const count = framesOnly ? 0 : Math.min(await nodes.count(), 3);
    for (let index = 0; index < count; index++) {
        const node = nodes.nth(index);
        const key = await node.getAttribute('data-bw-matrix-gl');
        const shot = await node.screenshot({timeout: 4000}).catch(() => null);
        if (shot) out[key] = createHash('sha1').update(shot).digest('hex').slice(0, 12);
    }
    // Simulators in an iframe (micro:bit / Calliope) are outside the page's DOM
    // observer; compare their pixels too.
    const frames = page.locator('[data-bw-stage-dock] iframe, [data-testid^=bw-ctl-widget-] iframe').filter({visible: true});
    const frameCount = Math.min(await frames.count(), 2);
    for (let index = 0; index < frameCount; index++) {
        const shot = await frames.nth(index).screenshot({timeout: 4000}).catch(() => null);
        if (shot) out[`frame${index}`] = createHash('sha1').update(shot).digest('hex').slice(0, 12);
    }
    return out;
}

async function stopRobotAndReturnToCode (page) {
    const pause = page.getByTestId('bw-sim-lab-pause');
    if (await pause.isVisible() && await pause.isEnabled()) await pause.click();
    await page.getByRole('tab', {name: 'Code', exact: true}).click();
}

async function runRobotGalleryExample (page, result, example) {
    await page.getByRole('tab', {name: 'Robots', exact: true, selected: true}).waitFor();
    await page.waitForFunction(id => {
        const pane = window.__bwSimLab?._pane;
        return pane?.state.shipped === id && pane.state.status === 'ready' &&
            !pane.state.programLoading && pane.hasRobotProgram();
    }, example.id, {timeout: 30000});

    const initial = await page.evaluate(() => {
        const {api} = window.__bwSimLab._pane;
        return Object.fromEntries(api.motors().map(motor => [motor.id, api.encoder(motor.id)?.angleDeg ?? 0]));
    });
    result.runAction = 'robot-lab';
    try {
        await page.getByTestId('bw-sim-lab-run').click();
        const motion = await page.waitForFunction(before => {
            const pane = window.__bwSimLab?._pane;
            if (!pane?.clock?.installed) return null;
            for (const [id, initial] of Object.entries(before)) {
                const angle = pane.api.encoder(id)?.angleDeg;
                if (Number.isFinite(angle) && Math.abs(angle - initial) > 5) return {id, initial, angle};
            }
            return null;
        }, initial, {timeout: 15000}).then(handle => handle.jsonValue()).catch(() => null);
        if (!motion) {
            result.reason = 'empty-output';
            result.detail = 'Robot Lab opened the requested program but no motor moved during the observation window';
            return result;
        }
        result.status = 'pass';
        result.evidence = ['motor encoder'];
        result.motion = motion;
        return result;
    } finally {
        await stopRobotAndReturnToCode(page);
    }
}

const rcxPulseExamples = {
    'rcx-starter-pulse': {port: 'A', direction: 1},
    'rcx-starter-reverse': {port: 'C', direction: -1}
};

async function runRcxPulse (page, runButton, result, {port, direction}) {
    try {
        await runButton.click();
        const drive = await page.waitForFunction(({port, direction}) => {
            const hub = window.__bwSimLab?._pane?.rcxHub();
            const output = hub?.readDrives().find(drive => drive.port === port);
            return hub?.status === 'running' && output && Math.sign(output.duty) === direction ? output : null;
        }, {port, direction}, {timeout: 20000});
        result.rcxDrive = await drive.jsonValue();
        await page.waitForFunction(port => {
            const hub = window.__bwSimLab?._pane?.rcxHub();
            return hub?.readDrives().find(drive => drive.port === port)?.duty === 0;
        }, port, {timeout: 5000});
        result.status = 'pass';
        result.evidence = ['RCX motor drive returned to zero'];
        return result;
    } finally {
        await stopRobotAndReturnToCode(page);
    }
}

// ---------------------------------------------------------------- one case
async function runCase (page, row, example, previousText) {
    const started = Date.now();
    const result = {route: routeKey(row), machine: row.machine, language: row.language, profile: row.profile,
        id: example.id, title: example.title, status: 'fail', reason: null, detail: '', notes: []};
    const errorsBefore = page.__errors.length;
    const consoleBefore = page.__console.length;
    const dialogsBefore = page.__dialogs.length;
    const source = await sourceFor(example, row);
    const lines = probeLines(source);
    // Programs that wait for a button, a key or serial input show nothing without
    // a stimulus. The verdict is unchanged; the flag lets the report separate them.
    if (/digitalRead|FNdigitalRead|Serial\.read|Serial\.available|\bINKEY|\bGET\b|\bINPUT\b|input\(|readline|getchar|scanf|button|when key|key pressed|ask .* and wait|\bKEY\b|joystick|analogRead|pin P\d+ digital|read_digital|is_touched|is_pressed|was_pressed|USART\d*_RDR|\bUDR0\b|\bSBUF\b/i
        .test(source || '')) result.needsInput = true;
    const loaded = await loadExample(page, row, example);
    if (!loaded) return {...result, reason: 'not-offered', detail: 'no picker or library entry has this id for the route'};
    result.loadedVia = loaded.via;
    if (loaded.via !== 'quick') result.notes.push(`quick picker did not offer ${example.id} for the selected route`);
    const robot = robotGalleryExamples.get(example.id);
    if (robot?.machine === row.machine && robot.language === row.language) {
        await runRobotGalleryExample(page, result, example);
        result.ms = Date.now() - started;
        return result;
    }
    await page.getByTestId('bw-code-examples-picker').waitFor({state: 'hidden', timeout: 30000}).catch(() => {});
    await page.locator('dialog[open]').filter({has: page.getByTestId('bw-catalog-search')}).waitFor({state: 'hidden', timeout: 30000}).catch(() => {});
    const held = await waitForSource(page, lines, previousText, Boolean(TRAINERS[row.language]));
    result.editorText = held.text.slice(0, 200);
    if (held.retargetedNumbers) result.notes.push('source matched with retargeted integer literals (pin numbers)');
    if (!held.ok) {
        result.reason = 'wrong-route';
        result.detail = lines.length ? `editor does not hold the example source (wanted "${lines[0]}")` :
            'editor did not change after loading';
        return result;
    }
    const prompts = page.__dialogs.slice(dialogsBefore);
    if (prompts.length) result.notes.push(...prompts.map(text => `confirm: ${text}`));
    // Route check: the device is the row's machine.
    const state = await selectState(page);
    const device = state['bw-device-select']?.value ?? null;
    const wantedDevice = row.machine === 'stage' ? '' : row.machine;
    if (!TRAINERS[row.language] && device !== null && device !== wantedDevice && !(device === 'pico-basic-machine' && row.machine === 'pico')) {
        result.reason = 'wrong-route';
        result.detail = `loading switched the machine to ${device || 'stage'}`;
        return result;
    }
    const target = profileTarget(row);
    if (target && state[target.select] && state[target.select].value !== target.value &&
        state[target.select].options.some(option => option.value === target.value)) {
        // The example itself chose another profile; reselect the route's.
        const again = await selectByValue(page, target.select, target.value).catch(error => ({ok: false, why: error.message}));
        if (!again.ok) {
            result.reason = 'wrong-route';
            result.detail = `example switched ${target.select} to ${state[target.select].value}: ${again.why}`;
            return result;
        }
        result.notes.push(`reselected ${target.select}=${target.value} after load (example set ${state[target.select].value})`);
    }
    // Run action.
    const control = runControl(page);
    if (!await control.count()) {
        return {...result, status: 'unavailable', reason: 'unavailable', detail: 'the route offers no Run action in this build (download only)'};
    }
    const wanted = expectedRun(row, example);
    let selection = await runSelection(page);
    result.runOptions = selection?.options.map(option => `${option.disabled ? '!' : ''}${option.value}`);
    if (wanted && selection) {
        const option = wanted.find(id => selection.options.some(item => item.value === id));
        if (!option) {
            result.reason = 'wrong-route';
            result.detail = `run action ${wanted.join('|')} not offered (offered: ${result.runOptions.join(', ')})`;
            return result;
        }
        if (selection.value !== option) {
            await control.locator('select').selectOption(option, {force: true});
            selection = await runSelection(page);
        }
    }
    result.runAction = selection?.value ?? null;
    const runButton = control.locator('button').first();
    if (row.profile === 'basic-ii' && await runButton.isDisabled() && await page.getByTestId('bw-electron-roms').count()) {
        return {...result, status: 'unavailable', reason: 'unavailable',
            detail: 'Load the Electron OS and BASIC II ROM files to enable Run', ms: Date.now() - started};
    }
    await page.waitForFunction(button => !button.disabled, await runButton.elementHandle(), {timeout: 30000}).catch(() => {});
    if (await runButton.isDisabled()) {
        return {...result, reason: 'never-started', detail: `Run (${result.runAction}) is disabled after loading`};
    }
    if (row.profile === 'crispbasic-circuit' && example.id === 'basic-pico-crispbasic-debounced-button-led') {
        const {transitions, ledCurrent} = await exercisePicoDebounce(page, runButton);
        const [lit, cleared] = ledCurrent;
        const outputMatches = transitions.length === 2 && transitions[0].high && transitions[0].time === 50 &&
            !transitions[1].high && transitions[1].time === 90 && lit > 0.001 && Math.abs(cleared) < 0.00001;
        const receipt = {...result, transitions, ledCurrent, ms: Date.now() - started};
        return outputMatches ? {...receipt, status: 'pass', evidence: ['pin transitions', 'wired LED current']} :
            {...receipt, reason: 'empty-output', detail: 'The wired LED did not follow the expected debounced button sequence'};
    }
    const rcxPulse = row.profile === 'robot-lab-rcx' && rcxPulseExamples[example.id];
    if (rcxPulse) {
        await runRcxPulse(page, runButton, result, rcxPulse);
        result.ms = Date.now() - started;
        return result;
    }
    const avrButton = row.language === 'asm' && avrButtonIds.has(example.id);
    const releasePulse = row.language === 'c' && row.machine.startsWith('arduino-') &&
        example.id === 'ino-gpio-release-pulse';
    const arduinoButton = row.language === 'c' && row.machine.startsWith('arduino-') &&
        arduinoButtonLessons.has(example.id.replace(/^ino-gpio-/, '')) && example.id.replace(/^ino-gpio-/, '');
    const stopBench = row.language === 'basic' && row.profile.includes('circuit') &&
        /-(ssd1306|servo)-stop$/.exec(example.id)?.[1];
    if (avrButton) await wireAvrButton(page, row.machine);
    const baseline = await page.evaluate(() => window.__bwMatrix.start());
    const glBefore = await glShots(page);
    const ledsBefore = await simulatorLeds(page);
    let hasSimulatorFrame = Object.keys(ledsBefore).length > 0;
    const diagBefore = await lastDiagnosticId(page);
    const clickedAt = Date.now();
    await runButton.click();
    const budget = runBudget(row) * timeScale;
    let observed = null;
    let sawSignalAt = 0;
    let pressedStart = false;
    // --shot-at S: one screenshot per case S seconds after Run, before a
    // short-lived output (a scrolled word) has gone again.
    const shotAt = Number(value('shot-at', 0)) * 1000;
    let shotTaken = !shotAt;
    const frameFirst = {};
    let frameChanged = null, lastFrameSample = 0;
    let sdlStarted = false, sdlBlank = null, lastPanelSample = 0, lastRegisterSample = 0, firstRegisters = null;
    let stimulated = false, serialSent = false;
    if (row.machine === 'microbit' && example.id === 'microbit-pseudocode-tilt') {
        await exerciseMicrobitTilt(page);
        frameChanged = 'microbit-tilt';
        stimulated = true;
        result.notes.push('stimulus: tilted both ways then verified the display cleared at neutral');
    }
    while (Date.now() - clickedAt < budget) {
        await sleep(400);
        if (stopBench) {
            const active = await page.evaluate(bench => {
                const runtime = window.__brickwrightStore?.getState().scratchGui.vm.runtime;
                const board = runtime?.bwCrispBasicSimulation?.board;
                const part = board?.getDeviceState(bench === 'servo' ? 'servo' : 'oled');
                return bench === 'servo' ? part?.signal === 'pulse' :
                    part?.displayOn && [24, 36, 66, 129].every((byte, index) => part.fb?.[380 + index] === byte);
            }, stopBench).catch(() => false);
            if (active) {
                await page.getByTestId('bw-crispbasic-stop').click();
                await page.waitForFunction(() => {
                    const runtime = window.__brickwrightStore.getState().scratchGui.vm.runtime;
                    const board = runtime.circuitBoard;
                    return board && !runtime.bwCrispBasicSimulation && !board._externalClock && !board.isPowered();
                }, undefined, {timeout: 10000});
                result.notes.push(`stopped an active ${stopBench} and verified board power, clock and ownership were released`);
                result.stoppedPeripheral = stopBench;
                observed = await page.evaluate(() => window.__bwMatrix.read()).catch(() => observed);
                break;
            }
        }
        if (!shotTaken && Date.now() - clickedAt >= shotAt) {
            shotTaken = true;
            mkdirSync(shotDir, {recursive: true});
            const file = join(shotDir, `${result.route}_${result.id}_t${shotAt / 1000}s.png`.replace(/[^\w.-]+/g, '_'));
            await page.screenshot({path: file, timeout: 8000}).then(() => { result.timedShot = file; }).catch(() => {});
        }
        // Some routes (CrispBASIC SDL) wait for the Controller's Start, as a user would press it.
        if (!pressedStart && /Press Start/i.test(await editor(page).getAttribute('data-code-operation-status').catch(() => '') || '')) {
            const start = page.locator('[data-bw-stage-dock] button, [data-testid^=bw-ctl-widget-] button')
                .filter({hasText: /^\s*(▶\s*)?Start\s*$/}).filter({visible: true});
            if (await start.count()) { await start.first().click().catch(() => {}); pressedStart = true; result.notes.push('pressed Start in Controller'); }
        }
        // CrispBASIC SDL draws inside a nested iframe (viewer → srcdoc) and
        // waits for its own Start: press it there, and compare its canvas
        // with the black canvas from before Start.
        if (!frameChanged) {
            for (const frame of page.frames()) {
                const sdl = await frame.evaluate(() => window.crispbasicSDL ? String(window.crispbasicSDL.status) : null).catch(() => null);
                if (!sdl) continue;
                const canvas = frame.locator('canvas').filter({visible: true}).first();
                const shot = await canvas.screenshot({timeout: 4000}).then(buffer =>
                    createHash('sha1').update(buffer).digest('hex').slice(0, 12)).catch(() => null);
                if (!sdlStarted) {
                    const start = frame.getByRole('button', {name: /^Start$/}).filter({visible: true});
                    if (await start.count() && await start.first().isEnabled()) {
                        sdlBlank = shot;
                        await start.first().click().catch(() => {});
                        sdlStarted = true;
                        result.notes.push('pressed Start in the SDL display');
                    }
                } else if (shot && sdlBlank && shot !== sdlBlank) frameChanged = 'sdl';
                if (flag('trace')) (result.sdlSamples ||= []).push(`${sdl}:${shot}`);
            }
        }
        if (!frameChanged && Date.now() - clickedAt > 3000 && Date.now() - lastRegisterSample > 1500) {
            lastRegisterSample = Date.now();
            const snapshot = await debugRegisters(page);
            if (snapshot?.regs) {
                // The program counter and cycle counters move in any idle loop.
                const {pc: _pc, cycles: _cycles, tNs: _tNs, ...rest} = snapshot.regs;
                const key = JSON.stringify(rest);
                firstRegisters ??= key;
                result.registers = snapshot;
                const expected = observedRegisters(source);
                if (expected.length) {
                    const checks = expected.map(({names, value, joined}) => {
                        const values = names.map(name => registerValue(snapshot, name));
                        if (values.some(v => typeof v !== 'number')) return null;
                        return joined ? values.reduce((acc, v) => acc * 256 + v, 0) === value : values.every(v => v === value);
                    });
                    if (checks.every(Boolean)) {
                        frameChanged = 'registers';
                        result.notes.push(`registers match "Observe" (${expected.map(e => `${e.names.join(':')}=${e.value.toString(16)}`).join(', ')})`);
                    }
                } else if (key !== firstRegisters && ['running', 'exited', 'paused'].includes(snapshot.phase)) {
                    frameChanged = 'registers';
                    result.notes.push('registers changed in the debugger (no visible output)');
                } else if (row.language === 'asm' && ['running', 'exited', 'paused'].includes(snapshot.phase) &&
                    Array.isArray(rest.r) && rest.r.some(value => value !== 0)) {
                    // Hand-written assembly starts from reset (general registers
                    // zero); a program that finished before the first sample
                    // shows its result as non-zero registers.
                    frameChanged = 'registers';
                    result.notes.push(`registers hold results in the debugger (non-zero: ${rest.r.map((v, i) => v ? `r${i}=${v}` : null).filter(Boolean).slice(0, 6).join(" ")})`);
                }
            }
        }
        // Input-driven programs on the micro:bit / Calliope simulator: press
        // A with P0 touched, then B, as a learner would (the simulator takes
        // set_value only from its parent window).
        if (avrButton && !stimulated && Date.now() - clickedAt > 4000) {
            const evidence = await exerciseAvrButton(page, example.id === 'avr-button-latch');
            if (evidence) {
                stimulated = true;
                result.avrButton = evidence;
                result.notes.push('stimulus: pressed and released the wired AVR button twice');
            }
        }
        if (releasePulse && !stimulated && Date.now() - clickedAt > 1000) {
            const evidence = await exerciseArduinoRelease(page);
            if (evidence) {
                stimulated = true;
                result.releasePulse = evidence;
                result.notes.push('stimulus: pressed and released the example’s wired D2 button');
            }
        }
        if (arduinoButton && !stimulated && Date.now() - clickedAt > 1000) {
            const evidence = await exerciseArduinoButton(page, arduinoButton);
            if (evidence) {
                stimulated = true;
                result.arduinoButton = evidence;
                result.notes.push(`stimulus: pressed the example’s wired D2 button (${arduinoButton})`);
            }
        }
        if (result.needsInput && !stimulated && !frameChanged && Date.now() - clickedAt > 4000 && !avrButton) {
            const sims = page.locator('iframe[src*="microbit-sim"]');
            if (await sims.count()) {
                stimulated = true;
                const post = (id, value) => sims.evaluateAll((frames, message) => {
                    for (const frame of frames) frame.contentWindow?.postMessage({kind: 'set_value', ...message}, '*');
                }, {id, value}).catch(() => {});
                await post('pin0', 1);
                await post('buttonA', 1); await sleep(700); await post('buttonA', 0);
                await sleep(300);
                await post('buttonB', 1); await sleep(700); await post('buttonB', 0);
                result.notes.push('stimulus: touched P0, pressed A then B on the simulator');
            }
        }
        // Serial-driven programs (echo, read a line): type into the machine
        // terminal's Send box once it is there.
        if (result.needsInput && !serialSent && !frameChanged && Date.now() - clickedAt > 4000) {
            const input = page.getByTestId('bw-serial-input').filter({visible: true});
            if (await input.count()) {
                serialSent = stimulated = true;
                await input.first().fill('abc 12').catch(() => {});
                await input.first().press('Enter').catch(() => {});
                result.notes.push('stimulus: sent "abc 12" on the serial terminal');
            }
        }
        if (flag('trace') && Date.now() - lastPanelSample > 2000) {
            lastPanelSample = Date.now();
            (result.panelSamples ||= []).push(`${Math.round((Date.now() - clickedAt) / 1000)}s ${await debugPanelState(page)}`);
        }
        observed = await page.evaluate(() => window.__bwMatrix.read()).catch(() => observed);
        if (!observed) continue;
        // A simulator iframe that mounts at Run and then shows a still image
        // (a heart) has no "before" and never animates: sample it while
        // waiting, and count any change from its first sampled pixels.
        if (!frameChanged && Date.now() - lastFrameSample > 1200) {
            lastFrameSample = Date.now();
            // The micro:bit simulator repaints as it boots; its display is read
            // directly below, so its pixels are not evidence.
            const shots = hasSimulatorFrame ? {} : await glShots(page, {framesOnly: true});
            if (flag('trace')) (result.frameSamples ||= []).push(shots);
            for (const [key, hash] of Object.entries(shots)) {
                if (!(key in frameFirst)) frameFirst[key] = glBefore[key] || hash;
                else if (frameFirst[key] !== hash) frameChanged = key;
            }
            // A lit display that differs from before Run (or a fresh simulator
            // that lights anything) is the program's output.
            const ledsNow = await simulatorLeds(page);
            if (Object.keys(ledsNow).length) hasSimulatorFrame = true;
            for (const [key, lit] of Object.entries(ledsNow)) {
                if (lit.includes('1') && lit !== ledsBefore[key]) { frameChanged = key; result.leds = lit; }
            }
        }
        const signal = observed.fresh.length || observed.ledChanges || observed.vmChanges || observed.boardChanges ||
            observed.changedCanvases.length || frameChanged;
        if (signal && !sawSignalAt) sawSignalAt = Date.now();
        // Collect a little more after the first signal, then stop early.
        if (sawSignalAt && Date.now() - sawSignalAt > 2500 && !stopBench && (!(avrButton || releasePulse || arduinoButton) || stimulated)) break;
        if (!signal && observed.errors.length && Date.now() - clickedAt > 3000) {
            const busy = await editor(page).getAttribute('data-code-operation-status').catch(() => '');
            if (!/compil|build|assembl|load|boot|start/i.test(busy || '')) break;
        }
    }
    const glAfter = await glShots(page);
    // A WebGL canvas is the Scratch stage; it counts only for routes that draw there.
    const stageRoute = row.machine === 'stage' && ['pseudocode', 'python', 'javascript'].includes(row.language);
    // A simulator iframe that mounted at Run has no "before": two frames 0.7 s
    // apart that differ show it is animating (a scrolling display).
    const frameKeys = Object.keys(glAfter).filter(key => key.startsWith('frame') && !glBefore[key]);
    const glLater = frameKeys.length ? await sleep(700).then(() => glShots(page)) : {};
    const glChanged = [...Object.keys(glAfter).filter(key => (stageRoute || key.startsWith('frame')) &&
        glBefore[key] && glBefore[key] !== glAfter[key]),
    ...frameKeys.filter(key => glLater[key] && glLater[key] !== glAfter[key])];
    if (hasSimulatorFrame) for (let i = glChanged.length - 1; i >= 0; i--) if (glChanged[i].startsWith('frame')) glChanged.splice(i, 1);
    if (frameChanged && !glChanged.includes(frameChanged)) glChanged.push(frameChanged);
    await page.evaluate(() => window.__bwMatrix.stop()).catch(() => {});
    const entries = (await diagnostics(page)).filter(entry => entry.id > diagBefore);
    const runClicked = entries.find(entry => entry.event === 'run clicked');
    const status = await editor(page).getAttribute('data-code-operation-status').catch(() => null);
    const visibleDiagnostic = await page.locator('[data-testid=bw-crispbasic-diagnostic], [data-testid=bw-code-editor] [role=alert]')
        .filter({visible: true}).allInnerTexts().catch(() => []);
    const pageErrors = page.__errors.slice(errorsBefore);
    result.signals = {
        fresh: observed?.fresh.slice(0, 6).map(entry => `${entry.region}: ${entry.text}`) || [],
        progress: observed?.progress.slice(0, 4).map(entry => entry.text) || [],
        // Sprite and variable changes count where the Scratch VM runs the program.
        said: observed?.said || [], leds: observed?.ledChanges || 0,
        vm: row.machine === 'stage' || row.language === 'pseudocode' ? observed?.vmChanges || 0 : 0, board: observed?.boardChanges || 0,
        canvases: [...observed?.changedCanvases || [], ...glChanged.map(key => `gl${key}`)]
    };
    result.status_text = status || undefined;
    result.outputTail = observed?.text?.slice(-160) || undefined;
    result.runClicked = runClicked?.fields?.action || null;
    if (pageErrors.length) result.pageErrors = pageErrors.slice(0, 3);
    const diagErrors = entries.filter(entry => entry.level === 'error' || entry.level === 'warn')
        .map(entry => `${entry.area}: ${entry.event}${entry.fields?.error ? ` (${entry.fields.error})` : ''}`);
    if (diagErrors.length) result.diagnosticLog = diagErrors.slice(0, 4);
    if (flag('trace')) {
        result.trace = {console: page.__console.slice(consoleBefore).slice(-40),
            diagnostics: entries.map(entry => `${entry.level || 'info'} ${entry.area}: ${entry.event} ${JSON.stringify(entry.fields || {}).slice(0, 200)}`).slice(-40),
            frames: page.frames().map(frame => frame.url().slice(0, 120)).filter(url => url && url !== 'about:blank')};
    }
    const hasOutput = result.signals.fresh.length || result.signals.leds || result.signals.vm || result.signals.board ||
        result.signals.canvases.length;
    const errorText = [...visibleDiagnostic, ...(observed?.errors || []).map(entry => entry.text),
        /error|failed|cannot|unable|not available|unavailable/i.test(status || '') ? status : null].filter(Boolean);
    result.evidence = [result.signals.fresh.length && 'text', result.signals.said.length && 'say', result.signals.leds && 'leds',
        result.signals.board && 'board', result.signals.vm && 'vm', result.signals.canvases.length && 'canvas'].filter(Boolean);
    // Routes that need owner-supplied media (ROMs) are policy-gated: unavailable,
    // never a pass, never a product failure.
    const mediaGate = [...errorText, ...pageErrors, status || ''].find(text =>
        /import .*\bROM\b|your ROMs|owner.*ROM|supply .*ROM|ROM (image )?(is )?(missing|required)|Load \S+\.dsk .*before running/i.test(text)) ||
        (await page.getByTestId('bw-cpc-rom-dialog').isVisible().catch(() => false) ? 'CPC ROM dialog asks for the owner\'s ROMs' : null);
    // Toolchain packs (CrispLLVM) are installed with the learner's consent in
    // Settings → Toolchains, so a fresh profile has none: unavailable, not a pass.
    // scripts/verify-llvm-*.mjs install the pinned packs and qualify these routes.
    const packGate = [...errorText, ...pageErrors, status || ''].find(text =>
        /pack is not installed|CrispLLVM pack is not installed/i.test(text));
    if (mediaGate && !result.signals.fresh.length) {
        result.status = 'unavailable';
        result.reason = 'unavailable';
        result.detail = `needs owner-supplied media: ${mediaGate.slice(0, 160)}`;
    } else if (packGate && !result.signals.fresh.length) {
        result.status = 'unavailable';
        result.reason = 'unavailable';
        result.detail = `needs a toolchain pack installed in Settings → Toolchains: ${packGate.slice(0, 160)}`;
    } else if (runClicked && wanted && !wanted.includes(runClicked.fields.action) && !(row.language === 'pseudocode' && runClicked.fields.action === 'stage')) {
        result.reason = 'wrong-route';
        result.detail = `Run used ${runClicked.fields.action}, expected ${wanted.join('|')}`;
    } else if (avrButton && !result.avrButton?.expected.every((level, index) => level === result.avrButton.levels[index])) {
        result.reason = 'empty-output';
        result.detail = result.avrButton ? `wired LED sequence ${result.avrButton.levels.join(', ')} did not match ${result.avrButton.expected.join(', ')}` :
            'the running AVR never attached to the wired button circuit';
    } else if (releasePulse && !errorText.length && (!result.releasePulse?.released ||
        result.releasePulse.before || result.releasePulse.held || result.releasePulse.after)) {
        result.reason = 'empty-output';
        result.detail = result.releasePulse ? `incorrect release pulse: ${JSON.stringify(result.releasePulse)}` :
            'the running sketch never attached to an input button on D2';
    } else if (arduinoButton && !errorText.length && !result.arduinoButton?.ok) {
        result.reason = 'empty-output';
        result.detail = result.arduinoButton ? `D13 did not follow the ${arduinoButton} lesson: ${JSON.stringify(result.arduinoButton.steps)}` :
            'the running sketch never attached to an input button on D2';
    } else if (stopBench && !result.stoppedPeripheral && !errorText.length) {
        result.reason = 'empty-output';
        result.detail = `no active ${stopBench} observed before the Stop deadline`;
    } else if ((hasOutput || avrButton || releasePulse || arduinoButton || result.stoppedPeripheral) && !errorText.length) {
        result.status = 'pass';
    } else if (hasOutput && errorText.length && !result.signals.fresh.length && !result.signals.said.length &&
        !result.signals.leds && !result.signals.board) {
        result.reason = 'error-diagnostic';
        result.detail = errorText[0].slice(0, 240);
    } else if (hasOutput && errorText.length) {
        // Output plus an error: the program ran and reported a problem, or a
        // compiler error was itself the only "output" region change.
        const onlyErrors = result.signals.fresh.length && result.signals.fresh.every(line => /error|failed|cannot|unable/i.test(line)) &&
            !result.signals.leds && !result.signals.vm && !result.signals.board && !result.signals.canvases.length;
        if (onlyErrors) { result.reason = 'error-diagnostic'; result.detail = errorText[0].slice(0, 200); }
        else { result.status = 'pass'; result.notes.push(`error text alongside output: ${errorText[0].slice(0, 120)}`); }
    } else if (errorText.length || pageErrors.length) {
        result.reason = 'error-diagnostic';
        result.detail = (errorText[0] || `page error: ${pageErrors[0]}`).slice(0, 240);
    } else if (!runClicked && !(observed?.progress.length) && !status) {
        result.reason = 'never-started';
        result.detail = 'no run was recorded and nothing reported progress';
    } else if (/compil|build|assembl|load|boot|start|wait|connect|fetch|download/i.test(status || '') &&
        !/running (it )?on|\bis running\b|läuft/i.test(status || '') && Date.now() - clickedAt >= budget) {
        result.reason = 'timeout';
        result.detail = `still "${status}" after ${Math.round(budget / 1000)} s`;
    } else if (baseline.staleText && observed?.text && observed.text.includes(baseline.staleText.slice(-80))) {
        result.reason = 'stale-output';
        result.detail = `only pre-Run output is shown: "${baseline.staleText.slice(-100)}"`;
    } else if (result.needsInput && !stimulated) {
        // A program that waits for a button, a key or a wired input, where the
        // harness had no way to provide one (no simulator stimulus applies).
        result.reason = 'needs-input';
        result.detail = `waits for input the harness cannot provide; nothing shown within ${Math.round(budget / 1000)} s` +
            `${status ? ` (status: ${status})` : ''}`;
    } else {
        result.reason = 'empty-output';
        result.detail = `no fresh output within ${Math.round(budget / 1000)} s${status ? ` (status: ${status})` : ''}`;
    }
    await pressStop(page);
    result.ms = Date.now() - started;
    result.nextPrevious = held.text;
    return result;
}

// ---------------------------------------------------------------- route row
async function setupRoute (page, row) {
    if (HARDWARE_PROFILES.has(row.profile)) return {unavailable: `hardware route ${row.profile} needs a physical device`};
    if (TRAINERS[row.language]) return {trainer: true};
    const machine = await chooseMachine(page, row.machine);
    // rcx, spike and w65c02 are not in the device menu: loading one of their
    // examples from the library selects the machine, so the case does that.
    if (!machine.ok && machine.missing) return {ok: true, note: `${machine.why}; the example library selects it`};
    if (!machine.ok) return {unavailable: machine.why};
    const language = await chooseLanguage(page, row.language);
    if (!language.ok) return {unavailable: language.why};
    const target = profileTarget(row);
    if (target) {
        const chosen = await selectByValue(page, target.select, target.value).catch(error => ({ok: false, why: error.message}));
        if (!chosen.ok && chosen.notShown) return {ok: true, note: `${chosen.why}; the route's only profile is implied`};
        if (!chosen.ok && (chosen.disabled || chosen.missing)) return {unavailable: chosen.why};
        if (!chosen.ok) return {error: chosen.why};
    }
    // Pick the route's run action in the split button when it is listed already.
    const wanted = expectedRun(row, row.examples[0]);
    const selection = await runSelection(page);
    if (wanted && selection) {
        const option = selection.options.find(item => wanted.includes(item.value));
        if (option && !option.disabled && selection.value !== option.value) {
            await runControl(page).locator('select').selectOption(option.value, {force: true}).catch(() => {});
        }
    }
    return {ok: true};
}

const shotsTaken = new Set();
async function maybeShot (page, result) {
    const key = `${result.route}|${result.reason}`;
    if (result.status !== 'fail' || shotsTaken.has(key)) return;
    shotsTaken.add(key);
    mkdirSync(shotDir, {recursive: true});
    const file = join(shotDir, `${key.replace(/[^\w.-]+/g, '_')}.png`);
    await page.screenshot({path: file, timeout: 8000}).then(() => { result.screenshot = file; }).catch(() => {});
}

async function waitForLoad (signal) {
    const perCpu = () => loadavg()[0] / cpus().length;
    const since = Date.now();
    while (!signal.aborted && perCpu() > maxLoad && Date.now() - since < maxLoadWait) {
        if (Date.now() - since < 1000) console.error(`load ${perCpu().toFixed(1)}/cpu > ${maxLoad}: waiting up to ${maxLoadWait / 1000} s`);
        await sleep(15000, undefined, {signal});
    }
    return perCpu();
}

// ---------------------------------------------------------------- main
mkdirSync(dirname(outPath), {recursive: true});
const streamPath = `${outPath}.jsonl`;
const results = existsSync(streamPath) && flag('resume') ? readFileSync(streamPath, 'utf8').split('\n').filter(Boolean)
    .map(line => JSON.parse(line)) : [];
assert.ok(results.every(item => item.sourceRevision === sourceRevision), 'Existing shard results are for a different source revision');
const done = new Set(results.map(item => `${item.route}|${item.id}`));
if (!flag('resume')) writeFileSync(streamPath, '');
const record = result => {
    delete result.nextPrevious;
    result.sourceRevision = sourceRevision;
    results.push(result);
    appendFileSync(streamPath, `${JSON.stringify(result)}\n`);
    const tag = result.status === 'pass' ? 'PASS' : result.status === 'unavailable' ? 'UNAV' : 'FAIL';
    console.log(`${tag} ${result.route} ${result.id}${result.reason ? ` [${result.reason}] ${result.detail}` : ''}` +
        (verbose ? ` ${JSON.stringify(result.signals || {})}` : ''));
};
const total = rows.reduce((sum, row) => sum + row.examples.length, 0);
console.log(`shard ${shardIndex}/${shardCount}: ${rows.length} routes, ${total} cases → ${outPath}`);
const startedAt = Date.now();
const launch = () => chromium.launch({headless: true, executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,
    handleSIGINT: false, handleSIGTERM: false});
const stopping = new AbortController();
let browser;
const stop = (signal, code) => {
    if (stopping.signal.aborted) return;
    stopping.abort();
    process.exitCode = code;
    console.error(`${signal}: stopping the example matrix. Completed cases can be resumed.`);
    void browser?.close().catch(() => {});
};
const onInterrupt = () => stop('SIGINT', 130);
const onTerminate = () => stop('SIGTERM', 143);
process.on('SIGINT', onInterrupt);
process.on('SIGTERM', onTerminate);
// A crashed or closed browser is replaced, so it cannot fail every later case.
const freshContext = async () => {
    stopping.signal.throwIfAborted();
    if (!browser.isConnected()) {
        console.error('browser disconnected: relaunching');
        browser = await launch();
        stopping.signal.throwIfAborted();
    }
    return browser.newContext({viewport: {width: 1560, height: 960}, locale: 'en-US', serviceWorkers: 'block'})
    .then(async context => {
        await context.addInitScript(() => {
            localStorage.setItem('bw-starter-v1-complete', '1');
            localStorage.setItem('bw-right-pane-hidden', '0');
            localStorage.setItem('bw-diagnostic-capture', '1');
            Object.defineProperty(navigator, 'serial', {configurable: true, value: undefined});
        });
        // --init-script FILE: extra instrumentation for diagnosing one case
        // (its console output is kept by --trace).
        for (const file of values('init-script')) await context.addInitScript({path: file});
        return context;
    });
};
try {
    browser = await launch();
    routes: for (const row of rows) {
        if (stopping.signal.aborted) break;
        const pending = row.examples.filter(example => !done.has(`${routeKey(row)}|${example.id}`));
        if (!pending.length) continue;
        const load = await waitForLoad(stopping.signal);
        if (stopping.signal.aborted) break;
        let context = await freshContext();
        let page = null;
        let setup = null;
        const open = async () => {
            if (page) await context.close().catch(() => {});
            if (page) context = await freshContext();
            page = await newPage(context);
            setup = await setupRoute(page, row);
            if (verbose) console.log(routeKey(row), 'setup', JSON.stringify(setup), JSON.stringify(await runSelection(page)));
        };
        try {
            await open();
        } catch (error) {
            setup = {error: error.message.split('\n')[0]};
        }
        if (stopping.signal.aborted) break;
        console.log(`-- ${routeKey(row)} (${pending.length} cases, load ${load.toFixed(1)}/cpu)${setup?.ok ? '' : ` ${JSON.stringify(setup)}`}`);
        let previous = '';
        for (const example of pending) {
            if (stopping.signal.aborted) break routes;
            const base = {route: routeKey(row), machine: row.machine, language: row.language, profile: row.profile,
                id: example.id, title: example.title};
            if (setup?.unavailable) { record({...base, status: 'unavailable', reason: 'unavailable', detail: setup.unavailable}); continue; }
            if (setup?.error) {
                // Retry the setup once on a fresh page before blaming the case.
                try { await open(); } catch (error) { setup = {error: error.message.split('\n')[0]}; }
                if (stopping.signal.aborted) break routes;
                if (setup?.unavailable) { record({...base, status: 'unavailable', reason: 'unavailable', detail: setup.unavailable}); continue; }
                if (setup?.error) { record({...base, status: 'fail', reason: 'harness-error', detail: `route setup: ${setup.error}`}); continue; }
            }
            let result;
            const traceFrom = flag('trace') ? {console: page.__console.length, diag: await lastDiagnosticId(page)} : null;
            try {
                result = await runCase(page, row, example, previous);
                previous = result.nextPrevious || previous;
                // A hosted toolchain that was briefly unreachable is not the
                // example's failure: try once more and say so.
                if (result.status === 'fail' && /unreachable|Failed to fetch|NetworkError|ETIMEDOUT/i.test(result.detail || '')) {
                    const first = result.detail;
                    result = await runCase(page, row, example, previous);
                    previous = result.nextPrevious || previous;
                    result.notes.push(`retried after a network failure: ${first.slice(0, 100)}`);
                }
            } catch (error) {
                result = {...base, status: 'fail', reason: 'harness-error', detail: error.message.split('\n')[0].slice(0, 240)};
            }
            if (stopping.signal.aborted) break routes;
            // A case that failed before Run (loading, routing) still gets its trace.
            if (traceFrom && !result.trace) {
                const entries = (await diagnostics(page)).filter(entry => entry.id > traceFrom.diag);
                result.trace = {console: page.__console.slice(traceFrom.console).slice(-40),
                    diagnostics: entries.map(entry => `${entry.level || 'info'} ${entry.area}: ${entry.event} ${JSON.stringify(entry.fields || {}).slice(0, 200)}`).slice(-40)};
            }
            if (result.status === 'fail') await maybeShot(page, result);
            if (stopping.signal.aborted) break routes;
            record(result);
            if (result.status === 'fail' && ['timeout', 'harness-error', 'wrong-route'].includes(result.reason)) {
                try { await open(); previous = ''; } catch (error) { setup = {error: error.message.split('\n')[0]}; }
            }
        }
        await context.close().catch(() => {});
    }
} catch (error) {
    if (!stopping.signal.aborted) throw error;
} finally {
    await browser?.close().catch(error => {
        if (!stopping.signal.aborted) throw error;
    });
    process.off('SIGINT', onInterrupt);
    process.off('SIGTERM', onTerminate);
    const summary = {pass: 0, fail: 0, unavailable: 0};
    for (const result of results) summary[result.status]++;
    const byReason = {};
    for (const result of results.filter(item => item.status === 'fail')) byReason[result.reason] = (byReason[result.reason] || 0) + 1;
    writeFileSync(outPath, JSON.stringify({url, sourceRevision, shard: `${shardIndex}/${shardCount}`, routes: rows.map(routeKey),
        startedAt: new Date(startedAt).toISOString(), seconds: Math.round((Date.now() - startedAt) / 1000),
        summary, byReason, results}, null, 1));
    console.log(`done in ${Math.round((Date.now() - startedAt) / 1000)} s: ${JSON.stringify(summary)} ${JSON.stringify(byReason)}`);
}
