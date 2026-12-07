// SPDX-License-Identifier: BSD-3-Clause
// Independent model of the pinned BBCSDL star-command lookup. The table and
// its order are observable: a binary search, '.' abbreviation and a RUN
// fallback decide which command executes. This module only classifies the
// literal command text; executing a command is the generator's decision.

// Sorted exactly as the reference table (byte order of lowercase ASCII).
export const OS_COMMANDS = Object.freeze([
    'bye', 'cd', 'chdir', 'copy', 'del', 'delete', 'dir', 'display',
    'dump', 'ega', 'era', 'erase', 'esc', 'exec', 'float', 'font', 'fx',
    'gsave', 'help', 'hex', 'input', 'key', 'list', 'load', 'lock', 'lowercase',
    'md', 'mdisplay', 'mkdir', 'noega', 'osk', 'output', 'quit', 'rd', 'refresh',
    'ren', 'rename', 'rmdir', 'run', 'save', 'screensave', 'spool', 'spoolon',
    'stereo', 'sys', 'tempo', 'timer', 'tv', 'type', 'unlock', 'voice'
]);
// The console interpreter's table (bbccos.c): the same order without the
// nine SDL-only names. A compiled program without the graphics host looks
// commands up in this table at run time.
export const OS_CONSOLE_COMMANDS = Object.freeze(OS_COMMANDS.filter(name =>
    !['display', 'ega', 'font', 'gsave', 'mdisplay', 'noega', 'osk', 'screensave', 'sys'].includes(name)));
const POWR2 = 32;

const lower = text => text.replace(/[A-Z]/g, c => String.fromCharCode(c.charCodeAt(0) + 32));
const compare = (a, b) => (a < b ? -1 : a > b ? 1 : 0); // Code-unit order; text is Latin-1 bytes.

/** Classify star-command text: the bytes after `*` up to the end of the
 * physical line. Returns {kind: 'empty'} for a blank or `|` comment command,
 * otherwise {kind: 'command', name, argumentOffset}, where name is the
 * reference table entry, 'dir' for a leading '.', or 'run' for an unmatched
 * name, and argumentOffset indexes the first argument byte in text. */
export function resolveOSCommand(text, table = OS_COMMANDS) {
    let start = 0;
    while (text[start] === ' ') start++;
    if (start === text.length || text[start] === '|') return {kind: 'empty'};
    const cpy = lower(text.slice(start));
    let b = 0;
    for (let h = POWR2; h > 0; h >>= 1)
        if (b + h < table.length && compare(cpy, table[b + h]) >= 0) b += h;
    // Without a dot the reference subtracts a null pointer; the resulting
    // index is neither zero nor a usable abbreviation length.
    const dot = cpy.indexOf('.');
    if (dot > 0 && b + 1 < table.length && dot <= table[b + 1].length &&
        table[b + 1].startsWith(cpy.slice(0, dot)))
        b++;
    let p = 0, q = 0;
    const name = table[b];
    while (p < cpy.length && q < name.length && cpy[p] === name[q]) { p++; q++; }
    let command = name;
    if (cpy[p] === '.') p++;
    else if (q < name.length) {
        command = 'run';
        p = cpy[0] === '*' || cpy[0] === '/' ? 1 : 0;
    }
    if (dot === 0) command = 'dir';
    let argumentOffset = start + p;
    while (text[argumentOffset] === ' ') argumentOffset++;
    return {kind: 'command', name: command, argumentOffset};
}

/** The reference ON/OFF argument rule: skip one byte whose bits match 'O',
 * then read a C `%x` integer; the command is ON exactly when that integer is
 * zero or absent. Returns null when more than eight significant hex digits
 * would make the stored value depend on the host C library. */
export function parseOnOff(argument) {
    let i = 0;
    if (argument.length && (argument.charCodeAt(0) & 0x5f) === 0x4f) i++;
    while (i < argument.length && ' \t\n\v\f\r'.includes(argument[i])) i++;
    if (argument[i] === '+' || argument[i] === '-') i++;
    const hex = /^(?:0[xX](?=[0-9A-Fa-f]))?([0-9A-Fa-f]*)/.exec(argument.slice(i))[1];
    const significant = hex.replace(/^0+/, '');
    if (significant.length > 8) return null;
    return {on: significant.length === 0};
}

/** A C `sscanf("%i")` read into an int that starts at zero, as used by *SYS:
 * optional white space and sign, then 0x/0X hexadecimal, 0 octal or
 * decimal digits; no digits leaves zero. Returns null when the magnitude
 * reaches 2^31, where the stored value depends on the host C library. */
