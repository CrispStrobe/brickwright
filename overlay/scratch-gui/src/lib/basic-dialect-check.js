// SPDX-License-Identifier: BSD-3-Clause
// BBC BASIC listings typed into a Microsoft, Sinclair, Commodore or Locomotive
// interpreter fail line by line with that machine's generic syntax error, far
// from the cause. Before such a run, find the first construct that only BBC
// BASIC has and refuse with a message that names it and the profiles that can
// run the program.

// Structured BBC BASIC (BASIC V / BBC BASIC for Windows/SDL/Z80 v5). Each test
// runs on one statement with strings and REM text removed.
const BBC_ONLY = [
    [/^DEF\s*PROC/i, 'DEF PROC'],
    [/^ENDPROC\b/i, 'ENDPROC'],
    [/^PROC[A-Za-z_@]/i, 'PROC call'],
    [/^REPEAT\b/i, 'REPEAT'],
    [/^UNTIL\b/i, 'UNTIL'],
    [/^ENDIF\b/i, 'ENDIF'],
    [/^ENDWHILE\b/i, 'ENDWHILE'],
    [/^ENDCASE\b/i, 'ENDCASE'],
    [/^CASE\b.*\bOF\s*$/i, 'CASE … OF'],
    [/^LOCAL\b/i, 'LOCAL'],
    [/^DEF\s*FN[A-Za-z_]\w*[%$]?\s*(\(.*\))?\s*$/i, 'multi-line DEF FN']
];

const FIRST_STATEMENT = /^\s*\d*\s*/;

function statements (line) {
    // Remove string literals, then split on colons; stop at REM / ' comments.
    const code = line.replace(/"[^"]*"?/g, '""');
    const parts = [];
    for (const part of code.split(':')) {
        const text = part.trim();
        if (/^(REM\b|')/i.test(text)) break;
        parts.push(text);
    }
    return parts;
}

/**
 * The first BBC-only construct in source, or null.
 * @returns {{line: number, feature: string, text: string}|null}
 */
export function bbcOnlyFeature (source) {
    const lines = String(source || '').replace(/\r\n?/g, '\n').split('\n');
    for (let index = 0; index < lines.length; index++) {
        const body = lines[index].replace(FIRST_STATEMENT, '');
        for (const statement of statements(body)) {
            for (const [pattern, feature] of BBC_ONLY) {
                if (pattern.test(statement)) return {line: index + 1, feature, text: lines[index].trim().slice(0, 60)};
            }
        }
    }
    return null;
}

// Microsoft (6502, 8086, GW-BASIC), Commodore and Locomotive BASIC have none
// of the constructs above. SE BASIC (OpenSE) has PROC/LOCAL of its own and the
// remaining dialects are not checked.
const CHECKED_DIALECTS = new Set(['ms', 'cbm', 'locomotive']);

/** Profiles of the Code tab that run BBC BASIC source. */
export const BBC_BASIC_RUNNERS = Object.freeze([
    'CrispBASIC · SDL (Controller)', 'CrispBASIC (in app)', 'BBC BASIC (Z80)'
]);

/**
 * A refusal for running BBC BASIC source on another dialect's interpreter.
 * @param {string} source
 * @param {string} dialect profile dialect (code-languages.js): bbc runs anything
 * @param {string} label the selected profile's display name
 * @returns {{line: number, feature: string, message: string}|null}
 */
export function basicDialectRefusal (source, dialect, label, {german = false} = {}) {
    if (!CHECKED_DIALECTS.has(dialect)) return null;
    const found = bbcOnlyFeature(source);
    if (!found) return null;
    const runners = BBC_BASIC_RUNNERS.join(german ? ' oder ' : ' or ');
    const message = german ?
        `Zeile ${found.line} verwendet ${found.feature}: Das ist BBC BASIC. ${label} versteht diesen Dialekt nicht ` +
            `und würde jede Zeile mit einem Syntaxfehler abbrechen. Führe das Programm mit ${runners} aus.` :
        `Line ${found.line} uses ${found.feature}, which is BBC BASIC. ${label} speaks a different dialect and ` +
            `would stop at the first such line with a syntax error. Run this program with ${runners}.`;
    return {line: found.line, feature: found.feature, message};
}
