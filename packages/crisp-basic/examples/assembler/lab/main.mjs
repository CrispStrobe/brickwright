// SPDX-License-Identifier: BSD-3-Clause
import {createAssemblySession} from '../../../src/assembler/session.mjs';
import {assemblyContext, scanAssembly, instructionHelp} from '../../../src/assembler/editor.mjs';
import {disasm6502} from '../../../src/assembler/bw-board/w65c02-disasm.js';
import {NMOS6502_FORMS, W65C02_FORMS} from '../../../src/assembler/bw-board/m6502-asm.js';

const opcodes = forms => new Set(Object.values(forms).flatMap(row => Object.values(row)));
const documented = {nmos6502: opcodes(NMOS6502_FORMS), w65c02: opcodes(W65C02_FORMS)};

const workerURL = URL.createObjectURL(new Blob([LAB_WORKER], {type: 'text/javascript'}));
const lessons = [
    ['Multiply', MULTIPLY, 'Choose Trace multiply to follow the first USR. Edit base%=7 to change the generated code.'],
    ['CALL parameters', PARAMETERS, 'Watch &0700 to catch the sum. The routine updates a number, an array and a string.'],
    ['Change an instruction', [
        'DIM code% 15','P%=code%','[OPT 2','.entry LDA #7','RTS',']',
        'PRINT USR(entry) AND 255','code%?1=42','PRINT USR(entry) AND 255','END'
    ].join('\n'), 'Break at &2000 twice. BASIC replaces the immediate operand between calls.'],
    ['Nested subroutines', [
        'DIM code% 31','FOR pass%=0 TO 2 STEP 2','P%=code%','[OPT pass%','.entry',
        'JSR double','JSR double','RTS','.double','ASL A','RTS',']','NEXT',
        'A%=12','PRINT USR(entry) AND 255','END'
    ].join('\n'), 'Click the first JSR address, run, then inspect the stack. Each ASL doubles A.'],
    ['Read a number', [
        'DIM code% 15','INPUT "Value "n%','P%=code%','[OPT 2','LDA #n%','CLC',
        'ADC #1','RTS',']','PRINT USR(code%) AND 255','END'
    ].join('\n'), 'Try 255 in the Input field. Watch the carry flag when the result wraps.']
];
const flagLesson = lessons.length;
lessons.push(['Bit flag · W65C02', FLAG,
    'Watch &0070. STZ clears the byte, SMB3 sets bit 3 and BBS3 branches. Replace SMB3 with RMB3 to take the other path.']);