export function parseCInteger(argument) {
    let i = 0;
    while (i < argument.length && ' \t\n\v\f\r'.includes(argument[i])) i++;
    let negative = false;
    if (argument[i] === '+' || argument[i] === '-') negative = argument[i++] === '-';
    const rest = argument.slice(i);
    let digits, base;
    if (/^0[xX][0-9A-Fa-f]/.test(rest)) [digits, base] = [/^0[xX]([0-9A-Fa-f]+)/.exec(rest)[1], 16];
    else if (rest[0] === '0') [digits, base] = [/^0([0-7]*)/.exec(rest)[1] || '0', 8];
    else [digits, base] = [/^[0-9]*/.exec(rest)[0], 10];
    if (!digits) return {value: 0};
    const magnitude = BigInt(base === 10 ? digits : (base === 16 ? '0x' : '0o') + digits);
    if (magnitude >= 1n << 31n) return null;
    return {value: Number(negative ? -magnitude : magnitude)};
}

/** *KEY n text: strtol(base 10) for n, then the reference GSTRANS-like
 * parse(): leading spaces skipped; a run of leading quotes opens a quoted
 * string that ends at the next quote;
 * `|!` sets bit 7 of the next byte; `|c` maps '?'..'_' with c^64 and keeps
 * other bytes. Returns {key, bytes} with the parsed bytes (which may contain
 * NUL, stored as by the reference), or {error} for the reference's runtime
 * errors "Bad key"/"Bad string" and for an escape that reads past the end
 * of the line, whose reference behavior is undefined. */
export function parseKeyCommand(argument) {
    let i = 0;
    while (i < argument.length && ' \t\n\v\f\r'.includes(argument[i])) i++;
    const number = /^[+-]?[0-9]+/.exec(argument.slice(i));
    if (!number) return {error: 'bad-key'};
    const key = Number(number[0]);
    if (!Number.isSafeInteger(key) || key < 1 || key > 24) return {error: 'bad-key'};
    let src = i + number[0].length;
    const at = index => index < argument.length ? argument.charCodeAt(index) : 0x0d;
    while (at(src) === 0x20) src++;
    let term = 0;
    // parse() recurses for a quote at the start of each quoted call, so
    // every leading quote is skipped: `""` reaches the line end (Bad string).
    if (at(src) === 0x22) { term = 0x22; while (at(src) === 0x22) src++; }
    const bytes = [];
    while (at(src) !== 0x0d && at(src) !== term) {
        let c, m = 0;
        while ((c = at(src++)) === 0x7c) {
            if (src >= argument.length) return {error: 'escape-past-end'};
            c = at(src++);
            if (c === 0x21) { m = 0x80; if (src >= argument.length) return {error: 'escape-past-end'}; continue; }
            if (c >= 0x3f && c < 0x60) c ^= 0x40;
            break;
        }
        bytes.push((c | m) & 255);
    }
    if (term && at(src) !== term) return {error: 'bad-string'};
    return {key, bytes};
}

/** How a compiled program executes each reference command (P20-C5, W5).
 * host: the graphics host runs the reference oscli() on the exact text
 *   (revision 5 operation 40); its state (VDU, sound, fonts, spool file,
 *   timer, keys) lives there.
 * files: filesystem commands. Native programs with hosted file I/O run an
 *   independent port of the reference code; WASM programs, whose only
 *   filesystem is the graphics host's, forward them like `host`.
 * settings: interpreter flags whose only admitted value is the default
 *   (*HEX 32, *FLOAT 40) and the ignored *TV. *LOWERCASE sets the run-time
 *   flag (liston bit 3) that the compiled number and keyword readers test.
 * catalogue: *DIR. The reference prints the listing with its own outchr(),
 *   so the layout follows the interpreter's COUNT and WIDTH, which a compiled
 *   program keeps itself. Only native programs with hosted file I/O run it:
 *   an independent port of the reference code, printing through the
 *   program's own output. A graphics host would format with its own COUNT
 *   and WIDTH, so the command is never forwarded.
 * process: *RUN (and the RUN fallback for an unmatched name) runs the
 *   reference's system() on a native POSIX host with file I/O: in the SDL
 *   renderer's interpreter (operation 40) for a graphics program, in the
 *   program itself for a console one. BYE and QUIT stay refused.
 * Every other command (memory, listing, catalogue and stream redirection)
 * is refused by name. */
