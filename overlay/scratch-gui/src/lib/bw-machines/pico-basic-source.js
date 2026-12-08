import {crispBasicPicoCommands, PICOBB_LIBRARY_LINES} from './crispbasic-picobb-library.js';

// Feed the UART editor one source line per BBC BASIC prompt. Number an
// unnumbered listing so even multi-line constructs are entered before RUN.
export function picoBasicCommands (source, dialect = 'bbc') {
    picoBasicConsoleSpec(dialect);
    if (typeof source !== 'string') throw new TypeError('Enter a BASIC program as text.');
    // Strip editor indentation but preserve spaces in the body, including
    // trailing spaces in BASIC strings that end at the line boundary.
    const lines = source.replace(/^\uFEFF/, '').split(/\r\n|\r|\n/)
        .map(line => line.replace(/^[ \t]+/, '')).filter(line => !/^[ \t]*$/.test(line));
    if (!lines.length) throw new Error('Enter a BASIC program first.');
    const direct = /^(RUN|NEW|LIST)[ \t]*$/i;
    const numbers = lines.map(line => /^(\d+)(.*)$/.exec(line));
    if (dialect === 'piccolo') {
        if (numbers.some(Boolean)) throw new Error('PiccoloBASIC uses unnumbered source and labels.');
        if (lines.some(line => direct.test(line))) {
            throw new Error('Remove RUN, NEW and LIST commands from the PiccoloBASIC listing.');
        }
        if (lines.join('\n').length + 1 > 4095 ||
            lines.some(line => /[^\x20-\x7e]/.test(line) || line.length > 240)) {
            throw new Error('PiccoloBASIC source must fit 4095 ASCII bytes, with up to 240 characters per line.');
        }
        return [...lines, 'RUN'];
    }
    if (lines.some(line => /^[+-]\d/.test(line)) || numbers.some(match => match && /^(?:\.|[eE][+-]?\d)/.test(match[2]))) {
        throw new Error('BASIC line numbers must be unsigned whole decimal integers.');
    }
    const numbered = numbers.some(Boolean);
    if (numbered && !numbers.every(Boolean)) {
        throw new Error('Use line numbers on every BASIC source line, or leave them all out.');
    }
    if (numbered) {
        const seen = new Set();
        for (const [, digits, statement] of numbers) {
            const number = Number(digits);
            if (!Number.isSafeInteger(number)) throw new Error(`BASIC line number ${digits} is too large.`);
            if (!statement.trim()) throw new Error(`BASIC line ${digits} has no statement.`);
            if (seen.has(number)) throw new Error(`Duplicate BASIC line number ${digits}.`);
            seen.add(number);
        }
    } else if (lines.some(line => direct.test(line))) {
        throw new Error('Remove standalone RUN, NEW and LIST commands from the BASIC listing.');
    }
    if (lines.length > 3276 || lines.some(line => /[^\x20-\x7e]/.test(line))) {
        throw new Error('BASIC source must use printable ASCII and contain up to 3,276 lines.');
    }
    const listing = numbered ? lines : lines.map((line, index) => `${(index + 1) * 10} ${line}`);
    const lineLimit = dialect === 'stefan' ? 120 : 240;
    if (listing.some(line => line.length > lineLimit)) {
        throw new Error(`${dialect === 'stefan' ? "Stefan's BASIC" : 'PicoBB'} accepts up to ` +
            `${lineLimit} characters per line, including the line number.`);
    }
    return [...listing, 'RUN'];
}

const usesPortableLibrary = source => source.split(/\r\n|\r|\n/).some(line => {
    const code = line.replace(/"(?:[^"]|"")*"?/g, '').replace(/\bREM\b.*/i, '');
    return /(?:PROC\s*(?:pinMode|digital(?:Write|Toggle)|delay)|FN\s*(?:digitalRead|millis))\b/i.test(code);
});

// CrispBASIC uses PicoBB's BBC BASIC firmware. Send the portable library only
// for programs that refer to its procedures or functions.
export function picoBasicProfileCommands (source, {dialect, library} = {}) {
    if (library === 'crispbasic') {
        if (dialect !== 'bbc') throw new Error('CrispBASIC on Pico needs the PicoBB console firmware.');
        const commands = crispBasicPicoCommands(source);
        if (usesPortableLibrary(source)) return commands;
        return [...commands.slice(0, -PICOBB_LIBRARY_LINES.length - 1), 'RUN'];
    }
    if (library) throw new Error(`Unknown Pico BASIC library ${library}.`);
    return picoBasicCommands(source, dialect);
}

const consoleSpecs = {
    bbc: {banner: 'BBC BASIC for Pico Console', baudRate: 115200, promptWidth: 1, wake: true},
    piccolo: {banner: 'PiccoloBASIC UART', baudRate: 115200, promptWidth: 1},
    stefan: {banner: "Stefan's Basic 2.0", baudRate: 9600, promptWidth: 2}
};
export function picoBasicConsoleSpec (dialect) {
    if (typeof dialect !== 'string' || !Object.hasOwn(consoleSpecs, dialect)) {
        throw new Error(`Unknown Pico BASIC dialect ${String(dialect)}.`);
    }
    return consoleSpecs[dialect];
}

export function picoBasicAtPrompt (buffer, {promptWidth}) {
    const line = buffer.getLine(buffer.baseY + buffer.cursorY)?.translateToString(true);
    return buffer.cursorX === promptWidth && line?.trimEnd() === '>';
}
