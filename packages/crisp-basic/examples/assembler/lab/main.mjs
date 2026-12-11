// SPDX-License-Identifier: BSD-3-Clause
import {createAssemblySession} from '../../../src/assembler/session.mjs';
import {assemblyContext, scanAssembly, instructionHelp} from '../../../src/assembler/editor.mjs';
import {disasmZ80} from '../../../src/assembler/bw-board/z80-disasm.js';
import {disasm6502} from '../../../src/assembler/bw-board/w65c02-disasm.js';
import {NMOS6502_FORMS, W65C02_FORMS} from '../../../src/assembler/bw-board/m6502-asm.js';
import {electronPanel} from './electron.mjs';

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
lessons.push(
    ['MOS · Cursor', MOS, 'Watch &0070. OSBYTE 135 reads H (72) at the cursor. Replace Hello with World to read W (87).', 'mos.bas'],
    ['MOS · Read a line', MOS_LINE, 'Type a name in Input and end it with Return. Watch &0710 to see OSWORD write the line and its terminator.', 'line.bas', 'Ada\n'],
    ['Five-byte real', REAL, 'Watch &0700. Each increment of the exponent doubles the value. Try 5.25.', 'real.bas']
);
const z80Lesson = lessons.length;
lessons.push(
    ['Multiply · Z80', Z80_MULTIPLY, 'Choose Trace multiply. Watch EXX move the product from HL to HL′. Try n%=9.', 'multiply.bas'],
    ['Memory table', Z80_TABLE, 'Watch &2023. Each turn adds n% to A and stores the next multiple. Try n%=10.', 'table.bas'],
    ['Indexed bits', [
        'DIM code% 63','P%=code%','[OPT 2','LD IX,code%+62','LD (IX+1),2','SET 5,(IX+1)',
        'BIT 5,(IX+1)','RET',']','CALL code%','PRINT code%?63','END'
    ].join('\n'), 'Watch &203F. Continue to see SET change 2 to 34. Step into BIT and check Z. Replace SET with RES.'],
    ['Stack and pairs', [
        'DIM code% 63','P%=code%','[OPT 2','LD HL,&1234','PUSH HL','POP DE',
        'LD (code%+60),DE','RET',']','CALL code%','PRINT code%?60','PRINT code%?61','END'
    ].join('\n'), 'Watch &FFFA and choose Stack. PUSH saves 34 then 12 in ascending address order. Step into POP to read DE.']
);
lessons.push(['Five-byte real', Z80_REAL,
    'Watch &0704. The exponent is the last byte in a fractional BBCZ80 number. Try 5.25.', 'real.bas']);
