#!/usr/bin/env node
// SPDX-License-Identifier: BSD-3-Clause
// Inventory every construct in the unchanged pinned IDEs (and the libraries
// they INSTALL) that the independent compiler refuses. Tooling only: it uses
// the compiler's opt-in recovery mode (collectCompilerDiagnostics), which is
// never used for real compilation, plus an independent lexical scan that lists
// every occurrence of names the compiler cannot reach after a first refusal.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {dirname, join, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseArgs} from 'node:util';
import {loadLockedLibraries} from '../src/library-lock.mjs';
import {decodeInterpreterSource} from '../src/detokenize.mjs';
import {collectCompilerDiagnostics} from '../src/compiler/index.mjs';
import {listCompilerTargets} from '../src/compiler-target-catalog.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const {values} = parseArgs({options: {upstream: {type: 'string'}, out: {type: 'string'}, 'primary-only': {type: 'boolean'},
    'browser-file-io': {type: 'boolean'}, help: {type: 'boolean'}}});
if (values.help) {
    console.log('Usage: node scripts/inventory-ide.mjs [--upstream BBCSDL_CHECKOUT] [--out DIR] [--browser-file-io]\n' +
        'Collect every compiler refusal in the locked IDE sources and their INSTALLed libraries\n' +
        'on every catalog route (libraries: native and wasm32-wasi), using recovery mode.\n' +
        '--primary-only limits the IDEs to native/native-bbcsdl and wasm32-wasi (quick check).\n' +
        '--browser-file-io enables the existing virtual file I/O profile on both WASM targets.\n' +
        'Writes DIR/inventory.json and DIR/tables.md (default: print JSON to stdout).');
    process.exit(0);
}

const sha256 = value => createHash('sha256').update(value).digest('hex');
const lock = JSON.parse(readFileSync(join(root, 'ide/upstream.lock.json'), 'utf8'));
const sdl = JSON.parse(readFileSync(join(root, 'sdl/upstream.lock.json'), 'utf8')).bbcSDL;
if (lock.schemaVersion !== 1 || lock.bbcSDL.commit !== sdl.commit || lock.bbcSDL.repository !== sdl.repository)
    throw new Error('IDE lock must match the pinned SDL interpreter source');
const commit = lock.bbcSDL.commit;
const checkout = resolve(values.upstream || process.env.CRISP_BASIC_UPSTREAM || join(root, '.build/BBCSDL'));
const git = args => execFileSync('git', ['-C', checkout, ...args], {maxBuffer: 64 << 20, stdio: ['ignore', 'pipe', 'pipe']});
if (git(['rev-parse', '--verify', commit + '^{commit}']).toString().trim() !== commit)
    throw new Error('Unexpected upstream identity');

// ---------------------------------------------------------------- sources
function load(path, expected = null) {
    const bytes = git(['show', commit + ':' + path]);
    if (expected && (bytes.length !== expected.bytes || sha256(bytes) !== expected.sha256))
        throw new Error('IDE source SHA-256/size mismatch: ' + path);
    const source = decodeInterpreterSource(bytes, {filename: path});
    return {path, bytes: bytes.length, sha256: sha256(bytes), source, lines: source.split(/\r?\n/)};
}

// Mask string contents and comments so lexical scans only see code. Returns,
// per line, code text (same columns; strings become "~~~"), the string literals
// with their columns, and statement-start columns.
function lexLines(lines) {
    const out = [];
    let inData = false;
    for (const text of lines) {
        const continuation = /^\s*\\/.test(text);
        if (!continuation) inData = false;
        let code = '', strings = [], starts = [], i = 0, atStart = true, star = null;
        if (inData) { out.push({text, code: ' '.repeat(text.length), strings, starts, star}); continue; }
        while (i < text.length) {
            const ch = text[i];
            if (ch === '"') {
                let j = i + 1, value = '';
                for (; j < text.length; j++) {
                    if (text[j] === '"') { if (text[j + 1] === '"') { value += '"'; j++; continue; } break; }
                    value += text[j];
                }
                strings.push({column: i + 1, value});
                code += '"' + '~'.repeat(Math.max(0, Math.min(j, text.length) - i - 1)) + (j < text.length ? '"' : '');
                i = j + 1;
                atStart = false;
                continue;
            }
            if (atStart && ch === '*') { star = {column: i + 1, text: text.slice(i + 1)}; code += ' '.repeat(text.length - i); break; }
            if (ch === ':') { code += ch; i++; atStart = true; continue; }
            if (ch === ' ' || ch === '\t' || (ch === '\\' && continuation && !code.trim())) { code += ch; i++; continue; }
            if (atStart) starts.push(i + 1);
            const word = /^[A-Za-z_][A-Za-z0-9_]*/.exec(text.slice(i))?.[0];
            if (word === 'REM') { code += ' '.repeat(text.length - i); break; }
            if (word === 'DATA' && atStart) { code += ' '.repeat(text.length - i); inData = /\\\s*$/.test(text); break; }
            if (word) {
                code += word;
                i += word.length;
                atStart = word === 'THEN' || word === 'ELSE';
                continue;
            }
            code += ch;
            i++;
            atStart = false;
        }
        if (!/\\\s*$/.test(text) || !inData) inData = inData && /\\\s*$/.test(text);
        out.push({text, code, strings, starts, star});
    }
    return out;
}

