import {crispBasicPicoCommands, PICOBB_LIBRARY_LINES} from './crispbasic-picobb-library.js';

// Feed the UART editor one source line per BBC BASIC prompt. Number an
// unnumbered listing so even multi-line constructs are entered before RUN.
export function picoBasicCommands (source, dialect = 'bbc') {
    const lines = source.split(/\r\n|\r|\n/).map(line => line.trim()).filter(Boolean);
    if (!lines.length) throw new Error('Enter a BASIC program first.');
    const numbered = lines.filter(line => /^\d+(?:\s|[A-Za-z])/.test(line)).length;
    if (dialect === 'piccolo') {
        if (numbered) throw new Error('PiccoloBASIC uses unnumbered source and labels.');
        if (lines.some(line => /^(RUN|NEW|LIST)$/.test(line))) {
            throw new Error('Remove RUN, NEW and LIST commands from the PiccoloBASIC listing.');
        }
        if (lines.join('\n').length + 1 > 4095 ||
            lines.some(line => /[^\x20-\x7e]/.test(line) || line.length > 240)) {
            throw new Error('PiccoloBASIC source must fit 4095 ASCII bytes, with up to 240 characters per line.');
        }
        return [...lines, 'RUN'];
    }
    if (numbered && numbered !== lines.length) {
        throw new Error('Use line numbers on every BASIC source line, or leave them all out.');
    }
    if (lines.length > 3276 || lines.some(line => /[^\x20-\x7e]/.test(line) || line.length > 240)) {
        throw new Error('PicoBB source must use printable ASCII, with up to 3,276 lines of 240 characters.');
    }
    const listing = numbered ? lines : lines.map((line, index) => `${(index + 1) * 10} ${line}`);
    if (dialect === 'stefan' && listing.some(line => line.length > 120)) {
        throw new Error("Stefan's BASIC accepts up to 120 characters per line, including the line number.");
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
export const picoBasicConsoleSpec = dialect => consoleSpecs[dialect];

export function picoBasicAtPrompt (buffer, {promptWidth}) {
    const line = buffer.getLine(buffer.baseY + buffer.cursorY)?.translateToString(true);
    return buffer.cursorX === promptWidth && line?.trimEnd() === '>';
}