const el = id => document.getElementById(id);
const cpuMenu = el('assembler');
const recent = {nmos6502: 0, w65c02: flagLesson};
let assembler = cpuMenu.value;
const editor = el('editor'), paint = el('paint'), numbers = el('numbers'), watch = el('watch');
const lesson = el('lesson'), input = el('input'), suggestions = el('suggestions');
const hex = (n, width = 2) => (n >>> 0).toString(16).toUpperCase().padStart(width, '0');
const address = n => '&' + hex(n, 4);
const readAddress = field => /^&?[a-f0-9]{1,4}$/i.test(field.value) ? parseInt(field.value.replace('&',''), 16) : null;
const text = (id, value) => { el(id).textContent = value; };
const lines = new Set(), addresses = new Set();
let run, generation = 0, state, busy = false, scan, focusLine, menu, choice, page = 0x2000;
let selected = 0, saved = MULTIPLY, filename = 'multiply.bas';
const drafts = new Map();
function node(tag, value, style) {
    const element = document.createElement(tag);
    if (value !== undefined) element.textContent = value;
    if (style) element.className = style;
    return element;
}
function button(label, title, action) {
    const b = node('button', label);
    b.title = title;
    b.onclick = action;
    return b;
}
function toggle(set, value) {
    if (set.has(value)) set.delete(value);
    else set.add(value);
}
function status(label, message = '', style = '') {
    text('badge', label);
    el('badge').className = style;
    text('status', message);
}
function buttons() {
    for (const id of ['run','step','next','tour']) el(id).disabled = busy;
    text('run', run ? '▷ Continue' : '▷ Run');
    el('stop').disabled = !run && !busy;
    el('tour').hidden = selected !== 0;
}
function align() {
    paint.scrollTop = numbers.scrollTop = editor.scrollTop;
    paint.scrollLeft = editor.scrollLeft;
}
function highlight(line) {
    for (const n of [numbers, paint]) {
        n.children[focusLine - 1]?.classList.remove('active');
        n.children[line - 1]?.classList.add('active');
    }
    focusLine = line;
    if (!line) return;
    const top = (line - 1) * parseFloat(getComputedStyle(editor).lineHeight);
    if (top < editor.scrollTop || top + 40 > editor.scrollTop + editor.clientHeight)
        editor.scrollTop = Math.max(0, top - editor.clientHeight / 3);
    align();
}
function navigate(line, select = false) {
    const row = scan.rows[line - 1];
    if (!row) return;
    editor.focus({preventScroll: true});
    editor.setSelectionRange(row.offset, row.offset + (select ? row.record.length : 0));
    editor.scrollLeft = 0;
    highlight(line);
    cursor();
}
function renderEditor() {
    scan = scanAssembly(editor.value, {assembler});
    const code = document.createDocumentFragment(), gutter = document.createDocumentFragment();
    for (const [index, row] of scan.rows.entries()) {
        const line = index + 1;
        const num = button(line, 'Toggle BASIC stop on line ' + line, () => {
            toggle(lines, line);
            num.classList.toggle('break', lines.has(line));
            num.setAttribute('aria-pressed', String(lines.has(line)));
        });
        num.classList.toggle('break', lines.has(line));
        num.setAttribute('aria-pressed', String(lines.has(line)));
        gutter.append(num);
        const div = node('div');
        let at = 0;
        for (const token of row.tokens) {
            const start = token.start - row.offset;
            div.append(row.record.slice(at, start), node('span', token.text, token.kind));
            at = start + token.text.length;
        }
        div.append(row.record.slice(at));
        code.append(div);
    }
    paint.replaceChildren(code);
    numbers.replaceChildren(gutter);
    align();
    cursor();
}
function cursor() {
    suggestions.hidden = true;
    const start = editor.selectionStart, end = editor.selectionEnd;
    const line = editor.value.slice(0, start).split('\n').length;
    text('location', line + ' / ' + scan.rows.length);
    const opcode = assemblyContext(scan, end)?.opcode;
    const forms = instructionHelp(opcode, {assembler});
    const help = forms.map(f => f.syntax + ' ' + f.cycles).join(' · ');
    const restricted = opcode === 'BRK' || forms.some(form => form.guest === false) ?
        ' · Cannot run in this guest' : '';
    text('context', forms.length ? opcode + ' cycles  ' + help + restricted : 'Ctrl + Space in [ ]');
}
function complete() {
    editor.focus();
    menu = assemblyContext(scan, editor.selectionStart);
    if (!menu?.items.length) {
        text('context', 'No completion here');
        return;
    }
    choice = 0;
    suggestions.replaceChildren(...menu.items.map((name, i) => {
        const where = scan.labels.get(name);
        const item = button(name + (where ? '  · line ' + where : ''), 'Insert ' + name, () => accept(i));
        if (!i) item.classList.add('selected');
        return item;
    }));
    suggestions.hidden = false;
    suggestions.scrollTop = 0;
}
function accept(i) {
    editor.focus();
    editor.setSelectionRange(menu.start, menu.end);
    const item = menu.items[i];
    if (!document.execCommand('insertText', false, item)) {
        editor.setRangeText(item, menu.start, menu.end, 'end');
        editor.dispatchEvent(new Event('input'));
    }
    suggestions.hidden = true;
}
editor.onkeydown = e => {
    if ((e.ctrlKey || e.metaKey) && e.code === 'Space') {
        e.preventDefault();
        complete();
    } else if (!suggestions.hidden && ['ArrowDown', 'ArrowUp', 'Enter', 'Tab', 'Escape'].includes(e.key)) {
        e.preventDefault();
        e.stopPropagation();
        if (e.key === 'Escape') suggestions.hidden = true;
        else if (e.key === 'Enter' || e.key === 'Tab') accept(choice);
        else {
            suggestions.children[choice].classList.remove('selected');
            choice = (choice + (e.key === 'ArrowDown' ? 1 : -1) + menu.items.length) % menu.items.length;
            suggestions.children[choice].classList.add('selected');
            suggestions.children[choice].scrollIntoView({block: 'nearest'});
        }
    }
};
editor.onclick = cursor;
editor.onselect = () => { if (suggestions.hidden) cursor(); };
editor.onkeyup = () => { if (suggestions.hidden) cursor(); };
editor.onscroll = align;
el('complete').onclick = complete;