const electronLesson = lessons.length;
lessons.push(
    ['Pixels', ELECTRON.pixels, 'Trace pixels stops after STA &3000. Step twice to light the two ends of the next row. Try &AA instead of &FF.', 'pixels.bas'],
    ['Colour bands', ELECTRON.colour, 'Run, then click any stripe to find its byte. Watch &3A00 for the first yellow pair. Replace &03 with &30 to turn red into blue.', 'colour.bas'],
    ['String art', ELECTRON.strings, 'Watch &5940 as the 6502 stamps a white diamond onto the BASIC drawing. Try factor%=3 and choose Expand.', 'strings.bas'],
    ['Held keys', ELECTRON.keys, 'Select Shift and A, watch &0070 and run. Release A before continuing. Compare INKEY and OSBYTE 129.', 'keys.bas'],
    ['ULA tone', ELECTRON.tone, 'Watch &FE07 and run. Click ♪ to hear the selected frequency. Change n%=70 to 141 to halve it.', 'tone.bas'],
    ['Clock interrupt', ELECTRON.irq, 'Watch &0072. Step through PLA and RTI to see the interrupted loop resume, then continue to print IRQ 1.', 'irq.bas']
);
const starterLesson = lessons.length;
lessons.push(...STARTER_WORKSHOPS);
const librarySize = lessons.length;
const el = id => document.getElementById(id);
const cpuMenu = el('assembler');
const recent = {nmos6502: 0, w65c02: flagLesson, z80: z80Lesson, electron: electronLesson};
let assembler = cpuMenu.value, followStack = false, traceExchange = false;
const z80 = () => assembler === 'z80';
const electron = () => cpuMenu.value === 'electron';
const editor = el('editor'), paint = el('paint'), numbers = el('numbers'), watch = el('watch');
const video = electronPanel(a => { watch.value = hex(a, 4); go(a & 0xffe0); });
const lesson = el('lesson'), input = el('input'), suggestions = el('suggestions');
const hex = (n, width = 2) => (n >>> 0).toString(16).toUpperCase().padStart(width, '0');
const address = n => '&' + hex(n, 4);
const readAddress = field => /^&?[a-f0-9]{1,4}$/i.test(field.value) ? parseInt(field.value.replace('&',''), 16) : null;
const text = (id, value) => { el(id).textContent = value; };
const lines = new Set(), addresses = new Set();
let run, generation = 0, state, busy = false, scan, focusLine, menu, choice, page = 0x2000;
let selected = 0, saved = MULTIPLY, filename = 'multiply.bas';
const workshop = i => i >= starterLesson && i < librarySize;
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
    el('tour').hidden = ![0, z80Lesson, electronLesson].includes(selected) && !workshop(selected);
    text('tour', workshop(selected) ? 'Trace 6502' : electron() ? 'Trace pixels' : 'Trace multiply');
    el('tour').title = workshop(selected) ? 'Restart the activity and watch its routine write to &0072' :
        electron() ? 'Restart and watch the first video byte at &3000' :
        z80() ? 'Break before USR and after EXX' : 'Break before USR and watch the store to &201F';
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
function navigate(line, select = false, column) {
    const row = scan.rows[line - 1];
    if (!row) return;
    editor.focus({preventScroll: true});
    // Columns from the source map start after the optional BASIC line number.
    const prefix = row.record.match(/^[ \t]*\d+/)?.[0].length ?? 0;
    const at = column ? row.offset + prefix + column - 1 : row.offset;
    const span = column && instructionAt(row, at);
    editor.setSelectionRange(span?.start ?? row.offset, span?.end ?? row.offset + (select ? row.record.length : 0));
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
// Multiple instructions can share one numbered BASIC line. Use the editor's
// tokens so quoted colons, comments, labels and brackets are handled once.
function instructionAt(row, position) {
    let token;
    for (const item of row.tokens) {
        if (item.kind === 'bracket' || item.kind === 'comment' || item.text === ':') {
            if (item.start >= position) break;
            token = null;
        } else if (item.kind === 'opcode' && item.start <= position) token = item;
    }
    if (!token) return null;
    const stop = row.tokens.find(t => t.start > token.start &&
        (t.kind === 'bracket' || t.kind === 'comment' || t.text === ':'));
    const start = token.start;
    const instruction = editor.value.slice(start, stop?.start ?? row.offset + row.record.length).trimEnd();
    return {start, end: start + instruction.length, opcode: token.text.toUpperCase(), instruction};
}
const formName = (opcode, syntax) => syntax === 'implied' ? opcode : opcode + ' ' + syntax;
function cursor() {
    suggestions.hidden = true;
    const start = editor.selectionStart, end = editor.selectionEnd;
    const line = editor.value.slice(0, start).split('\n').length;
    text('location', line + ' / ' + scan.rows.length);
    const span = z80() && instructionAt(scan.rows[line - 1], end);
    const opcode = span?.opcode ?? assemblyContext(scan, end)?.opcode;
    const forms = instructionHelp(opcode, {assembler, instruction: span?.instruction});
    el('forms').hidden = !z80() || forms.length === 0;
    if (!el('forms').hidden) {
        const first = forms[0];
        const detail = forms.length === 1 ?
            formName(opcode, first.syntax) + ' · ' + first.encoding + ' · ' + first.cycles + ' T' :
            opcode + ' · ' + forms.length + ' forms';
        text('context', detail + (first.guest === false ? ' · Cannot run in this guest' : ''));
        el('forms').onclick = () => {
            text('referenceTitle', 'Z80 · ' + opcode);
            const all = instructionHelp(opcode, {assembler});
            el('formRows').replaceChildren(...all.map(({syntax, encoding, cycles}) => {
                const tr = node('tr');
                if (forms.length === 1 && syntax === first.syntax) tr.className = 'match';
                tr.append(node('td', formName(opcode, syntax)), node('td', encoding), node('td', cycles));
                return tr;
            }));
            el('reference').showModal();
            el('reference').scrollTop = 0;
            el('formRows').querySelector('.match')?.scrollIntoView({block: 'center'});
        };
        return;
    }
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
    const sp = z80() ? state?.lastStep?.after.sp : undefined;
    if (followStack && sp !== undefined) {
        page = Math.max(0, Math.min(0xffd0, (sp & 0xfff8) - 16));
        el('address').value = hex(page, 4);
    }
    el('stack').setAttribute('aria-pressed', String(followStack));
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
            if (electron() && (a & 0xff00) === 0xfe00)
                cell.title += ' · ULA last write, CPU reads may differ';
            if (a === sp) {
                cell.classList.add('pointer');
                cell.title += ' · SP';
            }
            if (a === readAddress(watch)) cell.classList.add('watch');
            if (writes.some(w => w.address === a)) cell.classList.add('written');
            row.append(cell);
        }
        cells.append(row);
    }
    el('memory').replaceChildren(cells);
    const watched = writes.find(w => w.address === readAddress(watch));
    const detail = writes.map(w => address(w.address) + ' ← ' + hex(w.value));
    el('write').title = detail.join(' ');
    text('write', writes.length > 2 ? detail[Math.max(0, writes.indexOf(watched))] + ' · ' + writes.length + ' writes' : detail.join(' '));
}
function go(a, stack = false) {
    followStack = stack;
    page = a;
    el('address').value = hex(a, 4);
    showMemory();
}
el('address').onchange = () => go(readAddress(el('address')) ?? page);
el('stack').onclick = () => go(z80() ? 0xffd0 : 0x1d0, z80());
el('code').onclick = () => go(0x2000);
watch.oninput = showMemory;
watch.onchange = () => {
    const a = readAddress(watch);
    if (a !== null) { watch.value = hex(a, 4); go(a & 0xffe0); video.inspect(a); }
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
            () => navigate(line, true, z80() ? row.column : undefined));
        link.className = 'goto';
        const bytes = state.memory.slice(dest, dest + row.bytes.length);
        const decode = z80() ? disasmZ80 : disasm6502;
        const inst = decode(a => bytes[(a - pc) & 65535] ?? 0, pc);
        let name = 'Data';
        if (row.id >= 0 && !z80() && bytes[0] === 0 && bytes.length === 1) name = 'BRK';
        else if (row.id >= 0 && inst.length === bytes.length && (z80() || documented[assembler].has(bytes[0])))
            name = inst.text.replaceAll('$', '&');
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
    const unit = z80() ? ' T' : ' cycles';
    text('cost', last ? '+' + (cpu.cycles - last.before.cycles) + unit : '');
    const count = state?.instructions;
    text('stats', state ? count + (count === 1 ? ' instruction · ' : ' instructions · ') + state.cycles + unit : '');
    text('cpuName', cpuMenu.selectedOptions[0].text);
    const devices = state?.electron;
    text('aux', devices ? 'ULA ' + hex(devices.status) + (devices.irq ? ' IRQ' : '') :
        z80() && cpu ? 'I ' + hex(cpu.i) + '  R ' + hex(cpu.r) : '');
    el('aux').title = devices ? 'Status at &FE00 · ' + devices.cycles + ' ticks · field ' + devices.frame : '';
    const registers = z80() ? ['pc','sp','ix','iy','af','bc','de','hl','af_','bc_','de_','hl_'] :
        ['pc','a','x','y','p','s'];
    el('registers').classList.toggle('z80', z80());
    el('registers').replaceChildren(...registers.map(key => {
        const name = key.toUpperCase().replace('_', '′');
        const reg = node('span', name);
        reg.dataset.register = key;
        if (key.endsWith('_')) reg.classList.add('shadow');
        if (cpu && last.before[key] !== cpu[key]) reg.classList.add('updated');
        if (z80() && cpu && /^(af|bc|de|hl)/.test(key)) {
            const mark = key.endsWith('_') ? '′' : '';
            reg.title = name[0] + mark + ' = &' + hex(cpu[key] >> 8) + ' · ' +
                name[1] + mark + ' = &' + hex(cpu[key] & 255);
        }
        reg.append(node('strong', cpu ? hex(cpu[key], z80() || key === 'pc' ? 4 : 2) : '—'));
        return reg;
    }));
    const flags = z80() ? ['S','Z','5','H','3','P/V','N','C'] : [...'NV–BDIZC'];
    const meanings = z80() ? ['Sign','Zero','Bit 5','Half carry','Bit 3','Parity / overflow','Subtract','Carry'] :
        ['Negative','Overflow','Unused','Break','Decimal','Interrupt disable','Zero','Carry'];
    el('flags').replaceChildren(...flags.map((name, i) => {
        const set = name !== '–' && cpu && (z80() ? cpu.f : cpu.p) & (128 >> i);
        const flag = node('span', name, set ? 'flag on' : 'flag');
        flag.title = meanings[i] + (cpu && name !== '–' ? set ? ' · 1' : ' · 0' : '');
        return flag;
    }));
    const variables = Object.entries(state?.variables ?? {});
    const bindings = variables.map(([name, v]) => [name, JSON.stringify(v), Number.isInteger(v) ? address(v) : '']);
    for (const [name, array] of Object.entries(state?.arrays ?? {}))
        bindings.push([name + '()', array.values.slice(0, 8).join(', '), array.values.length > 8 ? '…' : '']);
    const vars = bindings.map(values => {
        const row = node('div', undefined, 'var');
        row.append(...values.map(v => node('span', v)));
        return row;
    });
    el('variables').replaceChildren(...(vars.length ? vars : [node('div','No variables yet.', 'empty')]));
    showOutput();
    showMemory();
    video.render(electron(), state, readAddress(watch));
    listing();
    buttons();
}

