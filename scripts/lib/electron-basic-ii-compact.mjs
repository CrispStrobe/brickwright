// SPDX-License-Identifier: BSD-3-Clause

// All four use white on black in MODE 4. The adapter sets the graphics
// pen explicitly when changing it. Preserve text inside all string literals.
export function monochrome (source) {
    return source.split(/("[^"\n]*")/).map((part, i) => i % 2 ? part :
        part.replace(/^COLOUR \d+,.*\n/gm, '')
            .replace(/^COLOUR (?:[123]|128)(?::|\n)/gm, '')
            .replace(/COLOUR [123]:/g, '')
            .replace(/(?: ELSE |:)COLOUR [123]$/gm, '')
            .replace(/GCOL 0,[23]/g, 'GCOL 0,1')
            .replace('SOUND OFF', 'SOUND 17,0,0,1')).join('');
}

// A second pass over the lowered instructions saves the repeated CR,
// line number and length. Never coalesce into or across a branch target.
// Explicitly retain procedure headings for LIST and the entry-point wrapper.
export function compact (lines) {
    const jump = /\b(?:THEN|GOTO) (\d+)$/;
    const targets = new Set(lines.map(line => Number(line.match(jump)?.[1])));
    const groups = [];
    const starts = new Map();
    let joinable = false;
    for (let index = 0; index < lines.length; index++) {
        let line = lines[index];
        const number = index + 1;
        // Lower a one-statement guard back to a single-line IF. A CASE
        // arm returning a value needs no jump over the remaining arms.
        const guard = /^IF \((.*)\)=0 THEN (\d+)$/.exec(line);
        const body = lines[index + 1];
        if (guard && body && !targets.has(number + 1) && !/\b(?:IF|GOTO|ELSE)/.test(body)) {
            const returns = body.startsWith('=') && !targets.has(number + 2) &&
                /^GOTO \d+$/.test(lines[index + 2]);
            if (Number(guard[2]) === number + 2 + Number(returns)) {
                line = 'IF ' + guard[1] + ' THEN ' + body;
                index += 1 + Number(returns);
            }
        }
        if (number > 4) line = line.split(/("[^"]*")/).map((part, i) => i % 2 ? part :
            part.replace(/\b(PRINT|MOVE|DRAW|PLOT|IF|LOCAL|DIM|SOUND|READ) (?=[(a-z0-9])/g, '$1')
                .replaceAll('PRINT TAB(', 'PRINTTAB(')).join('');
        const code = line.replace(/"[^"]*"/g, '""');
        if (joinable && !targets.has(number) && !/^(?:DATA |DEF )/.test(line) &&
            groups.at(-1).length + line.length < 123) {
            groups[groups.length - 1] += ':' + line;
        } else {
            groups.push(line);
            starts.set(number, groups.length);
        }
        joinable = number > 4 && !/^(?:DATA |DEF |ENDPROC|END$|=)|\b(?:IF|GOTO|ELSE)/.test(code);
    }
    return groups.map(line => line.replace(jump, (text, n) => {
        if (!starts.has(Number(n))) throw Error('Missing BASIC II target ' + n);
        return text.replace(n, starts.get(Number(n)));
    }));
}

// Outside string literals only. Leave numbered branches intact by default
// so subsequent source transformations can still locate their targets.
export function tightenKeywords (part, branches = false) {
    const tight = part.replace(/(AND|OR|NOT|IF|(?<!GO)TO|MOD|DIV|PRINT|GCOL|ELSE|VDU|UNTIL) /g, '$1')
        .replace(/(?<=[0-9)%$]) (?=AND|OR|ELSE|TO|MOD|DIV)/g, '');
    return branches ? tight.replace(/(THEN|GOTO|COLOUR) /g, '$1')
        .replace(/(?<=[0-9)%$]) (?=THEN|GOTO)/g, '') : tight;
}
