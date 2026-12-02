// SPDX-License-Identifier: BSD-3-Clause
// Source positions use CodeMirror's 1-based lines/columns and UTF-16 offsets.

/** A stale debugger position must clear, never clamp to a different source line. */
export const validCodeEditorLine = (line, lineCount) =>
    Number.isSafeInteger(line) && line >= 1 && line <= lineCount ? line : null;

/** Read the main cursor and all selections without copying the source text. */
export function codeEditorPosition (state) {
    const head = state.selection.main.head;
    const line = state.doc.lineAt(head);
    return {
        line: line.number,
        column: head - line.from + 1,
        selectedChars: state.selection.ranges.reduce((total, range) => total + range.to - range.from, 0),
        lines: state.doc.lines
    };
}

export const sameCodeEditorPosition = (left, right) => Boolean(left && right &&
    left.line === right.line && left.column === right.column &&
    left.selectedChars === right.selectedChars && left.lines === right.lines);