let raw = false;
function showOutput() {
    const screen = state?.screen, out = el('output'), data = state?.text ?? '';
    el('stream').hidden = el('mosInfo').hidden = !screen;
    el('stream').setAttribute('aria-pressed', String(raw));
    text('stream', raw ? 'Text screen' : 'VDU bytes');
    text('outputTitle', screen ? raw ? 'VDU hex' : 'BBC text' : 'Console');
    out.classList.toggle('screen', !!screen && !raw);
    if (!screen) {
        out.textContent = data;
        out.scrollTop = out.scrollHeight;
        return;
    }
    const {x, y, width, height, cells, mode, calls, pending} = screen;
    text('mosInfo', 'Mode ' + mode + ' · ' + width + '×' + height + ' · (' + x + ',' + y + ') · ' +
        calls + ' MOS' + (pending ? ' · VDU needs ' + pending : ''));
    if (raw) {
        out.textContent = Array.from(data, c => hex(c.charCodeAt(0))).join(' ');
        out.scrollTop = out.scrollHeight;
        return;
    }
    const rows = [];
    for (let i = 0; i < height; i++)
        rows.push(String.fromCharCode(...cells.subarray(i * width, (i + 1) * width)));
    const content = rows.join('\n'), at = y * (width + 1) + x;
    const caret = node('span', content[at], 'caret');
    out.replaceChildren(content.slice(0, at), caret, content.slice(at + 1));
    const top = y * parseFloat(getComputedStyle(out).lineHeight);
    if (top < out.scrollTop || top + 30 > out.scrollTop + out.clientHeight)
        out.scrollTop = Math.max(0, top + 36 - out.clientHeight);
    if (caret.offsetLeft > out.offsetLeft + out.clientWidth) out.scrollLeft = caret.offsetLeft - out.offsetLeft - out.clientWidth / 2;
    else out.scrollLeft = 0;
}
el('stream').onclick = () => { raw = !raw; showOutput(); };

