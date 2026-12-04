// SPDX-License-Identifier: BSD-3-Clause
// Consumer admission checks, not a BASIC parser or a dialect translator.
// ACK remains responsible for ordinary syntax/type diagnostics. These checks
// identify BBC runtime requirements before loading a compiler or sending source.

const portableCalls = new Set([
    'PROCPINMODE', 'PROCDIGITALWRITE', 'PROCDIGITALTOGGLE', 'PROCDELAY',
    'FNDIGITALREAD', 'FNMILLIS'
]);

export class AckSourceProfileError extends Error {
    constructor (diagnostic) {
        const location = `${diagnostic.filename}:${diagnostic.line}:${diagnostic.column}`;
        const {message, ...fields} = diagnostic;
        super(`${location}${diagnostic.basicLine === null ? '' : ` (BASIC line ${diagnostic.basicLine})`}: ${message}`);
        this.name = 'AckSourceProfileError';
        Object.assign(this, fields);
        this.diagnostics = [Object.freeze({...diagnostic})];
    }
}

// Retain physical positions while ignoring strings and DATA values. REM has
// ACK's statement extent (to ':' or EOL); apostrophe comments run to EOL.
// No token or normalized text is returned to the compiler.
function statements (source) {
    const result = [];
    for (const [lineIndex, text] of source.split(/\r\n|\n|\r/).entries()) {
        const numbered = /^\s*(\d+)(?=\s|[A-Za-z?])/.exec(text);
        const basicLine = numbered ? Number(numbered[1]) : null;
        let tokens = [], data = false, comment = false;
        const emit = () => {
            if (tokens.length) result.push({tokens, line: lineIndex + 1, basicLine});
            tokens = []; data = false; comment = false;
        };
        for (let at = numbered ? numbered[0].length : 0; at < text.length;) {
            const char = text[at];
            if (char === ':') { emit(); at++; continue; }
            if (comment) { at++; continue; }
            if (char === "'") break;
            if (char === '"') {
                const start = at++;
                while (at < text.length && text[at] !== '"') at++;
                if (at < text.length) at++;
                if (!data) tokens.push({value: '""', column: start + 1});
                continue;
            }
            if (data || /\s/.test(char)) { at++; continue; }
            const word = /^[A-Za-z_][A-Za-z0-9_.$%!#&]*/.exec(text.slice(at));
            if (word) {
                const value = word[0].toUpperCase();
                const compact = /^(DEF(?=PROC|FN)|(?:THEN|ELSE)(?=PROC|VDU))/.exec(value);
                if (compact) {
                    tokens.push({value: compact[0], column: at + 1});
                    at += compact[0].length;
                    continue;
                }
                if (value.startsWith('REM')) comment = true;
                else {
                    tokens.push({value, column: at + 1});
                    if (value.startsWith('DATA')) data = true;
                }
                at += word[0].length;
            } else {
                tokens.push({value: char, column: at + 1}); at++;
            }
        }
        emit();
    }
    return result;
}

// An ACK scalar or array assignment is not a BBC PROC/VDU statement. The
// same balanced list locates '=' after a single-expression DEF FN's arguments.
// An equality inside the list must not be mistaken for the assignment itself.
const assignmentAt = (tokens, index) => {
    let at = index + 1;
    if (tokens[at]?.value === '(') {
        let depth = 1;
        while (++at < tokens.length && depth) {
            if (tokens[at].value === '(') depth++;
            if (tokens[at].value === ')') depth--;
        }
        if (depth) return -1;
    }
    return tokens[at]?.value === '=' ? at : -1;
};

const onUsesAckDispatch = tokens => {
    let depth = 0;
    for (let index = 1; index < tokens.length; index++) {
        const value = tokens[index].value;
        if (value === '(') depth++;
        else if (value === ')') depth--;
        if (depth !== 0) continue;
        // A BBC ON ... PROC may have an ELSE GOTO/GOSUB fallback. It must
        // not turn the preceding PROC dispatch into an ACK selector.
        if (value === 'ELSE') return false;
        if (/^GO(?:TO|SUB)(?:\d|$)/.test(value)) return true;
    }
    return false;
};

export function ackBasicSourceDiagnostic (source, {filename = 'editor.bas'} = {}) {
    const rows = statements(source);
    const ownFunctions = new Set();
    for (const {tokens} of rows) {
        for (let index = 1; index < tokens.length; index++) {
            if (tokens[index - 1].value === 'DEF' && /^FN[A-Z0-9_]/.test(tokens[index].value) &&
                assignmentAt(tokens, index) !== -1) ownFunctions.add(tokens[index].value);
        }
    }
    for (const row of rows) {
        const {tokens} = row;
        // ACK's ON ... GOTO/GOSUB selectors may use PROC-prefixed variables.
        // Their expression syntax remains the compiler's responsibility;
        // they are distinct from BBC's ON ... PROC dispatch list.
        const onProcedures = tokens[0]?.value === 'ON' && !onUsesAckDispatch(tokens);
        for (let index = 0; index < tokens.length; index++) {
            const token = tokens[index];
            const previous = tokens[index - 1]?.value;
            const statement = index === 0 || ['DEF', 'THEN', 'ELSE'].includes(previous) ||
                (onProcedures && index > 1 && /^PROC/.test(token.value));
            let reason;
            if (statement && /^PROC(?:[A-Z0-9_.$%&]|$)/.test(token.value) &&
                (previous === 'DEF' || assignmentAt(tokens, index) === -1)) {
                reason = portableCalls.has(token.value) ?
                    `${token.value} needs CrispBASIC's portable pin/timing runtime` :
                    'BBC BASIC procedures (PROC/ENDPROC) are unavailable in ACK BASIC';
            } else if (statement && /^(?:VDU\d*|ENDPROC)$/.test(token.value) && assignmentAt(tokens, index) === -1) {
                reason = token.value.startsWith('VDU') ? 'BBC BASIC VDU graphics require the BBC BASIC runtime' :
                    'BBC BASIC procedures (PROC/ENDPROC) are unavailable in ACK BASIC';
            } else if (previous === 'DEF' && /^FN/.test(token.value) && assignmentAt(tokens, index) === -1) {
                reason = 'BBC BASIC multiline FN definitions are unavailable in ACK BASIC; ACK DEF FN needs a single expression on the same line';
            } else if (portableCalls.has(token.value) && token.value.startsWith('FN') && !ownFunctions.has(token.value)) {
                reason = `${token.value} needs CrispBASIC's portable pin/timing runtime`;
            }
            if (reason) return {code: 'ack-basic-dialect', filename, line: row.line,
                column: token.column, basicLine: row.basicLine, feature: token.value,
                message: `${reason}. Select BBC BASIC / CrispBASIC for this source.`};
        }
    }
    return null;
}

export function assertAckSourceProfile (source, route, {filename} = {}) {
    if (route.language === 'basic') {
        const diagnostic = ackBasicSourceDiagnostic(source, {filename});
        if (diagnostic) throw new AckSourceProfileError(diagnostic);
    }
    // Exact compact target pairs share the ABI and console runtime expected
    // by their generated C. Other outputs need their own startup adapters.
    const marker = /^\uFEFF?\s*\/\* CrispBASIC C(89|99) target: ([a-z0-9-]+) \*\//.exec(source);
    if (!marker) return;
    const [, standard, target] = marker;
    if (standard === '89' && route.language === 'c' &&
        ((target === 'cpm8080' && route.platform === 'cpm') ||
            (target === 'em22' && route.platform === 'pc86') ||
            (target === 'msdos' && route.platform === 'msdos86') ||
            (['em22', 'em44'].includes(target) && route.platform === target))) return;
    const message = standard === '99' ?
        `CrispBASIC C99 target '${target}' requires its selected C99/numeric-profile toolchain. ACK BASIC and the ACK C89 route cannot build this output.` :
        `CrispBASIC C89 target '${target}' does not match this qualified ACK route. Choose its matching ACK C route, or build this target with crispbasic compile.`;
    throw new AckSourceProfileError({code: 'ack-crispbasic-profile', filename: filename || 'editor.c',
        line: 1, column: 1, basicLine: null, target, standard: `C${standard}`, message});
}