function showMemory() {
    const cells = document.createDocumentFragment();
    const writes = state?.lastStep?.writes ?? [];
    for (let r = 0; r < 6; r++) {
        const row = node('div', undefined, 'dataRow');
        const start = (page + r * 8) & 65535;
        row.append(node('span', hex(start, 4)));
        for (let k = 0; k < 8; k++) {
            const a = (start + k) & 65535, value = state?.memory[a] ?? 0;
            const cell = node('span', hex(value), value ? '' : 'zero');
            cell.title = address(a) + ' = ' + value;
            if (a === readAddress(watch)) cell.classList.add('watch');
            if (writes.some(w => w.address === a)) cell.classList.add('written');
            row.append(cell);
        }
        cells.append(row);
    }
    el('memory').replaceChildren(cells);
    text('write', writes.length ? writes.map(w => address(w.address) + ' ← ' + hex(w.value)).join(' ') : '');
}
function go(a) {
    page = a;
    el('address').value = hex(a, 4);
    showMemory();
}
el('address').onchange = () => go(readAddress(el('address')) ?? page);
el('stack').onclick = () => go(0x1d0);
el('code').onclick = () => go(0x2000);
watch.oninput = showMemory;
watch.onchange = () => {
    const a = readAddress(watch);
    if (a !== null) { watch.value = hex(a, 4); go(a & 0xffe0); }
};

function listing() {
    const rows = state?.listing ?? [], list = el('listing');
    const fragment = document.createDocumentFragment();
    text('count', rows.length + (state?.truncated ? '+' : '') + ' rows');
    if (!rows.length) fragment.append(node('div', 'Run a program to see the assembled bytes.', 'empty'));
    for (const row of rows) {
        const {dest, pc, line, changed} = row;
        const div = node('div', undefined, 'listingRow');
        const stop = button(hex(dest, 4), 'Toggle stop after ' + address(dest), () => {
            toggle(addresses, dest);
            stop.classList.toggle('break', addresses.has(dest));
            stop.setAttribute('aria-pressed', String(addresses.has(dest)));
        });
        stop.classList.toggle('break', addresses.has(dest));
        stop.setAttribute('aria-pressed', String(addresses.has(dest)));
        div.append(stop);
        const link = button('', 'Go to assembly line ' + line + ' · P% ' + address(pc) + ' · OPT ' + row.opt,
            () => navigate(line, true));
        link.className = 'goto';
        const bytes = state.memory.slice(dest, dest + row.bytes.length);
        const inst = disasm6502(a => bytes[a - pc] ?? 0, pc);
        const name = row.id < 0 ? 'Data' : bytes[0] === 0 && bytes.length === 1 ? 'BRK' :
            documented[assembler].has(bytes[0]) && inst.length === bytes.length ? inst.text.replaceAll('$','&') : 'Data';
        link.append(node('span', [...bytes].map(b => hex(b)).join(' ')), node('span', (changed ? '* ' : '') + name), node('span', line));
        div.append(link);
        if (changed) div.classList.add('changed');
        if (dest === state.lastStep?.before.pc) div.classList.add('active');
        fragment.append(div);
    }
    list.replaceChildren(fragment);
    const active = list.querySelector('.active');
    if (active && state?.event?.kind === 'cpu') list.scrollTop += active.getBoundingClientRect().y - list.getBoundingClientRect().y - list.clientHeight / 2;
    text('listingHint', rows.some(r => r.changed) ? '* Bytes changed since assembly.' : 'Click an address to toggle a CPU stop.');
}
function renderState() {
    const last = state?.lastStep, cpu = last?.after;
    text('current', last ? address(last.before.pc) + '   ' + last.text.replaceAll('$', '&') : 'Waiting for CALL or USR');
    text('cost', last ? '+' + (cpu.cycles - last.before.cycles) + ' cycles' : '');
    text('stats', state ? state.instructions + ' instructions · ' + state.cycles + ' cycles' : '');
    el('registers').replaceChildren(...['PC','A','X','Y','P','S'].map(name => {
        const reg = node('span', name);
        reg.append(node('strong', cpu ? hex(cpu[name.toLowerCase()], name === 'PC' ? 4 : 2) : '—'));
        return reg;
    }));
    el('flags').replaceChildren(...[...'NV–BDIZC'].map((name, i) => node('span', name,
        cpu && cpu.p & (128 >> i) && i !== 2 ? 'flag on' : 'flag')));
    const variables = Object.entries(state?.variables ?? {});
    const bindings = variables.map(([name, v]) => [name, JSON.stringify(v), typeof v === 'number' ? address(v) : '']);
    for (const [name, array] of Object.entries(state?.arrays ?? {}))
        bindings.push([name + '()', array.values.slice(0, 8).join(', '), array.values.length > 8 ? '…' : '']);
    const vars = bindings.map(values => {
        const row = node('div', undefined, 'var');
        row.append(...values.map(v => node('span', v)));
        return row;
    });
    el('variables').replaceChildren(...(vars.length ? vars : [node('div','No variables yet.', 'empty')]));
    text('output', state?.text ?? '');
    el('output').scrollTop = el('output').scrollHeight;
    showMemory();
    listing();
    buttons();
}