function clearRun(clearStops = false) {
    raw = false;
    generation++;
    traceExchange = false;
    run?.stop();
    run = state = null;
    busy = false;
    highlight();
    if (clearStops) {
        lines.clear();
        addresses.clear();
        watch.value = '';
        video.release();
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
    video.silence();
    const keys = electron() ? {keys: video.keys()} : {};
    busy = true;
    buttons();
    suggestions.hidden = true;
    status('Running', 'Esc stops execution.');
    try {
        if (!run) {
            const session = await createAssemblySession(editor.value, {workerURL, input: input.value, assembler,
                ...(electron() ? {machine: 'electron', ...keys} : {})});
            if (generation !== request) { session.stop(); return; }
            run = session;
        }
        const snapshot = await run.resume(command, {lines: [...lines], addresses: [...addresses], watches: a === null ? [] : [a], ...keys});
        if (generation !== request) return;
        state = snapshot;
        if (traceExchange) {
            traceExchange = false;
            const exchange = state.listing.find(r => r.id >= 0 && r.bytes[0] === 0xd9);
            if (exchange) addresses.add(exchange.dest);
        }
        const {event, reason} = state;
        const line = event?.kind === 'basic' ? event.line : event?.step.source?.line;
        highlight(line);
        if (reason === 'end') {
            run = null;
            status('Finished', 'Program complete. Run again to start with fresh RAM.');
        } else if (event.kind === 'basic') {
            status('Paused', 'BASIC line ' + line + (reason === 'breakpoint' ? ' · breakpoint' : '') +
                (event.basicLine && event.basicLine !== line ? ' · BASIC ' + event.basicLine : '') +
                ((line === 22 && selected === 0) || (line === 12 && selected === z80Lesson) ?
                    ' · Step into USR to follow the loop.' : ''), 'paused');
        } else {
            if (reason === 'write') go(a & 0xffe0);
            const place = event.step.service ? ' · ' + event.step.service : line ? ' · line ' + line : ' · no matching source';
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
    if (electron()) {
        watch.value = workshop(selected) ? '0072' : '3000';
        return resume('continue');
    }
    const index = scan.rows.findIndex(r => /\bUSR\s*\(/.test(r.record));
    if (index < 0) {
        status('No USR', 'Insert a USR expression or open the original Multiply lesson.', 'error');
        return;
    }
    lines.add(index + 1);
    if (z80()) traceExchange = true;
    else watch.value = '201F';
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
    const [title, source, tip, basename, initialInput] = lessons[index];
    const draft = drafts.get(index);
    filename = draft?.filename ?? basename ?? (index === flagLesson ? 'flag.bas' :
        index === 1 ? 'parameters.bas' : title.toLowerCase().replaceAll(' ','-') + '.bas');
    saved = draft?.saved ?? source;
    editor.value = draft?.source ?? source;
    editor.setSelectionRange(0, 0);
    editor.scrollTop = editor.scrollLeft = 0;
    input.value = draft?.input ?? initialInput ?? (index === 4 ? '41' : '');
    input.hidden = !input.value;
    text('tip', index === flagLesson && assembler === 'nmos6502' ?
        'Bit flag uses W65C02 instructions. Run to find the first unsupported instruction or choose W65C02 above.' : tip);
    lesson.value = String(index);
    recent[cpuMenu.value] = index;
    clearRun(true);
}
function chooseCpu() {
    assembler = electron() ? 'nmos6502' : cpuMenu.value;
    document.body.classList.toggle('z80', z80());
    document.body.classList.toggle('electron', electron());
    text('ramSize', electron() ? '32 KiB' : '64 KiB');
    watch.placeholder = electron() ? '3000' : z80() ? '2023' : '201F';
    el('stack').title = z80() ? 'Follow the stack pointer' : 'Show the end of page one';
    lesson.replaceChildren();
    const workshops = node('optgroup');
    workshops.label = 'Electron Starter';
    lessons.forEach(([name], i) => {
        const compatible = electron() ? i >= electronLesson : z80() ? i >= z80Lesson && i < electronLesson : i < z80Lesson;
        if (!compatible && i < librarySize) return;
        if (i === starterLesson) lesson.append(workshops);
        const group = workshop(i) ? workshops : lesson;
        group.append(new Option(name, String(i)));
    });
    load(recent[cpuMenu.value]);
}
lesson.onchange = () => load(Number(lesson.value));
cpuMenu.onchange = chooseCpu;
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
        lesson.add(new Option(file.name, String(lessons.length - 1)));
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
if (ELECTRON_FIRST || location.hash === '#electron') cpuMenu.value = 'electron';
chooseCpu();
if (electron()) el('tour').click();
else resume('continue');
