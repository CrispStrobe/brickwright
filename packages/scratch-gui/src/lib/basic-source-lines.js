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

const STATEMENT = /^(\s*)cb_line = (\d+)UL;\s*$/;

export function withBasicLineMarkers (c, {basicPath = '/work/editor.bas', cPath = '/work/main.c'} = {}) {
    const lines = String(c).split('\n');
    const out = [];
    const scopes = [];
    let continued = false;
    let statements = 0;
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
                scopes.push({indent, line: Number(statement[2])});
                statements++;
            }
            const scope = scopes[scopes.length - 1];
            out.push(scope ? `#line ${scope.line} "${basicPath}"` : `#line ${i + 1} "${cPath}"`);
        }
        out.push(text);
        // A backslash-continued line (macro body) cannot be interrupted.
        continued = /\\\s*$/.test(text);
    }
    if (!statements) throw new Error('the generated C has no BASIC statement markers');
    return out.join('\n');
}
