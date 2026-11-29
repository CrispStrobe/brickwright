// Renumber only static BBC BASIC line references. Strings, DATA and REM text
// are opaque. Computed branches cannot be translated without evaluating them.
export function editBasicLineNumbers (source, show) {
    const lines = source.split('\n');
    const numbered = lines.map(line => /^\s*(\d+)(?=[A-Z\s]|$)\s*(.*)$/i.exec(line));
    const count = lines.filter(line => line.trim()).length;
    const matches = numbered.filter(Boolean);
    if (!count || (show && matches.length === count) || (!show && !matches.length)) return source;
    if (matches.length && matches.length !== count) throw new Error('BASIC source mixes numbered and unnumbered statements.');
    if (show) return lines.map((line, index) => line.trim() ? `${index + 1} ${line}` : line).join('\n');

    const byNumber = new Map(numbered.flatMap((match, index) => match ? [[Number(match[1]), index + 1]] : []));
    if (byNumber.size !== matches.length) throw new Error('BASIC has duplicate line numbers.');
    const mapTarget = digits => {
        const target = byNumber.get(Number(digits));
        if (!target) throw new Error(`BASIC line ${digits} is not present in this program.`);
        return String(target);
    };
    const statement = code => {
        if (/^\s*(?:REM|DATA)\b/i.test(code)) return code;
        const protectedText = /"(?:""|[^"])*"|\bREM\b.*$/gi;
        let offset = 0;
        let result = '';
        const rewrite = text => text.replace(/\b(GOTO|GOSUB|RESTORE|RUN|THEN|ELSE)\s*([\d, \t]*)(?=$|\b|[^\w])/gi,
            (match, command, targets, index) => {
                if (!targets.trim() && /^(THEN|ELSE|RUN|RESTORE)$/i.test(command)) return match;
                const after = text.slice(index + match.length);
                if (!/^\d+(?:\s*,\s*\d+)*\s*$/.test(targets) ||
                    (after.trim() && !/^\s*(?:ELSE|REM)\b/i.test(after))) {
                    throw new Error('Keep line numbers for this BASIC program’s computed branch.');
                }
                return `${command} ${targets.replace(/\d+/g, mapTarget)}`;
            });
        for (const span of code.matchAll(protectedText)) {
            result += rewrite(code.slice(offset, span.index)) + span[0];
            offset = span.index + span[0].length;
        }
        return result + rewrite(code.slice(offset));
    };
    return lines.map((line, index) => numbered[index] ? numbered[index][2].split(/:(?=(?:[^"]*"[^"]*")*[^"]*$)/)
        .map(statement).join(':') : line).join('\n');
}