export const OS_COMMAND_FAMILIES = Object.freeze(Object.fromEntries([
    ...['display', 'ega', 'esc', 'font', 'fx', 'gsave', 'key', 'noega', 'osk', 'refresh', 'screensave',
        'spool', 'spoolon', 'stereo', 'sys', 'tempo', 'timer', 'voice'].map(name => [name, 'host']),
    ...['cd', 'chdir', 'del', 'delete', 'era', 'erase', 'lock', 'md', 'mkdir', 'rd', 'ren', 'rename',
        'rmdir', 'unlock'].map(name => [name, 'files']),
    ...['float', 'hex', 'lowercase', 'tv'].map(name => [name, 'settings']),
    ['dir', 'catalogue'],
    ...['bye', 'quit', 'run'].map(name => [name, 'process']),
    ...['copy', 'dump', 'exec', 'help', 'input', 'list', 'load', 'mdisplay', 'output', 'save',
        'type'].map(name => [name, 'refused'])
]));

const refusalReasons = {
    bye: 'ends the interpreter session', quit: 'ends the interpreter session',
    run: 'launches a host process', copy: 'is not in the admitted filesystem set',
    dump: 'prints a host file dump', exec: 'redirects keyboard input from a file',
    help: 'prints the interpreter version', input: 'redirects interpreter input', list: 'lists a tokenized program file',
    load: 'writes interpreter memory', mdisplay: 'displays an image from interpreter memory',
    output: 'redirects interpreter output', save: 'reads interpreter memory', type: 'prints a host file'
};

/** The compiled decision for one command whose argument text is known.
 * Returns {action: 'noop'}, {action: 'run', family} (the runtime executes
 * the text and raises any reference error), {action: 'lowercase', on}
 * (bbccli.c onoff() of the argument) or {action: 'refuse', reason}. */
export function classifyOSCommand(name, argument) {
    const family = OS_COMMAND_FAMILIES[name];
    if ((family === 'process' && name !== 'run') || family === 'refused')
        return {action: 'refuse', reason: `OS command *${name.toUpperCase()} ${refusalReasons[name]}; it is outside the compiled subset`};
    if (family !== 'settings') return {action: 'run', family};
    if (name === 'tv') return {action: 'noop'};
    if (argument === undefined) return {action: 'run', family};
    if (name === 'lowercase') {
        const state = parseOnOff(argument);
        if (!state) return {action: 'refuse', reason: 'OS command *LOWERCASE arguments with more than eight significant hexadecimal digits have host-library-dependent values'};
        return {action: 'lowercase', on: state.on};
    }
    const value = parseCInteger(argument);
    if (!value) return {action: 'refuse', reason: `OS command *${name.toUpperCase()} arguments of magnitude 2^31 or more have host-library-dependent values`};
    const settingDefault = name === 'hex' ? 32 : 40;
    if (value.value === settingDefault) return {action: 'noop'};
    if (name === 'hex' && value.value === 64) return {action: 'refuse', reason: hex64Refusal};
    if (name === 'float' && [32, 64, 80].includes(value.value))
        return {action: 'refuse', reason: `OS command *FLOAT ${value.value} changes the run-time number format of INPUT# and | indirection; only the default *FLOAT 40 is compiled`};
    return {action: 'run', family}; // the reference raises 254 "Bad command"
}
export const hex64Refusal = 'OS command *HEX 64 changes run-time hexadecimal and binary literal, shift and ~ formatting semantics; only the default *HEX 32 is compiled';
// A program literal such as 1e3 is read again by con() each time it runs:
// with *LOWERCASE ON it is one number, otherwise the number ends at the e.
// The compiled program fixes each literal's reading, so a program that can
// set the flag must not contain one.
export const lowercaseLiteralRefusal = 'a number followed by a lowercase e (bbeval.c con() reads it as an exponent only while *LOWERCASE ON is in effect) in a program that can set *LOWERCASE ON';

/** The lookup decision for a run-time command string whose leading bytes
 * are known. Returns the resolveOSCommand result when every possible
 * continuation selects the same command, else null. A prefix decides the
 * binary search exactly when no table name strictly extends its lowercase
 * form: every name is then either at most the prefix or above every
 * extension of it, and a '.' after the prefix cannot select an
 * abbreviation because the following name would have to start with the
 * whole prefix. */
export function resolveOSCommandPrefix(prefix) {
    const cr = prefix.indexOf('\r'), nul = prefix.indexOf('\0');
    if (nul >= 0 && (cr < 0 || nul < cr)) return null;
    if (cr >= 0) return resolveOSCommand(prefix.slice(0, cr));
    let start = 0;
    while (prefix[start] === ' ') start++;
    if (start === prefix.length) return null;
    if (prefix[start] === '|') return {kind: 'empty'};
    const known = lower(prefix.slice(start));
    if (OS_COMMANDS.some(name => name.length > known.length && name.startsWith(known))) return null;
    return resolveOSCommand(prefix);
}
