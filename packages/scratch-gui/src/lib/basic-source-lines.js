// SPDX-License-Identifier: BSD-3-Clause
// BASIC -> C lowering keeps the authored statement lines for the C compiler.
//
// CrispBASIC emits `cb_line = <editor line>UL;` at the start of every
// statement, inside that statement's own `{ ... }` block. This pass puts a
// `#line <editor line> "<basic path>"` directive before every C line that
// belongs to a statement, and a `#line` back to the real C line before every
// other line. The C compiler then attributes each machine address to the
// BASIC line the user wrote, so the same compiler listing and debugger that
// serve authored C also serve BASIC. The generated program is unchanged
// apart from these directives.
//
// Two statements on one BASIC line (`A = 1 : PRINT A`) must stay two stopping
// sites. SDCC starts a new attribution only when the LINE NUMBER changes (a
// different file name is not enough), so the k-th further statement of a line
// is numbered `line + k * STATEMENT_STRIDE`. The listing reader decodes it
// (code-debug-info.js) back to the editor line and a statement index.

export const STATEMENT_STRIDE = 100000;

const STATEMENT = /^(\s*)cb_line = (\d+)(?:UL)?;\s*$/;

// ACK's C compiler emits one LIN per change of line number, so for em_int line
// stops a stride of 0 keeps every statement on its editor line. It records the
// file name only where a function starts, so a line's file cannot tell BASIC
// from generated C there: `cLineBase` numbers the generated C lines from that
// base instead (EM_C_LINE_BASE), and every line below it is a BASIC line.
export const EM_C_LINE_BASE = 1000000;

export function withBasicLineMarkers (c, {basicPath = '/work/editor.bas', cPath = '/work/main.c',
    stride = STATEMENT_STRIDE, cLineBase = 0} = {}) {
    const lines = String(c).split('\n');
    const out = [];
    const scopes = [];
    let continued = false;
    let statements = 0;
    let previous = null;
    for (let i = 0; i < lines.length; i++) {
        const text = lines[i];
        const preprocessor = /^\s*#/.test(text);
        if (!continued && !preprocessor && text.trim()) {
            const indent = text.match(/^\s*/)[0].length;
            // A line indented less than a statement's own lines closes it.
            while (scopes.length && indent < scopes[scopes.length - 1].indent) scopes.pop();
            const statement = text.match(STATEMENT);
            if (statement) {
                while (scopes.length && scopes[scopes.length - 1].indent >= indent) scopes.pop();
                const line = Number(statement[2]);
                const index = previous && previous.line === line ? previous.index + 1 : 0;
                previous = {line, index};
                scopes.push({indent, line: line + index * stride});
                statements++;
            }
            const scope = scopes[scopes.length - 1];
            out.push(scope ? `#line ${scope.line} "${basicPath}"` : `#line ${cLineBase + i + 1} "${cPath}"`);
        }
        out.push(text);
        // A backslash-continued line (macro body) cannot be interrupted.
        continued = /\\\s*$/.test(text);
    }
    if (!statements) throw new Error('the generated C has no BASIC statement markers');
    return out.join('\n');
}