const stringAt = (lex, column) => lex.strings.find(s => s.column >= column && /^[\s(]*$/.test(lex.code.slice(column - 1, s.column - 1)));
const firstWord = value => (/^\s*\*?\s*([A-Za-z_][A-Za-z0-9_.]*|\S)/.exec(value)?.[1] ?? '(empty)').toUpperCase();
const keywordsBeforeOperand = new Set(['TO', 'AND', 'OR', 'EOR', 'NOT', 'THEN', 'ELSE', 'STEP', 'SYS', 'PRINT', 'RETURN',
    'IF', 'UNTIL', 'WHILE', 'MOD', 'DIV', 'OF', 'WHEN', 'CALL', 'USR', 'LOCAL', 'DIM']);

function scan(program) {
    const occurrences = [];
    const add = (category, key, line, column) => occurrences.push({category, key, line, column});
    program.lex.forEach((lex, index) => {
        const line = index + 1, code = lex.code;
        if (lex.star) add('star command', '*' + firstWord(lex.star.text), line, lex.star.column);
        for (const m of code.matchAll(/\bSYS\b\s*(\()?/g)) {
            if (/\bON\s*$/.test(code.slice(0, m.index))) continue;
            const literal = stringAt(lex, m.index + m[0].length + 1);
            const rest = code.slice(m.index + m[0].length);
            const name = literal ? literal.value : /^`[^`]+`/.test(rest) ? /^`[^`]+`/.exec(rest)[0] + " (pointer variable)" :
                '(computed: ' + rest.split(/[,)]/)[0].trim() + ')';
            add(m[1] ? 'SYS() query' : 'SYS call', name, line, m.index + 1);
        }
        for (const m of code.matchAll(/\bOSCLI\b\s*/g)) {
            const rest = code.slice(m.index + m[0].length);
            const literal = rest.startsWith('"') ? lex.strings.find(s => s.column === m.index + m[0].length + 1) : null;
            add('OSCLI', literal ? firstWord(literal.value) : '(computed)', line, m.index + 1);
        }
        for (const m of code.matchAll(/@([A-Za-z_][A-Za-z0-9_]*)?(%%|%|\$|&|\.|\{)?/g)) {
            const prefix = /([A-Za-z0-9_]+)$/.exec(code.slice(0, m.index))?.[1];
            if (prefix && !/^(LEN|VAL|ASC|EVAL|NOT|AND|OR|EOR|MOD|DIV|TO|STEP|THEN|ELSE|PRINT|RETURN)$/.test(prefix)) {
                add('name with @ suffix', '@' + (m[1] ?? ''), line, m.index + 1);
                continue;
            }
            const base = '@' + (m[1] ?? '');
            const key = m[2] === '.' || m[2] === '{' ? base + '{}' : base + (m[2] ?? '');
            add('system variable', key, line, m.index + 1);
        }
        for (const m of code.matchAll(/\bINSTALL\b\s*/g)) {
            const literal = lex.strings.find(s => s.column > m.index);
            add('INSTALL', literal ? literal.value : '(computed)', line, m.index + 1);
        }
        const inVdu = column => /\bVDU\b[^:]*$/.test(code.slice(0, column - 1));
        for (let c = 0; c < code.length; c++) {
            const ch = code[c];
            if (!'?!|$^]['.includes(ch)) continue;
            const before = code.slice(0, c).trimEnd();
            const prev = before.at(-1) ?? '';
            const prevWord = /([A-Za-z_][A-Za-z0-9_]*)$/.exec(before)?.[1];
            const operand = !prev || /[(,=<>+\-*\/:;#']/.test(prev) || (prevWord && keywordsBeforeOperand.has(prevWord));
            if (ch === '$' && (/[A-Za-z0-9_]/.test(code[c - 1] ?? '') || code[c - 1] === '$')) continue;
            if (ch === '$' && !operand) continue;
            if (ch === '|' && inVdu(c + 1)) continue;
            if (ch === '^' && !operand) continue;
            if (ch === '[' || ch === ']') { if (operand || ch === '[') add('indirection/address', ch === '[' ? '[ assembler' : 'unary ] (64-bit)', line, c + 1); continue; }
            const key = ch === '^' ? '^ address-of' : (operand ? 'unary ' : 'binary ') + ch;
            add('indirection/address', key, line, c + 1);
        }
        const words = [
            ['CALL', 'native call'], ['USR', 'native call'], ['EVAL', 'EVAL'], ['CHAIN', 'program launch'],
            ['RUN', 'program launch'], ['QUIT', 'QUIT'], ['GOTO', 'GOTO/GOSUB'], ['GOSUB', 'GOTO/GOSUB'],
            ['LOMEM', 'interpreter memory'], ['TOP', 'interpreter memory'], ['PAGE', 'interpreter memory'],
            ['HIMEM', 'interpreter memory'], ['OPENIN', 'file I/O'], ['OPENOUT', 'file I/O'], ['OPENUP', 'file I/O'],
            ['BGET', 'file I/O'], ['BPUT', 'file I/O'], ['PTR', 'file I/O'], ['EXT', 'file I/O'], ['EOF', 'file I/O'],
            ['CLOSE', 'file I/O'], ['PRIVATE', 'PRIVATE'], ['TRACE', 'TRACE'], ['LIBRARY', 'INSTALL']];
        for (const [word, category] of words)
            for (const m of code.matchAll(new RegExp('\\b' + word + '\\b', 'g'))) add(category, word, line, m.index + 1);
        for (const m of code.matchAll(/\b(INPUT|PRINT|GET\$|INKEY\$?)\s*#/g)) add('file I/O', m[1] + '#', line, m.index + 1);
        for (const m of code.matchAll(/\bON\s+(CLOSE|TIME|MOVE|MOUSE|SYS|ERROR)(\s+LOCAL)?\b/g))
            add('event/error handler', 'ON ' + m[1] + (m[2] ? ' LOCAL' : ''), line, m.index + 1);
        for (const m of code.matchAll(/\bDIM\s+([A-Za-z_][A-Za-z0-9_]*(?:%%|%|&)?)\s+(LOCAL\s+)?[^\s(,{]/g))
            add('memory DIM', m[2] ? 'DIM var LOCAL size' : 'DIM var size', line, m.index + 1);
    });
    return occurrences;
}

// ---------------------------------------------------------------- programs
const ides = lock.bbcSDL.files.map(file => ({name: file.name, kind: 'ide', ...load(file.path, file)}));
const libraries = new Map();
function libraryClosure(program) {
    const found = [];
    program.lex.forEach((lex, index) => {
        for (const m of lex.code.matchAll(/\bINSTALL\s*@lib\$\s*\+\s*"/g)) {
            const literal = lex.strings.find(s => s.column === m.index + m[0].length);
            if (literal) found.push({name: literal.value, line: index + 1});
        }
    });
    return found;
}
for (const program of ides) program.lex = lexLines(program.lines);
const queue = ides.flatMap(program => libraryClosure(program).map(entry => entry.name));
while (queue.length) {
    const name = queue.shift();
    if (libraries.has(name)) continue;
    const path = 'lib/' + name + (name.includes('.') ? '' : '.bbc');
    const library = {name, kind: 'library', ...load(path)};
    library.lex = lexLines(library.lines);
    libraries.set(name, library);
    queue.push(...libraryClosure(library).map(entry => entry.name));
}
const programs = [...ides, ...libraries.values()];
const definedIn = new Map();
for (const program of programs)
    program.lines.forEach((text, index) => {
        const m = /^\s*DEF\s*((?:PROC|FN)[A-Za-z0-9_@`]+)/.exec(text);
        if (m && !definedIn.has(m[1] + '@' + program.name)) definedIn.set(m[1] + '@' + program.name, index + 1);
    });
const definers = name => programs.filter(p => definedIn.has(name + '@' + p.name)).map(p => p.name);

// ---------------------------------------------------------------- routes
const targets = listCompilerTargets();
const routes = targets.map(target => ({target: target.id, numericProfile: target.numericProfile,
    ...(target.id === 'native' ? {allowFileIO: true, allowNativeGraphics: true} : {}),
    ...(values['browser-file-io'] && ['wasm32-wasi', 'wasm32-brickwright'].includes(target.id) ?
        {allowFileIO: true} : {})}));
routes.push({target: 'native', numericProfile: 'binary64', allowFileIO: true, allowNativeGraphics: true});
const routeId = route => route.target + '/' + route.numericProfile;
const primaryRoutes = ['native/native-bbcsdl', 'wasm32-wasi/binary64'];

const stripLocation = message => message.replace(/^.*?:\d+:\d+: /, '');
const structural = /^(statement (ELSE|ENDIF|ENDCASE|ENDWHILE|UNTIL|NEXT|WHEN|OTHERWISE|ENDPROC) is outside|unexpected (ELSE|ENDIF|ENDPROC|NEXT|UNTIL|ENDWHILE|ENDCASE|WHEN|OTHERWISE)\b|NEXT contains variables|expected ENDPROC|expected (ENDIF|ENDWHILE|UNTIL|NEXT|ENDCASE))/;

function classify(owner, diagnostic) {
    // A diagnostic in linked library code names the library's file.
    const program = programs.find(p => p.path === diagnostic.filename) ?? owner;
    const text = program.lines[diagnostic.line - 1] ?? '';
    const lex = program.lex[diagnostic.line - 1];
    const at = text.slice(diagnostic.column - 1);
    const message = stripLocation(diagnostic.message);
    const code = diagnostic.code;
    let m;
    if (code === 'forbidden-feature' && message === 'OS calls are not portable') {
        if (/^SYS\s*\(/.test(at)) {
            const literal = stringAt(lex, diagnostic.column + /^SYS\s*\(/.exec(at)[0].length);
            return {group: 'SYS() availability query', key: literal?.value ?? '(computed)', phase: 'P20-C3'};
        }
        if (/^SYS\b/.test(at)) {
            const literal = stringAt(lex, diagnostic.column + 3);
            const tick = /^SYS\s*(`[^`]+`)/.exec(at)?.[1];
            return {group: 'SYS call', key: literal?.value ?? (tick && tick + " (pointer variable)") ?? '(computed: ' + at.slice(3).split(/[,:]/)[0].trim() + ')', phase: 'P20-C3'};
        }
        if (/^OSCLI\b/.test(at)) {
            const rest = at.slice(5).trimStart();
            const literal = rest.startsWith('"') ? stringAt(lex, diagnostic.column + 5) : null;
            return {group: 'OSCLI command', key: literal ? firstWord(literal.value) : '(computed)', phase: 'P20-C5'};
        }
    }
    if (code === 'unsupported-os-command' && (m = /^OS command \*(\S+)/.exec(message)))
        return {group: 'star command', key: '*' + m[1].toUpperCase(), phase: 'P20-C5'};
    if (code === 'unsupported-system-variable' && (m = /(assignment to )?system variable (\S+)/.exec(message)))
        return {group: m[1] ? 'system variable assignment' : 'system variable read',
            key: m[2] + (/^@[A-Za-z_]\w*[.{]/.test(at) ? '{}' : ''), phase: 'P20-C2'};
    if (/^indirection, assembler/.test(message))
        return {group: 'indirection operator', key: at[0] === ']' ? '] (64-bit)' : at[0] === '[' ? '[ assembler' : at[0], phase: 'P20-C2'};
    if (/unsupported expression \^/.test(message) || (/^\^/.test(at) && code === 'unsupported-syntax'))
        return {group: 'address-of ^', key: '^', phase: 'P20-C2'};
    if (/raw memory|raw byte-size|direct interpreter memory|DIM .*memory|memory block/i.test(message) || code === 'unsupported-memory-profile')
        return {group: 'interpreter memory / raw layout', key: message.replace(/\s+\(.*$/, ''), phase: 'P20-C2'};
    if (message === 'dynamic library loading is unsupported') {
        const literal = lex.strings.find(s => s.column > diagnostic.column);
        return {group: 'INSTALL', key: literal?.value ?? '(computed)', phase: 'P20-C4'};
    }
    if (code === 'undefined-procedure' && (m = /undefined (\S+)/.exec(message))) {
        const where = definers(m[1]);
        if (where.includes(program.name) || (owner.kind === 'ide' && where.length &&
            where.every(name => (owner.installed ??= new Set(libraryClosure(owner).map(entry => entry.name))).has(name))))
            return {group: 'secondary: own DEF was refused', key: m[1], phase: 'secondary', secondary: true};
        if (where.length) return {group: 'library PROC/FN (needs INSTALL)', key: m[1] + ' [' + where.join(',') + ']', phase: 'P20-C4'};
        return {group: 'undefined PROC/FN', key: m[1], phase: 'P20-C4'};
    }
    if (message.startsWith('EVAL')) return {group: 'EVAL', key: 'EVAL', phase: 'P20-C4'};
    if (message === 'native calls are not portable') return {group: 'CALL/USR', key: /^\w+/.exec(at)?.[0] ?? '?', phase: 'P20-C3'};
    if (message === 'dynamic program loading is unsupported') return {group: 'CHAIN/RUN', key: /^\w+/.exec(at)?.[0] ?? '?', phase: 'P20-C5'};
    if (code === 'unsupported-file-io') return {group: 'file I/O', key: (/^[A-Z$#]+/.exec(at)?.[0] ?? '?'), phase: 'P20-C5'};
    if (code === 'unsupported-event-handler' && (m = /^ON (\w+)/.exec(message)))
        return {group: 'event handler', key: 'ON ' + m[1], phase: 'P20-C6'};
    if (code === 'unsupported-continuation' || code === 'unsupported-jump' || /continued|physical line|GOTO|GOSUB|ON ERROR/.test(message))
        return {group: 'record/control form', key: message, phase: 'P20-C6'};
    if (/^(expected an assignment operator|unexpected [?!] after statement|assembler, indirection)/.test(message) &&
        /[?!$|\]]/.test(text))
        return {group: 'indirection operator', key: /^(unexpected|expected)/.test(message) ?
            'binary ?/! (' + (message.startsWith('expected') ? 'assignment target' : 'operand') + ')' : 'statement-level $/!/? store', phase: 'P20-C2'};
    if (/^(unsupported expression FN|statement PROC is outside)/.test(message))
        return {group: 'indirect PROC/FN call through pointer', key: message.includes('FN') ? 'FN(ptr)(...)' : 'PROC(ptr)(...)', phase: 'P20-C3'};
    if (/^unexpected @\w+ after statement/.test(message))
        return {group: 'name with @ suffix (library-private names)', key: /@\w+/.exec(message)[0], phase: 'P20-C4'};
    if (message === 'ENDPROC outside PROC') return {group: 'secondary: orphaned block keyword', key: message, phase: 'secondary', secondary: true};
    if (message === 'expected #, found (' && /PTR\s*$/.test(text.slice(0, diagnostic.column - 1))) return {group: 'address-of ^', key: 'PTR(...) address', phase: 'P20-C2'};
    if (message === 'expected a static variable name')
        return {group: 'LOCAL/assignment of system variable or indirection', key: at.split(/[,:]/)[0].trim(), phase: 'P20-C2'};
    if (/^unexpected (BY|TO) after statement/.test(message) || /file forms are outside/.test(message))
        return {group: 'file I/O', key: 'GET$#ch BY/TO', phase: 'P20-C5'};
    if (message === 'DEF requires a PROC or FN name') return {group: 'DEF section marker (not PROC/FN)', key: 'DEF __label__', phase: 'P20-C6'};
    if (/^nested definitions/.test(message)) return {group: 'shared-body or unterminated DEF', key: text.trim().slice(0, 40), phase: 'P20-C6'};
    if (/^duplicate definition/.test(message)) return {group: 'duplicate DEF', key: message.replace('duplicate definition ', ''), phase: 'P20-C4'};
    if (code === 'arity') return {group: 'secondary: arity after duplicate DEF', key: message, phase: 'secondary', secondary: true};
    if (/^statement ; is outside/.test(message)) return {group: 'THEN; / empty-statement form', key: ';', phase: 'P20-C6'};
    if (/ON ERROR LOCAL is only valid|^LOCAL is only valid|unsupported expression LOCAL|relative RESTORE|function result outside FN/.test(message))
        return {group: 'record/control form', key: message, phase: 'P20-C6'};
    if (code === 'target-precision') return {group: '64-bit integer (%%) on binary64 route', key: message, phase: 'P20-C2'};
    if (/DIM raw memory/.test(message)) return {group: 'interpreter memory / raw layout', key: message, phase: 'P20-C2'};
    if (code === 'unsupported-return-argument' && /^(FN|PROC)[\w@`]+\(\)/.test(at))
        return {group: 'PROC/FN reference as value (callback)', key: /^(FN|PROC)[\w@`]+\(\)/.exec(at)[0], phase: 'P20-C3'};
    if (code === 'unsupported-array-argument' && /^\w+[$%&#]*\(\)/.test(at))
        return {group: 'whole array as a RETURN integer (array address)', key: message, phase: 'P20-C2'};
    if (code === 'unsupported-library-form') return {group: 'library code: line jumps, READ/RESTORE/DATA', key: message, phase: 'P20-C4'};
    if (code === 'unsupported-install') return {group: 'INSTALL', key: message, phase: 'P20-C4'};
    if (message === 'a PROC call is not an expression') return {group: 'PROC/FN reference as value (callback)', key: at.split(/[,)]/)[0], phase: 'P20-C3'};
    if (structural.test(message))
        return {group: 'secondary: orphaned block keyword', key: message, phase: 'secondary', secondary: true};
    return {group: 'language form: ' + code, key: message, phase: 'unassigned'};
}

// A whole-file refusal before parsing (no diagnostics at all) hides the rest.
// Fallback: blank that logical record (its physical lines keep their numbers)
// and retry, recording each masked record. Lexical-only evidence for them.
// A masked UNTIL/WHILE record keeps a neutral loop keyword so later blocks
// still close; other masked records become empty lines.
// IDEs link the hash-locked libraries they INSTALL (static linkage, W2);
// diagnostics in linked library code carry the library's filename.
const linkedLibraries = loadLockedLibraries({checkout});
function attempt(program, route) {
    const shift = program.kind === 'library' ? 1 : 0;
    const lines = [...program.lines], masked = [];
    const fix = d => d && {...d, line: d.line - (d.filename === program.path ? shift : 0), message: stripLocation(d.message)};
    for (;;) {
        const source = (shift ? 'END\n' : '') + lines.join('\n');
        const result = collectCompilerDiagnostics(source, {...route, filename: program.path,
            ...(program.kind === 'ide' ? {libraries: linkedLibraries} : {})});
        const fatal = fix(result.fatal);
        if (fatal && fatal.filename === program.path && !result.diagnostics.length && masked.length < 50 && lines[fatal.line - 1]?.trim()) {
            let first = fatal.line - 1, last = fatal.line - 1;
            while (first > 0 && /\\\s*$/.test(lines[first - 1])) first--;
            while (last < lines.length - 1 && /\\\s*$/.test(lines[last])) last++;
            masked.push({...fatal, maskedLines: [first + 1, last + 1]});
            // Keep loop structure: a masked UNTIL/WHILE record keeps its keyword.
            const head = /^\s*(UNTIL|WHILE)\b/.exec(lines[first])?.[1];
            for (let k = first; k <= last; k++) lines[k] = '';
            if (head) lines[first] = head === 'UNTIL' ? 'UNTIL TRUE' : 'WHILE FALSE';
            continue;
        }
        return {route: routeId(route), fatal, masked,
            diagnostics: [...masked.map(m => ({...m, stage: 'masked-record'})),
                ...result.diagnostics.map(fix).filter(d => d.line >= 1)]};
    }
}

const results = [];
for (const program of programs) {
    const programRoutes = program.kind === 'ide' && !values['primary-only'] ? routes : routes.filter(r => primaryRoutes.includes(routeId(r)));
    const attempts = programRoutes.map(route => attempt(program, route));
    for (const a of attempts) for (const d of a.diagnostics) {
        Object.assign(d, classify(program, d));
        if (d.filename && d.filename !== program.path) d.linkedLibrary = programs.find(p => p.path === d.filename)?.name ?? d.filename;
    }
    for (const a of attempts) if (a.fatal) Object.assign(a.fatal, classify(program, a.fatal));
    for (const a of attempts) for (const m of a.masked) Object.assign(m, classify(program, m));
    const primaryKey = d => `${d.filename}:${d.line}:${d.column}:${d.code}:${d.message}`;
    const base = new Set(attempts.find(a => a.route === 'native/native-bbcsdl').diagnostics.map(primaryKey));
    const routeSummary = attempts.map(a => {
        const own = new Set(a.diagnostics.map(primaryKey));
        const extra = a.diagnostics.filter(d => !base.has(primaryKey(d)));
        const extraGroups = {};
        for (const d of extra) extraGroups[d.code + ': ' + d.message] = (extraGroups[d.code + ': ' + d.message] ?? 0) + 1;
        return {route: a.route, diagnostics: a.diagnostics.length,
            inLinkedLibraries: a.diagnostics.filter(d => d.linkedLibrary).length, fatal: a.fatal, maskedRecords: a.masked.length,
            notOnNative: extra.length, missingVsNative: [...base].filter(k => !own.has(k)).length, notOnNativeByMessage: extraGroups};
    });
    const occurrences = scan(program);
    results.push({name: program.name, kind: program.kind, path: program.path, bytes: program.bytes, sha256: program.sha256,
        decodedUtf8Sha256: sha256(program.source), physicalLines: program.lines.length,
        installs: libraryClosure(program), routeSummary,
        primary: Object.fromEntries(attempts.filter(a => primaryRoutes.includes(a.route)).map(a => [a.route, a])),
        occurrences});
}

// ---------------------------------------------------------------- grouping
function groupDiagnostics(diagnostics) {
    const groups = new Map();
    for (const d of diagnostics) {
        const g = groups.get(d.group) ?? {group: d.group, phase: d.phase, count: 0, keys: new Map()};
        g.count++;
        const k = g.keys.get(d.key) ?? {key: d.key, count: 0, lines: [], example: null};
        k.count++;
        const linked = d.linkedLibrary ? d.linkedLibrary + ':' : '';
        k.lines.push(linked + d.line + ':' + d.column);
        k.example ??= {line: d.line, code: d.code, message: d.message, ...(d.linkedLibrary ? {library: d.linkedLibrary} : {})};
        g.keys.set(d.key, k);
        groups.set(d.group, g);
    }
    return [...groups.values()].sort((a, b) => b.count - a.count)
        .map(g => ({...g, keys: [...g.keys.values()].sort((a, b) => b.count - a.count || a.key.localeCompare(b.key))}));
}
function groupOccurrences(occurrences) {
    const map = new Map();
    for (const o of occurrences) {
        const id = o.category + '\u0000' + o.key;
        const e = map.get(id) ?? {category: o.category, key: o.key, count: 0, lines: []};
        e.count++;
        e.lines.push(o.line);
        map.set(id, e);
    }
    return [...map.values()].sort((a, b) => a.category.localeCompare(b.category) || b.count - a.count || a.key.localeCompare(b.key));
}
for (const r of results) {
    for (const a of Object.values(r.primary)) a.groups = groupDiagnostics(a.diagnostics);
    r.lexical = groupOccurrences(r.occurrences);
    delete r.occurrences;
}

const sourcePaths = ['scripts/inventory-ide.mjs', 'src/compiler/index.mjs', 'src/detokenize.mjs', 'src/source.mjs',
    'ide/upstream.lock.json', 'ide/libraries.lock.json', 'sdl/upstream.lock.json', 'src/compiler-target-catalog.mjs',
    'src/compiler/linkage.mjs', 'src/graphics-protocol.mjs', 'src/library-lock.mjs'];
const receipt = {schemaVersion: 1, format: 'crispbasic-ide-refusal-inventory',
    scope: 'Compiler refusals collected with opt-in recovery (tooling only) plus a lexical occurrence scan; no C toolchain, no execution',
    method: {
        ...(values['browser-file-io'] ? {browserFileIO: true} : {}),
        recovery: 'A refused statement is skipped to its boundary (: / end of record / ELSE); a refused outermost expression is skipped lexically and replaced by 0; a refused generator statement is dropped. Route-level checks after parsing and whole-file passes still stop at the first refusal (reported as fatal).',
        limits: 'Refusals later in an already-refused statement or expression are hidden from the compiler pass (see the lexical scan). Diagnostics classed secondary are consequences of earlier recovery. Libraries are compiled standalone as END followed by the library text; IDEs link the hash-locked libraries they INSTALL (ide/libraries.lock.json), and diagnostics in linked library code name the library.'
    },
    upstream: {repository: lock.bbcSDL.repository, commit},
    host: {platform: process.platform, architecture: process.arch, node: process.version},
    sourceInputs: sourcePaths.map(path => ({path, sha256: sha256(readFileSync(join(root, path)))})),
    routes: routes.map(routeId), primaryRoutes, programs: results};

// ---------------------------------------------------------------- markdown tables
function compactLines(list) {
    return list.join(', ');
}
function tables() {
    const out = ['# Generated refusal tables', '',
        'Generated by `node scripts/inventory-ide.mjs --out validation/ide-inventory-20261204`. Do not edit by hand.',
        'Line:column positions are physical lines of the decoded locked sources (library lines exclude the inserted `END`).', ''];
    for (const r of results) {
        out.push(`## ${r.name} (${r.path})`, '', `${r.physicalLines} physical lines, ${r.bytes} bytes, SHA-256 \`${r.sha256}\`.`, '');
        out.push('### Routes', '', '| Route | Diagnostics | In linked library code | Not on native | Fatal (stops recovery) |', '|---|---:|---:|---:|---|');
        for (const s of r.routeSummary)
            out.push(`| ${s.route} | ${s.diagnostics} | ${s.inLinkedLibraries} | ${s.notOnNative} | ${s.fatal ? `${s.fatal.line}:${s.fatal.column} ${s.fatal.code}: ${s.fatal.message}` : ''} |`);
        out.push('');
        for (const [route, a] of Object.entries(r.primary)) {
            out.push(`### Compiler refusals on ${route}: ${a.diagnostics.length}`, '');
            if (a.fatal) out.push(`Fatal: ${a.fatal.line}:${a.fatal.column} \`${a.fatal.code}\` ${a.fatal.message}`, '');
            out.push('| Group | Phase | Count |', '|---|---|---:|');
            for (const g of a.groups) out.push(`| ${g.group} | ${g.phase} | ${g.count} |`);
            out.push('');
            for (const g of a.groups) {
                out.push(`#### ${g.group} (${g.phase}): ${g.count}`, '', '| Key | Count | Positions | Example |', '|---|---:|---|---|');
                for (const k of g.keys) {
                    const ex = (programs.find(p => p.name === (k.example.library ?? r.name)).lines[k.example.line - 1] ?? '').trim().replaceAll('|', '\\|');
                    out.push(`| \`${k.key.replaceAll('|', '\\|')}\` | ${k.count} | ${compactLines(k.lines)} | \`${ex.slice(0, 90)}\` |`);
                }
                out.push('');
            }
        }
        out.push('### Lexical occurrences (all, independent of the compiler)', '', '| Category | Key | Count | Lines |', '|---|---|---:|---|');
        for (const o of r.lexical) out.push(`| ${o.category} | \`${o.key.replaceAll('|', '\\|')}\` | ${o.count} | ${o.lines.join(', ')} |`);
        out.push('');
    }
    return out.join('\n');
}

if (values.out) {
    const dir = resolve(values.out);
    mkdirSync(dir, {recursive: true});
    writeFileSync(join(dir, 'inventory.json'), JSON.stringify(receipt, null, 1) + '\n');
    writeFileSync(join(dir, 'tables.md'), tables() + '\n');
    for (const r of results)
        console.log(r.name, Object.entries(r.primary).map(([k, a]) => `${k}=${a.diagnostics.length}` +
            `${a.diagnostics.some(d => d.linkedLibrary) ? ` (linked ${a.diagnostics.filter(d => d.linkedLibrary).length})` : ''}${a.fatal ? ' fatal' : ''}`).join(' '));
} else console.log(JSON.stringify(receipt, null, 1));