function clearRun(clearStops = false) {
    generation++;
    run?.stop();
    run = state = null;
    busy = false;
    highlight();
    if (clearStops) {
        lines.clear();
        addresses.clear();
        watch.value = '';
        go(0x2000);
        renderEditor();
    }
    status('Ready', 'Run from the first line or step through the source.');
    renderState();
}
async function resume(command) {
    if (busy) return;
    const a = readAddress(watch);
    if (watch.value && a === null) {
        status('Check address', 'Use one to four hexadecimal digits for the watch.', 'error');
        watch.focus();
        return;
    }
    const request = ++generation;
    busy = true;
    buttons();
    suggestions.hidden = true;
    status('Running', 'Esc stops execution.');
    try {
        if (!run) {
            const session = await createAssemblySession(editor.value, {workerURL, input: input.value, assembler});
            if (generation !== request) { session.stop(); return; }
            run = session;
        }
        const snapshot = await run.resume(command, {lines: [...lines], addresses: [...addresses], watches: a === null ? [] : [a]});
        if (generation !== request) return;
        state = snapshot;
        const {event, reason} = state;
        const line = event?.kind === 'basic' ? event.line : event?.step.source?.line;
        highlight(line);
        if (reason === 'end') {
            run = null;
            status('Finished', 'Program complete. Run again to start with fresh RAM.');
        } else if (event.kind === 'basic') {
            status('Paused', 'BASIC line ' + line + (reason === 'breakpoint' ? ' · breakpoint' : '') +
                (line === 22 && selected === 0 ? ' · Step into USR to follow the loop.' : ''), 'paused');
        } else {
            if (reason === 'write') go(a & 0xffe0);
            const place = line ? ' · line ' + line : ' · no matching source';
            status('Paused', (reason === 'write' ? 'Write at ' + address(a) + ' · ' : '') +
                cpuMenu.selectedOptions[0].text + ' ' + address(event.step.before.pc) + place, 'paused');
        }
    } catch (err) {
        if (generation !== request) return;
        clearRun();
        if (err.line) navigate(err.line, true);
        status('Error', (err.line ? 'Line ' + err.line + ' · ' : '') + err.message, 'error');
    } finally {
        if (generation === request) {
            busy = false;
            renderState();
        }
    }
}
el('run').onclick = () => resume('continue');
el('step').onclick = () => resume('step');
el('next').onclick = () => resume('basic');
el('stop').onclick = () => { clearRun(); status('Stopped', 'The next run starts with fresh RAM.'); };
el('reset').onclick = () => clearRun(true);
el('tour').onclick = () => {
    clearRun(true);
    const index = scan.rows.findIndex(r => /\bUSR\s*\(/.test(r.record));
    if (index < 0) {
        status('No USR', 'Insert a USR expression or open the original Multiply lesson.', 'error');
        return;
    }
    lines.add(index + 1);
    watch.value = '201F';
    renderEditor();
    resume('continue');
};
el('help').onclick = () => el('guide').showModal();
el('licenses').onclick = () => el('notice').showModal();
text('licenseText', NOTICES);
el('inputButton').onclick = () => {
    input.hidden = !input.hidden;
    if (!input.hidden) input.focus();
};
editor.oninput = () => {
    suggestions.hidden = true;
    clearRun();
    renderEditor();
    for (const n of lines) if (n > scan.rows.length) lines.delete(n);
    text('tip', 'Edited source · Save .bas keeps a copy of this program.');
};
input.oninput = () => clearRun();
document.addEventListener('keydown', e => {
    if (document.querySelector('dialog[open]')) return;
    const id = {F5: 'run', F10: 'next', F11: 'step', Escape: 'stop'}[e.key];
    if (id) { e.preventDefault(); el(id).click(); }
});
function load(index) {
    suggestions.hidden = true;
    if (scan) drafts.set(selected, {source: editor.value, saved, input: input.value, filename});
    selected = index;
    const [title, source, tip] = lessons[index];
    const draft = drafts.get(index);
    filename = draft?.filename ?? (index === flagLesson ? 'flag.bas' :
        index === 1 ? 'parameters.bas' : title.toLowerCase().replaceAll(' ','-') + '.bas');
    saved = draft?.saved ?? source;
    editor.value = draft?.source ?? source;
    editor.setSelectionRange(0, 0);
    editor.scrollTop = editor.scrollLeft = 0;
    input.value = draft?.input ?? (index === 4 ? '41' : '');
    input.hidden = !input.value;
    text('tip', index === flagLesson && assembler === 'nmos6502' ?
        'Bit flag uses W65C02 instructions. Run to find the first unsupported instruction or choose W65C02 above.' : tip);
    lesson.selectedIndex = index;
    recent[assembler] = index;
    clearRun(true);
}
lessons.forEach(([name]) => lesson.add(new Option(name)));
lesson.onchange = () => load(lesson.selectedIndex);
cpuMenu.onchange = () => {
    assembler = cpuMenu.value;
    load(recent[assembler]);
};
el('open').onclick = () => el('file').click();
el('file').onchange = async () => {
    const request = generation;
    const file = el('file').files[0];
    el('file').value = '';
    if (!file) return;
    if (file.size > 131072) return status('Error', 'Source exceeds 64 KiB.', 'error');
    try {
        const bytes = new Uint8Array(await file.arrayBuffer());
        if (request !== generation) return;
        let source;
        try { source = new TextDecoder('utf-8', {fatal: true}).decode(bytes); }
        catch { source = [...bytes].map(b => String.fromCharCode(b)).join(''); }
        if (source.length > 65536 || source.includes('\0')) throw new Error('Choose a text listing up to 64 KiB.');
        lessons.push([file.name, source, 'Local file · Choose Run or Step into.']);
        lesson.add(new Option(file.name));
        load(lessons.length - 1);
        filename = file.name;
        saved = editor.value;
    } catch (error) { if (request === generation) status('Error', error.message, 'error'); }
};
el('save').onclick = () => {
    const a = node('a');
    a.href = URL.createObjectURL(new Blob([editor.value], {type: 'text/plain;charset=utf-8'}));
    a.download = filename.replace(/(?:\.bas|\.txt)?$/i, '.bas');
    a.click();
    saved = editor.value;
    text('tip', 'Download requested · ' + a.download);
    setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
window.onbeforeunload = e => {
    if (editor.value !== saved || Array.from(drafts.entries()).some(([key, d]) => key !== selected && d.source !== d.saved)) {
        e.preventDefault();
        e.returnValue = '';
    }
};
load(recent[assembler]);
resume('continue');
